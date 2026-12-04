"""v16: board.js hands over the hand to js/hands.js; index.html gets the gestures; css gets the hands layer."""
import re
ROOT = r'C:\Users\sinnie\OneDrive\Desktop\tdt-board'
def rd(p): return open(ROOT + '\\' + p, encoding='utf-8').read()
def wr(p, s): open(ROOT + '\\' + p, 'w', encoding='utf-8', newline='').write(s)
def rep(s, old, new, n=1):
    assert s.count(old) == n, (s.count(old), old[:80]); return s.replace(old, new)

# ---------- board.js ----------
b = rd('js/board.js')
a = b.index('  /* ---------- the hand: a halftone cut-out'); z = b.index('  /* ---------- where we are ---------- */')
b = b[:a] + '''  /* ---------- the hands live in js/hands.js; here only the button, the key and the cut-outs' boil ---------- */
  const HANDS = window.HANDS, btnHand = $('#btn-hand');
  const BOIL = [[0, 0, 0], [1.2, -0.8, 0.7], [-0.9, 1, -0.6]];
  let boilTick = 0;
  function setHand(on) { if (HANDS) HANDS.setOff(!on); if (btnHand) btnHand.setAttribute('aria-pressed', String(on)); }
  if (btnHand) btnHand.addEventListener('click', () => setHand(HANDS ? HANDS.off : false));
  addEventListener('resize', () => { if (HANDS) HANDS.resize(); });
  if (!reduce) setInterval(() => {
    if (document.hidden) return;
    boilTick++;
    $$('.cut', slides[cur]).forEach((c, n) => { const b = BOIL[(boilTick + n) % 3]; c.style.translate = `calc(var(--ax, 0px) + ${b[0]}px) calc(var(--ay, 0px) + ${b[1]}px)`; c.style.rotate = `${(b[2] * 0.5).toFixed(2)}deg`; });
  }, 250);

''' + b[z:]
b = rep(b, "      t.from(ws, { autoAlpha: 0, y: 26, stagger: Math.min(0.055, 2.4 / ws.length), duration: 0.6, clearProps: CLEAR }, 0.1);   // a long quote still arrives within ~3 s",
        "      if ((s.dataset.gesture || '').split(' ').includes('write') && !reduce) ws.forEach(w => w.classList.add('ink'));   // the pen inks these words as it passes (hands.js)\n      else t.from(ws, { autoAlpha: 0, y: 26, stagger: Math.min(0.055, 2.4 / ws.length), duration: 0.6, clearProps: CLEAR }, 0.1);   // a long quote still arrives within ~3 s")
b = rep(b, "      if (want && slide === slides[cur]) pop(e);",
        "      if (want && slide === slides[cur]) { if (!(e.dataset.carry != null && window.HANDS && window.HANDS.carry(e, slide))) pop(e); }   // carried in by a hand, or put down")
b = rep(b, "    if (slide === slides[cur]) { script(); chapters(); point(); }",
        "    if (slide === slides[cur]) { script(); chapters(); if (window.HANDS) window.HANDS.step(slide, k); }")
b = rep(b, "      if (slide === slides[0]) pull();", "      if (slide === slides[0] && window.HANDS) window.HANDS.title(slide);")
b = rep(b, "    else if (k === 'h' || k === 'H') setHand(H.off);", "    else if (k === 'h' || k === 'H') setHand(HANDS ? HANDS.off : false);")
b = rep(b, "  window.BOARD = { go, next, prev, step, slides, played, intros, loops };",
        "  window.BOARD = { go, next, prev, step, slides, played, intros, loops, cur: () => cur };\n  if (HANDS) HANDS.setup(window.BOARD);")
assert 'pullT' not in b and 'function point' not in b
wr('js/board.js', b)

