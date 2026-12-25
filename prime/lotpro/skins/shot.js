const { chromium } = require('/opt/playwright/node_modules/playwright'); const fs = require('fs');
const B = 'https://gbfxprime.alwaysdata.net', key = fs.readFileSync('/home/user/prime/.owner-key','utf8').trim();
(async () => {
  const br = await chromium.launch(); const c = await br.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2 });
  await c.request.post(B + '/api/unlock', { data: { key } });
  const p = await c.newPage();
  await p.addInitScript(() => { sessionStorage.setItem('sfx.txIn', '1'); });
  await p.goto(B + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(15000);
  await p.evaluate(() => setTab('lotz')); await p.waitForTimeout(2500);
  await p.setInputFiles('#lpFile', '/home/user/uploads/Screenshot_20261220-023338.jpg'); await p.waitForFunction(() => !document.querySelector('#lotPro .lp-scanline'), null, { timeout: 60000 }); await p.waitForTimeout(2000);
  await p.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (e.closest('#lotPro')) return; const cs = getComputedStyle(e); if (cs.position === 'fixed' || cs.position === 'sticky') e.style.setProperty('display','none','important'); }); });
  for (const k of ['0','A','B','C']) {
    await p.evaluate(css => { let s = document.getElementById('skinX'); if (!s) { s = document.createElement('style'); s.id = 'skinX'; document.head.appendChild(s); } s.textContent = css; }, k === '0' ? '' : fs.readFileSync('/tmp/skins/' + k + '.css', 'utf8'));
    await p.waitForTimeout(500);
    const box = await p.evaluate(() => { const ps = [...document.querySelectorAll('#lotPro .lp-pan')]; const a = ps.find(x => /Your Trade Analysis/.test(x.textContent)), b = ps.find(x => /Risk Overview/.test(x.textContent)); const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return { x: 0, y: ra.top + scrollY - 8, width: 430, height: rb.bottom - ra.top + 16 }; });
    await p.screenshot({ path: '/tmp/skins/' + k + '.jpg', clip: box, fullPage: true, type: 'jpeg', quality: 88 });
  }
  await br.close(); console.log('done');
})().catch(e => { console.error(e); process.exit(1); });
