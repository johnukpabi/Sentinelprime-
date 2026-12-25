// framed store screenshots (1080x1920) + feature graphic (1024x500) — rendered with Prime's own fonts/colours
const { chromium } = require('/opt/playwright/node_modules/playwright'); const fs = require('fs');
const F = '/home/user/prime/app/src/public/fonts/', b64 = f => fs.readFileSync(f).toString('base64');
const CSS = `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${b64(F + 'inter.woff2')})}@font-face{font-family:Orbitron;src:url(data:font/woff2;base64,${b64(F + 'orbitron.woff2')})}*{margin:0;box-sizing:border-box}`;
const S = [['8_john', 'Ask John', 'He opens any screen for you and keeps guiding you on it'], ['5_gapsniper', 'Gap Sniper', 'Price gaps on 30 markets · forex, gold & silver'], ['4_agents', 'Key Level Agents', 'Watch the big daily levels · forming → live'],
  ['2_forming', 'Forming plans', 'Get ready before a signal confirms'], ['3_primex', 'PRIME X', 'Only setups that passed an honest test · watch-only'], ['6_moneyflow', 'Money Flow', 'Who is backing buyers vs sellers'], ['7_news', 'Real-time news', 'Red-event alerts in Nigeria time (WAT)']];
(async () => { const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } }); fs.mkdirSync('screenshots', { recursive: true });
  let i = 1; for (const [f, t, s] of S) { const img = 'data:image/png;base64,' + b64('screenshots_raw/' + f + '.png');
    await pg.setContent(`<style>${CSS}body{width:1080px;height:1920px;background:radial-gradient(120% 60% at 50% 0%,#3a2e0a 0%,#0b0904 45%,#000 75%);font-family:Inter;color:#fff;overflow:hidden;text-align:center}
      .k{font:700 30px Orbitron;letter-spacing:6px;color:#d4af37;margin-top:70px}.t{font:900 76px Orbitron;color:#f3d77a;margin-top:18px;letter-spacing:1px}.s{font:600 38px/1.3 Inter;color:#e8e2cc;margin:18px 70px 0}
      .ph{position:absolute;left:150px;top:470px;width:780px;height:1387px;border-radius:56px;border:10px solid #2a2310;box-shadow:0 0 0 2px #6b5716,0 30px 90px rgba(212,175,55,.25);overflow:hidden;background:#000}.ph img{width:100%;display:block}</style>
      <div class=k>SENTINEL FX PRIME</div><div class=t>${t}</div><div class=s>${s}</div><div class=ph><img src="${img}"></div>`); await pg.waitForTimeout(300);
    await pg.screenshot({ path: `screenshots/${i}_${f.replace(/^\d_/, '')}.png` }); i++; }
  const icon = 'data:image/png;base64,' + b64('/home/user/prime/app/src/public/icon-512.png');
  await pg.setViewportSize({ width: 1024, height: 500 });
  await pg.setContent(`<style>${CSS}body{width:1024px;height:500px;background:radial-gradient(90% 120% at 20% 50%,#3a2e0a 0%,#0b0904 50%,#000 80%);font-family:Inter;color:#fff;display:flex;align-items:center;gap:44px;padding:0 60px;overflow:hidden}
    img{width:230px;height:230px;border-radius:48px;box-shadow:0 0 60px rgba(212,175,55,.35)}.t{font:900 60px/1.05 Orbitron;color:#f3d77a}.s{font:600 26px/1.35 Inter;color:#e8e2cc;margin-top:16px}.b{font:600 18px Inter;color:#a99d7c;margin-top:14px;letter-spacing:2px}</style>
    <img src="${icon}"><div><div class=t>SENTINEL FX<br>PRIME</div><div class=s>Forex · Gold · Silver · Crypto<br>analysis, trade plans & alerts with John</div><div class=b>BY GB_FX</div></div>`); await pg.waitForTimeout(300);
  await pg.screenshot({ path: 'feature_graphic_1024x500.png' }); fs.copyFileSync('/home/user/prime/app/src/public/icon-512.png', 'icon_512.png'); console.log('done'); await br.close(); })();
