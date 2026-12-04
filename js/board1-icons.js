/* The toolbench diagrams' pictograms, redrawn in the competition boards' Board 1 icon style (Sinnie, 4 Dec 2026:
   "update the old diagrams from toolbench to match the style on the boards"): flat-colour isometric objects with a
   darker outline of the same hue, standing on a light grey iso plate. One symbol per toolbench pictogram
   (images/picto/step-*.png, icon-*.png), named b1-<name>, in the same -24..24 frame as the iso-* symbols so a <use>
   can stand in for the old <image>. Colour comes from CSS variables on the node (--pc, --pc-light, --pc-side, --pc-dark). */
(() => {
  'use strict';
  const C = Math.cos(Math.PI / 6), S = 0.5, OY = 8;                       // iso axes; the plate's top sits at y = +8 of the frame
  const P = (x, y, z) => [(x - y) * C, (x + y) * S - z + OY];
  const f = v => +v.toFixed(2);
  const pts = a => a.map(p => p.map(f).join(',')).join(' ');
  const poly = (a, cls, extra = '') => `<polygon class="${cls}" points="${pts(a)}"${extra}/>`;
  const line = (a, cls, extra = '') => `<polyline class="${cls}" points="${pts(a)}"${extra}/>`;
  /* a box from corner (x,y,z), w along x (right-down), d along y (left-down), h up: three visible faces, back to front */
  const box = (x, y, z, w, d, h, t = 'b1-t', l = 'b1-l', r = 'b1-r') =>
    poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], t) +
    poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], l) +
    poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], r);
  const white = (x, y, z, w, d, h) => box(x, y, z, w, d, h, 'b1-w', 'b1-w', 'b1-ws');
  const plate = () => box(-13, -13, -3, 26, 26, 3, 'b1-pt', 'b1-pl', 'b1-pr');
  const tower = (x, y, h, w = 5) => box(x, y, 0, w, w, h);
  const arrowUp = (x, y, z0, z1) => line([P(x, y, z0), P(x, y, z1)], 'b1-k') + poly([P(x, y, z1 + 2.2), P(x - 1.6, y + 1.6, z1 - 0.6), P(x + 1.6, y - 1.6, z1 - 0.6)], 'b1-kf');
  const I = {};
  /* 1 brief: a standing sheet with a few lines */
  I['step-brief'] = white(-8, -1, 0, 16, 1.2, 18) +
    poly([P(-5.5, -1, 15), P(0.5, -1, 15), P(0.5, -1, 12.5), P(-5.5, -1, 12.5)], 'b1-kf') +
    line([P(-5.5, -1, 10), P(5.5, -1, 10)], 'b1-k') + line([P(-5.5, -1, 7.5), P(5.5, -1, 7.5)], 'b1-k') + line([P(-5.5, -1, 5), P(1.5, -1, 5)], 'b1-k');
  /* 2 site truth: a dashed lot line, two existing blocks, a survey marker */
  I['step-site'] = poly([P(-10, -10, 0), P(10, -10, 0), P(10, 10, 0), P(-10, 10, 0)], 'b1-o b1-d') +
    tower(-8, -8, 4, 6) + tower(2, 4, 3, 5) + line([P(6, -6, 0), P(6, -6, 7)], 'b1-k') + poly([P(6, -6, 7), P(6, -2, 6), P(6, -6, 5)], 'b1-kf');
  /* 3a views: a tower and the cone of a protected view across the site */
  I['step-views'] = poly([P(-6, -6, 13), P(11, -4, 0), P(4, 11, 0)], 'b1-f') + tower(-9, -9, 13, 6) +
    line([P(-6, -6, 13), P(11, -4, 0)], 'b1-o') + line([P(-6, -6, 13), P(4, 11, 0)], 'b1-o');
  /* 3b solar: the sun above a slab and the shadow it throws */
  I['step-solar'] = poly([P(-4, 2, 0), P(8, 2, 0), P(16, 8, 0), P(4, 8, 0)], 'b1-r') + box(-10, -6, 0, 14, 8, 2) +
    `<circle class="b1-sun" cx="9" cy="-13" r="4.2"/>` + [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const r = a * Math.PI / 180; return `<line class="b1-k" x1="${f(9 + Math.cos(r) * 5.8)}" y1="${f(-13 + Math.sin(r) * 5.8)}" x2="${f(9 + Math.cos(r) * 7.8)}" y2="${f(-13 + Math.sin(r) * 7.8)}"/>`; }).join('');
  /* 3c floor plate: a slab with its structural grid and a core */
  I['step-floorplate'] = box(-10, -10, 0, 20, 20, 1.5) +
    [-5, 0, 5].map(g => line([P(g, -10, 1.5), P(g, 10, 1.5)], 'b1-o') + line([P(-10, g, 1.5), P(10, g, 1.5)], 'b1-o')).join('') + box(-3, -3, 1.5, 6, 6, 2.2, 'b1-t', 'b1-l', 'b1-r');
  /* 3d separation: two towers and the distance between them */
  I['step-separation'] = tower(-11, -4, 14, 5) + tower(5, -1, 11, 5) +
    line([P(-6, -1.5, 16), P(5, 1.5, 16)], 'b1-k') + line([P(-6, -1.5, 14.8), P(-6, -1.5, 17.2)], 'b1-k') + line([P(5, 1.5, 14.8), P(5, 1.5, 17.2)], 'b1-k');
  /* 3e FSR: the floors stacked on the lot */
  I['step-fsr'] = poly([P(-11, -11, 0), P(11, -11, 0), P(11, 11, 0), P(-11, 11, 0)], 'b1-o b1-d') + tower(-4, -4, 17, 8) +
    [3, 6, 9, 12, 15].map(z => line([P(-4, 4, z), P(4, 4, z), P(4, -4, z)], 'b1-o')).join('');
  /* 4 options: three massing options side by side */
  I['step-options'] = tower(-11, -3, 9, 5) + tower(-3, -8, 15, 5) + tower(5, 1, 12, 5);
  /* 5 studies: a laptop with a curve on its screen */
  I['step-studies'] = box(-9, -3, 0, 18, 11, 1.2) +
    poly([P(-9, -3, 1.2), P(9, -3, 1.2), P(9, -5.5, 13), P(-9, -5.5, 13)], 'b1-l') +
    poly([P(-7.5, -3.2, 2.5), P(7.5, -3.2, 2.5), P(7.5, -5.3, 11.8), P(-7.5, -5.3, 11.8)], 'b1-w') +
    line([P(-6, -3.5, 5), P(-2, -4, 7.5), P(1.5, -4.4, 6.2), P(6, -5, 10.5)], 'b1-k');
  /* 6 compare: three bars read against each other */
  I['step-compare'] = tower(-10, -2, 6, 4.5) + tower(-2.5, -2, 13, 4.5) + tower(5, -2, 9.5, 4.5) + line([P(-11, 4, 0), P(11, 4, 0)], 'b1-o');
  /* 7 City enquiry: a civic hall with columns and a pediment */
  I['step-cityhall'] = box(-10, -7, 0, 20, 14, 2) +
    [-7.5, -3.5, 0.5, 4.5].map(x => box(x, 4.5, 2, 1.8, 1.8, 8)).join('') + box(-10, -7, 10, 20, 14, 2) +
    poly([P(-10, 7, 12), P(10, 7, 12), P(0, 7, 17.5)], 'b1-t');
  /* 8 freeze: the chosen option fixed inside its frame */
  I['step-freeze'] = tower(-3.5, -3.5, 13, 7) +
    [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([x, y]) => line([P(x, y, 0), P(x, y, 17)], 'b1-o b1-d')).join('') +
    poly([P(-9, -9, 17), P(9, -9, 17), P(9, 9, 17), P(-9, 9, 17)], 'b1-o b1-d') + poly([P(-9, -9, 0), P(9, -9, 0), P(9, 9, 0), P(-9, 9, 0)], 'b1-o b1-d');
  /* 9 submit: the package goes up */
  I['step-submit'] = white(-8, -5.5, 0, 16, 11, 1.2) + line([P(-8, -5.5, 1.2), P(0, 0, 1.2), P(8, -5.5, 1.2)], 'b1-k') + arrowUp(0, 0, 3, 15);
  /* 10 City decides: the stamp comes down on the sheet */
  I['step-decision'] = white(-8, -6, 0, 16, 12, 0.8) + line([P(-5, 3, 0.8), P(-2.5, 5, 0.8), P(2, 0, 0.8)], 'b1-k') +
    box(-3, -3, 0.8, 6, 6, 2.5) + box(-1.2, -1.2, 3.3, 2.4, 2.4, 7) + poly([P(-6, -6, 10.3), P(6, -6, 10.3), P(6, 6, 10.3), P(-6, 6, 10.3)], 'b1-o b1-d');
  /* engine: a block with a gear on top */
  { const g = []; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, r = i % 2 ? 4.2 : 6; g.push(P(Math.cos(a) * r, Math.sin(a) * r, 6)); }
    I['icon-engine'] = box(-8, -8, 0, 16, 16, 6) + poly(g, 'b1-kf') + `<ellipse class="b1-t" cx="0" cy="${f(OY - 6)}" rx="2.4" ry="1.2"/>`; }
  /* tools: three tablets */
  I['icon-tools'] = [[-11, -8], [-4, -2], [3, 4]].map(([x, y]) => box(x, y, 0, 10, 7, 1.2) + poly([P(x + 1, y + 1, 1.2), P(x + 9, y + 1, 1.2), P(x + 9, y + 6, 1.2), P(x + 1, y + 6, 1.2)], 'b1-w')).join('');
  /* documents: a stack of sheets */
  I['icon-documents'] = [[-8, -6, 0], [-7, -5, 1.1], [-6, -4, 2.2]].map(([x, y, z]) => white(x, y, z, 15, 11, 0.9) + line([P(x + 2, y + 2, z + 0.9), P(x + 8, y + 2, z + 0.9)], 'b1-k')).join('');
  /* stop: the sign on its post */
  { const o = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; o.push(P(Math.cos(a) * 5.5, -0.6, 13 + Math.sin(a) * 5.5)); }
    I['icon-stop'] = box(-0.7, -0.7, 0, 1.4, 1.4, 9) + poly(o, 'b1-l') + line([P(-3, -0.6, 13), P(3, -0.6, 13)], 'b1-wk'); }
  /* ---- 4 Dec review (pages 9, 12, 13: "revise these images, make more detailed diagrams ... include a solid fill with
     detailed linework style"): the hairline pictograms of the roles, loop and open-source diagrams redrawn as solid kit
     objects with their working drawn on: screens with graphs, sheets with rows, shelves with books, chips with pins. ---- */
  const hatch = (x0, y0, x1, y1, z, n, cls = 'b1-o') => { let s = ''; for (let i = 1; i < n; i++) { const u = i / n; s += line([P(x0 + (x1 - x0) * u, y0, z), P(x0 + (x1 - x0) * u, y1, z)], cls); } return s; };
  /* compare (people decide): three options on a plinth, floor lines on each, a datum line and a pointer at the chosen one */
  I['step-compare'] = box(-12, -6, 0, 24, 12, 1.2) +
    [[-10, -4, 7, 4.5], [-2.5, -4, 14, 4.5], [5, -4, 10, 4.5]].map(([x, y, h, w]) => tower(x, y, h, w) + [...Array(Math.floor(h / 2.5))].map((_, i) => line([P(x, y + w, (i + 1) * 2.5), P(x + w, y + w, (i + 1) * 2.5), P(x + w, y, (i + 1) * 2.5)], 'b1-o')).join('')).join('') +
    line([P(-12, 1, 9.5), P(12, 1, 9.5)], 'b1-k b1-d') + poly([P(0.5, 2, 19), P(-1.2, 2, 21.5), P(2.2, 2, 21.5)], 'b1-kf');
  /* tools: three tablets, each with something on its screen: a plan, a bar chart, a curve */
  I['icon-tools'] = [[-11, -8], [-4, -2], [3, 4]].map(([x, y], i) => box(x, y, 0, 10, 7, 1.2) + poly([P(x + 1, y + 1, 1.2), P(x + 9, y + 1, 1.2), P(x + 9, y + 6, 1.2), P(x + 1, y + 6, 1.2)], 'b1-w') +
    (i === 0 ? poly([P(x + 2.5, y + 2, 1.2), P(x + 7.5, y + 2, 1.2), P(x + 7.5, y + 5, 1.2), P(x + 2.5, y + 5, 1.2)], 'b1-o') + line([P(x + 5, y + 2, 1.2), P(x + 5, y + 5, 1.2)], 'b1-o') + line([P(x + 2.5, y + 3.5, 1.2), P(x + 7.5, y + 3.5, 1.2)], 'b1-o')
      : i === 1 ? [2.2, 4, 5.8].map((bx, j) => poly([P(x + bx, y + 5, 1.2), P(x + bx + 1.2, y + 5, 1.2), P(x + bx + 1.2, y + 5 - [1.6, 3, 2.2][j], 1.2), P(x + bx, y + 5 - [1.6, 3, 2.2][j], 1.2)], 'b1-kf')).join('')
      : line([P(x + 2, y + 5, 1.2), P(x + 4, y + 3.2, 1.2), P(x + 5.8, y + 4, 1.2), P(x + 8, y + 2, 1.2)], 'b1-k'))).join('');
  /* ai: a chip on the plate, pins down both sides, traces to the edge, a sparkle above it */
  I['ai'] = hatch(-11, -11, 11, 11, 0, 4, 'b1-o b1-d') + box(-7, -7, 0, 14, 14, 4) +
    [-5, -2, 1, 4].map(p => box(p, 7, 0, 1.6, 2.2, 1.2) + box(p, -9.2, 0, 1.6, 2.2, 1.2) + box(7, p, 0, 2.2, 1.6, 1.2) + box(-9.2, p, 0, 2.2, 1.6, 1.2)).join('') +
    poly([P(-3, -3, 4), P(3, -3, 4), P(3, 3, 4), P(-3, 3, 4)], 'b1-w') + line([P(-3, 0, 4), P(3, 0, 4)], 'b1-o') + line([P(0, -3, 4), P(0, 3, 4)], 'b1-o') +
    `<path class="b1-kf" d="M0 -20 L1.4 -16.6 L4.8 -15.2 L1.4 -13.8 L0 -10.4 L-1.4 -13.8 L-4.8 -15.2 L-1.4 -16.6 Z"/><path class="b1-kf" d="M6 -12 L6.8 -10.2 L8.6 -9.4 L6.8 -8.6 L6 -6.8 L5.2 -8.6 L3.4 -9.4 L5.2 -10.2 Z"/>`;
  /* check: a clipboard with three rows, a tick box each, two ticked, a stamp beside it */
  I['check'] = box(-9, -7, 0, 18, 14, 1) + white(-8, -6, 1, 16, 12, 0.6) + box(-3, -8, 1.6, 6, 2.4, 1) +
    [-3.5, -0.5, 2.5].map((r, i) => poly([P(-6, r, 1.6), P(-3.6, r, 1.6), P(-3.6, r + 2.4, 1.6), P(-6, r + 2.4, 1.6)], 'b1-o') + line([P(-2, r + 1.2, 1.6), P(6, r + 1.2, 1.6)], 'b1-k') + (i < 2 ? line([P(-5.6, r + 1.4, 1.6), P(-4.8, r + 2.1, 1.6), P(-3.9, r + 0.4, 1.6)], 'b1-k') : '')).join('') +
    box(9, 2, 0, 4, 4, 1.8) + box(10.2, 3.2, 1.8, 1.6, 1.6, 5);
  /* library: a shelf unit with two rows of books of different heights, one pulled out */
  I['library'] = box(-11, -3, 0, 22, 7, 1) + box(-11, -3, 8, 22, 7, 1) + box(-11, -3, 16, 22, 7, 1) + box(-11, 3, 0, 1, 1, 16) + box(10, 3, 0, 1, 1, 16) +
    [[-9.5, 5], [-7.2, 6.5], [-4.3, 5.5], [-1.5, 7], [1.8, 6], [4.2, 5], [6.8, 6.5]].map(([x, h], i) => box(x, -2, 1, 2, 5, h, i % 2 ? 'b1-t' : 'b1-w', i % 2 ? 'b1-l' : 'b1-w', i % 2 ? 'b1-r' : 'b1-ws')).join('') +
    [[-9.5, 6], [-6.5, 5], [-3.8, 7], [-0.5, 5.5], [2.5, 6.5], [5.5, 5], [7.8, 6]].map(([x, h], i) => box(x, i === 3 ? -5 : -2, 9, 2, 5, h, i % 2 ? 'b1-w' : 'b1-t', i % 2 ? 'b1-w' : 'b1-l', i % 2 ? 'b1-ws' : 'b1-r')).join('');
  /* copy-skill: a sheet of code on the plate, its copy lifted above with an arrow between */
  const sheet = (x, y, z) => white(x, y, z, 14, 10, 0.8) + [2, 4, 6, 8].map((r, i) => line([P(x + 2, y + r, z + 0.8), P(x + 2 + [8, 5, 9, 4][i], y + r, z + 0.8)], 'b1-k')).join('');
  I['copy-skill'] = sheet(-9, -5, 0) + sheet(-4, -3, 9) + arrowUp(9, 2, 1.5, 8) + [[-9, -5], [5, -5], [5, 5], [-9, 5]].map(([x, y]) => line([P(x, y, 0.8), P(x, y, 9)], 'b1-o b1-d')).join('');
  /* machine: a laptop, a node graph on its screen, a wire to a block beside it (your model) */
  I['machine'] = box(-9, -3, 0, 18, 11, 1.2) + poly([P(-9, -3, 1.2), P(9, -3, 1.2), P(9, -5.5, 13), P(-9, -5.5, 13)], 'b1-l') + poly([P(-7.5, -3.2, 2.5), P(7.5, -3.2, 2.5), P(7.5, -5.3, 11.8), P(-7.5, -5.3, 11.8)], 'b1-w') +
    [[-5, 9], [-1, 5], [3, 9], [6, 5], [0, 4]].map(([x, z]) => `<circle class="b1-kf" cx="${f(P(x, -4.3, z)[0])}" cy="${f(P(x, -4.3, z)[1])}" r="1.1"/>`).join('') +
    line([P(-5, -4.3, 9), P(-1, -4.3, 5), P(3, -4.3, 9), P(6, -4.3, 5)], 'b1-k') + line([P(-1, -4.3, 5), P(0, -4.3, 4)], 'b1-k') +
    hatch(-8, -1, 8, 5, 1.2, 6, 'b1-o') + box(11, 4, 0, 5, 5, 5) + line([P(9, 8, 1.2), P(11, 6.5, 2.5)], 'b1-k b1-d');
  /* teach-agent: the chip with a standing sheet in front of it and an arrow from the sheet into the chip */
  I['teach-agent'] = box(-3, -7, 0, 12, 12, 4) + [-5, -2, 1].map(p => box(p, 5, 0, 1.6, 2.2, 1.2) + box(p, -9.2, 0, 1.6, 2.2, 1.2) + box(9, p, 0, 2.2, 1.6, 1.2)).join('') +
    poly([P(0, -4, 4), P(6, -4, 4), P(6, 2, 4), P(0, 2, 4)], 'b1-w') + line([P(0, -1, 4), P(6, -1, 4)], 'b1-o') + line([P(3, -4, 4), P(3, 2, 4)], 'b1-o') +
    white(-12, -2, 0, 9, 1, 12) + [9, 6.5, 4].map((z, i) => line([P(-10.5, -2, z), P(-10.5 + [6, 4, 5][i], -2, z)], 'b1-k')).join('') +
    line([P(-3, -1, 7), P(-0.5, -1, 7)], 'b1-k') + poly([P(0.8, -1, 7), P(-1, -1, 8.2), P(-1, -1, 5.8)], 'b1-kf');
  /* plus: a dashed plot where the next tool goes, a bold plus standing on it */
  I['plus'] = poly([P(-11, -11, 0), P(11, -11, 0), P(11, 11, 0), P(-11, 11, 0)], 'b1-o b1-d') +
    box(-7, -1.5, 0, 14, 3, 3) + box(-1.5, -7, 0, 3, 14, 3) + box(-1.5, -1.5, 3, 3, 3, 0.01);
  window.B1_ICONS = I;
  const holder = document.createElement('div'); holder.id = 'b1-icon-defs'; holder.hidden = true; holder.setAttribute('aria-hidden', 'true');
  /* Sinnie, 4 Dec (second review, pages 9 and 12): "decrease lineweight to thin and add a thicker outline around (do this
     for all slides)": under each object a copy of it drawn as one dark silhouette with a heavy stroke (the b1-sil group,
     its open lines left out), so the object reads with a thick outline round its edge and thin lines inside. */
  holder.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><symbol id="b1-plate" viewBox="-24 -24 48 48">' + plate() + '</symbol>' +
    Object.entries(I).map(([k, v]) => '<symbol id="b1-' + k + '" viewBox="-24 -24 48 48">' + plate() + '<g class="b1-sil">' + v + '</g>' + v + '</symbol>').join('') + '</svg>';
  document.body.append(holder);

  /* swap(root): every <image> of a toolbench pictogram inside root becomes a <use> of its b1 symbol (same box, classes
     and data attributes, so the page's focus and GSAP targets keep working); every iso-* <use> gets a plate under it. */
  const NS = 'http://www.w3.org/2000/svg';
  window.B1 = {
    swap(root) {
      root.querySelectorAll('image').forEach(im => {
        const href = im.getAttribute('href') || im.getAttribute('xlink:href') || '';
        const m = href.match(/picto\/((?:step|icon)-[a-z]+)\.png$/);
        if (!m || !I[m[1]]) return;
        const u = document.createElementNS(NS, 'use');
        u.setAttribute('href', '#b1-' + m[1]);
        ['x', 'y', 'width', 'height', 'class', 'transform', 'opacity'].forEach(a => { if (im.hasAttribute(a)) u.setAttribute(a, im.getAttribute(a)); });
        [...im.attributes].filter(a => a.name.startsWith('data-')).forEach(a => u.setAttribute(a.name, a.value));
        u.classList.add('b1-ic');
        im.replaceWith(u);
      });
      root.querySelectorAll('use').forEach(u => {
        const href = u.getAttribute('href') || '';
        if (href.startsWith('#iso-') && I[href.slice(5)]) { u.setAttribute('href', '#b1-' + href.slice(5)); u.classList.add('b1-ic'); return; }   // redrawn in the kit: the symbol carries its own plate
        if (!href.startsWith('#iso-') || u.previousElementSibling && u.previousElementSibling.classList.contains('b1-plate')) return;
        const p = document.createElementNS(NS, 'use');
        p.setAttribute('href', '#b1-plate'); p.setAttribute('class', 'b1-plate');
        ['x', 'y', 'width', 'height', 'transform'].forEach(a => { if (u.hasAttribute(a)) p.setAttribute(a, u.getAttribute(a)); });
        u.parentNode.insertBefore(p, u);
        u.classList.add('b1-ic');
      });
    },
    /* an <svg> for an <img> of a pictogram (the step strip on the pain-points page) */
    inline(img) {
      const m = (img.getAttribute('src') || '').match(/picto\/((?:step|icon)-[a-z]+)\.png$/);
      if (!m || !I[m[1]]) return;
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', '-24 -24 48 48'); s.setAttribute('class', img.className + ' b1-ic'); s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<use href="#b1-' + m[1] + '"/>';
      img.replaceWith(s);
    },
  };
  document.querySelectorAll('.pictos img').forEach(window.B1.inline);
})();
