'use strict';
/* v2.0.33 💳 OBSIDIAN 98 sales — owner Nov 29: "Run everything" → Paystack + bank transfer · ₦50,000 / month ·
   buyers get 🖤 Obsidian 98 + 🖤 OBSIDIAN 98 · ₿ BTC · ETH + their 📒 Forming + push (feature 'p98'). Other folders stay as the owner set them.
   Paystack: initialize → buyer pays on Paystack → callback verify + signed webhook → code made at once (amount + currency checked, each payment used once).
   Bank transfer: buyer sends the claim → owner gets a push → 1 tap Confirm → the buyer's page shows the code.
   Renewal: a buyer who types an existing code gets +30 days on that code (and the 98 feature) instead of a new code. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const FEATS = ['p98', 'news', 'stats', 'ai'];   /* 'p98' alone lets the phone take push — only the 98 pushes reach it */

module.exports = function ({ DATA, MB, log = () => { }, notifyOwner = () => { }, mail = null }) {
  const FILE = path.join(DATA, 'pay.json');
  let D = { fx: { rate: 1363, at: 0 }, cfg: { usd: 500, rate: 0, price: 50000, days: 30, psSecret: '', bankName: '', accName: '', accNo: '', whatsapp: '', on: true }, orders: {} };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); D = { fx: j.fx || D.fx, cfg: { ...D.cfg, ...(j.cfg || {}) }, orders: j.orders || {} }; if (!j.cfg || j.cfg.usd == null) D.cfg.usd = 500;   /* v2.0.34 owner: "Put the access amount to 500$" */ } catch (e) { }
  const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(D)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[PAY] save ' + e.message); } };
  const C = () => D.cfg, naira = n => '₦' + Math.round(n).toLocaleString('en-NG'), dollar = n => '$' + (+n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  /* v2.0.34 price is in US$ — charged in naira (Paystack NGN + Nigerian bank) at the live rate (or the owner's fixed ₦/$ rate), rounded up to ₦100 */
  const rate = () => C().rate > 0 ? C().rate : D.fx.rate, ngn = () => C().usd > 0 ? Math.ceil(C().usd * rate() / 100) * 100 : C().price, priceTxt = () => C().usd > 0 ? dollar(C().usd) : naira(C().price);
  async function fxPull() { try { const r = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(15000) }); const j = await r.json(); const v = +(j && j.rates && j.rates.NGN); if (v > 100 && v < 100000) { D.fx = { rate: +v.toFixed(2), at: Date.now() }; save(); log('[PAY] ₦/$ rate ' + D.fx.rate); } } catch (e) { log('[PAY] fx ' + e.message); } }
  setTimeout(fxPull, 20e3); { const t = setInterval(fxPull, 6 * 3600e3); if (t.unref) t.unref(); }
  const rid = p => p + '-' + crypto.randomBytes(6).toString('hex').toUpperCase();
  const clean = (s, n = 80) => String(s == null ? '' : s).replace(/[<>"`\\]/g, '').trim().slice(0, n);
  const okEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e);

  function info() { const c = C(); return { on: !!c.on, price: ngn(), usd: c.usd || null, priceTxt: priceTxt(), ngnTxt: naira(ngn()), rate: rate(), days: c.days, paystack: !!(c.on && c.psSecret), bank: c.on && c.accNo ? { bank: c.bankName, name: c.accName, no: c.accNo } : null, whatsapp: c.whatsapp || null }; }

  async function fulfil(o, how) {
    if (o.status === 'paid' && o.code) return o;
    const c = C(); let m = o.renew ? MB.byCode(o.renew) : null, code;
    if (m) { MB.ownerOp('extend', { id: m.id, days: c.days }); MB.ownerOp('feats', { id: m.id, feats: [...new Set([...(m.feats || []), ...FEATS])] }); code = m.code; o.renewed = true; }
    else { const r = MB.ownerOp('create', { name: ('98 · ' + (o.name || o.email || 'buyer')).slice(0, 40), days: c.days, feats: FEATS }); code = r.made.code; m = MB.byCode(code); }
    Object.assign(o, { status: 'paid', code, paidAt: Date.now(), how, exp: m && m.exp || null }); save();
    log(`[PAY] ✅ ${o.id} paid (${how}) → code ${code}${o.renewed ? ' (renewed +' + c.days + ' days)' : ''}`);
    try { notifyOwner(`💳 OBSIDIAN 98 sold · ${naira(o.amount / 100 || ngn())}${o.usd ? ' (' + dollar(o.usd) + ')' : ''}`, `${o.name || o.email || 'Buyer'} paid by ${how}. Code ${code}${o.renewed ? ' renewed' : ''} · ${c.days} days.`); } catch (e) { }
    if (o.email && mail && mail.ready && mail.ready()) { try { await mail.sendAccess(o.email, (o.name || '').split(' ')[0], code, o.exp, o.site || ''); o.mailed = true; save(); } catch (e) { log('[PAY] mail ' + e.message); } }
    return o; }

  async function ps(pathx, body) { const r = await fetch('https://api.paystack.co' + pathx, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + C().psSecret, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    const j = await r.json().catch(() => ({})); if (!r.ok || j.status === false) throw new Error(j.message || 'Paystack HTTP ' + r.status); return j.data; }

  async function psStart(b, site) { const c = C(); if (!c.on || !c.psSecret) throw new Error('Card payment is not switched on yet — use bank transfer');
    const email = clean(b.email, 120).toLowerCase(), name = clean(b.name, 60), renew = clean(b.renew, 20).toUpperCase(); if (!okEmail(email)) throw new Error('Type a valid email — your code is sent there too');
    if (renew && !MB.byCode(renew)) throw new Error('That access code does not exist — leave the renew box empty for a new code');
    const id = rid('P98'), amount = Math.round(ngn() * 100);
    const d = await ps('/transaction/initialize', { email, amount, currency: 'NGN', reference: id, callback_url: site + '/pay/return?o=' + id, metadata: { product: 'OBSIDIAN 98', name, renew: renew || null } });
    D.orders[id] = { id, kind: 'paystack', email, name, renew: renew || null, amount, usd: c.usd || null, status: 'pending', at: Date.now(), site }; trim(); save(); return { url: d.authorization_url, id }; }

  async function psVerify(id) { const o = D.orders[id]; if (!o || o.kind !== 'paystack') return null; if (o.status === 'paid') return o;
    const d = await ps('/transaction/verify/' + encodeURIComponent(id));
    if (d && d.status === 'success' && d.currency === 'NGN' && +d.amount >= o.amount && d.reference === id) return fulfil(o, 'Paystack');
    if (d && (d.status === 'failed' || d.status === 'abandoned')) { o.status = d.status; save(); } return o; }

  async function psHook(raw, sig) { const c = C(); if (!c.psSecret || !sig) return false;
    const h = crypto.createHmac('sha512', c.psSecret).update(raw).digest('hex'); if (h.length !== String(sig).length || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(String(sig)))) return false;
    let e = null; try { e = JSON.parse(raw); } catch (x) { return false; }
    if (e.event === 'charge.success' && e.data && D.orders[e.data.reference]) { const o = D.orders[e.data.reference]; if (e.data.currency === 'NGN' && +e.data.amount >= o.amount) await fulfil(o, 'Paystack'); }
    return true; }

  function bankClaim(b, site) { const c = C(); if (!c.on || !c.accNo) throw new Error('Bank transfer is not switched on yet');
    const name = clean(b.name, 60), phone = clean(b.phone, 30), email = clean(b.email, 120).toLowerCase(), payRef = clean(b.payRef, 80), renew = clean(b.renew, 20).toUpperCase();
    if (name.length < 2) throw new Error('Type the name on the account you paid from'); if (phone.replace(/\D/g, '').length < 7) throw new Error('Type your phone / WhatsApp number');
    if (email && !okEmail(email)) throw new Error('That email does not look right (or leave it empty)'); if (renew && !MB.byCode(renew)) throw new Error('That access code does not exist — leave the renew box empty for a new code');
    if (Object.values(D.orders).filter(o => o.kind === 'bank' && o.status === 'review').length >= 60) throw new Error('Too many payments waiting — message the owner on WhatsApp');
    const id = rid('B98'); D.orders[id] = { id, kind: 'bank', name, phone, email, payRef, renew: renew || null, amount: Math.round(ngn() * 100), usd: c.usd || null, status: 'review', at: Date.now(), site }; trim(); save();
    try { notifyOwner('💳 OBSIDIAN 98 · bank transfer to confirm', `${name} (${phone}) says they paid ${naira(ngn())}${c.usd ? ' (' + dollar(c.usd) + ')' : ''}${payRef ? ' · ref ' + payRef : ''}. Open 💳 OBSIDIAN 98 SALES to confirm.`); } catch (e) { }
    return { id }; }

  function status(id) { const o = D.orders[String(id || '')]; if (!o) return { status: 'unknown' }; return { id: o.id, kind: o.kind, status: o.status, code: o.status === 'paid' ? o.code : null, exp: o.exp || null, renewed: !!o.renewed, mailed: !!o.mailed }; }
  function trim() { const a = Object.values(D.orders).sort((x, y) => y.at - x.at); if (a.length > 600) for (const o of a.slice(600)) if (o.status !== 'review') delete D.orders[o.id]; }

  function ownerView() { const c = C(), a = Object.values(D.orders).sort((x, y) => y.at - x.at), paid = a.filter(o => o.status === 'paid'), m30 = Date.now() - 30 * 864e5;
    return { cfg: { usd: c.usd, rate: c.rate || 0, rateNow: rate(), rateAt: D.fx.at, ngn: ngn(), priceTxt: priceTxt(), price: c.price, days: c.days, on: !!c.on, bankName: c.bankName, accName: c.accName, accNo: c.accNo, whatsapp: c.whatsapp, psSet: !!c.psSecret, psTail: c.psSecret ? c.psSecret.slice(0, 8) + '…' + c.psSecret.slice(-4) : null, live: /^sk_live_/.test(c.psSecret || '') },
      sold: paid.length, revenue: paid.reduce((s, o) => s + (o.amount || 0) / 100, 0), revenueUsd: paid.reduce((s, o) => s + (o.usd || 0), 0), sold30: paid.filter(o => o.paidAt > m30).length, revenue30: paid.filter(o => o.paidAt > m30).reduce((s, o) => s + (o.amount || 0) / 100, 0),
      review: a.filter(o => o.status === 'review'), recent: a.filter(o => o.status !== 'review').slice(0, 40).map(o => ({ id: o.id, kind: o.kind, name: o.name, email: o.email, phone: o.phone, status: o.status, code: o.code || null, at: o.at, paidAt: o.paidAt || null, renewed: !!o.renewed, amount: o.amount })) }; }

  async function ownerOp(b) { const c = C();
    if (b.op === 'cfg') { const x = b.cfg || {};
      if (x.usd != null) { const u = +(+x.usd).toFixed(2); if (!(u >= 1 && u <= 100000)) throw new Error('Price must be between $1 and $100,000'); c.usd = u; }
      if (x.rate != null) { const r = +(+x.rate).toFixed(2); if (!(r === 0 || (r >= 100 && r <= 100000))) throw new Error('Rate: 0 = live rate, or ₦100-₦100,000 per $1'); c.rate = r; }
      if (x.price != null) { const p = Math.round(+x.price); if (!(p >= 100 && p <= 10000000)) throw new Error('Price must be between ₦100 and ₦10,000,000'); c.price = p; }
      if (x.days != null) { const d = Math.round(+x.days); if (!(d >= 1 && d <= 366)) throw new Error('Days must be 1-366'); c.days = d; }
      for (const k of ['bankName', 'accName', 'accNo', 'whatsapp']) if (x[k] != null) c[k] = clean(x[k], 60);
      if (x.on != null) c.on = !!x.on;
      if (typeof x.psSecret === 'string' && x.psSecret.trim()) { const s = x.psSecret.trim(); if (s === '-') c.psSecret = ''; else { if (!/^sk_(live|test)_[A-Za-z0-9]{20,}$/.test(s)) throw new Error('A Paystack SECRET key starts with sk_live_ (or sk_test_)'); c.psSecret = s; } }
      save(); return ownerView(); }
    const o = D.orders[String(b.id || '')]; if (!o) throw new Error('Order not found');
    if (b.op === 'approve') { if (o.status === 'paid') return ownerView(); await fulfil(o, 'bank transfer'); return ownerView(); }
    if (b.op === 'reject') { if (o.status === 'paid') throw new Error('Already paid — remove the code in Members if needed'); o.status = 'rejected'; o.rejAt = Date.now(); save(); return ownerView(); }
    if (b.op === 'check' && o.kind === 'paystack') { await psVerify(o.id); return ownerView(); }
    throw new Error('Unknown op'); }

  function page() { return JOIN_PAGE; }
  return { info, psStart, psVerify, psHook, bankClaim, status, ownerView, ownerOp, page, FEATS };
};

