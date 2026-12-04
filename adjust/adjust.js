/* Board adjustments: move and resize any text or collage piece, change font sizes, pin notes and draw on the pages.
   Every change is a CSS variable on the element (--ax, --ay in vw/vh, --as scale, --fs font size in vw), the same
   variables the board itself understands, so the changes can be carried into the real board as they are.
   Saved to the artifact's database (one document per page, pages/<slide id>), mirrored in this browser. */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SLIDES = $$('section.slide');
  const SEL = 'h1,h2,h3,h4,h5,p,li,blockquote,figcaption,small,.msg,.src,.cut,.cutset,.bubble,.plate,.float,.piece,.pictos,.photo,.blob,figure,img,[data-fig],.screen,.demo,.nums,.checks,ul,ol,table,button,a,.lay > *';
  const PIECE = '.cut,.cutset,.bubble,.plate,.float,.piece,.pictos,.photo,.blob,figure,img,[data-fig],.screen';
  const INK = [['#c8321e', 'Red pencil'], ['#1f5f8b', 'Harbour blue'], ['#1f2328', 'Ink']];
  const LS = 'tdt-board-adjust-v1';
  const r2 = n => Math.round(n * 100) / 100;
  const clone = o => JSON.parse(JSON.stringify(o || {}));
  const blank = () => ({ adj: {}, pins: [], ink: [] });
  const norm = d => ({ adj: d && typeof d.adj === 'object' && d.adj ? d.adj : {}, pins: Array.isArray(d && d.pins) ? d.pins : [], ink: Array.isArray(d && d.ink) ? d.ink : [] });
  const S = {};                       // state per slide id
  SLIDES.forEach(s => { S[s.id] = blank(); });

  /* ---------- where an element is: a path of child positions from its page ---------- */
  const keyOf = el => { const p = []; let e = el; while (e && !e.matches('section.slide')) { const par = e.parentElement; p.unshift([...par.children].indexOf(e)); e = par; } return p.join('.'); };
  const elOf = (slide, key) => { let e = slide; for (const i of String(key).split('.')) { e = e && e.children[+i]; } return e || null; };
  const label = el => {
    const t = (el.getAttribute('aria-label') || el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    const src = el.matches('img') ? el.getAttribute('src') : (el.querySelector(':scope > img') || {}).getAttribute?.('src');
    const cls = [...el.classList].filter(c => !/^(wait|lit|quiet|fw)$/.test(c)).slice(0, 2).join('.');
    const kind = el.tagName.toLowerCase() + (cls ? '.' + cls : '');
    return (src ? `${kind} ${src.split('/').pop()}` : t ? `${kind} “${t.slice(0, 48)}${t.length > 48 ? '…' : ''}”` : kind);
  };
  const texty = el => !el.matches('img,.cut,.piece,[data-fig],.photo,.blob,.pictos') && /\S/.test(el.textContent || '');

  /* ---------- applying the state to the page ---------- */
  function setAdj(el, a) {
    if (!a || (!a.x && !a.y && (a.s == null || a.s === 1) && !a.f)) { el.removeAttribute('data-adj'); ['--ax', '--ay', '--as', '--fs'].forEach(p => el.style.removeProperty(p)); return; }
    el.setAttribute('data-adj', '');
    el.style.setProperty('--ax', (a.x || 0) + 'vw'); el.style.setProperty('--ay', (a.y || 0) + 'vh');
    if (a.s != null && a.s !== 1) el.style.setProperty('--as', String(a.s)); else el.style.removeProperty('--as');
    if (a.f) el.style.setProperty('--fs', a.f + 'vw'); else el.style.removeProperty('--fs');
  }
  function layers(slide) {
    let ink = $(':scope > svg.adj-ink', slide), pins = $(':scope > .adj-pins', slide);
    if (!ink) { ink = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ink.setAttribute('class', 'adj-ink'); ink.setAttribute('viewBox', '0 0 1600 900'); ink.setAttribute('preserveAspectRatio', 'none'); slide.appendChild(ink); }
    if (!pins) { pins = document.createElement('div'); pins.className = 'adj-pins'; slide.appendChild(pins); }
    return { ink, pins };
  }
  const applied = new Map();          // slide id -> keys currently set
  function render(id) {
    const slide = document.getElementById(id); if (!slide) return;
    const st = S[id], was = applied.get(id) || new Set(), now = new Set(Object.keys(st.adj));
    was.forEach(k => { if (!now.has(k)) { const el = elOf(slide, k); if (el) setAdj(el, null); } });
    if (!original) now.forEach(k => { const el = elOf(slide, k); if (el) setAdj(el, st.adj[k]); });
    applied.set(id, now);
    const { ink, pins } = layers(slide);
    ink.innerHTML = '';
    st.ink.forEach((l, i) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', String(l.d || '').replace(/[^MLml0-9 .-]/g, '')); p.setAttribute('stroke', /^#[0-9a-f]{6}$/i.test(l.c) ? l.c : INK[0][0]); p.setAttribute('stroke-width', String(+l.w || 3)); p.dataset.i = i; ink.appendChild(p); });
    const focused = document.activeElement && pins.contains(document.activeElement) ? document.activeElement.closest('.adj-pin').dataset.id : null;
    $$(':scope > .adj-pin', pins).forEach(p => { if (!st.pins.some(q => q.id === p.dataset.id)) p.remove(); });
    st.pins.forEach((q, n) => {
      let p = $$(':scope > .adj-pin', pins).find(e => e.dataset.id === q.id);
      if (!p) { p = document.createElement('div'); p.className = 'adj-pin'; p.dataset.id = q.id; p.innerHTML = '<b></b><div class="card" contenteditable="plaintext-only" spellcheck="true"></div>'; pins.appendChild(p); }
      p.style.left = (+q.x || 0) + '%'; p.style.top = (+q.y || 0) + '%';
      p.querySelector('b').textContent = String(n + 1);
      if (focused !== q.id && p.querySelector('.card').textContent !== (q.t || '')) p.querySelector('.card').textContent = q.t || '';
      p.classList.toggle('sel', selPin === q.id);
    });
    if (id === here().id) panel();
  }
  let original = false;
  function showOriginal(on) { original = on; SLIDES.forEach(s => { Object.keys(S[s.id].adj).forEach(k => { const el = elOf(s, k); if (el) setAdj(el, on ? null : S[s.id].adj[k]); }); }); $('#adj-orig').setAttribute('aria-pressed', String(on)); }

  /* ---------- saving: the artifact's database, with this browser as a mirror ---------- */
  let db = null, readOnly = false;
  const dirty = new Set(), writing = new Set(), timers = {};
  const status = (t, warn) => { const e = $('#adj-st'); if (e) { e.textContent = t; e.classList.toggle('warn', !!warn); } };
  const local = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { /* no storage here */ } };
  function changed(id) {
    local();
    if (!db || readOnly) { if (!db) status('Saved in this browser only'); return; }
    dirty.add(id); status('Saving…');
    clearTimeout(timers[id]); timers[id] = setTimeout(() => write(id), 600);
  }
  async function write(id) {
    if (writing.has(id)) { timers[id] = setTimeout(() => write(id), 400); return; }
    dirty.delete(id); writing.add(id);
    try { await db.collection('pages').doc(id).set(Object.assign(clone(S[id]), { page: id, at: new Date().toISOString() })); if (!dirty.size && writing.size === 1) status('Saved'); }
    catch (e) {
      if (e && e.code === 'invalid_argument') { readOnly = true; status('You can look but not save here', true); }
      else if (e && e.code === 'quota_exceeded') status('The store is full: clear some ink', true);
      else { status('Not saved yet, retrying', true); dirty.add(id); timers[id] = setTimeout(() => write(id), 2500 + Math.random() * 1500); }
    } finally { writing.delete(id); }
  }
  const boot = async () => {
    try { const raw = localStorage.getItem(LS); if (raw) { const o = JSON.parse(raw); Object.keys(o).forEach(id => { if (S[id]) S[id] = norm(o[id]); }); SLIDES.forEach(s => render(s.id)); } } catch (e) { /* nothing kept */ }
    try { db = window.claude && window.claude.use ? await window.claude.use('db') : null; } catch (e) { db = null; }
    if (!db) { status('Saved in this browser only'); return; }
    status('Loading saved changes…');
    const late = setTimeout(() => status('Saved changes cannot be reached yet', true), 10000);
    db.collection('pages').onSnapshot(snap => {
      if (!snap.metadata.fromCache) clearTimeout(late);
      snap.docChanges().forEach(ch => {
        const id = ch.doc.id; if (!S[id] || dirty.has(id) || writing.has(id)) return;
        const next = ch.type === 'removed' ? blank() : norm(clone(ch.doc.data()));
        if (JSON.stringify(next) === JSON.stringify(S[id])) return;
        S[id] = next; render(id);
      });
      local();
      if (!dirty.size && !writing.size && !snap.metadata.fromCache) status(snap.empty ? 'Nothing changed yet' : 'Saved');
    }, e => { clearTimeout(late); status(e && e.code === 'revoked' ? 'Saving is off for this view' : 'Lost the link to saved changes', true); });
  };

  /* ---------- undo ---------- */
  const undos = [];
  const remember = id => { undos.push({ id, st: clone(S[id]) }); if (undos.length > 200) undos.shift(); };
  function undo() { const u = undos.pop(); if (!u) return; S[u.id] = u.st; render(u.id); changed(u.id); const i = SLIDES.findIndex(s => s.id === u.id); if (i >= 0 && i !== SLIDES.indexOf(here())) window.BOARD && BOARD.go(i); }

  /* ---------- which page is on screen ---------- */
  const here = () => { let best = SLIDES[0], d = 1e9; SLIDES.forEach(s => { const t = Math.abs(s.getBoundingClientRect().top); if (t < d) { d = t; best = s; } }); return best; };
  const slideAt = (x, y) => SLIDES.find(s => { const r = s.getBoundingClientRect(); return y >= r.top && y < r.bottom && x >= r.left && x < r.right; });

  /* ---------- the panel ---------- */
  const ui = document.createElement('aside');
  ui.className = 'adj-ui'; ui.setAttribute('aria-label', 'Board adjustments');
  ui.innerHTML = `
  <header><h2>Board adjustments</h2><span class="st" id="adj-st">Starting…</span><button type="button" id="adj-min" title="Fold the panel" aria-label="Fold the panel">–</button></header>
  <section><div class="modes" role="group" aria-label="Tool">
    <button type="button" data-mode="play" title="Play the board as it presents (Q)">Play</button>
    <button type="button" data-mode="move" title="Pick, drag and resize (V)">Move</button>
    <button type="button" data-mode="note" title="Click to pin a note (N)">Note</button>
    <button type="button" data-mode="draw" title="Draw on the page (P)">Draw</button>
    <button type="button" data-mode="erase" title="Click a line to remove it (E)">Erase</button></div></section>
  <section><div class="page" id="adj-page"></div>
    <div class="row" style="margin-top:6px"><button type="button" id="adj-prev" aria-label="Previous sentence">‹</button><output id="adj-step"></output><button type="button" id="adj-next" aria-label="Next sentence">›</button><button type="button" id="adj-all" title="Jump to the last sentence so every piece of the page is on">All pieces</button></div></section>
  <section id="adj-sel"><h3>Selected</h3><div class="what" id="adj-what"></div>
    <div class="row"><label for="adj-x">Move</label><input type="number" id="adj-x" step="0.1" aria-label="Move right, in percent of the page width"><span class="unit">% →</span><input type="number" id="adj-y" step="0.1" aria-label="Move down, in percent of the page height"><span class="unit">% ↓</span></div>
    <div class="row"><label>Size</label><button type="button" id="adj-sdn" aria-label="Smaller">−</button><output id="adj-s"></output><button type="button" id="adj-sup" aria-label="Larger">+</button></div>
    <div class="row" id="adj-frow"><label>Font</label><button type="button" id="adj-fdn" aria-label="Smaller text">−</button><output id="adj-f"></output><button type="button" id="adj-fup" aria-label="Larger text">+</button></div>
    <div class="row"><button type="button" id="adj-reset">Put it back</button><button type="button" id="adj-up" title="Select the piece around it (Alt-click picks what is underneath)">Piece around it</button></div></section>
  <section id="adj-none"><p class="muted" style="margin:0">Move: click a text or a collage piece, then drag it, or use the arrow keys. Note: click the page to pin a note and type on it. Draw: sketch over the page.</p></section>
  <section id="adj-inkrow"><h3>Pencil</h3><div class="row" id="adj-sw"></div></section>
  <section><h3 id="adj-nh">Notes on this page</h3><ul class="notes" id="adj-notes"></ul>
    <div class="row" style="margin-top:6px"><button type="button" id="adj-clear">Clear this page</button><span class="muted" id="adj-count"></span></div></section>
  <section><div class="row"><button type="button" id="adj-undo">Undo</button><button type="button" id="adj-orig" aria-pressed="false" title="Hold O to compare">Show original</button><button type="button" id="adj-hide" aria-pressed="false">Hide marks</button></div>
    <div class="row"><button type="button" id="adj-copy">Copy all changes</button></div><textarea id="adj-out" class="hide" readonly aria-label="All changes as text"></textarea></section>
  <section class="keys"><details><summary>Keys</summary><kbd>V</kbd> move · <kbd>N</kbd> note · <kbd>P</kbd> draw · <kbd>E</kbd> erase · <kbd>Q</kbd> play · arrows nudge (<kbd>Shift</kbd> ×10) · <kbd>[</kbd> <kbd>]</kbd> size · <kbd>-</kbd> <kbd>=</kbd> font · <kbd>Esc</kbd> let go · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo · hold <kbd>O</kbd> original</details></section>`;
  document.body.appendChild(ui);
  const box = document.createElement('div'); box.className = 'adj-box'; box.innerHTML = '<span></span>'; document.body.appendChild(box);
  const hov = document.createElement('div'); hov.className = 'adj-hover'; document.body.appendChild(hov);
  let pen = INK[0][0];
  $('#adj-sw').innerHTML = INK.map(([c, n]) => `<button type="button" class="swatch" data-c="${c}" style="background:${c}" aria-label="${n}" title="${n}"></button>`).join('') + '<span class="muted">Ink stays on its page</span>';

  /* ---------- modes ---------- */
  let mode = 'move', sel = null, selSlide = null, selPin = null;
  function setMode(m) {
    mode = m;
    document.body.classList.toggle('adj-on', m !== 'play');
    ['note', 'draw', 'erase'].forEach(k => document.body.classList.toggle('adj-mode-' + k, m === k));
    $$('[data-mode]', ui).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    $$('svg.adj-ink').forEach(s => { s.classList.toggle('live', m === 'draw' || m === 'erase'); s.classList.toggle('erasing', m === 'erase'); });
    if (m !== 'move') select(null);
    panel();
  }
  $$('[data-mode]', ui).forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  function select(el, slide) {
    sel = el; selSlide = el ? slide || el.closest('section.slide') : null;
    if (el) { selPin = null; $$('.adj-pin.sel').forEach(p => p.classList.remove('sel')); }
    panel();
  }
  const adjOf = () => sel && selSlide ? (S[selSlide.id].adj[keyOf(sel)] || null) : null;
  function edit(fn) {
    if (!sel) return;
    const id = selSlide.id, k = keyOf(sel), a = Object.assign({ x: 0, y: 0, s: 1, f: 0 }, S[id].adj[k]);
    fn(a);
    a.x = r2(a.x); a.y = r2(a.y); a.s = r2(a.s); a.f = r2(a.f);
    if (!a.x && !a.y && a.s === 1 && !a.f) delete S[id].adj[k];
    else { a.l = label(sel); S[id].adj[k] = a; }
    render(id); changed(id);
  }
  const fontPx = el => parseFloat(getComputedStyle(el).fontSize) || 16;

  function panel() {
    const s = here(), i = SLIDES.indexOf(s), n = $$('aside.notes p', s).length, k = (window.BOARD && BOARD.step.get(s)) || 0;
    $('#adj-page').textContent = `Page ${i + 1} · ${s.dataset.title || s.id}`;
    $('#adj-step').textContent = n ? `sentence ${k + 1} of ${n}` : 'no sentences';
    const a = adjOf();
    $('#adj-sel').classList.toggle('hide', !sel); $('#adj-none').classList.toggle('hide', !!sel || mode === 'draw');
    $('#adj-inkrow').classList.toggle('hide', mode !== 'draw');
    $$('.swatch', ui).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === pen)));
    if (sel) {
      $('#adj-what').textContent = label(sel);
      if (document.activeElement !== $('#adj-x')) $('#adj-x').value = a ? a.x : 0;
      if (document.activeElement !== $('#adj-y')) $('#adj-y').value = a ? a.y : 0;
      $('#adj-s').textContent = Math.round((a && a.s != null ? a.s : 1) * 100) + '%';
      $('#adj-frow').classList.toggle('hide', !texty(sel));
      if (texty(sel)) { const px = fontPx(sel), base = a && a.o ? a.o * innerWidth / 100 : px; $('#adj-f').textContent = `${Math.round(px * 1600 / innerWidth)} px${a && a.f ? ` (${Math.round(px / base * 100)}%)` : ''}`; }
    }
    const st = S[s.id];
    $('#adj-notes').innerHTML = st.pins.length ? '' : '<li class="muted">No notes on this page yet.</li>';
    st.pins.forEach((q, n2) => { const li = document.createElement('li'); li.innerHTML = '<b></b><span></span><button type="button" aria-label="Remove note">×</button>'; li.querySelector('b').textContent = n2 + 1; li.querySelector('span').textContent = q.t || '(empty)'; li.addEventListener('click', e => { if (e.target.closest('button')) { remember(s.id); st.pins.splice(n2, 1); render(s.id); changed(s.id); return; } const c = $(`.adj-pin[data-id="${q.id}"] .card`, s); if (c) c.focus(); }); $('#adj-notes').appendChild(li); });
    const total = Object.values(S).reduce((t, v) => t + Object.keys(v.adj).length + v.pins.length + v.ink.length, 0);
    const mine = Object.keys(st.adj).length + st.pins.length + st.ink.length;
    $('#adj-count').textContent = `${mine} here · ${total} on the board`;
  }

  /* ---------- the selection outline follows the piece ---------- */
  (function follow() {
    if (sel && document.contains(sel)) { const r = sel.getBoundingClientRect(); Object.assign(box.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); box.firstChild.textContent = label(sel); }
    else box.style.display = 'none';
    requestAnimationFrame(follow);
  })();

  /* ---------- picking ---------- */
  let stackAt = null, stackI = 0;
  function candidates(x, y, slide) {
    const out = [];
    document.elementsFromPoint(x, y).forEach(e => {
      if (e.closest('.adj-ui, .adj-pins, svg.adj-ink, aside.notes') || !slide.contains(e) || e === slide) return;
      let c = e.closest(SEL);
      if (c && c.closest('.bubble') && !c.matches('.bubble')) c = c.closest('.bubble');
      if (c && slide.contains(c) && c !== slide && !out.includes(c)) out.push(c);
    });
    return out;
  }
  addEventListener('pointermove', e => {
    if (mode !== 'move' || drag) { hov.style.display = 'none'; return; }
    const slide = slideAt(e.clientX, e.clientY);
    if (!slide || e.target.closest('.adj-ui')) { hov.style.display = 'none'; return; }
    const c = candidates(e.clientX, e.clientY, slide)[0];
    if (!c || c === sel) { hov.style.display = 'none'; return; }
    const r = c.getBoundingClientRect(); Object.assign(hov.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  }, true);

  /* ---------- pointer: move, note, draw, erase ---------- */
  let drag = null, stroke = null, focusNext = null;
  const pct = (slide, x, y) => { const r = slide.getBoundingClientRect(); return [r2((x - r.left) / r.width * 100), r2((y - r.top) / r.height * 100)]; };
  addEventListener('pointerdown', e => {
    if (mode === 'play' || e.button !== 0 || e.target.closest('.adj-ui')) return;
    const slide = slideAt(e.clientX, e.clientY); if (!slide) return;
    const pin = e.target.closest('.adj-pin');
    if (pin) {
      if (e.target.closest('.card')) return;                       // typing on the note
      e.preventDefault(); e.stopPropagation();
      const id = slide.id, q = S[id].pins.find(p => p.id === pin.dataset.id); if (!q) return;
      selPin = q.id; sel = null; render(id);
      remember(id); drag = { pin: q, id, sx: e.clientX, sy: e.clientY, x0: q.x, y0: q.y, slide, moved: false };
      return;
    }
    if (mode === 'note') {
      e.preventDefault(); e.stopPropagation();
      const [x, y] = pct(slide, e.clientX, e.clientY), id = slide.id, q = { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), x, y, t: '' };
      remember(id); S[id].pins.push(q); render(id); changed(id);
      focusNext = $(`.adj-pin[data-id="${q.id}"] .card`, slide);   // focused once the click is over
      return;
    }
    if (mode === 'draw') {
      e.preventDefault(); e.stopPropagation();
      const { ink } = layers(slide), r = slide.getBoundingClientRect();
      const P = (cx, cy) => [Math.round((cx - r.left) / r.width * 1600), Math.round((cy - r.top) / r.height * 900)];
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('stroke', pen); p.setAttribute('stroke-width', '3'); ink.appendChild(p);
      const a = P(e.clientX, e.clientY); stroke = { slide, P, p, pts: [a], last: a };
      p.setAttribute('d', `M${a[0]} ${a[1]}`);
      return;
    }
    if (mode === 'erase') {
      const path = e.target.closest('svg.adj-ink path');
      if (path) { e.preventDefault(); e.stopPropagation(); const id = slide.id; remember(id); S[id].ink.splice(+path.dataset.i, 1); render(id); changed(id); }
      return;
    }
    // move
    e.preventDefault(); e.stopPropagation();
    const list = candidates(e.clientX, e.clientY, slide);
    if (!list.length) { select(null); return; }
    const same = stackAt && Math.abs(stackAt[0] - e.clientX) < 4 && Math.abs(stackAt[1] - e.clientY) < 4;
    stackI = e.altKey ? (same ? (stackI + 1) % list.length : 1 % list.length) : (list.includes(sel) ? list.indexOf(sel) : 0);
    stackAt = [e.clientX, e.clientY];
    select(list[stackI], slide);
    const a = adjOf() || { x: 0, y: 0 };
    drag = { el: sel, id: slide.id, sx: e.clientX, sy: e.clientY, x0: a.x || 0, y0: a.y || 0, moved: false };
  }, true);
  addEventListener('pointermove', e => {
    if (stroke) {
      const a = stroke.P(e.clientX, e.clientY);
      if (Math.hypot(a[0] - stroke.last[0], a[1] - stroke.last[1]) < 3) return;
      stroke.pts.push(a); stroke.last = a;
      stroke.p.setAttribute('d', 'M' + stroke.pts.map(q => q.join(' ')).join('L'));
      return;
    }
    if (!drag) return;
    let dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (!drag.moved) { drag.moved = true; if (!drag.pin) remember(drag.id); }
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    if (drag.pin) { const r = drag.slide.getBoundingClientRect(); drag.pin.x = r2(drag.x0 + dx / r.width * 100); drag.pin.y = r2(drag.y0 + dy / r.height * 100); render(drag.id); return; }
    edit(a => { a.x = drag.x0 + dx / innerWidth * 100; a.y = drag.y0 + dy / innerHeight * 100; });
  }, true);
  addEventListener('pointerup', () => {
    if (focusNext) { const c = focusNext; focusNext = null; setTimeout(() => { c.focus(); const rg = document.createRange(); rg.selectNodeContents(c); rg.collapse(false); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(rg); }, 0); }
    if (stroke) {
      const id = stroke.slide.id;
      if (stroke.pts.length > 1) { remember(id); S[id].ink.push({ c: pen, w: 3, d: 'M' + stroke.pts.map(q => q.join(' ')).join('L') }); changed(id); }
      stroke = null; render(id); return;
    }
    if (drag) { if (drag.pin && drag.moved) changed(drag.id); else if (drag.pin) undos.pop(); drag = null; }
  }, true);
  addEventListener('click', e => { if (mode !== 'play' && !e.target.closest('.adj-ui') && e.target.closest('section.slide') && !e.target.closest('.adj-pin .card')) { e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener('dragstart', e => { if (mode !== 'play') e.preventDefault(); }, true);
  document.addEventListener('input', e => {
    const card = e.target.closest && e.target.closest('.adj-pin .card'); if (!card) return;
    const slide = card.closest('section.slide'), id = slide.id, q = S[id].pins.find(p => p.id === card.parentElement.dataset.id);
    if (q) { q.t = card.textContent.slice(0, 2000); changed(id); panel(); }
  });

  /* ---------- panel controls ---------- */
  const nudgeTo = () => { const x = parseFloat($('#adj-x').value) || 0, y = parseFloat($('#adj-y').value) || 0; remember(selSlide.id); edit(a => { a.x = x; a.y = y; }); };
  $('#adj-x').addEventListener('change', nudgeTo); $('#adj-y').addEventListener('change', nudgeTo);
  const size = d => { if (!sel) return; remember(selSlide.id); edit(a => { a.s = Math.max(0.2, Math.min(4, (a.s || 1) + d)); }); };
  const font = d => {
    if (!sel || !texty(sel)) return; remember(selSlide.id);
    const px = fontPx(sel);
    edit(a => { if (!a.o) a.o = r2(px / innerWidth * 100); a.f = Math.max(0.4, px * (1 + d) / innerWidth * 100); if (Math.abs(a.f - a.o) < 0.01) a.f = 0; });
    const k = keyOf(sel), a = S[selSlide.id].adj[k]; if (a && !a.f) { delete a.o; if (!a.x && !a.y && a.s === 1) delete S[selSlide.id].adj[k]; render(selSlide.id); changed(selSlide.id); }
  };
  $('#adj-sdn').addEventListener('click', () => size(-0.05)); $('#adj-sup').addEventListener('click', () => size(0.05));
  $('#adj-fdn').addEventListener('click', () => font(-0.05)); $('#adj-fup').addEventListener('click', () => font(0.05));
  $('#adj-reset').addEventListener('click', () => { if (!sel) return; const id = selSlide.id; remember(id); delete S[id].adj[keyOf(sel)]; render(id); changed(id); });
  $('#adj-up').addEventListener('click', () => { if (!sel) return; const p = sel.parentElement && sel.parentElement.closest(SEL); if (p && selSlide.contains(p) && p !== selSlide) select(p, selSlide); });
  $('#adj-prev').addEventListener('click', () => { window.BOARD && BOARD.prev(); setTimeout(panel, 50); });
  $('#adj-next').addEventListener('click', () => { window.BOARD && BOARD.next(); setTimeout(panel, 50); });
  $('#adj-all').addEventListener('click', () => { const s = here(), n = $$('aside.notes p', s).length; if (window.BOARD) BOARD.go(SLIDES.indexOf(s), Math.max(0, n - 1)); setTimeout(panel, 80); });
  $('#adj-sw').addEventListener('click', e => { const b = e.target.closest('.swatch'); if (b) { pen = b.dataset.c; panel(); } });
  $('#adj-clear').addEventListener('click', e => {
    const b = e.currentTarget, s = here();
    if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Click again to clear'; setTimeout(() => { b.dataset.armed = ''; b.textContent = 'Clear this page'; }, 3000); return; }
    b.dataset.armed = ''; b.textContent = 'Clear this page'; remember(s.id); S[s.id] = blank(); render(s.id); changed(s.id); select(null);
  });
  $('#adj-undo').addEventListener('click', undo);
  $('#adj-orig').addEventListener('click', () => showOriginal(!original));
  $('#adj-hide').addEventListener('click', e => { const on = !document.body.classList.contains('adj-hide-marks'); document.body.classList.toggle('adj-hide-marks', on); e.currentTarget.setAttribute('aria-pressed', String(on)); });
  function exportText() {
    const out = {};
    SLIDES.forEach((s, i) => { const v = S[s.id]; if (Object.keys(v.adj).length || v.pins.length || v.ink.length) out[s.id] = { page: i + 1, title: s.dataset.title || '', moves: v.adj, notes: v.pins.map((q, n) => ({ n: n + 1, x: q.x, y: q.y, text: q.t })), ink_lines: v.ink.length }; });
    return JSON.stringify(out, null, 1);
  }
  $('#adj-copy').addEventListener('click', async () => {
    const t = exportText(), ta = $('#adj-out'); ta.value = t; ta.classList.remove('hide');
    try { await navigator.clipboard.writeText(t); $('#adj-copy').textContent = 'Copied'; } catch (e) { ta.select(); $('#adj-copy').textContent = 'Select the text below and copy'; }
    setTimeout(() => { $('#adj-copy').textContent = 'Copy all changes'; }, 2500);
  });
  $('#adj-min').addEventListener('click', () => { ui.classList.toggle('min'); $('#adj-min').textContent = ui.classList.contains('min') ? '+' : '–'; });
  // drag the panel by its header
  $('header', ui).addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const r = ui.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    ui.style.right = 'auto'; ui.style.left = r.left + 'px';
    const mv = ev => { ui.style.left = Math.max(0, Math.min(innerWidth - 80, ev.clientX - sx)) + 'px'; ui.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - sy)) + 'px'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });

  /* ---------- keys: the editor's own come first, the board keeps the rest ---------- */
  addEventListener('keydown', e => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) { if (e.key === 'Escape') t.blur(); e.stopImmediatePropagation(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); e.stopImmediatePropagation(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, mk = { v: 'move', V: 'move', n: 'note', N: 'note', p: 'draw', P: 'draw', e: 'erase', E: 'erase', q: 'play', Q: 'play' }[k];
    if (mk) { e.stopImmediatePropagation(); setMode(mk); return; }
    if ((k === 'o' || k === 'O') && !e.repeat) { e.stopImmediatePropagation(); showOriginal(true); return; }
    if (k === 'Escape' && (sel || selPin)) { e.stopImmediatePropagation(); select(null); selPin = null; SLIDES.forEach(s => render(s.id)); return; }
    if (selPin && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); const s = SLIDES.find(x => S[x.id].pins.some(p => p.id === selPin)); if (s) { remember(s.id); S[s.id].pins = S[s.id].pins.filter(p => p.id !== selPin); selPin = null; render(s.id); changed(s.id); } return; }
    if (!sel) { setTimeout(panel, 60); return; }
    const step = e.shiftKey ? 1 : 0.1, arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
    if (arrows) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) remember(selSlide.id); edit(a => { a.x += arrows[0]; a.y += arrows[1] * innerWidth / innerHeight; }); return; }
    if (k === '[' || k === ']') { e.preventDefault(); e.stopImmediatePropagation(); size(k === ']' ? 0.05 : -0.05); return; }
    if (k === '-' || k === '=' || k === '+') { e.preventDefault(); e.stopImmediatePropagation(); font(k === '-' ? -0.05 : 0.05); return; }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); $('#adj-reset').click(); return; }
    if (k === ' ' || k === 'PageDown' || k === 'PageUp') { select(null); }
  }, true);
  addEventListener('keyup', e => { if ((e.key === 'o' || e.key === 'O') && original && !(e.target && e.target.isContentEditable)) showOriginal(false); }, true);

  /* ---------- keep the panel in step with the board ---------- */
  let lastHere = null;
  addEventListener('scroll', () => { const s = here(); if (s !== lastHere) { lastHere = s; if (sel && selSlide !== s) select(null); panel(); } }, { passive: true });
  SLIDES.forEach(s => layers(s));
  setMode('move');
  boot();
  window.ADJUST = { S, exportText, setMode };
}
