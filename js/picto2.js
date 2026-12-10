/* The deck's pictograms in the competition boards' icon style (Ruijie, 9 Dec 2026: "redo these icons so they match the
   icons on our competition submission"). The boards' icons are the toolkit's own node icons: one isometric view, the
   same pale plate under every subject, flat faces lit from the upper left, no outlines, a white model with one accent.
   The 42 pictograms here were redrawn to that brief by an image model (GPT, 9 Dec 2026) from the deck's own pictograms
   and the toolkit's icon family, and cut from its seven sheets into images/picto2/<name>.png (512 px each; the plate
   sits at the same place in every tile).

   Each one stands in for the symbol of the same name: b1-<name> (js/board1-icons.js) and, where the diagrams still
   point at them, iso-<name> (js/iso-icons.js). Same -24..24 frame, plate where the old plate was, so nothing moves.
   Take this file out of index.html and the drawn icons of 4 Dec come back. */
(() => {
  'use strict';
  /* name: accent on the boards' five colours (site teal, form coral, program yellow, schematic purple, present magenta) */
  const ICONS = { 'step-brief': 'coral', 'step-site': 'coral', 'step-options': 'coral', 'step-studies': 'coral', 'step-compare': 'coral', 'step-cityhall': 'coral', 'step-freeze': 'coral', 'step-decision': 'coral', 'step-submit': 'teal', 'step-views': 'teal', 'step-solar': 'teal', 'step-floorplate': 'teal', 'step-separation': 'teal', 'step-fsr': 'teal', 'rain': 'teal', 'traffic': 'teal', 'circulation': 'teal', 'cad-model': 'teal', 'economics': 'yellow', 'icon-engine': 'yellow', 'library': 'yellow', 'energy': 'purple', 'structure': 'purple', 'code': 'purple', 'ai': 'purple', 'teach-agent': 'purple', 'plus': 'purple', 'people': 'coral', 'check': 'slate', 'calc': 'teal', 'copy-skill': 'teal', 'machine': 'teal', 'contribute': 'magenta', 'icon-tools': 'teal', 'icon-documents': 'coral', 'icon-stop': 'coral', 'export-file': 'coral', 'wait': 'coral', 'sun': 'yellow', 'designer': 'coral', 'ai-explains': 'purple', 'drawing-set': 'magenta' };
  /* The tile's plate: 436 px wide, centred at x 255.5, its top face ending at y 454. The frame's plate: 45 wide,
     centred at 0, its top face ending at y 21. One scale and one offset for all of them. */
  const K = 45 / 436, X = -255.5 * K, Y = 21 - 454 * K, W = 512 * K;
  const NS = 'http://www.w3.org/2000/svg';
  const img = n => `<image href="images/picto2/${n}.png" x="${X.toFixed(2)}" y="${Y.toFixed(2)}" width="${W.toFixed(2)}" height="${W.toFixed(2)}"/>`;
  const holder = document.createElementNS(NS, 'svg');
  holder.setAttribute('aria-hidden', 'true'); holder.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
  Object.keys(ICONS).forEach(n => {
    let s = document.getElementById('b1-' + n);
    if (!s) { s = document.createElementNS(NS, 'symbol'); s.setAttribute('id', 'b1-' + n); s.setAttribute('viewBox', '-24 -24 48 48'); holder.appendChild(s); }
    s.innerHTML = img(n);
    s.setAttribute('data-accent', ICONS[n]);
  });
  document.body.append(holder);

  /* The diagrams ask B1.swap to dress their icons. A pictogram that is now one of ours carries its own plate, so the
     iso-<name> uses that the swap left on a separate plate are pointed at b1-<name> and that plate is taken away. */
  const B1 = window.B1 || (window.B1 = {});
  const swap0 = B1.swap;
  B1.swap = root => {
    if (swap0) swap0(root);
    root.querySelectorAll('use').forEach(u => {
      const href = u.getAttribute('href') || '';
      if (!href.startsWith('#iso-') || !(href.slice(5) in ICONS)) return;
      const p = u.previousElementSibling;
      if (p && p.classList.contains('b1-plate')) p.remove();
      u.setAttribute('href', '#b1-' + href.slice(5));
      u.classList.add('b1-ic');
    });
  };
  B1.picto = ICONS;
  /* an <svg> for one pictogram, for the pages that draw their own figures */
  B1.svg = (n, cls = '') => `<svg class="b1-ic ${cls}" viewBox="-24 -24 48 48" aria-hidden="true"><use href="#b1-${n}"/></svg>`;
})();
