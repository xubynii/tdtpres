// node shoot3d.mjs <model> <out.png> [w h az el thr]
import { chromium } from 'file:///C:/Users/sinnie/OneDrive/Desktop/tower-design-toolkit/node_modules/playwright/index.mjs';
const [m, out, w = "1600", h = "1200", az = "225", el = "30", thr = "25", sc = ""] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Users/sinnie/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe', args: ['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', x => { if (x.type() === 'error') errs.push('console: ' + x.text()); });
const base = 'file:///C:/Users/sinnie/OneDrive/Desktop/tdt-board/models/';
await page.goto(`file:///C:/Users/sinnie/AppData/Local/Temp/claude/s/014622767119/scratchpad/render3d/render.html?m=${m}&w=${w}&h=${h}&az=${az}&el=${el}&thr=${thr}${sc ? "&s=" + sc : ""}&base=${encodeURIComponent(base)}`);
await page.waitForFunction(() => document.title === 'done', null, { timeout: 120000 });
await page.screenshot({ path: out, omitBackground: true });
console.log(errs.length ? errs.join('\n') : 'ok ' + out);
await browser.close();
