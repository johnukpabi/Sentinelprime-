/* ANUBIS explainer — node make.js → video/anubis_how.html (scenes timed to the voice clips) */
const fs = require('fs'), D = __dirname, cp = require('child_process');
const FF = cp.execSync("python3 -c \"import imageio_ffmpeg as i;print(i.get_ffmpeg_exe())\"").toString().trim();
const dur = f => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(cp.spawnSync(FF, ['-i', f]).stderr.toString()); return +m[1] * 3600 + +m[2] * 60 + +m[3]; };
const VO = [
 'I am Anubis, the God King. Guardian of the scales, judge of every chart you bring me. I speak only at ninety-eight percent... or I stay silent.',
 'First, choose your style. Scalp, for minutes to a few hours. Day, inside the day. Swing, for days. Then offer me your charts. Tap each slot, or pick all four pictures at once. Then tap, weigh my charts.',
 'Two engines weigh your chart. Engine A follows the trend, and enters at a fair value gap. Engine B hunts the reversal: the liquidity sweep, then the change of character. And I carry a sight I keep hidden from everyone. Three hundred and eight trades, without one loss.',
 'But a God must know more than a pattern. I see the news before it strikes. I see the spikes, and the walls standing between you and your target. I see where the big players hide their stops, and the first sign of a trend turning.',
 'When I speak, the levels come first. Buy or sell. Entry. Stop loss. Target one, and target two. And the lot size that keeps you inside your three hundred thousand naira drawdown. Bank target one, move your stop to entry, and let the rest run.',
 'Then I tell you why, in my own words, the moment the weighing ends. What I see. What I checked. What could shake it. And I answer your doubts before you even ask them. If I say wait, I tell you why.',
 'You never need to scan again. Every chart you upload stays under my eye, at every candle close, day and night, on live prices. One card for each market. I weigh it again by myself, and I call you the moment it is ready.',
 'My alerts arrive on the golden card. Forming: get ready, it is lining up. Trade now: every level, and the time to enter. Target hit: bank part, and protect the rest. And every word I speak is kept in order, in the Hall of my words.',
 'Each phone has its own eye. What you upload stays yours. I am Anubis. Bring me your charts. I will weigh them. I will watch them. And when the scale is true... I will speak.'];
const SC = [
 { k: 'ANUBIS', t: 'THE GOD KING' },
 { k: 'I', t: 'OFFER YOUR CHARTS', img: 'up.jpg', h: 1080, chips: ['⚡ SCALP', '☀ DAY', '🌙 SWING', '🖼 4 PICTURES AT ONCE'] },
 { k: 'II', t: 'TWO ENGINES · ONE HIDDEN SIGHT', img: 'scales.jpg', h: 820, chips: ['☀ ENGINE A · TREND + FVG', '☥ ENGINE B · SWEEP + CHoCH', '👑 THE KING\'S SIGHT · 308 WINS · 0 LOSSES'] },
 { k: 'III', t: 'HE KNOWS', grid: [['📰', 'NEWS', 'before it strikes'], ['⚡', 'SPIKES', 'he lets them settle'], ['🧱', 'WALLS', 'between you and TP1'], ['🐋', 'BIG PLAYERS', 'their hidden stops'], ['🔄', 'TREND TURNS', 'the first sign'], ['⚖', '98% OR SILENCE', 'never less']] },
 { k: 'IV', t: 'HE SPEAKS', img: 'levels.jpg', h: 924, chips: ['ENTRY · STOP · TP1 · TP2', 'LOT INSIDE ₦300K DRAWDOWN', 'BANK TP1 · STOP TO ENTRY'] },
 { k: 'V', t: 'HE TELLS YOU WHY', img: 'speak.jpg', h: 4090, chips: ['WHAT I SEE', 'WHAT COULD SHAKE IT', 'YOUR DOUBTS · ANSWERED'] },
 { k: 'VI', t: 'THE GOD EYE', img: 'watch.jpg', h: 2600, chips: ['👁 EVERY UPLOADED CHART', 'EVERY CLOSE · 24/7', 'LIVE PRICES'] },
 { k: 'VII', t: 'THE GOLDEN ALERTS', img: 'hall.jpg', h: 3200, chips: ['⚡ FORMING', '⚖ TRADE NOW', '✅ TARGET HIT', '📜 HALL OF HIS WORDS'] },
 { k: '☥', t: 'EACH PHONE · ITS OWN EYE', end: true }];
