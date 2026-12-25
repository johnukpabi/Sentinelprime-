
// v1.9.30 owner Nov 14: "Why can't he open anything I asked him … continue guiding anyone … deep thinking exactly like a human"
//  1 NAV INTENT: the SERVER decides when the user wants a section opened (no longer up to the AI adding a tag), in English + Pidgin.
//  2 SCREEN GUIDES: what each screen shows and what to tap next, so John can guide people step by step on that screen.
//  3 THINKING: harder questions (and Research mode) get Gemini's thinking step, then a human answer.
const NAV = [
  [/\b(gap ?sniper|sniper|sniper desk)\b/i, 'gs', '🎯 Gap Sniper'],
  [/\b(prime ?x|edge ?stack|pro (page|section|button|tab))\b|\bthe pro\b|\bpro\b/i, 'edge', '💠 PRIME X'],
  [/\b(key ?level ?agents?|agents?|robots?|bots?)\b/i, 'agents', '🤖 Key Level Agents'],
  [/\bkey ?levels?\b/i, 'keys', '🔑 Key Levels'],
  [/\b(prime ?plus|plus)\b/i, 'plus', '💎 Prime Plus'],
  [/\bforming\b/i, 'forming', '🧩 Forming'],
  [/\brevers(al|als|e)\b/i, 'reversal', '🔄 Reversal'],
  [/\b(money ?flow|flow)\b/i, 'flow', '💰 Money Flow'],
  [/\b(news|calendar|headlines?)\b/i, 'news', '📰 News'],
  [/\b(stats|results?|performance|record|monthly)\b/i, 'stats', '📊 Stats'],
  [/\b(guides?|tutorials?|lessons?|videos?)\b/i, 'guides', '📚 Guides'],
  [/\b(owner ?(panel|page|desk)|access codes?|members?)\b/i, 'owner', '👑 Owner panel'],
  [/\b(signals?|setups?)\b/i, 'signal', '⚡ Signals'],
  [/\b(charts?)\b/i, 'chart', '📈 Chart'],
  [/\bmenu\b/i, 'more', '☰ Menu'],
  [/\bhome( ?page| ?screen)?\b/i, 'home', '🏠 Home'],
];
const NAV_VERB = /\b(open|opened|pull (it |that |am )?up|bring (it |that |am )?up|show( me)?|take me|go to|goto|navigate|launch|display|load|carry me|switch to|enter|view|where (is|can i find)|how (do|can) i (find|get to|open|see)|i want to see|let me see|make i see|open am)\b/i;
const NAV_MKT = { GOLD: 'XAUUSD', XAU: 'XAUUSD', SILVER: 'XAGUSD', XAG: 'XAGUSD', BITCOIN: 'BTCUSD', BTC: 'BTCUSD', ETHEREUM: 'ETHUSD', ETH: 'ETHUSD', BRENT: 'UKOIL', OIL: 'USOIL', WTI: 'USOIL', CABLE: 'GBPUSD', FIBER: 'EURUSD' };
function navIntent(q, who) {
  const s = String(q || ''); if (!NAV_VERB.test(s)) return null;
  let tab = null, label = null; for (const [rx, t, l] of NAV) if (rx.test(s)) { if (t === 'owner' && who !== 'owner') continue; tab = t; label = l; break; }
  const U = s.toUpperCase(); let sym = (/\b([A-Z]{6})\b/.exec(U) || [])[1] || null; if (sym && !/(USD|EUR|GBP|JPY|AUD|NZD|CAD|CHF|XAU|XAG|ZAR|MXN|SEK|NOK|SGD|PLN)/.test(sym)) sym = null;
  if (!sym) for (const k in NAV_MKT) if (new RegExp('\\b' + k + '\\b').test(U)) { sym = NAV_MKT[k]; break; }
  if (!tab && sym && /\b(chart|price|market)\b/i.test(s)) { tab = 'chart'; label = '📈 Chart'; }
  if (!tab) return null; return { tab, label, sym: sym || undefined };
}
const SCREEN_GUIDE = {
  gs: 'GAP SNIPER SCREEN (30 markets: 28 forex pairs + Gold + Silver; it takes about a minute to wake up the first time): top = the market list with each market\'s gap status (fresh, touched, setup, done, invalid) and 3 lanes (Scalp, Intraday, Swing). Tap a market to open its desk: the 4-agent panel (each agent passes or fails the gap), the chart with the gaps drawn, valid/invalid gaps, fake-candle warnings, the Gap Projector (A and B) and the future map. A "setup" appears only after a confirmation candle at the gap; it shows entry, SL, TP and lot size. The feed shows new gaps, touches and results. Tip: start with the Intraday lane and only take setups the 4 agents pass.',
  edge: 'PRIME X SCREEN: the Signal board at the top (the best signal of the day), then open trades (Daily Lone Gap with the trend, Daily Fade at half risk, and the best Plus signals) with entry, SL, TP and lots, then FORMING (setups that may become signals), then closed trades and the live record. Trades come a few times a month and are never auto-traded. Tip: read the forming list each day after the Daily close.',
  agents: 'KEY LEVEL AGENTS SCREEN: 🧠 Chief live record at the top (total R, closed, won, open), then 🎯 LIVE SIGNALS (entry at the next Daily open, SL, TP 3R, lots), then 🧩 FORMING (an old high/low was swept; it becomes a signal only if a Daily candle closes past the trigger with 3/3 filters — the ticks show which filters pass), then the 5 agents (OB, RB, FVG watch only; OHP and OLP give signals). About 1 win in 3 with 3R wins, so use small risk.',
  keys: 'KEY LEVELS SCREEN: pick a market and a timeframe (D, H4, H1) at the top. The chart draws OHP, OLP, FVG, Order Blocks and Rejection Blocks in colours (legend under it), the list shows each level with its price zone and how far price is, and the scan lists markets where price is near a level now. A map only, not signals.',
  plus: 'PRIME PLUS SCREEN: open Plus signals (stricter: trend + monthly agree) with entry, SL, TP (0.25 × the stop — close all there) and lots, Plus forming setups, and the record. High win rate with small wins: always use the stop loss.',
  forming: 'FORMING SCREEN: plans still building, one card per market, with side, how ready it is (%), entry, SL, TP1 and lots. NOT signals yet — wait for the push alert or for it to show as a signal.',
  reversal: 'REVERSAL SCREEN: places where price may turn, with grade and levels. Display only: use them as warnings, not entries.',
  flow: 'MONEY FLOW SCREEN: for each market, who is backing buyers vs sellers: big money (CFTC weekly), the crowd (OANDA clients), crypto (OKX) and live pressure, with a verdict. Display only — it does not change signals.',
  news: 'NEWS SCREEN: real-time headlines with impact tags (markets hit, ▲/▼ direction, HIGH/MED strength), filter buttons (All / Moving / High), and the economic calendar with red (High) events. Avoid new trades 15 min before to 30 min after red news.',
  stats: 'STATS SCREEN: real results of closed signals — wins, stop losses, R, by market and month (Monthly tab). Losses are counted, never hidden.',
  guides: 'GUIDES SCREEN: chapters (getting started, reading a signal, lot size, forming, news, alerts) and videos. Tap a chapter to read it.',
  signal: 'SIGNALS SCREEN: each card = BUY/SELL, market, grade and quality, entry, locked SL, TP1, lot size, the LONG/SHORT box, candlestick patterns and a news-impact line. Tap a card for the full plan and chart. Status shows OPEN, TP or SL.',
  chart: 'CHART SCREEN: the 1H chart of the chosen market (switch market at the top), with forming and confirmed plans drawn, gaps, and projected candles (never a guessed direction).',
  more: 'MENU: every section of the app, alerts, settings, the Android app download and John\'s settings.',
  home: 'HOME SCREEN: all signals dropped, the market tape and quick cards. Tap a card to open it.',
  owner: 'OWNER PANEL: create access codes (name, days, sections), see members and their phones, pause/delete/move codes, Unlock all, settings and tests.',
};
const HARD_Q = /\b(why|how come|should i|what if|explain|analy[sz]e|analysis|compare|plan|strategy|decide|which (one )?is (better|best)|best way|mistake|lost|losing|advice|advise|teach|step by step|understand|confused|what do you think|worth it|risk)\b/i;
