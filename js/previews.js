/*
  previews.js
  Small, self-contained versions of each project's simulation,
  used as live thumbnails on the homepage specimen grid.
  Each function is intentionally tiny — these are previews, not the full sims.

  All previews register themselves with a shared IntersectionObserver so
  they pause when scrolled out of view — four canvases animating at once
  is otherwise wasted CPU.
*/

function fitCanvas(canvas) {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: rect.width, h: rect.height };
}

// Shared registry: canvas -> { running, start() }
const _visibilityObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const handle = entry.target._previewHandle;
    if (!handle) return;
    handle.visible = entry.isIntersecting;
    if (handle.visible && !handle.running) {
      handle.running = true;
      handle.loop();
    }
  });
}, { threshold: 0.05 });

function registerPreview(canvas, loopFn) {
  const handle = { running: false, visible: false, loop: loopFn };
  canvas._previewHandle = handle;
  _visibilityObserver.observe(canvas);
}

/* ---------- Preview: Minefield ---------- */
function previewMinefield(canvas) {
  const ctx = canvas.getContext('2d');
  const { w, h } = fitCanvas(canvas);
  const cellSize = 22;
  const cols = Math.max(4, Math.floor(w / cellSize));
  const rows = Math.max(4, Math.floor(h / cellSize));

  function freshGrid() {
    const bombs = new Set();
    const total = cols * rows;
    const nBombs = Math.floor(total * 0.15);
    while (bombs.size < nBombs) bombs.add(Math.floor(Math.random() * total));
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => ({
        bomb: bombs.has(r * cols + c),
        revealed: false,
        pop: 0, // 0→1 reveal-pop animation progress
      }))
    );
  }

  let grid = freshGrid();

  function draw() {
    ctx.fillStyle = '#241531';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        const x = c * cellSize + cellSize / 2;
        const y = r * cellSize + cellSize / 2;
        const baseR = cellSize / 2 - 2;
        const radius = cell.revealed ? baseR * (0.6 + 0.4 * cell.pop) : baseR;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        if (!cell.revealed) {
          ctx.fillStyle = '#61295A';
          ctx.shadowBlur = 0;
        } else if (cell.bomb) {
          ctx.fillStyle = '#C24B86';
          ctx.shadowColor = '#C24B86';
          ctx.shadowBlur = 10 * cell.pop;
        } else {
          ctx.fillStyle = '#3F2855';
          ctx.shadowBlur = 0;
        }
        ctx.fill();
        ctx.shadowBlur = 0;

        if (cell.revealed && cell.pop < 1) cell.pop = Math.min(1, cell.pop + 0.12);
      }
    }
  }

  let tick = 0;
  function loop() {
    if (!canvas._previewHandle.visible) { canvas._previewHandle.running = false; return; }
    if (tick % 18 === 0) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      grid[r][c].revealed = true;
    }
    if (tick % 150 === 0 && tick > 0) grid = freshGrid();
    draw();
    tick++;
    requestAnimationFrame(loop);
  }
  registerPreview(canvas, loop);
}

