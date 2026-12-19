/* The recorded demo clips (final review, 10 Dec 2026). Each clip is narrated live, so it starts from its first frame when
   its page opens, plays once and rests on its last frame; a click on the picture plays it again. The clip after the page
   on screen is fetched ahead, so it starts without a wait. */
(() => {
  'use strict';
  const vids = [...document.querySelectorAll('.screen video')];
  if (!vids.length || !('IntersectionObserver' in window)) return;
  const start = v => { try { v.currentTime = 0; } catch (e) { /* not loaded yet */ } const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  vids.forEach(v => {
    v.loop = false; v.removeAttribute('loop'); v.pause();
    v.style.cursor = 'pointer'; v.title = 'Click to play again';
    v.addEventListener('click', () => start(v));
  });
  const show = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.intersectionRatio >= 0.6) { if (!v.dataset.on) { v.dataset.on = '1'; start(v); } }
    else if (e.intersectionRatio < 0.2 && v.dataset.on) { delete v.dataset.on; v.pause(); }
  }), { threshold: [0, 0.2, 0.6, 1] });
  const ahead = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && e.target.preload !== 'auto') { e.target.preload = 'auto'; }
  }), { rootMargin: '220% 0px 220% 0px' });
  vids.forEach(v => { show.observe(v); ahead.observe(v); });
})();

/* 19 Dec 2026: the small-tool cards and the ability tiles carry short recordings (video[data-loop]). They are silent and
   loop, and they only run while their page is on screen; with reduced motion they stay on their poster. */
(() => {
  'use strict';
  const vids = [...document.querySelectorAll('video[data-loop]')];
  if (!vids.length || !('IntersectionObserver' in window)) return;
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  vids.forEach(v => { v.muted = true; v.loop = true; v.playsInline = true; v.removeAttribute('autoplay'); });
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.intersectionRatio >= 0.5 && !still) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    else if (!v.paused) v.pause();
  }), { threshold: [0, 0.5, 1] });
  vids.forEach(v => io.observe(v));
})();
