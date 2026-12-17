/* GNM head, compact: linear identity and expression model.
   vertex = template + sum_k cid[k]*Bid[k] + sum_k cex[k]*Bex[k]
   Each basis is stored as R rank-R modes (int8, one scale per mode) plus a
   k x R mixing matrix, so Bid[k] = sum_r mix[k][r] * scale[r] * mode[r].            */
(function (root) {
  'use strict';

  async function fetchBytes(url, gzipped) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('fetch failed: ' + url + ' (' + res.status + ')');
    if (!gzipped) return new Uint8Array(await res.arrayBuffer());
    const body = res.body.pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(body).arrayBuffer());
  }

  const f32 = u8 => new Float32Array(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength));
  const u16 = u8 => new Uint16Array(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength));
  const i8 = u8 => new Int8Array(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength));

  /* load(base, fetcher): base is the folder with the .gz files; fetcher(name) -> Uint8Array */
  async function load(base, fetcher) {
    // binaries are stored gzipped (name.gz); json files are plain
    const get = fetcher || (name => fetchBytes(base + name + (name.endsWith('.json') ? '' : '.gz'), !name.endsWith('.json')));
    const text = async name => JSON.parse(new TextDecoder().decode(await get(name)));
    const names = await text('names.json');
    const manifest = await text('manifest.json');
    const R = manifest.rank;
    const template = f32(await get('template.f32'));
    const faces = u16(await get('faces.u2'));
    const basis = async (tag, k) => ({
      k, R, M: template.length,
      q: i8(await get(tag + '_modes.i8')),
      scale: f32(await get(tag + '_scales.f32')),
      mix: f32(await get(tag + '_mix.f32'))
    });
    const id = await basis('id', 253);
    const ex = await basis('ex', 383);
    return { N: manifest.vertices, R, template, faces, id, ex, names };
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

  /* writes the deformed vertices (x,y,z interleaved) into out */
  function deform(model, cid, cex, out) {
    out.set(model.template);
    accumulate(model.id, cid, out);
    accumulate(model.ex, cex, out);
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

  root.GNMHead = { load, deform, rotate, accumulate, fetchBytes };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.GNMHead;
