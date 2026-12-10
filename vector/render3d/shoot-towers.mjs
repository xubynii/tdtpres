// node shoot-towers.mjs <outDir> [W H s]  -> <outDir>/tower-T*-NN.png, one per tower, same scale and baseline
import { chromium } from 'file:///C:/Users/sinnie/OneDrive/Desktop/tower-design-toolkit/node_modules/playwright/index.mjs';
import fs from 'fs';
const [out, W = '360', H = '760', s = '0.5'] = process.argv.slice(2);
const list = JSON.parse(fs.readFileSync('C:/Users/sinnie/OneDrive/Desktop/tdt-board/models/towers.json', 'utf8'));
const hmax = Math.max(...list.map(t => t.h));
const browser = await chromium.launch({ executablePath: 'C:/Users/sinnie/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe', args: ['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.goto('file:///C:/Users/sinnie/OneDrive/Desktop/tdt-board/vector/render3d/render-many.html');
await page.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
const res = await page.evaluate(([n, W, H, s, hm]) => window.renderAll(n, W, H, s, hm), [list.map(t => t.name), +W, +H, +s, hmax]);
fs.mkdirSync(out, { recursive: true });
for (const r of res) fs.writeFileSync(`${out}/${r.name}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
console.log(errs.length ? errs.join('\n') : `ok ${res.length} towers, hmax ${hmax}`);
await browser.close();
