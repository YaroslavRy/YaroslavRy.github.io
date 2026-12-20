/* GNM head, compact: linear identity and expression model.
   vertex = template + sum_k cid[k]*Bid[k] + sum_k cex[k]*Bex[k]
   Each basis is stored as R rank-R modes (int8, one scale per mode) plus a
   k x R mixing matrix, so Bid[k] = sum_r mix[k][r] * scale[r] * mode[r].
   Identities can also be drawn from a small MLP decoder (gender and ethnicity). */
(function (root) {
  'use strict';

  async function fetchBytes(url, gzipped) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('fetch failed: ' + url + ' (' + res.status + ')');
    if (!gzipped) return new Uint8Array(await res.arrayBuffer());
    const body = res.body.pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(body).arrayBuffer());
  }
  const copy = (u8, T) => new T(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength));

  /* load(base, fetcher): base is the folder holding the .gz files; fetcher(name) -> Uint8Array (optional) */
  async function load(base, fetcher) {
    // binaries are stored gzipped (name.gz); json files are plain
    const get = fetcher || (name => fetchBytes(base + name + (name.endsWith('.json') ? '' : '.gz'), !name.endsWith('.json')));
    const text = async name => JSON.parse(new TextDecoder().decode(await get(name)));
    const names = await text('names.json');
    const labels = await text('labels.json');
    const presets = await text('presets.json');
    const manifest = await text('manifest.json');
    const R = manifest.rank;
    const template = copy(await get('template.f32'), Float32Array);
    const N = template.length / 3;
    const fullFaces = copy(await get('faces.u2'), Uint16Array);
    const basis = async (tag, k) => ({
      k, R, M: template.length,
      q: copy(await get(tag + '_modes.i8'), Int8Array),
      scale: copy(await get(tag + '_scales.f32'), Float32Array),
      mix: copy(await get(tag + '_mix.f32'), Float32Array)
    });
    const id = await basis('id', 253);
    const ex = await basis('ex', 383);
    // levels from least to most detail; the full mesh has no index map
    // each lower level: its faces, plus for every vertex a template triangle (3 indices) and barycentric weights
    const levelInfo = await text('levels.json');
    const levels = [];
    for (let L = 0; L < 3; L++) {
      levels.push({
        faces: copy(await get(`lod${L}_faces.u2`), Uint16Array),
        tri: copy(await get(`lod${L}_tri.u2`), Uint16Array),
        bary: copy(await get(`lod${L}_bary.f32`), Float32Array),
        vertices: levelInfo[L].vertices
      });
    }
    levels.push({ faces: fullFaces, tri: null, bary: null, vertices: N });
    const dec = copy(await get('decoder.f32'), Float32Array);
    return { N, R, template, id, ex, levels, names, labels, presets, decoder: unpackDecoder(dec, presets.decoder_shapes) };
  }

  function unpackDecoder(flat, shapes) {
    let p = 0; const layers = [];
    for (const [ks, bs] of shapes) {
      const [inn, out] = ks; const K = flat.subarray(p, p + inn * out); p += inn * out;
      const b = flat.subarray(p, p + bs[0]); p += bs[0];
      layers.push({ inn, out, K, b });
    }
    return layers;
  }

  /* identity coefficients from a latent code z (64), gender (0 female, 1 male), ethnicity (0-3) */
  function decodeIdentity(model, z, gender, ethnicity) {
    let h = new Float32Array(70);
    h.set(z, 0); h[64 + gender] = 1; h[66 + ethnicity] = 1;
    model.decoder.forEach((L, j) => {
      const o = new Float32Array(L.out);
      for (let o_ = 0; o_ < L.out; o_++) o[o_] = L.b[o_];
      for (let i = 0; i < L.inn; i++) {
        const hi = h[i]; if (!hi) continue;
        const row = i * L.out;
        for (let o_ = 0; o_ < L.out; o_++) o[o_] += hi * L.K[row + o_];
      }
      if (j < model.decoder.length - 1) for (let o_ = 0; o_ < L.out; o_++) if (o[o_] < 0) o[o_] = 0;
      h = o;
    });
    return Float64Array.from(h);
  }

  /* out = sum_k c[k] * basis[k], evaluated through the rank-R modes */
  function accumulate(basis, c, out) {
    const { k, R, M, q, scale, mix } = basis;
    const w = new Float64Array(R);
    for (let kk = 0; kk < k; kk++) {
      const ck = c[kk]; if (!ck) continue;
      const row = kk * R;
      for (let r = 0; r < R; r++) w[r] += ck * mix[row + r];
    }
    for (let r = 0; r < R; r++) {
      const a = w[r] * scale[r]; if (!a) continue;
      const row = r * M;
      for (let m = 0; m < M; m++) out[m] += a * q[row + m];
    }
  }

  /* writes the deformed full-resolution vertices (x,y,z interleaved) into out */
  function deform(model, cid, cex, out) {
    out.set(model.template);
    accumulate(model.id, cid, out);
    accumulate(model.ex, cex, out);
    return out;
  }

  /* positions of a level: each vertex is a barycentric blend of three full-resolution vertices */
  function subsample(full, level, out) {
    if (!level.tri) { out.set(full.subarray(0, level.vertices * 3)); return out; }
    const t = level.tri, b = level.bary;
    for (let i = 0; i < level.vertices; i++) {
      const w0 = b[3 * i], w1 = b[3 * i + 1], w2 = b[3 * i + 2];
      const a = t[3 * i] * 3, c = t[3 * i + 1] * 3, e = t[3 * i + 2] * 3, d = i * 3;
      for (let k = 0; k < 3; k++) out[d + k] = w0 * full[a + k] + w1 * full[c + k] + w2 * full[e + k];
    }
    return out;
  }

  /* rigid head pose about a centre: yaw (turn), pitch (nod), roll (tilt), degrees */
  function rotate(verts, yawDeg, pitchDeg, rollDeg, centre, out) {
    const y = yawDeg * Math.PI / 180, p = pitchDeg * Math.PI / 180, r = rollDeg * Math.PI / 180;
    const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    // R = Ry * Rx * Rz
    const m00 = cy * cr + sy * sp * sr, m01 = -cy * sr + sy * sp * cr, m02 = sy * cp;
    const m10 = cp * sr, m11 = cp * cr, m12 = -sp;
    const m20 = -sy * cr + cy * sp * sr, m21 = sy * sr + cy * sp * cr, m22 = cy * cp;
    const [ox, oy, oz] = centre;
    for (let i = 0; i < verts.length; i += 3) {
      const x = verts[i] - ox, y2 = verts[i + 1] - oy, z = verts[i + 2] - oz;
      out[i] = m00 * x + m01 * y2 + m02 * z + ox;
      out[i + 1] = m10 * x + m11 * y2 + m12 * z + oy;
      out[i + 2] = m20 * x + m21 * y2 + m22 * z + oz;
    }
    return out;
  }

  root.GNMHead = { load, deform, rotate, accumulate, subsample, decodeIdentity, fetchBytes };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.GNMHead;
