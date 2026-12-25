/* v2.3.12 ⭐ REAL member reviews — only logged-in members can post, the owner approves each one before it shows.
   Nothing is invented: the join page shows approved reviews only, and hides the section while there are none. */
'use strict';
const fs = require('fs'), path = require('path');

module.exports = function create({ dataDir }) {
  const F = path.join(dataDir, 'reviews.json');
  let D = { list: [], asked: {} };
  try { D = Object.assign(D, JSON.parse(fs.readFileSync(F, 'utf8'))); } catch (e) { }
  const save = () => { try { fs.writeFileSync(F + '.tmp', JSON.stringify(D)); fs.renameSync(F + '.tmp', F); } catch (e) { console.error('[RV] save', e.message); } };
  const clean = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const shortName = n => { const p = clean(n, 40).split(' ').filter(Boolean); if (!p.length) return 'Member'; return p.length > 1 ? p[0] + ' ' + p[p.length - 1][0].toUpperCase() + '.' : p[0]; };
  const pubOf = r => ({ id: r.id, name: shortName(r.name), city: r.city || '', stars: r.stars, text: r.text, t: r.t, p98: !!r.p98, reply: r.reply || '' });

  function add(m, b, extra) {
    const mid = m && m.id ? String(m.id) : null; if (!mid) return { error: 'Sign in with your access code to leave a review' };
    if (b && b.later) { D.asked[mid] = Date.now(); save(); return { ok: true, later: true }; }
    const stars = Math.round(+b.stars); if (!(stars >= 1 && stars <= 5)) return { error: 'Tap the stars (1 to 5)' };
    const text = clean(b.text, 600); if (text.length < 8) return { error: 'Write a few words about your experience' };
    const name = clean(b.name || m.name, 40) || 'Member', city = clean(b.city, 30);
    const old = D.list.find(r => r.mid === mid);
    if (old && Date.now() - (old.edited || old.t) < 60e3) return { error: 'Please wait a minute before editing again' };
    const r = old || { id: 'rv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), mid, t: Date.now() };
    Object.assign(r, { name, city, stars, text, st: 'pending', edited: Date.now(), p98: !!(extra && extra.p98) });
    if (!old) D.list.unshift(r);
    D.asked[mid] = Date.now(); if (D.list.length > 3000) D.list.length = 3000; save();
    return { ok: true, id: r.id, name: shortName(name), stars, text, edited: !!old };
  }
  function mine(m, o) {
    const mid = m && m.id ? String(m.id) : null, r = mid ? D.list.find(x => x.mid === mid) : null, now = Date.now();
    const can = !!mid && !(o && o.viewer);
    const win = o && o.win && o.win.at && now - o.win.at < 6 * 3600e3 ? o.win : null;
    const ask = can && !r && !!win && (!D.asked[mid] || now - D.asked[mid] > 5 * 864e5) && (!m.created || now - m.created > 864e5);
    return { can, mine: r ? { ...pubOf(r), st: r.st, fullName: r.name } : null, ask, win: ask ? { sym: win.sym, side: win.side } : null, name: m && m.name || '' };
  }
  function pub() {
    const ok = D.list.filter(r => r.st === 'ok'), n = ok.length;
    const avg = n ? Math.round(ok.reduce((a, r) => a + r.stars, 0) / n * 10) / 10 : 0;
    const dist = [5, 4, 3, 2, 1].map(s => ok.filter(r => r.stars === s).length);
    return { n, avg, dist, list: ok.sort((a, b) => b.t - a.t).slice(0, 60).map(pubOf) };
  }
  function ownerView() {
    const L = D.list.slice().sort((a, b) => (a.st === 'pending' ? 0 : 1) - (b.st === 'pending' ? 0 : 1) || b.edited - a.edited);
    return { pending: L.filter(r => r.st === 'pending').length, ok: L.filter(r => r.st === 'ok').length, hidden: L.filter(r => r.st === 'hide').length, pub: pub(), list: L.slice(0, 200).map(r => ({ ...pubOf(r), fullName: r.name, st: r.st, edited: r.edited })) };
  }
  function op(b) {
    const r = D.list.find(x => x.id === b.id); if (!r) throw new Error('Review not found');
    if (b.op === 'approve') r.st = 'ok';
    else if (b.op === 'hide') r.st = 'hide';
    else if (b.op === 'delete') D.list = D.list.filter(x => x !== r);
    else if (b.op === 'reply') r.reply = clean(b.reply, 300);
    else throw new Error('Unknown action');
    save(); return true;
  }
  return { add, mine, pub, ownerView, op };
};