# ---------- index.html ----------
h = rd('index.html')
h = rep(h, '<script src="js/board.js"></script>', '<script src="js/hands.js"></script>\n<script src="js/board.js"></script>')
h = rep(h, '<img id="hand" src="images/c-hand.png" alt="" aria-hidden="true">\n', '')
# the quotation is written as it appears
h = rep(h, '<section class="slide quote rossi collage" id="s01b"', '<section class="slide quote rossi collage" id="s01b" data-gesture="write"')
h = rep(h, '<figure class="plate bare float skyline" data-enter="2" data-focus="2 3" data-hand="2:no;3:50 30">', '<figure class="plate bare float skyline" data-enter="2" data-focus="2 3" data-hand="2:no;3:50 30" data-carry="palm" data-tone="">')
# s02: the tower and the designer are carried in; the steps strip is handed up
h = rep(h, 'alt="Vancouver Commons, our competition tower: a twisting tower with two gold belts and a green ribbon." data-enter="2" data-focus="2"', 'alt="Vancouver Commons, our competition tower: a twisting tower with two gold belts and a green ribbon." data-enter="2" data-focus="2" data-carry="pinch" data-tone="blue"')
h = rep(h, 'alt="A designer stands beside her, thinking, a tablet in one hand." data-enter="2" data-focus="2"', 'alt="A designer stands beside her, thinking, a tablet in one hand." data-enter="2" data-focus="2" data-carry="pinch" data-tone="designer"')
h = rep(h, '<div class="pictos" data-enter="3" data-focus="3" data-hand="3:97 30"', '<div class="pictos" data-enter="3" data-focus="3" data-hand="3:97 30" data-carry="palm" data-tone=""')
# the survey columns are presented on an open palm
h = rep(h, '<div class="nums survey" data-enter="3" data-focus="3">', '<div class="nums survey" data-enter="3" data-focus="3" data-carry="palm" data-tone="green">', 2)
h = rep(h, '<div class="nums survey" data-enter="4" data-focus="4">', '<div class="nums survey" data-enter="4" data-focus="4" data-carry="palm" data-tone="green">', 2)
# cut-out people who arrive on a sentence are carried in
h = rep(h, 'alt="A woman balances rolled drawings under one arm and an open laptop on the other hand." data-enter="1" data-focus="1 2"', 'alt="A woman balances rolled drawings under one arm and an open laptop on the other hand." data-enter="1" data-focus="1 2" data-carry="pinch" data-tone="violet"')
h = rep(h, 'alt="A woman runs with a folder of papers, sheets flying out behind her." data-enter="2" data-focus="2" data-hand="no"', 'alt="A woman runs with a folder of papers, sheets flying out behind her." data-enter="2" data-focus="2" data-hand="no" data-carry="pinch" data-tone="blue"')
h = rep(h, 'alt="An older man shrugs with empty hands." data-enter="2" data-focus="2 3" data-hand="no"', 'alt="An older man shrugs with empty hands." data-enter="2" data-focus="2 3" data-hand="no" data-carry="pinch" data-tone="mina"')
h = rep(h, 'alt="A family seen from behind; the woman points into the distance, a child sits on the man\'s shoulders." data-enter="1" data-focus="1" data-hand="no"', 'alt="A family seen from behind; the woman points into the distance, a child sits on the man\'s shoulders." data-enter="1" data-focus="1" data-hand="no" data-carry="pinch" data-tone="blue"')
# s10: the interface plate is handed in
h = rep(h, '<figure class="plate float" data-enter="1" data-focus="1 2" data-hand="1:62 28;2:no"', '<figure class="plate float" data-enter="1" data-focus="1 2" data-hand="1:62 28;2:no" data-carry="palm" data-tone="designer"')
# s13: three users bring cards to the library on the last sentence
h = rep(h, '<section class="slide" id="s13" data-time="30"', '<section class="slide" id="s13" data-time="30" data-gesture="contribute:3"')
# s26: each voice is carried in by its own hand, in turn
h = rep(h, '<figure class="voice" data-focus="1"><blockquote class="bubble"><b>A resident</b>', '<figure class="voice" data-enter="1" data-focus="1" data-carry="pinch" data-tone="mina"><blockquote class="bubble"><b>A resident</b>')
h = rep(h, '<figure class="voice" data-focus="2"><blockquote class="bubble"><b>A designer</b>', '<figure class="voice" data-enter="2" data-focus="2" data-carry="pinch" data-tone="designer"><blockquote class="bubble"><b>A designer</b>')
h = rep(h, '<figure class="voice" data-focus="3"><blockquote class="bubble"><b>A specialist</b>', '<figure class="voice" data-enter="3" data-focus="3" data-carry="pinch" data-tone="blue"><blockquote class="bubble"><b>A specialist</b>')
h = rep(h, '<figure class="voice" data-focus="4"><blockquote class="bubble"><b>Everyone</b>', '<figure class="voice" data-enter="4" data-focus="4" data-carry="pinch" data-tone="green"><blockquote class="bubble"><b>Everyone</b>')
# s14 and the demo pages: the finger taps the screen and the step numbers (the old hand cut-out goes)
h = rep(h, '  <img class="cut" src="images/h-tap.png" alt="A hand reaches in and taps the screen." data-enter="1" data-focus="1" data-hand="no" style="--h: min(30vh, 16vw); right: 7vw; bottom: 9vh">\n', '')
h = rep(h, '<div class="frame" style="--ar: 2400 / 1543; --a: 23.3%; --b: 74.8%">', '<div class="frame" data-gesture="tap" style="--ar: 2400 / 1543; --a: 23.3%; --b: 74.8%">')
h = rep(h, '<p class="src" style="margin-right: 10vw">The hand is a machine-generated image. The Tower Design Toolkit as drawn on Board 1', '<p class="src" style="margin-right: 10vw">The Tower Design Toolkit as drawn on Board 1')
h = rep(h, '<ol class="demo" style="grid-template-columns: repeat(6, minmax(0, 1fr)); padding: 0; inset: 34px 0 auto 0; gap: 2vw; --demo-fs: clamp(.9rem, 1.1vw, 1.25rem)">', '<ol class="demo" data-gesture="tap" style="grid-template-columns: repeat(6, minmax(0, 1fr)); padding: 0; inset: 34px 0 auto 0; gap: 2vw; --demo-fs: clamp(.9rem, 1.1vw, 1.25rem)">', 5)
# s18: the pinch lifts a tower out of the matrix (the old hand cut-out goes)
h = rep(h, '  <img class="cut" src="images/h-pinch.png" alt="A hand lifts one paper tower out of the matrix." data-enter="1" data-hand="no" style="--h: min(46vh, 22vw); right: 2vw; bottom: 9vh">\n', '')
h = rep(h, '<section class="slide" id="s18" data-time="15"', '<section class="slide" id="s18" data-time="15" data-gesture="lift"')
h = rep(h, '<p class="src" style="margin-right: 12vw">The hand is a machine-generated image. Tower massing languages', '<p class="src" style="margin-right: 12vw">Tower massing languages')
# s19: three users place their towers in turn
h = rep(h, '<figure class="plate" data-focus="1" style="--mh: 46vh"><img src="images/b2-a-tower.png"', '<figure class="plate" data-enter="1" data-focus="1" data-carry="pinch" data-tone="designer" style="--mh: 46vh"><img src="images/b2-a-tower.png"')
h = rep(h, '<figure class="plate" data-focus="2" style="--mh: 46vh"><img src="images/b2-b-tower.png"', '<figure class="plate" data-enter="2" data-focus="2" data-carry="pinch" data-tone="blue" style="--mh: 46vh"><img src="images/b2-b-tower.png"')
h = rep(h, '<figure class="plate" data-focus="3" style="--mh: 46vh"><img src="images/b2-c-tower.png"', '<figure class="plate" data-enter="3" data-focus="3" data-carry="pinch" data-tone="violet" style="--mh: 46vh"><img src="images/b2-c-tower.png"')
# s24: the finger taps the checks; s30: the code
h = rep(h, '<ul class="checks">', '<ul class="checks" data-gesture="tap">')
h = rep(h, '<div class="ask solo">', '<div class="ask solo" data-gesture="tap">')
# the hands on the sources page
h = rep(h, '<p><em>Design Workflow Survey.</em>', '<p><em>The hands.</em> Machine-generated photographs of hands (pen, pinch, open palm, finger, card), cut out and screened; the coloured edges mark different users, as on the persona cut-outs.</p>\n    <p><em>Design Workflow Survey.</em>')
wr('index.html', h)

