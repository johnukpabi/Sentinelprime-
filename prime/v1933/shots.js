// store screenshots: REAL app (member with all sections), 1080x1920 (360x640 @3x)
const { chromium } = require('/opt/playwright/node_modules/playwright'); const W = ms => new Promise(r => setTimeout(r, ms)); const B = 'http://127.0.0.1:3199', O = '/home/user/store_package/screenshots_raw/';
const ALL = ['signal', 'forming', 'reversal', 'flow', 'analysis', 'screener', 'stats', 'news', 'alerts', 'ai', 'gapsniper', 'edge', 'keys', 'agents'];
const JOHN = require('/home/user/prime/video2/john_member.json');
(async () => { const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => sessionStorage.setItem('sfx.txIn', '1')); await pg.route('**/api/ai', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(JOHN) }));
  await pg.goto(B + '/'); await pg.evaluate(async () => fetch('/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'TESTKEY777' }) }));
  const m = await pg.evaluate(async F => (await (await fetch('/api/owner/members', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'TESTKEY777', op: 'create', name: 'Store', days: 30, feats: F }) })).json()).made, ALL);
  await ctx.clearCookies(); await pg.goto(B + '/'); await pg.evaluate(async c => fetch('/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: c, did: 'dST' + c }) }), m.code); await pg.goto(B + '/'); await W(8000);
  await pg.addStyleTag({ content: '#jvO,#nwBan,#toast{display:none!important}' });
  const shot = async (n, fn, wait = 2500) => { await fn(); await W(wait); await pg.screenshot({ path: O + n + '.png' }); console.log('shot', n); };
  await shot('1_home', () => pg.evaluate(() => { setTab('home'); scrollTo(0, 0); }));
  await shot('2_forming', () => pg.evaluate(() => { setTab('forming'); scrollTo(0, 0); }));
  await shot('3_primex', () => pg.evaluate(() => { setTab('edge'); scrollTo(0, 0); }));
  await shot('4_agents', () => pg.evaluate(() => { setTab('agents'); const e = [...document.querySelectorAll('#txAgents *')].find(x => /FORMING/.test(x.innerText || '') && x.offsetHeight < 60); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -60); }));
  await shot('5_gapsniper', () => pg.evaluate(() => { setTab('gs'); scrollTo(0, 0); }), 12000);
  await shot('6_moneyflow', () => pg.evaluate(() => { setTab('flow'); scrollTo(0, 0); }));
  await shot('7_news', () => pg.evaluate(() => { setTab('news'); scrollTo(0, 0); }));
  await pg.evaluate(() => { setTab('home'); scrollTo(0, 0); }); await W(800); await (await pg.$('#bJohn, #jhFab')).click(); await W(1200); await pg.fill('#jhQ', 'pull up Gap Sniper'); await pg.click('#jhS'); await W(9000);
  await pg.screenshot({ path: O + '8_john.png' }); console.log('shot 8_john');
  // phone-control setup is hidden for the store app UA
  console.log(JSON.stringify({ errs })); await br.close(); })();
