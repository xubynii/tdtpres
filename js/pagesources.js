/* Sources by page: each page's source line is kept in the page (hidden there) and gathered here,
   on the last, not-presented pages, so every claim still has its source. Runs before board.js counts the pages.
   19 Dec 2026: the list had outgrown one page (entries past the fourth column ran off the right edge),
   so it is split, by length, over as many pages as this window needs. */
(() => {
  const slides = [...document.querySelectorAll('section.slide')];
  const items = slides.map((s, i) => ({ s, i, src: s.querySelector('.foot .src') })).filter(o => o.src && o.src.textContent.trim());
  if (!items.length) return;
  let last = slides[slides.length - 1];
  const page = k => {
    const sec = document.createElement('section');
    sec.className = 'slide refs-slide by-page'; sec.id = k ? `s32-${k + 1}` : 's32'; sec.dataset.time = '0'; sec.dataset.chapter = '';
    sec.dataset.title = 'Sources by page';
    sec.innerHTML = '<header class="refs-head"><h2>Sources by page</h2><p>Not presented</p></header><div class="refs"></div><aside class="notes"><p>Not presented.</p></aside>';
    last.after(sec); last = sec;
    return sec;
  };
  /* How much one page holds: the list's box on the first page, counted in characters of its type size.
     0.62 keeps room for the entries that will not break across a column. On a narrow screen the list is one
     flowing column with no fixed height, and a fixed length is used. */
  const first = page(0), box = first.querySelector('.refs'), cs = getComputedStyle(box);
  box.style.height = '100%';
  const W = box.clientWidth, H = box.clientHeight, fs = parseFloat(cs.fontSize) || 11;
  box.style.height = '';
  const BUDGET = cs.columnCount === '1' || !(W > 0 && H > 0) ? 4500 : Math.max(1200, 0.62 * W * H / (fs * fs));
  const len = o => (o.s.dataset.title || '').length + o.src.textContent.trim().length;
  const total = items.reduce((n, o) => n + len(o), 0);
  const pages = Math.max(1, Math.ceil(total / BUDGET));
  const groups = Array.from({ length: pages }, () => []);
  let run = 0;
  items.forEach(o => {   // an entry goes to the page its middle falls on: the pages come out about equal, in order
    groups[Math.min(pages - 1, Math.floor((run + len(o) / 2) / (total / pages)))].push(o);
    run += len(o);
  });
  groups.filter(g => g.length).forEach((g, k, all) => {
    const sec = k ? page(k) : first;
    if (all.length > 1) {
      sec.dataset.title = `Sources by page (${k + 1} of ${all.length})`;
      sec.querySelector('.refs-head p').textContent = `Not presented · pages ${g[0].i + 1} to ${g[g.length - 1].i + 1}`;
    }
    const list = sec.querySelector('.refs');
    g.forEach(({ s, i, src }) => {
      const p = document.createElement('p');
      const em = document.createElement('em'); em.textContent = `${i + 1} ${s.dataset.title || ''}. `;
      p.appendChild(em);
      p.insertAdjacentHTML('beforeend', src.innerHTML);   // the board's own text, written by the authors
      list.appendChild(p);
    });
  });
})();