SC.forEach(s => { if (s.img) { const disp = s.h * 414 / 800; s.ph = Math.min(760, Math.round(disp) + 6); s.y0 = 0; s.y1 = disp > 754 ? -((disp - 754) / disp * 100) : 0; } });
const LEAD = 0.6, TAIL = 0.9;
SC.forEach((s, i) => { s.vo = VO[i]; s.a = dur(`${D}/vo2/0${i + 1}.mp3`); s.d = LEAD + s.a + TAIL; });
const b64 = f => 'data:' + (f.endsWith('.png') ? 'image/png' : f.endsWith('.ttf') ? 'font/ttf' : 'image/jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const IM = {}; for (const s of SC) if (s.img && !IM[s.img]) IM[s.img] = b64(`${D}/shots2/${s.img}`);
const AN = b64('/home/user/prime/app/src/public/anubis.jpg'), CIN = b64('/home/user/prime/design/alive/cinzel.ttf');
const J = 'linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff)';
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Cin;src:url(${CIN})}*{box-sizing:border-box;margin:0}html,body{width:720px;height:1280px;overflow:hidden;background:#03040a;font-family:Inter,system-ui,sans-serif;color:#f3ead2}
#bg{position:absolute;inset:0;background:radial-gradient(70% 40% at 50% 22%,rgba(255,214,90,.42),transparent 70%),radial-gradient(70% 45% at 0% 70%,rgba(43,92,255,.55),transparent 70%),radial-gradient(70% 45% at 100% 60%,rgba(166,107,255,.5),transparent 70%),radial-gradient(60% 35% at 50% 105%,rgba(31,224,207,.45),transparent 70%),radial-gradient(50% 30% at 90% 10%,rgba(255,122,46,.35),transparent 70%),linear-gradient(180deg,#120a2e,#0a1036 50%,#06142a);animation:hue 14s ease-in-out infinite alternate}@keyframes hue{to{filter:hue-rotate(28deg) saturate(1.25)}}
.rays{position:absolute;left:50%;top:30%;width:1600px;height:1600px;margin:-800px;background:repeating-conic-gradient(from 0deg,rgba(242,201,76,.06) 0 6deg,transparent 6deg 18deg);animation:sp 60s linear infinite;-webkit-mask:radial-gradient(circle,#000 10%,transparent 60%)}@keyframes sp{to{transform:rotate(360deg)}}
.dust{position:absolute;width:3px;height:3px;border-radius:50%;background:#f2c94c;opacity:.6;animation:fl linear infinite}@keyframes fl{from{transform:translateY(0)}to{transform:translateY(-1400px)}}
.sc{position:absolute;inset:0;opacity:0;transition:opacity .7s}.sc.on{opacity:1}
.hd{position:absolute;top:48px;left:0;right:0;text-align:center}.hd .k{font:700 22px Cin,serif;color:#f2c94c;letter-spacing:.3em}.hd h2{margin-top:8px;font:700 44px Cin,serif;letter-spacing:.08em;background:linear-gradient(180deg,#fff6d0,#f2c94c 55%,#b8860b);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 18px rgba(242,201,76,.35))}
.hd .bar{width:300px;height:3px;margin:14px auto 0;border-radius:3px;background:${J};box-shadow:0 0 14px rgba(31,224,207,.6)}
.ph{position:absolute;left:50%;top:205px;width:420px;height:760px;margin-left:-210px;border-radius:44px;padding:3px;background:${J};box-shadow:0 0 50px rgba(242,201,76,.3),0 30px 80px rgba(0,0,0,.8)}
.ph>div{width:100%;height:100%;border-radius:41px;overflow:hidden;background:#000;position:relative}.ph img{width:100%;position:absolute;left:0;top:0;will-change:transform}
.chips{position:absolute;left:0;right:0;top:985px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:0 30px}.chips b{font:700 15px Cin,serif;letter-spacing:.06em;padding:9px 15px;border-radius:30px;border:1.5px solid rgba(242,201,76,.6);background:rgba(10,12,30,.85);color:#ffe9a8;opacity:0;transform:translateY(16px);transition:all .6s}.sc.on .chips b{opacity:1;transform:none}
.cap{position:absolute;left:40px;right:40px;bottom:58px;min-height:96px;display:flex;align-items:center;justify-content:center;text-align:center;font:600 25px/1.35 Inter,system-ui,sans-serif;color:#fff;text-shadow:0 2px 10px #000,0 0 2px #000}
.grid{position:absolute;left:50px;right:50px;top:230px;display:grid;grid-template-columns:1fr 1fr;gap:18px}.grid div{border-radius:22px;padding:22px 14px;text-align:center;background:linear-gradient(160deg,rgba(43,92,255,.18),rgba(5,6,14,.92) 60%);border:1.5px solid rgba(242,201,76,.35);opacity:0;transform:scale(.85);transition:all .6s}.grid div.on{opacity:1;transform:none;box-shadow:0 0 30px rgba(242,201,76,.25)}
.grid i{display:block;font-style:normal;font-size:50px}.grid b{display:block;margin-top:8px;font:700 21px Cin,serif;letter-spacing:.08em;color:#ffe9a8}.grid span{font-size:15px;color:#b9af95}
.god{position:absolute;left:50%;top:330px;width:420px;height:420px;margin-left:-210px;border-radius:50%;padding:5px;background:${J};box-shadow:0 0 80px rgba(242,201,76,.5);animation:pl 3s ease-in-out infinite}@keyframes pl{50%{box-shadow:0 0 120px rgba(31,224,207,.5)}}.god img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.end{position:absolute;left:0;right:0;top:790px;text-align:center}.end h1{font:700 72px Cin,serif;letter-spacing:.14em;background:${J};-webkit-background-clip:text;color:transparent}.end p{margin-top:8px;font:700 16px Cin,serif;letter-spacing:.3em;color:#f2c94c}
.shine{position:absolute;z-index:3;top:0;bottom:0;width:120px;left:-160px;background:linear-gradient(100deg,transparent,rgba(255,240,190,.28),transparent);animation:sh 4.5s ease-in-out infinite}@keyframes sh{0%{left:-160px}45%,100%{left:560px}}
.ph{animation:fr 6s ease-in-out infinite}@keyframes fr{50%{box-shadow:0 0 90px rgba(31,224,207,.55),0 30px 80px rgba(0,0,0,.6)}}
#pg{position:absolute;left:0;bottom:0;height:5px;background:${J};width:0}
</style></head><body><div id="bg"><div class="rays"></div></div>
${Array.from({ length: 26 }, (_, i) => `<i class="dust" style="left:${(i * 37) % 720}px;top:${1280 + (i * 53) % 400}px;animation-duration:${14 + (i % 7) * 3}s;animation-delay:-${(i * 1.7) % 14}s"></i>`).join('')}
${SC.map((s, i) => `<div class="sc" id="s${i}"><div class="hd">${i === 0 ? '<div class="k">SENTINEL FX PRIME</div>' : `<div class="k">${s.k}</div>`}<h2${s.t.length > 18 ? ' style="font-size:34px"' : ''}>${s.t}</h2><div class="bar"></div></div>
${s.end || i === 0 ? `<div class="god"><img src="${AN}"></div><div class="end"><h1>ANUBIS</h1><p>${i === 0 ? 'TWO ENGINES · ONE JUDGE · 98% OR SILENCE' : 'BRING ME YOUR CHARTS'}</p></div>` : s.grid ? `<div class="grid">${s.grid.map(g => `<div><i>${g[0]}</i><b>${g[1]}</b><span>${g[2]}</span></div>`).join('')}</div>` : `<div class="ph" style="height:${s.ph}px;top:${205 + Math.round((760 - s.ph) / 2)}px"><div><i class="shine"></i><img src="${IM[s.img]}" data-y0="${s.y0}" data-y1="${s.y1}"></div></div>`}
${s.chips ? `<div class="chips">${s.chips.map((c, j) => `<b style="transition-delay:${0.8 + j * 0.9}s">${c}</b>`).join('')}</div>` : ''}<div class="cap"></div></div>`).join('')}
<div id="pg"></div>
<script>
const SC=${JSON.stringify(SC.map(s => ({ d: s.d, a: s.a, vo: s.vo, grid: !!s.grid })))},LEAD=${LEAD},TOT=SC.reduce((a,s)=>a+s.d,0);
function chunks(t){const p=t.match(/[^.!?:]+[.!?:]*(\\.\\.\\.)?/g).map(x=>x.trim()).filter(Boolean),o=[];let c='';for(const x of p){if((c+' '+x).trim().length>70&&c){o.push(c);c=x}else c=(c+' '+x).trim()}if(c)o.push(c);return o}
window.go=function(){const t0=performance.now();let cur=-1;
function f(){const t=(performance.now()-t0)/1000;let acc=0,i=0;while(i<SC.length-1&&t>=acc+SC[i].d){acc+=SC[i].d;i++}
 if(i!==cur){if(cur>=0)document.getElementById('s'+cur).classList.remove('on');document.getElementById('s'+i).classList.add('on');cur=i}
 const s=SC[i],lt=t-acc,el=document.getElementById('s'+i),im=el.querySelector('.ph img');
 if(im){const k=Math.min(1,Math.max(0,(lt-1.4)/(s.d-2.6)));const kk=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,y=(+im.dataset.y0)+((+im.dataset.y1)-(+im.dataset.y0))*kk;im.style.transform='translateY('+y+'%) scale('+(1+0.04*k)+')';im.style.transformOrigin='50% 0'}
 if(s.grid){el.querySelectorAll('.grid div').forEach((g,j)=>{if(lt>LEAD+2.6+j*2.2)g.classList.add('on')})}
 const C=chunks(s.vo),L=C.reduce((a,c)=>a+c.length,0),at=Math.max(0,lt-LEAD)/s.a*L;let a2=0,txt=C[C.length-1];for(const c of C){a2+=c.length;if(at<=a2){txt=c;break}}
 const cap=el.querySelector('.cap');if(cap.textContent!==txt)cap.textContent=lt<LEAD-0.2?'':txt;
 document.getElementById('pg').style.width=(Math.min(1,t/TOT)*100)+'%';
 if(t<TOT+0.5)requestAnimationFrame(f);else window.done=1}
requestAnimationFrame(f)};
</script></body></html>`;
fs.writeFileSync(D + '/anubis_how2.html', html);
fs.writeFileSync(D + '/timing2.json', JSON.stringify(SC.map(s => ({ a: s.a, d: s.d })), null, 0));
console.log('total', SC.reduce((a, s) => a + s.d, 0).toFixed(1), 's');
