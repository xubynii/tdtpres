/* The hands: halftone cut-outs that act on each page, like a stop-motion puppet show.
   Sinnie, 4 Dec 2026 (second review): the resting pen hand is gone from every page. The pen comes in only for a job and
   leaves when it is done: it writes the Rossi quotation (and only the quotation), it touches the rule books and the four
   tool windows as they are selected. Other hands still carry the collage pieces in (pinch, palm), bring cards to the
   library, reach into the city on the title page, tear the cover off the question page, and bring a phone to the code
   at the end. Everything moves in frames, 12 a second, never eased, and rests with a small "boil". */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const G = window.gsap || null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FRAME = 84, BOIL = [[0, 0, 0], [1.2, -0.8, 0.7], [-0.9, 1, -0.6]];
  /* each pose: its picture, where its grip or tip is (fraction of the picture), how wide it is, which edge it comes from */
  const POSES = {
    pen:   { src: 'images/c-hand.png',  tip: [0.004, 0.149], w: 'clamp(170px, 15vw, 330px)', from: 'right', lean: true },
    pinch: { src: 'images/hd-pinch.png', tip: [0.27, 0.02],   w: 'clamp(84px, 7vw, 150px)',   from: 'bottom' },
    palm:  { src: 'images/hd-palm.png', tip: [0.5, 0.06],    w: 'clamp(130px, 11vw, 240px)', from: 'bottom' },
    tap:   { src: 'images/hd-tap.png',  tip: [0.614, 0.985], w: 'clamp(86px, 6.8vw, 148px)', from: 'top' },
    card:  { src: 'images/hd-card.png', tip: [0.77, 0.08],   w: 'clamp(84px, 7vw, 150px)',   from: 'bottom' },
    phone: { src: 'images/hd-phone.png', tip: [0.0, 0.52],   w: 'clamp(220px, 21vw, 440px)', from: 'right' },   // fourth review, "flip to see phone screen": people/gen.ps1 -name HQ, the screen toward us with its scanning frame
    /* the planning hands on the title (Sinnie, 4 Dec, third review: "i dont know what the hands are doing right now on the
       home page"): people/gen.ps1 -name HB (from the top, fingers down) and HC (from the bottom), each doing one thing
       to the city. `down` = the picture already points down, so from the top it is not turned. */
    pencil: { src: 'images/hd-pencil.png', tip: [0.80, 0.99],  w: 'clamp(110px, 9vw, 200px)',  from: 'top', down: true },
    block:  { src: 'images/hd-block.png',  tip: [0.52, 0.99],  w: 'clamp(100px, 8.5vw, 190px)', from: 'top', down: true },
    ruler:  { src: 'images/hd-ruler.png',  tip: [0.53, 0.98],  w: 'clamp(150px, 12vw, 270px)',  from: 'top', down: true },
    lens:   { src: 'images/hd-lens.png',   tip: [0.45, 0.85],  w: 'clamp(100px, 8.5vw, 190px)', from: 'top', down: true },
    push:   { src: 'images/hd-push.png',   tip: [0.76, 0.06],  w: 'clamp(100px, 8.5vw, 190px)', from: 'bottom' },
    stylus: { src: 'images/hd-stylus.png', tip: [0.68, 0.02],  w: 'clamp(100px, 8.5vw, 190px)', from: 'bottom' },
    cutout: { src: 'images/hd-cutout.png', tip: [0.30, 0.10],  w: 'clamp(120px, 10vw, 220px)',  from: 'bottom' },
    span:   { src: 'images/hd-span.png',   tip: [0.60, 0.30],  w: 'clamp(140px, 11vw, 250px)',  from: 'bottom' },
    /* fourth review ("missing finger", "finger does not match"): two real pointing hands, back of the hand up, index finger
       out, from people/gen.ps1 -name HD; one leans left, the other right */
    point:  { src: 'images/hd-point.png',  tip: [0.14, 0.01],  w: 'clamp(90px, 7.5vw, 170px)',  from: 'bottom' },
    point2: { src: 'images/hd-point2.png', tip: [0.86, 0.01],  w: 'clamp(90px, 7.5vw, 170px)',  from: 'bottom' },
    /* fourth review, the question page: "can you just have the back of the hand": the two hands that tear the sheet,
       people/gen.ps1 -name HE, seen from above, one from each side; they come in their user's colour */
    /* fifth review: big enough that each arm runs out of the bottom of the page while the fingers hold the seam at mid-height */
    grabl:  { src: 'images/hd-grabl.png',  tip: [0.99, 0.33],  w: 'clamp(170px, 17vw, 360px)',  from: 'bottom', side: true },
    grabr:  { src: 'images/hd-grabr.png',  tip: [0.01, 0.32],  w: 'clamp(170px, 17vw, 360px)',  from: 'bottom', side: true },
  };
  const TONES = ['blue', 'violet', 'green', 'mina', 'designer'];   // the other users' hands, one colour each (the sticker edges of the persona cut-outs)
  const layer = document.createElement('div');
  layer.id = 'hands'; layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const hands = [];
  let B = null, off = false, tick = 0;
  const W = () => innerWidth, Hh = () => innerHeight;

  function make(pose, tone) {
    const p = POSES[pose];
    const el = document.createElement('div');
    el.className = 'hand'; el.dataset.pose = pose; el.dataset.tone = tone || '';
    el.style.width = p.w; el.style.transformOrigin = `${p.tip[0] * 100}% ${p.tip[1] * 100}%`;   // it turns about its tip
    const img = document.createElement('img');
    img.src = tone && ['pinch', 'palm', 'card', 'grabl', 'grabr'].includes(pose) ? p.src.replace('.png', `-${tone}.png`) : p.src;   // only these come in a user's colour; the planning hands each have their own
    img.alt = ''; img.draggable = false;
    el.appendChild(img);
    layer.appendChild(el);
    const h = { el, pose, tone: tone || '', x: null, y: 0, r: 0, flip: false, shown: false, moving: false, timer: 0, job: 0 };
    hands.push(h);
    return h;
  }
  const get = (pose, tone = '') => hands.find(h => h.pose === pose && h.tone === tone && !h.job) || make(pose, tone);
  const pen = () => get('pen');
  function put(h, x, y, r) {
    const w = h.el.offsetWidth, hh = h.el.offsetHeight, t = POSES[h.pose].tip;
    const tx = h.flip ? (1 - t[0]) * w : t[0] * w;
    h.el.style.transform = `translate(${(x - tx).toFixed(1)}px, ${(y - t[1] * hh).toFixed(1)}px) rotate(${r.toFixed(2)}deg)${h.flip ? ' scaleX(-1)' : ''}`;
  }
  const show = (h, on) => { h.shown = on; h.el.classList.toggle('on', on); };
  /* where a hand waits off the page, by the edge its arm comes from */
  function away(h, near) {
    const w = h.el.offsetWidth || 150, hh = h.el.offsetHeight || 300, f = h.dir || POSES[h.pose].from;
    const x = near ? near[0] : W() * 0.6, y = near ? near[1] : Hh() * 0.6;
    if (f === 'right') return [W() + 40, y];
    if (f === 'top') return [x, -hh - 30];
    if (f === 'left') return [-w - 40, y];
    return [x, Hh() + hh + 30];
  }
  const lean = x => Math.max(0, Math.min(1, (x / W() - 0.55) / 0.4)) * 38;   // the pen near the right edge: the arm comes up from below
  function stop(h) { clearTimeout(h.timer); h.timer = 0; h.moving = false; }

  /* a hop: 3 to 8 frames in an arc, with a little jitter, then (optionally) a tap of two frames */
  function hop(h, to, o = {}) {
    stop(h);
    if (h.x === null) [h.x, h.y] = away(h, to);
    const x0 = h.x, y0 = h.y, r0 = h.r, show_ = o.show !== false;
    const r1 = o.r != null ? o.r : POSES[h.pose].lean && show_ ? lean(to[0]) : h.pose === 'pen' ? 30 : h.rot || 0;
    const d = Math.hypot(to[0] - x0, to[1] - y0);
    const n = o.jump || reduce ? 1 : Math.max(3, Math.min(8, Math.round(d / 120)));
    let i = 0;
    if (show_) show(h, true);
    h.moving = true;
    (function frame() {
      i++;
      const p = i / n, e = 1 - (1 - p) * (1 - p), last = i >= n;
      h.x = x0 + (to[0] - x0) * e; h.y = y0 + (to[1] - y0) * e; h.r = r0 + (r1 - r0) * e;
      const lift = last ? 0 : -Math.sin(Math.PI * p) * Math.min(54, d * 0.14);
      const j = last ? [0, 0, 0] : [(Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5];
      put(h, h.x + j[0], h.y + lift + j[1], h.r + j[2]);
      if (!last) { h.timer = setTimeout(frame, FRAME); return; }
      if (show_ && o.tap && n > 1) {                       // arrived at something: tap it, two frames down and up
        put(h, h.x + 2, h.y + 6, h.r + 1.5);
        h.timer = setTimeout(() => { put(h, h.x, h.y, h.r); h.moving = false; if (o.done) o.done(); }, FRAME * 2);
        return;
      }
      h.moving = false;
      if (!show_) show(h, false);
      if (o.done) o.done();
    })();
  }
  const leave = (h, done) => { h.job = 0; if (h.shown || h.moving) hop(h, away(h, [h.x, h.y]), { show: false, done }); else if (done) done(); };
  /* a stroke: the tip runs along a line, frame by frame, with a writer's wobble; each() sees every frame's x */
  function stroke(h, from, to, o = {}) {
    stop(h);
    const n = Math.max(o.min || 4, Math.min(o.max || 14, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / (o.pace || 28))));
    let i = 0;
    h.moving = true;
    (function frame() {
      i++;
      const p = i / n, last = i >= n;
      h.x = from[0] + (to[0] - from[0]) * p; h.y = from[1] + (to[1] - from[1]) * p;
      const j = last ? [0, 0] : [(Math.random() - 0.5) * 3, (Math.random() - 0.5) * 4];
      put(h, h.x + j[0], h.y + j[1], h.r + (last ? 0 : (Math.random() - 0.5) * 3));
      if (o.each) o.each(h.x, p);
      if (!last) { h.timer = setTimeout(frame, FRAME); return; }
      h.moving = false;
      if (o.done) o.done();
    })();
  }
  /* the resting boil */
  if (!reduce) setInterval(() => {
    if (document.hidden) return;
    tick++;
    hands.forEach((h, n) => { if (h.shown && !h.moving && h.x !== null) { const b = BOIL[(tick + n) % 3]; put(h, h.x + b[0], h.y + b[1], h.r + b[2]); } });
  }, 250);

  /* ---------- what is on the page ---------- */
  const local = (r, s) => { const o = s.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.width, r.height]; };   // the page may still be scrolling into place
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !e.classList.contains('wait'); };
  const spot = (e, k) => {                                // data-hand: "x y" in % of the element, "no", or "step:x y;step:x y"
    const v = e.dataset.hand;
    if (!v || v === 'no') return null;
    if (!v.includes(':')) return v.split(' ').map(Number);
    const m = v.split(';').map(q => q.trim().split(':')).find(a => +a[0] === k);
    return m && m[1].trim() !== 'no' ? m[1].trim().split(' ').map(Number) : null;
  };
  const litAt = (s, k) => $$('[data-focus]', s).filter(e => e.dataset.focus.split(' ').includes(String(k)));
  const gesture = (s, name) => { const m = (s.dataset.gesture || '').match(new RegExp('(?:^|\\s)' + name + '(?::([\\d,]+))?(?=\\s|$)')); return m ? (m[1] ? m[1].split(',').map(Number) : true) : null; };
  const on = (s, name, k) => { const g = gesture(s, name); return g === true || (Array.isArray(g) && g.includes(k)); };
  /* things the finger taps on step k: lit elements inside a [data-gesture~="tap"] container (a step number, a part of
     the screen, a check). The finger comes from the nearest edge and touches the thing's rim, so it covers nothing:
     from above it leans right and touches the upper-right rim; from the right it points left at the row's end;
     from the left (the code to scan) it points right. */
  function taps(s, k) {
    if (k < 1) return [];
    const inside = litAt(s, k).filter(e => (e.closest('[data-gesture~="tap"]') || e.matches('[data-gesture~="tap"]')) && visible(e));
    return inside.map(e => {
      const b = $(':scope > b', e) || e;                                         // a numbered step's circle, a screen part's label
      const [x, y, w, hh] = local(b.getBoundingClientRect(), s), at = spot(e, k);
      if (at) return { at: [x + w * at[0] / 100, y + hh * at[1] / 100], from: 'top', r: 28 };
      const cx = x + w / 2, cy = y + hh / 2;
      if (cy < Hh() * 0.42) return { at: [x + w * 0.84, y + hh * 0.16], from: 'top', r: 28 };
      if (cx > W() * 0.55) return { at: [x + w - 6, cy], from: 'right', r: 90 };
      return { at: [x + 6, cy], from: 'left', r: -90 };
    });
  }

  /* ---------- the gestures ---------- */
  let cur = () => null, stepOf = () => 0;
  const alive = (s, k) => !off && cur() === s && (k == null || stepOf(s) === k);
  const written = new WeakSet();
  let seq = 0;                                            // every step change starts a new sequence; old frames check it and stop

  /* the quotation: its words are inked as the pen passes them, three lines at a time (data-gesture="write" on the page).
     Only the quotation: the source line under it is not written (Sinnie, 4 Dec review). When it is done the pen leaves. */
  function writeQuote(s, done) {
    const q = $('blockquote p', s), ws = q ? $$('.w', q) : [], h = pen();
    if (!ws.length || reduce || written.has(s)) { if (done) done(false); return; }
    written.add(s);
    h.job = 1;
    const lines = [];                                     // words grouped by line
    ws.forEach(w => { const r = w.getBoundingClientRect(); const L = lines.find(l => Math.abs(l.top - r.top) < r.height * 0.5); if (L) L.ws.push(w); else lines.push({ top: r.top, ws: [w] }); });
    lines.sort((a, b) => a.top - b.top);
    const groups = []; for (let i = 0; i < lines.length; i += 3) groups.push(lines.slice(i, i + 3));
    const mySeq = seq;
    let gi = 0;
    const group = () => {
      if (seq !== mySeq || !alive(s, 0)) { ws.forEach(w => w.classList.remove('ink')); leave(h); return; }   // the talk moved on: the rest appears at once
      if (gi >= groups.length) { ws.forEach(w => w.classList.remove('ink')); h.timer = setTimeout(() => leave(h), FRAME * 5); if (done) done(true); return; }
      const Gp = groups[gi++], o = s.getBoundingClientRect(), last = Gp[Gp.length - 1];
      const y = last.ws[0].getBoundingClientRect().bottom - o.top - 5;
      const x0 = Math.min(...Gp.map(L => L.ws[0].getBoundingClientRect().left)) - o.left + 2;
      const x1 = Math.max(...Gp.map(L => L.ws[L.ws.length - 1].getBoundingClientRect().right)) - o.left + 4;
      const lefts = Gp.map(L => L.ws.map(w => w.getBoundingClientRect().left - o.left + 6));
      const each = x => Gp.forEach((L, j) => L.ws.forEach((w, i) => { if (x >= lefts[j][i]) w.classList.remove('ink'); }));
      hop(h, [x0, y], { done: () => stroke(h, [x0, y], [x1, y], { pace: 130, min: 4, max: 8, each, done: () => { each(1e9); group(); } }) });
    };
    group();
  }
  /* a piece of the collage is carried into place by another user's hand (data-carry="card" for the library cards; otherwise
     the pose follows where the piece lands: high on the page, a pinch reaches down from the top edge and holds it by its top;
     anywhere else an open palm comes up from the bottom edge and carries it from below, so no hand floats mid-page) */
  let carries = 0, flying = 0;
  function carry(e, s) {
    if (!G || reduce || off || cur() !== s) return false;
    const [, py] = local(e.getBoundingClientRect(), s);
    const pose = e.dataset.carry === 'card' ? 'card' : py < Hh() * 0.42 ? 'pinch' : 'palm';
    const tone = e.dataset.tone != null ? e.dataset.tone : TONES[carries % TONES.length];
    const n = carries++;
    const h = get(pose, tone), mySeq = seq;
    h.job = 1; flying++;
    h.dir = pose === 'pinch' ? 'top' : 'bottom'; h.rot = pose === 'pinch' ? 180 : 0;
    const grip = () => {
      const [x, y, w, hh] = local(e.getBoundingClientRect(), s);
      if (pose === 'palm') return [x + w * 0.5, y + hh - Math.min(10, hh * 0.05)];
      if (pose === 'card') return [x + w * 0.5, y + hh * 0.5];
      return [x + w * (e.matches('.bubble, figure.voice') ? 0.82 : 0.5), y + 2];
    };
    const edgeOff = () => {                               // the piece starts where the hand comes from
      const [x, y, w, hh] = local(e.getBoundingClientRect(), s), f = h.dir;
      if (f === 'top') return { y: -(y + hh + 40) };
      if (f === 'right') return { x: W() - x + 40 };
      if (f === 'left') return { x: -(x + w + 40) };
      return { y: Hh() - y + 40 };
    };
    const from = edgeOff(), k = stepOf(s);
    const delay = 0.3 * (n % 4);
    G.set(e, from);                                       // off the page until its hand arrives
    e.classList.add('carrying');
    const t = G.to(e, Object.assign({ x: 0, y: 0, duration: 0.6, delay, ease: 'steps(6)', clearProps: 'transform',
      onStart: () => { show(h, true); h.el.classList.add('busy'); },
      onUpdate: () => { if (seq !== mySeq) { t.progress(1); return; } const [gx, gy] = grip(); h.x = gx; h.y = gy; h.r = h.rot; put(h, gx, gy, h.rot); h.moving = true; },
      onComplete: () => {
        e.classList.remove('carrying'); flying = Math.max(0, flying - 1);
        h.moving = false; h.el.classList.remove('busy'); const [gx, gy] = grip(); h.x = gx; h.y = gy; put(h, gx, gy, h.rot);
        h.timer = setTimeout(() => { leave(h); if (seq === mySeq && alive(s, k) && !flying) visit(s, k); }, FRAME * 4);   // then the pen's own job on this step, if it has one
      } }));
    return true;
  }
  /* the pen visits each lit card in turn (data-gesture="visit:1" or "visit:2,3,4" on the page): it touches the card's lower
     corner, the card lights while the pen is on it (.hit), the last stays lit, and the pen leaves. Cards on the left are
     touched from the left, with the hand mirrored, so the arm never crosses the drawing. Sinnie, 4 Dec (page 4): "have
     the hand point at these instead of the yellow dot", "can these light up when they are pointed to"; (page 5, review 2):
     "have it point at each tool here and add an animation where each tool is selected". */
  function visit(s, k) {
    if (!on(s, 'visit', k) || reduce || off) return false;
    const cards = litAt(s, k).filter(e => e.querySelector('.card') && visible(e));
    if (!cards.length) return false;
    const order = cards.slice().sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); });
    const h = pen(), mySeq = seq;
    h.job = 1;
    let i = 0, prev = null;
    const next = () => {
      if (seq !== mySeq || !alive(s, k)) { cards.forEach(c => c.classList.remove('hit')); leave(h); return; }
      if (prev) prev.classList.remove('hit');
      if (i >= order.length) { if (prev) prev.classList.add('hit'); h.timer = setTimeout(() => { if (seq === mySeq) leave(h); }, FRAME * 10); return; }   // the last card stays lit; the pen goes
      const e = order[i++], c = e.querySelector('.card'), [x, y, w, hh] = local(c.getBoundingClientRect(), s);
      const left = x + w / 2 < W() / 2;
      h.flip = left; h.dir = left ? 'left' : 'right';
      e.classList.add('hit'); prev = e;
      hop(h, left ? [x + 10, y + hh - 8] : [x + w - 10, y + hh - 8], { tap: true, r: left ? -6 : 8, done: () => { h.timer = setTimeout(next, FRAME * 7); } });
    };
    next();
    return true;
  }
  /* several users bring cards to one spot (data-gesture="contribute:3" on the page: step 3, to the lit element or the drawing's centre) */
  function contribute(s, k) {
    if (!on(s, 'contribute', k) || reduce) return false;
    const art = $('.art', s) || s;                        // the cards go to the middle of the drawing: the shared library
    const [ax, ay, aw, ah] = local(art.getBoundingClientRect(), s);
    const to = [ax + aw * 0.5, ay + ah * 0.46];
    const mySeq = seq;
    ['blue', 'violet', 'green'].forEach((tone, i) => {
      const h = get('card', tone); h.job = 1;
      h.x = null;
      const side = i === 0 ? [to[0] - 150, to[1] + 40] : i === 1 ? [to[0] + 160, to[1] + 20] : [to[0] + 10, to[1] + 90];
      setTimeout(() => {
        if (seq !== mySeq) { h.job = 0; return; }
        hop(h, side, { tap: true, done: () => { h.timer = setTimeout(() => { if (seq === mySeq) leave(h); }, 900 + i * 200); } });
      }, 350 * i);
    });
    return true;
  }
  /* the finger taps the lit step number, screen part or check (data-gesture="tap" on the container) */
  function tapAll(s, k) {
    const ts = taps(s, k);
    if (!ts.length) return false;
    const h = get('tap'); h.job = 1;
    const mySeq = seq;
    let i = 0;
    const next = () => {
      if (seq !== mySeq) { h.job = 0; return; }
      if (i >= ts.length) { h.timer = setTimeout(() => { if (seq === mySeq) leave(h); }, FRAME * 8); return; }   // tapped: the finger goes back out
      const t = ts[i++];
      if (h.x === null || !h.shown) h.dir = t.from;
      hop(h, t.at, { tap: true, r: t.r, done: () => { h.timer = setTimeout(next, FRAME * 3); } });
    };
    next();
    return true;
  }
  /* the closing page (data-gesture="scan:4"): a hand with a phone comes in from the right and moves left to the code,
     as if to scan it (Sinnie, 4 Dec review: "have a hand with a phone that goes to the left to scan the QR code") */
  function scan(s, k) {
    if (!on(s, 'scan', k) || reduce || off) return false;
    const qr = $('.qr', s);
    if (!qr || !visible(qr)) return false;
    const busy = hands.find(h => h.pose === 'phone' && h.job);
    if (busy && busy.shown) return true;                   // already at the code (data-gesture="scan": it comes on entry and stays)
    const [x, y, w, hh] = local(qr.getBoundingClientRect(), s);
    const h = get('phone'); h.job = 1; h.dir = 'right'; h.x = null;
    const mySeq = seq;
    hop(h, [x + w + 32, y + hh * 0.45], { r: 0, done: () => { h.timer = setTimeout(() => { if (seq === mySeq) { put(h, h.x - 6, h.y, h.r); flash(); } }, FRAME * 4); } });
    return true;
  }
  /* fifth review, "add a flash to show a picture taken": the phone takes its picture of the code, a white flash over the page */
  function flash() {
    const G = window.gsap;
    if (!G || reduce) return;
    const f = document.createElement('div'); f.className = 'flash'; document.body.appendChild(f);
    G.timeline({ onComplete: () => f.remove() }).to(f, { opacity: 0.92, duration: 0.06, ease: 'none' }).to(f, { opacity: 0, duration: 0.55, ease: 'power2.out' });
  }
  /* the title (data-gesture="plan"): hands reach in from the edges and the top and set towers into the city, people
     designing and planning it together (Sinnie, 4 Dec review: "add hands around the edge here and on the top to show
     people designing and planning the city"). They stay at the edges, boiling, while the page is on. */
  function plan(s) {
    if (!on(s, 'plan', 0) || reduce) return false;
    const mySeq = seq;
    /* fifth review: "for all the hands and the person, have them show up from the start and the animation is them
       removing from the screen". Everything is in place on the first frame; after a beat the hands withdraw to their
       edges one by one and the person walks out of the bottom of the page. */
    const HOLD = 2600, G = window.gsap, here = () => B && B.slides[B.cur()] === s;
    const people = $$('.cut', s);
    if (G) { G.killTweensOf(people); G.set(people, { yPercent: 0, xPercent: 0, autoAlpha: 1 }); }
    setTimeout(() => { if (G && here()) G.to(people, { yPercent: 120, xPercent: -8, duration: 0.8, ease: 'steps(8)' }); }, HOLD + 900);
    if (off) return true;
    /* each hand does one thing to the city: draws a line, sets a tower block down, looks close with a glass, lays a scale
       rule, pushes a block into place, marks with a stylus, holds a cut-out plan, measures a distance */
    /* third review: the bottom hands reach further in (they were hardly visible), the two outer ones just point, the
       hand on the right comes in from the side (fingers toward the page) */
    const SPOTS = [[0.40, 0.30, 'pencil', '', 'top'], [0.62, 0.24, 'block', '', 'top'], [0.84, 0.28, 'lens', '', 'top'], [0.30, 0.70, 'point', '', 'bottom'], [0.57, 0.74, 'stylus', '', 'bottom'], [0.82, 0.70, 'point2', '', 'bottom'], [0.90, 0.52, 'cutout', '', 'right'], [0.50, 0.42, 'ruler', '', 'top']];
    SPOTS.forEach(([fx, fy, pose, tone, from, rot], i) => {
      const h = get(pose, tone); h.job = 1; h.dir = from; h.x = null;
      h.rot = rot != null ? rot : from === 'top' ? (POSES[pose].down ? 0 : 180) : from === 'right' ? -90 : 0;
      hop(h, [W() * fx, Hh() * fy], { jump: true, r: h.rot });                                   // there from the start
      h.timer = setTimeout(() => { if (seq === mySeq && here()) leave(h); }, HOLD + i * 260);    // then away, one by one
    });
    return true;
  }
  /* a hand for a drawing to drive (the torn cover on the question page, figures.js): shown at once, put where told, then sent away */
  function proxy(pose, tone, from) {
    const h = get(pose, tone); h.job = 1; h.dir = from; h.rot = POSES[pose].side ? 0 : from === 'top' ? 180 : from === 'right' ? -90 : from === 'left' ? 90 : 0;   // a bottom-type picture turned so its fingers point into the page; a side picture already does
    return {
      put(x, y, r) { if (off) return; if (!h.shown) show(h, true); h.x = x; h.y = y; h.r = r == null ? h.rot : r; h.moving = true; put(h, x, y, h.r); },
      rest() { h.moving = false; },
      leave() { leave(h); },
      get hand() { return h; },
    };
  }

  /* ---------- the page and its steps ---------- */
  function enter(s) {                                     // step 0 of a page, once it has settled
    const mySeq = seq;
    hands.forEach(h => { if (!h.job) leave(h); });
    if (off) { leave(pen()); return; }
    if (on(s, 'write', 0) && !written.has(s)) { setTimeout(() => { if (seq === mySeq && alive(s, 0)) writeQuote(s); }, 900); return; }
    plan(s);
    setTimeout(() => { if (seq === mySeq && alive(s, 0)) scan(s, 0); }, 600);
  }
  /* every sentence starts a new sequence first, then the pieces that enter on it set off (arrive), so a carry is
     never cut short by the sequence it belongs to (4 Dec, review: pieces snapped in and the hand flashed) */
  function step(s, k, jump, arrive) {
    seq++; carries = 0; flying = 0;
    $$('.hit', s).forEach(e => e.classList.remove('hit'));
    if (k > 0) $$('.w.ink', s).forEach(w => w.classList.remove('ink'));   // a quotation still being written appears at once
    hands.forEach(h => { if (!h.el.classList.contains('busy')) leave(h); });
    if (arrive) arrive();
    if (k === 0 && !jump) { enter(s); return; }
    if (off) return;
    tapAll(s, k); contribute(s, k); scan(s, k);
    if (!flying) visit(s, k);                             // with a piece still in flight the pen waits for it to be put down
  }
  function setOff(v) { off = v; if (off) hands.forEach(h => leave(h)); else if (cur()) step(cur(), stepOf(cur()), true); }

  window.HANDS = {
    setup(board) { B = board; cur = () => board.slides[board.cur()]; stepOf = s => board.step.get(s) || 0; },
    enter, step, carry, proxy, setOff, get off() { return off; },
    resize() {},
    poses: Object.keys(POSES),
  };
})();
