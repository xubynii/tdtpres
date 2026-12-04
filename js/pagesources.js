/* Sources by page: each page's source line is kept in the page (hidden there) and gathered here,
   on a last, not-presented page, so every claim still has its source. Runs before board.js counts the pages. */
(() => {
  const slides = [...document.querySelectorAll('section.slide')];
  const items = slides.map((s, i) => ({ s, i, src: s.querySelector('.foot .src') })).filter(o => o.src && o.src.textContent.trim());
  if (!items.length) return;
  const sec = document.createElement('section');
  sec.className = 'slide refs-slide'; sec.id = 's32'; sec.dataset.time = '0'; sec.dataset.title = 'Sources by page'; sec.dataset.chapter = '';
  sec.innerHTML = '<header class="refs-head"><h2>Sources by page</h2><p>Not presented</p></header><div class="refs"></div><aside class="notes"><p>Not presented.</p></aside>';
  const list = sec.querySelector('.refs');
  items.forEach(({ s, i, src }) => {
    const p = document.createElement('p');
    const em = document.createElement('em'); em.textContent = `${i + 1} ${s.dataset.title || ''}. `;
    p.appendChild(em);
    p.insertAdjacentHTML('beforeend', src.innerHTML);   // the board's own text, written by the authors
    list.appendChild(p);
  });
  slides[slides.length - 1].after(sec);
})();
