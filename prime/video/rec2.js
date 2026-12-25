const { chromium } = require('/opt/playwright/node_modules/playwright');
(async () => { const b = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const c = await b.newContext({ viewport: { width: 720, height: 1280 }, recordVideo: { dir: '/tmp/vrec2', size: { width: 720, height: 1280 } } });
const t0 = Date.now(); const p = await c.newPage(); await p.goto('file:///home/user/prime/video/anubis_how2.html'); await p.waitForTimeout(1500);
const off = (Date.now() - t0) / 1000; await p.evaluate(() => window.go());
await p.waitForFunction(() => window.done === 1, null, { timeout: 400000, polling: 1000 });
const v = await p.video().path(); await c.close(); await b.close();
require('fs').writeFileSync('/tmp/vrec2/meta.json', JSON.stringify({ off, v })); console.log('ok', off, v); })();