# ---------- css ----------
c = rd('css/board.css')
c = rep(c, "#hand { position: fixed; left: 0; top: 0; z-index: 30; width: clamp(170px, 15vw, 330px); height: auto; transform-origin: 0.4% 14.6%; pointer-events: none; user-select: none; visibility: hidden; filter: drop-shadow(4px 6px 0 rgba(31, 35, 40, .13)); will-change: transform; }\n#hand.on { visibility: visible; }",
        "#hands { position: fixed; inset: 0; z-index: 30; pointer-events: none; overflow: visible; }\n#hands .hand { position: absolute; left: 0; top: 0; height: auto; visibility: hidden; user-select: none; filter: drop-shadow(4px 6px 0 rgba(31, 35, 40, .13)); will-change: transform; }\n#hands .hand.on { visibility: visible; }\n#hands .hand img { display: block; width: 100%; height: auto; }\n.w.ink { opacity: 0; }")
c = rep(c, "  .slide > .cut, .cutset, .lay > .cut, #hand { display: none; }", "  .slide > .cut, .cutset, .lay > .cut, #hands { display: none; }")
c = rep(c, "  .controls, .script, .timebar, .help, .chapters, #hand { display: none !important; }", "  .controls, .script, .timebar, .help, .chapters, #hands { display: none !important; }")
wr('css/board.css', c)
print('ok')
