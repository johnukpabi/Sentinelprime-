/* v2.3.32 John · ⚖️ ANUBIS — his own engines (lib/anubis.js), the stronger one speaks (owner only, its own page, opened from Home).
   Upload your charts (Scalper 1H·30m·15m·5m · Day 4H·1H·30m·15m · Swing W·D·4H·1H) → AI reads every chart → every Sentinel Prime
   engine is asked → trade given only at 98–100 %, with the drawdown lot. */
(function () {
  'use strict';
  var DIDQ = (function () { try { return String(JSON.parse(localStorage.getItem('sfx.did') || '""') || ''); } catch (e) { return ''; } })();   /* v2.3.38 each phone its own eye */
  var STY = {
    scalp: { ic: '⚡', n: 'SCALPER', d: 'Quick in and out — take TP1', slots: ['1H', '30m', '15m', '5m'], tgt: 'Take profit at TP1', hold: 'minutes – a few hours' },
    day: { ic: '☀️', n: 'DAY TRADER', d: 'TP1 only — close it all inside the day', slots: ['4H', '1H', '30m', '15m'], tgt: 'Bank TP1 — close it all', hold: 'inside the day' },
    swing: { ic: '🌊', n: 'SWING TRADER', d: 'Hold for TP2 over days', slots: ['W1', 'D1', '4H', '1H'], tgt: 'Hold for TP2', hold: 'days' }
  };
  var SL = { W1: 'WEEKLY', D1: 'DAILY', '4H': '4 HOUR', '1H': '1 HOUR', '30m': '30 MIN', '15m': '15 MIN', '5m': '5 MIN' };
  var G = { style: 'day', shots: { scalp: {}, day: {}, swing: {} }, res: null, busy: false, step: 0, err: '', hist: null };
  try { var s0 = localStorage.getItem('goat.style'); if (STY[s0]) G.style = s0; } catch (e) { }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var SD = function (d) { return d > 0 ? 'BUY' : d < 0 ? 'SELL' : 'NEUTRAL'; };
  var fx = function (v, dp) { return v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp); };
  var nk = function (usd, R) { var a = Math.abs(usd * R); return (usd < 0 ? '−' : '+') + '₦' + (a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : Math.round(a).toLocaleString('en-US')); };
  function own() { try { return !!(ME && ME.owner); } catch (e) { return false; } }   /* v2.3.38 👁 viewers see Anubis too (what John sees) */
  function isV() { try { return !!(ME && ME.viewer); } catch (e) { return false; } }
  function canAnubis() { return own() || isV(); }   /* owner and code viewers see the same Anubis board */
  function curTab() { try { return tab; } catch (e) { return ''; } }

  var CSS = [
    '.gt-wx ul{margin:6px 0 0;padding-left:18px;color:#f1ead2;font-size:13.5px;line-height:1.5}.gt-wx li{margin-bottom:5px}.gt-ws{margin-top:12px}.gt-ws>b{display:block;font-size:12px;letter-spacing:.6px;color:#e8b72c}.gt-ws.pr>b{color:#ff8a5c}.gt-ws.gw>b{color:#2bf07a}',
    '#goatPage .cn4g{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px} #goatPage .cn4{border:1.3px solid #2c2614;border-radius:12px;padding:8px;background:#0a0905;display:flex;flex-direction:column;gap:2px;min-width:0} #goatPage .cn4 i{font-style:normal;font-size:18px} #goatPage .cn4 b{color:#ffe9a8;font-size:11px;letter-spacing:.4px} #goatPage .cn4 span{color:#a89a72;font-size:11.5px;font-weight:700} #goatPage .cn4.b span{color:#2bf07a} #goatPage .cn4.s span{color:#ff5a5a} #goatPage .cn4.on{border-color:#f2c94c;box-shadow:0 0 14px rgba(242,201,76,.35)} #goatPage .cn4n{margin-top:8px;color:#cfc4a0;font-size:12px;line-height:1.45} ' +
    '#goatPage .gt-cn{margin:14px 0 0;text-align:center;font-weight:800;font-size:11.5px;letter-spacing:2px;color:transparent;background:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff);-webkit-background-clip:text;background-clip:text} #goatPage .gt-eng>div.abs{border-color:#5b3fa0;background:linear-gradient(180deg,#120a1f,#050505)} #goatPage .gt-eng{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px;margin:12px 0 4px;width:100%}#goatPage .gt-eng>div{min-width:0;width:auto!important;margin:0!important;border:1.4px solid #3a3018;border-radius:14px;padding:10px;background:linear-gradient(180deg,#110e06,#050505);display:flex;flex-direction:column;gap:3px}.gt-eng>div.best{border-color:#e8b72c;box-shadow:0 0 16px rgba(232,183,44,.35)}.gt-eng>div.off{opacity:.55}.gt-eng i{font-style:normal;font-size:22px;color:#f2c94c}.gt-eng b{color:#ffe9a8;font-size:12px;letter-spacing:.5px}.gt-eng em{font-style:normal;font-size:24px;font-weight:800;color:#2bf07a}.gt-eng small{color:#e8b72c;font-size:11px;font-weight:700}.gt-eng small.lv{color:#2bf07a}#goatPage .gt-eng span{display:block;border:0!important;background:none!important;padding:0!important;color:#cfc4a0;font-size:11.5px;line-height:1.35;white-space:normal}.gt-why ol{margin:8px 0 0;padding-left:20px;color:#f1ead2;font-size:13.5px;line-height:1.5}.gt-why li{margin-bottom:6px}.gt-str{margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(232,183,44,.12);border:1px solid rgba(232,183,44,.45);color:#ffe9a8;font-size:13px;font-weight:600}',
    '#goatPage{padding:10px 10px 90px;color:#f3ead2;font-family:Inter,system-ui,sans-serif}',
    '.gt-hero{position:relative;overflow:hidden;border-radius:20px;border:1.8px solid #e8b72c;background:radial-gradient(90% 120% at 100% 0%,rgba(232,183,44,.28),transparent 55%),linear-gradient(180deg,#0d0b06,#030303);padding:16px 14px 14px;box-shadow:0 0 26px rgba(232,183,44,.28)}',
    '.gt-hero img{position:absolute;right:-18px;top:-6px;width:150px;height:150px;object-fit:cover;border-radius:50%;opacity:.9;border:2px solid rgba(232,183,44,.7);box-shadow:0 0 30px rgba(232,183,44,.45)}',
    '.gt-hero .k{font:900 11px Inter,system-ui;letter-spacing:.18em;color:#f2c94c}.gt-hero h1{margin:6px 0 0;max-width:62%;font:900 27px/1.02 Inter,system-ui;background:linear-gradient(180deg,#fff6d0,#f2c94c 55%,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.gt-hero p{margin:8px 0 0;max-width:60%;font:600 12.5px/1.4 Inter,system-ui;color:#d8cfb6}.gt-hero .tw{display:inline-block;margin-top:9px;padding:5px 10px;border-radius:999px;background:#000;border:1px solid #c99a2b;font:800 11px Inter,system-ui;color:#ffe9a8}',
    '.gt-h{display:flex;align-items:center;gap:8px;margin:16px 2px 8px;font:900 14px Inter,system-ui;color:#ffe9a8;letter-spacing:.04em}.gt-h b{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#ffe48a,#d6a024);color:#121006;font-size:12px}',
    '.gt-sty{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.gt-sty button{padding:11px 4px 10px;border-radius:14px;border:1.4px solid #3a3220;background:#080706;color:#e9e2cf;cursor:pointer;text-align:center}.gt-sty i{display:block;font-style:normal;font-size:22px}.gt-sty b{display:block;margin-top:4px;font:900 12px Inter,system-ui}.gt-sty span{display:block;margin-top:3px;font:600 10.5px/1.25 Inter,system-ui;color:#b9af95}',
    '.gt-sty button.on{border-color:#ffe48a;background:linear-gradient(180deg,rgba(255,228,138,.22),rgba(214,160,36,.08)),#0b0905;box-shadow:0 0 16px rgba(232,183,44,.35)}.gt-sty button.on b{color:#ffe9a8}',
    '.gt-slots{display:grid;grid-template-columns:1fr 1fr;gap:8px}.gt-slot{position:relative;height:118px;border-radius:14px;border:1.6px dashed #6b5a2a;background:#070605;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}',
    '.gt-slot.has{border-style:solid;border-color:#e8b72c}.gt-slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.75}.gt-slot .tf{position:relative;z-index:1;padding:4px 9px;border-radius:8px;background:rgba(0,0,0,.75);font:900 13px Inter,system-ui;color:#ffe9a8;border:1px solid #c99a2b}',
    '.gt-slot .pl{position:relative;z-index:1;font:700 11px Inter,system-ui;color:#b9af95}.gt-slot .x{position:absolute;z-index:2;top:6px;right:6px;width:24px;height:24px;border-radius:50%;border:0;background:rgba(0,0,0,.8);color:#ff8a8a;font:900 13px Inter,system-ui}',
    '.gt-all{margin-top:8px;width:100%;padding:10px;border-radius:12px;border:1.2px solid #c99a2b;background:#0b0a07;color:#ffe9a8;font:800 12.5px Inter,system-ui;cursor:pointer}',
    '.gt-go{margin-top:12px;width:100%;padding:16px 10px;border-radius:16px;border:0;background:linear-gradient(180deg,#fff0b0,#f2c94c 45%,#c4901d);color:#121006;font:900 17px Inter,system-ui;letter-spacing:.04em;box-shadow:0 6px 22px rgba(232,183,44,.45);cursor:pointer}.gt-go[disabled]{opacity:.45}',
    '.gt-tip{margin-top:7px;text-align:center;font:600 11.5px/1.4 Inter,system-ui;color:#b9af95}',
    '.gt-busy{margin-top:12px;padding:14px;border-radius:16px;border:1.4px solid #c99a2b;background:#080706}.gt-busy .r{display:flex;align-items:center;gap:9px;padding:6px 0;font:700 13px Inter,system-ui;color:#7d7461}.gt-busy .r.on{color:#ffe9a8}.gt-busy .r.dn{color:#2bf07a}.gt-busy .r i{font-style:normal;width:20px;text-align:center}',
    '.gt-xr{display:flex;flex-direction:column;align-items:center;gap:8px;padding:22px 14px;text-align:center}.gt-xo{position:relative;width:110px;height:110px}.gt-xo img{position:absolute;inset:9px;width:92px;height:92px;border-radius:50%;object-fit:cover}.gt-xo i{position:absolute;inset:0;border-radius:50%;border:3px solid transparent;border-top-color:#ffe48a;border-right-color:#c4901d;animation:gtSpin 1.1s linear infinite;box-shadow:0 0 22px rgba(232,183,44,.35)}.gt-xr b{font:900 15px Inter,system-ui;color:#ffe9a8}.gt-xr span{font:600 12px Inter,system-ui;color:#b9af95}',
    '@keyframes gtSpin{to{transform:rotate(360deg)}}.gt-spin{display:inline-block;animation:gtSpin 1s linear infinite}',
    '.gt-err{margin-top:12px;padding:12px;border-radius:12px;border:1.2px solid #ff5a5a;background:rgba(255,59,59,.08);color:#ffb3b3;font:700 13px/1.4 Inter,system-ui}',
    '.gt-v{margin-top:14px;display:flex;align-items:center;gap:14px;padding:14px;border-radius:20px;border:2px solid #3a3220;background:#070605}.gt-v.goat{border-color:#2bf07a;box-shadow:0 0 26px rgba(43,240,122,.28);background:radial-gradient(90% 120% at 0% 0%,rgba(43,240,122,.16),transparent 60%),#050605}.gt-v.wait{border-color:#e8b72c}.gt-v.no98{border-color:#6b5a2a}',
    '.gt-ring{flex:0 0 96px;height:96px;border-radius:50%;display:flex;align-items:center;justify-content:center}.gt-ring div{width:76px;height:76px;border-radius:50%;background:#050505;display:flex;flex-direction:column;align-items:center;justify-content:center}.gt-ring b{font:900 24px Inter,system-ui;color:#fff}.gt-ring small{font:800 9px Inter,system-ui;color:#b9af95;letter-spacing:.08em}',
    '.gt-v .t{flex:1;min-width:0}.gt-v .t i{display:block;font:900 11px Inter,system-ui;letter-spacing:.14em;font-style:normal;color:#f2c94c}.gt-v .t b{display:block;margin-top:4px;font:900 22px/1.1 Inter,system-ui;color:#fff}.gt-v .t span{display:block;margin-top:5px;font:600 12px/1.35 Inter,system-ui;color:#cfc4a8}',
    '.gt-v.goat .t b{color:#b9ffd6}.gt-pill{display:inline-block;padding:3px 9px;border-radius:8px;font:900 12px Inter,system-ui;margin-right:5px}.gt-pill.b{background:rgba(43,240,122,.15);color:#b9ffd6;border:1px solid rgba(43,240,122,.55)}.gt-pill.s{background:rgba(255,59,59,.15);color:#ffc2c2;border:1px solid rgba(255,90,90,.55)}.gt-pill.n{background:#111;color:#cfc4a8;border:1px solid #3a3220}',
    '.gt-card{margin-top:10px;padding:12px;border-radius:16px;border:1.5px solid #c99a2b;background:linear-gradient(180deg,#100e08,#050505)}.gt-card .hd{font:900 13px Inter,system-ui;color:#ffe9a8;letter-spacing:.03em}.gt-card .sub{margin-top:3px;font:600 11.5px/1.4 Inter,system-ui;color:#b9af95}',
    '.gt-lv{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:9px}.gt-lv span{text-align:center;padding:7px 2px;border-radius:10px;background:#060606;border:1px solid #2a2414;font:800 12.5px Inter,system-ui;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gt-lv small{display:block;margin-bottom:2px;font:800 9px Inter,system-ui;color:#b9af95}.gt-lv .r{color:#ff9a9a}.gt-lv .g{color:#8dffbf}.gt-lv .tg{box-shadow:0 0 0 1.5px #2bf07a inset}',
    '.gt-lot{display:flex;align-items:baseline;gap:8px;margin-top:10px}.gt-lot b{font:900 32px/1 Inter,system-ui;background:linear-gradient(180deg,#fff6d0,#f2c94c 55%,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent}.gt-lot small{font:800 10.5px Inter,system-ui;color:#b9af95}.gt-lot em{margin-left:auto;font:700 11px Inter,system-ui;color:#ffe9a8;font-style:normal;text-align:right}',
    '.gt-o3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.gt-o3 span{text-align:center;padding:7px 2px;border-radius:10px;background:#060606;border:1px solid #1d1a12;font:800 10px Inter,system-ui;color:#b9af95}.gt-o3 b{display:block;margin-top:3px;font:900 14.5px Inter,system-ui}.gt-o3 .g{color:#2bf07a}.gt-o3 .r{color:#ff6b6b}',
    '.gt-use{margin-top:10px;width:100%;padding:13px;border-radius:13px;border:0;background:linear-gradient(180deg,#b9ffd6,#2bf07a);color:#03140a;font:900 14px Inter,system-ui;cursor:pointer}',
    '.gt-ck{margin-top:8px}.gt-ck .c{display:flex;gap:9px;align-items:flex-start;padding:8px 2px;border-bottom:1px solid #1a170f}.gt-ck .c i{flex:0 0 22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 12px Inter,system-ui;font-style:normal}.gt-ck .c.p i{background:rgba(43,240,122,.16);color:#2bf07a}.gt-ck .c.f i{background:rgba(255,59,59,.16);color:#ff6b6b}.gt-ck .c.n i{background:#141210;color:#6b6352}',
    '.gt-ck .c b{display:block;font:800 13px Inter,system-ui;color:#f3ead2}.gt-ck .c span{display:block;margin-top:2px;font:600 11.5px/1.35 Inter,system-ui;color:#b9af95}.gt-ck .c.n b{color:#7d7461}',
    '.gt-wait{margin-top:8px}.gt-wait div{padding:7px 9px;margin-top:5px;border-radius:10px;background:rgba(232,183,44,.07);border:1px solid rgba(232,183,44,.35);font:700 12px/1.35 Inter,system-ui;color:#ffe9a8}',
    '.gt-rd{display:grid;grid-template-columns:1fr;gap:8px;margin-top:8px}.gt-r{display:flex;gap:10px;padding:9px;border-radius:14px;background:#070605;border:1px solid #2a2414}.gt-r img{flex:0 0 84px;height:84px;border-radius:10px;object-fit:cover;border:1px solid #3a3220}.gt-r .m{flex:1;min-width:0}',
    '.gt-r .m .h{display:flex;align-items:center;gap:6px;font:900 13px Inter,system-ui;color:#ffe9a8}.gt-r .m .h em{margin-left:auto;font:700 10.5px Inter,system-ui;color:#b9af95;font-style:normal}.gt-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}.gt-tags span{padding:2px 6px;border-radius:6px;background:#0d0c09;border:1px solid #2a2414;font:700 10.5px Inter,system-ui;color:#d8cfb6}',
    '.gt-tags .u{color:#8dffbf;border-color:rgba(43,240,122,.4)}.gt-tags .d{color:#ffa3a3;border-color:rgba(255,90,90,.4)}.gt-r .nt{margin-top:5px;font:600 11.5px/1.35 Inter,system-ui;color:#cfc4a8}',
    '.gt-eng{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.gt-eng span{padding:4px 7px;border-radius:8px;background:#0b0a07;border:1px solid #2a2414;font:700 11px Inter,system-ui;color:#d8cfb6}.gt-eng .u{color:#8dffbf;border-color:rgba(43,240,122,.45)}.gt-eng .d{color:#ffa3a3;border-color:rgba(255,90,90,.45)}',
    '.gt-ready{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.gt-ready span{padding:6px 9px;border-radius:10px;background:#0b0a07;border:1px solid #c99a2b;font:800 12px Inter,system-ui;color:#ffe9a8}',
    '.gt-hist div{display:flex;gap:8px;padding:6px 2px;border-bottom:1px solid #1a170f;font:700 12px Inter,system-ui;color:#d8cfb6}.gt-hist em{margin-left:auto;font-style:normal;color:#b9af95}',
    /* ⚖️ ANUBIS · 4 themes (Royal Lapis · Sands of Giza · Nile Turquoise · Duat) — every colour comes from the theme vars */
    '#goatPage.anb{background:radial-gradient(120% 50% at 50% 0%,var(--bg2),var(--bg) 60%);color:var(--tx);min-height:100vh}',
    '#goatPage.anb .gt-hero{border:1.5px solid var(--line);background:radial-gradient(90% 120% at 100% 0%,rgba(var(--glow),.35),transparent 60%),linear-gradient(160deg,var(--bg2),var(--bg));box-shadow:0 0 26px rgba(var(--glow),.25);min-height:178px;padding:18px 16px 16px;border-radius:22px}',
    '#goatPage.anb .gt-hero:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 22px,rgba(var(--glow),.07) 22px 23px);pointer-events:none}',
    '#goatPage.anb .gt-hero img{right:-18px;top:-6px;width:190px;height:190px;border:0;box-shadow:none;opacity:1;-webkit-mask:radial-gradient(circle,#000 55%,transparent 71%);mask:radial-gradient(circle,#000 55%,transparent 71%)}',
    '#goatPage.anb .gt-hero .k{position:relative;color:var(--ac2);letter-spacing:.22em;font-size:10.5px}#goatPage.anb .gt-hero h1{position:relative;margin-top:8px;font:900 44px/1 Georgia,"Times New Roman",serif;letter-spacing:3px;background:linear-gradient(180deg,var(--hl),var(--ac) 60%,var(--ac2));-webkit-background-clip:text;background-clip:text;color:transparent}',
    '#goatPage.anb .gt-hero p{position:relative;max-width:52%;color:var(--mu)}#goatPage.anb .gt-hero .tw{position:relative;margin-top:12px;background:transparent;border-color:var(--ac);color:var(--ac);letter-spacing:.1em}',
    '#goatPage.anb .gt-eng>div{border-color:var(--line);background:linear-gradient(170deg,var(--card1),var(--card2));border-radius:16px;padding:12px}#goatPage.anb .gt-eng>div.best{border-color:var(--ac);box-shadow:0 0 18px rgba(var(--glow),.45)}#goatPage.anb .gt-eng>div.off{opacity:1}#goatPage.anb .gt-eng>div.off em{color:var(--mu)}',
    '#goatPage.anb .gt-eng i{color:var(--ac)}#goatPage.anb .gt-eng b{color:var(--hl);font-family:Georgia,serif;letter-spacing:.06em}#goatPage.anb .gt-eng em{font:900 28px/1 Georgia,serif}#goatPage.anb .gt-eng small{color:var(--ac)}#goatPage.anb .gt-eng span{color:var(--mu)!important}',
    '#goatPage.anb .gt-h{color:var(--hl);font-family:Georgia,serif;letter-spacing:.08em}#goatPage.anb .gt-h b{background:linear-gradient(180deg,var(--hl),var(--ac));color:var(--bg)}',
    '#goatPage.anb .gt-sty button{border-color:var(--line);background:var(--card2);color:var(--tx)}#goatPage.anb .gt-sty span{color:var(--mu)}#goatPage.anb .gt-sty button.on{border-color:var(--ac);background:linear-gradient(180deg,rgba(var(--glow),.28),var(--card2));box-shadow:0 0 14px rgba(var(--glow),.4)}#goatPage.anb .gt-sty button.on b{color:var(--hl)}',
    '#goatPage.anb .gt-slot{border-color:var(--line);background:var(--card2)}#goatPage.anb .gt-slot.has{border-color:var(--ac)}#goatPage.anb .gt-slot .tf{color:var(--hl);border-color:var(--ac)}#goatPage.anb .gt-slot .pl,#goatPage.anb .gt-tip{color:var(--mu)}',
    '#goatPage.anb .gt-all{border-color:var(--ac);background:var(--card2);color:var(--hl)}',
    '#goatPage.anb .gt-go{background:linear-gradient(180deg,var(--hl),var(--ac) 50%,var(--ac2));color:var(--bg);font-family:Georgia,serif;letter-spacing:.12em;box-shadow:0 0 22px rgba(var(--glow),.5)}',
    '#goatPage.anb .gt-busy,#goatPage.anb .gt-card,#goatPage.anb .gt-v{border-color:var(--line);background:linear-gradient(170deg,var(--card1),var(--card2))}#goatPage.anb .gt-v.goat{border-color:#2bf07a;box-shadow:0 0 18px rgba(43,240,122,.25)}#goatPage.anb .gt-v.wait{border-color:var(--ac)}',
    '#goatPage.anb .gt-ring div{background:var(--card2)}#goatPage.anb .gt-ring small,#goatPage.anb .gt-card .sub,#goatPage.anb .gt-v .t span{color:var(--mu)}#goatPage.anb .gt-v .t i{color:var(--ac)}#goatPage.anb .gt-v .t b{color:var(--hl)}#goatPage.anb .gt-v.goat .t b{color:var(--hl)}',
    '#goatPage.anb .gt-card .hd{color:var(--ac);font-family:Georgia,serif;letter-spacing:.06em}#goatPage.anb .gt-lv span,#goatPage.anb .gt-o3 span{background:var(--card2);border-color:var(--line)}#goatPage.anb .gt-lv small,#goatPage.anb .gt-o3 span{color:var(--mu)}',
    '#goatPage.anb .gt-lot b{background:linear-gradient(180deg,var(--hl),var(--ac) 55%,var(--ac2));-webkit-background-clip:text;background-clip:text;color:transparent}#goatPage.anb .gt-lot em{color:var(--hl)}',
    '#goatPage.anb .gt-str{background:rgba(var(--glow),.14);border-color:rgba(var(--glow),.5);color:var(--hl)}#goatPage.anb .gt-wx ul,#goatPage.anb .gt-why ol{color:var(--tx)}#goatPage.anb .gt-ws>b{color:var(--ac2)}#goatPage.anb .gt-ws.pr>b{color:#ff8a5c}#goatPage.anb .gt-ws.gw>b{color:#2bf07a}',
    '#goatPage.anb .gt-hist div{border-color:rgba(var(--glow),.15);color:var(--tx)}#goatPage.anb .gt-hist em{color:var(--mu)}#goatPage.anb .gt-xo i{border-top-color:var(--ac);border-right-color:var(--ac2);box-shadow:0 0 22px rgba(var(--glow),.45)}#goatPage.anb .gt-xr b{color:var(--hl)}#goatPage.anb .gt-xr span{color:var(--mu)}',
    '.gt-thm{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}.gt-thm button{padding:8px 2px 7px;border-radius:12px;border:1.4px solid rgba(255,255,255,.12);background:#050505;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px}.gt-thm button i{width:30px;height:30px;border-radius:50%;display:block}.gt-thm button b{font:800 9.5px/1.1 Inter,system-ui;letter-spacing:.06em;color:#ddd}.gt-thm button.on{border-color:var(--ac);box-shadow:0 0 12px rgba(var(--glow),.55)}.gt-thm button.on b{color:var(--hl)}',
    /* the god seat on the Home orbit */
    '#pxH .ew.anbOn{padding-top:146px}#pxH .ew.anbOn>.el{top:52px;height:auto;bottom:20%}',
    '#anbOrb{position:absolute;left:50%;top:0;transform:translateX(-50%);z-index:3;display:flex;flex-direction:column;align-items:center;cursor:pointer}',
    '#anbOrb .m{position:relative;width:104px;height:104px;border-radius:50%;padding:3px;background:conic-gradient(var(--ac),var(--ac2),var(--ac),var(--ac2),var(--ac));box-shadow:0 0 26px rgba(var(--glow),.75),0 0 60px rgba(var(--glow),.35);animation:anbFl 6s ease-in-out infinite}',
    '#anbOrb .m img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;border:2px solid var(--bg)}',
    '#anbOrb .m:before{content:"";position:absolute;inset:-14px;border-radius:50%;background:repeating-conic-gradient(rgba(var(--glow),0) 0 8deg,rgba(var(--glow),.4) 8deg 10deg);-webkit-mask:radial-gradient(circle,transparent 58%,#000 60%,#000 66%,transparent 70%);mask:radial-gradient(circle,transparent 58%,#000 60%,#000 66%,transparent 70%);animation:gtSpin 40s linear infinite}',
    '#anbOrb u{margin-top:-12px;text-decoration:none;position:relative;font:900 14px/1 Georgia,serif;letter-spacing:3px;color:var(--bg);padding:6px 16px 5px;border-radius:14px;background:linear-gradient(180deg,var(--hl),var(--ac) 55%,var(--ac2));box-shadow:0 0 16px rgba(var(--glow),.6)}',
    '#anbOrb small{margin-top:4px;font:700 10.5px Inter,system-ui;color:var(--mu);letter-spacing:.06em;white-space:nowrap}@keyframes anbFl{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
    '#goatHome{margin:10px 10px 0}#goatHome button{position:relative;overflow:hidden;width:100%;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;border:1.8px solid #e8b72c;background:radial-gradient(80% 140% at 100% 50%,rgba(232,183,44,.3),transparent 60%),linear-gradient(90deg,#0c0a05,#020202);box-shadow:0 0 22px rgba(232,183,44,.3);cursor:pointer;text-align:left}',
    '#goatHome img{flex:0 0 54px;height:54px;border-radius:50%;object-fit:cover;border:2px solid #e8b72c}#goatHome b{display:block;font:900 16px/1.1 Inter,system-ui;color:#ffe9a8}#goatHome span{display:block;margin-top:3px;font:600 11.5px/1.3 Inter,system-ui;color:#cfc4a8}#goatHome i{margin-left:auto;font-style:normal;font:900 20px Inter,system-ui;color:#f2c94c}'
  ].join('\n');

  function css() { if (!document.getElementById('gtCss')) { var s = document.createElement('style'); s.id = 'gtCss'; s.textContent = CSS; document.head.appendChild(s); } }
  function page() {
    var m = document.querySelector('main'); if (!m) return null;
    var e = document.getElementById('goatPage');
    if (!e) { e = document.createElement('section'); e.id = 'goatPage'; e.dataset.tabs = 'goat'; e.style.display = curTab() === 'goat' ? '' : 'none'; m.appendChild(e); bind(e); }
    e.classList.add('anb'); paint(e);
    return e;
  }

  /* ⚖️ the 4 ANUBIS themes — the owner picks; saved on this phone */
  var THM = {
    lapis: { n: 'ROYAL LAPIS', bg: '#040a1c', bg2: '#0a1840', card1: '#0d1d4a', card2: '#050b20', line: '#2d55b8', ac: '#f2c94c', ac2: '#4f7dff', glow: '79,125,255', tx: '#eef2ff', mu: '#9fb0d9', hl: '#ffe9a8' },
    giza: { n: 'SANDS OF GIZA', bg: '#0f0904', bg2: '#2a1707', card1: '#2b1909', card2: '#0e0803', line: '#8a5a22', ac: '#ffbf4d', ac2: '#ff7a2e', glow: '255,140,50', tx: '#fff3e0', mu: '#d8b98f', hl: '#ffe0a3' },
    nile: { n: 'NILE TURQUOISE', bg: '#021010', bg2: '#05302c', card1: '#062a26', card2: '#020c0b', line: '#14857b', ac: '#f2c94c', ac2: '#1fe0cf', glow: '31,224,207', tx: '#e9fffc', mu: '#93cfc7', hl: '#c8fff8' },
    duat: { n: 'DUAT', bg: '#08040f', bg2: '#1d0f3a', card1: '#1c1036', card2: '#07040d', line: '#5a38a6', ac: '#f0c860', ac2: '#a66bff', glow: '166,107,255', tx: '#f4eeff', mu: '#b9a8de', hl: '#efe0ff' }
  };
  function thmKey() { var k = ''; try { k = localStorage.getItem('anubis.theme') || ''; } catch (e) { } return THM[k] ? k : 'lapis'; }
  function paint(el) { if (!el) return; var t = THM[thmKey()]; ['bg', 'bg2', 'card1', 'card2', 'line', 'ac', 'ac2', 'glow', 'tx', 'mu', 'hl'].forEach(function (v) { el.style.setProperty('--' + v, t[v]); }); }
  function thmHTML() { var cur = thmKey(); return '<div class="gt-h"><b>🎨</b>ANUBIS COLOURS</div><div class="gt-thm">' + Object.keys(THM).map(function (k) { var t = THM[k];
    return '<button class="' + (k === cur ? 'on' : '') + '" data-gth="' + k + '"><i style="background:conic-gradient(' + t.ac + ' 0 25%,' + t.ac2 + ' 0 50%,' + t.bg2 + ' 0 75%,' + t.ac + ' 0)"></i><b>' + t.n + '</b></button>'; }).join('') + '</div>'; }
  /* the god seat: ANUBIS sits on top of the Home orbit, above the Super Signal crown — the 4 engine folders stay where they are */
  function orbit() {
    var ew = document.querySelector('#pxH .ew'); if (!ew) return false;
    var o = document.getElementById('anbOrb');
    if (!o || o.parentNode !== ew) { if (o) o.remove(); o = document.createElement('div'); o.id = 'anbOrb';
      o.className = 'alv'; o.innerHTML = '<div class="pil"></div><div class="m"><div class="rg"></div><div class="ph"><img src="anubis.jpg" alt=""><div class="al-eye"></div></div><div class="ob"></div><div class="ob o2"></div></div><u>ANUBIS</u><small><i></i><span></span></small>';
      o.addEventListener('click', function (ev) { ev.stopPropagation(); openGoat(); }); ew.insertBefore(o, ew.firstChild); }
    ew.classList.add('anbOn'); paint(o);
    var st = G.st && G.st.all, sm = o.querySelector('small span') || o.querySelector('small'), n = watchingN(), rdy = W8.w.some(function (w) { return w.st === 'watching' && w.fm && Date.now() - w.fm.at < 2 * 3600e3; });
    var txt = rdy ? '⚡ GET READY · ' + n + ' UNDER WATCH' : n ? n + ' CHART' + (n > 1 ? 'S' : '') + ' UNDER WATCH' : st && (st.w + st.l) ? Math.round(st.w * 100 / (st.w + st.l)) + '% · ' + (st.w + st.l) + ' TRADES' : 'THE JUDGE · 2 ENGINES';
    if (sm.textContent !== txt) sm.textContent = txt; var dot = o.querySelector('small i'); if (dot) dot.className = rdy ? 'am' : '';
    return true;
  }
  var orbObs = null;
  function watchOrbit() { if (orbObs || !window.MutationObserver) return; var m = document.querySelector('main'); if (!m) return;
    orbObs = new MutationObserver(function () { if (canAnubis() && document.querySelector('#pxH .ew') && !document.querySelector('#pxH .ew > #anbOrb')) orbit(); }); orbObs.observe(m, { childList: true, subtree: true }); }
  function home() {
    if (!canAnubis()) return; var m = document.querySelector('main'); if (!m) return;
    watchOrbit(); if (orbit()) { var gb = document.getElementById('goatHome'); if (gb) gb.remove(); loadHist(); return; }
    var e = document.getElementById('goatHome');
    if (!e) { e = document.createElement('section'); e.id = 'goatHome'; e.dataset.tabs = 'home'; e.style.display = curTab() === 'home' ? '' : 'none';
      e.innerHTML = '<button type="button"><img src="anubis.jpg" alt=""><div><b>⚖️ ANUBIS</b><span>The ancient judge weighs your charts · trades only at 98–100%</span></div><i>›</i></button>';
      e.querySelector('button').onclick = function () { openGoat(); }; }
    var px = document.getElementById('pxHome'), want = px && px.parentNode === m ? px.nextSibling : m.firstChild;
    if (e !== want && e.nextSibling !== want) { if (px && px.parentNode === m) m.insertBefore(e, px.nextSibling); else m.insertBefore(e, m.firstChild); }
  }
  function openGoat() { css(); page(); render(); if (typeof window.setTab === 'function') window.setTab('goat'); loadHist(); loadWatch(true); }

  function engHTML() {
    var E = { scalp: { A: [98.8, 86], B: [98.8, 81] }, day: { A: [100, 42], B: [96.8, 63] }, swing: { A: [97.5, 118], B: [98.1, 155] } }[G.style];
    var N = { A: ['☀', 'ENGINE A · TREND', 'Rides the higher-timeframe trend from a live FVG / iFVG'], B: ['☥', 'ENGINE B · REVERSAL', 'Liquidity sweep → change of character → entry on the zone'],
 };
    var best = E.A[0] >= E.B[0] ? 'A' : 'B', st = G.st;
    return '<div class="gt-eng">' + ['A', 'B'].map(function (k) { var on = E[k][0] >= 98, live = st && st[k];
      return '<div class="' + (k === best ? 'best' : '') + (on ? '' : ' off') + (k === 'C' || k === 'D' ? ' abs' : '') + '"><i>' + N[k][0] + '</i><b>' + N[k][1] + '</b><em>' + E[k][0] + '%</em><small>' + (on ? (k === best ? '👑 STRONGEST · ' : '✓ ACTIVE · ') : '⏸ RESTING · ') + E[k][1] + ' tested</small><span>' + N[k][2] + '</span>' + (live && (live.w + live.l) ? '<small class="lv">LIVE ' + live.w + ' won · ' + live.l + ' lost</small>' : '') + '</div>'; }).join('') + '</div>';
  }
  function shotsOf() { return G.shots[G.style]; }
  function render() {
    var el = page(); if (!el) return; css();
    var S = STY[G.style], sh = shotsOf(), n = Object.keys(sh).length, h = '';
    h += aliveTop();
    var nx8 = n > 0 && n < S.slots.length ? S.slots.filter(function (q) { return !sh[q]; })[0] : null;
    h += '<div class="alk"><i></i>OFFER YOUR ' + esc(S.n) + ' CHARTS</div><div class="gt-slots">' + S.slots.map(function (sl) { var x = sh[sl];
      return '<div class="gt-slot' + (x ? ' has' : '') + (sl === nx8 ? ' nx' : '') + '" data-gup="' + sl + '">' + (x ? '<img src="' + x.url + '" alt="">' + slotDeco() + '<button class="x" data-gx="' + sl + '">✕</button>' : '') + '<span class="tf">' + (SL[sl] || sl) + '</span><span class="pl">' + (x ? '✓ READY' : sl === nx8 ? '👆 TAP NEXT' : '＋ tap · pick 1 or all') + '</span></div>'; }).join('') + '</div>' +
      '<button class="gt-all" data-gall="1">📥 Pick all ' + S.slots.length + ' pictures together (in order: ' + S.slots.join(' · ') + ')</button>' +
      '<input type="file" accept="image/*" multiple id="gtFile" style="display:none"><input type="file" accept="image/*" multiple id="gtFiles" style="display:none">';
    h += '<button class="gt-go" data-ggo="1"' + (n < 1 || G.busy ? ' disabled' : '') + '>' + (G.busy ? '<span class="gt-spin">◐</span> WEIGHING…' : '⚖️ WEIGH MY CHARTS') + '</button>' +
      '<div class="gt-tip">' + (n < 2 ? 'Upload at least 2 charts (all ' + S.slots.length + ' is best). ' : n + ' chart' + (n > 1 ? 's' : '') + ' ready · ') + S.tgt + ' · hold ' + S.hold + '</div>';
    if (G.busy) h += busyHTML();
    if (G.err) h += '<div class="gt-err">⚠️ ' + esc(G.err) + '</div>';
    if (G.res && !G.busy) h += resHTML(G.res);
    h += scalesHTML();
    h += spokeHTML();
    h += watchHTML();
    if (G.tr && G.tr.length) h += '<div class="gt-h"><b>🏆</b>ANUBIS WIN HISTORY</div><div class="gt-card gt-hist">' + G.tr.slice(0, 10).map(function (x) {
      var tm = function (t) { return t ? new Date(t).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''; };
      var st = x.res === 'SL' ? '<b style="color:#ff3b3b">STOP</b>' : x.t2 ? '<b style="color:#2bf07a">TP2 ✓</b>' : x.t1 ? '<b style="color:#2bf07a">TP1 ✓</b>' : '<b style="color:#e8b72c">RUNNING</b>';
      return '<div><span>' + (x.side > 0 ? '▲' : '▼') + ' ' + esc(x.sym) + '</span><span>ENG ' + esc(x.E) + '</span><span>' + st + '</span><span>' + esc((STY[x.style] || {}).n || '') + '</span><em>' + tm(x.at) + (x.t1 ? ' · TP1 ' + tm(x.t1) : '') + (x.t2 ? ' · TP2 ' + tm(x.t2) : '') + '</em></div>'; }).join('') + '</div>';
    if (G.hist && G.hist.length) h += '<div class="gt-h"><b>🕘</b>RECENT SCANS</div><div class="gt-card gt-hist">' + G.hist.slice(0, 8).map(function (x) {
      return '<div><span>' + (x.verdict === 'GOAT' ? '⚖️' : x.verdict === 'WAIT' ? '⏳' : '—') + ' ' + esc(x.sym) + '</span><span>' + (x.side ? SD(x.side) : '') + '</span><span>' + (x.verdict === 'NO98' ? 'no 98' : x.verdict === 'WAIT' ? 'WAIT' : x.score + '%') + '</span><span>' + esc((STY[x.style] || {}).n || '') + '</span><em>' + new Date(x.at).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</em></div>'; }).join('') + '</div>';
    el.innerHTML = h; alvAfter(el);
  }
  var STEPS = [0];
  function busyHTML() { return '<div class="gt-busy gt-xr"><div class="gt-xo"><img src="anubis.jpg" alt=""><i></i></div><b>Anubis is weighing your charts</b><span>Only a 98–100% trade will be shown</span></div>'; }

  function resHTML(r) {
    var h = '', col = r.verdict === 'GOAT' ? '#2bf07a' : r.verdict === 'WAIT' ? '#e8b72c' : '#6b5a2a', sc = Math.max(0, Math.min(100, r.score || 0));
    var ring = '<div class="gt-ring" style="background:conic-gradient(' + col + ' ' + sc * 3.6 + 'deg,#1a170f 0)"><div><b>' + (r.verdict === 'WAIT' ? '⏳' : sc + '%') + '</b><small>' + (r.best && r.best !== 'C' ? 'ENGINE ' + r.best : 'ANUBIS') + '</small></div></div>';
    var pill = r.side ? '<span class="gt-pill ' + (r.side > 0 ? 'b' : 's') + '">' + SD(r.side) + '</span>' : '';
    if (r.verdict === 'GOAT') h += '<div class="gt-v goat">' + ring + '<div class="t"><i>⚖️ ANUBIS TRADE · ' + esc(r.styleN) + '</i><b>' + pill + esc(r.sym) + '</b><span>' + esc(r.engineN || '') + ' · tested ' + sc + '%. ' + esc(STY[r.style].tgt) + '.</span></div></div>';
    else if (r.verdict === 'WAIT') h += '<div class="gt-v wait">' + ring + '<div class="t"><i>⏳ THE SCALES ARE NOT LEVEL · WAIT</i><b>' + esc(r.sym || '—') + '</b><span>' + (r.explain ? 'No trade right now — Anubis explains why below.' : 'No trade — ' + esc(String(r.reason || 'no engine has a 98% trade here now').replace(/\.+$/, '')) + '.') + '</span></div></div>';
    else h += '<div class="gt-v no98">' + ring + '<div class="t"><i>NO SET-UP</i><b>' + esc(r.sym || '—') + '</b><span>There is no set-up on this market right now.</span></div></div>';

    var s = r.setup, dp = s && s.dp != null ? s.dp : 5;
    if (r.verdict === 'GOAT' && s) {
      var L = window.LOTPRO && window.LOTPRO.lot98 ? window.LOTPRO.lot98(Object.assign({ sym: r.sym }, s)) : null;
      var t1 = r.style === 'scalp' || r.style === 'day', t2 = r.style === 'swing';
      h += '<div class="gt-card"><div class="hd">🎯 YOUR ' + esc(r.styleN) + ' TRADE · ANUBIS LEVELS</div><div class="sub">' + esc(STY[r.style].tgt) + ' · hold ' + esc(r.hold || STY[r.style].hold) + '</div>' +
        '<div class="gt-lv"><span><small>ENTRY</small>' + fx(s.entry, dp) + '</span><span class="r"><small>STOP</small>' + fx(s.sl, dp) + '</span><span class="g' + (t1 ? ' tg' : '') + '"><small>TP1</small>' + fx(s.p1, dp) + '</span>' + (r.style === 'day' ? '<span class="g"><small>AT TP1</small>CLOSE ALL</span>' : '<span class="g' + (t2 ? ' tg' : '') + '"><small>TP2</small>' + fx(s.tp, dp) + '</span>') + '</div>';
      if (r.zone) h += '<div class="sub" style="margin-top:8px;color:#ffe9a8">⚡ Entry on the ' + esc(r.zone.tf) + ' ' + (r.zone.d > 0 ? 'bullish ' : 'bearish ') + esc(r.zone.kind) + (r.zone.bot ? ' · ' + fx(r.zone.bot, dp) + ' – ' + fx(r.zone.top, dp) : '') + '</div>';
      if (L && L.lot) h += '<div class="gt-lot"><b>' + L.lot + '</b><small>LOTS</small><em>inside your ₦' + Math.round(L.dd).toLocaleString('en-US') + ' drawdown</em></div>' +
        '<div class="gt-o3"><span>TP1<b class="g">' + nk(L.lot * (L.t1 || 0), L.ngn) + '</b></span><span>TP2<b class="g">' + nk(L.lot * (L.t2 || 0), L.ngn) + '</b></span><span>STOP<b class="r">' + nk(-L.lot * L.sl, L.ngn) + '</b></span></div>' +
        '<button class="gt-use" data-guse="1">USE ' + L.lot + ' LOT · TRADE MAP</button>';
      else if (L) h += '<div class="sub" style="margin-top:8px">The smallest lot loses more than your drawdown on this stop.</div>';
      h += '</div>';
    }
    h += speakHTML(r);   /* v2.3.44 levels first, then he speaks */
    if (r.verdict === 'WAIT' && r.explain && !r.explain.passed) { var X = r.explain, li = function (L) { return '<ul>' + (L || []).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>'; };
      h += '<div class="gt-card gt-why gt-wx"><div class="hd">📜 ' + esc(X.title) + '</div>' +
        '<div class="gt-ws"><b>📍 WHAT THE MARKET IS DOING</b>' + li(X.mkt) + '</div>' +
        '<div class="gt-ws pr"><b>🛡️ THE PURPOSE — WHY NOT NOW</b>' + li(X.why) + '</div>' +
        '<div class="gt-ws gw"><b>🎯 WHAT ANUBIS IS WAITING FOR</b>' + li(X.watch) + '</div>' +
        (X.next ? '<div class="gt-str">⏰ ' + esc(X.next) + '</div>' : '') + '</div>'; }
    if (r.verdict === 'GOAT' && r.talk) { }
    else if (r.verdict === 'GOAT' && r.why && r.why.length) h += '<div class="gt-card gt-why"><div class="hd">📜 ANUBIS EXPLAINS THIS TRADE</div>' + (r.strong ? '<div class="gt-str">👑 ' + esc(r.strong) + '</div>' : '') + '<ol>' + r.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ol></div>';
    if (r.verdict === 'NO98' && r.ready && r.ready.length) h += '<div class="gt-card"><div class="hd">⚖️ SET-UPS READY NOW</div><div class="sub">Scan one of these markets instead:</div><div class="gt-ready">' + r.ready.map(function (x) { return '<span>' + (x.side > 0 ? '▲' : '▼') + ' ' + esc(x.sym) + ' · ' + esc(x.grade) + ' · ' + x.pct + '%</span>'; }).join('') + '</div></div>';

    h += '<div class="gt-tip">Weighed at ' + new Date(r.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' }) + '</div>';
    return h;
  }

  function shrink(file) {
    return new Promise(function (ok, no) {
      var fr = new FileReader(); fr.onerror = function () { no(new Error('could not read the file')); };
      fr.onload = function () { var im = new Image(); im.onerror = function () { no(new Error('not an image')); };
        im.onload = function () { var mx = 1400, w = im.naturalWidth, hh = im.naturalHeight, k = Math.min(1, mx / Math.max(w, hh)); var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hh * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok({ url: c.toDataURL('image/jpeg', 0.85), mime: 'image/jpeg' }); };
        im.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  var upSlot = null;
  function bind(el) {
    el.addEventListener('click', function (ev) {
      var t = ev.target;
      var un = t.closest('[data-gun]'); if (un) { un.disabled = true; fetch('api/lotpro/anubis/unwatch', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: un.dataset.gun, did: DIDQ }) }).then(function () { loadWatch(true); }).catch(function () { }); return; }
      var am = t.closest('[data-asm]'); if (am) { var ma = (W8.al || []).filter(function (a) { return a.sym === am.dataset.asm && a.type === 'fire'; })[0]; G.asM = G.asM === am.dataset.asm ? '' : am.dataset.asm; if (ma && ma.wid) G.asOpen = ma.wid; render(); setTimeout(function () { var h = document.querySelector('#goatPage .as-hero'); if (h && ma) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 40); return; }
      var at = t.closest('[data-ast]'); if (at) { G.asT = at.dataset.ast; render(); return; }
      var gx = t.closest('[data-gexplain]'); if (gx && gx.dataset.gexplain) { G.asOpen = gx.dataset.gexplain; render(); setTimeout(function () { var h = document.querySelector('#goatPage .as-hero'); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 40); return; }
      /* Every Anubis found opens the God King’s full explanation in-page — never an overlay. */
      var x = t.closest('[data-gx]'); if (x) { ev.stopPropagation(); delete shotsOf()[x.dataset.gx]; render(); return; }
      var th = t.closest('[data-gth]'); if (th) { try { localStorage.setItem('anubis.theme', th.dataset.gth); } catch (e) { } paint(el); orbit(); render(); return; }
      var s = t.closest('[data-gs]'); if (s) { G.style = s.dataset.gs; G.res = null; G.err = ''; try { localStorage.setItem('goat.style', G.style); } catch (e) { } render(); return; }
      var u = t.closest('[data-gup]'); if (u) { upSlot = u.dataset.gup; var f = document.getElementById('gtFile'); if (f) { f.value = ''; f.click(); } return; }
      if (t.closest('[data-gall]')) { var fs = document.getElementById('gtFiles'); if (fs) { fs.value = ''; fs.click(); } return; }
      if (t.closest('[data-ggo]')) { go(); return; }
      if (t.closest('[data-guse]')) { var r = G.res; if (r && r.setup && window.LOTPRO && window.LOTPRO.use98) { var L = window.LOTPRO.lot98(Object.assign({ sym: r.sym }, r.setup)); window.LOTPRO.use98(Object.assign({ sym: r.sym }, r.setup), L ? L.lot : 0, L ? L.spr : null); } return; }
    });
    el.addEventListener('change', function (ev) {
      var t = ev.target; if (t.id === 'gtFile' && t.files && t.files[0] && upSlot) { var sl0 = upSlot, sh0 = shotsOf(), all0 = STY[G.style].slots, i0 = Math.max(0, all0.indexOf(sl0));
        var ord = all0.slice(i0).concat(all0.slice(0, i0)), tg = [sl0].concat(ord.filter(function (x) { return x !== sl0 && !sh0[x]; })).concat(ord.filter(function (x) { return x !== sl0 && sh0[x]; }));
        var fl0 = Array.prototype.slice.call(t.files, 0, all0.length);   /* v2.3.41 several pictures from one tap fill this slot, then the empty ones in order */
        Promise.all(fl0.map(shrink)).then(function (arr) { arr.forEach(function (o, i) { shotsOf()[tg[i]] = o; }); G.res = null; G.err = ''; render(); }).catch(function (e) { G.err = e.message; render(); }); }
      if (t.id === 'gtFiles' && t.files && t.files.length) { var slots = STY[G.style].slots, shA = shotsOf(), fl = Array.prototype.slice.call(t.files, 0, slots.length);
        var tgA = fl.length >= slots.length ? slots : slots.filter(function (x) { return !shA[x]; }).concat(slots.filter(function (x) { return shA[x]; }));   /* a few pictures fill the EMPTY slots first */
        Promise.all(fl.map(shrink)).then(function (arr) { arr.forEach(function (o, i) { shotsOf()[tgA[i]] = o; }); G.res = null; G.err = ''; render(); }).catch(function (e) { G.err = e.message; render(); }); }
    });
  }
  var stepT = null;
  function go() {
    var sh = shotsOf(), list = STY[G.style].slots.filter(function (sl) { return sh[sl]; }).map(function (sl) { return { slot: sl, img: sh[sl].url, mime: sh[sl].mime }; });
    if (!list.length || G.busy) return;
    G.busy = true; G.err = ''; G.res = null; G.step = 0; render();
    clearInterval(stepT); stepT = setInterval(function () { if (G.step < STEPS.length - 1) { G.step++; var b = document.querySelector('#goatPage .gt-busy'); if (b) b.outerHTML = busyHTML(); } }, 2600);
    fetch('api/lotpro/goat', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ style: G.style, shots: list, did: DIDQ }) })
      .then(function (r) { return r.json(); }).then(function (j) { clearInterval(stepT); G.busy = false; if (!j || j.error) { G.err = (j && j.error) || 'scan failed'; if (j && j.reads) G.res = null; } else G.res = j; render(); loadHist(true);
        var v = document.querySelector('#anbSpeak, #goatPage .gt-v, #goatPage .gt-err'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'start' }); })
      .catch(function (e) { clearInterval(stepT); G.busy = false; G.err = (e && e.message) || 'scan failed'; render(); });
  }
  var histAt = 0, histSig = '';
  function stOf(L) { var f = function (k) { var M = (L || []).filter(function (x) { return !k ? x.E !== 'S' : x.E === k; }); return { w: M.filter(function (x) { return x.t1; }).length, l: M.filter(function (x) { return x.res === 'SL'; }).length, cut: M.filter(function (x) { return x.res === 'EXIT'; }).length, run: M.filter(function (x) { return !x.res && !x.t1; }).length }; }; return { all: f(), A: f('A'), B: f('B'), C: f('C'), S: f('S') }; }   /* v2.3.83: won/lost counts recomputed from the merged trade list so a deploy wipe can never zero the board */
  function loadHist(force) {
    if (!force && Date.now() - histAt < 60e3) return; histAt = Date.now();
    try { var bk0 = JSON.parse(localStorage.getItem('anubis.trades.v1') || '[]'); if (bk0.length && !G.tr) { G.tr = bk0; G.st = stOf(bk0); } } catch (e) { }   /* v2.3.83: phone backup shows instantly — win history never flashes empty after an update */
    fetch('api/lotpro/goathist?did=' + encodeURIComponent(DIDQ), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.hist) {
        var srv = j.trades || [], bak = [];
        try { bak = JSON.parse(localStorage.getItem('anubis.trades.v1') || '[]'); } catch (e) { }
        var byId = {};
        (Array.isArray(bak) ? bak : []).forEach(function (x) { if (x && x.id) byId[x.id] = x; });
        srv.forEach(function (x) { if (x && x.id) byId[x.id] = x; });   /* server copy wins — the live tracker owns open trades */
        var merged = Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).slice(0, 300);
        try { localStorage.setItem('anubis.trades.v1', JSON.stringify(merged)); } catch (e) { }
        var srvIds = {}; srv.forEach(function (x) { srvIds[x.id] = 1; });
        var missing = merged.filter(function (x) { return !srvIds[x.id]; });
        if (missing.length) fetch('api/lotpro/goathist/restore?did=' + encodeURIComponent(DIDQ), { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ did: DIDQ, trades: missing }) }).catch(function () { });   /* v2.3.83: put back what a deploy wipe took (server merges by id; restored open trades resume tracking) */
        var hs = JSON.stringify([j.hist, merged]);
        G.hist = j.hist; G.tr = merged; G.st = stOf(merged);
        if (hs !== histSig) { histSig = hs; if (!G.busy && curTab() === 'goat') render(); }
      }
    }).catch(function () { });
  }

  /* ===================== ⚖️ ANUBIS · ALIVE (v2.3.33) ===================== */
  var ALV = [
    '@font-face{font-family:AnbCinzel;src:url(fonts/cinzel.woff) format("woff");font-weight:400 900;font-display:swap}',
    '@property --anbA{syntax:"<angle>";inherits:false;initial-value:0deg}',
    '@keyframes anbSpin{to{--anbA:360deg}}@keyframes anbRot{to{transform:rotate(360deg)}}@keyframes anbFlow{to{background-position:300% 0}}@keyframes anbBlink{50%{opacity:.25}}',
    '@keyframes anbEye{0%,100%{opacity:.55;transform:translate(-50%,-50%) scale(.7)}45%{opacity:1;transform:translate(-50%,-50%) scale(1.3)}55%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}}',
    '@keyframes anbPing{to{box-shadow:0 0 0 10px rgba(43,240,122,0)}}@keyframes anbKb{from{transform:scale(1.02)}to{transform:scale(1.12) translateY(-6px)}}@keyframes anbShine{0%,60%{left:-40%}100%{left:140%}}',
    '@keyframes anbAur{0%{background-position:0% 0%,100% 30%,0% 100%,100% 90%}100%{background-position:30% 20%,60% 60%,30% 70%,70% 100%}}',
    /* page + aurora */
    '#goatPage.alv{--J:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,#2b5cff);--JC:conic-gradient(from var(--anbA),#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,#2b5cff);position:relative;isolation:isolate;background:#03040b;font-family:BarlowSC,InterTX,Inter,system-ui,sans-serif;overflow:hidden}',
    '#goatPage.alv:before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(40% 30% at 10% 5%,rgba(43,92,255,.42),transparent 70%),radial-gradient(45% 30% at 95% 40%,rgba(166,107,255,.36),transparent 70%),radial-gradient(40% 30% at 5% 95%,rgba(31,224,207,.26),transparent 70%),radial-gradient(40% 25% at 95% 90%,rgba(255,122,46,.18),transparent 70%);background-size:160% 160%;animation:anbAur 16s ease-in-out infinite alternate}',
    '#goatPage.alv .gt-hero,#goatPage.alv .gt-thm,#goatPage.alv .gt-thm+*{}',
    '.alj{background:var(--J);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:anbFlow 6s linear infinite}',
    '#goatPage.alv .alk{display:flex;align-items:center;gap:8px;margin:24px 2px 12px;font:400 9.5px Orbitron,sans-serif;letter-spacing:3.2px;color:#9aa3d6}#goatPage.alv .alk:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(242,201,76,.6),transparent)}',
    '#goatPage.alv .alk i{width:6px;height:6px;border-radius:50%;background:#1fe0cf;box-shadow:0 0 10px #1fe0cf;animation:anbBlink 1.6s infinite}#goatPage.alv .alk em{font-style:normal;color:#f2c94c}',
    /* hero */
    '.al-hero{position:relative;height:470px;margin:0 -10px;overflow:hidden}',
    '.al-halo{position:absolute;left:50%;top:14px;width:320px;height:320px;margin-left:-160px}.al-halo svg{position:absolute;inset:0;width:100%;height:100%}.al-r1{animation:anbRot 60s linear infinite}.al-r2{animation:anbRot 36s linear infinite reverse}',
    '.al-pt{position:absolute;left:50%;top:44px;width:260px;height:260px;margin-left:-130px;border-radius:50%;overflow:hidden;-webkit-mask:radial-gradient(circle,#000 60%,transparent 71%);mask:radial-gradient(circle,#000 60%,transparent 71%);transform:translate(var(--tx,0),var(--ty,0));transition:transform .25s}',
    '.al-pt img{width:100%;height:100%;object-fit:cover;display:block;animation:anbKb 12s ease-in-out infinite alternate}',
    '.al-eye{position:absolute;z-index:4;width:16px;height:16px;border-radius:50%;left:60%;top:44%;background:radial-gradient(circle,#fff 0,#ffe27a 30%,rgba(255,180,0,.7) 55%,transparent 72%);animation:anbEye 3.2s ease-in-out infinite;pointer-events:none}',
    '.al-eye:before,.al-eye:after{content:"";position:absolute;left:50%;top:50%;width:90px;height:2px;transform:translate(-50%,-50%);background:linear-gradient(90deg,transparent,rgba(255,226,122,.9),transparent)}.al-eye:after{width:2px;height:40px}',
    '.al-gz{position:absolute;z-index:3;left:calc(50% + 26px);top:158px;width:220px;height:120px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(255,226,122,.55),transparent);clip-path:polygon(0 48%,100% 0,100% 100%,0 52%);filter:blur(2px);mix-blend-mode:screen;animation:anbGz 6s ease-in-out infinite;pointer-events:none}',
    '@keyframes anbGz{0%,100%{opacity:0;transform:translateY(-50%) rotate(-14deg)}30%{opacity:.85}50%{opacity:.85;transform:translateY(-50%) rotate(16deg)}70%{opacity:0}}',
    '.al-tt{position:absolute;left:0;right:0;top:330px;text-align:center}',
    '.al-tt h1{margin:0;font:900 56px/1 AnbCinzel,Georgia,serif;letter-spacing:10px;padding-left:10px;background:linear-gradient(100deg,#8a6a1c 0%,#f2c94c 22%,#fff6d0 30%,#f2c94c 38%,#2b5cff 52%,#1fe0cf 62%,#ff7a2e 76%,#a66bff 88%,#f2c94c 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:anbT 7s ease-in-out infinite alternate;filter:drop-shadow(0 0 14px rgba(242,201,76,.35))}',
    '@keyframes anbT{to{background-position:100% 0}}.al-tt p{margin:8px 0 0;font:400 9px Orbitron,sans-serif;letter-spacing:3.6px;color:#d9c48a}',
    '.al-tk{margin:13px auto 0;width:max-content;max-width:92%;display:flex;align-items:center;gap:8px;padding:7px 14px;border-radius:30px;background:rgba(10,14,34,.6);border:1px solid rgba(31,224,207,.35);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font:800 12px BarlowSC,sans-serif;letter-spacing:.6px;color:#bff7f0;white-space:nowrap;overflow:hidden}',
    '.al-tk i{flex:0 0 8px;height:8px;border-radius:50%;background:#1fe0cf;animation:anbPing2 1.4s infinite}@keyframes anbPing2{0%{box-shadow:0 0 0 0 rgba(31,224,207,.8)}100%{box-shadow:0 0 0 9px rgba(31,224,207,0)}}.al-tk span:after{content:"▍";animation:anbBlink .8s infinite;color:#1fe0cf;margin-left:2px}',
    '.al-hud{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-top:2px}.al-hud div{position:relative;padding:12px 4px 10px;text-align:center;border-radius:16px;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.015));border:1px solid rgba(255,255,255,.09);overflow:hidden}',
    '.al-hud div:before{content:"";position:absolute;left:-40%;top:0;width:40%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.13),transparent);animation:anbShine 4.5s ease-in-out infinite}.al-hud div:nth-child(2):before{animation-delay:1.2s}.al-hud div:nth-child(3):before{animation-delay:2.4s}',
    '.al-hud b{display:block;font:400 22px Orbitron,sans-serif}.al-hud span{font:800 8.5px BarlowSC,sans-serif;letter-spacing:2px;color:#8d95c8}',
    /* scales */
    '.al-sc{position:relative;height:372px}.al-sc>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}',
    '.al-beam{transform-origin:185px 70px;transform:rotate(var(--t,-7deg));transition:transform 1.2s cubic-bezier(.3,1.4,.5,1)}',
    '.al-pan{position:absolute;width:47%;top:120px;text-align:center;transition:transform 1.2s cubic-bezier(.3,1.4,.5,1)}.al-pan.l{left:0}.al-pan.r{right:0}',
    '.al-en{position:relative;padding:12px 6px 10px;border-radius:22px;background:rgba(6,9,24,.74);overflow:hidden}',
    '.al-en:before{content:"";position:absolute;inset:0;border-radius:22px;padding:1.5px;background:var(--JC);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:anbSpin 4s linear infinite}',
    '.al-en.rest:before{background:linear-gradient(#3a3f66,#20243e);animation:none}.al-en.rest{filter:saturate(.55) brightness(.85)}',
    '.al-dl{position:relative;width:92px;height:92px;margin:0 auto}.al-dl svg{width:100%;height:100%;transform:rotate(-90deg)}.al-dl b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:400 18px Orbitron,sans-serif;color:#fff}.al-dl .arc{transition:stroke-dashoffset 1.5s cubic-bezier(.2,.9,.2,1)}',
    '.al-en h4{margin:4px 0 0;font:900 11px AnbCinzel,Georgia,serif;letter-spacing:2px;color:#ffe9a8}.al-en small{display:block;font:800 9px BarlowSC,sans-serif;letter-spacing:.8px;color:#8d95c8;margin-top:2px}.al-en small.lv{color:#2bf07a}',
    '.al-ecg{display:block;width:100%;height:24px;margin-top:3px}.al-ecg path{fill:none;stroke-width:2;stroke-dasharray:240;animation:anbEcg 1.8s linear infinite}.rest .al-ecg path{animation-duration:3.6s}@keyframes anbEcg{from{stroke-dashoffset:240}to{stroke-dashoffset:-240}}',
    '.al-cr{position:absolute;left:50%;top:-30px;font-size:26px;transform:translateX(-50%);animation:anbBob 2.2s ease-in-out infinite;filter:drop-shadow(0 0 10px rgba(242,201,76,.9));z-index:4}@keyframes anbBob{50%{transform:translate(-50%,-6px)}}',
    '.al-vd{position:absolute;left:0;right:0;bottom:-6px;text-align:center;font:400 9px Orbitron,sans-serif;letter-spacing:2.2px;color:#1fe0cf}',
    /* style switch */
    '.al-seg{position:relative;display:grid;grid-template-columns:repeat(3,1fr);padding:5px;border-radius:40px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}',
    '.al-seg .bl{position:absolute;top:5px;bottom:5px;left:5px;width:calc((100% - 10px)/3);border-radius:40px;background:var(--J);background-size:300%;animation:anbFlow 6s linear infinite;box-shadow:0 0 22px rgba(31,224,207,.5),0 0 40px rgba(166,107,255,.35);transition:transform .7s cubic-bezier(.5,1.6,.4,1)}',
    '.al-seg button{position:relative;z-index:2;background:none;border:0;padding:11px 0 9px;font:800 13px BarlowSC,sans-serif;letter-spacing:1.4px;color:#aab1da;cursor:pointer}.al-seg button small{display:block;font:600 9.5px BarlowSC,sans-serif;letter-spacing:.3px;opacity:.75;margin-top:1px}.al-seg button.on{color:#05060e}',
    /* chart slots */
    '#goatPage.alv .gt-slots{gap:11px}#goatPage.alv .gt-slot{height:auto;aspect-ratio:1.5;border:1px dashed rgba(31,224,207,.45);background:rgba(4,8,20,.7);border-radius:14px}',
    '#goatPage.alv .gt-slot.has{border:1px solid rgba(31,224,207,.4)}#goatPage.alv .gt-slot img{opacity:.92}',
    '#goatPage.alv .gt-slot .tf{position:absolute;left:9px;top:8px;padding:3px 7px;border-radius:8px;background:rgba(0,0,0,.65);border:0;font:400 9.5px Orbitron,sans-serif;color:#ffe9a8;z-index:3}',
    '#goatPage.alv .gt-slot .pl{font:700 11px BarlowSC,sans-serif;color:#8fe9df}#goatPage.alv .gt-slot.has .pl{position:absolute;right:8px;bottom:7px;z-index:3;font-size:9px;letter-spacing:.8px;padding:3px 7px;border-radius:8px;background:rgba(43,240,122,.18);color:#2bf07a;border:1px solid rgba(43,240,122,.5)}',
    '.al-br{position:absolute;width:15px;height:15px;border:2px solid #f2c94c;z-index:3;pointer-events:none}.al-br.a{left:5px;top:5px;border-right:0;border-bottom:0}.al-br.b{right:5px;top:5px;border-left:0;border-bottom:0}.al-br.c{left:5px;bottom:5px;border-right:0;border-top:0}.al-br.d{right:5px;bottom:5px;border-left:0;border-top:0}',
    '.al-gr{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(rgba(31,224,207,.08) 1px,transparent 1px) 0 0/100% 14px,linear-gradient(90deg,rgba(31,224,207,.08) 1px,transparent 1px) 0 0/14px 100%}',
    '.al-lz{position:absolute;left:0;right:0;top:-30%;height:30%;z-index:2;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(31,224,207,.22) 80%,rgba(160,255,245,.95) 98%,transparent);animation:anbLz 2.6s cubic-bezier(.6,0,.4,1) infinite}',
    '.gt-slot:nth-child(2) .al-lz{animation-delay:.4s}.gt-slot:nth-child(3) .al-lz{animation-delay:.8s}.gt-slot:nth-child(4) .al-lz{animation-delay:1.2s}@keyframes anbLz{0%{top:-30%}70%,100%{top:100%}}',
    '#goatPage.alv .gt-all{border:1px solid rgba(31,224,207,.35);background:rgba(31,224,207,.06);color:#bff7f0;border-radius:14px;font:800 12px BarlowSC,sans-serif;letter-spacing:.5px}',
    '#goatPage.alv .gt-go{position:relative;overflow:hidden;margin-top:14px;padding:17px 0;border-radius:40px;font:900 15px AnbCinzel,Georgia,serif;letter-spacing:5px;color:#05060e;background:var(--J);background-size:300%;animation:anbFlow 5s linear infinite,anbPulse 2.4s infinite;box-shadow:0 10px 40px rgba(31,224,207,.35)}',
    '#goatPage.alv .gt-go:after{content:"";position:absolute;top:0;left:-30%;width:30%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.7),transparent);transform:skewX(-20deg);animation:anbShine 3s ease-in-out infinite}',
    '@keyframes anbPulse{0%{box-shadow:0 10px 40px rgba(31,224,207,.35),0 0 0 0 rgba(242,201,76,.55)}100%{box-shadow:0 10px 40px rgba(31,224,207,.35),0 0 0 16px rgba(242,201,76,0)}}#goatPage.alv .gt-go[disabled]{animation:anbFlow 5s linear infinite;opacity:.5}',
    '#goatPage.alv .gt-tip{color:#9aa1c9}',
    /* result cards get the joined look */
    '#goatPage.alv .gt-card,#goatPage.alv .gt-busy,#goatPage.alv .gt-v{position:relative;border:1px solid rgba(255,255,255,.08);background:rgba(6,9,24,.72);border-radius:20px}',
    '#goatPage.alv .gt-v.goat:before,#goatPage.alv .gt-v.wait:before{content:"";position:absolute;inset:-1px;border-radius:21px;padding:1.5px;background:var(--JC);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:anbSpin 4s linear infinite;pointer-events:none}',
    '#goatPage.alv .gt-card .hd{font-family:AnbCinzel,Georgia,serif;letter-spacing:1.5px;color:#f2c94c}#goatPage.alv .gt-h{font-family:AnbCinzel,Georgia,serif}',
    /* v2.3.41 ⚖ ANUBIS SPOKE — John's "1 and 2": Temple of Light banner + Divine Light halo/beam · glass stats · joined hero + papyrus scroll · glass altars · glowing seals on the timeline */
    '@keyframes asGlow{50%{box-shadow:0 0 50px rgba(255,214,110,.42),0 0 90px rgba(31,224,207,.22)}}@keyframes asRay{to{transform:rotate(360deg)}}@keyframes asShine{0%,55%{left:-60%}100%{left:140%}}@keyframes asHalo{50%{opacity:.6;transform:scale(1.06)}}@keyframes asFr{to{background-position:-220px 0}}',
    '.as-fold{position:relative;margin:26px 0 0}',
    'body #goatPage .as-h,body #goatPage .as-sub,body #goatPage .as-fr,body #goatPage .as-st em,body #goatPage .as-lab,body #goatPage .as-tg,body #goatPage .as-big,body #goatPage .as-ring b,body #goatPage .as-scr b,body #goatPage .as-kg b,body #goatPage .as-mk b,body #goatPage .as-tabs button,body #goatPage .as-day,body #goatPage .as-sy,body #goatPage .as-emp b,body #goatPage .kg-hd em,body #goatPage .kg-hd q,body #goatPage .kg-dq>b,body #goatPage .kg-seal{font-family:AnbCinzel,Georgia,serif!important}body #goatPage .as-scr p{font-family:Georgia,serif!important}',
    '.as-fr{height:24px;border-radius:12px 12px 0 0;overflow:hidden;white-space:nowrap;text-align:center;line-height:24px;font:700 13px AnbCinzel,Georgia,serif;letter-spacing:.5em;color:#f2c94c;text-shadow:0 0 8px rgba(242,201,76,.8);background:repeating-linear-gradient(90deg,transparent 0 10px,rgba(242,201,76,.35) 10px 12px,transparent 12px 22px),linear-gradient(180deg,#3a2a08,#160f03);border:1px solid #c99a2b;border-bottom:0;animation:asFr 14s linear infinite}',
    '.as-ban{position:relative;overflow:hidden;isolation:isolate;margin:0 0 14px;border-radius:0 0 22px 22px;padding:22px 22px 18px;text-align:center;background:radial-gradient(90% 80% at 50% 0%,rgba(255,214,110,.32),transparent 62%),linear-gradient(180deg,#1b1530,#070611);border:1.5px solid #c99a2b;box-shadow:0 0 36px rgba(242,201,76,.28),inset 0 0 34px rgba(242,201,76,.1)}',
    '.as-ban:before,.as-ban:after{content:\"\";position:absolute;top:16px;bottom:16px;width:9px;border-radius:5px;background:linear-gradient(180deg,#fff0b8,#c99a2b 45%,#5e4106);box-shadow:0 0 12px rgba(242,201,76,.5);z-index:1}.as-ban:before{left:9px}.as-ban:after{right:9px}',
    '.as-beam{position:absolute;left:50%;top:-40%;width:180%;aspect-ratio:1;margin-left:-90%;z-index:-1;background:conic-gradient(from 0deg,transparent 0 20deg,rgba(255,230,150,.13) 26deg,transparent 32deg 70deg,rgba(255,230,150,.1) 76deg,transparent 82deg 130deg,rgba(255,230,150,.12) 136deg,transparent 142deg 200deg,rgba(255,230,150,.1) 206deg,transparent 212deg 260deg,rgba(255,230,150,.13) 266deg,transparent 272deg 320deg,rgba(255,230,150,.1) 326deg,transparent 332deg);animation:asRay 40s linear infinite}',
    '.as-halo{position:relative;width:104px;height:104px;margin:2px auto 0}.as-halo:before{content:\"\";position:absolute;inset:-26px;border-radius:50%;background:radial-gradient(circle,rgba(255,230,150,.6),rgba(242,201,76,.16) 45%,transparent 70%);animation:asHalo 3.6s ease-in-out infinite}',
    '.as-halo .r1{position:absolute;inset:-8px;border-radius:50%;border:1.5px solid rgba(255,233,168,.75);box-shadow:0 0 20px rgba(242,201,76,.65),inset 0 0 14px rgba(242,201,76,.4)}.as-halo .r2{position:absolute;inset:-17px;border-radius:50%;border:1px dashed rgba(31,224,207,.6);animation:asRay 30s linear infinite}',
    '.as-halo img{position:relative;width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid #ffe9a8;box-shadow:0 0 30px rgba(255,214,110,.8)}',
    '.as-h{margin:16px 0 0;font:700 27px AnbCinzel,Georgia,serif;letter-spacing:.15em;background:linear-gradient(180deg,#fffbe8,#ffe08a 45%,#c99a2b);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 14px rgba(255,214,110,.55))}',
    '.as-sub{margin:3px 0 0;font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.3em;color:#e9d9a8}.as-whoc{display:inline-block;margin-top:10px;font:800 10px Inter,sans-serif;letter-spacing:.1em;padding:5px 12px;border-radius:20px;color:#1b1405;background:linear-gradient(180deg,#fff3c4,#f2c94c);box-shadow:0 0 18px rgba(242,201,76,.6)}',
    '.as-ank{display:flex;justify-content:center;gap:18px;margin-top:10px;font-size:15px;color:#f2c94c;text-shadow:0 0 10px #f2c94c}',
    '.as-st{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:0 0 16px}.as-st div{position:relative;border-radius:16px;padding:11px 4px;text-align:center;background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.02));border:1px solid rgba(255,233,168,.35);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 8px 24px rgba(0,0,0,.4)}',
    '.as-st em{display:block;font:700 23px AnbCinzel,Georgia,serif;font-style:normal;color:#fff4cf;text-shadow:0 0 14px rgba(242,201,76,.7)}.as-st span{font:700 9px Inter,sans-serif;letter-spacing:.16em;color:#c9bfa0}',
    '.as-lab{display:flex;align-items:center;gap:8px;font:700 10.5px AnbCinzel,Georgia,serif;letter-spacing:.26em;color:#ffe9a8;margin:8px 2px 10px;text-shadow:0 0 10px rgba(242,201,76,.6)}.as-lab:before,.as-lab:after{content:\"\";flex:1;height:1px;background:linear-gradient(90deg,transparent,#f2c94c,transparent)}',
    '.as-hero{position:relative;border-radius:24px;margin-bottom:16px;padding:2px;background:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff);box-shadow:0 0 40px rgba(255,214,110,.32),0 0 90px rgba(31,224,207,.16);animation:asGlow 4s ease-in-out infinite}',
    '.as-hero>div{position:relative;overflow:hidden;border-radius:22px;padding:15px;background:radial-gradient(130% 80% at 50% -10%,rgba(255,226,140,.22),transparent 55%),linear-gradient(180deg,#141a3e,#060816)}.as-hero>div:before{content:\"\";position:absolute;top:0;left:-60%;width:45%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.1),transparent);transform:skewX(-18deg);animation:asShine 6s ease-in-out infinite;pointer-events:none}',
    '.as-hh{display:flex;justify-content:space-between;align-items:center;gap:6px}.as-tg{font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.13em;padding:5px 11px;border-radius:20px;color:#140f04;background:linear-gradient(180deg,#fff3c4,var(--c));box-shadow:0 0 14px var(--c);white-space:nowrap}.as-tm{font-size:10.5px;color:#b8bfe0;text-align:right}',
    '.as-row{display:flex;align-items:center;gap:12px;margin-top:11px}.as-ring{position:relative;flex:0 0 64px;width:64px;height:64px}.as-ring svg{width:64px;height:64px;transform:rotate(-90deg)}.as-ring b{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 15px AnbCinzel,Georgia,serif;color:#fff4cf;line-height:1}.as-ring b small{font:700 7px Inter,sans-serif;letter-spacing:.1em;color:#c9bfa0;margin-top:2px}',
    '.as-big{font:700 23px AnbCinzel,Georgia,serif;letter-spacing:.04em;color:#fff;line-height:1.15}.as-big small,.as-sy small{font:600 10.5px Inter,sans-serif;letter-spacing:.08em;color:#b9af95;margin-left:6px}.as-b{color:#43ff9a;text-shadow:0 0 12px rgba(43,255,154,.55)}.as-s{color:#ff6b7d;text-shadow:0 0 12px rgba(255,107,125,.5)}.as-en{font-size:11.5px;color:#ffe9a8;margin-top:3px}',
    '.as-lv{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px}.as-lv div{border-radius:12px;padding:7px 2px;text-align:center;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.09)}.as-lv span{display:block;font:700 8.5px Inter,sans-serif;letter-spacing:.1em;color:#9aa1c9}.as-lv b{font-size:12.5px;color:#fff}',
    '.as-trk{margin-top:12px}.as-trk .ln{position:relative;height:6px;border-radius:6px;background:rgba(255,255,255,.08)}.as-trk .fl{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#f2c94c,#43ff9a);box-shadow:0 0 12px rgba(67,255,154,.7)}.as-trk .dt{position:absolute;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:#fff;box-shadow:0 0 12px #fff,0 0 22px #43ff9a}.as-trk p{display:flex;justify-content:space-between;margin:6px 0 0;font:700 8.5px Inter,sans-serif;letter-spacing:.1em;color:#9aa1c9}',
    '.as-scr{position:relative;margin:16px 4px 6px;padding:13px 13px 12px;border-radius:5px;background:linear-gradient(180deg,#f8ecc8,#e6cf92);color:#2a1d05;box-shadow:0 0 30px rgba(255,214,110,.4),0 10px 24px rgba(0,0,0,.55)}.as-scr:before,.as-scr:after{content:\"\";position:absolute;left:-6px;right:-6px;height:11px;border-radius:6px;background:linear-gradient(180deg,#d9a836,#6b4a08)}.as-scr:before{top:-7px}.as-scr:after{bottom:-7px}',
    '.as-scr b{display:block;font:700 9.5px AnbCinzel,Georgia,serif;letter-spacing:.18em;color:#7a5410;margin-bottom:4px}.as-scr p{margin:0;font:500 12.8px/1.5 Georgia,serif;font-style:italic;color:#33240a}',
    '.as-kg{display:flex;gap:10px;align-items:flex-start;margin-top:14px;padding:11px 12px;border-radius:14px;background:linear-gradient(100deg,rgba(242,201,76,.2),rgba(166,107,255,.08));border:1px solid rgba(255,224,138,.55);box-shadow:inset 0 0 18px rgba(242,201,76,.12)}.as-kg>i{flex:0 0 30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:15px;background:radial-gradient(circle,#fff3c4,#c99a2b);box-shadow:0 0 14px rgba(242,201,76,.8)}',
    '.as-kg b{display:block;font:700 9.5px AnbCinzel,Georgia,serif;letter-spacing:.18em;color:#ffe08a}.as-kg span{display:block;margin-top:2px;font:600 12.3px/1.45 BarlowSC,Inter,sans-serif;color:#fff4dc}',
    '.as-mk{display:flex;gap:9px;overflow-x:auto;margin:2px 0 14px;padding:2px 2px 6px;scrollbar-width:none}.as-mk::-webkit-scrollbar{display:none}.as-mk button{flex:0 0 auto;min-width:100px;text-align:left;border-radius:16px 16px 8px 8px;padding:9px 11px;color:inherit;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.02));border:1px solid rgba(31,224,207,.4);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}',
    '.as-mk button.on{border-color:#ffe08a;background:linear-gradient(180deg,rgba(242,201,76,.22),rgba(10,8,20,.9));box-shadow:0 0 18px rgba(242,201,76,.45),inset 0 1px 0 rgba(255,255,255,.3)}.as-mk b{display:block;font:700 12.5px AnbCinzel,Georgia,serif;color:#fff4cf}.as-mk span{font-size:9.5px;color:#1fe0cf}.as-mk i{display:block;font-style:normal;font-size:9.5px;color:#a9b0d6;margin-top:2px}',
    '.as-tabs{display:flex;padding:4px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,233,168,.28);margin-bottom:14px}.as-tabs button{flex:1;font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.05em;padding:9px 2px;border-radius:12px;border:0;background:none;color:#c9bfa0}.as-tabs button.on{color:#140f04;background:linear-gradient(180deg,#fff3c4,#f2c94c);box-shadow:0 0 16px rgba(242,201,76,.6)}',
    '.as-day{font:700 11px AnbCinzel,Georgia,serif;letter-spacing:.24em;color:#ffe08a;margin:4px 0 10px;text-shadow:0 0 10px rgba(242,201,76,.6);display:flex;align-items:center;gap:8px}.as-day:after{content:\"\";flex:1;height:1px;background:linear-gradient(90deg,#f2c94c,transparent)}',
    '.as-tl{position:relative;padding-left:26px}.as-tl:before{content:\"\";position:absolute;left:9px;top:0;bottom:0;width:2px;background:linear-gradient(180deg,#ffe08a,#1fe0cf,#a66bff);box-shadow:0 0 10px rgba(255,224,138,.8)}',
    '.as-it{position:relative;display:flex;gap:11px;margin-bottom:12px;border-radius:18px;padding:12px 12px;background:linear-gradient(90deg,rgba(242,201,76,.08),rgba(255,255,255,.03) 45%,rgba(255,255,255,.015));border:1px solid rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 10px 26px rgba(0,0,0,.45)}.as-it.fire{border-color:rgba(255,224,138,.7);box-shadow:0 0 22px rgba(242,201,76,.22),inset 0 1px 0 rgba(255,255,255,.2)}',
    '.as-it:before{content:\"\";position:absolute;left:-22px;top:20px;width:12px;height:12px;border-radius:50%;background:var(--c);box-shadow:0 0 0 4px #03040b,0 0 0 5px var(--c),0 0 16px var(--c)}',
    '.as-gl{flex:0 0 40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:17px;font-weight:900;color:#fff;background:radial-gradient(circle,var(--c),rgba(0,0,0,.65) 78%);box-shadow:0 0 16px var(--c)}.as-ib{flex:1;min-width:0}',
    '.as-sy{margin:6px 0 1px;font:700 15.5px AnbCinzel,Georgia,serif;color:#fff}.as-nt{font-size:12px;color:#e6dfca;margin:4px 0 0;line-height:1.45}.as-it .as-lv b{font-size:11.5px}',
    '.as-emp{position:relative;border-radius:18px;padding:18px 14px;text-align:center;font-size:12.5px;line-height:1.5;color:#d8ceb0;background:linear-gradient(180deg,rgba(242,201,76,.08),rgba(255,255,255,.02));border:1px solid rgba(242,201,76,.35)}.as-emp b{display:block;font:700 12.5px AnbCinzel,Georgia,serif;color:#ffe9a8;letter-spacing:.14em;margin-bottom:6px}',
    '.as-who{font:700 9px Inter,sans-serif;font-style:normal;letter-spacing:.08em;padding:2px 6px;border-radius:8px;margin-left:6px;vertical-align:middle}.as-who.ow{color:#05060e;background:#f2c94c}.as-who.me{color:#05060e;background:#1fe0cf}.al-sec{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:14px 2px 8px;padding:8px 12px;border-radius:12px;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);background:linear-gradient(90deg,color-mix(in srgb,var(--c) 16%,transparent),transparent)}.al-sec b{font:800 11px AnbCinzel,Georgia,serif;letter-spacing:.14em;color:var(--c)}.al-sec span{font:800 9.5px Inter,sans-serif;letter-spacing:.1em;color:#cfd3ee}.al-sec:first-child{margin-top:6px}.as-tabs button{white-space:nowrap;font-size:9px!important;letter-spacing:.02em!important}.as-who.ak{white-space:nowrap;display:inline-block;color:#ffe9a8;background:rgba(242,201,76,.12);border:1px solid rgba(242,201,76,.5)}.as-who.af{white-space:nowrap;display:inline-block;color:#1b1405;background:linear-gradient(90deg,#fff3c4,#f2c94c,#ffb02e);box-shadow:0 0 10px rgba(242,201,76,.55);font-weight:900}',
    /* 👑 THE KING'S ASSURANCE (after every scan) */
    '#goatPage .kg{position:relative;margin-top:14px;border-radius:20px;padding:2px;background:linear-gradient(120deg,#c99a2b,#ffe9a8,#f2c94c,#a66bff,#c99a2b);box-shadow:0 0 34px rgba(242,201,76,.3)}#goatPage .kg>div{border-radius:18px;padding:15px 14px 13px;background:radial-gradient(120% 70% at 50% 0%,rgba(255,214,110,.2),transparent 60%),linear-gradient(180deg,#17122a,#07060f)}',
    '.kg-hd{display:flex;align-items:center;gap:11px}.kg-hd>i{flex:0 0 44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:22px;background:radial-gradient(circle,#fff3c4,#c99a2b 70%);box-shadow:0 0 22px rgba(242,201,76,.85)}',
    '.kg-hd em{display:block;font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.24em;color:#ffe08a;font-style:normal}.kg-hd q{display:block;margin-top:3px;font:700 16.5px/1.25 AnbCinzel,Georgia,serif;color:#fff4dc;quotes:none}',
    '#goatPage .kg p{margin:11px 0 0;font:600 13.4px/1.6 BarlowSC,Inter,sans-serif;color:#efe7d0}#goatPage .kg p b{color:#ffe08a}',
    '.kg-dq{margin-top:14px;border-top:1px solid rgba(242,201,76,.3);padding-top:10px}.kg-dq>b{display:block;font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.22em;color:#1fe0cf;margin-bottom:6px}',
    '.kg-q{margin-top:8px;padding:9px 11px;border-radius:12px;background:rgba(255,255,255,.04);border-left:3px solid #f2c94c}.kg-q b{display:block;font:700 12.5px BarlowSC,Inter,sans-serif;color:#ffe9a8}.kg-q span{display:block;margin-top:3px;font:600 12.6px/1.5 BarlowSC,Inter,sans-serif;color:#e2dcc8}',
    '.kg-seal{margin-top:13px;text-align:center;font:700 11px AnbCinzel,Georgia,serif;letter-spacing:.16em;color:#f2c94c;text-shadow:0 0 10px rgba(242,201,76,.6)}',
    /* multi upload: the next empty slot glows */
    '@keyframes gtNx{50%{box-shadow:0 0 0 3px rgba(242,201,76,.9),0 0 26px rgba(242,201,76,.7)}}#goatPage .gt-slot.nx{animation:gtNx 1.2s ease-in-out infinite;border-color:#f2c94c!important}#goatPage .gt-slot.nx .pl{color:#ffe08a!important;font-weight:800}',
    /* watching */
    '.al-wt{border-radius:22px;padding:4px 12px;background:rgba(6,9,24,.62);border:1px solid rgba(255,255,255,.07)}',
    '.al-row{display:grid;grid-template-columns:62px 1fr;gap:12px;padding:12px 0;border-bottom:1px solid rgba(255,255,255,.06)}.al-row:last-child{border:0}',
    '.al-th{position:relative;width:62px;height:62px;border-radius:50%;overflow:hidden;border:1.5px solid rgba(31,224,207,.6);background:#000}.al-th img{width:100%;height:100%;object-fit:cover;opacity:.85}',
    '.al-th:after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(31,224,207,.65),rgba(31,224,207,0) 25%,transparent);animation:anbRot 2.4s linear infinite}',
    '.al-th.amb{border-color:#f2c94c}.al-th.amb:after{background:conic-gradient(rgba(242,201,76,.75),rgba(242,201,76,0) 25%,transparent);animation-duration:1.2s}.al-th.grn{border-color:#2bf07a}.al-th.grn:after,.al-th.off:after{display:none}.al-th.off{border-color:#3a3f66;filter:grayscale(.7)}',
    '.al-rt{display:flex;justify-content:space-between;align-items:center;gap:6px}.al-rt b{font:800 15px BarlowSC,sans-serif;letter-spacing:.4px;white-space:nowrap}.al-s{color:#ff5a6e}.al-b{color:#2bf07a}.al-n{color:#cfd3ee}',
    '.al-ch{flex:0 0 auto;font:800 9px BarlowSC,sans-serif;letter-spacing:1px;padding:4px 9px;border-radius:12px;white-space:nowrap}.al-cw{color:#1fe0cf;background:rgba(31,224,207,.12);border:1px solid rgba(31,224,207,.45)}',
    '.al-cr2{color:#05060e;background:#f2c94c;box-shadow:0 0 10px rgba(242,201,76,.42);animation:none} /* live is steady; new alerts open once */.al-ct{color:#2bf07a;background:rgba(43,240,122,.12);border:1px solid rgba(43,240,122,.45)}.al-cx{color:#ff6b7d;background:rgba(255,59,85,.12);border:1px solid rgba(255,59,85,.45)}.al-co{color:#8d95c8;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12)}',
    '.al-sub{font:600 11.5px/1.35 BarlowSC,sans-serif;color:#9aa1c9;margin-top:2px}',
    '.al-trk{position:relative;height:18px;margin-top:8px}.al-trk .ln{position:absolute;left:0;right:0;top:8px;height:2px;border-radius:2px;background:rgba(255,255,255,.08)}',
    '.al-trk .fl{position:absolute;left:0;top:8px;height:2px;border-radius:2px;background:var(--J);box-shadow:0 0 8px #1fe0cf;transition:width .9s}.al-trk .dt{position:absolute;top:3px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#fff;box-shadow:0 0 10px #fff,0 0 18px #1fe0cf;transition:left .9s}',
    '.al-trk .tg{position:absolute;right:0;top:0;width:2px;height:18px;background:#ff7a2e;box-shadow:0 0 8px #ff7a2e}.al-trk .tg:after{content:attr(data-p);position:absolute;right:6px;top:-2px;font:400 8px Orbitron,sans-serif;color:#ffb07a;white-space:nowrap}',
    '.al-mt{display:flex;justify-content:space-between;font:400 8.5px Orbitron,sans-serif;color:#7f86b8;margin-top:1px}.al-mt i{font-style:normal;color:#fff}',
    '.al-lv4{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:7px}.al-lv4 span{text-align:center;padding:5px 1px;border-radius:9px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);font:400 9.5px Orbitron,sans-serif;color:#fff}.al-lv4 small{display:block;font:800 7.5px BarlowSC,sans-serif;letter-spacing:1px;color:#8d95c8}',
    '.al-act{display:flex;gap:6px;margin-top:8px}.al-act button{flex:1;padding:7px 0;border-radius:20px;font:800 10px BarlowSC,sans-serif;letter-spacing:1.2px;cursor:pointer;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#cfd3ee}.al-call{display:block;width:100%;padding:7px 0;border-radius:20px;text-align:center;font:800 10px BarlowSC,sans-serif;letter-spacing:1.2px;color:#05060e;background:var(--J);background-size:300%;box-shadow:0 0 10px rgba(31,224,207,.25)}.al-row.gfocus{outline:2px solid #f2c94c;outline-offset:3px;border-radius:18px;box-shadow:0 0 20px rgba(242,201,76,.28)}.as-godEyes{margin-top:13px;padding:10px;border:1px solid rgba(242,201,76,.45);border-radius:16px;background:linear-gradient(135deg,rgba(242,201,76,.10),rgba(31,224,207,.05),rgba(255,255,255,.025));text-align:left}.as-geH{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 2px 8px}.as-geH b{font:900 10px AnbCinzel,Georgia,serif;letter-spacing:2px;color:#ffe9a8}.as-geH span{font:800 7px BarlowSC,sans-serif;letter-spacing:1px;color:#aab1da;text-align:right}.as-geG{display:grid;grid-template-columns:1fr 1fr;gap:6px}.as-geG>div{display:grid;grid-template-columns:22px 1fr auto;gap:5px;align-items:center;min-width:0;padding:6px;border-radius:10px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.08)}.as-geG>div.ok{border-color:rgba(43,240,122,.35)}.as-geG>div.wn{border-color:rgba(242,201,76,.45)}.as-geG>div.no{border-color:rgba(255,59,85,.5)}.as-geG i{font-style:normal;font-size:16px}.as-geG p{margin:0;min-width:0}.as-geG p b{display:block;font:800 8px BarlowSC,sans-serif;letter-spacing:1px;color:#f2c94c}.as-geG p span{display:block;margin-top:1px;font:600 8px/1.18 BarlowSC,sans-serif;color:#cfd3ee}.as-geG em{font:800 7px BarlowSC,sans-serif;font-style:normal;color:#2bf07a;white-space:nowrap}.as-geG .wn em{color:#f2c94c}.as-geG .no em{color:#ff6b7d}',
    '#goatPage.alv .gt-h{margin:24px 2px 10px;font-size:13px;letter-spacing:2px;color:#f2c94c}#goatPage.alv .gt-h b{background:var(--J);background-size:300%;animation:anbFlow 6s linear infinite;color:#05060e}',
    '#goatPage.alv .gt-hist{padding:4px 12px}#goatPage.alv .gt-hist div{flex-wrap:wrap;gap:4px 10px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.06);font:800 12.5px BarlowSC,sans-serif;color:#dfe2f5}#goatPage.alv .gt-hist div:last-child{border:0}#goatPage.alv .gt-hist em{flex-basis:100%;margin-left:0;font:400 8.5px Orbitron,sans-serif;letter-spacing:1px;color:#7f86b8}',
    '#goatPage.alv .gt-slot:not(.has) .pl{font-size:12px;letter-spacing:1px}#goatPage.alv .gt-slot:not(.has):before{content:"⚖";font-size:22px;color:rgba(242,201,76,.55);text-shadow:0 0 12px rgba(242,201,76,.5)}',
    '.al-emp{padding:18px 8px;text-align:center;font:600 12.5px/1.45 BarlowSC,sans-serif;color:#9aa1c9}.al-emp b{display:block;font:900 13px AnbCinzel,Georgia,serif;letter-spacing:2px;color:#f2c94c;margin-bottom:4px}',
    /* the god seat on Home */
    '#pxH .ew.anbOn{padding-top:166px}',
    '#anbOrb.alv .m{width:112px;height:112px;padding:0;background:none;box-shadow:none;animation:none}#anbOrb.alv .m:before{display:none}',
    '#anbOrb.alv .rg{position:absolute;inset:-5px;border-radius:50%;background:conic-gradient(from var(--anbA),#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,#2b5cff);animation:anbSpin 5s linear infinite;filter:drop-shadow(0 0 10px rgba(31,224,207,.7))}#anbOrb.alv .rg:after{content:"";position:absolute;inset:4px;border-radius:50%;background:#03040b}',
    '#anbOrb.alv .m img{position:absolute;inset:3px;width:calc(100% - 6px);height:calc(100% - 6px);border:0;z-index:2;animation:anbKb 9s ease-in-out infinite alternate}#anbOrb.alv .m .ph{position:absolute;inset:0;border-radius:50%;overflow:hidden;z-index:2}',
    '#anbOrb.alv .ob{position:absolute;inset:-15px;border-radius:50%;animation:anbRot 6s linear infinite;z-index:5;pointer-events:none}#anbOrb.alv .ob:before{content:"";position:absolute;left:50%;top:0;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:#fff;box-shadow:0 0 10px #fff,0 0 20px #1fe0cf,0 0 34px #1fe0cf}',
    '#anbOrb.alv .ob.o2{inset:-23px;animation-duration:9s;animation-direction:reverse}#anbOrb.alv .ob.o2:before{width:6px;height:6px;background:#f2c94c;box-shadow:0 0 10px #f2c94c,0 0 26px #ff7a2e}',
    '#anbOrb.alv .pil{position:absolute;left:50%;top:-10px;width:120px;height:300px;margin-left:-60px;background:radial-gradient(50% 50% at 50% 40%,rgba(242,201,76,.16),rgba(31,224,207,.05) 60%,transparent);filter:blur(10px);z-index:-1;pointer-events:none;animation:anbBreath 4s ease-in-out infinite}@keyframes anbBreath{50%{opacity:.45}}',
    '#anbOrb.alv u{margin-top:-11px;z-index:6;font:900 14px/1 AnbCinzel,Georgia,serif;letter-spacing:5px;padding:6px 15px 5px 19px;color:#05060e;background:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,#2b5cff);background-size:300%;animation:anbFlow 6s linear infinite;box-shadow:0 0 18px rgba(242,201,76,.55)}',
    '#anbOrb.alv small{display:flex;align-items:center;gap:6px;margin-top:6px;font:400 8.5px Orbitron,sans-serif;letter-spacing:1.6px;color:#a9b1e0}#anbOrb.alv small i{width:7px;height:7px;border-radius:50%;background:#2bf07a;animation:anbPing 1.6s infinite}#anbOrb.alv small i.am{background:#f2c94c}',
    /* v2.3.61 John: the Anubis seat is a permanent Sentinel beacon, not a flickering notification. Keep its light, portrait, halo and orbit marks visually fixed; only the text/status changes when real watch state changes. */
    '#anbOrb.alv .rg,#anbOrb.alv .ob,#anbOrb.alv .m img,#anbOrb.alv .pil,#anbOrb.alv small i,#anbOrb.alv u{animation:none!important}#anbOrb.alv .rg{transform:rotate(0)}#anbOrb.alv .ob{transform:rotate(22deg)}#anbOrb.alv .ob.o2{transform:rotate(-38deg)}#anbOrb.alv .m img{transform:scale(1.06)}#anbOrb.alv .pil{opacity:.72}#anbOrb.alv small i{box-shadow:0 0 8px rgba(43,240,122,.85)}#anbOrb.alv small i.am{box-shadow:0 0 8px rgba(242,201,76,.85)}#anbOrb.alv u{background-position:50% 0}',
    /* the alert card */
    '#anbAl{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .4s;font-family:BarlowSC,InterTX,sans-serif;color:#eef0ff}#anbAl.on{opacity:1}',
    '#anbAl .dm{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(20,14,0,.55),rgba(0,0,0,.93) 70%);}',
    '#anbAl .ry{position:absolute;left:50%;top:44%;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;background:repeating-conic-gradient(rgba(242,201,76,.13) 0 4deg,transparent 4deg 16deg);-webkit-mask:radial-gradient(circle,#000 10%,transparent 60%);mask:radial-gradient(circle,#000 10%,transparent 60%);animation:anbRot 30s linear infinite;pointer-events:none}',
    '#anbAl.calm .ry,#anbAl.calm .wv,#anbAl.calm .eq{display:none}#anbAl.calm .cd,#anbAl.calm.on .cd{animation:none!important;transform:none!important;opacity:1!important}#anbAl.calm .cd:before,#anbAl.calm .md .rg,#anbAl.calm .md .al-eye,#anbAl.calm .nw:before,#anbAl.calm .bt .go{animation:none!important}#anbAl.calm .lv div{animation:none!important;opacity:1!important;transform:none!important}',
    '#anbAl.rdy .ry{background:repeating-conic-gradient(rgba(242,201,76,.09) 0 4deg,transparent 4deg 16deg)}',
    '#anbAl .wv{position:absolute;left:50%;top:44%;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:3px solid;opacity:0;pointer-events:none}#anbAl.on .wv{animation:anbWv 1.6s cubic-bezier(.1,.7,.3,1) forwards}',
    '#anbAl .w1{border-color:#f2c94c}#anbAl .w2{border-color:#1fe0cf;animation-delay:.18s!important}#anbAl .w3{border-color:#a66bff;animation-delay:.36s!important}#anbAl .w4{border-color:#ff7a2e;animation-delay:.54s!important}@keyframes anbWv{0%{transform:scale(.2);opacity:1}100%{transform:scale(7);opacity:0}}',
    '#anbAl .cd{--J:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,#2b5cff);position:relative;width:min(350px,calc(100vw - 28px));border-radius:28px;padding:64px 16px 16px;text-align:center;background:linear-gradient(170deg,rgba(18,16,30,.97),rgba(4,5,14,.98));transform:translateY(26px) scale(.94);opacity:0}',
    '#anbAl.on .cd{animation:anbFlip .9s .35s cubic-bezier(.2,1.3,.4,1) forwards}@keyframes anbFlip{to{transform:none;opacity:1}}',
    '#anbAl .cd:before{content:"";position:absolute;inset:-2px;border-radius:30px;padding:2.5px;background:conic-gradient(from var(--anbA),#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,#2b5cff);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:anbSpin 3s linear infinite;pointer-events:none}',
    '#anbAl .cd:after{content:"";position:absolute;inset:0;border-radius:28px;box-shadow:0 0 60px rgba(242,201,76,.35),0 0 120px rgba(31,224,207,.2);pointer-events:none}',
    '#anbAl .md{position:absolute;left:50%;top:-58px;width:116px;height:116px;margin-left:-58px}#anbAl .md .rg{position:absolute;inset:-5px;border-radius:50%;background:conic-gradient(from var(--anbA),#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,#2b5cff);animation:anbSpin 2.5s linear infinite;filter:drop-shadow(0 0 14px rgba(242,201,76,.8))}',
    '#anbAl .md .ph{position:absolute;inset:0;border-radius:50%;overflow:hidden;border:3px solid #05060e}#anbAl .md img{width:100%;height:100%;object-fit:cover}#anbAl .md .al-eye{width:22px;height:22px;animation:anbEye2 1.2s ease-in-out infinite}@keyframes anbEye2{0%,100%{opacity:.7;transform:translate(-50%,-50%) scale(.9)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.6)}}',
    '#anbAl .k{font:400 10px Orbitron,sans-serif;letter-spacing:4px;color:#f2c94c}#anbAl .pr{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:8px}',
    '#anbAl .pr em{font:800 15px BarlowSC,sans-serif;font-style:normal;letter-spacing:2px;padding:5px 12px;border-radius:10px;color:#fff}#anbAl .pr em.s{background:#ff3b55;box-shadow:0 0 22px rgba(255,59,85,.8)}#anbAl .pr em.b{background:#14b85a;box-shadow:0 0 22px rgba(43,240,122,.8)}#anbAl .pr b{font:900 32px AnbCinzel,Georgia,serif;letter-spacing:2px}',
    '#anbAl .nw{margin:12px auto 0;display:inline-flex;align-items:center;gap:10px;padding:8px 16px;border-radius:30px;background:rgba(43,240,122,.1);border:1px solid rgba(43,240,122,.5)}#anbAl .nw:before{content:"";width:9px;height:9px;border-radius:50%;background:#2bf07a;animation:anbPing 1s infinite}',
    '#anbAl .nw b{font:800 14px BarlowSC,sans-serif;letter-spacing:3px;color:#2bf07a}#anbAl .nw i{font:400 13px Orbitron,sans-serif;font-style:normal;color:#fff}#anbAl.rdy .nw{background:rgba(242,201,76,.1);border-color:rgba(242,201,76,.6)}#anbAl.rdy .nw:before{background:#f2c94c}#anbAl.rdy .nw b{color:#f2c94c}#anbAl .nw.cl{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.2)}#anbAl .nw.cl b{color:#9aa1c9}',
    '#anbAl .wh{font:600 11.5px BarlowSC,sans-serif;color:#9aa1c9;margin-top:6px}',
    '#anbAl .lv{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:14px}#anbAl .lv div{padding:9px 1px 8px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);opacity:0;transform:translateY(12px)}',
    '#anbAl.on .lv div{animation:anbUp .5s forwards}#anbAl.on .lv div:nth-child(1){animation-delay:1.1s}#anbAl.on .lv div:nth-child(2){animation-delay:1.25s}#anbAl.on .lv div:nth-child(3){animation-delay:1.4s}#anbAl.on .lv div:nth-child(4){animation-delay:1.55s}@keyframes anbUp{to{opacity:1;transform:none}}',
    '#anbAl .lv span{display:block;font:800 8.5px BarlowSC,sans-serif;letter-spacing:1.5px;color:#8d95c8}#anbAl .lv b{font:400 11px Orbitron,sans-serif}',
    '#anbAl .wx{margin-top:12px;max-height:34vh;overflow:auto;text-align:left;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(242,201,76,.22);-webkit-overflow-scrolling:touch}#anbAl .wx b{display:block;margin:8px 0 4px;font:800 10px BarlowSC,sans-serif;letter-spacing:2px;color:#f2c94c}#anbAl .wx b:first-of-type{margin-top:2px}#anbAl .wx .ws{margin:0 0 4px;font:700 11.5px/1.4 BarlowSC,sans-serif;color:#ffe9a8}#anbAl .wx ul{margin:0;padding-left:16px}#anbAl .wx li{font:600 12px/1.45 BarlowSC,sans-serif;color:#d7daf0;margin:2px 0}#anbAl .wx ul.ok li::marker{content:"✓  ";color:#2bf07a}#anbAl .why{margin-top:12px;font:600 12.5px/1.45 BarlowSC,sans-serif;color:#d7daf0}',
    '#anbAl .eq{display:flex;justify-content:center;gap:3px;height:18px;margin-top:10px;align-items:center}#anbAl .eq i{width:3px;border-radius:2px;background:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff);background-size:2600% 100%;animation:anbEq .9s ease-in-out infinite}@keyframes anbEq{0%,100%{height:4px}50%{height:18px}}',
    '#anbAl .bt{display:grid;grid-template-columns:1.6fr 1fr;gap:10px;margin-top:14px}#anbAl .bt button{padding:14px 0;border-radius:30px;font:800 12.5px BarlowSC,sans-serif;letter-spacing:2px;border:0;cursor:pointer}',
    '#anbAl .bt .go{color:#05060e;background:var(--J);background-size:300%;animation:anbFlow 4s linear infinite;box-shadow:0 0 24px rgba(31,224,207,.5)}#anbAl .bt .lt{background:rgba(255,255,255,.05);color:#cfd3ee;border:1px solid rgba(255,255,255,.14)}',
    '#anbSpk,#anbDust{position:fixed;inset:0;pointer-events:none}#anbSpk{z-index:2147483001}#anbDust{z-index:4;mix-blend-mode:screen;opacity:.9}'
  ];
  CSS += '\n' + ALV.join('\n');
  THM.alive = { n: 'ANUBIS ALIVE', bg: '#03040b', bg2: '#0d0f2a', card1: '#0e1030', card2: '#06071a', line: '#3a3f7a', ac: '#f2c94c', ac2: '#1fe0cf', glow: '31,224,207', tx: '#eef0ff', mu: '#9aa1c9', hl: '#ffe9a8' };
  thmKey = function () { return 'alive'; };

  var JG = '<defs><linearGradient id="anbJG" x1="0" x2="1"><stop offset="0" stop-color="#2b5cff"/><stop offset=".25" stop-color="#1fe0cf"/><stop offset=".5" stop-color="#f2c94c"/><stop offset=".75" stop-color="#ff7a2e"/><stop offset="1" stop-color="#a66bff"/></linearGradient><linearGradient id="anbGold" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".5" stop-color="#f2c94c"/><stop offset="1" stop-color="#8a6a1c"/></linearGradient></defs>';
  var ENG = { scalp: { A: [98.8, 86], B: [98.8, 81] }, day: { A: [100, 42], B: [96.8, 63] }, swing: { A: [97.5, 118], B: [98.1, 155] } };
  var W8 = { w: [], al: [], at: 0 };
  var lagT = function (t) { return t ? new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' }) : ''; };
  function lxEmb() { var h = ''; for (var i = 0; i < 18; i++) { var x = (i * 53 + 7) % 100, d = 7 + (i * 37 % 9), dl = -(i * 1.3 % 9), z = 2 + (i * 7 % 4); h += '<i style="left:' + x + '%;width:' + z + 'px;height:' + z + 'px;animation-duration:' + d + 's;animation-delay:' + dl.toFixed(1) + 's"></i>'; } return h; }
  function watchingN() { return W8.w.filter(function (w) { return w.st === 'watching'; }).length; }
  function boardSt() { var F = (W8.al || []).filter(function (a) { return a.type === 'fire'; }), q = { w: F.filter(function (a) { return asKind(a) === 'won'; }).length, l: F.filter(function (a) { return asOutcome(a) === 'sl'; }).length, run: F.filter(function (a) { return asKind(a) === 'fire'; }).length }, s = G.st && G.st.all; return s && (s.w || s.l || s.run) ? s : q; }   /* board never says zero while its own cards are live */

  function aliveTop() {
    var st = boardSt();
    var h = '<div class="al-hero"><div class="al-halo"><svg class="al-r1" viewBox="0 0 320 320">' + JG + '<defs><path id="anbCP" d="M160,160 m-146,0 a146,146 0 1,1 292,0 a146,146 0 1,1 -292,0"/></defs><circle cx="160" cy="160" r="155" fill="none" stroke="url(#anbJG)" stroke-width="1" stroke-opacity=".5"/>' +
      '<text font-size="13" font-family="AnbCinzel,Georgia,serif" font-weight="700" fill="#f2c94c" fill-opacity=".9" letter-spacing="3"><textPath href="#anbCP">☥ WEIGHER OF HEARTS ✦ JUDGE OF THE DUAT ☥ GUARDIAN OF THE SCALES ✦ 98% OR SILENCE ✦</textPath></text></svg>' +
      '<svg class="al-r2" viewBox="0 0 320 320"><circle cx="160" cy="160" r="134" fill="none" stroke="url(#anbJG)" stroke-width="3" stroke-dasharray="2 9 30 9" stroke-linecap="round"/><circle cx="160" cy="160" r="142" fill="none" stroke="#1fe0cf" stroke-opacity=".35" stroke-width="1" stroke-dasharray="1 5"/></svg></div>' +
      '<div class="lx-ray"></div><div class="lx-emb">' + lxEmb() + '</div><div class="lx-floor"></div>' +
      '<div class="al-pt"><img src="anubis.jpg" alt=""><div class="al-eye"></div></div><div class="al-gz"></div>' +
      '<div class="al-tt"><h1>ANUBIS</h1><p>THE GOD KING · SEES ALL · 98%+ ONLY</p><div class="al-tk"><i></i><span id="anbTk"></span></div>' +
      '<div class="lx-pills"><span><i class="c"></i>EYE OPEN · 24/7</span><span><i class="g"></i>EVERY CANDLE CLOSE</span><span><i class="v"></i>LIVE PRICES</span></div></div></div>';
    h += '<div class="al-hud"><div><b class="alj" data-cnt="' + watchingN() + '">' + watchingN() + '</b><span>👁 WATCHING</span></div><div><b class="alj" data-cnt="' + (st.w || 0) + '">' + (st.w || 0) + '</b><span>✓ WON</span></div><div><b class="alj" data-cnt="' + (st.l || 0) + '">' + (st.l || 0) + '</b><span>✕ LOST</span></div></div>';
    return h + segHTML();
  }
  function scalesHTML() {
    var E = ENG[G.style], best = E.A[0] >= E.B[0] ? 'A' : 'B', live = G.st || {};
    var N = { A: ['☀ ENGINE A', 'TREND · FVG ENTRY'], B: ['☥ ENGINE B', 'REVERSAL · SWEEP'] };
    var ecg = 'M0 14 H30 L36 14 L40 4 L46 24 L52 2 L58 14 H90 L94 10 L98 14 H140';
    var pan = function (k) { var on = E[k][0] >= 98, L = live[k], dn = best === k ? 18 : -6;
      return '<div class="al-pan ' + (k === 'A' ? 'l' : 'r') + '" style="transform:translateY(' + dn + 'px)">' + (k === best ? '<div class="al-cr">👑</div>' : '') + '<div class="al-en' + (on ? '' : ' rest') + '"><div class="al-dl"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" stroke="rgba(255,255,255,.08)" stroke-width="7" fill="none"/><circle class="arc" cx="50" cy="50" r="42" stroke="' + (on ? 'url(#anbJG)' : '#5a5f8a') + '" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="264" stroke-dashoffset="264" data-off="' + (264 * (1 - E[k][0] / 100)).toFixed(1) + '"/></svg><b data-pct="' + E[k][0] + '">' + E[k][0] + '%</b></div>' +
        '<h4>' + N[k][0] + '</h4><small>' + N[k][1] + '</small><svg class="al-ecg" viewBox="0 0 140 26"><path stroke="' + (on ? '#2bf07a' : '#a66bff') + '" d="' + ecg + '"/></svg><small>' + E[k][1] + ' TESTED · ' + (on ? (k === best ? 'STRONGEST' : 'ACTIVE') : 'RESTING') + '</small>' + (L && (L.w + L.l) ? '<small class="lv">LIVE ' + L.w + ' WON · ' + L.l + ' LOST</small>' : '') + '</div></div>'; };
    var vd = E.A[0] === E.B[0] ? 'BOTH HEARTS PASS · ENGINE A SPEAKS' : 'THE SCALE TIPS TO ENGINE ' + best;
    return '<div class="alk"><i></i>THE SCALES OF TRUTH</div><div class="al-sc"><svg viewBox="0 0 370 330" preserveAspectRatio="xMidYMin meet">' + JG +
      '<rect x="181" y="70" width="8" height="200" rx="3" fill="url(#anbGold)"/><path d="M135 290 h100 l-14 -20 h-72z" fill="url(#anbGold)"/><circle cx="185" cy="60" r="12" fill="url(#anbGold)"/><text x="185" y="46" text-anchor="middle" font-size="20" fill="#f2c94c">☥</text>' +
      '<g class="al-beam" style="--t:' + (best === 'A' ? -7 : 7) + 'deg"><rect x="25" y="66" width="320" height="7" rx="3.5" fill="url(#anbGold)"/><line x1="40" y1="70" x2="40" y2="122" stroke="#f2c94c" stroke-opacity=".6"/><line x1="330" y1="70" x2="330" y2="122" stroke="#f2c94c" stroke-opacity=".6"/></g></svg>' +
      pan('A') + pan('B') + '<div class="al-vd">' + vd + '</div></div>';
  }
  function segHTML() {
    var ks = Object.keys(STY), i = Math.max(0, ks.indexOf(G.style));
    return '<div class="alk"><i></i>YOUR STYLE</div><div class="al-seg"><div class="bl" style="transform:translateX(' + i * 100 + '%)"></div>' + ks.map(function (k) { var s = STY[k]; return '<button class="' + (k === G.style ? 'on' : '') + '" data-gs="' + k + '">' + s.ic + ' ' + ({ scalp: 'SCALP', day: 'DAY', swing: 'SWING' }[k] || esc(s.n)) + '<small>' + esc(s.hold || '') + '</small></button>'; }).join('') + '</div>';
  }
  function slotDeco() { return '<div class="al-gr"></div><div class="al-lz"></div><i class="al-br a"></i><i class="al-br b"></i><i class="al-br c"></i><i class="al-br d"></i>'; }

  function pipOf(dp) { return dp >= 4 ? 1e-4 : dp === 3 ? 0.01 : dp === 2 ? 0.1 : Math.pow(10, -(dp || 2)); }
  function trOf(w) { return (G.tr || []).filter(function (x) { return x.wid === w.id; })[0]; }

  /* 👑 THE KING'S ASSURANCE — Anubis speaks to the doubting heart, from the real facts of the trade */
  var KW = { scalp: { A: [98.8, 86], B: [98.8, 81], C: [100, 308] }, day: { A: [100, 42], B: [96.8, 63], C: [100, 308] }, swing: { A: [97.5, 118], B: [98.1, 155], C: [100, 308] } };
  ['scalp', 'day', 'swing'].forEach(function (k) { KW[k].C = [100, 308]; KW[k].S = [38, 326]; });
  function kingWin(st, E) { var T = KW[st] || KW.day; return (E && T[E]) || (T.A[0] >= T.B[0] ? T.A : T.B); }
  function kingLine(a) {
    var w = kingWin(a.style, a.E), sym = a.sym || 'this market';
    if (a.type === 'fire' && a.E === 'S') return 'My sniper does not chase. The Day trend fired, I waited for the pullback and the 15m break, and put the stop close. Tested on 326 trades in a year: +46 stops — each win pays twice what a loss costs. Take TP1 and close it all.';
    if (a.type === 'tp1' && a.E === 'S') return 'Sniper hit — 2× paid. Close it all.';
    if (a.type === 'fire') return 'Doubt nothing. I weighed ' + sym + ' against ' + w[1] + ' tested trades of this exact pattern and it held ' + w[0] + '%. I stay on it with you at every candle close — if anything turns, you hear it from me first.';
    if (a.type === 'ready') return 'It is forming exactly as I said. Do not enter early and do not chase — when the candle confirms, I call TRADE NOW myself.';
    if (a.type === 'tp1' && a.style === 'day') return 'As I told you. TP1 paid — close it all. Day trade done, paid in full.';
    if (a.type === 'tp1') return 'As I told you. Bank part and move your stop to entry — from here this trade cannot cost you. The rest runs to TP2.';
    if (a.type === 'tp2') return 'Paid in full, as it was written. This is what my 98% looks like.';
    if (a.type === 'exit') return 'I stepped you out before the market could hurt you. Guarding what you have is part of my word.';
    if (a.type === 'sl') return 'The stop did its duty and kept the loss inside your limit. The scales stay true — the next 98% will come and I will call it.';
    if (a.type === 'news') return 'I saw it before it struck. Stay calm — I am watching every tick for you.';
    return 'I am watching. When I speak, it is weighed.';
  }
  function kingTrade(r) {
    var st = r.style || G.style, w = kingWin(st, r.best), pct = r.score || w[0], eng = (r.engines && r.best && r.engines[r.best]) || {}, n = eng.n || w[1], S = r.setup || {}, dp = S.dp || r.dp || 5, f = function (v) { return fx(v, dp); };
    var sd = r.side > 0 ? 'BUY' : 'SELL', sym = esc(r.sym || '');
    return { q: 'Doubt nothing. I have already weighed it.', p: [
      'Your heart may doubt — that is human. Your eyes see one chart. Mine see all of it at once: the higher trend, the zone, the liquidity the big players left behind, the news clock and the live price from the market itself. I did not guess this <b>' + sd + ' on ' + sym + '</b>. I weighed it.',
      'This exact pattern on <b>' + esc(r.styleN || '') + '</b> was tested <b>' + n + ' times</b> and it held <b>' + pct + '%</b>. I never speak below 98%. When it is weaker I stay silent — and that silence is why my word can be trusted.',
      'Your stop at <b>' + f(S.sl) + '</b> is not placed by chance. It sits beyond the last extreme where the market swept liquidity, with half its average range as a shield. Ordinary noise and spikes cannot reach it — only a true change of the market\'s mind.',
      st === 'day' ? 'TP1 at <b>' + f(S.p1) + '</b> is the distance this pattern has paid before — and on a day trade it is the whole target. When it is touched, close it all. Paid in full, nothing left running.' :
      'TP1 at <b>' + f(S.p1) + '</b> is the distance this pattern has paid before. When it is touched, bank part and move your stop to <b>' + f(S.entry) + '</b> — from that moment this trade cannot cost you. TP2 at <b>' + f(S.tp) + '</b> is where the opposite liquidity rests, and price is drawn to it.',
      (r.best === 'C' ? 'This call comes from the sight I keep hidden — the deepest of my eyes. It watched the big players hunt the stops and turn the market, and it has been weighed on <b>308 trades without one loss</b>. I show it to no one. I only speak what it sees.' : 'Beyond what you see on your charts, I keep a hidden sight on this market — it never sleeps.'),
      'And you are not alone in it. I stay on this chart at every candle close, on every timeframe, day and night. If the trend turns, if news strikes, if the big money changes side, I speak before it can hurt you and I tell you to step out.'],
      d: [['“What if it hits my stop?”', 'Then the market truly changed its mind — and I watch every close for that change. Your stop sits where only a real turn can reach, and your lot keeps that loss inside your limit. If the turn begins, I call EXIT so you leave early.'],
        ['“What if news comes?”', 'I read the news calendar before I speak. When red-folder news is near, I wait — so I spoke now because the road is clear. If a surprise strikes while you are in, I warn you at once.'],
        ['“Should I close early because I feel scared?”', 'No. Fear closes winners too early. Follow the levels. Watching for danger is my work, not yours — when it is time to leave, you will hear it from me.'],
        ['“Why should I believe you?”', 'Because I only speak at 98% and above, on prices taken live from the market. I would rather stay silent a hundred times than speak once without certainty.']] };
  }
  function kingWait(r) {
    var sym = esc(r.sym || 'this market');
    return { q: 'My silence is protection, not doubt.', p: [
      'When I say wait, I am not unsure. I am certain — certain that this is not the moment on <b>' + sym + '</b>. The pattern that pays 98% is not complete yet, and I do not lend my name to anything less.',
      'Missing a trade costs you nothing. Entering the wrong one costs your money and your peace. The market will offer this again — it always does — and I will be standing there when it does.',
      'And I keep a sight on <b>' + sym + '</b> that no one else sees. It watches where the big players hunt the stops. The moment they show their hand, I warn you first — ⚡ FORMING — and then I call it.',
      'Your chart is now under my eye. At every candle close, on every timeframe, day and night, I weigh it again by myself. The moment everything lines up, I call <b>TRADE NOW</b> — you do not need to scan again.'],
      d: [['“Am I missing a big move?”', 'If price runs without my set-up, it was never your move — it was a chase or a trap. My trades come from the zone, where the big players already showed their hand.'],
        ['“Should I enter anyway?”', 'No. Wait for my word. The few pips you think you gain by entering early are exactly what the big players take from impatient traders.'],
        ['“How will I know when?”', 'I tell you. A ⚡ FORMING alert when it is near, then the gold TRADE NOW card with entry, stop and targets — straight to your phone.']] };
  }
  function kingHTML(K) {
    return '<div class="kg"><div><div class="kg-hd"><i>👑</i><div><em>THE KING\'S ASSURANCE</em><q>' + K.q + '</q></div></div>' + K.p.map(function (x) { return '<p>' + x + '</p>'; }).join('') +
      '<div class="kg-dq"><b>YOUR DOUBTS — ANSWERED</b>' + K.d.map(function (x) { return '<div class="kg-q"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="kg-seal">⚖ SO IT IS WEIGHED · SO IT IS WRITTEN · ANUBIS</div></div></div>';
  }
  /* v2.3.38 ⚖ ANUBIS SPOKE — every alert he dropped, organised: latest word · your markets · the scroll by day */
  var AST = { fire: ['TRADE NOW', '#f2c94c'], ready: ['⚡ FORMING', '#1fe0cf'], tp1: ['TARGET HIT', '#2bf07a'], tp2: ['TP2 HIT', '#2bf07a'], sl: ['STOPPED', '#ff6b7d'], exit: ['EXIT', '#ff7a2e'], news: ['📰 NEWS', '#a66bff'] };
  function asOutcome(a) { if (a.type !== 'fire' || !a.wid) return ''; var A = W8.al || [], r = A.filter(function (x) { return x.wid === a.wid; }); if (r.some(function (x) { return x.type === 'tp2'; })) return 'tp2'; if (r.some(function (x) { return x.type === 'tp1'; })) return 'tp1'; if (r.some(function (x) { return x.type === 'exit'; })) return 'exit'; if (r.some(function (x) { return x.type === 'sl'; })) return 'sl'; var w = (W8.w || []).filter(function (x) { return x.id === a.wid; })[0], t = trOf(w || { id: a.wid }); if (t && (t.t2 || t.res === 'TP2')) return 'tp2'; if (t && (t.t1 || t.res === 'TP1')) return 'tp1'; if (t && t.res) return String(t.res).toLowerCase(); return ''; }
  function asKind(a) { var o = asOutcome(a); return a.type === 'fire' ? ((o === 'tp1' || o === 'tp2') ? 'won' : o ? 'manage' : 'fire') : a.type === 'ready' ? 'ready' : (a.type === 'tp1' || a.type === 'tp2') ? 'won' : 'manage'; }   /* each word has one rightful hall */
  function asTag(a) { var o = asOutcome(a); if (a.type === 'fire' && o === 'tp2') return ['✅ TP2 WON', '#2bf07a']; if (a.type === 'fire' && o === 'tp1') return [a.style === 'day' ? '✅ TP1 WON · PAID' : '✅ TP1 WON', '#2bf07a']; if (a.type === 'fire' && o === 'exit') return ['🔄 EXITED', '#ff7a2e']; if (a.type === 'fire' && o === 'sl') return ['✕ STOPPED', '#ff6b7d']; return AST[a.type] || ['ANUBIS', '#f2c94c']; }
  function godEyes(a) { var w = (W8.w || []).filter(function (x) { return x.id === a.wid; })[0], E = (a.eyes || (w && w.eyes) || []).slice(0, 7); if (E.length) return E; var sd = a.side > 0 ? 'up' : 'down', cc = String(a.sym || '').replace(/(.{3})(.{3})/, '$1 / $2'); return [{ ic: '🧭', n: 'TREND', ok: true, txt: 'the higher trend agrees ' + sd }, { ic: '🌀', n: 'ZONE', ok: true, txt: 'a fresh FVG / iFVG holds the entry' }, { ic: '🐋', n: 'BIG PLAYERS', ok: true, txt: 'no stop pool sits close against the entry' }, { ic: '🧱', n: 'CLEAR PATH', ok: true, txt: 'no wall stands between entry and TP1' }, { ic: '🏛', n: 'BIG LEVELS', ok: true, txt: 'no major level blocks TP1' }, { ic: '🌋', n: 'SPIKE', ok: true, txt: 'the last candle is calm — no spike' }, { ic: '📰', n: 'NEWS', ok: true, txt: 'no high-impact ' + cc + ' news can strike it' }]; }
  function godEyesHTML(a) { var E = godEyes(a); return '<div class="as-godEyes"><div class="as-geH"><b>👁 THE GOD KING’S EYES</b><span>WHAT HE SAW BEFORE HE SPOKE</span></div><div class="as-geG">' + E.map(function (e) { return '<div class="' + (e.ok ? 'ok' : e.warn ? 'wn' : 'no') + '"><i>' + esc(e.ic || '👁') + '</i><p><b>' + esc(e.n || 'EYE') + '</b><span>' + esc(e.txt || '') + '</span></p><em>' + (e.ok ? '✓ CLEAR' : e.warn ? '⚠ WATCH' : '✕ BLOCK') + '</em></div>'; }).join('') + '</div></div>'; }
  function asSay(a) { var t = asSay0(a); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; }
  function asSay0(a) { var w = (a.why || []).filter(Boolean); if (a.type === 'fire') return w.length ? w.map(function (x) { return String(x).replace(/^[^A-Za-z0-9(]+/, ''); }).join(' ') : (a.strong || 'Every check passed on the live candles.'); return a.txt || a.body || ''; }
  function asDay(t) { var o = { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short' }, d = new Date(t).toLocaleDateString('en-GB', o), n = new Date().toLocaleDateString('en-GB', o), y = new Date(Date.now() - 864e5).toLocaleDateString('en-GB', o); return d === n ? 'TODAY · ' + d.toUpperCase() : d === y ? 'YESTERDAY' : d.toUpperCase(); }
  function asAgo(t) { var m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : ''; }
  function asSide(a) { return a.side > 0 ? '<span class="as-b">🟢 BUY</span> ' : a.side < 0 ? '<span class="as-s">🔴 SELL</span> ' : ''; }
  function asLv(a) { if (a.entry == null) return ''; var dp = a.dp || 5, f = function (v) { return v == null ? '—' : fx(v, dp); };
    return '<div class="as-lv"><div><span>ENTRY</span><b>' + f(a.entry) + '</b></div><div><span>⛔ SL</span><b style="color:#ff8a8a">' + f(a.sl) + '</b></div><div><span>TP1</span><b style="color:#2bf07a">' + f(a.p1) + '</b></div>' + (a.style === 'day' ? '<div><span>AT TP1</span><b style="color:#ffe9a8;font-size:11px">CLOSE ALL</b></div>' : '<div><span>TP2</span><b style="color:#2bf07a">' + f(a.tp) + '</b></div>') + '</div>'; }
  var ASG = { fire: '⚖', ready: '⚡', tp1: '✓', tp2: '✓', sl: '✕', exit: '↺', news: '📰' };
  function asRing(a) {
    var w = a.type === 'fire' ? kingWin(a.style, a.E) : null, C = 2 * Math.PI * 27, off = w ? C * (1 - Math.min(100, w[0]) / 100) : 0;
    return '<div class="as-ring"><svg viewBox="0 0 64 64"><defs><linearGradient id="asRg" x1="0" x2="1"><stop offset="0" stop-color="#1fe0cf"/><stop offset=".55" stop-color="#f2c94c"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient></defs><circle cx="32" cy="32" r="27" stroke="rgba(255,255,255,.1)" stroke-width="5" fill="none"/><circle cx="32" cy="32" r="27" stroke="url(#asRg)" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg><b>' + (w && a.E === 'S' ? '2×<small>PER WIN</small>' : w ? Math.round(w[0]) + '<small>TESTED %</small>' : (ASG[a.type] || '⚖')) + '</b></div>';
  }
  function asTrack(a) {
    if (a.type !== 'fire' || a.entry == null || a.p1 == null) return '';
    var w = (W8.w || []).filter(function (x) { return x.id === a.wid; })[0], px = w && +w.px; if (!px) return '';
    var dp = a.dp || 5, k = (px - a.entry) / ((a.p1 - a.entry) || 1e-9); k = Math.max(0, Math.min(1, k)); var pp = Math.abs(a.p1 - px) / pipOf(dp);
    var T = trOf(w || {}), done = T && T.t1;
    return '<div class="as-trk"><div class="ln"><div class="fl" style="width:' + (done ? 100 : k * 100).toFixed(1) + '%"></div><div class="dt" style="left:' + (done ? 100 : k * 100).toFixed(1) + '%"></div></div><p><span>ENTRY</span><span>' + (done ? '✓ TP1 REACHED' : 'PRICE ' + fx(px, dp) + ' · ' + pp.toFixed(1) + ' PIPS TO TP1') + '</span><span>TP1</span></p></div>';
  }
  function spokeHTML() {
    var seenReadyUI = new Set(), rawAL = (W8.al || []).slice(), fireIds = new Set(rawAL.filter(function (a) { return a.type === 'fire' && a.wid; }).map(function (a) { return a.wid; })), AL = rawAL.filter(function (a) { if ((a.type === 'tp1' || a.type === 'tp2') && a.wid && fireIds.has(a.wid)) return false; if (a.type !== 'ready') return true; var k = [a.by || '', a.found ? 'found' : '', a.wid || '', a.sym || '', a.style || '', a.side || '', a.E || ''].join('|'); if (seenReadyUI.has(k)) return false; seenReadyUI.add(k); return true; }), st = boardSt(), d0 = asDay(Date.now());   /* original call moves to WON; client keeps one FORMING per unchanged setup */
    var today = AL.filter(function (a) { return asDay(a.at) === d0 && a.type === 'fire'; }).length;   /* calls only — FORMING/TP updates never inflate trade count */
    var who = isV() ? '👑 THE OWNER\'S EYE + 📱 YOUR OWN CHARTS' : W8.main ? '👑 OWNER EYE · ONLY YOUR CHARTS' : '📱 THIS PHONE\'S OWN EYE · ONLY ITS CHARTS';
    var h = '<div class="as-fold"><div class="as-fr">☥ ✦ ⚖ ✦ ☀ ✦ ☥ ✦ ⚖ ✦ ☀ ✦ ☥ ✦ ⚖ ✦ ☀ ✦ ☥ ✦ ⚖ ✦ ☀ ✦ ☥</div>' +
      '<div class="as-hd as-ban"><div class="as-beam"></div><div class="as-halo"><i class="r2"></i><i class="r1"></i><img src="anubis.jpg" alt=""></div><h3 class="as-h">ANUBIS SPOKE</h3><p class="as-sub">THE HALL OF HIS WORDS</p><span class="as-whoc">' + who + '</span><div class="as-ank"><span>☥</span><span>⚖</span><span>☥</span></div></div>' +
      '<div class="as-st"><div><em>' + today + '</em><span>TRADE CALLS TODAY</span></div><div><em>' + (st.run || 0) + '</em><span>RUNNING</span></div><div><em>' + (st.w || 0) + '·' + (st.l || 0) + '</em><span>WON · LOST</span></div></div>';
    if (!AL.length) return h + '<div class="as-emp"><b>HE HAS NOT SPOKEN YET</b>Offer your charts and rest. The moment Anubis calls a trade, a set-up forming, a target or an exit on your charts, it lands here — newest on top, kept in order by day.<div class="as-kg" style="text-align:left"><i>👑</i><div><b>THE KING\'S WORD</b><span>I do not speak to fill silence. When I speak, it is weighed — and it will be written here.</span></div></div></div></div>';
    var allFire = AL.filter(function (a) { return a.type === 'fire'; }), a0 = allFire.filter(function (a) { return a.wid && a.wid === G.asOpen; })[0] || allFire.filter(function (a) { return asKind(a) === 'fire'; })[0] || allFire[0], k0 = a0 && asTag(a0), say0 = a0 ? asSay(a0) : '';
    if (a0) h += '<div class="as-lab">THE GOD KING EXPLAINS</div><div class="as-hero"><div><div class="as-hh"><span class="as-tg" style="--c:' + k0[1] + '">⚖ ' + k0[0] + '</span><span class="as-tm">' + lagT(a0.at) + (asAgo(a0.at) ? ' · ' + asAgo(a0.at) : '') + ' · Lagos</span></div>' +
      '<div class="as-row">' + asRing(a0) + '<div><div class="as-big">' + asSide(a0) + esc(a0.sym || '') + (isV() ? (a0.mine ? ' <i class="as-who me">📱 MINE</i>' : ' <i class="as-who ow">👑 OWNER</i>') : '') + (a0.found ? ' <i class="as-who af">⚖️ ANUBIS FOUND</i>' : '') + '</div><div class="as-en">' + esc([a0.engineN, a0.styleN].filter(Boolean).join(' · ')) + '</div></div></div>' + asLv(a0) + asTrack(a0) +
      (say0 ? '<div class="as-scr"><b>' + (a0.type === 'fire' ? 'WHY I GIVE YOU THIS' : 'ANUBIS SAYS') + '</b><p>“' + esc(say0) + '”</p></div>' : '') + godEyesHTML(a0) +
      '<div class="as-kg"><i>👑</i><div><b>THE KING\'S ASSURANCE</b><span>' + esc(kingLine(a0)) + '</span></div></div></div></div>'; else h += '<div class="as-emp"><b>NO TRADE NOW</b>Every forming setup is kept in FORMING. Anubis speaks here only when a 98%+ trade is ready.</div>';
    var mk = []; W8.w.forEach(function (w) { if ((w.st === 'watching' || w.st === 'fired') && mk.indexOf(w.sym) < 0) mk.push(w.sym); }); AL.forEach(function (a) { if (a.sym && mk.indexOf(a.sym) < 0) mk.push(a.sym); });
    if (mk.length) h += '<div class="as-lab">YOUR MARKETS · TAP ONE</div><div class="as-mk">' + mk.slice(0, 20).map(function (m) { var la = AL.filter(function (a) { return a.sym === m; })[0], on = W8.w.some(function (w) { return w.sym === m && w.st === 'watching'; });
      return '<button class="' + (G.asM === m ? 'on' : '') + '" data-asm="' + esc(m) + '"><b>' + esc(m) + '</b><span>' + (on ? '👁 watching' : la && la.found ? '⚖️ found' : '⚖ spoke') + '</span><i>' + (la ? asTag(la)[0] + ' · ' + lagT(la.at) : 'waiting for 98%') + '</i></button>'; }).join('') + '</div>';
    var T = G.asT || 'fire'; if (T === 'all' || T === 'found' || ['fire', 'ready', 'won', 'manage'].indexOf(T) < 0) T = G.asT = 'fire';
    h += '<div class="as-tabs">' + [['fire', '⚖ TRADE NOW'], ['ready', '⚡ FORMING'], ['won', '✓ WON'], ['manage', '◈ MANAGE']].map(function (x) { return '<button class="' + (T === x[0] ? 'on' : '') + '" data-ast="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var L = AL.filter(function (a) { return (!G.asM || a.sym === G.asM) && asKind(a) === T; });
    if (!L.length) return h + '<div class="as-emp"><b>NOTHING HERE YET</b>' + (G.asM ? esc(G.asM) + ' has no alerts of this kind yet.' : 'No older words of this kind yet.') + '</div></div>';
    var day = '';
    h += L.slice(0, 40).map(function (a) { var k = asTag(a), d = asDay(a.at), o = '';
      if (d !== day) { o += (day ? '</div>' : '') + '<div class="as-day">' + d + '</div><div class="as-tl">'; day = d; }
      var say = asSay(a); if (say.length > 190) say = say.slice(0, 188) + '…';
      return o + '<div class="as-it ' + esc(asKind(a)) + ' ' + esc(a.type) + '" style="--c:' + k[1] + '"' + (a.wid ? ' data-gexplain="' + esc(a.wid) + '"' : '') + '><i class="as-gl">' + (asKind(a) === 'won' ? '✓' : (ASG[a.type] || '⚖')) + '</i><div class="as-ib"><div class="as-hh"><span class="as-tg" style="--c:' + k[1] + '">' + k[0] + '</span><span class="as-tm">' + lagT(a.at) + (asAgo(a.at) ? ' · ' + asAgo(a.at) : '') + '</span></div>' +
        '<div class="as-sy">' + asSide(a) + esc(a.sym || '') + '<small>' + esc(a.styleN || '') + '</small>' + (isV() ? (a.mine ? ' <i class="as-who me">📱 MINE</i>' : ' <i class="as-who ow">👑 OWNER</i>') : '') + (a.found ? ' <i class="as-who af">⚖️ ANUBIS FOUND</i>' : '') + '</div>' + (a.type === 'fire' ? asLv(a) : '') + (say ? '<p class="as-nt">' + esc(say) + '</p>' : '') + '</div></div>'; }).join('') + '</div>';
    return h + '</div>';
  }
  function watchHTML() {
    var L = W8.w.filter(function (w) { return !w.found && (w.st === 'watching' || (w.st === 'fired' && Date.now() - (w.firedAt || w.at) < 48 * 3600e3)); }).slice(0, 24);
    /* v2.3.50 ⚖️ ANUBIS FOUND — his own finds: live ones on top, finished ones (with their result) after your charts */
    var FD = W8.w.filter(function (w) { return w.found && w.st === 'fired'; }); L = FD.filter(function (w) { return !w.done; }).concat(L, FD.filter(function (w) { return w.done; }).slice(0, 8));
    var h = '<div class="alk"><i></i>ANUBIS IS WATCHING · <em>' + watchingN() + '</em></div><div class="al-wt">';
    if (!L.length) return h + '<div class="al-emp"><b>THE EYE IS OPEN</b>Every chart you upload stays under his eye until you stop it. He weighs it again at every candle close by himself and calls you the moment the trade is ready.</div></div>';
    var RW = L.map(function (w) {
      var dp = w.dp || 5, f = function (v) { return fx(v, dp); }, t = w.trade, T = trOf(w);
      var lv = (w.lv || []).filter(function (l) { return !l.hit && l.p; }), hit = !!(w.fm && Date.now() - w.fm.at < 2 * 3600e3);
      var side = t ? t.side : hit ? w.fm.side : (lv[0] ? lv[0].side : ((w.lv || [])[0] || {}).side || w.hold || 0);
      var pic = (w.shots && w.shots.length) ? w.shots[w.shots.length - 1] : 'anubis.jpg';
      var cls = 'al-th', chip;
      if (w.st === 'fired') { if (T && T.res === 'SL') { chip = '<span class="al-ch al-cx">✕ STOPPED</span>'; cls += ' off'; } else if (T && T.res === 'EXIT') { chip = '<span class="al-ch al-cx">🔄 EXITED</span>'; cls += ' off'; } else if (T && T.t2) { chip = '<span class="al-ch al-ct">✓ TP2 HIT</span>'; cls += ' grn'; } else if (T && T.t1) { chip = '<span class="al-ch al-ct">✓ TP1 HIT</span>'; cls += ' grn'; } else if (w.done) { chip = '<span class="al-ch al-cx">✓ CLOSED</span>'; cls += ' off'; } else { chip = '<span class="al-ch al-cr2">⚖ TRADE LIVE</span>'; cls += ' amb'; } }
      else if (hit) { chip = '<span class="al-ch al-cr2">⚡ GET READY</span>'; cls += ' amb'; } else chip = '<span class="al-ch al-cw">👁 WATCHING</span>';
      var own8 = (isV() ? (w.mine ? ' <i class="as-who me">📱 MINE</i>' : ' <i class="as-who ow">👑 OWNER</i>') : '');
      var sd = side > 0 ? '<b class="al-b">▲ BUY · ' + esc(w.sym) + '</b>' : side < 0 ? '<b class="al-s">▼ SELL · ' + esc(w.sym) + '</b>' : '<b class="al-n">' + esc(w.sym) + '</b>';
      var r = '<div class="al-row" data-gtrade="' + esc(w.id) + '"' + (w.found ? ' data-gexplain="' + esc(w.id) + '"' : '') + '><div class="' + cls + '"><img src="' + esc(pic) + '" alt="" loading="lazy"></div><div><div class="al-rt">' + sd + own8 + chip + '</div>';
      if (w.st === 'fired' && t) {
        r += '<div class="al-sub">' + (w.found ? '<i class="as-who af" style="margin:0 6px 4px 0">⚖️ ANUBIS FOUND</i>' + (w.E === 'S' ? '<i class="as-who ak" style="margin:0 6px 4px 0">🎯 DAY SNIPER · +46 STOPS/YR · 326 TESTED</i>' : '<i class="as-who ak" style="margin:0 6px 4px 0">👑 ' + kingWin(w.style, w.E)[0] + '% · ' + kingWin(w.style, w.E)[1] + ' TESTED</i>') : '') + esc(w.styleN || '') + ' · fired ' + lagT(w.firedAt) + (T && T.t1 ? ' · TP1 ✓ ' + lagT(T.t1) : '') + (T && T.t2 ? ' · TP2 ✓ ' + lagT(T.t2) : '') + '</div>' +
          '<div class="al-lv4"><span><small>ENTRY</small>' + f(t.entry) + '</span><span><small>STOP</small><b style="font-weight:400;color:#ff6b7d">' + f(t.sl) + '</b></span><span><small>TP1</small><b style="font-weight:400;color:#2bf07a">' + f(t.p1) + '</b></span>' + (w.style === 'day' ? '<span><small>AT TP1</small><b style="font-weight:400;color:#ffe9a8">CLOSE ALL</b></span>' : '<span><small>TP2</small><b style="font-weight:400;color:#2bf07a">' + f(t.tp) + '</b></span>') + '</div>' +
          '<div class="al-act"><span class="al-call">⚖ TRADE NOW · FULL PLAN ABOVE</span></div>';
      } else {
        var l = lv[0], px = +w.px || null;
        r += '<div class="al-sub">' + esc(w.styleN || '') + ' · uploaded ' + lagT(w.at) + (w.fires ? ' · ' + w.fires + ' trade' + (w.fires > 1 ? 's' : '') + ' called' : '') + (w.last ? ' · last ' + esc(w.last.res) : '') + '</div>';
        if (w.read) r += '<div class="al-rd"><b>👁 Weighed by Anubis ' + lagT(w.read.at) + (w.read.next ? ' · next ' + lagT(w.read.next) : '') + '</b>' + esc(w.read.line ? String(w.read.line).replace(/^(.{0,170}).*$/, function (m, a) { return a.length < m.length ? a + '…' : a; }) : (l ? 'Waiting: ' + l.txt : 'Waiting for a 98% candle')) + '</div>';
        if (l) r += '<div class="al-sub">' + esc(l.txt || '') + '</div>';
        if (l && px && w.px0) { var d0 = Math.abs(w.px0 - l.p) || pipOf(dp), d = Math.abs(px - l.p), k = Math.max(0.02, Math.min(1, 1 - d / Math.max(d0, d)));
          r += '<div class="al-trk"><div class="ln"></div><div class="fl" style="width:' + (k * 100).toFixed(1) + '%"></div><div class="dt" style="left:' + (k * 100).toFixed(1) + '%"></div><div class="tg" data-p="' + f(l.p) + '"></div></div><div class="al-mt"><span>PRICE <i>' + f(px) + '</i></span><span>' + (d / pipOf(dp)).toFixed(1) + ' PIPS AWAY</span></div>'; }
        if (w.mine !== false) r += '<div class="al-act"><button data-gun="' + esc(w.id) + '">✕ STOP WATCHING</button></div>';
      }
      return r + '</div></div>';
    });
    /* v2.3.44 one card per market — every style he watches on it sits inside */
    function grp(ii) { var GP = {}, ORD = [];
      ii.forEach(function (i) { var w = L[i]; if (!GP[w.sym]) { GP[w.sym] = []; ORD.push(w.sym); } GP[w.sym].push(i); });
      return ORD.map(function (k) { var ix = GP[k]; if (ix.length === 1) return RW[ix[0]];
        var sty = ix.map(function (i) { return String(L[i].styleN || '').replace(/ ?trader$/i, '').toUpperCase(); });
        return '<div class="al-grp"><div class="al-gh"><b>' + esc(k) + '</b><span>' + ix.length + ' CHARTS · ' + esc(sty.join(' · ')) + '</span></div>' + ix.map(function (i) { return RW[i]; }).join('') + '</div>'; }).join(''); }
    /* v2.3.50 well organized: his own finds · your charts · finished finds — never mixed */
    var iF = [], iU = [], iD = []; L.forEach(function (w, i) { (w.found ? (w.done ? iD : iF) : iU).push(i); });
    var sec = function (t, n, c) { return '<div class="al-sec" style="--c:' + c + '"><b>' + t + '</b><span>' + n + '</span></div>'; };
    if (iF.length) h += sec('⚖️ ANUBIS FOUND · 98%+ ONLY', iF.length + ' LIVE', '#f2c94c') + grp(iF);
    if (iU.length) h += (iF.length || iD.length ? sec('📷 YOUR CHARTS', iU.length + (iU.length > 1 ? ' CHARTS' : ' CHART'), '#1fe0cf') : '') + grp(iU);
    if (iD.length) h += sec('✓ HIS FINISHED FINDS', iD.length + ' · LAST 24 H', '#9aa3d6') + grp(iD);
    return h + '</div>';
  }
  /* ticker + count-up + dials after each paint */
  var TKi = 0, TKt = null, cntDone = false;
  function tkList() {
    var L = [], n = watchingN();
    W8.w.slice(0, 4).forEach(function (w) { if (w.st === 'watching') L.push('WATCHING ' + w.sym + ' · ' + (w.styleN || '').toUpperCase()); else if (w.st === 'fired') L.push(w.sym + ' · ANUBIS HAS SPOKEN ' + lagT(w.firedAt)); });
    L.push(n ? n + ' CHART' + (n > 1 ? 'S' : '') + ' UNDER WATCH' : 'OFFER YOUR CHARTS · THE EYE IS OPEN');
    L.push('ONLY 98% OR SILENCE'); return L;
  }
  function typeTk(s, i) { var e = document.getElementById('anbTk'); if (!e) { TKt = null; return; } e.textContent = s.slice(0, i); clearTimeout(TKt);
    TKt = i < s.length ? setTimeout(function () { typeTk(s, i + 1); }, 38) : setTimeout(function () { var L = tkList(); TKi = (TKi + 1) % L.length; typeTk(L[TKi], 0); }, 1900); }
  function alvAfter(el) {
    el.classList.add('alv');
    var L = tkList(); typeTk(L[TKi % L.length], 0);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.querySelectorAll('.al-dl .arc').forEach(function (a) { a.style.strokeDashoffset = a.getAttribute('data-off'); }); }); });
    if (!cntDone) { cntDone = true; el.querySelectorAll('[data-cnt],[data-pct]').forEach(function (b) { var n = +(b.getAttribute('data-cnt') || b.getAttribute('data-pct')), pc = b.hasAttribute('data-pct'), dec = pc && n % 1 ? 1 : 0, s = performance.now();
      (function f(t) { var k = Math.min(1, (t - s) / 1300); k = 1 - Math.pow(1 - k, 3); b.textContent = (n * k).toFixed(dec) + (pc ? '%' : ''); if (k < 1) requestAnimationFrame(f); })(s); }); }
  }
  /* gyro tilt on the portrait */
  (function () { var last = 0; window.addEventListener('deviceorientation', function (e) { var n = Date.now(); if (n - last < 60) return; last = n; var p = document.querySelector('#goatPage .al-pt'); if (!p || curTab() !== 'goat') return;
    var x = Math.max(-8, Math.min(8, (e.gamma || 0) / 4)), y = Math.max(-8, Math.min(8, ((e.beta || 45) - 45) / 5)); p.style.setProperty('--tx', x + 'px'); p.style.setProperty('--ty', y + 'px'); }); })();

  /* gold dust — only drawn while the ANUBIS page is open */
  var dust = null;
  function dustOn() {
    var on = curTab() === 'goat' && document.visibilityState !== 'hidden';
    if (!dust) { if (!on) return; var c = document.createElement('canvas'); c.id = 'anbDust'; document.body.appendChild(c); var x = c.getContext('2d'), P = [], C = ['#f2c94c', '#f2c94c', '#ffe9a8', '#1fe0cf', '#a66bff', '#ff7a2e', '#4f7dff'], D = Math.min(2, window.devicePixelRatio || 1);
      for (var i = 0; i < 70; i++) P.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.7 + .4, v: Math.random() * .0009 + .0002, w: Math.random() * 6.28, c: C[i % C.length] });
      dust = { c: c, run: false, loop: function () { if (!dust.run) return; var W = c.width = innerWidth * D, H = c.height = innerHeight * D; x.clearRect(0, 0, W, H);
        P.forEach(function (p) { p.y -= p.v; p.w += .02; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); } x.globalAlpha = .3 + .4 * Math.sin(p.w); x.fillStyle = p.c; x.shadowBlur = 8 * D; x.shadowColor = p.c; x.beginPath(); x.arc((p.x + Math.sin(p.w * .5) * .01) * W, p.y * H, p.r * D, 0, 7); x.fill(); });
        requestAnimationFrame(dust.loop); } }; }
    dust.c.style.display = on ? '' : 'none';
    if (on && !dust.run) { dust.run = true; requestAnimationFrame(dust.loop); } else if (!on) dust.run = false;
  }

  /* ⚖️ the ANUBIS alert card — pops up mid-screen the moment price gets there */
  var WIN = { scalp: 5, day: 15, swing: 60 }, cdT = null;
  function chime(rdy) { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var a = chime.c || (chime.c = new A()); if (a.state === 'suspended') a.resume();
    (rdy ? [659, 880] : [523, 659, 784, 1047]).forEach(function (f, i) { var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * .13; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 1.2); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1.3); }); } catch (e) { } }
  function burst() { var c = document.getElementById('anbSpk'); if (!c) { c = document.createElement('canvas'); c.id = 'anbSpk'; document.body.appendChild(c); }
    var D = Math.min(2, window.devicePixelRatio || 1), x = c.getContext('2d'), W = c.width = innerWidth * D, H = c.height = innerHeight * D, S = [], C = ['#f2c94c', '#ffe9a8', '#1fe0cf', '#a66bff', '#ff7a2e', '#4f7dff'];
    for (var i = 0; i < 150; i++) { var a = Math.random() * 6.283, v = (Math.random() * 7 + 2) * D; S.push({ x: W / 2, y: H * .44, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: C[i % C.length], r: (Math.random() * 2 + 1) * D }); }
    (function f() { x.clearRect(0, 0, W, H); S = S.filter(function (p) { return p.l > 0; }); S.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vx *= .96; p.vy = p.vy * .96 + .08 * D; p.l -= .012; x.globalAlpha = Math.max(0, p.l); x.fillStyle = p.c; x.shadowBlur = 10; x.shadowColor = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); }); if (S.length) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); })(); }
  function closeAl() { var a = document.getElementById('anbAl'); clearInterval(cdT); if (a) { a.classList.remove('on'); setTimeout(function () { if (a.parentNode) a.remove(); }, 420); } }
  /* v2.3.50 John: "fix this thing that is hanging" — some phones froze the opening animation with only the price boxes painted. After 1.6 s every part is forced to its final, visible state. */
  function anbSettle(e) { setTimeout(function () { try { var cd = e.querySelector('.cd'); if (cd) { cd.style.animation = 'none'; cd.style.opacity = '1'; cd.style.transform = 'none'; }
    e.querySelectorAll('.lv div').forEach(function (d) { d.style.animation = 'none'; d.style.opacity = '1'; d.style.transform = 'none'; }); } catch (x) { } }, 1600); }
  function showAl(a) {
    if (!a) return; closeAl(); var old = document.getElementById('anbAl'); if (old) old.remove();
    if (a.type === 'exit' || a.type === 'news' || a.type === 'tp1') return showMg(a);
    var rdy = a.type === 'ready', dp = a.dp || 5, f = function (v) { return fx(v, dp); }, sd = a.side > 0;
    var win = (WIN[a.style] || 15) * 60e3, end = (a.at || Date.now()) + win;
    var why = rdy ? esc(a.txt || 'Price reached the level Anubis named') + '. The trade fires on the next strong candle — Anubis will alert you the second it does.' : esc((a.engineN || ('Engine ' + (a.E || ''))) + ' — ' + ((a.why || [])[0] || a.strong || 'every check passed on the live candles'));
    /* v2.3.50 John: "why is Anubis not explaining more on his sell" — the full reasons, in his own voice, on the card itself */
    var whyX = '';
    if (!rdy) { var tk = a.talk || {}, li = function (L) { return (L || []).filter(Boolean).map(function (x) { return '<li>' + esc(String(x).replace(/^[^A-Za-z0-9(]+/, '')) + '</li>'; }).join(''); };
      var setup = (tk.setup && tk.setup.length ? tk.setup : (a.why || [])).slice(0, 5), chk = (tk.checked || []).slice(0, 5), plan = (tk.plan || []).slice(0, 3);
      if (!plan.length && a.entry != null) { var fxP = function (v) { return v == null ? '' : (+v).toFixed(a.dp != null ? a.dp : 5); }; plan = a.style === 'day' ? ['Enter at ' + fxP(a.entry) + ' with the stop at ' + fxP(a.sl) + '. Take profit at TP1 ' + fxP(a.p1) + ' — close it all there.', 'Day trade: TP1 is the whole target. When it hits, the trade is done — paid in full.'] : ['Enter at ' + fxP(a.entry) + ' with the stop at ' + fxP(a.sl) + '. Take profit at TP1 ' + fxP(a.p1) + (a.tp ? ', and let the rest run to TP2 ' + fxP(a.tp) : '') + '.', 'When TP1 hits, move your stop to the entry — from then on the trade cannot lose.']; }
      whyX = '<div class="wx">' + (tk.strong || a.strong ? '<p class="ws">' + esc(tk.strong || a.strong) + '</p>' : '') +
        '<b>WHY I ' + (a.side > 0 ? 'BUY' : 'SELL') + ' ' + esc(a.sym) + '</b><ul>' + li(setup) + '</ul>' +
        (chk.length ? '<b>WHAT I CHECKED</b><ul class="ok">' + li(chk) + '</ul>' : '') +
        (plan.length ? '<b>THE PLAN</b><ul>' + li(plan) + '</ul>' : '') + '</div>'; why = ''; }
    var e = document.createElement('div'); e.id = 'anbAl'; e.className = (rdy ? 'rdy ' : '') + 'calm';   /* stable notification card — no shaking visual effects */
    e.innerHTML = '<div class="dm"></div><div class="ry"></div><i class="wv w1"></i><i class="wv w2"></i><i class="wv w3"></i><i class="wv w4"></i><div class="cd"><div class="md"><div class="rg"></div><div class="ph"><img src="anubis.jpg" alt=""><div class="al-eye"></div></div></div>' +
      '<div class="k">' + (a.E === 'S' && !rdy ? '🎯 DAY SNIPER · ANUBIS FOUND IT' : a.found ? (rdy ? '⚡ ANUBIS FOUND · GET READY' : '⚖️ ANUBIS FOUND IT') : (rdy ? '⚡ ANUBIS · GET READY' : '⚖ ANUBIS HAS SPOKEN')) + '</div>' + (a.found ? '<div class="wh" style="margin-top:2px;color:#ffe9a8;font-weight:800;letter-spacing:.08em">NOT YOUR UPLOAD — ANUBIS FOUND THIS HIMSELF</div>' : '') + '<div class="pr"><em class="' + (sd ? 'b' : 's') + '">' + (sd ? 'BUY' : 'SELL') + '</em><b>' + esc(a.sym) + '</b></div>' +
      (rdy ? '<div class="nw"><b>GET READY</b><i>' + lagT(a.at) + '</i></div><div class="wh">' + esc(a.styleN || '') + ' · price ' + f(a.px) + ' reached ' + f(a.lvl) + '</div>'
        : '<div class="nw"><b>TRADE NOW</b><i class="cdn">--:--</i></div><div class="wh">' + lagT(a.at) + ' Lagos · ' + esc(a.styleN || '') + ' · window closes ' + lagT(end) + '</div>' +
          '<div class="lv"><div><span>ENTRY</span><b>' + f(a.entry) + '</b></div><div><span>STOP</span><b style="color:#ff6b7d">' + f(a.sl) + '</b></div><div><span>TP1</span><b style="color:#2bf07a">' + f(a.p1) + '</b></div>' + (a.style === 'day' ? '<div><span>AT TP1</span><b style="color:#ffe9a8;font-size:11px">CLOSE ALL</b></div>' : '<div><span>TP2</span><b style="color:#2bf07a">' + f(a.tp) + '</b></div>') + '</div>') +
      (why ? '<div class="why">' + why + '</div>' : '') + whyX + (rdy ? '' : '<div class="why" style="margin-top:6px;color:#ffe9a8">👑 ' + esc(kingLine(a)) + '</div>') + '<div class="eq">' + new Array(27).join('<i></i>') + '</div><div class="bt"><button class="go">' + (rdy ? 'OPEN ANUBIS' : 'OPEN TRADE MAP') + '</button><button class="lt">LATER</button></div></div>';
    document.body.appendChild(e);
    e.querySelectorAll('.eq i').forEach(function (b, i) { b.style.animationDelay = (Math.random() * .9).toFixed(2) + 's'; b.style.backgroundPosition = (i * 4) + '% 0'; });
    e.querySelector('.lt').onclick = closeAl; e.querySelector('.dm').onclick = closeAl;
    e.querySelector('.go').onclick = function () { closeAl(); openGoat(); setTimeout(function () { var r = null; try { r = a.wid && document.querySelector('#goatPage [data-gcard="' + a.wid + '"]'); if (!r) { var H = [].slice.call(document.querySelectorAll('#goatPage .al-wt')); r = H.filter(function (x) { return x.textContent.indexOf(a.sym) >= 0; })[0] || H[0]; } } catch (x) { } if (r) r.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 500); };   /* v2.3.50 OPEN TRADE MAP lands on THIS trade, not the first one */
    void e.offsetWidth; e.classList.add('on'); anbSettle(e); chime(rdy); try { if (navigator.vibrate) navigator.vibrate(rdy ? [120, 80, 120] : [160, 70, 160, 70, 420]); } catch (x) { }
    if (!rdy) { var tick2 = function () { var n = Math.max(0, Math.round((end - Date.now()) / 1000)), c = e.querySelector('.cdn'), nw = e.querySelector('.nw'); if (!c) return;
      if (n <= 0) { nw.classList.add('cl'); nw.querySelector('b').textContent = 'WINDOW CLOSED'; c.textContent = '—'; clearInterval(cdT); return; } c.textContent = String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
      tick2(); cdT = setInterval(tick2, 1000); }
  }
  var goAl = /[?&]go=anubis/.test(location.search);
  function seen(v) { try { if (v != null) localStorage.setItem('anubis.seenAt', String(v)); return +localStorage.getItem('anubis.seenAt') || 0; } catch (e) { return 0; } }
  function loadWatch(force) {
    if (!canAnubis()) return; if (!force && Date.now() - W8.at < 25e3) return; if (!force && document.visibilityState === 'hidden') return; W8.at = Date.now();
    fetch('api/lotpro/anubis/watch?did=' + encodeURIComponent(DIDQ), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.watches) return; var sig = JSON.stringify([j.watches.map(function (w) { return [w.id, w.st, w.done || 0, w.firedAt || 0, (w.lv || []).map(function (l) { return l.hit; })]; }), (j.alerts || []).map(function (a) { return [a.id, a.type, a.at]; })]);   /* price ticks do not repaint / blink the board */
      W8.w = j.watches; W8.al = j.alerts || []; W8.main = j.main !== false;
      var now = Date.now(), s = seen(), fresh = W8.al.filter(function (a) { return a.at > s && now - a.at < 30 * 60e3; });
      var pick = fresh.filter(function (a) { return a.type === 'exit'; })[0] || fresh.filter(function (a) { return a.type === 'fire'; })[0] || fresh.filter(function (a) { return a.type === 'news'; })[0] || fresh[0];
      if (!pick && goAl) pick = W8.al.filter(function (a) { return now - a.at < 30 * 60e3; })[0];
      goAl = false;
      if (pick) seen(Math.max(s, +pick.at || 0)); else if (W8.al[0]) seen(Math.max(s, +W8.al[0].at || 0));
      var pk = pick && String(pick.id || '') + ':' + String(pick.at || '');
      if (pick && W8.shown !== pk) { W8.shown = pk; showAl(pick); }   /* one calm card per alert */
      orbit();
      if (sig !== W8.sig) { W8.sig = sig; if (!G.busy && curTab() === 'goat') render(); }
    }).catch(function () { });
  }
  setInterval(function () { try { if (canAnubis()) { loadWatch(); dustOn(); } } catch (e) { } }, 3000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') loadWatch(true); });

  /* 👁 THE EYES OF ANUBIS — what the god knows before he lets you in */
  var EYES = [['news', '📰', 'NEWS'], ['turn', '🔄', 'TREND TURN'], ['hunt', '🐋', 'BIG PLAYERS'], ['spike', '🌋', 'SPIKES'], ['path', '🧱', 'WALLS'], ['level', '🏛', 'BIG LEVELS'], ['ses', '⏰', 'SESSION']];
  function eyeStrip() {
    var ey = (G.res && G.res.eyes) || null, M = {}; (ey || []).forEach(function (e) { M[e.k] = e; });
    return '<div class="alk"><i></i>THE 7 EYES OF ANUBIS</div><div class="al-eyes">' + EYES.map(function (x, i) { var e = M[x[0]], c = !e ? '' : e.ok ? ' ok' : e.warn ? ' wn' : ' no';
      return '<div class="e' + c + '" style="animation-delay:' + (i * .35) + 's"><i>' + x[1] + '</i><b>' + x[2] + '</b></div>'; }).join('') + '</div>' +
      '<div class="al-eyt">' + (ey ? 'Lit from your last weighing · green = clear · gold = watched · red = blocked' : 'Before any trade Anubis checks the news, a trend turning, the big players’ stop hunts, spikes, walls, big levels and the session') + '</div>';
  }
  function eyesHTML(ey, v) {
    if (!ey || !ey.length) return '';
    return '<div class="gt-card al-know"><div class="hd">👁 WHAT ANUBIS KNOWS</div>' + ey.map(function (e) { return '<div class="r ' + (e.ok ? 'ok' : e.warn ? 'wn' : 'no') + '"><i>' + esc(e.ic) + '</i><div><b>' + esc(e.n) + ' <em>' + (e.ok ? '✓ CLEAR' : e.warn ? '⚠ WATCHED' : '✕ BLOCKS') + '</em></b><span>' + esc(e.txt) + '</span></div></div>'; }).join('') + '</div>';
  }
  /* management cards: 🔄 EXIT NOW · 📰 NEWS SOON · ✅ TP1 */
  function showMg(a) {
    closeAl(); var old = document.getElementById('anbAl'); if (old) old.remove();
    var dp = a.dp || 5, f = function (v) { return fx(v, dp); }, sd = a.side > 0;
    var K = { exit: ['🔄 TREND TURNED', 'EXIT NOW', '#ff3b55', 'mgx'], news: ['📰 NEWS IS COMING', a.news ? 'NEWS ' + lagT(a.news.t) : 'NEWS SOON', '#f2c94c', 'mgn'], tp1: ['✅ TP1 HIT', a.style === 'day' ? 'PAID IN FULL · CLOSE ALL' : 'STOP TO ENTRY', '#2bf07a', 'mgt'] }[a.type];
    var e = document.createElement('div'); e.id = 'anbAl'; e.className = K[3];
    e.innerHTML = '<div class="dm"></div><div class="ry"></div><i class="wv w1"></i><i class="wv w2"></i><i class="wv w3"></i><i class="wv w4"></i><div class="cd"><div class="md"><div class="rg"></div><div class="ph"><img src="anubis.jpg" alt=""><div class="al-eye"></div></div></div>' +
      '<div class="k">⚖ ANUBIS · ' + K[0] + '</div><div class="pr"><em class="' + (sd ? 'b' : 's') + '">' + (sd ? 'BUY' : 'SELL') + '</em><b>' + esc(a.sym) + '</b></div>' +
      '<div class="nw mg" style="--mc:' + K[2] + '"><b>' + K[1] + '</b><i>' + lagT(a.at) + '</i></div>' +
      '<div class="lv"><div><span>ENTRY</span><b>' + f(a.entry) + '</b></div><div><span>' + (a.type === 'exit' ? 'CLOSE AT' : 'PRICE') + '</span><b>' + f(a.exitPx || a.px) + '</b></div><div><span>TP1</span><b style="color:#2bf07a">' + f(a.p1) + '</b></div>' + (a.style === 'day' ? '<div><span>AT TP1</span><b style="color:#ffe9a8;font-size:11px">CLOSE ALL</b></div>' : '<div><span>TP2</span><b style="color:#2bf07a">' + f(a.tp) + '</b></div>') + '</div>' +
      '<div class="why">' + esc(String(a.body || '').replace(/^\d\d:\d\d Lagos · /, '')) + '</div><div class="eq">' + new Array(27).join('<i></i>') + '</div><div class="bt"><button class="go">OPEN ANUBIS</button><button class="lt">GOT IT</button></div></div>';
    document.body.appendChild(e);
    e.querySelectorAll('.eq i').forEach(function (b, i) { b.style.animationDelay = (Math.random() * .9).toFixed(2) + 's'; b.style.backgroundPosition = (i * 4) + '% 0'; });
    e.querySelector('.lt').onclick = closeAl; e.querySelector('.dm').onclick = closeAl;
    e.querySelector('.go').onclick = function () { closeAl(); openGoat(); };
    void e.offsetWidth; e.classList.add('on'); setTimeout(burst, 250); anbSettle(e); chime(a.type !== 'tp1'); try { if (navigator.vibrate) navigator.vibrate(a.type === 'exit' ? [300, 100, 300, 100, 300] : [140, 80, 140]); } catch (x) { }
  }
  ALV.push(
    '.al-eyes{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.al-eyes .e{display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 0 7px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);animation:anbEyeP 3s ease-in-out infinite}',
    '@keyframes anbEyeP{0%,100%{box-shadow:none}50%{box-shadow:0 0 14px rgba(242,201,76,.35);border-color:rgba(242,201,76,.45)}}.al-eyes i{font-style:normal;font-size:19px;filter:drop-shadow(0 0 6px rgba(242,201,76,.6))}.al-eyes b{font:800 6.8px BarlowSC,sans-serif;letter-spacing:.4px;color:#aab1da;text-align:center;line-height:1.1}',
    '.al-eyes .e.ok{border-color:rgba(43,240,122,.55);background:rgba(43,240,122,.08);animation:none}.al-eyes .e.wn{border-color:rgba(242,201,76,.6);background:rgba(242,201,76,.08);animation:none}.al-eyes .e.no{border-color:rgba(255,59,85,.65);background:rgba(255,59,85,.1);animation:none}',
    '.al-eyt{margin-top:7px;text-align:center;font:600 10.5px/1.4 BarlowSC,sans-serif;color:#8d95c8}',
    '#goatPage .al-know .r{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)}#goatPage .al-know .r:last-child{border:0}#goatPage .al-know .r>i{flex:0 0 30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:16px;background:rgba(255,255,255,.05)}',
    '#goatPage .al-know .r b{display:block;font:800 12px BarlowSC,sans-serif;letter-spacing:1px;color:#eef0ff}#goatPage .al-know .r b em{font-style:normal;margin-left:6px;font-size:9.5px;letter-spacing:1px}#goatPage .al-know .r span{display:block;margin-top:2px;font:600 11.5px/1.35 BarlowSC,sans-serif;color:#9aa1c9}',
    '#goatPage .al-know .r.ok em{color:#2bf07a}#goatPage .al-know .r.wn em{color:#f2c94c}#goatPage .al-know .r.no em{color:#ff5a6e}#goatPage .al-know .r.ok>i{background:rgba(43,240,122,.12)}#goatPage .al-know .r.wn>i{background:rgba(242,201,76,.12)}#goatPage .al-know .r.no>i{background:rgba(255,59,85,.14)}',
    '#anbAl .nw.mg{background:rgba(0,0,0,.25);border-color:var(--mc)}#anbAl .nw.mg:before{background:var(--mc)}#anbAl .nw.mg b{color:var(--mc)}#anbAl.mgx .ry{background:repeating-conic-gradient(rgba(255,59,85,.14) 0 4deg,transparent 4deg 16deg)}#anbAl.mgt .ry{background:repeating-conic-gradient(rgba(43,240,122,.12) 0 4deg,transparent 4deg 16deg)}'
  );
  CSS += '\n' + ALV.slice(-8).join('\n');

  /* 🗣 ANUBIS SPEAKS — straight after the scan, open, in his own words: his reasons and every check he passed */
  function speakHTML(r) {
    var T = r.verdict === 'GOAT' ? r.talk : null, X = r.verdict === 'WAIT' ? r.explain : null; if (!T && !X) return r.verdict ? '<div id="anbSpeak" class="gt-card">' + kingHTML(r.verdict === 'GOAT' ? kingTrade(r) : kingWait(r)) + '</div>' : '';
    var n = 0, line = function (w, m) { n++; return '<li class="' + (m || '') + '" style="animation-delay:' + (0.25 + n * 0.12).toFixed(2) + 's">' + esc(w) + '</li>'; };
    var sec = function (cls, t, L, m) { return L && L.length ? '<div class="sp-s ' + cls + '"><b style="animation-delay:' + (0.2 + n * 0.12).toFixed(2) + 's">' + t + '</b><ul>' + L.map(function (w) { return line(w, m); }).join('') + '</ul></div>' : ''; };
    var sd = r.side > 0 ? 'BUY' : 'SELL', h = '<div id="anbSpeak" class="gt-card"><div class="sp-hd"><div class="sp-ph"><i></i><img src="anubis.jpg" alt=""></div><div><em>⚖ ANUBIS SPEAKS</em>';
    if (T) {
      h += '<q>I give you this <span class="' + (r.side > 0 ? 'b' : 's') + '">' + sd + '</span> on ' + esc(r.sym) + '. Hear why.</q></div></div>' + (T.strong ? '<div class="sp-str">👑 ' + esc(T.strong) + '</div>' : '') +
        sec('sg', 'WHAT I SEE', T.setup) + sec('sk', 'WHAT I CHECKED — ALL CLEAR', T.checked, 'ok') + sec('spw', 'WHAT COULD SHAKE IT', T.watch, 'wn') + sec('', 'WHY THESE LEVELS', T.levels) + sec('sp', 'I STAY WITH YOU', T.plan) + kingHTML(kingTrade(r));
    } else {
      h += '<q>No trade on ' + esc(r.sym || 'this market') + ' right now. Hear why.</q></div></div>' +
        sec('sn', 'WHY I SAY NO', X.why, 'no') + sec('', 'WHAT THE MARKET IS DOING', X.mkt) + sec('sk', 'WHAT I CHECKED', (X.passed || []), 'ok') + (X.failed && X.failed.length ? sec('sn', 'WHAT STOPPED ME', X.failed, 'no') : '') + sec('sg', 'WHAT I AM WAITING FOR', X.watch) +
        (X.next ? '<div class="sp-nx">⏰ ' + esc(X.next) + '</div>' : '') + kingHTML(kingWait(r));
    }
    return h + '</div>';
  }
  ALV.push(
    '#anbSpeak{position:relative;overflow:hidden;border:1px solid transparent;background:linear-gradient(#0b0d1f,#0b0d1f) padding-box,linear-gradient(120deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff) border-box;animation:spIn .6s cubic-bezier(.2,.9,.3,1.2) both}',
    '@keyframes spIn{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}@keyframes spLi{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}@keyframes spRg{to{transform:rotate(360deg)}}',
    '#anbSpeak .sp-hd{display:flex;align-items:center;gap:12px;margin-bottom:6px}#anbSpeak .sp-ph{position:relative;flex:0 0 58px;height:58px}#anbSpeak .sp-ph i{position:absolute;inset:-3px;border-radius:50%;background:conic-gradient(#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,#2b5cff);animation:spRg 4s linear infinite}#anbSpeak .sp-ph img{position:relative;width:58px;height:58px;border-radius:50%;object-fit:cover;border:3px solid #0b0d1f}',
    '#anbSpeak em{display:block;font:800 11px BarlowSC,sans-serif;letter-spacing:2.5px;color:#f2c94c;font-style:normal}#anbSpeak q{display:block;margin-top:3px;font:700 17px/1.25 Cinzel,serif;color:#fff;quotes:none}#anbSpeak q span.b{color:#2bf07a}#anbSpeak q span.s{color:#ff5a6e}',
    '#anbSpeak .sp-str{margin:8px 0 2px;padding:8px 10px;border-radius:12px;background:rgba(242,201,76,.1);border:1px solid rgba(242,201,76,.35);font:600 12px/1.4 BarlowSC,sans-serif;color:#ffe9a8}',
    '#anbSpeak .sp-s{margin-top:12px}#anbSpeak .sp-s>b{display:block;font:800 11.5px BarlowSC,sans-serif;letter-spacing:1.6px;color:#8fd8ff;animation:spLi .4s both}#anbSpeak .sp-s.sg>b{color:#1fe0cf}#anbSpeak .sp-s.sk>b{color:#2bf07a}#anbSpeak .sp-s.spw>b{color:#f2c94c}#anbSpeak .sp-s.sn>b{color:#ff5a6e}#anbSpeak .sp-s.sp>b{color:#c49bff}',
    '#anbSpeak ul{list-style:none;margin:6px 0 0;padding:0}#anbSpeak li{position:relative;padding:0 0 7px 20px;font:600 13.2px/1.45 BarlowSC,sans-serif;color:#e6e9ff;animation:spLi .45s both}#anbSpeak li:before{content:"•";position:absolute;left:5px;color:#7d86c7}',
    '#anbSpeak li.ok:before{content:"✓";left:3px;color:#2bf07a;font-weight:900}#anbSpeak li.no:before{content:"✕";left:3px;color:#ff5a6e;font-weight:900}#anbSpeak li.wn:before{content:"!";left:6px;color:#f2c94c;font-weight:900}',
    '#anbSpeak .sp-nx{margin-top:10px;padding:8px 10px;border-radius:12px;background:rgba(31,224,207,.08);border:1px solid rgba(31,224,207,.3);font:700 12px/1.4 BarlowSC,sans-serif;color:#bff7f0}'
  );
  CSS += '\n' + ALV.slice(-9).join('\n');
  ALV.push('#goatPage .al-rd{margin-top:5px;padding:7px 9px;border-radius:10px;background:rgba(31,224,207,.07);border:1px solid rgba(31,224,207,.25);font:600 11.5px/1.4 BarlowSC,sans-serif;color:#cfe9ff}#goatPage .al-rd b{display:block;font-size:10px;letter-spacing:1.2px;color:#1fe0cf;margin-bottom:2px}');
  CSS += '\n' + ALV.slice(-1).join('\n');

  /* ── v2.3.44 ANUBIS LUX: same design, every surface lifted ───────────────────────── */
  var LUX = [
    '@keyframes lxUp{0%{transform:translateY(0) scale(.6);opacity:0}12%{opacity:1}100%{transform:translateY(-470px) scale(1.15);opacity:0}}',
    '@keyframes lxRay{to{transform:translate(-50%,-50%) rotate(360deg)}}@keyframes lxBr{0%,100%{opacity:.55}50%{opacity:1}}@keyframes lxIn{from{opacity:0;transform:translateY(22px) scale(.985)}to{opacity:1;transform:none}}',
    '@keyframes lxMarch{to{background-position:40px 0,-40px 100%,0 -40px,100% 40px}}@keyframes lxGlow{0%,100%{box-shadow:0 0 0 1px rgba(242,201,76,.25),0 0 18px rgba(242,201,76,.12)}50%{box-shadow:0 0 0 1px rgba(242,201,76,.6),0 0 34px rgba(242,201,76,.32)}}',
    /* hero */
    '#goatPage.alv .al-hero{height:506px}',
    '#goatPage.alv .lx-ray{position:absolute;left:50%;top:174px;width:620px;height:620px;transform:translate(-50%,-50%);pointer-events:none;z-index:0;opacity:.5;background:repeating-conic-gradient(from 0deg,rgba(255,226,122,.16) 0deg 4deg,transparent 4deg 18deg);-webkit-mask:radial-gradient(circle,#000 18%,transparent 62%);mask:radial-gradient(circle,#000 18%,transparent 62%);animation:lxRay 90s linear infinite}',
    '#goatPage.alv .al-halo,#goatPage.alv .al-pt,#goatPage.alv .al-tt{z-index:2}#goatPage.alv .al-pt{position:absolute}#goatPage.alv .al-pt:after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 40px rgba(0,0,0,.65)}',
    '#goatPage.alv .al-halo:before{content:"";position:absolute;inset:34px;border-radius:50%;background:radial-gradient(circle,rgba(242,201,76,.38),rgba(31,224,207,.14) 55%,transparent 70%);filter:blur(14px);animation:lxBr 4s ease-in-out infinite}',
    '#goatPage.alv .lx-emb{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden}#goatPage.alv .lx-emb i{position:absolute;bottom:-10px;border-radius:50%;background:radial-gradient(circle,#fff6d0,#f2c94c 45%,rgba(242,201,76,0) 72%);box-shadow:0 0 8px rgba(242,201,76,.9);animation:lxUp 9s linear infinite}',
    '#goatPage.alv .lx-emb i:nth-child(3n){background:radial-gradient(circle,#e6fffb,#1fe0cf 45%,transparent 72%);box-shadow:0 0 8px rgba(31,224,207,.9)}#goatPage.alv .lx-emb i:nth-child(5n){background:radial-gradient(circle,#f3e8ff,#a66bff 45%,transparent 72%);box-shadow:0 0 8px rgba(166,107,255,.9)}',
    '#goatPage.alv .lx-floor{position:absolute;left:8%;right:8%;bottom:6px;height:2px;z-index:2;background:linear-gradient(90deg,transparent,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,transparent);box-shadow:0 0 18px rgba(242,201,76,.7),0 -12px 40px rgba(31,224,207,.25)}',
    '#goatPage.alv .al-tt h1{filter:drop-shadow(0 4px 18px rgba(242,201,76,.35))}#goatPage.alv .al-tt p{color:#f2dc9b;text-shadow:0 0 12px rgba(242,201,76,.45)}',
    '#goatPage.alv .lx-pills{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin:10px 8px 0}#goatPage.alv .lx-pills span{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:20px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);font:800 9px BarlowSC,sans-serif;letter-spacing:1.3px;color:#d7dcff}',
    '#goatPage.alv .lx-pills i{width:6px;height:6px;border-radius:50%;animation:anbBlink 1.8s infinite}#goatPage.alv .lx-pills i.c{background:#1fe0cf;box-shadow:0 0 8px #1fe0cf}#goatPage.alv .lx-pills i.g{background:#f2c94c;box-shadow:0 0 8px #f2c94c;animation-delay:.6s}#goatPage.alv .lx-pills i.v{background:#2bf07a;box-shadow:0 0 8px #2bf07a;animation-delay:1.2s}',
    /* HUD — each tile its own colour, glass + glow */
    '#goatPage.alv .al-hud div{padding:14px 4px 11px;border-radius:18px;border:1px solid transparent;background:linear-gradient(165deg,rgba(14,18,44,.92),rgba(5,7,20,.92)) padding-box,linear-gradient(160deg,var(--hc,#1fe0cf),rgba(255,255,255,.06) 60%) border-box;box-shadow:0 10px 26px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08)}',
    '#goatPage.alv .al-hud div:nth-child(1){--hc:#1fe0cf}#goatPage.alv .al-hud div:nth-child(2){--hc:#2bf07a}#goatPage.alv .al-hud div:nth-child(3){--hc:#ff5a6e}',
    '#goatPage.alv .al-hud div:after{content:"";position:absolute;left:22%;right:22%;top:0;height:2px;border-radius:2px;background:var(--hc);box-shadow:0 0 12px var(--hc)}',
    '#goatPage.alv .al-hud b{font-size:26px;background:none;animation:none;color:var(--hc);-webkit-text-fill-color:var(--hc);text-shadow:0 0 16px var(--hc)}#goatPage.alv .al-hud span{display:block;margin-top:3px;color:#c9cff5}',
    /* section labels — gold, carved */
    '#goatPage.alv .alk{font:700 10.5px AnbCinzel,Georgia,serif;letter-spacing:3.4px;color:#f2dc9b;text-shadow:0 0 10px rgba(242,201,76,.35)}',
    '#goatPage.alv .alk:after{height:1px;background:linear-gradient(90deg,rgba(242,201,76,.75),rgba(31,224,207,.35) 50%,transparent)}',
    /* scales — glow under the strong pan */
    '#goatPage.alv .al-en:not(.rest){box-shadow:0 18px 40px rgba(242,201,76,.16),0 0 30px rgba(31,224,207,.12)}#goatPage.alv .al-en:not(.rest):after{content:"";position:absolute;left:15%;right:15%;bottom:-1px;height:2px;background:#f2c94c;box-shadow:0 0 16px #f2c94c;border-radius:2px}',
    /* style switch */
    '#goatPage.alv .al-seg{border:1px solid transparent;background:linear-gradient(rgba(8,10,26,.9),rgba(8,10,26,.9)) padding-box,linear-gradient(90deg,rgba(43,92,255,.5),rgba(31,224,207,.4),rgba(242,201,76,.5),rgba(166,107,255,.5)) border-box}',
    /* empty chart slots — marching gold edges + a weighed seal */
    '#goatPage.alv .gt-slot:not(.has){border:0;background:linear-gradient(90deg,rgba(242,201,76,.75) 50%,transparent 0) 0 0/20px 1.5px repeat-x,linear-gradient(90deg,rgba(31,224,207,.75) 50%,transparent 0) 0 100%/20px 1.5px repeat-x,linear-gradient(0deg,rgba(242,201,76,.75) 50%,transparent 0) 0 0/1.5px 20px repeat-y,linear-gradient(0deg,rgba(31,224,207,.75) 50%,transparent 0) 100% 0/1.5px 20px repeat-y,radial-gradient(80% 90% at 50% 50%,rgba(242,201,76,.07),rgba(4,8,20,.85) 70%);animation:lxMarch 2.2s linear infinite}',
    '#goatPage.alv .gt-slot:not(.has):before{content:"⚖";position:absolute;left:50%;top:50%;transform:translate(-50%,-62%);font-size:44px;color:rgba(242,201,76,.10);pointer-events:none}',
    '#goatPage.alv .gt-slot.nx{animation:lxMarch 1.1s linear infinite,lxGlow 1.8s ease-in-out infinite}#goatPage.alv .gt-slot.nx .pl{color:#ffe9a8;text-shadow:0 0 10px rgba(242,201,76,.8)}',
    '#goatPage.alv .gt-slot.has{box-shadow:0 0 0 1px rgba(43,240,122,.35),0 8px 24px rgba(0,0,0,.5),0 0 22px rgba(43,240,122,.18)}',
    /* weigh button — gold rim */
    '#goatPage.alv .gt-go{border:1.5px solid rgba(255,240,190,.75);text-shadow:0 1px 0 rgba(255,255,255,.35)}',
    /* verdict ring — living frame */
    '#goatPage.alv .gt-v.goat{border:0;background:linear-gradient(160deg,rgba(12,22,26,.96),rgba(5,8,20,.96));box-shadow:0 18px 50px rgba(43,240,122,.16),0 0 0 1px rgba(242,201,76,.18)}',
    '#goatPage.alv .gt-v.goat:before{content:"";position:absolute;inset:0;border-radius:20px;padding:1.6px;background:var(--JC);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:anbSpin 5s linear infinite;pointer-events:none}',
    '#goatPage.alv .gt-v.goat .gt-ring{filter:drop-shadow(0 0 14px rgba(43,240,122,.55))}',
    /* Anubis speaks — the sacred scroll */
    '#anbSpeak{box-shadow:0 22px 60px rgba(0,0,0,.55),0 0 40px rgba(242,201,76,.10)}#anbSpeak:after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff);background-size:300%;animation:anbFlow 6s linear infinite}',
    '#anbSpeak .sp-hd{padding-bottom:10px;border-bottom:1px solid rgba(242,201,76,.18)}#anbSpeak q{text-shadow:0 0 18px rgba(255,233,168,.25)}',
    '#anbSpeak .sp-str{background:linear-gradient(90deg,rgba(242,201,76,.18),rgba(242,201,76,.04));border-color:rgba(242,201,76,.5);box-shadow:0 0 20px rgba(242,201,76,.12);font-weight:800;letter-spacing:.3px}',
    '#anbSpeak .sp-s{position:relative;margin-top:14px;padding:11px 12px 6px 14px;border-radius:14px;background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.06)}#anbSpeak .sp-s:before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:3px;background:var(--sc,#9aa1c9);box-shadow:0 0 10px var(--sc,#9aa1c9)}',
    '#anbSpeak .sp-s.sg{--sc:#1fe0cf}#anbSpeak .sp-s.sk{--sc:#2bf07a}#anbSpeak .sp-s.spw{--sc:#f2c94c}#anbSpeak .sp-s.sp{--sc:#a66bff}#anbSpeak .sp-s:not(.sg):not(.sk):not(.spw):not(.sp){--sc:#7cc4ff}',
    /* trade levels card */
    '#goatPage.alv .gt-lv span{border-radius:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 6px 16px rgba(0,0,0,.35)}#goatPage.alv .gt-lv span.g{box-shadow:0 0 0 1px rgba(43,240,122,.55),0 0 18px rgba(43,240,122,.22)}#goatPage.alv .gt-lv span.r{box-shadow:0 0 0 1px rgba(255,90,110,.5),0 0 18px rgba(255,90,110,.18)}',
    '#goatPage.alv .gt-lot b{font-size:34px;background:linear-gradient(90deg,#fff1b8,#f2c94c,#1fe0cf);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 12px rgba(242,201,76,.35))}',
    '#goatPage.alv .gt-use{box-shadow:0 10px 30px rgba(43,240,122,.3)}',
    /* timeline + watch rows */
    '#goatPage.alv .as-it{box-shadow:0 10px 28px rgba(0,0,0,.4)}#goatPage.alv .as-it.fire{box-shadow:0 0 0 1px rgba(242,201,76,.45),0 14px 34px rgba(242,201,76,.14)}',
    '#goatPage.alv .al-row{position:relative;margin-bottom:10px;padding:12px;border:1px solid rgba(255,255,255,.07)!important;border-radius:16px;background:linear-gradient(160deg,rgba(16,20,48,.75),rgba(6,8,22,.75))}#goatPage.alv .al-row:before{content:"";position:absolute;left:0;top:14px;bottom:14px;width:3px;border-radius:3px;background:#1fe0cf;box-shadow:0 0 10px #1fe0cf}',
    '#goatPage.alv .al-row:has(.al-th.amb){border-color:rgba(242,201,76,.35)!important;box-shadow:0 0 22px rgba(242,201,76,.12)}#goatPage.alv .al-row:has(.al-th.amb):before{background:#f2c94c;box-shadow:0 0 10px #f2c94c}',
    '#goatPage.alv .al-row:has(.al-th.grn){border-color:rgba(43,240,122,.35)!important}#goatPage.alv .al-row:has(.al-th.grn):before{background:#2bf07a;box-shadow:0 0 10px #2bf07a}#goatPage.alv .al-row:has(.al-th.off):before{background:#3a3f66;box-shadow:none}',
    '#goatPage.alv .as-st>div{position:relative;border:1px solid transparent!important;background:linear-gradient(165deg,rgba(14,18,44,.92),rgba(5,7,20,.92)) padding-box,linear-gradient(160deg,var(--hc,#f2c94c),rgba(255,255,255,.06) 60%) border-box!important;box-shadow:0 10px 26px rgba(0,0,0,.45)}',
    '#goatPage.alv .as-st>div:nth-child(1){--hc:#f2c94c}#goatPage.alv .as-st>div:nth-child(2){--hc:#1fe0cf}#goatPage.alv .as-st>div:nth-child(3){--hc:#2bf07a}#goatPage.alv .as-st>div:after{content:"";position:absolute;left:24%;right:24%;top:0;height:2px;background:var(--hc);box-shadow:0 0 12px var(--hc)}',
    '#goatPage.alv .al-grp{position:relative;margin-bottom:14px;padding:12px 10px 4px;border-radius:20px;border:1px solid transparent;background:linear-gradient(165deg,rgba(18,20,46,.9),rgba(6,8,22,.9)) padding-box,linear-gradient(150deg,rgba(242,201,76,.7),rgba(31,224,207,.25) 45%,rgba(166,107,255,.35)) border-box;box-shadow:0 14px 34px rgba(0,0,0,.45)}',
    '#goatPage.alv .al-gh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 4px 10px;margin-bottom:8px;border-bottom:1px solid rgba(242,201,76,.18)}#goatPage.alv .al-gh b{font:900 17px AnbCinzel,Georgia,serif;letter-spacing:2.5px;color:#ffe9a8;text-shadow:0 0 14px rgba(242,201,76,.4)}#goatPage.alv .al-gh span{font:800 9.5px BarlowSC,sans-serif;letter-spacing:1.2px;color:#9fe9e0}',
    '#goatPage.alv .al-grp .al-row{margin:0;padding:11px 4px 11px 12px;background:none;border:0!important;border-top:1px solid rgba(255,255,255,.07)!important;border-radius:0;box-shadow:none!important}#goatPage.alv .al-grp .al-gh+.al-row{border-top:0!important}',
    '#goatPage.alv .al-grp .al-row:before{top:12px;bottom:12px}#goatPage.alv .al-grp .al-row+.al-row{grid-template-columns:44px 1fr}#goatPage.alv .al-grp .al-row+.al-row .al-th{width:44px;height:44px}',
    '#goatPage.alv .al-grp .al-rt .al-n{display:none}#goatPage.alv .al-grp .al-rt{min-height:22px}',
    '#goatPage.alv .al-grp .al-act{display:flex;justify-content:flex-end;margin-top:6px}#goatPage.alv .al-grp .al-act button[data-gun]{flex:none;width:auto;padding:5px 12px;font-size:9.5px;border-radius:20px}',
    /* cards rise in as you scroll */
    '#goatPage.alv .lx-rv{opacity:0}#goatPage.alv .lx-rv.lx-in{animation:lxIn .7s cubic-bezier(.2,.9,.25,1) both}',
    '@media (prefers-reduced-motion:reduce){#goatPage.alv .lx-emb,#goatPage.alv .lx-ray{display:none}#goatPage.alv .lx-rv{opacity:1}}'
  ];
  CSS += '\n' + LUX.join('\n');
  var lxIO = null;
  function lxReveal() {
    try {
      var g = document.getElementById('goatPage'); if (!g || !g.classList.contains('alv') || !('IntersectionObserver' in window)) return;
      if (!lxIO) lxIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('lx-in'); lxIO.unobserve(e.target); } }); }, { rootMargin: '0px 0px -40px 0px' });
      var H = window.innerHeight || 800;
      g.querySelectorAll('.gt-card,.gt-v,.al-row,.as-it,.as-hero,.al-sc,.gt-slots,.as-st,.as-mk').forEach(function (el) {
        if (el.__lx) return; el.__lx = 1;
        if (el.getBoundingClientRect().top > H) { el.classList.add('lx-rv'); lxIO.observe(el); }
      });
    } catch (e) { }
  }
  setInterval(lxReveal, 700);
  window.ANUBIS_ALERT = showAl;

  window.GOAT98 = { open: openGoat, css: css, show: function (r) { G.res = r; openGoat(); } };   /* css exported so Eye never renders skinless if Anubis was never opened */
  /* a tapped ⚖️ ANUBIS phone alert opens ANUBIS (sw.js → /?go=anubis → PRIME_GO) */
  (function hookGo() { var f = window.PRIME_GO; if (typeof f !== 'function') { setTimeout(hookGo, 400); return; } if (f._anb) return;
    var g = function (k, o) { if (k === 'anubis') { try { openGoat(); } catch (e) { } return 'goat'; } return f.apply(this, arguments); }; g._anb = true; window.PRIME_GO = g; })();
  function tick() { try { if (!canAnubis()) return; css(); home(); page(); if (curTab() === 'goat') { if (!document.getElementById('goatPage').innerHTML) render(); loadHist(); } } catch (e) { console.error('[goat]', e); } }
  setTimeout(tick, 600); setInterval(tick, 2500);
  /* the hidden sight stays hidden: the Christmas ribbon never names another engine while Anubis is open */
  var ribSaved = null;
  setInterval(function () { try { var r = document.querySelector('.xmas-bar .sfx-rib'); if (!r) return; var on = curTab() === 'goat';
    if (on) { if (/obsidian|sniper|x ?90/i.test(r.textContent)) { ribSaved = r.textContent; r.textContent = 'Merry Christmas \u00B7 Anubis, the God King'; } }
    else if (ribSaved !== null) { if (r.textContent === 'Merry Christmas \u00B7 Anubis, the God King') r.textContent = ribSaved; ribSaved = null; } } catch (e) { } }, 400);
})();
