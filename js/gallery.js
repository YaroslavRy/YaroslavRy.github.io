/* Gallery page: the thin YouTube music bar and the full-size zoom view. */

/* ---------- Thin music bar: our own controls driving a small YouTube player (IFrame API) ---------- */
(function () {
  const bars = document.querySelectorAll('.yt-bar');
  if (!bars.length) return;

  const fmt = s => {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  function setup(bar) {
    const start = parseFloat(bar.dataset.start) || 0;
    const btn = bar.querySelector('.yt-bar__play');
    const seek = bar.querySelector('.yt-bar__seek');
    const time = bar.querySelector('.yt-bar__time');
    const dur = bar.querySelector('.yt-bar__dur');
    let dragging = false;
    // Music videos refuse to play when the player is created with a `start` setting,
    // so we start from 0 muted and jump to the start point on the first play.
    let begun = false;
    let pending = start;

    const player = new YT.Player(bar.querySelector('.yt-bar__mount'), {
      host: 'https://www.youtube-nocookie.com',
      videoId: bar.dataset.video,
      playerVars: { controls: 0, rel: 0, playsinline: 1, disablekb: 1 },
      events: {
        onReady() {
          btn.disabled = false;
          seek.disabled = false;
          time.textContent = fmt(start);
          seek.value = start;
        },
        onStateChange(e) {
          if (e.data === YT.PlayerState.PLAYING && !begun) {
            begun = true;
            if (pending) {
              const target = pending;
              player.seekTo(target, true);
              // Watchdog: if the jump hasn't started playing within 5 s, go back to the start.
              setTimeout(() => {
                const stuck = player.getPlayerState() !== YT.PlayerState.PAUSED &&
                              player.getCurrentTime() < target + 1;
                if (stuck) { player.seekTo(0, true); player.playVideo(); }
              }, 5000);
            }
            player.unMute();
          }
          const playing = e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING;
          btn.textContent = playing ? '❚❚' : '▶';
          btn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
        },
        onError() {
          bar.classList.add('yt-bar--error');
          time.innerHTML = '<a href="https://www.youtube.com/watch?v=' + bar.dataset.video +
            '&t=' + Math.floor(start) + 's" target="_blank" rel="noopener">play on YouTube ↗</a>';
        }
      }
    });

    btn.addEventListener('click', () => {
      const s = player.getPlayerState();
      if (s === YT.PlayerState.PLAYING || s === YT.PlayerState.BUFFERING) player.pauseVideo();
      else {
        if (!begun) player.mute();
        player.playVideo();
      }
    });
    seek.addEventListener('input', () => { dragging = true; time.textContent = fmt(seek.value); });
    seek.addEventListener('change', () => {
      dragging = false;
      if (begun) player.seekTo(parseFloat(seek.value), true);
      else pending = parseFloat(seek.value);
    });

    setInterval(() => {
      if (!player.getDuration) return;
      const d = player.getDuration();
      if (d) { seek.max = d; dur.textContent = fmt(d); }
      if (begun && !dragging && player.getPlayerState() === YT.PlayerState.PLAYING) {
        const t = player.getCurrentTime();
        seek.value = t;
        time.textContent = fmt(t);
      }
    }, 250);
  }

  window.onYouTubeIframeAPIReady = () => bars.forEach(setup);
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
})();

/* ---------- Zoom view ----------
   Each <a data-lightbox href="original.png"> opens a full-screen view. It shows the
   page's image straight away (already loaded), then swaps in the lossless original
   from href. Scroll or pinch to zoom, drag to pan, click to toggle fit / 1:1. */
(function () {
  const links = [...document.querySelectorAll('a[data-lightbox]')];
  if (!links.length) return;

  const dlg = document.createElement('dialog');
  dlg.className = 'lb';
  dlg.setAttribute('aria-label', 'Artwork, full size');
  dlg.innerHTML = `
    <div class="lb__stage"><img class="lb__img" alt="" draggable="false"></div>
    <div class="lb__bar">
      <span class="lb__title"></span>
      <span class="lb__status" aria-live="polite"></span>
      <div class="lb__tools">
        <button type="button" data-act="prev" aria-label="Previous">‹</button>
        <button type="button" data-act="next" aria-label="Next">›</button>
        <button type="button" data-act="out" aria-label="Zoom out">−</button>
        <span class="lb__pct">100%</span>
        <button type="button" data-act="in" aria-label="Zoom in">+</button>
        <button type="button" data-act="fit" title="Fit to screen (0)">fit</button>
        <button type="button" data-act="one" title="Actual pixels (1)">1:1</button>
        <a class="lb__orig" target="_blank" rel="noopener">original ↗</a>
        <button type="button" data-act="close" aria-label="Close (Esc)">✕</button>
      </div>
    </div>`;
  document.body.appendChild(dlg);

  const stage = dlg.querySelector('.lb__stage');
  const img = dlg.querySelector('.lb__img');
  const title = dlg.querySelector('.lb__title');
  const status = dlg.querySelector('.lb__status');
  const pct = dlg.querySelector('.lb__pct');
  const orig = dlg.querySelector('.lb__orig');
  const btn = act => dlg.querySelector(`[data-act="${act}"]`);
  btn('prev').hidden = btn('next').hidden = links.length < 2;

  const MAX = 4; // 400%
  let idx = 0, natW = 1, natH = 1, s = 1, x = 0, y = 0, fitS = 1, atFit = true, token = 0;

  const fitScale = () => Math.min(stage.clientWidth / natW, stage.clientHeight / natH, 1);
  function clamp() {
    const W = stage.clientWidth, H = stage.clientHeight, w = natW * s, h = natH * s;
    x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x));
    y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y));
  }
  function apply() {
    clamp();
    img.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    pct.textContent = Math.round(s * 100) + '%';
    stage.classList.toggle('is-zoomed', s > fitS + 1e-3);
    stage.classList.toggle('is-pixels', s > 1 + 1e-3);
  }
  function zoomAt(ns, cx, cy) {
    ns = Math.min(MAX, Math.max(fitS, ns));
    x = cx - (cx - x) * (ns / s);
    y = cy - (cy - y) * (ns / s);
    s = ns;
    atFit = Math.abs(s - fitS) < 1e-3;
    apply();
  }
  function fit() { fitS = fitScale(); s = fitS; atFit = true; x = y = 0; apply(); }
  const centre = () => [stage.clientWidth / 2, stage.clientHeight / 2];

  function open(i) {
    idx = (i + links.length) % links.length;
    const a = links[idx];
    const thumb = a.querySelector('img');
    natW = +thumb.getAttribute('width') || thumb.naturalWidth;
    natH = +thumb.getAttribute('height') || thumb.naturalHeight;
    img.style.width = natW + 'px';
    img.style.height = natH + 'px';
    img.src = thumb.currentSrc || thumb.src;
    img.alt = thumb.alt;
    title.textContent = a.dataset.title || thumb.alt;
    orig.href = a.href;
    if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add('lb-open'); }
    fit();

    // swap in the lossless original once it has loaded and decoded
    const my = ++token;
    status.textContent = 'loading the lossless original…';
    const full = new Image();
    full.src = a.href;
    full.decode().then(() => {
      if (my !== token) return;
      img.src = full.src;
      status.textContent = `lossless original · ${natW} × ${natH} px`;
    }).catch(() => { if (my === token) status.textContent = 'showing the web copy (original did not load)'; });
  }
  function close() { dlg.close(); }
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('lb-open'); token++; });

  links.forEach((a, i) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // let "open in new tab" work
    e.preventDefault();
    open(i);
  }));

  dlg.querySelector('.lb__tools').addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    const [cx, cy] = centre();
    if (act === 'prev') open(idx - 1);
    if (act === 'next') open(idx + 1);
    if (act === 'in') zoomAt(s * 1.5, cx, cy);
    if (act === 'out') zoomAt(s / 1.5, cx, cy);
    if (act === 'fit') fit();
    if (act === 'one') zoomAt(1, cx, cy);
    if (act === 'close') close();
  });

  dlg.addEventListener('keydown', e => {
    const [cx, cy] = centre();
    if (e.key === 'ArrowLeft' && links.length > 1) open(idx - 1);
    else if (e.key === 'ArrowRight' && links.length > 1) open(idx + 1);
    else if (e.key === '+' || e.key === '=') zoomAt(s * 1.5, cx, cy);
    else if (e.key === '-') zoomAt(s / 1.5, cx, cy);
    else if (e.key === '0') fit();
    else if (e.key === '1') zoomAt(1, cx, cy);
    else return;
    e.preventDefault();
  });

  const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const [cx, cy] = local(e);
    zoomAt(s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), cx, cy);
  }, { passive: false });

  // drag to pan, two fingers to pinch, a click (no drag) toggles fit / 1:1
  const pts = new Map();
  let moved = false, last = null, down = [0, 0];
  const pinch = () => {
    const [a, b] = [...pts.values()];
    return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  };
  stage.addEventListener('pointerdown', e => {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, local(e));
    if (pts.size === 1) { moved = false; down = local(e); }
    last = pts.size === 2 ? pinch() : null;
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId), cur = local(e);
    pts.set(e.pointerId, cur);
    if (pts.size === 2) {
      const p = pinch();
      if (last) { x += p.m[0] - last.m[0]; y += p.m[1] - last.m[1]; zoomAt(s * p.d / last.d, p.m[0], p.m[1]); }
      last = p; moved = true;
    } else if (pts.size === 1) {
      x += cur[0] - prev[0];
      y += cur[1] - prev[1];
      if (Math.hypot(cur[0] - down[0], cur[1] - down[1]) > 4) moved = true; // a click may wobble a little
      if (moved) { stage.classList.add('is-dragging'); apply(); }
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    const wasSingle = pts.size === 1, p = pts.get(e.pointerId);
    pts.delete(e.pointerId);
    last = pts.size === 2 ? pinch() : null;
    stage.classList.remove('is-dragging');
    if (e.type === 'pointerup' && wasSingle && !moved) {
      // pointer capture makes the stage the target, so hit-test the image by position
      const onImg = p[0] >= x && p[0] <= x + natW * s && p[1] >= y && p[1] <= y + natH * s;
      if (!onImg && atFit) close();                     // click on the dark area closes
      else if (s < 1 - 1e-3) zoomAt(1, p[0], p[1]);     // zoom to real pixels where clicked
      else fit();
    }
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  window.addEventListener('resize', () => {
    if (!dlg.open) return;
    const wasFit = atFit;
    fitS = fitScale();
    if (wasFit || s < fitS) fit(); else apply();
  });
})();
