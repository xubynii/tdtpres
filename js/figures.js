/* The drawings, by the box they draw into (data-fig on the page).
   Each function draws its finished state as SVG, then returns
   { intro, loop, reset }: a paused GSAP timeline that builds the drawing when the
   page arrives, timelines that keep running while the page is on screen, and a
   function that puts the drawing back to its start. Without GSAP the finished
   drawing simply shows. Anything with data-focus="n" lights on step n of the script. */
(() => {
  'use strict';
  const G = window.gsap || null;
  const FIGS = (window.FIGS = {});
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (x, y, s, cls = 't', a = 'start', more = '') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${a}"${more ? ' ' + more : ''}>${esc(s)}</text>`;
  const F = v => (v == null || v === '' ? '' : ` data-focus="${v}"`);
  const n1 = v => (+v).toFixed(1);
  function mount(host, w, h, inner, vb) {
    host.innerHTML = `<svg class="dwg" viewBox="${vb || `0 0 ${w} ${h}`}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${inner}</svg>`;
    const svg = host.firstElementChild;
    svg.$ = s => svg.querySelector(s);
    svg.$$ = s => [...svg.querySelectorAll(s)];
    return svg;
  }
  const TL = (o = {}) => (G ? G.timeline(Object.assign({ paused: true, defaults: { ease: 'power3.out', duration: 0.5 } }, o)) : null);
  const LOOP = (o = {}) => (G ? G.timeline(Object.assign({ paused: true, repeat: -1, defaults: { ease: 'power2.inOut', duration: 0.6 } }, o)) : null);
  const CLEAR = 'opacity,visibility,transform';

  /** A curve from a to b with an arrow head. bend: how far its middle sits to the left of travel. */
  function arrow(a, b, o = {}) {
    const { bend = 0, ra = 0, rb = 0, col = '', cls = '', id = '', head = 13 } = o;
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = dy / L, ny = -dx / L;
    const c = [(a[0] + b[0]) / 2 + nx * bend * 2, (a[1] + b[1]) / 2 + ny * bend * 2];
    const dir = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    const d0 = dir(a, c), d1 = dir(c, b);
    const s = [a[0] + d0[0] * ra, a[1] + d0[1] * ra], e = [b[0] - d1[0] * rb, b[1] - d1[1] * rb];
    const base = [e[0] - d1[0] * head, e[1] - d1[1] * head], w = head * 0.45;
    const pts = [e, [base[0] + d1[1] * w, base[1] - d1[0] * w], [base[0] - d1[1] * w, base[1] + d1[0] * w]].map(p => p.map(n1).join(',')).join(' ');
    return `<path${id ? ` id="${id}"` : ''} class="ln thick${col ? ' s-' + col : ''} ${cls}" d="M${n1(s[0])} ${n1(s[1])}Q${n1(c[0])} ${n1(c[1])} ${n1(base[0])} ${n1(base[1])}"/><polygon class="dot ${col ? 'f-' + col : 'f-text'} ah" points="${pts}"/>`;
  }
  /* (10 Dec, eleventh review, page 11: "revise all the dotted line in all the slides": drawing a line on by its own dash
     pattern wiped a dotted or dashed line's pattern, so it drew as a solid line and only turned dotted at the end. A dotted
     line is now uncovered by a mask whose stroke draws on instead, so it stays dotted the whole time.) */
  function isDashed(el) { const a = el.getAttribute('stroke-dasharray'), c = getComputedStyle(el).strokeDasharray; return !!((a && a !== 'none') || (c && c !== 'none')); }
  function dashedPen(el, len, dur, pfx) {
    const svg = el.ownerSVGElement, NS = 'http://www.w3.org/2000/svg';
    if (!svg || !window.gsap) return null;
    let defs = svg.querySelector(':scope > defs.pen-masks');
    if (!defs) { defs = document.createElementNS(NS, 'defs'); defs.setAttribute('class', 'pen-masks'); svg.prepend(defs); }
    dashedPen.n = (dashedPen.n || 0) + 1;
    const id = pfx + dashedPen.n, m = document.createElementNS(NS, 'mask');
    m.id = id; m.setAttribute('maskUnits', 'userSpaceOnUse');
    m.setAttribute('x', '-100000'); m.setAttribute('y', '-100000'); m.setAttribute('width', '200000'); m.setAttribute('height', '200000');
    const c = el.cloneNode(false);
    [...c.attributes].forEach(a => { if (!/^(d|x1|y1|x2|y2|points|x|y|width|height|rx|ry|cx|cy|r)$/.test(a.name)) c.removeAttribute(a.name); });
    const cs = getComputedStyle(el), sw = parseFloat(cs.strokeWidth) || 1;
    c.setAttribute('style', `fill:none;stroke:#fff;stroke-width:${Math.max(sw * 4, sw + 12)}px;stroke-linecap:butt;opacity:1;vector-effect:${cs.vectorEffect || 'none'}`);
    m.appendChild(c); defs.appendChild(m);
    const url = `url(#${id})`, sub = gsap.timeline();
    sub.fromTo(el, { attr: { mask: url } }, { attr: { mask: url }, duration: 0.01, immediateRender: true }, 0);
    sub.fromTo(c, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut' }, 0);
    sub.to(el, { attr: { mask: 'none' }, duration: 0.01 }, dur);
    return sub;
  }
  /** Draw solid lines on, as if by a pen. */
  /* (Sinnie, 4 Dec review, page 13: "arrow heads should show up after the full line shows up, revise for all slides":
     an arrow's head (the .ah polygon after its path) stays hidden until the line has been drawn to its end) */
  function pen(t, els, pos, dur = 0.6, stagger = 0) {
    els = [].concat(els).filter(Boolean);
    els.forEach((el, i) => {
      const len = el.getTotalLength ? el.getTotalLength() : 0;
      if (!len) return;
      const at = typeof pos === 'number' ? pos + i * stagger : i ? `<${stagger}` : pos;
      const sub = isDashed(el) && dashedPen(el, len, dur, 'penmF');
      if (sub) t.add(sub, at);
      else t.fromTo(el, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, at);
      const head = el.nextElementSibling && el.nextElementSibling.matches && el.nextElementSibling.matches('.ah') ? el.nextElementSibling : null;
      /* eighth review: hidden from the start (and again on every replay), shown when its line is done ('>' = the line's end) */
      if (head) t.fromTo(head, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, immediateRender: true }, '>');
    });
  }
  /** Every arrow inside root: its line drawn on, its head after. */
  const arrows = (t, root, at, dur = 0.5, stagger = 0.08) => pen(t, [...root.querySelectorAll('.ah')].map(h => h.previousElementSibling), at, dur, stagger);
  /** Move a dot along a path. */
  function along(t, dot, path, dur, pos, o = {}) {
    const len = path.getTotalLength(), p = { v: 0 };
    t.fromTo(p, { v: o.rev ? 1 : 0 }, { v: o.rev ? 0 : 1, duration: dur, ease: o.ease || 'power1.inOut', onUpdate() { const q = path.getPointAtLength(p.v * len); dot.setAttribute('cx', n1(q.x)); dot.setAttribute('cy', n1(q.y)); } }, pos);
  }

  /* ------------------------------------------------------------------ 1 the skyline */
  /* Laid out like Le Corbusier's Plan Voisin model (Sinnie, 4 Dec: "can you lay it out like this"): the 50 iterations stand
     on a regular grid, each in its own square block between wide roads, inside a ring of low city blocks, seen from above.
     The ring is drawn to show the idea of the layout; it is not a survey of any real place. Ours, the toolbench site's own
     drawing of our building, rises in its block at the front of the grid to 304.7 m. */
  FIGS.hero = host => {
    const IT = window.ITERS || {};
    const names = Object.keys(IT).sort();
    if (!names.length) return FIGS.heroOld(host);
    // Sinnie, 4 Dec: "space out the towers evenly and dont have empty slots, fill it up with something": the 50 take every
    // other block of a 10 x 10 grid (a checkerboard); every other block, and the ring round the grid, is low and mid-rise housing
    const C = Math.cos(Math.PI / 6), N = 10, D = 125, ROAD = 22, RING = 1;              // metres
    const raw = (x, y, z = 0) => [(x - y) * C, (x + y) / 2 - z];
    const CELLS = []; for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) if ((u + v) % 2 === 0) CELLS.push([u, v]);
    // Sinnie, 4 Dec (review): "offset every other row so we can see the towers better": odd rows stand to the right of
    // their block, even rows to the left, so no tower hides the one behind it in the view
    const centre = n => [(CELLS[n][0] + (CELLS[n][1] % 2 ? 0.72 : 0.28)) * D, (CELLS[n][1] + 0.5) * D];
    // fit the grid and its towers into the right of the page
    let L = 1e9, R = -1e9, T = 1e9, B = -1e9;
    const grow = (x, y) => { L = Math.min(L, x); R = Math.max(R, x); T = Math.min(T, y); B = Math.max(B, y); };
    names.forEach((k, n) => { const [x, y] = centre(n), p = raw(x, y), it = IT[k]; grow(p[0] - 40, p[1] - it.ay); grow(p[0] + 40, p[1] + 30); });
    [[0, 0], [N * D, 0], [0, N * D], [N * D, N * D]].forEach(([x, y]) => { const p = raw(x, y); grow(p[0], p[1]); });
    const box = [500, 60, 1590, 835], S = Math.min((box[2] - box[0]) / (R - L), (box[3] - box[1]) / (B - T));
    const ox = box[0] - L * S + ((box[2] - box[0]) - (R - L) * S) / 2, oy = box[1] - T * S;
    const P = (x, y, z = 0) => { const p = raw(x, y, z); return [ox + p[0] * S, oy + p[1] * S]; };
    const poly = (pts, cls) => `<polygon class="${cls}" points="${pts.map(p => p.map(n1).join(',')).join(' ')}"/>`;
    const flat = (x0, y0, x1, y1, cls) => poly([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], cls);
    const boxv = (x0, y0, x1, y1, h) => poly([P(x1, y0), P(x1, y1), P(x1, y1, h), P(x1, y0, h)], 'vs vs-x') + poly([P(x0, y1), P(x1, y1), P(x1, y1, h), P(x0, y1, h)], 'vs vs-y') + poly([P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h)], 'vs vs-t');
    let rnd = 7; const r = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    let ground = '';
    const items = [];                                                                    // [depth, markup] drawn back to front
    const half = D / 2 - ROAD / 2;
    CELLS.forEach((c, n) => { const [x, y] = centre(n); ground += flat(x - half, y - half, x + half, y + half, 'vs-block') + flat(x - half * 0.55, y - half * 0.55, x + half * 0.55, y + half * 0.55, 'vs-path'); });
    // every other block, and the city round the grid out to the edges of the page (Sinnie, 4 Dec: "extend the background to fill
    // the entire space"): after the Ville Contemporaine drawing, a mix of courtyard housing, long slab bars, L-shaped redents and
    // open squares with a circle. Drawn to show the idea of the layout, not a survey of any real place.
    let far = false; const low = m => `<g class="low${far ? ' far' : ''}">${m}</g>`;
    const ring = (x, y, rad) => { const k = 48, pts = []; for (let i = 0; i < k; i++) { const a = i / k * 2 * Math.PI; pts.push(P(x + Math.cos(a) * rad, y + Math.sin(a) * rad)); } return poly(pts, 'vs-path vs-ring'); };
    const HS = [15, 21, 27, 33, 42];
    for (let cy = -26; cy < N + 26; cy++) for (let cx = -26; cx < N + 26; cx++) {
      const inGrid = cx >= 0 && cx < N && cy >= 0 && cy < N;
      if (inGrid && (cx + cy) % 2 === 0) continue;
      const [px, py] = P((cx + 0.5) * D, (cy + 0.5) * D);
      if (px < -760 || px > 2360 || py < -460 || py > 1400) continue;                   // what any screen shape can show (the frame is 1600 x 900)
      const x0 = cx * D + ROAD / 2, y0 = cy * D + ROAD / 2, x1 = x0 + D - ROAD, y1 = y0 + D - ROAD, W = 17, H = HS[Math.floor(r() * 5)];
      const near = cx >= -1 && cx <= N && cy >= -1 && cy <= N, pick = r(); far = !near;
      const kind = near ? 'court' : pick < 0.5 ? 'court' : pick < 0.75 ? 'bars' : pick < 0.88 ? 'redent' : 'square';
      ground += flat(x0, y0, x1, y1, near ? 'vs-block' : 'vs-block far');
      if (kind === 'court') {
        items.push([x1 + y0 + W, low(boxv(x0, y0, x1, y0 + W, H))]);
        items.push([x0 + y1, low(boxv(x0, y0 + W, x0 + W, y1 - W, H))]);
        items.push([x1 + y1 - 2 * W, low(boxv(x0 + W, y0 + W, x1 - W, y1 - W, 6))]);
        items.push([x1 + y1 - W, low(boxv(x1 - W, y0 + W, x1, y1 - W, H))]);
        items.push([x1 + y1, low(boxv(x0, y1 - W, x1, y1, H))]);
      } else if (kind === 'bars') {                                                      // three parallel bars, one way or the other
        const along = r() < 0.5, gap = (D - ROAD - 3 * W) / 2;
        for (let i = 0; i < 3; i++) {
          const o = i * (W + gap);
          const bx = along ? [x0, y0 + o, x1, y0 + o + W] : [x0 + o, y0, x0 + o + W, y1];
          items.push([bx[2] + bx[3], low(boxv(bx[0], bx[1], bx[2], bx[3], H))]);
        }
      } else if (kind === 'redent') {                                                    // an L of housing round a garden court
        items.push([x1 + y0 + W, low(boxv(x0, y0, x1, y0 + W, H))]);
        items.push([x0 + W + y1, low(boxv(x0, y0 + W, x0 + W, y1, H))]);
        ground += flat(x0 + W + 12, y0 + W + 12, x1 - 6, y1 - 6, 'vs-path');
      } else {                                                                           // an open square
        ground += ring((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.34) + ring((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.12);
      }
    }
    names.forEach((k, n) => {
      const it = IT[k], [x, y] = centre(n), [gx, gy] = P(x, y);
      items.push([x + y + 1, `<image class="it" data-n="${n}" href="${it.file}" x="${n1(gx - it.ax * S)}" y="${n1(gy - it.ay * S)}" width="${n1(it.w * S)}" height="${n1(it.h * S)}" style="transform-box: fill-box; transform-origin: 50% 100%"><title>Iteration ${k}, ${it.height} m</title></image>`]);
    });
    items.sort((a, b) => a[0] - b[0]);
    // the city runs to every edge of the page; under the title it drops to a light wash so the words stay clear
    let s = `<defs><radialGradient id="vs-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(215 175) scale(560 330)"><stop offset="0.55" stop-color="#3a3a3a"/><stop offset="1" stop-color="#fff"/></radialGradient><linearGradient id="vs-foot" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient><mask id="vs-mask" maskUnits="userSpaceOnUse" x="-800" y="-600" width="3200" height="2100"><rect x="-800" y="-600" width="3200" height="2100" fill="url(#vs-fade)"/><rect x="-800" y="790" width="3200" height="110" fill="url(#vs-foot)"/><rect x="-800" y="900" width="3200" height="600" fill="#000" fill-opacity=".6"/></mask></defs>`;
    s += `<g mask="url(#vs-mask)"><g class="vs-plate">${ground}</g>${items.map(i => i[1]).join('')}</g>`;   // one back-to-front order, so towers and housing overlap right
    const svg = mount(host, 1600, 900, s);                      // (the "50 selected iterations" label went: Sinnie, 4 Dec review, "remove")
    svg.style.overflow = 'visible';                             // let the city run past the frame to the screen's edges
    const t = TL();
    if (!t) return {};
    const reset = () => {};
    const its = svg.$$('.it').sort((a, b) => { const p = e => CELLS[+e.dataset.n][0] + CELLS[+e.dataset.n][1]; return p(a) - p(b); });   // back corner first, like a wave
    t.from(svg.$('.vs-plate'), { autoAlpha: 0, duration: 0.6 }, 0);
    t.from(svg.$$('.low'), { autoAlpha: 0, duration: 0.7 }, 0.2);
    t.from(its, { autoAlpha: 0, scaleY: 0.05, duration: 0.6, ease: 'power3.out', stagger: 0.03 }, 0.5);
    return { intro: t, reset };
  };

  /* the evenly spaced field (4 Dec, before the Plan Voisin layout), kept */
  FIGS.heroEven = host => {

    const IT = window.ITERS || {};
    const names = Object.keys(IT).sort();
    if (!names.length) return FIGS.heroOld(host);
    const COLS = 10, ROWS = 5, S = 0.95;                       // px per metre
    const X0 = 470, X1 = 1585, TOP = 64, FRONT = 770;          // the space the field fills
    const maxAy = Math.max(...names.map(k => IT[k].ay)), maxW = Math.max(...names.map(k => IT[k].w));
    const y0 = TOP + maxAy * S, py = (FRONT - y0) / (ROWS - 1);
    const px = (X1 - X0 - maxW * S * 0.55) / (COLS - 0.5);
    const ground = n => { const r = Math.floor(n / COLS), c = n % COLS; return [X0 + maxW * S * 0.275 + c * px + (r % 2 ? px / 2 : 0), y0 + r * py]; };
    let s = '';
    names.forEach((k, n) => {
      const it = IT[k], [gx, gy] = ground(n);
      s += `<image class="it" data-n="${n}" href="${it.file}" x="${n1(gx - it.ax * S)}" y="${n1(gy - it.ay * S)}" width="${n1(it.w * S)}" height="${n1(it.h * S)}" style="transform-box: fill-box; transform-origin: 50% 100%"><title>Iteration ${k}, ${it.height} m</title></image>`;
    });
    s += `<text class="t-s lab field" x="${X0 + 10}" y="${TOP - 18}" style="paint-order:stroke;stroke:#f6f5f2;stroke-width:6px;stroke-linejoin:round">50 selected iterations</text>`;
    // ours: the toolbench landing model's "our building" (images/tb-ours.svg, 58 x 212.3), its roof at 304.7 m on this scale
    const M = 304.7, AR = 58 / 212.3, BODY = 0.84;             // the tower body is about 84% of the drawing's height; the rest is roof and podium in iso
    const Hi = M * S / BODY, Wi = Hi * AR, OXg = 1015, OYg = 828;
    const ix = OXg - Wi / 2, iy = OYg - Hi;
    s += `<svg class="ours glow" x="${n1(ix)}" y="${n1(iy)}" width="${n1(Wi)}" height="${n1(Hi)}" viewBox="0 0 ${n1(Wi)} ${n1(Hi)}" preserveAspectRatio="none" overflow="hidden"><image href="images/tb-ours.svg" x="0" y="0" width="${n1(Wi)}" height="${n1(Hi)}" preserveAspectRatio="none"/></svg>`;
    s += `<text class="t-big t-sky count" x="${OXg}" y="${n1(iy - 18)}" text-anchor="middle" style="paint-order:stroke;stroke:#f6f5f2;stroke-width:10px;stroke-linejoin:round">305 m</text>`;
    const svg = mount(host, 1600, 900, s);
    const ours = svg.$('.ours'), count = svg.$('.count');
    const setOurs = m => {                                      // the window onto the drawing grows from the ground up
      const h = Math.max(0.5, Math.min(1, (m * S + Hi * (1 - BODY)) / Hi) * Hi * (m > 0 ? 1 : 0));
      ours.setAttribute('y', n1(OYg - h)); ours.setAttribute('height', n1(h)); ours.setAttribute('viewBox', `0 ${n1(Hi - h)} ${n1(Wi)} ${n1(h)}`);
      count.setAttribute('y', n1(OYg - h - 18)); count.textContent = Math.round(m) + ' m';
    };
    const t = TL();
    if (!t) return {};
    const reset = () => setOurs(0);
    const its = svg.$$('.it').sort((a, b) => +a.dataset.n - +b.dataset.n);   // back row first
    t.from(its, { autoAlpha: 0, scaleY: 0.05, duration: 0.6, ease: 'power3.out', stagger: 0.03 }, 0.2);
    t.from(svg.$('.field'), { autoAlpha: 0, y: 8, duration: 0.4 }, 1.4);
    const po = { m: 0 };
    t.from(ours, { autoAlpha: 0, duration: 0.2 }, 2.6);
    t.from(count, { autoAlpha: 0, duration: 0.3 }, 2.6);
    t.fromTo(po, { m: 0 }, { m: M, duration: 2.2, ease: 'power2.inOut', onUpdate: () => setOurs(po.m) }, 2.6);
    return { intro: t, reset };
  };

  /* the first version of the 50-iteration title (a field in iso, a simple blue block for ours), kept for reference */
  FIGS.heroField = host => {
    const IT = window.ITERS || {};
    const names = Object.keys(IT).sort();
    if (!names.length) return FIGS.heroOld(host);
    const C = Math.cos(Math.PI / 6), COLS = 10, DX = 150, DY = 100;   // metres between iterations in the field
    const cell = n => [(n % COLS) * DX, Math.floor(n / COLS) * DY];
    // fit the field into the right of the page
    const raw = (x, y, z = 0) => [(x - y) * C, (x + y) * 0.5 - z];
    let L = 1e9, R = -1e9, T = 1e9, B = -1e9;
    names.forEach((k, n) => { const [x, y] = cell(n), p = raw(x, y), it = IT[k]; L = Math.min(L, p[0] - it.ax); R = Math.max(R, p[0] - it.ax + it.w); T = Math.min(T, p[1] - it.ay); B = Math.max(B, p[1] - it.ay + it.h); });
    const OX = [4.5 * DX, 5.35 * DY];                       // ours: in front of the middle of the field
    B = Math.max(B, raw(OX[0], OX[1])[1] + 40);
    const box = [600, 90, 1560, 725], S = Math.min((box[2] - box[0]) / (R - L), (box[3] - box[1]) / (B - T));
    const ox = box[0] - L * S + ((box[2] - box[0]) - (R - L) * S) / 2, oy = box[1] - T * S;
    const pt = (x, y, z = 0) => { const p = raw(x, y, z); return [n1(ox + p[0] * S), n1(oy + p[1] * S)]; };
    const poly = pts => pts.map(p => p.join(',')).join(' ');
    let s = '';
    names.forEach((k, n) => {
      const it = IT[k], [x, y] = cell(n), g = pt(x, y);
      s += `<image class="it" data-n="${n}" href="${it.file}" x="${n1(g[0] - it.ax * S)}" y="${n1(g[1] - it.ay * S)}" width="${n1(it.w * S)}" height="${n1(it.h * S)}" style="transform-box: fill-box; transform-origin: 50% 100%"><title>Iteration ${k}, ${it.height} m</title></image>`;
    });
    const top0 = pt(0, 0, 300);
    s += `<text class="t-s lab field" x="${top0[0]}" y="${n1(+top0[1] - 16)}" text-anchor="middle" style="paint-order:stroke;stroke:#f6f5f2;stroke-width:6px;stroke-linejoin:round">50 selected iterations</text>`;
    const f = 26, M = 304.7;   // Vancouver Commons, to its crown (Board 2)
    const faces = m => { const [cx, cy] = OX; return {
      t: poly([pt(cx - f, cy - f, m), pt(cx + f, cy - f, m), pt(cx + f, cy + f, m), pt(cx - f, cy + f, m)]),
      r: poly([pt(cx + f, cy - f), pt(cx + f, cy + f), pt(cx + f, cy + f, m), pt(cx + f, cy - f, m)]),
      l: poly([pt(cx - f, cy + f), pt(cx + f, cy + f), pt(cx + f, cy + f, m), pt(cx - f, cy + f, m)]) }; };
    // the public sky room: Sky Commons, +113.4 to +129.0 m (Board 2)
    const band = m => { const [cx, cy] = OX, a = Math.min(m, 113.4), b = Math.min(m, 129); return {
      bl: poly([pt(cx - f, cy + f, a), pt(cx + f, cy + f, a), pt(cx + f, cy + f, b), pt(cx - f, cy + f, b)]),
      br: poly([pt(cx + f, cy - f, a), pt(cx + f, cy + f, a), pt(cx + f, cy + f, b), pt(cx + f, cy - f, b)]) }; };
    const floors = m => { const [cx, cy] = OX; let d = ''; for (let z = 12; z < m - 2; z += 12) { const a = pt(cx - f, cy + f, z), b = pt(cx + f, cy + f, z), c = pt(cx + f, cy - f, z); d += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${c[0]} ${c[1]}`; } return d; };
    const G = 60, gp = poly([pt(OX[0] - G, OX[1] - G), pt(OX[0] + G, OX[1] - G), pt(OX[0] + G, OX[1] + G), pt(OX[0] - G, OX[1] + G)]);
    const fc = faces(M), bd = band(M), top = pt(OX[0], OX[1], M);
    s += `<polygon class="ground oursite" points="${gp}"/>`;
    s += `<g class="ghost"><polygon class="ln s-sun dsh" points="${fc.l}"/><polygon class="ln s-sun dsh" points="${fc.r}"/><polygon class="ln s-sun dsh" points="${fc.t}"/></g>`;
    s += `<g class="ours glow"><polygon class="iso l" fill="#184c70" points="${fc.l}"/><polygon class="iso r" fill="#1f5f8b" points="${fc.r}"/><polygon class="iso t" fill="#8fb4cf" points="${fc.t}"/><polygon class="bl" fill="#c98900" points="${bd.bl}"/><polygon class="br" fill="#eda100" points="${bd.br}"/><path class="fl" fill="none" stroke="#ffffff" stroke-opacity=".28" stroke-width="1" d="${floors(M)}"/></g>`;
    s += `<text class="t-big t-sky count" x="${top[0]}" y="${n1(+top[1] - 30)}" text-anchor="middle" style="paint-order:stroke;stroke:#f6f5f2;stroke-width:10px;stroke-linejoin:round">305 m</text>`;
    const svg = mount(host, 1600, 900, s);
    const ours = svg.$('.ours'), count = svg.$('.count');
    const setOurs = m => { m = Math.max(m, 0.01); const c = faces(m), d = band(m); for (const k of ['l', 'r', 't']) ours.querySelector('.' + k).setAttribute('points', c[k]); ours.querySelector('.fl').setAttribute('d', floors(m)); ours.querySelector('.bl').setAttribute('points', d.bl); ours.querySelector('.br').setAttribute('points', d.br); count.textContent = Math.round(m) + ' m'; };
    const t = TL();
    if (!t) return {};
    const reset = () => setOurs(0);
    const its = svg.$$('.it').sort((a, b) => { const n = +a.dataset.n, m = +b.dataset.n; return (n % COLS + Math.floor(n / COLS)) - (m % COLS + Math.floor(m / COLS)); });   // back to front
    t.from(its, { autoAlpha: 0, scaleY: 0.05, duration: 0.7, ease: 'power3.out', stagger: 0.035 }, 0.2);
    t.from(svg.$('.field'), { autoAlpha: 0, y: 8, duration: 0.4 }, 1.6);
    t.from(svg.$('.oursite'), { autoAlpha: 0, duration: 0.4 }, 2.2);
    t.from(svg.$('.ghost'), { autoAlpha: 0, duration: 0.6 }, 2.5);
    const po = { m: 0 };
    t.from(ours, { autoAlpha: 0, duration: 0.2 }, 3.0);
    t.from(count, { autoAlpha: 0, duration: 0.3 }, 3.0);
    t.fromTo(po, { m: 0 }, { m: M, duration: 2, ease: 'power2.inOut', onUpdate: () => setOurs(po.m) }, 3.0);
    return { intro: t, reset };
  };

  /* the earlier title figure: Downtown's eight tallest towers (kept, used only if the iterations do not load) */
  FIGS.heroOld = host => {
    const K = 1.12, P = 190, B = 75, f = 32, ox = 960, oy = 290, C = Math.cos(Math.PI / 6);
    const pt = (x, y, z = 0) => [n1(ox + (x - y) * C), n1(oy + (x + y) * 0.5 - z)];
    const poly = pts => pts.map(p => p.join(',')).join(' ');
    const TOWERS = [
      [1, 0, 'Living Shangri-La', 200.9, 'sky'], [0, 1, 'Paradox Hotel', 188, 'purple'], [2, 0, 'The Butterfly', 178.6, 'teal'], [0, 2, 'One Burrard Place', 167.6, 'orange'],
      [2, 1, 'The Stack', 162.3, 'magenta'], [1, 2, 'Private Residences at Hotel Georgia', 158.5, 'sky'], [3, 0, 'Vancouver House', 150.3, 'purple'], [3, 1, 'One Wall Centre', 149.8, 'teal'],
    ];
    const OURS = [1, 1, 304.7];   // Vancouver Commons, to its crown (Board 2)
    const faces = (i, j, m) => { const cx = i * P, cy = j * P, h = m * K; return {
      t: poly([pt(cx - f, cy - f, h), pt(cx + f, cy - f, h), pt(cx + f, cy + f, h), pt(cx - f, cy + f, h)]),
      r: poly([pt(cx + f, cy - f), pt(cx + f, cy + f), pt(cx + f, cy + f, h), pt(cx + f, cy - f, h)]),
      l: poly([pt(cx - f, cy + f), pt(cx + f, cy + f), pt(cx + f, cy + f, h), pt(cx - f, cy + f, h)]) }; };
    // the public sky room: Sky Commons, +113.4 to +129.0 m (Board 2)
    const band = (i, j, m) => { const cx = i * P, cy = j * P, a = Math.min(m, 113.4) * K, b = Math.min(m, 129) * K; return {
      bl: poly([pt(cx - f, cy + f, a), pt(cx + f, cy + f, a), pt(cx + f, cy + f, b), pt(cx - f, cy + f, b)]),
      br: poly([pt(cx + f, cy - f, a), pt(cx + f, cy + f, a), pt(cx + f, cy + f, b), pt(cx + f, cy - f, b)]) }; };
    const floors = (i, j, m) => { const cx = i * P, cy = j * P; let d = ''; for (let z = 12; z < m - 2; z += 12) { const a = pt(cx - f, cy + f, z * K), b = pt(cx + f, cy + f, z * K), c = pt(cx + f, cy - f, z * K); d += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${c[0]} ${c[1]}`; } return d; };
    let s = '';
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { if (i === 3 && j === 2) continue; const cx = i * P, cy = j * P; s += `<polygon class="ground" points="${poly([pt(cx - B, cy - B), pt(cx + B, cy - B), pt(cx + B, cy + B), pt(cx - B, cy + B)])}"/>`; }
    const all = TOWERS.map((t, n) => ({ i: t[0], j: t[1], name: t[2], m: t[3], col: t[4], n })).concat([{ i: OURS[0], j: OURS[1], m: OURS[2], ours: true }]).sort((a, b) => a.i + a.j - (b.i + b.j) || (a.ours ? 1 : -1));
    for (const w of all) {
      const fc = faces(w.i, w.j, w.m), top = pt(w.i * P, w.j * P, w.m * K);
      if (w.ours) {
        s += `<g class="ghost"><polygon class="ln s-sun dsh" points="${fc.l}"/><polygon class="ln s-sun dsh" points="${fc.r}"/><polygon class="ln s-sun dsh" points="${fc.t}"/></g>`;
        s += `<g class="ours glow"><polygon class="iso l" fill="#184c70" points="${fc.l}"/><polygon class="iso r" fill="#1f5f8b" points="${fc.r}"/><polygon class="iso t" fill="#8fb4cf" points="${fc.t}"/><polygon class="bl" fill="#c98900" points="${band(w.i, w.j, w.m).bl}"/><polygon class="br" fill="#eda100" points="${band(w.i, w.j, w.m).br}"/><path class="fl" fill="none" stroke="#ffffff" stroke-opacity=".28" stroke-width="1" d="${floors(w.i, w.j, w.m)}"/></g>`;
        s += `<text class="t-big t-sky count" x="${top[0]}" y="${top[1] - 50}" text-anchor="middle">305 m</text>`;
      } else {
        s += `<g class="tw" data-n="${w.n}"><title>${esc(w.name)}, ${w.m} m</title><polygon class="l" points="${fc.l}"/><polygon class="r" points="${fc.r}"/><polygon class="t" points="${fc.t}"/></g>`;
        s += `<text class="t-s lab" data-n="${w.n}" x="${top[0]}" y="${top[1] - 44}" text-anchor="middle">${w.m} m</text>`;
      }
    }
    const svg = mount(host, 1600, 900, s);
    const set = (g, i, j, m) => { const fc = faces(i, j, Math.max(m, 0.01)); for (const k of ['l', 'r', 't']) g.querySelector('.' + k).setAttribute('points', fc[k]); };
    const ours = svg.$('.ours'), count = svg.$('.count');
    const setOurs = m => { set(ours, OURS[0], OURS[1], m); ours.querySelector('.fl').setAttribute('d', floors(OURS[0], OURS[1], m)); const bd = band(OURS[0], OURS[1], m); ours.querySelector('.bl').setAttribute('points', bd.bl); ours.querySelector('.br').setAttribute('points', bd.br); count.textContent = Math.round(m) + ' m'; };
    const t = TL();
    if (!t) return {};
    const reset = () => { TOWERS.forEach((w, n) => set(svg.$(`.tw[data-n="${n}"]`), w[0], w[1], 0)); setOurs(0); };
    t.from(svg.$$('.ground'), { autoAlpha: 0, duration: 0.5, stagger: 0.035 }, 0);
    TOWERS.forEach((w, n) => {
      const g = svg.$(`.tw[data-n="${n}"]`), p = { m: 0 }, at = 0.5 + n * 0.13;
      t.fromTo(p, { m: 0 }, { m: w[3], duration: 1.2, ease: 'power3.out', onUpdate: () => set(g, w[0], w[1], p.m) }, at);
      t.from(g, { autoAlpha: 0, duration: 0.15 }, at);
      t.from(svg.$(`.lab[data-n="${n}"]`), { autoAlpha: 0, y: 8, duration: 0.35 }, at + 0.9);
    });
    t.from(svg.$('.ghost'), { autoAlpha: 0, duration: 0.6 }, 2.5);
    const po = { m: 0 };
    t.from(ours, { autoAlpha: 0, duration: 0.2 }, 3.0);
    t.from(count, { autoAlpha: 0, duration: 0.3 }, 3.0);
    t.fromTo(po, { m: 0 }, { m: OURS[2], duration: 2, ease: 'power2.inOut', onUpdate: () => setOurs(po.m) }, 3.0);
    return { intro: t, reset };
  };

  /* ------------------------------------------------------------------ 3 six rule books */
  /* The tower as a building section, redrawn for the final review (Ruijie, 10 Dec: "the section lacks detail and its form is not
     real enough for a tower section; add a heavier line on the outer outline"). A generic residential tower, not a real building:
     27 levels over a double-height lobby (flats, a garden room two storeys high behind its own terrace, two set-back penthouse floors), a podium of three levels
     on one side and a pavilion on the other, three basement levels of parking on a raft with a lift pit, a core with two lift
     shafts and a dog-leg stair. Three line weights: the outer profile heavy, the cut slabs and walls solid but thin, the
     furniture, people, cars and trees as hairlines. 18 units a storey (about 3.2 m). */
  function towerSection(focus) {
    const n1 = n => Math.round(n * 10) / 10;
    const SX0 = 728, SX1 = 872, GND = 640, FF = 18, L2 = GND - 36, ROOF = L2 - 27 * FF;          // tower faces; levels: 604, roof 118
    const PL0 = 668, PLR = L2 - 2 * FF, PR1 = 938, PRR = L2;                                      // podium left (roof 568), pavilion right (roof 604)
    const PHX = 850, PHL = ROOF + 2 * FF;                                                         // penthouse: its right face, terrace level 154
    const AM0 = L2 - 10 * FF, AM1 = L2 - 12 * FF, AMX = SX0 + 14;                                 // garden room 424 to 388, glazing set back to 742
    const BX0 = PL0, BX1 = 960, BL = 17, RAFT = GND + 3 * BL, RB = RAFT + 5, PIT = RB + 7;        // basement box, raft 691 to 696, pit to 703
    const CX0 = 779, CX1 = 823, CW = 1.8, LA = CX0 + CW, LB = 793.4, LC = 806, SA = LC + CW, SB = CX1 - CW, OVR = ROOF - 21;   // core, overrun top 97
    const TS = 1;                                                                                 // slab thickness
    let seed = 20261210; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = a => a[Math.floor(r() * a.length)];
    const cut = (x0, y0, x1, y1, cls = 'sec-cut') => `<rect class="${cls}" x="${n1(x0)}" y="${n1(y0)}" width="${n1(x1 - x0)}" height="${n1(y1 - y0)}"/>`;
    const fill = (x0, y0, x1, y1) => `<rect class="sec-fill" x="${n1(x0)}" y="${n1(y0)}" width="${n1(x1 - x0)}" height="${n1(y1 - y0)}"/>`;
    const use = (id, x, y, sx = 1, sy = sx, cls = 'dt') => `<use href="#rl-${id}" class="${cls}" transform="translate(${n1(x)} ${n1(y)}) scale(${sx} ${sy})"/>`;
    const man = (x, y, kind = 'p1', flip = false, k = 1) => use(kind, x, y, (flip ? -1 : 1) * k, k, 'pp');
    const tree = (x, y, k) => use('tree', x, y, k, k, 'tr');

    let s = `<defs><pattern id="rl-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="lo" x1="0" y1="0" x2="0" y2="5"/></pattern>`
      + `<linearGradient id="rl-fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>`
      + `<mask id="rl-earth" maskUnits="userSpaceOnUse" x="540" y="${GND}" width="520" height="56"><rect x="540" y="${GND}" width="520" height="56" fill="url(#rl-fade)"/></mask>`
      // people: standing, walking, sitting (10 units tall as drawn; the feet at 0,0)
      + `<g id="rl-p1"><circle cx="0" cy="-9.05" r=".95"/><path d="M-1.5-7.5Q-1.5-8-.9-8H.9Q1.5-8 1.5-7.5L1.7-4.5H1.15L1-6.9V-4.4L.95 0H.15L.05-4H-.05L-.15 0H-.95L-1-4.4V-6.9L-1.15-4.5H-1.7Z"/></g>`
      + `<g id="rl-p2"><circle cx=".2" cy="-9.05" r=".95"/><path d="M-1.3-7.5Q-1.3-8-.7-8H1.1Q1.7-8 1.7-7.5L2.3-4.7 1.8-4.5 1.2-6.6V-4.4L2.3 0H1.4L.3-3.7-.9 0H-1.8L-.8-4.4V-6.6L-1.5-4.5-2-4.7Z"/></g>`
      + `<g id="rl-p3"><circle cx="0" cy="-7.35" r=".95"/><path d="M-.9-5.9Q-.9-6.3-.4-6.3H.4Q.9-6.3.9-5.9V-3.6H2.7V0H1.9V-2.7H-.9Z"/></g>`
      // furniture, the floor at 0, drawn to the right of 0
      + `<path id="rl-bed" d="M0 0V-4.6M0-3.4H11.5V-1.2M0-1.2H11.5M11.5-1.2V0M.6-3.4Q2-4.7 3.4-3.4"/>`
      + `<path id="rl-table" d="M0 0V-5.4M0-2.6H2.4V0M3.6-4.2H10.2M4.4-4.2V0M9.4-4.2V0M13.8 0V-5.4M13.8-2.6H11.4V0"/>`
      + `<path id="rl-sofa" d="M0 0V-4.8Q0-5.4.7-5.4T1.4-4.8V-2.8H9V-3.6Q9-4.2 9.7-4.2T10.4-3.6V0ZM0-1H10.4"/>`
      + `<path id="rl-counter" d="M0 0V-5H3.4V0M0-8H2.6V-12H0ZM.6-5V-5.9H2V-5"/>`
      + `<path id="rl-desk" d="M0-4H7.5M.6-4V0M6.9-4V0M2.4-4V-5M1.2-5H3.8V-7.6H1.2ZM9 0V-2.6H11.2V0M11.2-2.6V-5.6"/>`
      + `<path id="rl-shelf" d="M0 0V-10.5H2.4V0ZM0-2.6H2.4M0-5.2H2.4M0-7.8H2.4"/>`
      + `<path id="rl-plant" d="M.4 0L.8-2H2.4L2.8 0ZM1.6-2C1.6-4 .2-4.6 0-6M1.6-2C1.6-4.4 3-5 3.4-6.6M1.6-2V-7.4M1.6-4.2C.9-5 .9-6 1.1-6.8M1.6-4.2C2.3-5.2 2.2-6.2 2.1-7"/>`
      + `<path id="rl-lamp" d="M0 0V3.2M-1.5 4.8Q0 2.4 1.5 4.8Z"/>`
      + `<g id="rl-car"><path d="M1-1.6Q.2-1.8.4-3L1-4.4 6.4-4.8 9.2-7.6Q9.6-8 10.4-8H17Q17.8-8 18.4-7.4L21-4.8 23.8-4.2Q24.8-3.8 24.8-2.6V-1.6H21.6A2.2 2.2 0 0 0 17.2-1.6H8A2.2 2.2 0 0 0 3.6-1.6ZM10-7.2 8-4.9H13.2V-7.2ZM14.2-7.2V-4.9H19.6L17.4-7.2Z"/><circle cx="5.8" cy="-1.7" r="1.7"/><circle cx="19.4" cy="-1.7" r="1.7"/></g>`
      + `<g id="rl-tree"><path d="M-9-22a7 7 0 0 1-2-11 8 8 0 0 1 5-12 9 9 0 0 1 14-2 8 8 0 0 1 6 12 7 7 0 0 1-3 12 8 8 0 0 1-11 2 7 7 0 0 1-9-1z"/><path d="M0 0V-37M0-22L-5-32M0-26L6-36M0-30L-3-41M-5-32L-8-35M6-36L9-38"/></g>`
      + `</defs>`;

    s += `<g class="sect"${focus}>`;
    // ---- the ground: earth hatched and fading down, outside the basement box
    s += `<g class="gr" mask="url(#rl-earth)"><rect x="548" y="${GND}" width="${BX0 - 548}" height="56" fill="url(#rl-hatch)"/><rect x="${BX1}" y="${GND}" width="${1052 - BX1}" height="56" fill="url(#rl-hatch)"/></g>`;
    // ---- white inside the building
    const GD = `M548 ${GND}H${BX0}V${RB}H${CX0 - 3}V${PIT}H${LC + CW + 3}V${RB}H${BX1}V${GND}H1052`;                                             // the ground and the basement box
    const PD = `M${PL0} ${GND}V${PLR - 6}h2v6H${SX0}V${AM0}H${AMX}V${AM1}H${SX0}V${ROOF - 6}h2v6H${CX0}V${OVR}H${CX1}V${ROOF}H${PHX - 2}v-6h2V${PHL}H${SX1}V${PRR}H${PR1 - 2}v-6h2V${GND}`;   // the building against the sky
    s += `<path class="sec-fill" d="M${BX0} ${GND}V${RB}H${CX0 - 3}V${PIT}H${LC + CW + 3}V${RB}H${BX1}V${GND}Z"/><path class="sec-fill" d="${PD}Z"/>`;

    // ---- the site: street trees, people, a car, a canopy
    let site = tree(598, GND, 0.8) + tree(632, GND, 1) + tree(968, GND, 1) + tree(1002, GND, 0.8);                    // kept clear of the cards' leaders
    site += man(612, GND, 'p2') + man(618.5, GND, 'p1', false, 0.72) + man(648, GND, 'p1') + man(655, GND, 'p2', true) + man(984, GND, 'p1') + man(989.5, GND, 'p1', false, 0.7) + man(1022, GND, 'p2', true) + man(1028, GND, 'p1', false, 0.95);
    site += use('car', 550, GND);
    site += `<path class="dt" d="M${PL0} ${GND - 21}H${PL0 - 17}v1.4H${PL0}M${PL0 - 15} ${GND - 21}L${PL0} ${GND - 29}"/>`;                                   // entrance canopy on a tie rod
    s += `<g class="site">${site}</g>`;

    // ---- interiors: everything seen beyond the cut, as hairlines
    let inn = '';
    // glazing just inside the profile, storey by storey
    inn += `<path class="dt gl" d="M${SX0 + 1.8} ${PLR}V${AM0}M${AMX + 1.8} ${AM0}V${AM1}M${SX0 + 1.8} ${AM1}V${ROOF}M${SX1 - 1.8} ${PRR}V${PHL}M${PHX - 1.8} ${PHL}V${ROOF}M${PL0 + 1.8} ${GND}V${PLR}M${PR1 - 1.8} ${GND}V${PRR}"/>`;
    // balustrades: the garden room's edge, the penthouse terrace, the roof
    inn += `<path class="dt" d="M${SX0 + 0.9} ${AM0}v-6h${AMX - SX0 - 4}M${SX1 - 0.9} ${PHL}v-6h-${SX1 - PHX - 4}"/>`;
    // the stair: a dog-leg, two flights a storey, from the lowest basement to the roof
    const flights = (y0, y1, n = 9) => { const h = (y0 - y1) / 2 / n, w = (SB - SA - 1.2) / n; let d = `M${n1(SA + 0.6)} ${n1(y0)}`; for (let i = 0; i < n; i++) d += `v${n1(-h)}h${n1(w)}`; for (let i = 0; i < n; i++) d += `v${n1(-h)}h${n1(-w)}`; return d; };
    let st = flights(RAFT, RAFT - BL) + flights(RAFT - BL, RAFT - 2 * BL) + flights(RAFT - 2 * BL, GND) + flights(GND, GND - 18) + flights(GND - 18, L2);
    for (let y = L2; y > ROOF + 1; y -= FF) st += flights(y, y - FF);
    inn += `<path class="dt st" d="${st}"/>`;
    // the lifts: two shafts, a car in each, ropes to the machine room, a counterweight
    inn += `<path class="dt" stroke-dasharray="1.5 2.5" d="M${LB} ${RAFT}V${OVR + 2}"/>`;
    const car = (x0, x1, y) => `<rect class="dt" x="${n1(x0 + 1.2)}" y="${n1(y - 13.4)}" width="${n1(x1 - x0 - 2.4)}" height="12.8"/><path class="dt" d="M${n1((x0 + x1) / 2)} ${n1(y - 13.4)}V${OVR + 7}M${n1(x0 + 3.2)} ${n1(y - 0.6)}v-12.8"/>`;
    inn += car(LA, LB, L2 - 6 * FF) + car(LB, LC, L2 - 19 * FF);
    inn += `<rect class="dt" x="${n1(LB - 2.6)}" y="${L2 - 21 * FF}" width="1.8" height="7"/><rect class="dt" x="${n1(LC - 2.8)}" y="${L2 - 4 * FF}" width="1.8" height="7"/>`;
    inn += `<circle class="dt" cx="${n1((LA + LB) / 2)}" cy="${OVR + 5.2}" r="2"/><circle class="dt" cx="${n1((LB + LC) / 2)}" cy="${OVR + 5.2}" r="2"/><path class="dt" d="M${LA + 1} ${OVR + 9}H${LC - 1}"/>`;
    // a typical flat on each side of the core: one room wall stacked up the tower, furniture and people that differ by floor
    const KIT = [['bed', 11.5], ['table', 13.8], ['sofa', 10.4], ['desk', 11.2], ['shelf', 2.4], ['plant', 3.4]];
    const room = (x0, x1, y, wallSide) => {
      // fills x0..x1 on the floor at y: a kitchen counter against the core wall, then two or three pieces, then perhaps a person
      let m = '', a = x0 + 1.2, b = x1 - 1.2;
      if (wallSide === 'r') { m += use('counter', b, y, -1, 1); b -= 5.4; } else if (wallSide === 'l') { m += use('counter', a, y, 1, 1); a += 5.4; }
      let x = a + r() * 2.5, guard = 0;
      while (x < b - 3 && guard++ < 6) {
        const [id, w] = pick(KIT);
        if (x + w > b) { if (w > 6) continue; break; }
        const flip = r() < 0.5 && id !== 'shelf' && id !== 'plant';
        m += flip ? use(id, x + w, y, -1, 1) : use(id, x, y);
        if (id === 'table' && r() < 0.6) m += man(x + (r() < 0.5 ? 1.2 : 12.6), y - 2.6, 'p3', r() < 0.5 ? false : true, 0.92);
        if (id === 'sofa' && r() < 0.5) m += man(x + 4 + r() * 3, y - 2.8, 'p3', flip, 0.92);
        x += w + 1.6 + r() * 4;
      }
      if (r() < 0.45) m += man(a + 3 + r() * (b - a - 6), y, pick(['p1', 'p1', 'p2']), r() < 0.5, 0.9 + r() * 0.1);
      if (r() < 0.3) m += use('lamp', a + 4 + r() * (b - a - 8), y - FF + TS);
      return m;
    };
    const WL = SX0 + 27, WR = SX1 - 25;                                                          // the stacked room walls
    for (let k = 0; k < 27; k++) {
      const y = L2 - k * FF, garden = y === AM0 || y === AM0 - FF, pent = k >= 25;
      if (!garden) {
        inn += room(SX0 + 2, WL, y, null) + room(WL + 1, CX0, y, 'r');
        inn += cut(WL, y - FF + TS, WL + 1, y, 'sec-cut wl');
      }
      const xr = pent ? PHX : SX1;
      inn += room(CX1, pent ? xr - 2 : WR, y, 'l');
      if (!pent) { inn += room(WR + 1, xr - 2, y, null); inn += cut(WR, y - FF + TS, WR + 1, y, 'sec-cut wl'); }
    }
    // the garden room: two storeys high behind its own terrace, a tree, a bench, people
    inn += tree(AMX + 13, AM0, 0.46) + use('plant', AMX + 3, AM0, 1.3) + use('sofa', AMX + 21, AM0) + man(AMX + 26, AM0 - 2.8, 'p3', false, 0.92) + man(SX0 + 5, AM0, 'p1') + man(SX0 + 9.4, AM0, 'p1', false, 0.66) + use('lamp', AMX + 28, AM1 + TS, 1.3);
    // the penthouse terrace and the roof: planting, people, a pergola, the plant screen, a mast
    inn += use('plant', PHX + 3, PHL, 1.2) + man(PHX + 12, PHL, 'p1') + use('table', PHX + 5, PHL, 0.8);
    inn += `<path class="dt" d="M${SX0 + 8} ${ROOF}v-11h26v11M${SX0 + 5} ${ROOF - 11}h32M${SX0 + 12} ${ROOF - 11}v-1.2M${SX0 + 18} ${ROOF - 11}v-1.2M${SX0 + 24} ${ROOF - 11}v-1.2M${SX0 + 30} ${ROOF - 11}v-1.2"/>` + man(SX0 + 15, ROOF, 'p1') + man(SX0 + 24, ROOF, 'p2', true) + use('plant', SX0 + 40, ROOF, 1.25);
    inn += `<path class="dt" d="M${CX1 + 4} ${ROOF}v-10h20v10M${CX1 + 4} ${ROOF - 7.5}h20M${CX1 + 4} ${ROOF - 5}h20M${CX1 + 4} ${ROOF - 2.5}h20M${n1((CX0 + CX1) / 2)} ${OVR}V${OVR - 24}M${n1((CX0 + CX1) / 2 - 3)} ${OVR - 17}h6"/>`;
    // the podium: a shop at the street, two office floors, a roof garden; the pavilion: a cafe under a roof terrace
    inn += use('shelf', PL0 + 5, GND, 1.3) + use('table', PL0 + 14, GND) + man(PL0 + 33, GND, 'p1') + man(PL0 + 44, GND, 'p2', true) + use('lamp', PL0 + 24, L2 + TS, 1.4) + use('lamp', PL0 + 42, L2 + TS, 1.4);
    inn += use('desk', PL0 + 5, L2) + use('desk', PL0 + 26, L2) + man(PL0 + 15.2, L2 - 2.6, 'p3', true, 0.92) + use('shelf', PL0 + 50, L2) + use('desk', PL0 + 9, L2 - FF) + man(PL0 + 31, L2 - FF, 'p1') + use('sofa', PL0 + 40, L2 - FF);
    inn += tree(PL0 + 22, PLR, 0.34) + use('plant', PL0 + 32, PLR, 1.2) + man(PL0 + 41, PLR, 'p1') + man(PL0 + 46, PLR, 'p1', false, 0.7);
    inn += use('table', SX1 + 8, GND) + man(SX1 + 9.2, GND - 2.6, 'p3', false, 0.92) + use('table', SX1 + 32, GND) + man(SX1 + 44.6, GND - 2.6, 'p3', true, 0.92) + man(SX1 + 56, GND, 'p1') + use('lamp', SX1 + 15, L2 + TS, 1.4) + use('lamp', SX1 + 39, L2 + TS, 1.4);
    inn += tree(SX1 + 44, PRR, 0.42) + use('plant', SX1 + 8, PRR, 1.2) + man(SX1 + 22, PRR, 'p2') + use('sofa', SX1 + 27, PRR, 0.9);
    // the lobby, two storeys high: a desk, a tall plant, people, lights
    inn += use('desk', SX0 + 12, GND, 1.25) + man(SX0 + 19, GND, 'p1') + use('plant', SX0 + 38, GND, 1.9) + man(CX1 + 12, GND, 'p2') + man(CX1 + 19, GND, 'p1', false, 0.7) + use('sofa', CX1 + 27, GND, 1.1)
      + use('lamp', SX0 + 14, L2 + TS, 2.2) + use('lamp', SX0 + 30, L2 + TS, 2.2) + use('lamp', CX1 + 16, L2 + TS, 2.2) + use('lamp', CX1 + 34, L2 + TS, 2.2);
    // the basements: cars on three levels
    const bays = [[BX0 + 4, 700 - 2], [700 + 2, SX0 - 2], [SX0 + 2, CX0 - 2], [CX1 + 2, SX1 - 2], [SX1 + 2, 916 - 2], [916 + 2, BX1 - 4]];
    for (let lv = 1; lv <= 3; lv++) bays.forEach(([a, b], i) => { if (r() < 0.78) { const flip = r() < 0.5, x = a + (b - a - 25) * r(); inn += flip ? use('car', x + 25, GND + lv * BL, -1, 1) : use('car', x, GND + lv * BL); } });
    s += `<g class="sec-in">${inn}</g>`;

    // ---- everything cut: slabs, walls, columns, the raft
    let c = '';
    for (let k = 0; k <= 27; k++) {
      const y = L2 - k * FF, xr = k >= 26 ? PHX : SX1, t = k === 27 ? 1.5 : TS;
      if (y !== AM0 - FF) c += cut(SX0, y, CX0 + CW, y + t, 'sec-cut fl') + cut(SX0, y, SX0 + 1.8, y + 3, 'sec-cut fl');                       // left wing and its edge beam
      c += cut(CX1 - CW, y, xr, y + t, 'sec-cut fl') + cut(xr - 1.8, y, xr, y + 3, 'sec-cut fl');                                                // right wing and its edge beam
    }
    c += cut(PL0, L2, SX0, L2 + TS) + cut(PL0, L2 - FF, SX0, L2 - FF + TS) + cut(PL0, PLR, SX0, PLR + 1.5) + cut(SX1, PRR, PR1, PRR + 1.5);       // podium floors and roofs
    c += cut(PL0, L2, PL0 + 1.8, L2 + 3) + cut(PL0, L2 - FF, PL0 + 1.8, L2 - FF + 3) + cut(PL0, PLR, PL0 + 1.8, PLR + 3) + cut(PR1 - 1.8, PRR, PR1, PRR + 3);
    c += cut(SX0 - 0.8, PLR, SX0 + 0.8, GND) + cut(SX1 - 0.8, PRR, SX1 + 0.8, GND);                                                               // the tower's columns down through the base
    c += cut(BX0, GND, BX1, GND + 1.5);                                                                                                          // ground floor slab
    for (let lv = 1; lv <= 2; lv++) c += cut(BX0, GND + lv * BL, CX0 + CW, GND + lv * BL + TS) + cut(CX1 - CW, GND + lv * BL, BX1, GND + lv * BL + TS);
    c += cut(BX0, GND, BX0 + 2.2, RAFT) + cut(BX1 - 2.2, GND, BX1, RAFT);                                                                        // retaining walls
    [700, SX0, SX1, 916].forEach(x => { c += cut(x - 0.8, GND + 1.5, x + 0.8, RAFT); });                                                         // basement columns
    c += cut(BX0, RAFT, CX0 + CW, RB) + cut(LC, RAFT, BX1, RB) + cut(CX0 - 3, RB - 0.2, LC + CW + 3, PIT) + `<rect class="sec-fill" x="${LA}" y="${RAFT}" width="${n1(LC - LA)}" height="7"/>`;   // the raft and the lift pit
    c += cut(CX0, OVR, CX0 + CW, RAFT + 7) + cut(LC, OVR, LC + CW, RAFT + 7) + cut(CX1 - CW, OVR, CX1, RAFT) + cut(CX0, OVR, CX1, OVR + 1.2);   // core walls, the overrun's roof
    s += `<g class="sec-cuts">${c}</g>`;

    // ---- the outer profile, heavy: the ground, the basement box, then the building against the sky
    s += `<path class="ln thick prof gnd" d="${GD}"/>`;
    s += `<path class="ln thick prof shaft" d="${PD}"/>`;
    s += `</g>`;
    return s;
  }

  FIGS.rules = host => {
    // each rule book with a picture of what it governs (Sinnie, 4 Dec: "make this more visual"): toolbench step pictograms,
    // the Board 1 "Building code" icon, and the toolbench's drawn economics pictogram for money
    const DOCS = [
      [60, 80, 'Density (FSR)', 'Zoning By-law, Downtown ODP', 1, 'img:images/picto/step-fsr.png'], [60, 330, 'Height and views', 'Public Views Guidelines', '1 2', 'img:images/picto/step-views.png'], [60, 580, 'Floor plate size', 'Floor plate bulletin', 1, 'img:images/picto/step-floorplate.png'],
      [1100, 80, 'Shadows on parks', 'City shadow-study rules', 1, 'img:images/picto/step-solar.png'], [1100, 330, 'Building code', 'Vancouver Building By-law', 1, 'img:images/icons/io-code.png'], [1100, 580, 'Money', 'Cost guides, City charges', 1, 'iso:economics'],
    ];
    const TY = [234, 380, 523], CW = 440, CH = 140;
    /* the tower as a building section (Sinnie, 4 Dec review: "make this look like an actual section of a building (more
       detailed)", "add a white fill"; second review: "revise this tower drawing, it looks wrong"), then redrawn with its inside
       for the final review (Ruijie, 10 Dec): towerSection above. The cards' leaders now end on the building's outline, clear
       of what is drawn inside it. */
    let s = towerSection(F('1 2'));
    DOCS.forEach(([x, y, a, b, k, ic], i) => {
      const left = x < 800, ex = left ? x + CW : x, tx = left ? 728 : 872, ty = TY[i % 3];
      const icon = ic.startsWith('img:') ? `<image href="${ic.slice(4)}" x="${x + 16}" y="${y + 14}" width="112" height="112" preserveAspectRatio="xMidYMid meet"/>` : `<use href="#iso-${ic.slice(4)}" x="${x + 8}" y="${y + 6}" width="128" height="128"/>`;
      s += `<g${F(k)}><line class="ln s-sky dsh lead" x1="${ex}" y1="${y + CH / 2}" x2="${tx}" y2="${ty}"/><g class="pop"><path class="card" d="M${x + 10} ${y}h${CW - 34}l24 24v${CH - 34}a10 10 0 0 1-10 10h-${CW - 20}a10 10 0 0 1-10-10v-${CH - 20}a10 10 0 0 1 10-10z"/><path class="ln s-muted" d="M${x + CW - 24} ${y}v24h24"/><g class="pic">${icon}</g>${T(x + 146, y + 62, a, 't-b')}${T(x + 146, y + 96, b, 't-m')}</g></g>`;
    });
    const svg = mount(host, 1600, 820, s);
    // the pictures in the Board 1 icon style, cyan like Board 1's knowledge documents (4 Dec, "match the style on the boards")
    if (window.B1) { window.B1.swap(svg); svg.$$('.pic').forEach(g => g.classList.add('b1', 'b1-cyan')); }
    const t = TL();
    if (!t) return {};
    t.from(svg.$$('.sec-fill, .gr'), { autoAlpha: 0, duration: 0.4 }, 0.3);
    t.from(svg.$$('.fl'), { autoAlpha: 0, duration: 0.2, stagger: 0.006 }, 0.2);
    t.from(svg.$$('.sec-cuts > :not(.fl)'), { autoAlpha: 0, duration: 0.4 }, 0.5);
    pen(t, svg.$$('.prof'), 0, 1.1);
    t.from(svg.$$('.sec-in, .site'), { autoAlpha: 0, duration: 0.7 }, 0.8);
    t.from(svg.$$('.pop'), { autoAlpha: 0, y: 18, stagger: 0.09 }, 0.7);
    t.from(svg.$$('.lead'), { autoAlpha: 0, stagger: 0.09, duration: 0.4 }, 0.9);
    return { intro: t };                                   // (the yellow dot's round went: the pen visits the cards instead, hands.js visit)
  };

  /* ------------------------------------------------------------------ 4 the same tower, three times */
  /* the windows hold screenshots of our own tools (Sinnie, 4 Dec: "redo this with actual tool interface") */
  /* 4 Dec review: "include the sun wind studio here", "highlight each as they show up": four windows in the order of the
     script, each lit by its own sentence (data-focus 2, 3, 4, 4), the re-entry arrows by sentence 5 */
  /* 4 Dec, second review: each window's title bar in its own kit colour ("make the tab a different color for each"), wider gaps
     so the re-entry notes no longer run into the windows ("text is overlapping"), the pen selects each window in turn
     (hands.js visit, data-gesture="visit:2,3,4" on the page), and the red arrows' heads appear after their lines. */
  FIGS.retype = host => {
    const X = [10, 470, 930, 1390], Y = 200, W = 380, H = 320, BAR = 44;
    /* 19 Dec: each window opens its live tool in a new tab (the fifth entry), and says so on its title bar */
    const TOOLS = [['Downtown Massing Tool', 'images/tool-dtmass-report.jpg', 2, 'cyan', 'https://xubynii.github.io/dtmass/'], ['Vista', 'images/tool-vista.jpg', 3, 'coral', 'https://ruijieliu6.github.io/vancouver-tall-view-tool/'], ['Program Value Visualizer', 'images/tool-pvv.jpg', 4, 'yellow', 'https://ruijieliu6.github.io/program-value-visualizer/'], ['Sun & Wind Studio', 'images/tool-sunwind.jpg', 4, 'purple', 'https://xubynii.github.io/sun-wind-studio/']];
    let s = '<defs>' + X.map((x, i) => `<clipPath id="rt-clip-${i}"><rect x="${x + 1}" y="${Y + BAR}" width="${W - 2}" height="${H - BAR - 1}"/></clipPath>`).join('') + '</defs>';
    X.forEach((x, i) => {
      const [name, src, k, col, url] = TOOLS[i];
      s += `<g${F(k)}><a class="winlink" href="${url}" target="_blank" rel="noopener"><title>Open ${name.replace('&', 'and')} in a new tab</title><g class="win"><rect class="card" x="${x}" y="${Y}" width="${W}" height="${H}" rx="14"/><g class="b1-${col}"><path class="tab" d="M${x} ${Y + BAR}V${Y + 14}a14 14 0 0 1 14-14h${W - 28}a14 14 0 0 1 14 14v${BAR - 14}z"/></g><circle class="dot tab-dot" cx="${x + 22}" cy="${Y + 22}" r="5"/><circle class="dot tab-dot" cx="${x + 40}" cy="${Y + 22}" r="5"/><circle class="dot tab-dot" cx="${x + 58}" cy="${Y + 22}" r="5"/>${T(x + 80, Y + 29, name, 't-m tab-t')}${T(x + W - 16, Y + 28, 'open \u2197', 't-s open-t', 'end')}<g class="in"><image href="${src}" x="${x + 1}" y="${Y + BAR}" width="${W - 2}" height="${H - BAR - 1}" preserveAspectRatio="xMidYMin slice" clip-path="url(#rt-clip-${i})"/></g></g></a></g>`;   // data-focus on the wrapper, never on what GSAP fades
      if (i < 3) { const gx = x + W + 40; s += `<g${F(5)}><g class="rt">${arrow([x + W + 8, Y + H / 2 + 18], [x + W + 72, Y + H / 2 + 18], { col: 'red', head: 15 })}${T(gx, Y + H / 2 - 16, i === 1 ? 'convert' : 're-enter', 't-s t-red rt-t', 'middle')}${T(gx, Y + H / 2 + 2, i === 1 ? 'coordinates' : 'by hand', 't-s t-red rt-t', 'middle')}</g></g>`; }
    });
    const svg = mount(host, 1600, 820, s, '0 150 1800 440');
    const t = TL();
    if (!t) return {};
    const wins = svg.$$('.win'), notes = svg.$$('.rt');
    wins.forEach((w, i) => {
      const at = i * 0.7;
      t.from(w, { autoAlpha: 0, y: 20 }, at);
      t.from(w.querySelector('.in'), { autoAlpha: 0, duration: 0.5 }, at + 0.25);
      if (notes[i]) { arrows(t, notes[i], at + 0.5, 0.35); t.from(notes[i].querySelectorAll('text'), { autoAlpha: 0, duration: 0.3 }, at + 0.85); }
    });
    return { intro: t };
  };

  /* ------------------------------------------------------------------ 29 next steps: a hub and six cards */
  /* Sinnie, 4 Dec review: "talk about open source here, generate support visuals". The shared model in the middle; round it
     what comes next, in the order of the script: nodes that exchange information, a process users arrange, where AI helps
     (sentence 1); tested with users (2); the open-source library (3); tools that work together (4). Board 1 icon kit. */
  FIGS.next = host => {
    /* 4 Dec, second review: "text are sticking out": wider cards, the long title on two lines */
    const CARDS = [
      [40, 90, ['Nodes exchange information'], 'one model, every tool reads it', 1, 'step-studies', 'cyan'],
      [40, 330, ['Users arrange their own process'], 'a workflow built from the graph', 1, 'step-options', 'coral'],
      [40, 570, ['Where AI can help'], 'words into requests and drafts; code checks', 1, 'ai', 'purple'],
      [990, 90, ['Tested with architects', 'and designers'], 'which functions are genuinely useful', 2, 'step-compare', 'coral'],
      [990, 330, ['An open-source library'], 'adapt a tool, share it, contribute it back', 3, 'library', 'magenta'],
      [990, 570, ['Tools that work together'], 'redesigning how architects use them', 4, 'icon-tools', 'cyan'],
    ];
    /* third review: "text are outside the lines" → wider cards, smaller titles (.nx-t), and the dot shadow of the screenshots behind each card */
    const CW = 585, CH = 150, HX = 800, HY = 410;
    let s = `<defs><pattern id="nx-dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="var(--text)"/></pattern></defs>`;
    CARDS.forEach(([x, y, a, b, k, ic, col]) => {
      const left = x < HX, ex = left ? x + CW : x;
      const title = a.length > 1 ? T(x + 150, y + 56, a[0], 't-b nx-t') + T(x + 150, y + 84, a[1], 't-b nx-t') : T(x + 150, y + 68, a[0], 't-b nx-t');
      s += `<g${F(k)}><line class="ln s-sun dsh lead" x1="${ex}" y1="${y + CH / 2}" x2="${HX + (left ? -118 : 118)}" y2="${HY + (y + CH / 2 - HY) * 0.45}"/><g class="pop"><rect class="dotsh" x="${x + 9}" y="${y + 9}" width="${CW}" height="${CH}" rx="14"/><rect class="card" x="${x}" y="${y}" width="${CW}" height="${CH}" rx="14"/><g class="pic b1 b1-${col}"><use href="#b1-${ic}" x="${x + 14}" y="${y + 12}" width="126" height="126"/></g>${title}${T(x + 150, y + (a.length > 1 ? 114 : 100), b, 't-m')}</g></g>`;
    });
    s += `<g class="hub pop b1 b1-yellow"><circle class="card" cx="${HX}" cy="${HY}" r="118"/><use href="#b1-icon-engine" x="${HX - 90}" y="${HY - 112}" width="180" height="180"/>${T(HX, HY + 92, 'Shared tower model', 't-b', 'middle')}</g>`;
    const svg = mount(host, 1600, 820, s, '0 40 1600 740');
    const t = TL();
    if (!t) return {};
    t.from(svg.$('.hub'), { autoAlpha: 0, scale: 0.6, transformOrigin: '50% 50%', duration: 0.6, ease: 'back.out(1.4)' }, 0);
    t.from(svg.$$('.lead'), { autoAlpha: 0, duration: 0.4, stagger: 0.12 }, 0.5);
    t.from(svg.$$('g[data-focus] .pop'), { autoAlpha: 0, y: 18, stagger: 0.12 }, 0.6);
    return { intro: t };
  };

  /* ------------------------------------------------------------------ 6 three lessons */
  /* three small animations in the Board 1 inputs/outputs icon style (Sinnie, 4 Dec, on page 16: "this is the style i want") */
  FIGS.lessons = host => {
    const IC = (n, x, y, w, h) => `<image href="images/icons/io-${n}.png" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
    let s = '';
    // 1 running the check: the rules and the model go into one check, which runs and passes
    s += `<g${F(1)}><g class="col">${IC('json', 110, 200, 90, 110)}${T(155, 332, 'rules', 't-s', 'middle')}${IC('3d', 105, 368, 100, 80)}${T(155, 472, 'model', 't-s', 'middle')}`
      + `<path class="ln s-dim dsh p1a" d="M210 255C250 255 250 320 290 320"/><path class="ln s-dim dsh p1b" d="M210 410C250 410 250 350 290 350"/>`
      + `<rect class="card" x="290" y="270" width="190" height="130" rx="12"/>${T(385, 318, 'check', 't-b', 'middle')}<rect x="315" y="350" width="140" height="12" rx="6" fill="var(--text)" fill-opacity=".12"/><rect class="bar1" x="315" y="350" width="140" height="12" rx="6" fill="var(--sky)"/>`
      + `<g class="ok1"><circle cx="472" cy="276" r="20" fill="var(--sky)"/><path d="M462 276l7 7 13-14" fill="none" stroke="var(--bg)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>`
      + `<circle class="dot f-sky tok1a" r="6" cx="210" cy="255"/><circle class="dot f-sky tok1b" r="6" cx="210" cy="410"/>`
      + `${T(300, 560, 'Running', 't-h', 'middle')}${T(300, 598, 'the check', 't-h', 'middle')}</g></g>`;
    // 2 connecting the result to the right version: the result moves along and joins version 3
    s += `<g${F(2)}><g class="col">`
      + [680, 800, 920].map((c, k) => `<rect class="card${k === 2 ? ' on' : ''}" x="${c - 56}" y="372" width="112" height="100" rx="10"/>${IC('3d', c - 46, 384, 92, 74)}${T(c, 498, 'v' + (k + 1), 't-m', 'middle')}`).join('')
      + `<line class="ln s-sky thick link2" x1="920" y1="298" x2="920" y2="372"/>`
      + `<g class="res2"><rect class="card" x="624" y="198" width="112" height="100" rx="10"/>${IC('captures', 634, 212, 92, 72)}${T(680, 186, 'result', 't-s', 'middle')}</g>`
      + `${T(800, 560, 'Connecting the result', 't-h', 'middle')}${T(800, 598, 'to the right version', 't-h', 'middle')}</g></g>`;
    // 3 deciding how to respond: the result goes to the designer, who revises or brings it forward
    s += `<g${F(3)}><g class="col"><rect class="card" x="1250" y="188" width="100" height="80" rx="10"/>${IC('captures', 1258, 196, 84, 64)}`
      + `<line class="ln s-dim" x1="1300" y1="268" x2="1300" y2="300"/><rect class="card on" x="1205" y="300" width="190" height="56" rx="28"/>${T(1300, 336, 'you decide', 't-b t-sky', 'middle')}`
      + `<path class="ln s-dim dsh b3a" d="M1265 356C1220 380 1190 380 1180 404"/><path class="ln s-dim dsh b3b" d="M1335 356C1380 380 1410 380 1420 404"/>`
      + `${IC('3d', 1130, 404, 100, 72)}${T(1180, 498, 'revise', 't-m', 'middle')}${IC('boards', 1375, 410, 90, 66)}${T(1420, 498, 'bring forward', 't-m', 'middle')}`
      + `<circle class="dot f-sky tok3" r="6" cx="1300" cy="356"/>`
      + `${T(1300, 560, 'Deciding how', 't-h', 'middle')}${T(1300, 598, 'to respond', 't-h', 'middle')}</g></g>`;
    const svg = mount(host, 1600, 820, s, '90 160 1420 470');
    const t = TL();
    if (!t) return {};
    t.from(svg.$$('.col'), { autoAlpha: 0, y: 24, stagger: 0.35 }, 0.1);
    // each panel keeps doing its one thing
    const loop = LOOP({ repeatDelay: 0.8 });
    const bar = svg.$('.bar1'), ok = svg.$('.ok1'), res = svg.$('.res2'), link = svg.$('.link2'), tok3 = svg.$('.tok3');
    loop.set(bar, { attr: { width: 0 } }, 0).set(ok, { autoAlpha: 0, scale: 0.6, transformOrigin: '50% 50%' }, 0)
      .set(res, { x: 0 }, 0).set(link, { autoAlpha: 0 }, 0);
    along(loop, svg.$('.tok1a'), svg.$('.p1a'), 0.8, 0.1);
    along(loop, svg.$('.tok1b'), svg.$('.p1b'), 0.8, 0.25);
    loop.to(bar, { attr: { width: 140 }, duration: 1.1, ease: 'power1.inOut' }, 1.0).to(ok, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' }, 2.1);
    loop.to(res, { x: 120, duration: 0.6 }, 0.4).to(res, { x: 240, duration: 0.6 }, 1.2).set(link, { autoAlpha: 1 }, 1.8);
    pen(loop, link, 1.8, 0.4);
    along(loop, tok3, svg.$('.b3a'), 0.7, 0.5);
    along(loop, tok3, svg.$('.b3b'), 0.7, 1.6);
    loop.to({}, { duration: 1.2 }, 2.4);
    return { intro: t, loop };
  };

  /* ------------------------------------------------------------------ 7 ten steps, seven breaks */
  const STEPS = [['1', 'Brief', 0], ['2', 'Site truth', 0], ['3a', 'Views', 1], ['3b', 'Solar', 1], ['3c', 'Floor plate', 1], ['3d', 'Separation', 1], ['3e', 'FSR', 1], ['4', 'Options', 0], ['5', 'Studies', 0], ['6', 'Compare', 0], ['7', 'City enquiry', 0], ['8', 'Freeze', 0], ['9', 'Submit', 1], ['10', 'City decides', 0]];
  const KEYS = STEPS.map(s => s[0]);
  const PAINS = [
    ['a', 'Rules change', ['2', '3a', '3b', '3c', '3d', '3e', '7', '9', '10']], ['b', 'Reasons get lost', ['1', '4', '5', '6', '7', '8', '10']], ['c', 'Options narrow early', ['4', '5', '6']],
    ['d', 'Files lose meaning', ['2', '3a', '3b', '3c', '3d', '3e', '4', '5', '9']], ['e', 'Versions drift', ['4', '5', '8', '9']], ['f', 'False certainty', ['3a', '3b', '3c', '3d', '3e', '5', '6', '7', '10']], ['g', 'Who owns it?', ['6', '7', '8', '9']],
  ];
  FIGS.steps = host => {
    const X = i => 350 + i * 92, Y0 = 120, LY = k => 300 + k * 72;
    let s = `<line class="ln s-dim spine" x1="${X(0)}" x2="${X(13)}" y1="${Y0}" y2="${Y0}"/>`;
    s += `<circle class="ln s-org thick" cx="56" cy="104" r="11"/>${T(80, 110, 'people lead', 't-s')}<circle class="ln s-sky thick" cx="56" cy="140" r="11"/>${T(80, 146, 'tools compute', 't-s')}`;
    STEPS.forEach(([k, name, tool], i) => {
      const f = k[0] === '3' || k === '4' || k === '7' ? '1 2' : '1', w = name.split(' ');
      s += `<g${F(f)}><g class="node"><circle class="ln thick ${tool ? 's-sky' : 's-org'}" cx="${X(i)}" cy="${Y0}" r="30" style="fill:var(--${tool ? 'sky' : 'sun'}-soft)"/>${T(X(i), Y0 + 7, k, 't-k', 'middle')}${T(X(i), Y0 + 58, w[0], 't-s', 'middle')}${w[1] ? T(X(i), Y0 + 78, w[1], 't-s', 'middle') : ''}</g></g>`;
    });
    PAINS.forEach(([k, name, at], n) => {
      const y = LY(n), idx = at.map(a => KEYS.indexOf(a));
      let o = `<line class="lo" x1="${X(0) - 30}" x2="${X(13) + 30}" y1="${y}" y2="${y}"/><circle class="ln s-mag" cx="56" cy="${y}" r="15"/>${T(56, y + 6, k, 't-s t-mag', 'middle')}${T(84, y + 7, name, 't')}`;
      idx.forEach((i, q) => { if (idx[q + 1] === i + 1) o += `<line class="run" x1="${X(i)}" x2="${X(i + 1)}" y1="${y}" y2="${y}" stroke="var(--magenta)" stroke-opacity=".45" stroke-width="6" stroke-linecap="round"/>`; });
      idx.forEach(i => { o += `<circle class="dot f-mag mark" cx="${X(i)}" cy="${y}" r="7.5"/>`; });
      s += `<g${F(1)}><g class="lane">${o}</g></g>`;
    });
    const svg = mount(host, 1600, 820, s);
    const t = TL();
    if (!t) return {};
    pen(t, svg.$('.spine'), 0, 0.9);
    t.from(svg.$$('.node'), { autoAlpha: 0, scale: 0.6, transformOrigin: '50% 30%', stagger: 0.06, duration: 0.4, ease: 'back.out(1.6)' }, 0.1);
    svg.$$('.lane').forEach((l, n) => {
      const at = 1.2 + n * 0.16;
      t.from(l, { autoAlpha: 0, x: -16, duration: 0.4 }, at);
      t.from(l.querySelectorAll('.mark'), { scale: 0, transformOrigin: '50% 50%', stagger: 0.03, duration: 0.3, ease: 'back.out(2)' }, at + 0.1);
    });
    return { intro: t };
  };

  /* ------------------------------------------------------------------ 8 where today's tools stop */
  FIGS.tools = host => {
    const X = i => 380 + i * 62, Y = r => 160 + r * 80;
    const ROWS = [
      ['Autodesk Forma', 'ext', { '2': 1, '3b': 1, '4': 1, '5': 1, '6': 1, '9': 1 }, 'No Vancouver permit logic'],
      ['Rhino + Grasshopper', 'ext', { '2': .5, '3a': .5, '3b': .5, '3c': .5, '3d': .5, '3e': .5, '4': 1, '5': 1, '6': .5, '9': 1 }, 'Needs scripting skill; no judgment'],
      ['TestFit', 'ext', { '2': 1, '3e': .5, '4': 1, '5': .5, '6': 1, '9': 1 }, 'Vancouver zoning data unverified'],
      ['Vista', 'team', { '3a': 1, '5': .5, '6': .5 }, 'Approximate, study-only views'],
      ['Downtown Massing Tool', 'team', { '2': .5, '3e': .5, '4': .5, '6': .5 }, 'Hub link not built yet'],
      ['Program Value Visualizer', 'team', { '4': .5, '5': .5, '6': .5 }, 'Value is not feasibility'],
      ['Solar Shading Explorer', 'mate', { '3b': .5, '5': .5, '6': .5 }, 'Facade only; no City shadow test'],
    ];
    const COL = { ext: 'text', team: 'sky', mate: 'teal' }, FOC = { ext: 1, team: 1, mate: 1 };
    let s = '';
    for (const k of ['7', '10']) { const i = KEYS.indexOf(k); s += `<g${F(k === '7' ? 2 : 3)}><g class="gap"><rect x="${X(i) - 27}" y="34" width="54" height="${Y(6) + 40 - 34}" rx="27" fill="var(--sun-soft)" fill-opacity=".45" stroke="var(--sun)" stroke-width="1.4" stroke-dasharray="5 6"/>${T(X(i), Y(6) + 74, k === '7' ? 'City enquiry' : 'City decides', 't-s t-mag', 'middle')}</g></g>`; }
    STEPS.forEach(([k], i) => { s += `<g class="hd"><circle class="ln s-muted" cx="${X(i)}" cy="70" r="19" style="fill:var(--bg-2)"/>${T(X(i), 76, k, 't-s', 'middle', 'style="fill:var(--text)"')}</g>`; });
    s += T(60, 76, 'Step', 't-s') + T(1240, 76, 'Where it stops', 't-s');
    ROWS.forEach(([name, kind, at, note], r) => {
      const y = Y(r), c = COL[kind];
      let o = `<line class="lo" x1="${X(0) - 20}" x2="${X(13) + 20}" y1="${y}" y2="${y}"/><rect x="40" y="${y - 20}" width="4" height="40" rx="2" fill="var(--${c})"/>${T(60, y + 7, name, 't')}${T(1240, y + 6, note, 't-m')}`;
      KEYS.forEach((k, i) => { if (at[k]) o += at[k] === 1 ? `<circle class="dot mark" cx="${X(i)}" cy="${y}" r="9.5" fill="var(--${c})"/>` : `<circle class="mark" cx="${X(i)}" cy="${y}" r="8.5" fill="var(--bg-2)" stroke="var(--${c})" stroke-width="2"/>`; });
      s += `<g${F(FOC[kind])}><g class="row">${o}</g></g>`;
    });
    s += `<g class="key"><rect x="40" y="${Y(6) + 56}" width="4" height="22" rx="2" fill="var(--text)"/>${T(54, Y(6) + 73, 'others', 't-s')}<rect x="124" y="${Y(6) + 56}" width="4" height="22" rx="2" fill="var(--sky)"/>${T(138, Y(6) + 73, 'ours', 't-s')}<rect x="196" y="${Y(6) + 56}" width="4" height="22" rx="2" fill="var(--teal)"/>${T(210, Y(6) + 73, 'a classmate', 't-s')}</g>`;
    const svg = mount(host, 1600, 820, s);
    const t = TL();
    if (!t) return {};
    t.from(svg.$$('.hd'), { autoAlpha: 0, y: -10, stagger: 0.03, duration: 0.3 }, 0);
    svg.$$('.row').forEach((row, r) => {
      const at = 0.5 + r * 0.18;
      t.from(row, { autoAlpha: 0, x: -16, duration: 0.4 }, at);
      t.from(row.querySelectorAll('.mark'), { scale: 0, transformOrigin: '50% 50%', stagger: 0.04, duration: 0.3, ease: 'back.out(2)' }, at + 0.1);
    });
    t.from(svg.$('.key'), { autoAlpha: 0, duration: 0.3 }, 1.6);
    t.from(svg.$$('.gap'), { autoAlpha: 0, scaleY: 0.2, transformOrigin: '50% 0%', stagger: 0.2, duration: 0.6 }, 2.1);
    const loop = LOOP({ repeatDelay: 1.4 });
    loop.to(svg.$$('.gap rect'), { fillOpacity: 0.95, duration: 0.7, yoyo: true, repeat: 1, stagger: 0.2 });
    return { intro: t, loop };
  };

  /* ------------------------------------------------------------------ 9 who does what */
  FIGS.roles = host => {
    const N = { you: [300, 420, 84, 'org', 'People', 'decide'], ai: [840, 170, 72, 'pur', 'AI writes', 'words'], code: [840, 650, 72, '', 'Code', 'checks'], tool: [1250, 650, 66, 'sky', 'Tools', 'compute'] };
    const VAR = { org: 'orange', pur: 'purple', sky: 'sky', '': 'text' };
    const p = k => [N[k][0], N[k][1]], r = k => N[k][2] + 8;
    const E = [
      ['e1', 'you', 'ai', 40, 'org', '2', [606, 290, 'start'], ['what to test,', 'in plain words']],
      ['e2', 'ai', 'code', -34, 'pur', '2', [770, 396, 'end'], ['a structured', 'request']],
      ['e3', 'code', 'ai', -34, 'red', '1', [912, 396, 'start'], ['fails a check: revise', 'three rounds at most']],
      ['e4', 'code', 'tool', 30, '', '1', [1046, 584, 'middle'], ['router runs the tools']],
      ['e5', 'tool', 'code', 30, 'sky', '1', [1046, 742, 'middle'], ['results, recomputed']],
      ['e6', 'code', 'you', 46, '', '3', [470, 690, 'middle'], ['checked and cited,', 'no verdict']],
    ];
    let s = '';
    for (const [id, a, b, bend, col, f, at, words] of E) s += `<g${F(f)}><g class="edge">${arrow(p(a), p(b), { bend, ra: r(a), rb: r(b), col, id: 'roles-' + id, cls: id === 'e3' ? 'dsh' : '' })}${words.map((w, i) => T(at[0], at[1] + i * 24, w, i ? 't-s' : 't-m', at[2], i ? '' : 'style="fill:var(--text)"')).join('')}</g></g>`;
    const NF = { you: '3', ai: '2', code: '1', tool: '1' };
    for (const k in N) { const [x, y, rad, col, a, b] = N[k]; s += `<g${F(NF[k])}><g class="role"><circle cx="${x}" cy="${y}" r="${rad}" fill="var(--${VAR[col]})" fill-opacity=".13" stroke="var(--${VAR[col]})" stroke-width="2.4" class="glow"/>${T(x, y - 2, a, 't-b', 'middle')}${T(x, y + 26, b, 't-b', 'middle', `style="fill:var(--${VAR[col]})"`)}</g></g>`; }
    const NEVER = ['confer compliance', 'refresh City policy', 'supply a survey', 'repair a lost file', 'settle values', 'replace City discretion'];
    s += `<g${F(2)}><g class="never">${T(1150, 150, 'The AI never', 't-b t-red')}${NEVER.map((n, i) => `<g class="nv"><path class="ln s-red thick" d="M1152 ${186 + i * 36}l12 12m0-12l-12 12"/>${T(1180, 199 + i * 36, n, 't')}</g>`).join('')}</g></g>`;
    s += `<circle class="dot f-sun glow runner" cx="300" cy="420" r="9"/>`;
    const svg = mount(host, 1600, 820, s);
    const t = TL();
    if (!t) return {};
    t.from(svg.$$('.role'), { autoAlpha: 0, scale: 0.7, transformOrigin: '50% 50%', stagger: 0.18, ease: 'back.out(1.5)' }, 0);
    t.from(svg.$$('.edge'), { autoAlpha: 0, stagger: 0.22, duration: 0.45 }, 0.8);
    svg.$$('.edge').forEach((e, i) => arrows(t, e, 0.8 + i * 0.22, 0.5));
    t.from(svg.$$('.nv'), { autoAlpha: 0, x: 14, stagger: 0.07, duration: 0.35 }, 2.2);
    t.from(svg.$('.never text'), { autoAlpha: 0, duration: 0.3 }, 2.1);
    t.from(svg.$('.runner'), { autoAlpha: 0, duration: 0.3 }, 2.4);
    // one request, handed round: you, AI, code, tools, code, back to the AI once, code, you
    const dot = svg.$('.runner'), path = k => svg.$('#roles-' + k), loop = LOOP({ repeatDelay: 1 });
    [['e1', 1.1], ['e2', 0.9], ['e4', 0.8], ['e5', 0.8], ['e3', 0.9], ['e2', 0.9], ['e6', 1.2]].forEach(([k, d]) => along(loop, dot, path(k), d, '+=.3'));
    return { intro: t, loop };
  };

  /* ------------------------------------------------------------------ 11 one project file */
  FIGS.hub = host => {
    const cx = 800, cy = 400, RX = 530, RY = 285;
    const NODES = [['City model', 'Vista', 1], ['Protected views', 'Vista', 1], ['Massing + limits', 'Downtown Massing Tool', 1], ['Value + City charges', 'Program Value Visualizer', 1], ['Sun, wind, rain', 'next', 0], ['Code + brief checks', 'next', 0], ['Precedent towers', 'next', 0], ['Board diagrams', 'next', 0]];
    let s = '';
    NODES.forEach(([a, b, on], i) => {
      const ang = (-90 + 22.5 + i * 45) * Math.PI / 180, x = cx + RX * Math.cos(ang), y = cy + RY * Math.sin(ang);
      s += `<g${F(on ? 1 : 2)}><line class="ln thick ${on ? 's-sky' : 's-sun dsh'} spoke" x1="${cx}" y1="${cy}" x2="${n1(x)}" y2="${n1(y)}"/><g class="pill"><rect class="card ${on ? 'on' : 'off'}" x="${n1(x - 160)}" y="${n1(y - 44)}" width="320" height="88" rx="44"/>${T(n1(x), n1(y - 2), a, 't-b', 'middle')}${T(n1(x), n1(y + 24), b, on ? 't-s' : 't-s t-sun', 'middle')}</g></g>`;
    });
    s += `<g class="core"><circle class="glow" cx="${cx}" cy="${cy}" r="128" fill="var(--sun-soft)" stroke="var(--sun)" stroke-width="2"/>${T(cx, cy - 8, 'One project file', 't-h', 'middle')}${T(cx, cy + 24, 'units · coordinates', 't-m t-sun', 'middle')}${T(cx, cy + 48, 'sources · decisions', 't-m t-sun', 'middle')}</g>`;
    s += `<g class="key"><line class="ln thick s-sky" x1="60" x2="110" y1="776" y2="776"/>${T(122, 782, 'built', 't-s')}<line class="ln thick s-sun dsh" x1="200" x2="250" y1="776" y2="776"/>${T(262, 782, 'next', 't-s')}</g>`;
    const svg = mount(host, 1600, 820, s);
    const t = TL();
    if (!t) return {};
    t.from(svg.$('.core'), { autoAlpha: 0, scale: 0.5, transformOrigin: '50% 50%', duration: 0.7, ease: 'back.out(1.6)' }, 0);
    const pills = svg.$$('.pill'), spokes = svg.$$('.spoke');
    pills.forEach((pl, i) => {
      const at = 0.6 + i * 0.14 + (i > 3 ? 0.5 : 0);
      t.from(spokes[i], { autoAlpha: 0, duration: 0.35 }, at);
      t.from(pl, { autoAlpha: 0, scale: 0.8, transformOrigin: '50% 50%', duration: 0.45 }, at + 0.1);
    });
    t.from(svg.$('.key'), { autoAlpha: 0, duration: 0.3 }, 2.2);
    return { intro: t };
  };

  /* ------------------------------------------------------------------ 12 the design loop */
  FIGS.loop = host => {
    const cx = 720, cy = 410, RX = 520, RY = 300, ORX = 270, ORY = 118, OCY = 404;
    const STAGES = [['01', 'Concept / research', 'site, climate, zoning, brief'], ['02a', 'Form', 'massing options, basic or advanced'], ['02b', 'Program', 'stack uses, test area and mix'], ['03', 'Schematic', 'core, structure grid, circulation'], ['04', 'Design development', 'facade, systems, details']];
    const NODES = ['Sun', 'Rain', 'View cone', 'Traffic', 'Circulation', 'Economics', 'Energy', 'Structure', 'Building code', 'Your tool'];
    const ang = k => (-90 + 72 * k) * Math.PI / 180, SX = d => cx + RX * Math.cos(d * Math.PI / 180), SY = d => cy + RY * Math.sin(d * Math.PI / 180);
    let s = `<g${F(2)}><ellipse class="ln s-muted dsh ring" cx="${cx}" cy="${cy}" rx="${RX}" ry="${RY}"/></g>`;
    s += `<g${F(9)}><g class="exit">${arrow([SX(6), SY(6)], [1338, 440], { col: 'sun', ra: 12 })}<rect class="card off" x="1340" y="385" width="230" height="110" rx="12"/>${T(1455, 426, 'Drawing set', 't-b', 'middle')}${T(1455, 452, 'plans · sections', 't-s', 'middle')}${T(1455, 474, 'diagrams · renders', 't-s', 'middle')}</g></g>`;
    s += `<g${F(2)}><g class="orbit back"></g></g>`;
    // the shared model: a small tower on a plate
    const C = Math.cos(Math.PI / 6), ip = (x, y, z) => [n1(cx + (x - y) * C), n1(cy + 40 + (x + y) * 0.5 - z)], pl = a => a.map(q => q.join(',')).join(' '), f = 30, h = 120;
    s += `<g class="model"><polygon class="ground" points="${pl([ip(-80, -80, 0), ip(80, -80, 0), ip(80, 80, 0), ip(-80, 80, 0)])}"/><g class="glow"><polygon fill="#184c70" class="iso" points="${pl([ip(-f, f, 0), ip(f, f, 0), ip(f, f, h), ip(-f, f, h)])}"/><polygon fill="#1f5f8b" class="iso" points="${pl([ip(f, -f, 0), ip(f, f, 0), ip(f, f, h), ip(f, -f, h)])}"/><polygon fill="#8fb4cf" class="iso" points="${pl([ip(-f, -f, h), ip(f, -f, h), ip(f, f, h), ip(-f, f, h)])}"/><polygon fill="#c98900" points="${pl([ip(-f, f, 56), ip(f, f, 56), ip(f, f, 64), ip(-f, f, 64)])}"/><polygon fill="#eda100" points="${pl([ip(f, -f, 56), ip(f, f, 56), ip(f, f, 64), ip(f, -f, 64)])}"/></g>${T(cx, cy + 192, 'One shared model', 't-b', 'middle')}</g>`;
    s += `<g${F(2)}><g class="orbit front"></g></g>`;
    s += `<circle class="dot f-mag glow pulse" cx="${cx}" cy="${cy - RY}" r="10"/>`;   // behind the stage cards: it shows only on the ring between them
    STAGES.forEach(([n, name, sub], k) => { const x = cx + RX * Math.cos(ang(k)), y = cy + RY * Math.sin(ang(k)); s += `<g${F(1)}><g class="stage"><rect class="card stage" x="${n1(x - 160)}" y="${n1(y - 50)}" width="320" height="100" rx="12"/>${T(n1(x - 140), n1(y - 22), n, 't-s t-sun')}${T(n1(x), n1(y + 6), name, 't-b', 'middle')}${T(n1(x), n1(y + 32), sub, 't-s', 'middle')}</g></g>`; });
    const svg = mount(host, 1600, 820, s);
    const back = svg.$('.orbit.back'), front = svg.$('.orbit.front'), NSV = 'http://www.w3.org/2000/svg';
    const pills = NODES.map((name, i) => {
      const g = document.createElementNS(NSV, 'g'), yours = i === NODES.length - 1;
      g.innerHTML = `<rect x="-68" y="-18" width="136" height="36" rx="18" fill="var(--${yours ? 'purple-soft' : 'sky-soft'})" stroke="var(--${yours ? 'purple' : 'sky'})" stroke-width="1.4"${yours ? ' stroke-dasharray="5 5"' : ''}/><text class="t-s" y="6" text-anchor="middle" style="fill:var(--${yours ? 'purple' : 'text'})">${esc(name)}</text>`;
      return g;
    });
    const place = ph => pills.forEach((g, i) => {
      const a = ph + (i / pills.length) * Math.PI * 2, b = Math.sin(a) < 0;
      g.setAttribute('transform', `translate(${n1(cx + ORX * Math.cos(a))} ${n1(OCY + ORY * Math.sin(a))})`);
      if (g._b !== b) { (b ? back : front).appendChild(g); g._b = b; }
    });
    place(0.3);
    const t = TL();
    if (!t) return {};
    t.from(svg.$('.model'), { autoAlpha: 0, y: 20, duration: 0.6 }, 0);
    t.from(svg.$('.ring'), { autoAlpha: 0, duration: 0.6 }, 0.3);
    t.from(svg.$$('.stage'), { autoAlpha: 0, scale: 0.85, transformOrigin: '50% 50%', stagger: 0.14, duration: 0.45 }, 0.5);
    t.from([back, front], { autoAlpha: 0, duration: 0.7 }, 1.3);
    t.from(svg.$('.exit'), { autoAlpha: 0, x: -16, duration: 0.45 }, 1.8);
    t.from(svg.$('.pulse'), { autoAlpha: 0, duration: 0.3 }, 2);
    const spin = LOOP({ defaults: { ease: 'none' } }), ph = { v: 0.3 };
    spin.to(ph, { v: 0.3 + Math.PI * 2, duration: 80, onUpdate: () => place(ph.v) });
    // the pulse: round the ring, back a stage, straight across, on round
    const dot = svg.$('.pulse'), pa = { a: -90 }, setA = () => { dot.setAttribute('cx', n1(SX(pa.a))); dot.setAttribute('cy', n1(SY(pa.a))); };
    const cards = svg.$$('.stage rect'), lit = k => pulse.to(cards[k], { stroke: '#1f5f8b', strokeWidth: 3.2, duration: 0.25, yoyo: true, repeat: 1 });
    const pulse = LOOP(), ring = (to, k) => { pulse.to(pa, { a: to, duration: 1.1, onUpdate: setA }, '+=.3'); lit(k); };
    ring(-18, 1); ring(54, 2); ring(-18, 1);
    pulse.to(dot, { attr: { cx: n1(SX(126)), cy: n1(SY(126)) }, duration: 0.9 }, '+=.3').set(pa, { a: 126 });
    lit(3); ring(198, 4); ring(270, 0);
    return { intro: t, loop: [spin, pulse] };
  };

  /* ------------------------------------------------------------------ 13 why one platform */
  FIGS.why = host => {
    const box = (x, y, w, label, cls = '', tcls = 't-b') => `<g class="nd"><rect class="card ${cls}" x="${x - w / 2}" y="${y - 40}" width="${w}" height="80" rx="12"/>${T(x, y + 8, label, tcls, 'middle')}</g>`;
    const A = [[170, 'Research'], [450, 'Model in CAD'], [750, 'Export to analysis'], [1050, 'Wait for results'], [1350, 'It doesn’t work']], AW = 250, AY = 200;
    // the travelling dots are drawn first, so they pass behind the boxes and show on the arrows between them
    let a = T(45, 96, 'Today', 't-h', 'start', 'style="fill:var(--muted)"') + `<path id="why-a" d="M170 ${AY}H1350" fill="none" stroke="none"/><circle class="dot f-red glow da" cx="170" cy="${AY}" r="9"/>`;
    A.forEach(([x, l], i) => { a += box(x, AY, AW, l, '', i === 4 ? 't-b t-red' : 't-b'); if (i < 4) a += arrow([x + AW / 2 + 4, AY], [A[i + 1][0] - AW / 2 - 4, AY], { head: 11 }); });
    a += `<path id="why-back" class="ln thick s-red dsh" d="M1350 244V318Q1350 336 1332 336H188Q170 336 170 318V258"/><polygon class="dot f-red" points="170,244 164,258 176,258"/>${T(760, 372, 'start over · weeks later · five tools, five files', 't t-red', 'middle')}`;
    const BY = 620;
    let b = T(45, 500, 'In the loop', 't-h', 'start', 'style="fill:var(--sun)"') + `<path id="why-b" d="M240 ${BY}H760" fill="none" stroke="none"/><path id="why-out" d="M760 ${BY}H1030" fill="none" stroke="none"/><circle class="dot f-sun glow db" cx="240" cy="${BY}" r="9"/>`;
    const Bn = [[240, 'Mass'], [500, 'Analyse'], [760, 'Learn']];
    Bn.forEach(([x, l], i) => { b += box(x, BY, 200, l, 'on'); if (i < 2) b += arrow([x + 104, BY], [Bn[i + 1][0] - 104, BY], { col: 'sky', head: 11 }); });
    b += `<path id="why-arc" class="ln thick s-sun" d="M760 576Q760 520 700 520H300Q240 520 240 562"/><polygon class="dot f-sun" points="240,578 234,562 246,562"/>${T(500, 506, 'minutes, same model', 't t-sun', 'middle')}`;
    b += arrow([864, BY], [1036, BY], { col: 'sun' }) + box(1240, BY, 400, 'Proceed, knowing it works', 'off', 't-b t-sun') + T(1240, 700, 'one platform, one model, all the nodes', 't-s', 'middle');
    const svg = mount(host, 1600, 820, `<g${F(1)}><g class="rowa">${a}</g></g><g${F(2)}><g class="rowb">${b}</g></g>`);
    const t = TL();
    if (!t) return {};
    t.from(svg.$$('.rowa .nd'), { autoAlpha: 0, x: -20, stagger: 0.14, duration: 0.4 }, 0.1);
    t.from(svg.$$('.rowa > text, .rowa > path, .rowa > polygon, .rowa > circle'), { autoAlpha: 0, duration: 0.5 }, 0.8);
    arrows(t, svg.$('.rowa'), 0.8, 0.4, 0.1);
    t.from(svg.$$('.rowb .nd'), { autoAlpha: 0, x: -20, stagger: 0.14, duration: 0.4 }, 1.4);
    t.from(svg.$$('.rowb > text, .rowb > path, .rowb > polygon, .rowb > circle'), { autoAlpha: 0, duration: 0.5 }, 1.9);
    arrows(t, svg.$('.rowb'), 1.9, 0.4, 0.1);
    const da = svg.$('.da'), db = svg.$('.db');
    const slow = LOOP({ repeatDelay: 0.4 });
    along(slow, da, svg.$('#why-a'), 6, 0, { ease: 'none' });
    along(slow, da, svg.$('#why-back'), 1.6, '+=.5', { ease: 'power2.in' });
    slow.to(da, { attr: { cx: 170, cy: AY }, duration: 0.4 });
    const fast = LOOP({ repeatDelay: 0.8 });
    for (let k = 0; k < 3; k++) { along(fast, db, svg.$('#why-b'), 0.7, k ? '>' : 0, { ease: 'power1.inOut' }); if (k < 2) along(fast, db, svg.$('#why-arc'), 0.6, '>', { ease: 'power1.inOut' }); }
    along(fast, db, svg.$('#why-out'), 0.9, '>', { ease: 'power2.inOut' });
    fast.to(db, { attr: { r: 16 }, duration: 0.25, yoyo: true, repeat: 1 });
    return { intro: t, loop: [slow, fast] };
  };

  /* ------------------------------------------------------------------ 14 the open-source loop */
  FIGS.open = host => {
    const P = [[130, 160], [1470, 160], [1470, 670], [130, 670]], R = 46;
    const TXT = [['Copy a node as a skill', 'Any tool on the site, exported', 'with its logic and inputs'], ['Run it on your own machine', 'Your data, your model,', 'your agent'], ['Teach your agent a new tool', 'Daylight for a new climate,', 'a local code, a cost model'], ['Contribute it back', 'Reviewed, versioned, listed', 'in the node library']];
    const tray = [620, 300, 360, 220];
    let s = '';
    // library -> 1 -> 2 -> 3 -> 4 -> library. The two long arcs leave and arrive at the top or bottom of the circles, clear of the words beside them
    const R2 = R + 8;
    s += `<g${F('1 2')}><g class="route">${arrow([tray[0], 350], P[0], { rb: R2, col: 'sky', id: 'open-0', bend: 40 })}<path id="open-1" class="ln thick s-sky" d="M130 ${160 - R2}C130 20 1470 20 1470 ${160 - R2 - 13}"/><polygon class="dot f-sky ah" points="1470,${160 - R2} 1464,${160 - R2 - 13} 1476,${160 - R2 - 13}"/>${arrow(P[1], P[2], { ra: R2, rb: R2, col: 'sky', id: 'open-2' })}<path id="open-3" class="ln thick s-sky" d="M1470 ${670 + R2}C1470 810 130 810 130 ${670 + R2 + 13}"/><polygon class="dot f-sky ah" points="130,${670 + R2} 124,${670 + R2 + 13} 136,${670 + R2 + 13}"/>${arrow(P[3], [tray[0], 470], { ra: R2, col: 'sun', id: 'open-4', bend: 40 })}</g></g>`;
    P.forEach(([x, y], i) => {
      const left = x < 800, tx = left ? x + 72 : x - 72, an = left ? 'start' : 'end';
      s += `<g${F('1 2')}><g class="st"><circle cx="${x}" cy="${y}" r="${R}" fill="var(--bg-2)" stroke="var(--sky)" stroke-width="2.4" class="glow"/>${T(x, y + 14, i + 1, 't-h t-sun', 'middle')}${T(tx, y - 12, TXT[i][0], 't-b', an)}${T(tx, y + 16, TXT[i][1], 't-s', an)}${T(tx, y + 38, TXT[i][2], 't-s', an)}</g></g>`;
    });
    let cells = '';
    for (let k = 0; k < 10; k++) { const x = tray[0] + 38 + (k % 5) * 60, y = tray[1] + 78 + Math.floor(k / 5) * 60, last = k === 9; cells += `<rect class="${last ? 'slot' : 'cell'}" x="${x}" y="${y}" width="44" height="44" rx="8" fill="${last ? 'var(--band)' : 'var(--sky-soft)'}"${last ? ' fill-opacity="0"' : ''} stroke="var(--${last ? 'sun' : 'sky'})" stroke-width="1.4"${last ? ' stroke-dasharray="5 5"' : ''}/>`; }
    s += `<g class="tray"><rect class="card" x="${tray[0]}" y="${tray[1]}" width="${tray[2]}" height="${tray[3]}" rx="16"/>${T(800, tray[1] + 46, 'Shared node library', 't-b', 'middle')}${cells}${T(tray[0] + 38 + 4 * 60 + 22, tray[1] + 78 + 60 + 30, '+', 't-b t-sun plus', 'middle')}</g>`;
    const WHO = ['Structural engineer', 'Facade consultant', 'Planner'];
    s += `<g${F(3)}><g class="who">${T(800, 552, 'each adds a node in their own field', 't-s', 'middle')}${WHO.map((w, i) => { const x = 590 + i * 210; return `<g class="chip"><rect class="card off" x="${x - 98}" y="566" width="196" height="40" rx="20"/>${T(x, 592, w, 't-s', 'middle', 'style="fill:var(--text)"')}</g>`; }).join('')}</g></g>`;
    s += `<rect class="token glow" x="-12" y="-12" width="24" height="24" rx="5" fill="var(--sun)"/>`;
    const svg = mount(host, 1600, 820, s);
    const tok = svg.$('.token');
    tok.setAttribute('x', tray[0] - 12); tok.setAttribute('y', 350 - 12);
    const t = TL();
    if (!t) return {};
    t.from(svg.$('.tray'), { autoAlpha: 0, scale: 0.9, transformOrigin: '50% 50%', duration: 0.6 }, 0);
    t.from(svg.$$('.cell'), { autoAlpha: 0, scale: 0.4, transformOrigin: '50% 50%', stagger: 0.04, duration: 0.3 }, 0.3);
    t.from(svg.$$('.st'), { autoAlpha: 0, scale: 0.85, transformOrigin: '50% 50%', stagger: 0.2, duration: 0.45 }, 0.7);
    t.from(svg.$('.route'), { autoAlpha: 0, duration: 0.7 }, 1.2);
    arrows(t, svg.$('.route'), 1.2, 0.6, 0.15);
    t.from(svg.$$('.chip'), { autoAlpha: 0, y: 12, stagger: 0.1, duration: 0.35 }, 1.8);
    t.from(svg.$('.who > text'), { autoAlpha: 0, duration: 0.3 }, 1.7);
    t.from(tok, { autoAlpha: 0, duration: 0.3 }, 2.1);
    // a node leaves the library, goes round, and comes back as a new one
    const loop = LOOP({ repeatDelay: 1.2 }), slot = svg.$('.slot'), sx = +slot.getAttribute('x') + 10, sy = +slot.getAttribute('y') + 10;
    const ride = (id, d, pos) => { const path = svg.$('#' + id), len = path.getTotalLength(), p = { v: 0 }; loop.fromTo(p, { v: 0 }, { v: 1, duration: d, ease: 'power1.inOut', onUpdate() { const q = path.getPointAtLength(p.v * len); tok.setAttribute('x', n1(q.x - 12)); tok.setAttribute('y', n1(q.y - 12)); } }, pos); };
    loop.set(slot, { attr: { 'fill-opacity': 0 } }, 0).set(tok, { autoAlpha: 1 }, 0);
    ride('open-0', 0.9, 0.2); ride('open-1', 1.4, '+=.25'); ride('open-2', 0.9, '+=.25'); ride('open-3', 1.4, '+=.25'); ride('open-4', 0.9, '+=.25');
    loop.to(tok, { attr: { x: sx, y: sy }, duration: 0.5 }).to(slot, { attr: { 'fill-opacity': 0.35 }, duration: 0.2 }).to(tok, { autoAlpha: 0, duration: 0.3 }).to(slot, { attr: { 'fill-opacity': 0 }, duration: 0.6 }, '+=1');
    return { intro: t, loop };
  };

  /* ------------------------------------------------------------------ what goes in, what comes out (Board 1) */
  FIGS.io = host => {
    const IN = [250, 24, 1100, 227], KIT = [690, 337, 220, 160], OUT = [260, 590, 1080, 228];
    const sheet = ([x, y, w, h], cls = 'card') => `<rect class="${cls}" x="${x - 18}" y="${y - 14}" width="${w + 36}" height="${h + 28}" rx="12"/>`;
    const pic = (src, [x, y, w, h]) => `<image href="images/${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
    const inY = IN[1] + IN[3] + 14, kitT = KIT[1] - 14, kitB = KIT[1] + KIT[3] + 14, outY = OUT[1] - 14;
    // arrows leave the middle of each group on the board's diagram: knowledge documents, design files; drawings, models
    let s = `<g data-focus="1 2" data-hand="1:22 82;2:72 82"><g class="io-in">${pic('b1-io-in.png', IN)}</g></g><g data-focus="1 2" data-hand="no"><g class="io-a">${arrow([469, inY], [764, kitT], { bend: 12, ra: 5, rb: 7, col: 'sky', id: 'io-i1' })}${arrow([1028, inY], [836, kitT], { bend: -12, ra: 5, rb: 7, col: 'sky', id: 'io-i2' })}</g></g>`;
    s += `<g${F(3)}><g class="io-b">${arrow([764, kitB], [519, outY], { bend: 12, ra: 5, rb: 7, col: 'sky', id: 'io-o1' })}${arrow([836, kitB], [1065, outY], { bend: -12, ra: 5, rb: 7, col: 'sky', id: 'io-o2' })}</g><g class="io-out">${pic('b1-io-out.png', OUT)}</g></g>`;
    s += `<g><g class="io-kit">${sheet(KIT, 'card stage')}${pic('b1-io-kit.png', KIT)}</g></g>`;
    s += [0, 1, 2, 3].map(() => `<circle class="dot glow token tok" cx="-40" cy="-40" r="8" style="opacity:0"/>`).join('');
    const svg = mount(host, 1600, 846, s);
    const t = TL();
    if (!t) return {};
    t.from(svg.$('.io-in'), { autoAlpha: 0, y: -22, duration: 0.6 }, 0);
    t.from(svg.$('.io-a'), { autoAlpha: 0, duration: 0.4 }, 0.6);
    arrows(t, svg.$('.io-a'), 0.6, 0.5);
    t.from(svg.$('.io-kit'), { autoAlpha: 0, scale: 0.7, transformOrigin: '50% 50%', duration: 0.6, ease: 'back.out(1.6)' }, 0.8);
    t.from(svg.$('.io-b'), { autoAlpha: 0, duration: 0.4 }, 1.3);
    arrows(t, svg.$('.io-b'), 1.3, 0.5);
    t.from(svg.$('.io-out'), { autoAlpha: 0, y: 22, duration: 0.6 }, 1.45);
    // files go in, the toolkit works, drawings come out
    const [a, b, c, d] = svg.$$('.tok'), loop = LOOP({ repeatDelay: 0.9 });
    loop.to([a, b], { opacity: 1, duration: 0.2 }, 0.05);
    along(loop, a, svg.$('#io-i1'), 1.0, 0); along(loop, b, svg.$('#io-i2'), 1.0, 0.12);
    loop.to([a, b], { opacity: 0, duration: 0.2 }, 1.0);
    loop.to(svg.$('.io-kit'), { scale: 1.05, transformOrigin: '50% 50%', duration: 0.3, yoyo: true, repeat: 1 }, 1.1);
    loop.to([c, d], { opacity: 1, duration: 0.2 }, 1.75);
    along(loop, c, svg.$('#io-o1'), 1.0, 1.7); along(loop, d, svg.$('#io-o2'), 1.0, 1.82);
    loop.to([c, d], { opacity: 0, duration: 0.2 }, 2.7);
    return { intro: t, loop };
  };

  /* ------------------------------------------------------------------ one library, three paths (Boards 1 and 2) */
  /* Redrawn after the toolkit's own start page, ruijieliu6.github.io/tower-design-toolkit/#/start (Sinnie, 4 Dec, second
     review: "i want this to be more visual similar to the toolkit homepage"): the five phases as columns in the toolkit's
     phase colours, every tool a white tile with its pictogram and its name under it, the tiles the three designs used
     marked with their letters, on a soft panel like the site's. */
  FIGS.library = host => {
    // each tool, and the designs whose "Nodes used" row on Board 2 names it
    const LIB = [
      ['Site', [['Site', 'ABC'], ['Site limits', 'ABC'], ['VTC hard rules', ''], ['Height policy', 'C'], ['Street', ''], ['Transit', ''], ['Connections', ''], ['Culture', ''], ['Climate', '']]],
      ['Form', [['Height', 'ABC'], ['Massing', 'ABC'], ['Skyline silhouette', 'A'], ['Sun', 'B'], ['Wind', 'B'], ['Wind on terraces and roofs', ''], ['Ribbon path and bearings', '']]],
      ['Program', [['Use', 'AB'], ['Floor Area', 'ABC'], ['Public sky room', 'A'], ['Users', ''], ['Needs', ''], ['Public benefits', ''], ['Public access', ''], ['Landscape', ''], ['Active frontage', ''], ['Green and shared levels', ''], ['Storey height by use', ''], ['Sky-garden growing space', '']]],
      ['Schematic', [['Structures', 'AC'], ['Material', 'AC'], ['Room Facade', 'A'], ['Core, lifts and stairs', 'BC'], ['Egress and stairs', 'C'], ['Glazing and bird safety', 'B'], ['Curtain-wall continuity', ''], ['Energy', 'B'], ['Cost', '']]],
      ['Presentation', [['Skyline view', 'AC'], ['Frame and capture', 'AB'], ['People', ''], ['Engagement and claims guard', '']]],
    ];
    const DESIGNS = [['A', 'Vancouver Commons'], ['B', 'The City’s Cairn'], ['C', 'Build From What Remains']];
    /* fifth review: "these should show the three different workflows from the previous slide. the lines could be color
       coded to the three iterations": each design's tools, in the order of the phases, joined by one line in that design's
       colour (A gold belts, B coral bands, C blue skin, as the towers are drawn on the page before) */
    const DCOL = { A: '#A67C10', B: '#B84F38', C: '#077E9B' };
    const PCOL = { Site: 'cyan', Form: 'coral', Program: 'yellow', Schematic: 'purple', Presentation: 'magenta' };
    const PDEF = { Site: 'step-site', Form: 'step-options', Program: 'step-floorplate', Schematic: 'step-studies', Presentation: 'step-submit' };
    const ICON = { 'Site limits': 'step-separation', 'VTC hard rules': 'check', 'Height policy': 'step-brief', 'Culture': 'step-cityhall', 'Climate': 'step-solar', 'Height': 'step-fsr', 'Skyline silhouette': 'step-views', 'Sun': 'step-solar', 'Wind': 'step-studies', 'Wind on terraces and roofs': 'step-studies', 'Use': 'step-fsr', 'Users': 'step-compare', 'Public benefits': 'step-cityhall', 'Landscape': 'step-site', 'Structures': 'step-freeze', 'Material': 'icon-documents', 'Core, lifts and stairs': 'step-floorplate', 'Energy': 'step-solar', 'Cost': 'icon-documents', 'Glazing and bird safety': 'step-views', 'Skyline view': 'step-views', 'Frame and capture': 'step-freeze', 'People': 'step-compare', 'Engagement and claims guard': 'check' };
    /* 10 Dec, final review: every tile carries the Toolkit's own node icon for that tool (js/nodeart.js), in its phase colour */
    const NA = window.NA || null;
    const wrap = str => { const out = [], ws = str.split(' '); let line = ''; for (const w of ws) { if ((line + ' ' + w).trim().length > 15 && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out.slice(0, 2); };
    const X0 = 36, COLW = 302, GAPX = 6, TOP = 96, BOT = 758, TILE = 74, CELL = 98, ROW = 124;
    const used = { A: 0, B: 0, C: 0 }, pos = {}, route = { A: [], B: [], C: [] };
    let total = 0, panels = '', tiles = '';
    LIB.forEach(([phase, tools], c) => {
      const x = X0 + c * (COLW + GAPX), col = PCOL[phase];
      panels += `<rect class="phpanel" x="${x}" y="${TOP}" width="${COLW}" height="${BOT - TOP}" rx="18"/>`;
      panels += `<g class="ph b1-${col}"><circle class="phdot" cx="${x + 22}" cy="${TOP + 30}" r="6"/>${T(x + 36, TOP + 36, phase, 't-b')}${T(x + COLW - 16, TOP + 36, tools.length + ' tools', 't-s', 'end')}</g>`;
      tools.forEach(([name, by], i) => {
        total++; for (const k of by) { used[k]++; route[k].push(name); }
        const tx = x + 8 + (i % 3) * CELL + (CELL - TILE) / 2, ty = TOP + 62 + Math.floor(i / 3) * ROW;
        pos[name] = [tx, ty];
        const foc = '1' + ['A', 'B', 'C'].map((k, j) => (by.includes(k) ? ' ' + (j + 2) : '')).join('');
        const lines = wrap(name);
        tiles += `<g${F(foc)}><g class="pl" data-tool="${name}"><rect class="card tile${by ? ' on' : ''}" x="${tx}" y="${ty}" width="${TILE}" height="${TILE}" rx="14"/><g class="pic b1 b1-${col}"><use href="#${NA && NA.has(name) ? NA.id(name) : 'b1-' + (ICON[name] || PDEF[phase])}" x="${tx + 5}" y="${ty + 4}" width="${TILE - 10}" height="${TILE - 10}"/></g>${by ? T(tx + TILE - 5, ty + 13, by, 't-by', 'end') : ''}${lines.map((l, j) => T(tx + TILE / 2, ty + TILE + 17 + j * 15, l, 't-s tl', 'middle')).join('')}</g></g>`;
      });
    });
    let head = `<g${F(1)}><g class="hd">${T(X0 + 8, 62, total + ' tools', 't-h')}${T(X0 + 150, 62, 'in five phases', 't-m')}</g></g>`, cx = X0 + 5 * COLW + 4 * GAPX;
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) ctx.font = '500 22px Inter, "Segoe UI", system-ui, sans-serif';
    const tw = str => Math.max(ctx ? ctx.measureText(str).width * 1.05 : 0, str.length * 22 * 0.46);
    const chipAt = {};
    for (let i = DESIGNS.length - 1; i >= 0; i--) {
      const [k, name] = DESIGNS[i], w = Math.round(tw(name) + 100);
      cx -= w;
      chipAt[k] = [cx + w * 0.55, 53];
      head += `<g${F(i + 2)}><g class="hd chip" data-k="${k}"><rect class="card on" x="${cx}" y="30" width="${w}" height="46" rx="23"/>${T(cx + 18, 59, k, 't-k', 'start', `style="fill:${DCOL[k]}"`)}${T(cx + 42, 60, name, 't-n')}${T(cx + w - 16, 59, used[k], 't-k', 'end')}</g></g>`;
      cx -= 12;
    }
    /* one line per design through the centres of its tools, a little apart so the three can be told where they share a
       tool; Catmull-Rom through the points, drawn under the tiles so it shows only between them */
    const OFF = { A: -8, B: 0, C: 8 };
    const flowPath = k => {
      const P = route[k].map(n => [pos[n][0] + TILE / 2 + OFF[k], pos[n][1] + TILE / 2 + OFF[k]]);
      let d = `M${n1(P[0][0])} ${n1(P[0][1])}`;
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += `C${n1(c1[0])} ${n1(c1[1])} ${n1(c2[0])} ${n1(c2[1])} ${n1(p2[0])} ${n1(p2[1])}`;
      }
      const ends = [P[0], P[P.length - 1]].map(q => `<circle class="flow-dot ${k.toLowerCase()}" cx="${n1(q[0])}" cy="${n1(q[1])}" r="5"/>`).join('');
      return `<g class="flowg" data-k="${k}"><path class="flow ${k.toLowerCase()}" d="${d}"/>${ends}</g>`;
    };
    const flows = DESIGNS.map(([k]) => flowPath(k)).join('');
    const cursor = `<g class="cursor"><path d="M0 0L0 19.5L5.2 15.2L8.6 23L11.6 21.7L8.3 14L14.5 14Z"/></g>`;
    const s = `<defs><linearGradient id="lib-wash" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5efea"/><stop offset=".55" stop-color="#f3f2f6"/><stop offset="1" stop-color="#eaeff3"/></linearGradient></defs><rect class="wash" x="${X0 - 16}" y="${TOP - 16}" width="${5 * COLW + 4 * GAPX + 32}" height="${BOT - TOP + 32}" rx="26" fill="url(#lib-wash)"/>${head}${panels}<g class="flows">${flows}</g>${tiles}${cursor}`;
    const svg = mount(host, 1600, 780, s);
    const t = TL();
    if (!t) return {};
    t.from(svg.$('.wash'), { autoAlpha: 0, duration: 0.5 }, 0);
    t.from(svg.$$('.hd'), { autoAlpha: 0, y: -10, stagger: 0.1, duration: 0.35 }, 0);
    t.from(svg.$$('.phpanel'), { autoAlpha: 0, y: 12, stagger: 0.08, duration: 0.4 }, 0.2);
    t.from(svg.$$('.ph'), { autoAlpha: 0, x: -12, stagger: 0.08, duration: 0.35 }, 0.3);
    t.from(svg.$$('.pl'), { autoAlpha: 0, scale: 0.85, transformOrigin: '50% 50%', stagger: 0.025, duration: 0.3 }, 0.45);
    /* the pointer picks a design at the top; once it is picked, that design's line runs through its tools, which take its
       colour as the line reaches them. A, then B, then C; the three stay together a moment, then it all clears and repeats */
    const cur = svg.$('.cursor'), chips = {}, paths = {}, dots = {};
    DESIGNS.forEach(([k]) => { chips[k] = svg.$(`.chip[data-k="${k}"]`); paths[k] = svg.$(`.flowg[data-k="${k}"] .flow`); dots[k] = svg.$$(`.flowg[data-k="${k}"] .flow-dot`); });
    const tileOf = n => svg.$(`.pl[data-tool="${n}"] .tile`);
    const clear = () => { svg.$$('.tile').forEach(e => e.classList.remove('on-a', 'on-b', 'on-c')); Object.values(chips).forEach(c => c && c.classList.remove('sel-a', 'sel-b', 'sel-c')); };
    const loop = LOOP({ repeatDelay: 1.2 });
    loop.call(clear);
    loop.set(Object.values(paths), { strokeDasharray: (i, el) => el.getTotalLength(), strokeDashoffset: (i, el) => el.getTotalLength(), autoAlpha: 1 });
    loop.set(Object.values(dots).flat(), { autoAlpha: 0 });
    loop.set(cur, { x: chipAt.A[0], y: chipAt.A[1] + 40, autoAlpha: 0 });
    loop.to(cur, { autoAlpha: 1, duration: 0.25 });
    DESIGNS.forEach(([k], i) => {
      const lk = k.toLowerCase(), D = 1.9;
      loop.to(cur, { x: chipAt[k][0], y: chipAt[k][1], duration: i ? 0.55 : 0.4, ease: 'power2.inOut' }, '+=.2');
      loop.to(cur, { scale: 0.8, transformOrigin: '0 0', duration: 0.09, yoyo: true, repeat: 1 }, '+=.08');            // the click
      loop.call(() => chips[k] && chips[k].classList.add('sel-' + lk), null, '<.1');
      loop.set(dots[k][0], { autoAlpha: 1 }, '+=.05');                                                                   // after the click, the line
      loop.addLabel('run' + k);
      loop.to(paths[k], { strokeDashoffset: 0, duration: D, ease: 'none' }, 'run' + k);
      route[k].forEach((n, j) => loop.call(() => { const e = tileOf(n); if (e) e.classList.add('on-' + lk); }, null, `run${k}+=${(D * j / Math.max(1, route[k].length - 1)).toFixed(2)}`));
      loop.set(dots[k][1], { autoAlpha: 1 }, `run${k}+=${D}`);
    });
    loop.to(cur, { autoAlpha: 0, duration: 0.3 }, '+=.3');
    loop.to(Object.values(paths), { autoAlpha: 0, duration: 0.4 }, '+=2.2');
    loop.to(Object.values(dots).flat(), { autoAlpha: 0, duration: 0.4 }, '<');
    loop.call(clear);
    return { intro: t, loop };
  };

  /* ------------------------------------------------------------------ the question page's cover, torn away */
  /* Sinnie, 4 Dec, second review: "add a paper ripping/unboxing animation to reveal this slide? it could just show up as
     towers, and then hands ripping it to reveal this page". A sheet of paper with the towers of the title page standing
     along it covers the page; two pinch hands come down from the top, take hold of it at the middle and tear it in two,
     each half going off with its hand. Two copies of the sheet, one clipped to each side of a jagged tear. */
  FIGS.tear = host => {
    const IT = window.ITERS || {};
    const names = Object.keys(IT).sort().filter((_, i) => i % 3 === 0).slice(0, 17);
    const towers = names.map(k => `<img src="${IT[k].file}" alt="" style="height:${(IT[k].h / 360 * 44).toFixed(1)}vh">`).join('');
    const sheet = `<div class="sheet"><div class="towers">${towers}</div></div>`;
    host.innerHTML = `<div class="half l">${sheet}</div><div class="half r">${sheet}</div>`;
    const L = host.querySelector('.half.l'), R = host.querySelector('.half.r');
    const t = TL();
    if (!t) return {};
    let hl = null, hr = null;
    /* third review ("the two hands that open this page are not in the right position"): the hands come in from the left
       and right edges at mid-height, each takes hold of its half beside the tear, and they pull the halves apart sideways */
    /* fifth review ("opening up curtain vibes, the hands are in wrong position"): both hands take the torn seam in the
       middle of the sheet, their arms rising from the bottom corners, and draw the halves apart like curtains */
    const grip = () => { const r = host.getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height * 0.5]; };
    const drop = () => { if (hl) { hl.leave(); hr.leave(); } hl = hr = null; };
    const reset = () => { drop(); host.classList.remove('wait'); G.set(host, { autoAlpha: 1 }); G.set([L, R], { xPercent: 0, rotation: 0 }); };   // the seam stays straight: the halves slide, they do not swing
    t.call(() => { host.classList.remove('wait'); drop(); if (window.HANDS && !window.HANDS.off) { hl = window.HANDS.proxy('grabl', 'blue', 'left'); hr = window.HANDS.proxy('grabr', 'designer', 'right'); } }, null, 0);   // fourth review: the back of each hand, one from each side
    t.set(host, { autoAlpha: 1 }, 0); t.set([L, R], { xPercent: 0, rotation: 0 }, 0);
    const P = { a: 0 }, Q = { p: 0 };
    t.to(P, { a: 1, duration: 0.6, ease: 'steps(6)', onUpdate: () => { if (!hl) return; const [gx, gy] = grip(), W = innerWidth; const H = innerHeight; hl.put(gx - 14 - 320 * (1 - P.a), gy + (H - gy + 200) * (1 - P.a), 0); hr.put(gx + 14 + 320 * (1 - P.a), gy + (H - gy + 200) * (1 - P.a), 0); } }, 0.5);
    t.to(L, { xPercent: -108, duration: 1.2, ease: 'steps(10)' }, 1.45);
    t.to(R, { xPercent: 108, duration: 1.2, ease: 'steps(10)' }, 1.45);
    t.to(Q, { p: 1, duration: 1.2, ease: 'steps(10)', onUpdate: () => { if (!hl) return; const [gx, gy] = grip(), W = innerWidth; const xl = (+G.getProperty(L, 'xPercent') || 0) * L.offsetWidth / 100, xr = (+G.getProperty(R, 'xPercent') || 0) * R.offsetWidth / 100; hl.put(gx - 14 + xl, gy, -3 * Q.p); hr.put(gx + 14 + xr, gy, 3 * Q.p); } }, 1.45);   // each hand rides on its half's torn edge
    t.call(() => { drop(); host.classList.add('wait'); }, null, 2.6);
    t.set(host, { autoAlpha: 0 }, 2.6);
    return { intro: t, reset };
  };

  /* ------------------------------------------------------------------ s19 designs A, B and C turning */
  /* sixth review (9 Dec): "i want the 3d models instead of the drawings and it should have an animation where it spins".
     The meshes are the printed models (js/models-abc.js), drawn as white solids with dark edges, turning slowly.
     data-model="A|B|C", data-start = start angle in degrees. Without three.js or WebGL the board's drawing stays. */
  FIGS.spin3d = host => {
    const TH = window.THREE, data = window.TDT_MODELS && window.TDT_MODELS[host.dataset.model];
    if (!TH || !data) return {};
    let r;
    try { r = new TH.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return {}; }
    const b64 = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
    const q = new Int16Array(b64(data.v)), pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) pos[i] = q[i] * data.s;
    const g = new TH.BufferGeometry();
    g.setAttribute('position', new TH.BufferAttribute(pos, 3)); g.setIndex(new TH.BufferAttribute(new Uint16Array(b64(data.i)), 1));
    g.rotateX(-Math.PI / 2); g.computeBoundingBox();
    const bb = g.boundingBox, c = new TH.Vector3(); bb.getCenter(c); g.translate(-c.x, -bb.min.y, -c.z);
    const solid = g.toNonIndexed(); solid.computeVertexNormals();
    const scene = new TH.Scene(), turn = new TH.Group();
    turn.add(new TH.Mesh(solid, new TH.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
    /* (10 Dec, eleventh review, page 16: "make the lineweight light grey, only outline is a darker thicker color":
       the inside edges light grey, as on the 53 towers; the outline below) */
    const edges = new TH.LineSegments(new TH.EdgesGeometry(g, 25), new TH.LineBasicMaterial({ color: 0xcdd1d6 }));   // thirteenth review: "lighten ... the interior lineweight" (was 0xa9aeb5; WebGL lines are 1 px, so lighter means paler)
    turn.add(edges);
    /* (10 Dec, twelfth review, page 16: "revise lineweight on this side. the outline doesn't seem to be working properly":
       the pushed-out back faces gave an outline thick on some edges, missing on others and showing through the gaps
       between floors. The outline is now drawn on screen instead: the tower's silhouette in dark, stamped round a ring
       OUTLINE css px wide, with the white model and its light edges drawn over it, so it is the same weight all round
       and only on the outside, as on the 53 towers of page 15.) */
    /* thirteenth review, "lighten the outline lineweight": 2.5 px near-black → 1.5 px dark grey */
    const OUTLINE = 1.5, silMat = new TH.MeshBasicMaterial({ color: 0x555b63 });
    scene.add(turn, new TH.AmbientLight(0xffffff, 0.7));
    const d = new TH.DirectionalLight(0xffffff, 0.45); d.position.set(-1, 2, 1.5); scene.add(d);
    const d2 = new TH.DirectionalLight(0xffffff, 0.18); d2.position.set(1.5, 0.5, -1); scene.add(d2);
    const size = new TH.Vector3(); bb.getSize(size);
    const rad = Math.hypot(size.x, size.z) / 2, H = size.y, EL = 22 * Math.PI / 180;
    const cam = new TH.OrthographicCamera(-1, 1, 1, -1, -H * 4, H * 4);
    cam.position.set(0, Math.sin(EL), Math.cos(EL)).multiplyScalar(H); cam.lookAt(0, H / 2, 0);
    // the turning model fits a box rad wide each side and H plus the tilted footprint tall
    const halfW = rad * 1.04, halfH = (H * Math.cos(EL) + 2 * rad * Math.sin(EL)) / 2 * 1.04, midY = H / 2;
    r.setClearColor(0x000000, 0); r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const gl = r.domElement, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    cv.className = 'spin3d-cv'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv); host.classList.add('live');
    const start = (+host.dataset.start || 0) * Math.PI / 180, st = { a: start };
    const RING = [...Array(24)].map((_, i) => [Math.cos(i * Math.PI / 12), Math.sin(i * Math.PI / 12)]);
    const draw = () => {
      turn.rotation.y = st.a;
      const W = gl.width, Hp = gl.height; if (!W || !Hp) return;
      if (cv.width !== W || cv.height !== Hp) { cv.width = W; cv.height = Hp; }
      ctx.clearRect(0, 0, W, Hp);
      edges.visible = false; scene.overrideMaterial = silMat; r.render(scene, cam);       // the silhouette, dark
      const R = OUTLINE * r.getPixelRatio();
      for (const f of [1, 0.5]) for (const [x, y] of RING) ctx.drawImage(gl, x * R * f, y * R * f);
      edges.visible = true; scene.overrideMaterial = null; r.render(scene, cam);           // the model over it
      ctx.drawImage(gl, 0, 0);
    };
    const fit = () => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      r.setSize(w, h, false);
      const k = Math.max(halfW / (w / 2), halfH / (h / 2));
      cam.left = -w / 2 * k; cam.right = w / 2 * k; cam.top = h / 2 * k; cam.bottom = -h / 2 * k;
      cam.position.set(0, midY + Math.sin(EL) * H, Math.cos(EL) * H); cam.lookAt(0, midY, 0);
      cam.updateProjectionMatrix(); draw();
    };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(host);
    fit();
    const reset = () => { st.a = start; draw(); };
    const loop = LOOP({ repeatDelay: 0 });
    if (!loop) return { reset };
    loop.fromTo(st, { a: start }, { a: start + Math.PI * 2, duration: 16, ease: 'none', onUpdate: draw });
    const t = TL();
    t.from(cv, { autoAlpha: 0, y: 24, duration: 0.6 }, 0.1 + (host.dataset.model.charCodeAt(0) - 65) * 0.15);
    return { intro: t, loop, reset };
  };

  /* ------------------------------------------------------------------ s16 the eleven layers, exploded */
  /* sixth review (9 Dec): "make this into an exploded animation that highlights each layer one by one".
     The plates arrive as one tight stack over the site, pull apart, then each in turn slides out and lights,
     its legend beside it, while the others dim; then all come back together and it begins again. */
  FIGS.layers = host => {
    const pl = [...host.querySelectorAll('.pl')], lg = [...host.querySelectorAll('.lg')];
    if (!pl.length) return {};
    const N = pl.length, PITCH = 4.4, TIGHT = 0.9;              // vh between plates, open and closed
    pl.forEach((p, k) => { p.style.setProperty('--k', k); p.style.zIndex = String(N - k); });   // 01 on top, as on the board
    const lgTop = k => `calc(${k} * ${PITCH}vh + 5vh)`;   // beside the middle of its plate
    lg.forEach((l, k) => { l.style.top = lgTop(k); });
    const box = host.querySelector('.lstack');
    /* seventh review (9 Dec): "show a 2d view version on the side, make it expand and fly from the deck and replace the side
       pass fail diagram". A copy of the lit plate flies from the deck to the panel on the right and opens into its plan
       (images/svg/layers/plan-NN.svg, the same drawing turned flat by vector/layers_plan.py). */
    const art = host.closest('.art') || host.parentNode, panel = art.querySelector('.lplan');
    const pv = panel ? [...panel.querySelectorAll('.pv')] : [];
    /* 10 Dec (Ruijie): the lit layer's number and name over its plan on the right, in heading size */
    const lname = panel ? panel.querySelector('.lname') : null;
    const setName = k => { if (!lname) return; lname.firstElementChild.textContent = String(k + 1).padStart(2, '0'); lname.lastElementChild.textContent = pv[k].dataset.name || ''; };
    let fly = null;
    if (panel) { fly = document.createElement('img'); fly.className = 'lfly'; fly.alt = ''; fly.setAttribute('aria-hidden', 'true'); art.appendChild(fly); }
    const flyTo = k => {
      if (!G || !panel || !pv[k]) return;
      const ar = art.getBoundingClientRect(), sc = art.offsetWidth / (ar.width || 1);
      const P = pl[k].getBoundingClientRect(), Q = panel.getBoundingClientRect();
      const rel = r => ({ left: (r.left - ar.left) * sc, top: (r.top - ar.top) * sc, width: r.width * sc, height: r.height * sc });
      const a = rel(P), b = rel(Q);
      fly.src = pl[k].src;
      G.killTweensOf([fly, ...pv, lname].filter(Boolean));
      G.set(fly, { left: a.left, top: a.top, width: a.width, autoAlpha: 1 });
      const V = 0.75;                                             // eighth review: twice as fast; 10 Dec (Ruijie): "a little slower"
      G.to(pv.filter((_, j) => j !== k), { autoAlpha: 0, duration: 0.2 * V, delay: 0.45 * V });
      G.to(fly, { left: b.left + b.width * 0.02, top: b.top + b.height * 0.3, width: b.width * 0.96, duration: 0.55 * V, ease: 'steps(6)' });
      G.to(fly, { autoAlpha: 0, duration: 0.25 * V, delay: 0.5 * V });
      G.fromTo(pv[k], { autoAlpha: 0, scale: 0.55, rotation: -45, scaleY: 0.45 }, { autoAlpha: 1, scale: 1, rotation: 0, scaleY: 1, duration: 0.5 * V, delay: 0.45 * V, ease: 'steps(5)' });
      if (lname) { G.to(lname, { autoAlpha: 0, duration: 0.15 * V, onComplete: () => setName(k) }); G.to(lname, { autoAlpha: 1, duration: 0.3 * V, delay: 0.45 * V }); }
    };
    const reset = () => { if (!G) return; G.set(box, { '--pitch': `${TIGHT}vh` }); G.set(pl, { x: 0, opacity: 1 }); G.set(lg, { autoAlpha: 0 }); if (fly) G.set(fly, { autoAlpha: 0 }); G.set(pv, { autoAlpha: 0 }); if (lname) G.set(lname, { autoAlpha: 0 }); };
    const t = TL();
    if (!t) { box.style.setProperty('--pitch', `${PITCH}vh`); lg.forEach(l => (l.style.opacity = 1)); return {}; }
    t.set(box, { '--pitch': `${TIGHT}vh` }, 0).set(pl, { x: 0, opacity: 1 }, 0).set(lg, { autoAlpha: 0 }, 0);
    t.from(pl, { y: '-3vh', autoAlpha: 0, duration: 0.5, stagger: 0.03, ease: 'steps(4)' }, 0.1);
    t.to(box, { '--pitch': `${PITCH}vh`, duration: 1.3, ease: 'steps(9)' }, 0.8);     // pulled apart, stop-motion like the rest of the board
    const loop = LOOP({ repeatDelay: 0.4 });
    const HOLD = 3.2;                                             // 10 Dec (Ruijie): "the switching a little slower": 1.6 s a layer on screen (was 1.0)
    pl.forEach((p, k) => {
      const at = 2.4 + k * HOLD;                                  // 2.4 s first: the stack opens, all eleven together
      loop.call(() => pl.forEach((q, j) => q.classList.toggle('dim', j !== k)), null, at);   // washed out but solid: no map shows through another
      loop.to(pl.filter((_, j) => j !== k), { x: 0, duration: 0.3, ease: 'steps(3)' }, at);
      loop.to(p, { opacity: 1, x: '4vw', duration: 0.35, ease: 'steps(4)' }, at);
      loop.to(lg.filter((_, j) => j !== k), { autoAlpha: 0, duration: 0.2 }, at);
      loop.to(lg[k], { autoAlpha: 1, duration: 0.3 }, at + 0.1);
      loop.call(() => flyTo(k), null, at + 0.4);
    });
    loop.call(() => pl.forEach(q => q.classList.remove('dim')), null, 2.4 + N * HOLD);
    loop.to(pl, { x: 0, duration: 0.4, ease: 'steps(4)' }, 2.4 + N * HOLD);
    loop.to(lg, { autoAlpha: 0, duration: 0.3 }, 2.4 + N * HOLD);
    if (pv.length) { loop.to(pv, { autoAlpha: 0, duration: 0.3 }, 2.4 + N * HOLD); t.set(pv, { autoAlpha: 0 }, 0); }
    if (lname) { loop.to(lname, { autoAlpha: 0, duration: 0.3 }, 2.4 + N * HOLD); t.set(lname, { autoAlpha: 0 }, 0); }
    t.timeScale(2); loop.timeScale(2);                            // 9 Dec, eighth review, s16: "make this animation 2x faster"
    return { intro: t, loop, reset };
  };

  /* ------------------------------------------------------------------ s18 the 53 towers, each on its own (eighth review) */
  FIGS.towers53 = host => {
    const rows = [...host.querySelectorAll('.trow')];
    if (!rows.length) return {};
    const t = TL();
    if (!t) return {};
    rows.forEach((r, i) => {
      t.from(r.querySelectorAll('.tw'), { y: '2vh', autoAlpha: 0, duration: 0.4, stagger: 0.012, ease: 'power3.out' }, 0.1 + i * 0.22);
      t.from(r.querySelectorAll('figcaption'), { autoAlpha: 0, duration: 0.3 }, 0.4 + i * 0.22);
    });
    return { intro: t };
  };

  /* ------------------------------------------------------------------ four points of view: the bubbles take their turn */
  /* Sinnie, 4 Dec, second review: "add animation where their speech bubble is highlighted one by one left to right" */
  FIGS.voices = host => {
    const bs = [...host.querySelectorAll('.voice .bubble')];
    if (!bs.length) return {};
    const loop = LOOP({ repeatDelay: 1.1 });
    bs.forEach((b, i) => { loop.call(() => b.classList.add('hi'), null, i * 0.8); loop.call(() => b.classList.remove('hi'), null, i * 0.8 + 0.66); });
    loop.to({}, { duration: 0.1 }, bs.length * 0.8);
    return { loop };
  };

  /* ------------------------------------------------------------------ 17 the term */
  FIGS.timeline = host => {
    const M = [['2026-10-06', 'Oct 6', 'Phase 2 launch'], ['2026-10-20', 'Oct 20', 'Studio presentation'], ['2026-10-23', 'Oct 23', 'Mid review', 1], ['2026-11-06', 'Nov 6', 'User matched'], ['2026-11-12', 'by Nov 12–16', 'User session 1'], ['2026-11-13', 'Nov 13 / 17', 'Peer review 1', 1], ['2026-11-27', 'Nov 27', 'Peer review 2', 1], ['2026-11-30', 'Nov 30', 'Competition boards', 1], ['2026-12-03', 'by Dec 3', 'User session 3'], ['2026-12-10', 'Dec 10', 'Final review', 2]];
    const t0 = Date.parse('2026-10-01'), t1 = Date.parse('2026-12-14'), X = d => 90 + (Date.parse(d) - t0) / (t1 - t0) * 1420, AY = 410;
    const today = new Date().toISOString().slice(0, 10), next = M.find(m => m[0] >= today);
    let s = `<line class="ln s-muted axis" x1="90" x2="1510" y1="${AY}" y2="${AY}"/>`;
    const lastX = { up: -999, down: -999 }, tier = { up: 0, down: 0 };
    M.forEach((m, i) => {
      const x = X(m[0]), side = i % 2 === 0 ? 'up' : 'down', up = side === 'up', big = !!m[3], past = m[0] < today, isNext = m === next;
      tier[side] = x - lastX[side] < 190 ? (tier[side] + 1) % 2 : 0; lastX[side] = x;
      const off = tier[side] * 74, yl = up ? AY - 86 - off : AY + 104 + off, final = m[3] === 2;
      s += `<g class="ms"><line class="ln s-dim" x1="${n1(x)}" x2="${n1(x)}" y1="${AY}" y2="${up ? yl + 14 : yl - 48}"/><circle cx="${n1(x)}" cy="${AY}" r="${big ? 12 : 8}" fill="${final ? 'var(--band)' : past ? 'var(--muted)' : 'var(--bg-2)'}" stroke="var(--${final || isNext ? 'sun' : past ? 'muted' : 'sky'})" stroke-width="2.4"${final ? ' class="glow"' : ''}/>${T(n1(x), yl - 26, m[1], 't-s', 'middle')}${T(n1(x), yl, m[2], final ? 't-b t-sun' : big ? 't-b' : 't', 'middle')}${final ? T(n1(x), yl - 54, 'every tool runs live', 't-s t-sun', 'middle') : ''}</g>`;
    });
    if (today >= '2026-10-01' && today <= '2026-12-14') { const x = X(today); s += `<g class="now"><circle class="ln s-mag thick halo" cx="${n1(x)}" cy="${AY}" r="20"/>${T(n1(x + 26), AY - 24, 'today', 't-s t-mag')}</g>`; }
    const svg = mount(host, 1600, 820, s, '60 200 1480 440');
    const t = TL();
    if (!t) return {};
    pen(t, svg.$('.axis'), 0, 1);
    t.from(svg.$$('.ms'), { autoAlpha: 0, y: 14, stagger: 0.11, duration: 0.4 }, 0.3);
    const now = svg.$('.now');
    if (!now) return { intro: t };
    t.from(now, { autoAlpha: 0, duration: 0.4 }, 1.5);
    const loop = LOOP({ repeatDelay: 0.6 });
    loop.fromTo(svg.$('.halo'), { attr: { r: 14 }, opacity: 1 }, { attr: { r: 30 }, opacity: 0, duration: 1.4, ease: 'power1.out' });
    return { intro: t, loop };
  };
})();
