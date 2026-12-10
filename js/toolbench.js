/* The toolbench site's own diagrams on the board. The markup in toolbench-svg.js is the site's
   (tower-tools-hub.html, "How it works"); here each one is mounted into its page, told which
   sentence lights which part (data-focus), and given an entrance. Same contract as figures.js:
   FIGS.name(host) returns { intro, loop, reset }. */
(() => {
  'use strict';
  const G = window.gsap || null;
  const FIGS = (window.FIGS = window.FIGS || {});
  const SVG = window.TB_SVG || {};
  const TL = () => (G ? G.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.5 } }) : null);
  const LOOP = (o = {}) => (G ? G.timeline(Object.assign({ paused: true, repeat: -1, defaults: { ease: 'power2.inOut', duration: 0.6 } }, o)) : null);

  function mount(host, name) {
    host.innerHTML = SVG[name] || '';
    host.classList.add('tb', name);
    const svg = host.firstElementChild;
    if (!svg) return null;
    svg.removeAttribute('role');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.$ = s => svg.querySelector(s);
    svg.$$ = s => [...svg.querySelectorAll(s)];
    board1(svg, name, host);
    bold(svg, name);
    /* fifth review, "this diagram should fill up the space": the loop's viewBox is cropped to the drawing itself (after
       its icons are swapped in), so it fills the box board.css gives it; if it is not laid out yet, try again next frame */
    if (name === 'tdtLoop') {
      const crop = () => { try { const bb = svg.getBBox(), p = 14; if (bb.width > 50 && bb.height > 50) { svg.setAttribute('viewBox', `${bb.x - p} ${bb.y - p} ${bb.width + 2 * p} ${bb.height + 2 * p}`); return true; } } catch (e) {} return false; };
      if (!crop()) requestAnimationFrame(() => { if (!crop()) setTimeout(crop, 400); });
    }
    return svg;
  }
  /* Board 1 style (Sinnie, 4 Dec 2026, "update the old diagrams from toolbench to match the style on the boards"):
     the grey pictograms become the flat-colour iso icons of js/board1-icons.js on grey plates, the node circles go,
     and each node takes one of the kit's five colours by what it is: coral = a person, cyan = a tool, purple = the AI
     or a proposed tool, yellow = the shared model, magenta = what comes out; ink = code. */
  const TOOL_STEPS = new Set(['3a', '3b', '3c', '3d', '3e', '9']);
  function board1(svg, name, host) {
    if (!window.B1) return;
    host.classList.add('b1');
    window.B1.swap(svg);
    /* the icons were sized to sit inside their circles; without the circles they take the circle's room */
    svg.$$('circle.v2-cbg, circle.v2-hub').forEach(c => {
      const r = +c.getAttribute('r'), cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy');
      if (r < 20) return;
      let ic = c.nextElementSibling; while (ic && !ic.classList.contains('b1-ic')) ic = ic.nextElementSibling;
      if (!ic) return;
      const hub = c.classList.contains('v2-hub'), w = hub ? r * 1.7 : r * 2.2, y0 = hub ? cy - r * 0.3 : cy - r * 0.08;
      const plate = ic.previousElementSibling && ic.previousElementSibling.classList.contains('b1-plate') ? ic.previousElementSibling : null;
      [ic, plate].filter(Boolean).forEach(u => { u.setAttribute('x', cx - w / 2); u.setAttribute('y', y0 - w / 2); u.setAttribute('width', w); u.setAttribute('height', w); });
      if (hub) {   // the hub's words move under its plate
        const t1 = svg.$('.v2-hubt'), t2 = svg.$('.v2-cap.tdt-inhub');
        if (t1) t1.setAttribute('y', cy + r * 0.78);
        if (t2) t2.setAttribute('y', cy + r * 0.78 + 19);
      }
    });
    const col = (el, c) => el && el.classList.add('b1-' + c);
    const byRole = el => { const c = el.classList; return c.contains('you') ? 'coral' : c.contains('ai') ? 'purple' : c.contains('code') ? 'ink' : c.contains('tool') ? 'cyan' : null; };
    if (name === 'v2A') svg.$$('.v2-step').forEach(g => col(g, g.querySelector('.v2-who-t') ? 'cyan' : 'coral'));
    if (name === 'v2B') svg.$$('.v2-col').forEach(g => col(g, TOOL_STEPS.has(g.dataset.k) ? 'cyan' : 'coral'));
    if (name === 'v2D') { svg.$$('.v2-dnode').forEach(g => col(g, byRole(g))); svg.$$('circle.v2-cbg').forEach(c => { const r = byRole(c); if (r && +c.getAttribute('r') < 20) { c.classList.add('b1-dot'); col(c, r); } }); }
    if (name === 'tdtLoop') {
      svg.$$('.tdt-stage').forEach(g => col(g, 'coral'));
      svg.$$('.tdt-analysis').forEach(g => col(g, g.classList.contains('tdt-dashed') ? 'purple' : 'cyan'));
      col(svg.$('.tdt-output'), 'magenta');
      col(svg.$('use[href="#b1-icon-engine"]'), 'yellow');
    }
    if (name === 'tdtWhy') svg.$$('.tdt-node').forEach(g => { const c = g.querySelector('.v2-cbg'); col(g, (c && byRole(c)) || 'ink'); });
    if (name === 'tdtOpen') { const K = { copy: 'cyan', machine: 'cyan', teach: 'purple', contribute: 'magenta' }; svg.$$('.tdt-stage').forEach(g => col(g, K[g.dataset.key] || 'coral')); col(svg.$('use[href$="-library"]:not(.tdt-stage use)'), 'yellow'); }
    svg.$$('.b1-ic').forEach(u => { if (!u.closest('[class*="b1-"]:not(.b1-ic):not(.b1-plate)') && !u.classList.toString().match(/b1-(coral|cyan|yellow|purple|magenta|ink)/)) col(u, 'ink'); });
  }
  /* Final review, 10 Dec 2026 (Ruijie: "the arrows look too thin; make the lines bolder so they read", with three
     reference diagrams): one line system for all six diagrams. A flow arrow is solid with a full head; a way back or an
     exception is dashed; a link that only attaches a thing is thin (weights in board.css). The heads are sized in user
     units, so they keep their size when a line is lit, and come in the kit's colours darkened for line work, so a line
     can say whose hand-off it is. */
  const LINE = { ink: '#2a3239', coral: '#C7533A', teal: '#077E9B', purple: '#5A36B5', magenta: '#B03697', yellow: '#BE9925' };
  const HEAD = { v2A: 1.45, v2B: 1.45, tdtLoop: 1.25 };   // the wide strips and the hub are drawn smaller on the page
  function bold(svg, name) {
    const k = HEAD[name] || 1, w = 13 * k, h = 11 * k;
    svg.insertAdjacentHTML('afterbegin', '<defs>' + Object.keys(LINE).map(c =>
      `<marker id="${name}-bx-${c}" viewBox="0 0 13 11" refX="9.6" refY="5.5" markerWidth="${w}" markerHeight="${h}" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L13 5.5L0 11L2.6 5.5Z" fill="${LINE[c]}"/></marker>`).join('') + '</defs>');
    const arrow = (el, c) => {
      if (!el) return;
      Object.keys(LINE).forEach(x => el.classList.toggle('bx-' + x, x === c));
      el.classList.add('bx');
      ['marker-end', 'marker-start'].forEach(a => { if (el.getAttribute(a)) el.setAttribute(a, `url(#${name}-bx-${c})`); });
    };
    svg.$$('.v2-dedge, .tdt-link, .v2-main').forEach(p => arrow(p, 'ink'));
    svg.$$('.v2-loop').forEach(p => arrow(p, 'coral'));
    if (name === 'v2D') {   // a hand-off takes the colour of who hands it over; its words take the same colour
      const WHO = { rules: 'coral', ask: 'coral', request: 'purple', back: 'ink', run: 'ink', results: 'teal', report: 'ink' };
      Object.keys(WHO).forEach(e => {
        const g = svg.$(`.v2-dedge-g[data-k="e:${e}"]`);
        if (!g) return;
        arrow(g.querySelector('.v2-dedge, .v2-loop'), WHO[e]);
        g.classList.add('by-' + WHO[e]);
      });
      /* at the larger type two captions ran into their neighbours: the report's words move under the flat of its curve,
         clear of the line down to the seven decisions; "Results, recomputed" ends before "Tools compute" begins */
      const put = (sel, at) => svg.$$(sel).forEach(el => Object.keys(at).forEach(a => el.setAttribute(a, at[a])));
      put('.v2-dedge-g[data-k="e:report"] .v2-elab', { x: 600, y: 536 });
      put('.v2-dedge-g[data-k="e:report"] .v2-elab2', { x: 600, y: 554 });
      put('.v2-dedge-g[data-k="e:results"] .v2-elab', { x: 986, y: 536, 'text-anchor': 'end' });
      put('.v2-dnode[data-k="n:tool"] .v2-lab', { x: 1090 });
    }
    if (name === 'tdtLoop') {
      arrow(svg.$('.v2-loop[data-connect="output"]'), 'magenta');   // what comes out is magenta
      /* three levels, read from the centre out: the model, the analysis nodes on one dotted orbit round it ("the analysis
         nodes orbit the model", the page's own source line), the stages on the outer ring. The ten short spokes that
         crossed the hub's words are replaced by that orbit. */
      const hub = svg.$('circle.v2-hub'), first = svg.$('.tdt-analysis circle'), old = svg.$$('.tdt-analysis-spoke');
      if (hub && first && old.length) {
        const cx = +hub.getAttribute('cx'), cy = +hub.getAttribute('cy');
        const o = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        o.setAttribute('class', 'tdt-analysis-spoke bx-orbit');
        o.setAttribute('cx', cx); o.setAttribute('cy', cy);
        o.setAttribute('r', Math.hypot(+first.getAttribute('cx') - cx, +first.getAttribute('cy') - cy).toFixed(1));
        old[0].parentNode.insertBefore(o, old[0]);
        old.forEach(q => q.remove());
      }
    }
    if (name === 'tdtWhy') {   // the short loop is the good one: teal and solid, against the red dashed "start over"
      const good = svg.$('.tdt-row[data-row="loop"]');
      if (good) { good.classList.add('good'); arrow(good.querySelector('.v2-loop'), 'teal'); }
    }
    if (name === 'tdtOpen') {   // the four steps are numbered in the order the loop runs
      ['copy', 'machine', 'teach', 'contribute'].forEach((key, i) => {
        const g = svg.$(`.tdt-stage[data-key="${key}"]`), c = g && g.querySelector('circle.v2-cbg');
        if (!c) return;
        const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy'), x = cx + (cx < 620 ? -45 : 45), y = cy - 38;
        g.insertAdjacentHTML('beforeend', `<g class="bx-badge"><circle cx="${x}" cy="${y}" r="14"/><text x="${x}" y="${y + 5.6}" text-anchor="middle">${i + 1}</text></g>`);
      });
    }
  }
  /** One flat list of elements from an element, an array, a NodeList, or a mix. */
  const list = els => [].concat(...[].concat(els).map(e => (e && e.length !== undefined && !e.nodeType ? [...e] : [e]))).filter(Boolean);
  /* data-focus goes on a wrapper group, never on the element GSAP animates: the page's opacity
     transition on [data-focus] would otherwise be read by GSAP as the element's resting opacity. */
  const focus = (els, v) => list(els).forEach(e => {
    let w = e.parentNode;
    if (!(w && w.classList && w.classList.contains('fw'))) {
      w = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      w.setAttribute('class', 'fw');
      e.parentNode.insertBefore(w, e);
      w.appendChild(e);
    }
    w.setAttribute('data-focus', v);
  });
  /** Draw lines on, as if by a pen. */
  /* (Sinnie, 4 Dec review, page 13: "arrow heads should show up after the full line shows up, revise for all slides":
     a line's marker heads are taken off while it draws and put back when the line is complete) */
  /* (9 Dec, eighth review, page 11: "the arrow heads should appear after the corresponding arrow lines appear", all
     pages: the heads were taken off only when a line's turn came, so they showed early, and again on every replay.
     Now the heads are off from the start and come back with a tween of their own at the line's end, which GSAP
     also undoes when the page is played again.) */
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
  function pen(t, els, pos, dur = 0.6, stagger = 0) {
    list(els).forEach((el, i) => {
      const len = el.getTotalLength ? el.getTotalLength() : 0;
      if (!len) return;
      const at = pos + i * stagger;
      if (el.dataset.me === undefined) { el.dataset.me = el.getAttribute('marker-end') || ''; el.dataset.ms = el.getAttribute('marker-start') || ''; }
      const me = el.dataset.me, ms = el.dataset.ms;
      /* eleventh review: dotted lines keep their dots while they draw (see dashedPen) */
      const sub = isDashed(el) && dashedPen(el, len, dur, 'penmT');
      if (sub) t.add(sub, at);
      else t.fromTo(el, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, at);
      if (me || ms) {
        const off = {}, on = {};
        if (me) { off['marker-end'] = 'none'; on['marker-end'] = me; }
        if (ms) { off['marker-start'] = 'none'; on['marker-start'] = ms; }
        t.fromTo(el, { attr: off }, { attr: on, duration: 0.01, immediateRender: true }, at + dur);
      }
    });
  }
  const pop = (t, els, pos, o = {}) => { els = list(els); if (els.length) t.from(els, Object.assign({ autoAlpha: 0, scale: 0.7, transformOrigin: '50% 50%', stagger: 0.06, duration: 0.4, ease: 'back.out(1.6)' }, o), pos); };
  const fade = (t, els, pos, o = {}) => { els = list(els); if (els.length) t.from(els, Object.assign({ autoAlpha: 0, duration: 0.45 }, o), pos); };

  /* ---------- 7 How a tower is designed today: 14 steps on one line, 7 pain lanes below ---------- */
  FIGS.tb_steps = host => {
    const svg = mount(host, 'v2A');
    if (!svg) return {};
    const step = k => svg.$(`.v2-step[data-k="${k}"]`);
    /* sentences count from 0; sentence 0 lights nothing */
    focus(svg.$$('.v2-step'), '1');                               // sentence 1: the ten steps
    focus(svg.$$('.v2-lane'), '1');                               // and the seven places
    focus([step('4'), step('5'), step('7')], '1 2');              // sentence 2: one revision, from the model to the tool to the City
    focus(svg.$$('.v2-loop'), '2');
    const t = TL();
    if (!t) return {};
    pen(t, svg.$('.v2-main'), 0, 1.1);
    pop(t, svg.$$('.v2-step'), 0.2, { transformOrigin: '50% 100%', scale: 0.8 });
    fade(t, svg.$$('.v2-cap, .v2-bracket, .v2-ground'), 1.1);
    pen(t, svg.$$('.v2-loop'), 1.1, 0.5, 0.12);
    svg.$$('.v2-lane').forEach((l, n) => {
      const at = 1.3 + n * 0.14;
      t.from(l, { autoAlpha: 0, x: -16, duration: 0.4 }, at);
      t.from(l.querySelectorAll('.v2-node'), { scale: 0, transformOrigin: '50% 50%', stagger: 0.025, duration: 0.3, ease: 'back.out(2)' }, at + 0.1);
    });
    fade(t, svg.$('.v2-legend'), 2.4);
    return { intro: t };
  };

  /* ---------- 8 Where today's tools stop: each tool a line across the steps ---------- */
  FIGS.tb_tools = host => {
    const svg = mount(host, 'v2B');
    if (!svg) return {};
    /* a logo before each tool's name (Sinnie, 9 Dec review: "add logos for the first three", "make a logo for these if there
       isnt one"): the vendors' own marks for Forma, Rhino, Grasshopper and TestFit; our own marks for our prototypes */
    const LOGOS = { 'Autodesk Forma': ['forma.png'], 'Rhino + Grasshopper': ['rhino.png', 'grasshopper.png'], 'TestFit': ['testfit.svg'],
      'Vista': ['vista.svg'], 'Downtown Massing Tool': ['dtmass.svg'], 'Program Value Visualizer': ['pvv.svg'], 'Solar Shading Explorer': ['sse.svg'] };
    svg.$$('.v2-tool').forEach(row => {
      const files = LOGOS[row.dataset.t], name = row.querySelector('.v2-toolname');
      if (!files || !name) return;
      /* 10 Dec, final review (Ruijie: "replace the left column's icons with the ones our real tools use"): our four
         prototypes have no mark of their own, so each takes the Toolkit's node icon for the work it grew into
         (js/nodeart.js, the "@" names); the vendors keep their own marks */
      const na = window.NA && window.NA.has('@' + row.dataset.t) ? window.NA.id('@' + row.dataset.t) : null;
      if (na) {
        /* on a white tile, as the Toolkit shows its nodes: the pale plate of the icon would be lost on the page */
        const SVGNS = 'http://www.w3.org/2000/svg', TS = 42, IS = 44, x0 = 20, y0 = +name.getAttribute('y') - 8 - TS / 2;
        const tile = document.createElementNS(SVGNS, 'rect'), u = document.createElementNS(SVGNS, 'use');
        tile.setAttribute('class', 'v2-logo-tile'); tile.setAttribute('x', String(x0)); tile.setAttribute('y', String(y0)); tile.setAttribute('width', String(TS)); tile.setAttribute('height', String(TS)); tile.setAttribute('rx', '10');
        u.setAttribute('href', '#' + na); u.setAttribute('class', 'v2-logo na');
        u.setAttribute('x', String(x0 + (TS - IS) / 2)); u.setAttribute('y', String(y0 + (TS - IS) / 2 - 1.5)); u.setAttribute('width', String(IS)); u.setAttribute('height', String(IS));
        row.insertBefore(tile, name); row.insertBefore(u, name);
        name.setAttribute('x', String(x0 + TS + 10));
        return;
      }
      const y = +name.getAttribute('y') - 24, S = 30;
      files.forEach((f, i) => {
        const im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        im.setAttribute('href', 'images/logos/' + f); im.setAttribute('class', 'v2-logo');
        im.setAttribute('x', String(24 + i * (S + 6))); im.setAttribute('y', String(y)); im.setAttribute('width', String(S)); im.setAttribute('height', String(S));
        row.insertBefore(im, name);
      });
      name.setAttribute('x', String(24 + files.length * (S + 6) + 6));
    });
    focus(svg.$$('.v2-tool'), '1');                              // sentence 1: the tools and the steps they cover
    const bands = svg.$$('.v2-cityband'), notes = svg.$$('.v2-cap.acc');
    focus([bands[0], notes[0], svg.$('.v2-col[data-k="7"]')], '2 3');   // sentences 2 and 3: the City enquiry and the City's decision light together
    focus([bands[1], notes[1], svg.$('.v2-col[data-k="10"]')], '2 3');  // (Sinnie, 4 Dec review: "can these highlight at the same time")
    const t = TL();
    if (!t) return {};
    fade(t, svg.$$('.v2-col'), 0, { y: -10, stagger: 0.03, duration: 0.3 });
    svg.$$('.v2-tool').forEach((row, r) => {
      const at = 0.5 + r * 0.16;
      t.from(row, { autoAlpha: 0, x: -16, duration: 0.4 }, at);
      pen(t, row.querySelectorAll('.v2-track'), at + 0.1, 0.7);
      t.from(row.querySelectorAll('.v2-stop-full, .v2-stop-part'), { scale: 0, transformOrigin: '50% 50%', stagger: 0.03, duration: 0.3, ease: 'back.out(2)' }, at + 0.2);
    });
    fade(t, svg.$$('.v2-legend, .v2-sep'), 1.8);
    t.from(bands, { autoAlpha: 0, scaleY: 0.2, transformOrigin: '50% 0%', stagger: 0.2, duration: 0.6 }, 2.1);
    fade(t, notes, 2.4, { y: 8, stagger: 0.2 });
    /* the two City bands flash together, quickly (Sinnie, 4 Dec review: "sync the highlights and make it flash faster") */
    const loop = LOOP({ repeatDelay: 0.5 });
    loop.to(bands, { opacity: 1, duration: 0.32, yoyo: true, repeat: 1 });
    return { intro: t, loop };
  };

  /* ---------- 9 Who does what: people decide, the AI writes words, code checks, tools compute ---------- */
  FIGS.tb_roles = host => {
    const svg = mount(host, 'v2D');
    if (!svg) return {};
    const node = k => svg.$(`.v2-dnode[data-k="n:${k}"]`), edge = k => svg.$(`.v2-dedge-g[data-k="e:${k}"]`);
    focus([node('code'), node('tool'), edge('rules'), edge('run'), edge('results')], '1');   // sentence 1: code runs a defined check
    focus([node('ai'), edge('ask'), edge('request'), edge('back'), svg.$('.v2-nogo-g')], '2');   // sentence 2: the AI drafts the explanation
    focus([node('you'), edge('report')], '3');                     // sentence 3: the designer decides
    focus(svg.$$('.v2-gate'), '3');
    /* 9 Dec, eighth review: "space this out properly": the legend had fixed x positions, so at the board's type size each
       caption ran into the next dot; now each dot follows its caption's measured width, and the row ends at the right edge */
    const key = svg.$('circle.v2-cbg.you'), lg = key && key.parentNode;
    const spaceKey = () => {
      if (!lg || lg.tagName.toLowerCase() !== 'g') return;
      let x = 0;
      [...lg.children].forEach(el => {
        if (el.tagName.toLowerCase() === 'circle') { el.setAttribute('cx', x + 6); x += 22; }
        else { el.setAttribute('x', x); const w = el.getComputedTextLength ? el.getComputedTextLength() : 0; x += (w || el.textContent.length * 9) + 34; }
      });
      const vb = svg.viewBox && svg.viewBox.baseVal, right = vb && vb.width ? vb.x + vb.width - 10 : 1180;
      lg.setAttribute('transform', `translate(${Math.min(812, right - (x - 34))} 738)`);
    };
    spaceKey();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(spaceKey);
    const t = TL();
    if (!t) return {};
    pop(t, [node('you'), node('ai'), node('code'), node('tool')], 0, { stagger: 0.18, ease: 'back.out(1.5)' });
    svg.$$('.v2-dedge-g').forEach((e, i) => { t.from(e, { autoAlpha: 0, duration: 0.4 }, 0.8 + i * 0.16); pen(t, e.querySelectorAll('.v2-dedge, .v2-loop'), 0.8 + i * 0.16, 0.6); });
    fade(t, svg.$('.v2-nogo-g'), 2.0, { x: 14 });
    fade(t, svg.$$('.v2-ring'), 2.2);
    fade(t, svg.$$('.v2-gate'), 2.3, { y: 10, stagger: 0.06, duration: 0.3 });
    fade(t, svg.$$('svg > text, svg > line'), 2.2);
    return { intro: t };
  };

  /* ---------- 11 The design loop: five stages round one model, ten analysis nodes ---------- */
  FIGS.tb_loop = host => {
    const svg = mount(host, 'tdtLoop');
    if (!svg) return {};
    const stage = k => svg.$(`.tdt-stage[data-key="${k}"]`);
    focus([stage('concept'), stage('form'), stage('program')], '1');   // sentence 1: enter at the stage that matches your work
    focus([stage('form')], '1 2');
    focus(svg.$$('.tdt-analysis, .tdt-link, .bx-orbit'), '2');    // sentence 2: a check sends you back round
    const t = TL();
    if (!t) return {};
    /* Sinnie, 4 Dec review: "start in the middle, then move here (01 Concept), go around, and then show the nodes one by one" */
    fade(t, svg.$$('.v2-hub, .v2-hubt, .tdt-inhub, .tdt-switch, .v2-cap.tdt-inhub'), 0, { scale: 0.6, transformOrigin: '50% 50%', duration: 0.7, ease: 'back.out(1.4)' });
    const ORDER = ['concept', 'form', 'program', 'schematic', 'development'];
    let at = 0.7;
    ORDER.forEach((k, i) => {
      pop(t, stage(k), at, { scale: 0.85 });
      fade(t, svg.$(`.tdt-spoke[data-connect="${k}"]`), at + 0.1);
      pen(t, svg.$(`.tdt-link[data-connect="${k} ${ORDER[(i + 1) % 5]}"]`), at + 0.25, 0.45);
      at += 0.42;
    });
    fade(t, svg.$$('.tdt-analysis-spoke'), at);
    pop(t, svg.$$('.tdt-analysis'), at + 0.1, { stagger: 0.18, scale: 0.5 });
    at += 0.1 + 0.18 * 10;
    pen(t, svg.$$('.v2-loop'), at, 0.5);
    fade(t, svg.$$('.v2-cap.acc'), at);
    pop(t, svg.$('.tdt-output'), at + 0.1, { scale: 0.8 });
    fade(t, svg.$$('svg > text:not(.v2-hubt):not(.tdt-inhub)'), at + 0.2);   // the hub's words already fade in with the hub (a second from-tween kept them hidden)
    const loop = LOOP({ repeatDelay: 1.2 });
    /* the stages take their turn: each icon lifts off its plate for a moment */
    const stages = ['concept', 'form', 'program', 'schematic', 'development'].map(stage).map(g => g && (g.querySelector('.b1-ic') || g.querySelector('.v2-cbg'))).filter(Boolean);
    stages.forEach(c => loop.to(c, { y: -7, duration: 0.35, yoyo: true, repeat: 1 }, '+=.2'));
    return { intro: t, loop };
  };

  /* ---------- 12 Why one platform: today in a line, in the loop in a ring ---------- */
  FIGS.tb_why = host => {
    const svg = mount(host, 'tdtWhy');
    if (!svg) return {};
    /* the loop's white box becomes a ring round its three nodes (Sinnie, 4 Dec review: "make this a circle instead of a white box") */
    /* the ring is filled with a screen of small dots, like the photographs (Sinnie, 4 Dec review: "make the white fill a
       dotted thing too"), and the words inside it lose their halo: they sit on the ring, not on the skyline */
    svg.insertAdjacentHTML('afterbegin', '<defs><pattern id="tdtWhy-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1" fill="#1f5f8b" fill-opacity=".22"/></pattern></defs>');
    svg.$$('rect.tdt-rowbox').forEach(r => {
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      e.setAttribute('class', 'tdt-rowbox dots'); e.setAttribute('cx', '435'); e.setAttribute('cy', '316'); e.setAttribute('rx', '352'); e.setAttribute('ry', '92');
      const row = r.closest('.tdt-row'); if (row) row.classList.add('boxed');
      r.replaceWith(e);
    });
    const t = TL();
    if (!t) return {};
    const rows = svg.$$('.tdt-row');
    rows.forEach((row, r) => {
      const at = r * 1.1;
      fade(t, row.querySelectorAll('.tdt-rowbox'), at);
      pop(t, row.querySelectorAll('.tdt-node'), at + 0.1, { stagger: 0.12, scale: 0.8, transformOrigin: '50% 50%' });
      row.querySelectorAll('.tdt-link').forEach((l, i) => pen(t, l, at + 0.3 + i * 0.1, 0.5));
      pen(t, row.querySelectorAll('.v2-loop'), at + 0.8, 0.5);
      fade(t, row.querySelectorAll('.v2-cap, .v2-lab:not(.tdt-node .v2-lab)'), at + 0.8);
    });
    pen(t, svg.$$('svg > .v2-loop'), 1.6, 0.5);
    fade(t, svg.$$('svg > text, svg > .v2-cap, svg > .v2-lab'), 1.6);
    return { intro: t };
  };

  /* ---------- 13 Open source: copy, run, teach, contribute, round a shared library ---------- */
  FIGS.tb_open = host => {
    const svg = mount(host, 'tdtOpen');
    if (!svg) return {};
    const st = k => svg.$(`.tdt-stage[data-key="${k}"]`);
    focus(st('copy'), '1');                                        // sentence 1: each skill has an input and an output
    focus(st('machine'), '2');                                     // sentence 2: the skyline view skill, run on your model
    focus([st('teach'), st('contribute')], '3');                   // sentence 3: adapt it, or contribute a new one
    const t = TL();
    if (!t) return {};
    fade(t, svg.$$('.v2-hub, .v2-hubt, .tdt-inhub'), 0, { scale: 0.6, transformOrigin: '50% 50%', duration: 0.6, ease: 'back.out(1.4)' });
    fade(t, svg.$$('.tdt-analysis-spoke'), 0.4);
    pop(t, ['copy', 'machine', 'teach', 'contribute'].map(st), 0.6, { stagger: 0.2, scale: 0.85 });
    /* (eighth review, page 13, "fix arrow animation": the four links drew at once; now they go round the loop in turn,
       copy, run, teach, contribute, each head after its line) */
    const LINKS = ['copy machine', 'machine teach', 'teach contribute', 'contribute copy'];
    const links = LINKS.map(k => svg.$(`.tdt-link[data-connect="${k}"]`)).filter(Boolean);
    svg.$$('.tdt-link').forEach(l => { if (!links.includes(l)) links.push(l); });
    links.forEach((l, i) => pen(t, l, 1.4 + i * 0.55, 0.5));
    fade(t, svg.$$('svg > text:not(.v2-hubt):not(.tdt-inhub)'), 1.4 + links.length * 0.55);
    return { intro: t };
  };
})();
