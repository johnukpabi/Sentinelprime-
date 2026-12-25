// One-shot pre-alerts for scheduled high-impact (red-folder) calendar events.
const PREALERT_MIN = 40; // Existing push pre-alert. Spoken lead time is independent.
const VOICE_PREALERT_MIN = 45;

function keyOf(e) {
  // Calendar providers can list a single central-bank release as several rows at the same timestamp.
  // Group by country + release time to avoid sending several identical pre-alert popups.
  return `${String(e.country || '').trim().toUpperCase()}|${+e.t}`;
}

function due(events, now = Date.now(), sent = new Set(), minutes = PREALERT_MIN) {
  const limit = minutes * 60e3, groups = new Map();
  for (const e of events || []) {
    const t = +e.t, left = t - now;
    if (String(e.impact || '').toLowerCase() !== 'high' || !Number.isFinite(t) || left <= 0 || left > limit) continue;
    const key = keyOf(e); if (sent.has(key)) continue;
    if (!groups.has(key)) groups.set(key, { key, t, country: e.country, rows: [], minutes: Math.max(1, Math.ceil(left / 60e3)) });
    const g = groups.get(key), title = String(e.title || 'High-impact economic release').trim();
    if (!g.rows.includes(title)) g.rows.push(title);
  }
  return [...groups.values()].sort((a, b) => a.t - b.t).map(g => ({
    key: g.key, minutes: g.minutes,
    event: { country: g.country, t: g.t, impact: 'High', title: g.rows.length > 1 ? `${g.rows[0]} +${g.rows.length - 1} related release${g.rows.length === 2 ? '' : 's'}` : g.rows[0] }
  }));
}

module.exports = { PREALERT_MIN, VOICE_PREALERT_MIN, keyOf, due };