/* ---------- Preview: Bouncing Balls ---------- */
function previewBouncingBalls(canvas) {
  const ctx = canvas.getContext('2d');
  const { w, h } = fitCanvas(canvas);
  const colors = ['#C24B86', '#8D2A61', '#EDE3EC', '#BAA2B7'];
  function rand(min, max) { return Math.random() * (max - min) + min; }

  const balls = Array.from({ length: 9 }, () => ({
    x: rand(10, w - 10),
    y: rand(10, h - 10),
    vx: rand(-1.4, 1.4),
    vy: rand(-1.4, 1.4),
    r: rand(4, 8),
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  function draw() {
    ctx.fillStyle = 'rgba(36, 21, 49, 0.3)';
    ctx.fillRect(0, 0, w, h);
    balls.forEach((b) => {
      b.x += b.vx; b.y += b.vy;
      if (b.x - b.r < 0 || b.x + b.r > w) b.vx *= -1;
      if (b.y - b.r < 0 || b.y + b.r > h) b.vy *= -1;
      ctx.beginPath();
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 8;
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function loop() {
    if (!canvas._previewHandle.visible) { canvas._previewHandle.running = false; return; }
    draw();
    requestAnimationFrame(loop);
  }
  registerPreview(canvas, loop);
}

/* ---------- Preview: Cellular Automaton (glyph rain) ---------- */
function previewCellular(canvas) {
  const ctx = canvas.getContext('2d');
  const { w, h } = fitCanvas(canvas);
  const cellSize = 12;
  const cols = Math.ceil(w / cellSize);
  const rows = Math.ceil(h / cellSize);

  function rand(max) { return Math.floor(Math.random() * max); }

  function draw() {
    ctx.fillStyle = 'rgba(36, 21, 49, 0.25)';
    ctx.fillRect(0, 0, w, h);
    ctx.font = '10px monospace';
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const ch = String.fromCharCode(rand(999) + 99);
        const opacity = rand(100) / 100;
        ctx.fillStyle = `rgba(194, 75, 134, ${opacity})`;
        ctx.fillText(ch, i * cellSize, j * cellSize);
      }
    }
  }

  function loop() {
    if (!canvas._previewHandle.visible) { canvas._previewHandle.running = false; return; }
    draw();
    requestAnimationFrame(loop);
  }
  registerPreview(canvas, loop);
}

/* ---------- Preview: Neuron Sim (dedicated) ---------- */
function previewNeuronSim(canvas) {
  const ctx = canvas.getContext('2d');
  const { w, h } = fitCanvas(canvas);
  function rand(min, max) { return Math.random() * (max - min) + min; }

  const N = 16;
  const nodes = Array.from({ length: N }, () => ({
    x: rand(w * 0.12, w * 0.88),
    y: rand(h * 0.15, h * 0.85),
    charge: 0,       // 0..1, decays; drives glow + triggers spikes
    threshold: rand(0.55, 0.85),
  }));

  // Sparse random connections
  const edges = [];
  nodes.forEach((_, i) => {
    const connections = 1 + Math.floor(Math.random() * 2);
    for (let k = 0; k < connections; k++) {
      const j = Math.floor(Math.random() * N);
      if (j !== i) edges.push({ a: i, b: j, pulse: -1 }); // pulse: -1 idle, else 0..1 progress
    }
  });

  function fire(i) {
    nodes[i].charge = 1;
    edges.forEach((e) => {
      if (e.a === i && e.pulse < 0) e.pulse = 0;
    });
  }

  // Seed an initial spike
  fire(Math.floor(Math.random() * N));
  let sinceLastSpontaneous = 0;

  function draw() {
    ctx.fillStyle = 'rgba(36, 21, 49, 0.28)';
    ctx.fillRect(0, 0, w, h);

    // Edges + traveling pulses
    edges.forEach((e) => {
      const a = nodes[e.a], b = nodes[e.b];
      ctx.strokeStyle = 'rgba(94, 45, 107, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      if (e.pulse >= 0) {
        const px = a.x + (b.x - a.x) * e.pulse;
        const py = a.y + (b.y - a.y) * e.pulse;
        ctx.beginPath();
        ctx.fillStyle = '#C24B86';
        ctx.shadowColor = '#C24B86';
        ctx.shadowBlur = 8;
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        e.pulse += 0.05;
        if (e.pulse >= 1) {
          e.pulse = -1;
          nodes[e.b].charge = Math.min(1, nodes[e.b].charge + 0.6);
        }
      }
    });

    // Nodes
    nodes.forEach((n) => {
      const r = 3 + n.charge * 3.5;
      ctx.beginPath();
      const glow = n.charge > 0.05;
      ctx.fillStyle = glow ? '#EDE3EC' : '#8D2A61';
      if (glow) { ctx.shadowColor = '#C24B86'; ctx.shadowBlur = 10 * n.charge; }
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (n.charge >= n.threshold) {
        n.charge = 0;
      }
      n.charge *= 0.93; // decay
    });
  }

  let tick = 0;
  function loop() {
    if (!canvas._previewHandle.visible) { canvas._previewHandle.running = false; return; }
    sinceLastSpontaneous++;
    if (sinceLastSpontaneous > 45 && Math.random() < 0.04) {
      fire(Math.floor(Math.random() * N));
      sinceLastSpontaneous = 0;
    }
    draw();
    tick++;
    requestAnimationFrame(loop);
  }
  registerPreview(canvas, loop);
}

/* ---------- Preview: Fourier–Mellin (a log-polar arrow, sliding) ---------- */
function previewFourierMellin(canvas) {
  const ctx = canvas.getContext('2d');
  const { w, h } = fitCanvas(canvas);
  const R = 24, C = 48, LMIN = -2.5, DL = 0.15; // coarse grid, thumbnail only
  const TAU = Math.PI * 2;
  const poly = [[0.9,0],[0.3,0.38],[0.42,0.12],[-0.55,0.12],[-0.55,-0.12],[0.42,-0.12],[0.3,-0.38]];
  function inside(x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  const base = [];
  for (let i = 0; i < R; i++) {
    const r = Math.exp(LMIN + i * DL);
    const row = [];
    for (let j = 0; j < C; j++) {
      const t = TAU * j / C;
      row.push(inside(r * Math.cos(t), r * Math.sin(t)) ? 1 : 0);
    }
    base.push(row);
  }
  let t = 0;
  function draw() {
    ctx.fillStyle = '#241531';
    ctx.fillRect(0, 0, w, h);
    // slide the picture: whole rows for scale, whole columns (wrapping) for rotation
    const m = Math.round(2 * Math.sin(t));
    const k = Math.round(t * 6) % C;
    const cw = w / C, ch = h / R;
    ctx.fillStyle = '#C24B86';
    for (let i = 0; i < R; i++) {
      const si = i - m;
      if (si < 0 || si >= R) continue;
      for (let j = 0; j < C; j++) {
        const sj = (j - k + C * 4) % C;
        if (!base[si][sj]) continue;
        ctx.fillRect(j * cw + 0.5, i * ch + 0.5, cw - 1, ch - 1);
      }
    }
    t += 0.025;
  }
  function loop() {
    if (!canvas._previewHandle.visible) { canvas._previewHandle.running = false; return; }
    draw();
    requestAnimationFrame(loop);
  }
  registerPreview(canvas, loop);
}

// Flame head: the female FLAME mesh, turning slowly, flat-shaded and depth-tested (no sorting, so no flicker)
function previewFlameHead(canvas) {
  const { w, h } = fitCanvas(canvas);
  const ctx = canvas.getContext('2d');
  const bw = Math.max(2, Math.round(w)), bh = Math.max(2, Math.round(h));
  const off = document.createElement('canvas'); off.width = bw; off.height = bh;
  const octx = off.getContext('2d');
  const img = octx.createImageData(bw, bh), px = img.data;
  const zb = new Float32Array(bw * bh);
  let P = null, T = null, NRM = null, XC = 0, YC = 0, S = 1, a = 0;
  fetch('projects/flame-head/mesh_female.json').then(r => r.json()).then(d => {
    P = d.pos; T = d.idx;
    const nv = P.length / 3;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < nv; i++) {
      const x = P[3 * i], y = P[3 * i + 1];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    XC = (x0 + x1) / 2; YC = (y0 + y1) / 2; S = bh * 0.82 / (y1 - y0);
    const nt = T.length / 3;
    NRM = new Float32Array(nt * 3);
    for (let t = 0; t < nt; t++) {
      const i0 = T[3 * t] * 3, i1 = T[3 * t + 1] * 3, i2 = T[3 * t + 2] * 3;
      const ux = P[i1] - P[i0], uy = P[i1 + 1] - P[i0 + 1], uz = P[i1 + 2] - P[i0 + 2];
      const vx = P[i2] - P[i0], vy = P[i2 + 1] - P[i0 + 1], vz = P[i2 + 2] - P[i0 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      NRM[3 * t] = nx / l; NRM[3 * t + 1] = ny / l; NRM[3 * t + 2] = nz / l;
    }
  });
  const L = [-0.45, -0.55, 0.7], Ln = Math.hypot(L[0], L[1], L[2]);
  const dark = [36, 21, 53], warm = [232, 195, 160];
  const bg = [36, 21, 53];
  let rx = null, ry = null, rz = null;
  function draw() {
    if (!P) { ctx.fillStyle = '#241531'; ctx.fillRect(0, 0, w, h); return; }
    const cs = Math.cos(a), sn = Math.sin(a), nv = P.length / 3;
    if (!rx) { rx = new Float32Array(nv); ry = new Float32Array(nv); rz = new Float32Array(nv); }
    for (let i = 0; i < nv; i++) {
      const x = P[3 * i] - XC, y = P[3 * i + 1] - YC, z = P[3 * i + 2];
      rx[i] = x * cs + z * sn; ry[i] = y; rz[i] = -x * sn + z * cs;
    }
    for (let i = 0; i < bw * bh; i++) { px[4 * i] = bg[0]; px[4 * i + 1] = bg[1]; px[4 * i + 2] = bg[2]; px[4 * i + 3] = 255; zb[i] = -1e9; }
    const hw = bw / 2, hh = bh / 2;
    for (let t = 0; t < T.length / 3; t++) {
      const nx = NRM[3 * t] * cs + NRM[3 * t + 2] * sn;
      const ny = NRM[3 * t + 1];
      const nz = -NRM[3 * t] * sn + NRM[3 * t + 2] * cs;
      if (nz <= 0) continue; // back-facing
      const b = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / Ln);
      const k = 0.12 + 0.88 * b;
      const cr = Math.round(dark[0] + (warm[0] - dark[0]) * k), cg = Math.round(dark[1] + (warm[1] - dark[1]) * k), cb = Math.round(dark[2] + (warm[2] - dark[2]) * k);
      const i0 = T[3 * t], i1 = T[3 * t + 1], i2 = T[3 * t + 2];
      const X0 = hw + rx[i0] * S, Y0 = hh - ry[i0] * S, Z0 = rz[i0];
      const X1 = hw + rx[i1] * S, Y1 = hh - ry[i1] * S, Z1 = rz[i1];
      const X2 = hw + rx[i2] * S, Y2 = hh - ry[i2] * S, Z2 = rz[i2];
      const minX = Math.max(0, Math.floor(Math.min(X0, X1, X2))), maxX = Math.min(bw - 1, Math.ceil(Math.max(X0, X1, X2)));
      const minY = Math.max(0, Math.floor(Math.min(Y0, Y1, Y2))), maxY = Math.min(bh - 1, Math.ceil(Math.max(Y0, Y1, Y2)));
      const den = (Y1 - Y2) * (X0 - X2) + (X2 - X1) * (Y0 - Y2);
      if (Math.abs(den) < 1e-9) continue;
      for (let y = minY; y <= maxY; y++) {
        const py = y + 0.5;
        for (let x = minX; x <= maxX; x++) {
          const pxx = x + 0.5;
          const l0 = ((Y1 - Y2) * (pxx - X2) + (X2 - X1) * (py - Y2)) / den;
          const l1 = ((Y2 - Y0) * (pxx - X2) + (X0 - X2) * (py - Y2)) / den;
          const l2 = 1 - l0 - l1;
          if (l0 < -0.002 || l1 < -0.002 || l2 < -0.002) continue;
          const z = l0 * Z0 + l1 * Z1 + l2 * Z2;
          const id = y * bw + x;
          if (z > zb[id]) {
            zb[id] = z; const o = 4 * id;
            px[o] = cr; px[o + 1] = cg; px[o + 2] = cb;
          }
        }
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(off, 0, 0, w, h);
  }
  function loop() {
    if (!canvas._previewHandle.visible) { canvas._previewHandle.running = false; return; }
    draw();
    a += 0.008;
    requestAnimationFrame(loop);
  }
  registerPreview(canvas, loop);
}

document.addEventListener('DOMContentLoaded', function () {
  const mf = document.querySelector('[data-preview="minefield"]');
  const bb = document.querySelector('[data-preview="bouncing-balls"]');
  const ca = document.querySelector('[data-preview="cellular-automaton"]');
  const ns = document.querySelector('[data-preview="neuron-sim"]');

  if (mf) previewMinefield(mf);
  if (bb) previewBouncingBalls(bb);
  if (ca) previewCellular(ca);
  if (ns) previewNeuronSim(ns);

  const fm = document.querySelector('[data-preview="fourier-mellin"]');
  if (fm) previewFourierMellin(fm);

  const fh = document.querySelector('[data-preview="flame-head"]');
  if (fh) previewFlameHead(fh);
});
