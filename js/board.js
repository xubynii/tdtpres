/* The board as a talk, one sentence at a time.
   Each page's script is a list of <p> in its notes; each press of → moves to the
   next sentence and lights the part of the page it speaks about (data-focus).
   Practice mode shows the script (S) and the timer (T); present mode (F) shows
   only the pages and the faint chapter bar. */
(() => {
  'use strict';
  const G = window.gsap || null;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const slides = $$('.slide');
  const spoken = slides.filter(s => +s.dataset.time > 0);
  const TOTAL = spoken.reduce((a, s) => a + +s.dataset.time, 0);
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sentences = s => $$('aside.notes p', s);
  const CLEAR = 'opacity,visibility,transform';
  /* Stop motion is for the black-and-white collage only (hand, cut-out people, speech bubbles):
     they move in steps. Drawings, focus and everything else move smoothly. */

  /* ---------- an eyebrow on every page: its chapter, before the headline (Sinnie, 4 Dec, third review, on the
     "Pain point" label: "add a title for each slide like this") ---------- */
  const EYEBROW = { 'The question': 'The question', 'Pain points and background research': 'Pain point', 'The proposal': 'Our proposal', 'The toolkit now and demo': 'The toolkit now', 'Three tower designs': 'Three tower designs', 'Reflection': 'Reflection', 'Next': 'Next' };
  for (const s of slides) {
    const label = EYEBROW[s.dataset.chapter];
    if (!label || s.classList.contains('title') || s.classList.contains('refs-slide') || $('.eyebrow', s)) continue;
    const msg = $('.foot .msg', s);
    if (msg) { const b = document.createElement('b'); b.className = 'eyebrow'; b.textContent = label; msg.prepend(b); }
    else { const p = document.createElement('p'); p.className = 'eyebrow'; p.textContent = label; s.prepend(p); }
  }

  /* ---------- drawings and entrances, by page ---------- */
  const intros = new Map(), loops = new Map(), resets = new Map();
  const push = (m, k, v) => { if (v) m.set(k, (m.get(k) || []).concat(v)); };
  for (const host of $$('[data-fig]')) {
    const slide = host.closest('.slide'), fn = (window.FIGS || {})[host.dataset.fig];
    if (!fn) continue;
    try { const r = fn(host) || {}; push(intros, slide, r.intro); push(loops, slide, r.loop); push(resets, slide, r.reset); }
    catch (e) { console.error('drawing ' + host.dataset.fig, e); }
  }
  if (G) for (const s of slides) {
    const t = G.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.5 } });
    const q = $('blockquote p', s);
    if (q) {                                             // one large line: its words arrive in order
      const wrap = node => { for (const n of [...node.childNodes]) { if (n.nodeType === 3) { const f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.append(' '); else { const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = w; f.append(sp); } }); n.replaceWith(f); } else wrap(n); } };
      wrap(q);
      const ws = $$('.w', q);
      if ((s.dataset.gesture || '').split(' ').includes('write') && !reduce) ws.forEach(w => w.classList.add('ink'));   // the pen inks these words as it passes (hands.js)
      else t.from(ws, { autoAlpha: 0, y: 26, stagger: Math.min(0.055, 2.4 / ws.length), duration: 0.6, clearProps: CLEAR }, 0.1);   // a long quote still arrives within ~3 s
    }
    const cuts = $$('.cut:not([data-enter]):not([data-stay])', s), bub = $('.bubble:not([data-enter])', s);    // collage pieces are put down in frames, not eased; those with data-enter wait for their sentence
    if (bub) t.from(bub, { autoAlpha: 0, scale: 0.9, rotation: -1.5, duration: 0.28, ease: 'steps(3)', clearProps: CLEAR }, 0);
    if (cuts.length) {
      t.from(cuts, { autoAlpha: 0, duration: 0.01, stagger: 0.22, clearProps: 'opacity,visibility' }, 0.2);
      t.from(cuts, { yPercent: 16, rotation: -6, duration: 0.5, ease: 'steps(5)', stagger: 0.22, clearProps: 'transform' }, 0.2);
    }
    const shots = $$('.shots figure, .lay .plate, .lay .nums, .lay .sign, .lay .checks li, .demo li:not([data-focus]), .art > .open', s);
    if (shots.length) t.from(shots, { autoAlpha: 0, y: 26, stagger: 0.1, clearProps: CLEAR }, 0.1);
    /* the demo strip's own step carries data-focus, whose opacity transition would hold it back (it came in late): it only rises */
    $$('.demo li[data-focus]', s).forEach(li => t.from(li, { y: 26, duration: 0.5, clearProps: 'transform' }, 0.1 + 0.1 * [...li.parentNode.children].indexOf(li)));
    const frame = $('.screen .frame', s);
    if (frame) t.from(frame, { autoAlpha: 0, scale: 0.97, duration: 0.7, clearProps: CLEAR }, 0.1);
    const qs = $$('.qs li, .join', s);
    if (qs.length) t.from(qs, { autoAlpha: 0, y: 22, stagger: 0.14, clearProps: CLEAR }, 0.1);
    const lead = $$('.lead > *', s).flatMap(e => (e.tagName === 'H1' ? [...e.children] : [e]));
    if (lead.length) t.from(lead, { autoAlpha: 0, y: 24, stagger: 0.09, duration: 0.7, clearProps: CLEAR }, 0.1);
    const msg = $('.msg', s);
    if (msg) t.from(msg, { autoAlpha: 0, y: 18, duration: 0.6, clearProps: CLEAR }, 0.25);
    if ($('.tear', s)) t.shiftChildren(2.7);                // a torn cover (figures.js, FIGS.tear) comes off first; the page arrives behind it
    if (t.duration()) push(intros, s, t);
  }

  /* ---------- steps: which sentence, and what it lights ---------- */
  /* The collage takes part: a piece with data-enter="k" is put down on sentence k (and taken away
     again below it, or from data-leave on), in frames like the rest of the collage. */
  $$('[data-enter]').forEach(e => { if (+e.dataset.enter > 0) e.classList.add('wait'); });
  function pop(e) {
    if (!G || reduce) return;
    if (e.matches('.bubble')) G.from(e, { autoAlpha: 0, scale: 0.9, rotation: -1.5, duration: 0.28, ease: 'steps(3)', clearProps: CLEAR });
    else if (e.matches('.cut, .piece')) G.from(e, { autoAlpha: 0, yPercent: 16, rotation: -6, duration: 0.5, ease: 'steps(5)', clearProps: CLEAR });
    else if (e.children.length > 3) G.from([...e.children], { autoAlpha: 0, y: 14, stagger: 0.04, duration: 0.3, ease: 'steps(3)', clearProps: CLEAR });
    else G.from(e, { autoAlpha: 0, y: 18, rotation: -1, duration: 0.4, ease: 'steps(4)', clearProps: CLEAR });
  }
  function arrivals(slide, k) {
    for (const e of $$('[data-enter], [data-leave]', slide)) {
      const a = +(e.dataset.enter || 0), b = e.dataset.leave ? +e.dataset.leave : Infinity;
      const want = k >= a && k < b, shown = !e.classList.contains('wait');
      if (want === shown) continue;
      e.classList.toggle('wait', !want);
      if (want && slide === slides[cur]) {
        if (!(e.dataset.carry != null && window.HANDS && window.HANDS.carry(e, slide))) pop(e);   // carried in by a hand, or put down
        if (e.dataset.burst != null && !reduce) setTimeout(() => { if (!e.classList.contains('wait') && slide === slides[cur]) burst(e, slide); }, 900);
      }
    }
  }
  /* a burst of the kit's colours round a piece as it lands (Sinnie, 4 Dec, second review, the proposal page: "add animation
     here: revelation or celebration vibes"): a ring and 26 paper bits fly out in frames, then are gone */
  function burst(e, slide) {
    if (!G) return;
    const r = e.getBoundingClientRect(), sr = slide.getBoundingClientRect();
    const cx = r.left + r.width / 2 - sr.left, cy = r.top + r.height / 2 - sr.top;
    const host = document.createElement('div'); host.className = 'burst'; host.style.left = cx + 'px'; host.style.top = cy + 'px';
    const COLS = ['#00A9D5', '#FF6B49', '#F4C42F', '#8A5CF6', '#E045C2'];
    const ring = document.createElement('b'); host.append(ring);
    const bits = [];
    for (let i = 0; i < 26; i++) { const b = document.createElement('i'); b.style.background = COLS[i % 5]; if (i % 3 === 0) b.style.borderRadius = '50%'; host.append(b); bits.push(b); }
    slide.append(host);
    const R = Math.max(r.width, r.height) * 0.55;
    G.fromTo(ring, { scale: 0.2, autoAlpha: 0.9 }, { scale: 1, autoAlpha: 0, duration: 0.7, ease: 'steps(7)', width: R * 2, height: R * 2 });
    bits.forEach((b, i) => {
      const a = (i / 26) * Math.PI * 2 + (i % 2) * 0.12, d = R * (0.8 + (i % 4) * 0.18);
      G.fromTo(b, { x: 0, y: 0, rotation: 0, autoAlpha: 1, scale: 0.6 }, { x: Math.cos(a) * d, y: Math.sin(a) * d + 30, rotation: 90 + i * 23, scale: 1, autoAlpha: 0, duration: 1.1 + (i % 3) * 0.2, ease: 'steps(8)', delay: (i % 5) * 0.03 });
    });
    setTimeout(() => host.remove(), 1700);
  }
  const step = new Map();
  function apply(slide, k) {
    step.set(slide, k);
    slide.dataset.step = k;
    const marked = $$('[data-focus]', slide);
    const has = e => e.dataset.focus.split(' ').includes(String(k));
    const focusing = k > 0 && marked.some(has);          // step 0 shows everything
    slide.classList.toggle('focusing', focusing);
    marked.forEach(e => e.classList.toggle('lit', focusing && has(e)));
    const arrive = () => arrivals(slide, k);
    if (slide !== slides[cur]) { arrive(); return; }
    script(); chapters();
    if (window.HANDS) window.HANDS.step(slide, k, false, arrive); else arrive();   // the hands start the sentence's sequence, then the pieces set off
  }

  const played = new Set();
  function play(slide, again) {
    if (!G) return;
    if (!played.has(slide) || again) {
      (resets.get(slide) || []).forEach(f => (reduce ? 0 : f()));
      (intros.get(slide) || []).forEach(tl => (reduce ? tl.progress(1) : tl.play(0)));
    }
    played.add(slide);
    if (!reduce) loops.forEach((ls, s) => ls.forEach(l => (s === slide ? l.play() : l.pause())));
  }

  /* ---------- the hands live in js/hands.js; here only the button, the key and the cut-outs' boil ---------- */
  const HANDS = window.HANDS, btnHand = $('#btn-hand');
  const BOIL = [[0, 0, 0], [1.2, -0.8, 0.7], [-0.9, 1, -0.6]];
  let boilTick = 0;
  function setHand(on) { if (HANDS) HANDS.setOff(!on); if (btnHand) btnHand.setAttribute('aria-pressed', String(on)); }
  if (btnHand) btnHand.addEventListener('click', () => setHand(HANDS ? HANDS.off : false));
  addEventListener('resize', () => { if (HANDS) HANDS.resize(); });
  if (!reduce) setInterval(() => {
    if (document.hidden) return;
    boilTick++;
    $$('.cut', slides[cur]).forEach((c, n) => { const b = BOIL[(boilTick + n) % 3]; c.style.translate = `${b[0]}px ${b[1]}px`; c.style.rotate = `${(b[2] * 0.5).toFixed(2)}deg`; });
  }, 250);

  /* ---------- where we are ---------- */
  let cur = 0, flying = 0;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function enter(i, k = 0) { cur = i; play(slides[i]); apply(slides[i], k); paint(); }
  const io = new IntersectionObserver(es => {
    if (performance.now() < flying) return;
    es.forEach(e => { if (!e.isIntersecting) return; const i = slides.indexOf(e.target); if (i !== cur) enter(i, 0); });
  }, { threshold: 0.55 });
  slides.forEach(s => io.observe(s));
  function go(i, k = 0) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    flying = performance.now() + 1100;
    enter(i, k);
    window.scrollTo({ top: slides[i].offsetTop, behavior: reduce ? 'auto' : 'smooth' });
  }
  function next() {
    const s = slides[cur], k = step.get(s) || 0;
    if (!timer.running && cur === 0) timer.start();
    if (k < sentences(s).length - 1) { apply(s, k + 1); return; }
    if (cur < slides.length - 1) go(cur + 1, 0);
  }
  function prev() {
    const s = slides[cur], k = step.get(s) || 0;
    if (k > 0) { apply(s, k - 1); return; }
    if (cur > 0) go(cur - 1, Math.max(0, sentences(slides[cur - 1]).length - 1));
  }

  /* ---------- timer and the time bar (practice only) ---------- */
  const clock = $('#clock'), btnTimer = $('#btn-timer');
  const timer = {
    t0: 0, acc: 0, running: false,
    now() { return this.acc + (this.running ? (performance.now() - this.t0) / 1000 : 0); },
    start() { if (!this.running) { this.t0 = performance.now(); this.running = true; } btnTimer.setAttribute('aria-pressed', 'true'); },
    stop() { if (this.running) { this.acc = this.now(); this.running = false; } btnTimer.setAttribute('aria-pressed', 'false'); },
    toggle() { this.running ? this.stop() : this.start(); },
    reset() { this.acc = 0; this.t0 = performance.now(); },
  };
  clock.addEventListener('click', () => timer.toggle());
  btnTimer.addEventListener('click', () => timer.toggle());
  let acc = 0;
  const segs = spoken.map(s => {
    const a = acc; acc += +s.dataset.time;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'seg'; b.style.flex = `${s.dataset.time} 1 0`;
    b.title = `${slides.indexOf(s) + 1} ${s.dataset.title}, ${mmss(a)} to ${mmss(acc)}`;
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => go(slides.indexOf(s)));
    $('#scale').appendChild(b);
    return { s, b, a, end: acc };
  });
  function paint() {
    const seg = segs.find(g => g.s === slides[cur]);
    segs.forEach(g => { g.b.classList.toggle('here', g === seg); g.b.classList.toggle('done', !!seg && g.end <= seg.a); });
  }
  (function tick() {
    const t = timer.now(), seg = segs.find(g => g.s === slides[cur]);
    const late = seg && timer.running && t > seg.end + 8;
    clock.textContent = `${mmss(t)} / ${mmss(TOTAL)}${late ? '  behind' : ''}`;
    clock.classList.toggle('over', t > TOTAL || !!late);
    requestAnimationFrame(tick);
  })();

  /* ---------- the chapter bar ---------- */
  const chapterNames = [...new Set(spoken.map(s => s.dataset.chapter))];
  const chapterBar = $('#chapters');
  const chEls = chapterNames.map(name => {
    const members = spoken.filter(s => s.dataset.chapter === name);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ch';
    b.style.flexGrow = String(members.reduce((a, s) => a + +s.dataset.time, 0));
    b.innerHTML = `<span class="ch-name">${name}</span><span class="ch-line"><i></i></span>`;
    b.addEventListener('click', () => go(slides.indexOf(members[0])));
    chapterBar.appendChild(b);
    return { name, members, b, fill: $('i', b) };
  });
  function chapters() {
    const s = slides[cur];
    chapterBar.classList.toggle('hidden', !s.dataset.chapter);
    chEls.forEach(c => {
      const i = c.members.indexOf(s), here = i >= 0;
      const before = chapterNames.indexOf(c.name) < chapterNames.indexOf(s.dataset.chapter);
      c.b.classList.toggle('here', here);
      const n = sentences(s).length, k = step.get(s) || 0;
      c.fill.style.width = here ? `${((i + (k + 1) / Math.max(1, n)) / c.members.length) * 100}%` : before ? '100%' : '0%';
    });
  }

  /* ---------- the script, sentence by sentence ---------- */
  const pane = $('#script'), btnScript = $('#btn-script');
  function script() {
    const s = slides[cur], ps = sentences(s), k = step.get(s) || 0, nx = slides[cur + 1];
    const words = ps.filter(p => !p.classList.contains('stage')).reduce((a, p) => a + p.textContent.trim().split(/\s+/).length, 0);
    $('#script-h').textContent = `${cur + 1} ${s.dataset.title}${s.dataset.who ? ' · ' + s.dataset.who : ''} · ${s.dataset.time} s, ${words} words${ps.length > 1 ? `, sentence ${k + 1} of ${ps.length}` : ''}`;
    $('#script-now').innerHTML = ps.map((p, i) => `<p class="${p.className} ${i === k ? 'on' : i < k ? 'said' : ''}">${p.innerHTML}</p>`).join('');
    const first = nx && sentences(nx)[0];
    $('#script-next').innerHTML = nx && first && +nx.dataset.time ? `<b>Next, ${cur + 2} ${nx.dataset.title}${nx.dataset.who ? ' · ' + nx.dataset.who : ''}:</b> ${first.textContent.trim()}` : '';
    const on = $('#script-now p.on');
    if (on && pane.classList.contains('on')) on.scrollIntoView({ block: 'nearest' });
  }
  function setScript(on) {
    if (document.body.classList.contains('presenting')) on = false;
    pane.classList.toggle('on', on);
    btnScript.setAttribute('aria-pressed', String(on));
  }
  btnScript.addEventListener('click', () => setScript(!pane.classList.contains('on')));

  /* ---------- present ---------- */
  let hideCursor = 0;
  function present(on) {
    document.body.classList.toggle('presenting', on);
    const el = document.documentElement;
    try {
      if (on) { setScript(false); setHelp(false); if (el.requestFullscreen && !document.fullscreenElement) { const p = el.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } }
      else if (document.fullscreenElement && document.exitFullscreen) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* the frame refused full screen: the page still presents in its window */ }
    go(cur, step.get(slides[cur]) || 0);
  }
  $('#btn-present').addEventListener('click', () => present(true));
  let wasFull = false;
  document.addEventListener('fullscreenchange', () => { if (wasFull && !document.fullscreenElement) document.body.classList.remove('presenting'); wasFull = !!document.fullscreenElement; });
  addEventListener('pointermove', () => {
    if (!document.body.classList.contains('presenting')) return;
    document.body.classList.add('cursor');
    clearTimeout(hideCursor);
    hideCursor = setTimeout(() => document.body.classList.remove('cursor'), 1500);
  });

  const help = $('#help'), btnHelp = $('#btn-help');
  function setHelp(on) { help.classList.toggle('on', on); btnHelp.setAttribute('aria-pressed', String(on)); }
  btnHelp.addEventListener('click', () => setHelp(!help.classList.contains('on')));
  $('#btn-prev').addEventListener('click', prev);
  $('#btn-next').addEventListener('click', next);
  const replay = $('#replay');
  if (replay) replay.addEventListener('click', () => play(slides[0], true));

  const NAV = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'ArrowLeft', 'ArrowUp', 'PageUp', 'Home', 'End'];
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key, onButton = e.target.closest && e.target.closest('button, a');
    if (onButton && (k === ' ' || k === 'Enter')) return;  // the button's own press
    if (NAV.includes(k)) e.preventDefault();
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(k)) next();
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) prev();
    else if (k === 'Home') go(0);
    else if (k === 'End') go(spoken.length - 1);
    else if (k === 's' || k === 'S') setScript(!pane.classList.contains('on'));
    else if (k === 'f' || k === 'F') present(!document.body.classList.contains('presenting'));
    else if (k === 'Escape') { if (document.body.classList.contains('presenting')) present(false); else setHelp(false); }
    else if (k === 't' || k === 'T') timer.toggle();
    else if (k === 'r' || k === 'R') timer.reset();
    else if (k === 'b' || k === 'B') play(slides[cur], true);
    else if (k === 'h' || k === 'H') setHand(HANDS ? HANDS.off : false);
    else if (k === '?') setHelp(!help.classList.contains('on'));
  });

  /* ---------- the code that opens the site ---------- */
  const qr = $('#qr');
  if (qr) {
    const url = 'https://ruijieliu6.github.io/vancouver-tower-toolbench/';
    try { new window.QRCode(qr, { text: url, width: 512, height: 512, colorDark: '#000000', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M }); }
    catch (e) { qr.textContent = 'Open the link below.'; qr.style.color = '#0B0E14'; qr.style.fontSize = '14px'; }
  }

  window.BOARD = { go, next, prev, step, slides, played, intros, loops, cur: () => cur };
  if (HANDS) HANDS.setup(window.BOARD);
  window.scrollTo(0, 0);
  enter(0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => chapters());
})();
