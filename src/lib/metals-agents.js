// Sentinel Metals agents: SMC structure (1H + 4H), ICT sessions / killzones, premium-discount (display).
// Times are UTC ms; sessions use New York time (DST aware). WAT = NY + 6h in winter, NY + 5h in summer.
const nyFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hour12: false, weekday: 'short' });
const nyC = new Map();
function nyTime(t) { const m = Math.floor(t / 60e3), c = nyC.get(m); if (c) return c; if (nyC.size > 20000) nyC.clear(); const v = nyTime0(t); nyC.set(m, v); return v; }   /* v1.9.53b light mode */
function nyTime0(t) { const p = Object.fromEntries(nyFmt.formatToParts(new Date(t)).map(x => [x.type, x.value])); return { h: (+p.hour % 24) + (+p.minute) / 60, wd: p.weekday }; }
/** ICT killzones (NY time): London 02:00-05:00, New York AM 07:00-10:00. Returns the name or null. */
function killzone(t) { const { h, wd } = nyTime(t); if (wd === 'Sat' || wd === 'Sun') return null; return h >= 2 && h < 5 ? 'London' : h >= 7 && h < 10 ? 'New York' : null; }
/** Next killzone start (UTC ms) after t — for the countdown on the desk. */
function nextKillzone(t) { for (let m = 0; m < 4 * 24 * 60; m += 5) { const x = Math.ceil(t / 300e3) * 300e3 + m * 60e3; if (killzone(x) && !killzone(x - 300e3)) return { at: x, name: killzone(x) }; } return null; }
function swings(b, L = 2) { const hi = [], lo = []; for (let i = L; i < b.length - L; i++) { let H = true, W = true; for (let k = 1; k <= L; k++) { if (!(b[i].h > b[i - k].h && b[i].h >= b[i + k].h)) H = false; if (!(b[i].l < b[i - k].l && b[i].l <= b[i + k].l)) W = false; } if (H) hi.push({ i, p: b[i].h, known: i + L }); if (W) lo.push({ i, p: b[i].l, known: i + L }); } return { hi, lo }; }
/** SMC structure: direction of the latest close beyond the last known swing high / low (BOS / CHoCH), up to closed bar k. */
function structure(bars, k, sw) { sw = sw || swings(bars); let dir = 0, lH = null, lL = null, a = 0, c = 0, bH = true, bL = true; const st = Math.max(0, k - 300);
  while (a < sw.hi.length && sw.hi[a].known < st) a++; while (c < sw.lo.length && sw.lo[c].known < st) c++;
  for (let i = st; i <= k && i < bars.length; i++) { while (a < sw.hi.length && sw.hi[a].known <= i) { lH = sw.hi[a++]; bH = false; } while (c < sw.lo.length && sw.lo[c].known <= i) { lL = sw.lo[c++]; bL = false; }
    if (lH && !bH && bars[i].c > lH.p) { dir = 1; bH = true; } if (lL && !bL && bars[i].c < lL.p) { dir = -1; bL = true; } }
  return { dir, lastH: lH && lH.p, lastL: lL && lL.p }; }
/** ICT premium / discount of the 1H dealing range (last n closed bars): 0 = range low, 1 = range high. Display only. */
function pdPos(h1, k, px, n = 48) { if (k < n) return null; let hi = -Infinity, lo = Infinity; for (let i = k - n + 1; i <= k; i++) { if (h1[i].h > hi) hi = h1[i].h; if (h1[i].l < lo) lo = h1[i].l; } return hi > lo ? (px - lo) / (hi - lo) : null; }
/** Trading session (ACTIVE STRICT): London open -> New York lunch, 02:00-11:00 NY (08:00-17:00 WAT in winter). */
function session(t) { const { h, wd } = nyTime(t); if (wd === 'Sat' || wd === 'Sun') return null; return h >= 2 && h < 11 ? (h < 7 ? 'London' : 'New York') : null; }
function nextSession(t) { for (let m = 0; m < 4 * 24 * 60; m += 5) { const x = Math.ceil(t / 300e3) * 300e3 + m * 60e3; if (session(x) && !session(x - 300e3)) return { at: x, name: session(x) }; } return null; }
module.exports = { session, nextSession, nyTime, killzone, nextKillzone, swings, structure, pdPos };
