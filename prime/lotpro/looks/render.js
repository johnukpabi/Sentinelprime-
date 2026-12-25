const { chromium } = require('/opt/playwright/node_modules/playwright');
(async () => { const br = await chromium.launch(); const p = await br.newPage({ viewport: { width: 430, height: 800 }, deviceScaleFactor: 2 });
 for (const k of ['1','2','3']) { await p.goto('file:///home/user/prime/lotpro/looks/' + k + '.html'); await p.waitForTimeout(300); await p.screenshot({ path: '/home/user/prime/lotpro/looks/' + k + '.png', fullPage: true }); }
 await br.close(); console.log('ok'); })();