const JOIN_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#000000"><title>🖤 OBSIDIAN 98 · Sentinel FX Prime</title><link rel="icon" href="/icon-192.png">
<style>@font-face{font-family:Inter;src:url(/fonts/inter.woff2) format('woff2');font-weight:100 900;font-display:swap}@font-face{font-family:Orbitron;src:url(/fonts/orbitron.woff2) format('woff2');font-weight:400 900;font-display:swap}
*{box-sizing:border-box}body{margin:0;background:#000;color:#eef1f5;font:15px/1.5 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}.w{max-width:460px;margin:0 auto;padding:18px 14px 60px}
.h{font-family:Orbitron,system-ui;font-weight:900;letter-spacing:.06em;color:#f6cc4c;font-size:22px;text-align:center;margin:10px 0 2px}.s{color:#9aa3ad;text-align:center;font-size:13px}
.c{background:#0b0b0e;border:1.5px solid #24262d;border-radius:18px;padding:15px;margin-top:14px}.c.g{border-color:#8a6210;background:#0d0a03}.pr{font-family:Orbitron;font-weight:900;font-size:30px;color:#ffe9a3;text-align:center}.pr small{font:600 13px Inter;color:#9aa3ad}
ul{margin:8px 0 0;padding-left:20px}li{margin:4px 0}.t{font-family:Orbitron;font-weight:800;font-size:13px;letter-spacing:.06em;color:#f6cc4c;margin-bottom:8px}
#rn::placeholder{text-transform:none}.in{width:100%;padding:12px 13px;border-radius:11px;border:1.5px solid #2f323a;background:#050608;color:#fff;font-size:16px;margin-top:8px}button{width:100%;padding:14px;border:0;border-radius:12px;font:800 15px Inter;margin-top:11px;cursor:pointer}
.b1{background:linear-gradient(180deg,#f6cc4c,#cc7e0b);color:#1a1205}.b2{background:#16171c;color:#eef1f5;border:1.5px solid #2f323a!important}.wa{background:#16a34a;color:#fff}.bk{background:#050608;border:1.5px dashed #8a6210;border-radius:12px;padding:11px;margin-top:6px;font-size:14px}.bk b{color:#ffe9a3;font-size:16px}
.m{min-height:18px;color:#fca5a5;font-size:13px;margin-top:8px}.code{font-family:Orbitron;font-weight:900;font-size:26px;letter-spacing:.08em;text-align:center;color:#ffe9a3;background:#050608;border:2px solid #cc7e0b;border-radius:14px;padding:14px;margin:10px 0;user-select:all}
.mut{color:#9aa3ad;font-size:12.5px}.tabs{display:flex;gap:8px;margin-top:4px}.tabs button{margin:0;padding:11px;font-size:13.5px}.tabs .on{outline:2px solid #f6cc4c}.f{color:#636b75;font-size:11.5px;text-align:center;margin-top:18px}.rvh{display:flex;align-items:center;gap:12px}.rva{font-family:Orbitron;font-weight:900;font-size:34px;color:#ffe9a3}.st{color:#f6cc4c;letter-spacing:2px}.rvi{border-top:1px solid #1d1f25;padding:11px 0 2px;margin-top:10px}.rvn{font-weight:800}.vb{display:inline-block;font:700 10.5px Inter;color:#2bf07a;border:1px solid #1f6b3e;border-radius:20px;padding:1px 7px;margin-left:6px}.rvr{margin-top:6px;padding:8px 10px;border-left:3px solid #8a6210;background:#0d0a03;border-radius:6px;font-size:13px;color:#e8d9a8}#rvMore{margin-top:10px}a{color:#f6cc4c}</style></head><body><div class="w">
<div class="h">🖤 OBSIDIAN 98</div><div class="s">Sentinel FX Prime</div>
<div class="c g"><div class="pr" id="price">…<small> / month</small></div><ul>
<li><b>🖤 Obsidian 98</b> — forex, gold, silver, oil, BTC · ETH · SOL on 4H</li><li><b>🖤 OBSIDIAN 98 · ₿ BTC · ETH</b> — Bitcoin &amp; Ethereum on 15m · 1H · 4H</li><li><b>🥇 METALS · 🛢 OIL 98</b> — gold, silver, platinum, palladium, WTI &amp; Brent oil on 15m · 1H · 4H</li><li><b>📒 Forming</b> — every 98 signal with entry, stop and targets</li><li><b>🔔 Push alerts</b> on your phone: entry, close ¼, results</li></ul></div>
<div id="rv" class="c" style="display:none"></div>
<div id="buy"><div class="c"><div class="t">1 · YOUR DETAILS</div><input id="nm" class="in" placeholder="Full name" autocomplete="name"><input id="em" class="in" type="email" placeholder="Email (your code is sent here)" autocomplete="email"><input id="ph" class="in" type="tel" placeholder="Phone / WhatsApp" autocomplete="tel">
<input id="rn" class="in" placeholder="Renewing? Your current code (optional)" autocapitalize="characters" style="text-transform:uppercase"></div>
<div class="c"><div class="t">2 · PAY</div><div class="tabs"><button id="tP" class="b2">💳 Card / bank app</button><button id="tB" class="b2">🏦 Bank transfer</button></div>
<div id="pP" style="display:none"><p class="mut">Pay safely on Paystack (card, bank, USSD, transfer). Your access code shows here the moment the payment is confirmed.</p><button id="goP" class="b1">PAY <span class="amt"></span> WITH PAYSTACK</button></div>
<div id="pB" style="display:none"><p class="mut">Send exactly <b class="amt"></b> to:</p><div class="bk" id="bk"></div><input id="rf" class="in" placeholder="Name on the account you paid from / transfer ref"><button id="goB" class="b1">I HAVE PAID</button><p class="mut">The owner confirms your transfer and your code appears on this page.</p></div>
<div id="none" class="mut" style="display:none">Payments are being set up — message the owner.</div><p id="m" class="m"></p></div></div>
<div id="wait" class="c" style="display:none"></div>
<div class="f">Trading carries a high risk of loss. Signals are not financial advice.<br><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/">Open the app</a></div></div>
<script>
const E=i=>document.getElementById(i),m=E('m');let I=null,poll=null;const bad=t=>{m.textContent=t};
const post=async(u,b)=>{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw new Error(j.error||('HTTP '+r.status));return j};
function tab(x){E('pP').style.display=x==='P'?'':'none';E('pB').style.display=x==='B'?'':'none';E('tP').classList.toggle('on',x==='P');E('tB').classList.toggle('on',x==='B');m.textContent=''}
function det(){return{name:E('nm').value.trim(),email:E('em').value.trim(),phone:E('ph').value.trim(),renew:E('rn').value.trim()}}
function show(o){const w=E('wait');w.style.display='';E('buy').style.display='none';
 if(o.status==='paid'){w.innerHTML='<div class="t">✅ PAID — YOUR ACCESS CODE</div><div class="code">'+o.code+'</div>'+(o.renewed?'<p class="mut">Your code was renewed — keep using it.</p>':'<p><b>How to start:</b></p><ol><li>Open the app: <a href="/">'+location.host+'</a> (Android: <a href="/download">install</a>)</li><li>Create a free account (or log in)</li><li>Type this code once: <b>'+o.code+'</b></li></ol>')+(o.exp?'<p class="mut">Valid until '+new Date(o.exp).toLocaleDateString('en-GB')+'.'+(o.mailed?' A copy was emailed to you.':'')+'</p>':'')+'<p class="mut">The code works on ONE phone.</p>';clearInterval(poll);try{localStorage.removeItem('p98o')}catch(e){};return}
 if(o.status==='rejected'){w.innerHTML='<div class="t">⚠️ NOT CONFIRMED</div><p>The owner could not find this payment. Message the owner on WhatsApp.</p>'+wa(o.id);clearInterval(poll);return}
 if(o.status==='failed'||o.status==='abandoned'){w.innerHTML='<div class="t">⚠️ PAYMENT NOT COMPLETED</div><p>Nothing was charged. <a href="/join">Try again</a>.</p>';clearInterval(poll);try{localStorage.removeItem('p98o')}catch(e){};return}
 w.innerHTML='<div class="t">⏳ WAITING FOR CONFIRMATION</div><p>'+(o.kind==='bank'?'The owner is checking your transfer. Keep this page open — your code appears here.':'Confirming your Paystack payment…')+'</p><p class="mut">Order '+o.id+'</p>'+(o.kind==='bank'?wa(o.id):'')}
function wa(id){return I&&I.whatsapp?'<a href="https://wa.me/'+I.whatsapp.replace(/\\D/g,'')+'?text='+encodeURIComponent('Hello, I paid for OBSIDIAN 98. Order '+id)+'" target="_blank"><button class="wa">💬 Message the owner on WhatsApp</button></a>':''}
async function track(id){try{localStorage.setItem('p98o',id)}catch(e){};const go=async()=>{try{const r=await fetch('/api/pay/status?o='+encodeURIComponent(id),{cache:'no-store'});show(await r.json())}catch(e){}};await go();clearInterval(poll);poll=setInterval(go,8000)}
(async()=>{try{I=await (await fetch('/api/pay/info',{cache:'no-store'})).json()}catch(e){I={}}
 E('price').innerHTML=(I.priceTxt||'—')+'<small> / '+(I.days||30)+' days</small>'+(I.usd?'<div style="font:600 13px Inter;color:#9aa3ad;margin-top:2px">≈ '+I.ngnTxt+' today</div>':'');document.querySelectorAll('.amt').forEach(x=>x.textContent=I.usd?I.ngnTxt+' ('+I.priceTxt+')':(I.priceTxt||''));
 if(I.bank)E('bk').innerHTML='Bank: <b>'+I.bank.bank+'</b><br>Account name: <b>'+I.bank.name+'</b><br>Account number: <b>'+I.bank.no+'</b>';
 E('tP').style.display=I.paystack?'':'none';E('tB').style.display=I.bank?'':'none';if(!I.paystack&&!I.bank)E('none').style.display='';tab(I.paystack?'P':I.bank?'B':'');
 const q=new URLSearchParams(location.search).get('o')||(()=>{try{return localStorage.getItem('p98o')}catch(e){return null}})();if(q)track(q)})();
E('tP').onclick=()=>tab('P');E('tB').onclick=()=>tab('B');
E('goP').onclick=async()=>{const d=det();if(!d.email)return bad('Type your email');E('goP').disabled=true;try{const r=await post('/api/pay/start',d);try{localStorage.setItem('p98o',r.id)}catch(e){};location.href=r.url}catch(e){bad(e.message);E('goP').disabled=false}};
E('goB').onclick=async()=>{const d=det();d.payRef=E('rf').value.trim();if(!d.name)return bad('Type your name');if(!d.phone)return bad('Type your phone / WhatsApp number');E('goB').disabled=true;try{const r=await post('/api/pay/bank',d);track(r.id)}catch(e){bad(e.message);E('goB').disabled=false}};
(async()=>{try{const R=await (await fetch('/api/reviews',{cache:'no-store'})).json();if(!R||!R.n)return;const X=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');const S=n=>'★★★★★'.slice(0,n)+'<span style="color:#3a3d45">'+'★★★★★'.slice(0,5-n)+'</span>';const it=r=>'<div class="rvi"><div><span class="st">'+S(r.stars)+'</span></div><div style="margin-top:4px">'+X(r.text)+'</div><div class="mut" style="margin-top:5px"><span class="rvn" style="color:#eef1f5">'+X(r.name)+'</span>'+(r.city?' · '+X(r.city):'')+' · '+new Date(r.t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+'<span class="vb">✓ Verified member</span></div>'+(r.reply?'<div class="rvr"><b>Reply from Sentinel FX:</b> '+X(r.reply)+'</div>':'')+'</div>';
const w=E('rv');w.style.display='';w.innerHTML='<div class="t">⭐ WHAT MEMBERS SAY</div><div class="rvh"><div class="rva">'+R.avg.toFixed(1)+'</div><div><div class="st" style="font-size:18px">'+S(Math.round(R.avg))+'</div><div class="mut">'+R.n+' verified review'+(R.n>1?'s':'')+' from members</div></div></div><div id="rvL">'+R.list.slice(0,5).map(it).join('')+'</div>'+(R.list.length>5?'<button id="rvMore" class="b2">Show all '+R.list.length+' reviews</button>':'');const b=E('rvMore');if(b)b.onclick=()=>{E('rvL').innerHTML=R.list.map(it).join('');b.remove()}}catch(e){}})();
</script></body></html>`;
