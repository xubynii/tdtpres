import { chromium } from 'file:///C:/Users/sinnie/OneDrive/Desktop/tower-design-toolkit/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path';
const [out, ...names] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const IMG = 'file:///C:/Users/sinnie/OneDrive/Desktop/tdt-board/images/';
const br = await chromium.launch({ executablePath: 'C:/Users/sinnie/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe' });
const pg = await br.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 1 });
for (const n of names) {
  const png = fs.existsSync(`C:/Users/sinnie/OneDrive/Desktop/tdt-board/images/${n}.png`) ? `${n}.png` : `${n}.jpg`;
  const html = path.join(out, `_${n}.html`);
  fs.writeFileSync(html, `<body style="margin:0;background:#f6f5f2;display:flex;gap:20px;padding:10px;align-items:flex-start">
    <figure style="margin:0"><img id=a style="height:900px"><figcaption>PNG</figcaption></figure>
    <figure style="margin:0"><img id=b style="height:900px"><figcaption>SVG</figcaption></figure></body>`);
  const t0 = Date.now();
  await pg.goto('file:///' + html.split('\\').join('/'));
  const r = await pg.evaluate(async ([p, s]) => {
    const load = (id, src) => new Promise(res => { const i = document.getElementById(id); i.onload = () => res('ok ' + i.naturalWidth + 'x' + i.naturalHeight); i.onerror = e => res('ERR'); i.src = src; });
    return Promise.all([load('a', p), load('b', s)]);
  }, [IMG + png, IMG + 'svg/' + n + '.svg']);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(out, `${n}.png`) });
  console.log(n, 'ms', Date.now() - t0, JSON.stringify(r));
}
await br.close();
