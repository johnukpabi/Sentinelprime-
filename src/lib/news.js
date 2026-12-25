// Agent 5 World News Desk: 33 RSS sources + GDELT, economic calendar, per-asset sentiment.
const { getJSON, fetchText, cached } = require('./feeds');

const FEEDS = [
  { src: 'FinancialJuice', url: 'https://www.financialjuice.com/feed.ashx?xy=rss', cat: 'wire' },
  { src: 'Reuters', url: 'https://news.google.com/rss/search?q=site:reuters.com+markets+OR+economy+when:1d&hl=en-US&gl=US&ceid=US:en', cat: 'wire' },
  { src: 'Bloomberg', url: 'https://news.google.com/rss/search?q=site:bloomberg.com+markets+when:1d&hl=en-US&gl=US&ceid=US:en', cat: 'wire' },
  { src: 'WSJ', url: 'https://feeds.a.dj.com/rss/RSSMarketsMain.xml', cat: 'wire' },
  { src: 'FT', url: 'https://news.google.com/rss/search?q=site:ft.com+markets+OR+economy+when:1d&hl=en-US&gl=US&ceid=US:en', cat: 'wire' },
  { src: 'CNBC', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', cat: 'wire' },
  { src: 'CNBC Markets', url: 'https://www.cnbc.com/id/20910258/device/rss/rss.html', cat: 'wire' },
  { src: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories', cat: 'wire' },
  { src: 'Investing.com', url: 'https://www.investing.com/rss/news_1.rss', cat: 'wire' },
  { src: 'Yahoo Finance', url: 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=GC=F,EURUSD=X,DX-Y.NYB,BTC-USD,ES=F&region=US&lang=en-US', cat: 'wire' },
  { src: 'Federal Reserve', url: 'https://www.federalreserve.gov/feeds/press_all.xml', cat: 'cb' },
  { src: 'ECB', url: 'https://www.ecb.europa.eu/rss/press.html', cat: 'cb' },
  { src: 'Bank of England', url: 'https://www.bankofengland.co.uk/rss/news', cat: 'cb' },
  { src: 'AP', url: 'https://news.google.com/rss/search?q=site:apnews.com+economy+OR+markets+when:1d&hl=en-US&gl=US&ceid=US:en', cat: 'world' },
  { src: 'NYT Business', url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml', cat: 'world' },
  { src: 'NYT World', url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', cat: 'world' },
  { src: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml', cat: 'world' },
  { src: 'Guardian Business', url: 'https://www.theguardian.com/uk/business/rss', cat: 'world' },
  { src: 'Guardian World', url: 'https://www.theguardian.com/world/rss', cat: 'world' },
  { src: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml', cat: 'world' },
  { src: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', cat: 'world' },
  { src: 'Sky News', url: 'https://feeds.skynews.com/feeds/rss/business.xml', cat: 'world' },
  { src: 'Nikkei Asia', url: 'https://asia.nikkei.com/rss/feed/nar', cat: 'world' },
  { src: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/?outputType=xml', cat: 'crypto' },
  { src: 'Cointelegraph', url: 'https://cointelegraph.com/rss', cat: 'crypto' },
  { src: 'Decrypt', url: 'https://decrypt.co/feed', cat: 'crypto' },
  { src: 'The Block', url: 'https://www.theblock.co/rss.xml', cat: 'crypto' },
  { src: 'OilPrice', url: 'https://oilprice.com/rss/main', cat: 'commod' },
  { src: 'Google News FX', url: 'https://news.google.com/rss/search?q=forex+dollar+OR+%22federal+reserve%22+OR+ECB+when:2d&hl=en-US&gl=US&ceid=US:en', cat: 'wire' },
  { src: 'Google News Gold', url: 'https://news.google.com/rss/search?q=%22gold+price%22+OR+bullion+when:2d&hl=en-US&gl=US&ceid=US:en', cat: 'commod' },
  { src: 'Google News Crypto', url: 'https://news.google.com/rss/search?q=bitcoin+OR+crypto+market+when:2d&hl=en-US&gl=US&ceid=US:en', cat: 'crypto' },
  { src: 'Google News Energy', url: 'https://news.google.com/rss/search?q=oil+price+OR+OPEC+OR+%22natural+gas%22+when:2d&hl=en-US&gl=US&ceid=US:en', cat: 'commod' },
  { src: 'Google News Asia', url: 'https://news.google.com/rss/search?q=yen+OR+sterling+OR+%22Bank+of+Japan%22+OR+%22Bank+of+England%22+when:2d&hl=en-US&gl=US&ceid=US:en', cat: 'wire' },
];
const GDELT = 'https://api.gdeltproject.org/api/v2/doc/doc?query=(forex%20OR%20%22central%20bank%22%20OR%20inflation%20OR%20%22oil%20prices%22%20OR%20tariffs)%20sourcelang:english&mode=artlist&maxrecords=60&format=json&timespan=12h';

const ENT = {
  BTC: ['bitcoin', 'btc'], ETH: ['ethereum', 'ether', 'eth'], SOL: ['solana'], XRP: ['xrp', 'ripple'], BNB: ['bnb', 'binance coin'],
  CRYPTO: ['crypto', 'cryptocurrency', 'cryptocurrencies', 'altcoin', 'altcoins', 'digital asset', 'stablecoin', 'spot etf'],
  USD: ['dollar', 'usd', 'greenback', 'fed', 'federal reserve', 'powell', 'fomc', 'treasury yields', 'us cpi', 'nonfarm', 'payrolls', 'dxy'],
  EUR: ['euro', 'eur', 'ecb', 'lagarde', 'eurozone'], GBP: ['pound', 'sterling', 'gbp', 'boe', 'bank of england', 'cable'],
  JPY: ['yen', 'jpy', 'boj', 'bank of japan'], AUD: ['aussie', 'aud', 'rba', 'australian dollar'], CAD: ['loonie', 'cad', 'bank of canada', 'canadian dollar'],
  CHF: ['swiss franc', 'chf', 'snb'], NZD: ['kiwi', 'nzd', 'rbnz', 'new zealand dollar'], GOLD: ['gold', 'xau', 'bullion'],
  SILVER: ['silver', 'xag'], PLATINUM: ['platinum', 'xpt'], OIL: ['oil', 'crude', 'brent', 'wti', 'opec', 'opec+', 'barrel'], NATGAS: ['natural gas', 'natgas', 'lng'], COPPER: ['copper'],
  STOCKS: ['stocks', 'wall street', 's&p 500', 's&p', 'nasdaq', 'dow', 'equities', 'stock market', 'shares', 'dax', 'ftse', 'nikkei', 'hang seng'],
  DOGE: ['dogecoin', 'doge'], ADA: ['cardano'], AVAX: ['avalanche'], LINK: ['chainlink'], LTC: ['litecoin'],
  NVDA: ['nvidia'], AAPL: ['apple'], TSLA: ['tesla'], MSFT: ['microsoft'], AMZN: ['amazon'], META: ['meta platforms', 'facebook'], GOOGL: ['alphabet', 'google'], AMD: ['amd'], NFLX: ['netflix'], COIN: ['coinbase'],
};
const CUR = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD'];
const BULL = ['surge', 'surges', 'soar', 'soars', 'rally', 'rallies', 'jump', 'jumps', 'gain', 'gains', 'climb', 'climbs', 'rise', 'rises', 'higher', 'record high', 'all-time high', 'bullish', 'rebound', 'rebounds', 'strengthens', 'strengthen', 'strong', 'firmer', 'upbeat', 'inflows', 'approval', 'approves', 'adoption', 'beats', 'breakout', 'recovers', 'advances', 'boost', 'boosts', 'tops', 'spikes', 'outperforms', 'buy'];
const BEAR = ['fall', 'falls', 'drop', 'drops', 'slump', 'slumps', 'plunge', 'plunges', 'tumble', 'tumbles', 'slide', 'slides', 'sink', 'sinks', 'lower', 'bearish', 'weak', 'weakens', 'weaker', 'crash', 'crashes', 'sell-off', 'selloff', 'outflows', 'hack', 'exploit', 'lawsuit', 'ban', 'misses', 'losses', 'declines', 'decline', 'retreat', 'retreats', 'slips', 'eases', 'liquidations', 'fears', 'recession', 'sheds', 'dips', 'sell'];
const HAWK = ['hawkish', 'rate hike', 'hikes rates', 'raise rates', 'tightening'];
const DOVE = ['dovish', 'rate cut', 'cuts rates', 'cut rates', 'easing', 'stimulus'];

const RX = new Map();   /* v1.9.85 CPU: build each word pattern once, not once per headline */
const has = (txt, w) => { let r = RX.get(w); if (!r) { r = new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`); if (RX.size < 5000) RX.set(w, r); } return r.test(txt); };

function decode(s) {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x27;/g, "'").trim();
}

const FIRST = new Map(), SEEN_SRC = new Set();   // v1.9.18 first-seen time for undated headlines
function parseRSS(xml, src) {
  const items = [];
  const re = /<item[\s>][\s\S]*?<\/item>/g;
  let m;
  while ((m = re.exec(xml))) {
    const it = m[0];
    const g = tag => { const r = it.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return r ? decode(r[1]) : ''; };
    let title = g('title');
    const ds = g('pubDate') || g('dc:date') || g('published') || g('updated'); let pub = Date.parse(ds);   // v1.9.18
    if (!pub) { const k = src + '|' + title.slice(0, 80); if (!FIRST.has(k)) { if (FIRST.size > 4000) FIRST.clear(); FIRST.set(k, SEEN_SRC.has(src) ? Date.now() : Date.now() - 6 * 3600e3); } pub = FIRST.get(k); }
    let source = src;
    const s = g('source'); if (s) source = s;
    if (src === 'Google News') title = title.replace(/\s+-\s+[^-]+$/, '');
    if (title) items.push({ title, link: g('link'), t: pub, source });
  }
  SEEN_SRC.add(src); return items;
}

function scoreHeadline(title) {
  const txt = ' ' + title.toLowerCase() + ' ';
  let pol = 0;
  BULL.forEach(w => { if (has(txt, w)) pol += 1; });
  BEAR.forEach(w => { if (has(txt, w)) pol -= 1; });
  pol = Math.max(-2, Math.min(2, pol));
  const hawk = HAWK.some(w => has(txt, w)), dove = DOVE.some(w => has(txt, w));
  const effects = {};
  const add = (e, v) => { effects[e] = (effects[e] || 0) + v; };
  // pair mentions like EUR/USD or USDJPY
  const pairRe = /\b(EUR|GBP|USD|AUD|NZD|CAD|CHF|JPY|XAU)\s?\/?\s?(USD|JPY|CHF|CAD|GBP|EUR|AUD|NZD)\b/g;
  let pm, pairHit = false;
  while ((pm = pairRe.exec(title.toUpperCase()))) {
    if (pm[1] === pm[2]) continue;
    pairHit = true;
    const b = pm[1] === 'XAU' ? 'GOLD' : pm[1];
    add(b, pol); add(pm[2], -pol);
  }
  const ents = Object.keys(ENT).filter(e => ENT[e].some(w => has(txt, w)));
  if (!pairHit) ents.forEach(e => { if (pol) add(e, pol); });
  // central-bank tone
  ents.filter(e => CUR.includes(e)).forEach(e => {
    if (hawk) { add(e, 1); if (e === 'USD') { add('GOLD', -0.5); add('CRYPTO', -0.5); } }
    if (dove) { add(e, -1); if (e === 'USD') { add('GOLD', 0.5); add('CRYPTO', 0.5); } }
  });
  if (ents.includes('GOLD') && (hawk || dove) && !ents.some(e => CUR.includes(e))) add('GOLD', hawk ? -1 : 1);
  return { pol, ents, effects };
}

const MOVERS = ['fed', 'fomc', 'ecb', 'boe', 'boj', 'rba', 'rbnz', 'snb', 'rate', 'rates', 'inflation', 'cpi', 'ppi', 'payrolls', 'nonfarm', 'jobs', 'unemployment', 'gdp', 'pmi', 'tariff', 'tariffs', 'sanctions', 'opec', 'war', 'missile', 'attack', 'ceasefire', 'default', 'yields', 'treasury', 'recession', 'stimulus', 'intervention', 'earnings', 'guidance', 'etf', 'sec', 'hack', 'crash', 'surge', 'plunge', 'record'];
// v1.9.27 📰 NEWS IMPACT: which markets a headline hits, which way, how strong. Keyword read of the headline: display only, never a signal.
const BIG = ['rate decision', 'rate hike', 'rate cut', 'hikes rates', 'cuts rates', 'raises rates', 'cpi', 'inflation', 'payrolls', 'nonfarm', 'gdp', 'retail sales', 'intervention', 'intervene', 'war', 'missile', 'attack', 'invasion', 'default', 'emergency', 'hack', 'hacked', 'sanctions', 'tariff', 'tariffs', 'opec', 'ceasefire', 'resigns', 'bankrupt', 'record high', 'record low', 'crash', 'plunge', 'plunges', 'surge', 'surges', 'soar', 'soars', 'tumble', 'tumbles', 'hormuz'];
const STK = ['NVDA', 'AAPL', 'TSLA', 'MSFT', 'AMZN', 'META', 'GOOGL', 'AMD', 'NFLX'];
const KEEP = [...CUR, 'GOLD', 'SILVER', 'OIL', 'NATGAS', 'STOCKS', 'CRYPTO', 'BTC', 'ETH'];
function impact(it) {
  const e = {};
  for (const [k, v] of Object.entries(it.effects || {})) { const kk = STK.includes(k) ? 'STOCKS' : k === 'COIN' ? 'CRYPTO' : k; if (!KEEP.includes(kk)) continue; e[kk] = (e[kk] || 0) + (STK.includes(k) ? v * 0.5 : v); }
  const txt = ' ' + String(it.title || '').toLowerCase() + ' ', big = BIG.some(w => has(txt, w));
  const srt = Object.entries(e).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); let m = srt.filter(([, v]) => Math.abs(v) >= 1).slice(0, 4); if (!m.length) m = srt.filter(([, v]) => Math.abs(v) >= 0.5).slice(0, 2);
  const mx = m.length ? Math.abs(m[0][1]) : 0;
  if (!m.length && it.moving) m = (it.ents || []).map(k => (STK.includes(k) ? 'STOCKS' : k)).filter((k, i, a) => KEEP.includes(k) && a.indexOf(k) === i).slice(0, 3).map(k => [k, 0]);
  if (!m.length) return null;
  const sc = mx + (big ? 1 : 0) + (it.fast || it.cat === 'wire' || it.cat === 'cb' ? 0.5 : 0);
  const s = sc >= 2.5 && (mx >= 1 || big) ? 'HIGH' : sc >= 1.5 ? 'MED' : 'LOW';
  const ee = {}; for (const [k, v] of Object.entries(e)) if (v) ee[k] = +v.toFixed(2);
  return { s, m: m.map(([k, v]) => [k, v > 0 ? 1 : v < 0 ? -1 : 0]), e: ee };
}
let GD = { at: 0, ok: 0, rows: [] };   /* v1.9.85 GDELT allows 1 call / 5 s per IP (shared hosts get 429): call at most every 30 min, keep the last good list */
async function gdelt() {
  const now = Date.now(); if (now - GD.at < 30 * 60e3) return GD.rows.filter(a => now - a.t < 12 * 3600e3); GD.at = now;
  let j; try { j = await getJSON(GDELT, 15000); } catch (e) { return GD.rows.filter(a => now - a.t < 12 * 3600e3); }
  const rows = (j.articles || []).map(a => ({ title: a.title, link: a.url, t: Date.parse(String(a.seendate).replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, '$1-$2-$3T$4:$5:$6Z')) || Date.now(), source: 'GDELT · ' + (a.domain || ''), cat: 'world' }));
  if (rows.length) { GD.rows = rows; GD.ok = now; } return rows.length ? rows : GD.rows.filter(a => now - a.t < 12 * 3600e3);
}
const FAST = [   // v1.9.18 📰 real-time lane, polled every minute
  { src: 'FinancialJuice', url: 'https://www.financialjuice.com/feed.ashx?xy=rss', cat: 'wire' },
  { src: 'Google News', url: 'https://news.google.com/rss/search?q=%22gold+price%22+OR+%22oil+prices%22+OR+%22central+bank%22+OR+forex+OR+%22dollar+index%22+OR+%22rate+cut%22+OR+%22rate+hike%22+OR+%22Treasury+yields%22+OR+%22stock+market%22+when:1h&hl=en-US&gl=US&ceid=US:en', cat: 'wire' },
  { src: 'CNBC', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', cat: 'wire' },
  { src: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_bulletins', cat: 'wire' },
];
async function getFast() {
  return cached('news:fast', 50e3, async () => {
    const res = await Promise.allSettled(FAST.map(async f => parseRSS(await fetchText(f.url, 10000), f.src).map(it => ({ ...it, cat: f.cat, feed: f.src, fast: 1 }))));
    const out = [];
    res.forEach(r => { if (r.status === 'fulfilled') r.value.forEach(it => {
      if (!it.title || Date.now() - it.t > 6 * 3600e3 || it.t > Date.now() + 3600e3) return;
      it.title = it.title.replace(/^FinancialJuice:\s*/i, '');
      const sc = scoreHeadline(it.title), txt = ' ' + it.title.toLowerCase() + ' ';
      const moving = (sc.ents.length > 0 && sc.pol !== 0) || MOVERS.some(w => has(txt, w));
      const o = { ...it, ...sc, moving, breaking: moving && Date.now() - it.t < 90 * 60e3 }; o.imp = impact(o); out.push(o);   // v1.9.27
    }); });
    return out;
  });
}
async function getHeadlines() {
  return cached('news:headlines', 6 * 60e3, async () => {
    const res = await Promise.allSettled([...FEEDS.map(async f => parseRSS(await fetchText(f.url, 12000), f.src.startsWith('Google News') ? 'Google News' : f.src).map(it => ({ ...it, cat: f.cat, feed: f.src }))), gdelt()]);
    const seen = new Set(), all = [];
    const status = res.map((r, i) => ({ src: i < FEEDS.length ? FEEDS[i].src : 'GDELT', ok: r.status === 'fulfilled' && r.value.length > 0, n: r.status === 'fulfilled' ? r.value.length : 0 }));
    res.forEach(r => { if (r.status === 'fulfilled') r.value.forEach(it => {
      if (!it.title) return;
      const k = it.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').slice(0, 70);
      if (seen.has(k)) return; seen.add(k);
      if (Date.now() - it.t > 48 * 3600e3 || it.t > Date.now() + 3600e3) return;
      const sc = scoreHeadline(it.title), txt = ' ' + it.title.toLowerCase() + ' ';
      const moving = (sc.ents.length > 0 && sc.pol !== 0) || MOVERS.some(w => has(txt, w));
      const o = { ...it, ...sc, moving, breaking: moving && (it.cat === 'wire' || it.cat === 'cb') && Date.now() - it.t < 90 * 60e3 }; o.imp = impact(o); all.push(o);   // v1.9.27
    }); });
    all.sort((a, b) => b.t - a.t);
    return { items: all.slice(0, 600), sources: status.filter(x => x.ok).length, total: status.length, status };
  });
}

// Economic calendar: ForexFactory first; TradingView calendar as backup (cloud hosts are often rate-limited by ForexFactory).
const TV_CUR = { US: 'USD', EU: 'EUR', GB: 'GBP', JP: 'JPY', AU: 'AUD', NZ: 'NZD', CA: 'CAD', CH: 'CHF', CN: 'CNY' };
const TV_IMP = { '1': 'High', '0': 'Medium', '-1': 'Low' };
let ffBackoff = 0;
async function calFF() {
  const j = await getJSON('https://nfs.faireconomy.media/ff_calendar_thisweek.json');
  if (!Array.isArray(j) || !j.length) throw new Error('ForexFactory empty');
  return j.map(e => ({ title: e.title, country: e.country, t: Date.parse(e.date), impact: e.impact, forecast: e.forecast, previous: e.previous, src: 'ForexFactory' }));
}
async function calTV() {
  const from = new Date(Date.now() - 2 * 86400e3).toISOString(), to = new Date(Date.now() + 8 * 86400e3).toISOString();
  const url = `https://economic-calendar.tradingview.com/events?from=${from}&to=${to}&countries=${Object.keys(TV_CUR).join(',')}`;
  const j = JSON.parse(await fetchText(url, 15000, { Origin: 'https://www.tradingview.com', Referer: 'https://www.tradingview.com/' }));
  const r = (j && j.result) || [];
  if (!r.length) throw new Error('TradingView calendar empty');
  return r.map(e => ({ title: e.title, country: TV_CUR[e.country] || e.currency || e.country, t: Date.parse(e.date), impact: TV_IMP[String(e.importance)] || 'Low', forecast: e.forecast ?? '', previous: e.previous ?? '', src: 'TradingView' }));
}
async function getCalendar() {
  return cached('news:calendar', 30 * 60e3, async () => {
    if (Date.now() > ffBackoff) {
      try { return await calFF(); }
      catch (e) { ffBackoff = Date.now() + 15 * 60e3; console.warn('[calendar] ForexFactory failed (' + e.message + '), using TradingView'); }
    }
    return calTV();
  });
}

function entityScores(items) {
  const acc = {};
  const now = Date.now();
  for (const it of items) {
    const w = Math.exp(-(now - it.t) / (12 * 3600e3));
    for (const [e, v] of Object.entries(it.effects)) {
      acc[e] = acc[e] || { s: 0, w: 0, n: 0 };
      acc[e].s += v * w; acc[e].w += w; acc[e].n++;
    }
  }
  const out = {};
  for (const [e, a] of Object.entries(acc)) out[e] = { score: Math.max(-1, Math.min(1, a.s / (a.w + 2))), n: a.n };
  return out;
}

function relevantCurrencies(asset) {
  if (asset.cls === 'crypto' || asset.cls === 'gold' || asset.cls === 'commodity') return ['USD'];
  return [asset.base, asset.quote];
}

function assetSentiment(asset, ent) {
  const g = e => (ent[e] ? ent[e].score : 0);
  if (asset.cls === 'crypto') return 0.6 * g(asset.ent) + 0.4 * g('CRYPTO') - 0.15 * g('USD');
  if (asset.cls === 'gold') return g('GOLD') - 0.5 * g('USD');
  if (asset.cls === 'commodity') return g(asset.ent) - 0.4 * g('USD');
  return g(asset.base) - g(asset.quote);
}

function relevantHeadlines(asset, items, max = 8) {
  const keys = asset.cls === 'crypto' ? [asset.ent, 'CRYPTO'] : asset.cls === 'gold' || asset.cls === 'commodity' ? [asset.ent, 'USD'] : [asset.base, asset.quote];
  return items.filter(it => keys.some(k => it.ents.includes(k) || it.effects[k] !== undefined)).slice(0, max);
}

module.exports = { impact, FEEDS, FAST, getFast, getHeadlines, getCalendar, entityScores, assetSentiment, relevantCurrencies, relevantHeadlines };
