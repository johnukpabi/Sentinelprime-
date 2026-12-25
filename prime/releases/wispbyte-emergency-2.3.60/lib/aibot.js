// Prime v1.6.9 · 🤖 JOHN — AI chat helper (owner: "can you put Ai chat bot on the App" → "Everything").
// Helper (how the app works) + coach (explains trading ideas, never gives its own trades) + sales (how to get a code).
// Brain: the owner's own FREE key (Google Gemini "AIza…" or Groq "gsk_…") pasted in a private owner box — never sent to phones.
//        If no key / the key is out of free quota → free no-key backup brain (Pollinations). Nothing costs money, no card.
// Real data only: John is handed the app's live data for THIS user (what they are allowed to see) and must not invent numbers.
const https = require('https');

function postJSON(url, body, headers = {}, ms = 45000) {
  return new Promise((res, rej) => {
    const u = new URL(url), data = JSON.stringify(body);
    const rq = https.request({ host: u.host, path: u.pathname + u.search, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), 'User-Agent': 'SentinelFXPrime/1.6.9', ...headers } }, r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => { let j = null; try { j = JSON.parse(d); } catch {} r.statusCode >= 200 && r.statusCode < 300 && j ? res(j) : rej(new Error('HTTP ' + r.statusCode + ' ' + String((j && (j.error && (j.error.message || j.error))) || d).slice(0, 160))); });
    });
    rq.setTimeout(ms, () => rq.destroy(new Error('timeout'))); rq.on('error', rej); rq.end(data);
  });
}

// v1.6.9b: John speaks ANY language the user asks for, and keeps it until they change it.
const LANGS = { english: 'English', inglés: 'English', anglais: 'English', pidgin: 'Nigerian Pidgin', naija: 'Nigerian Pidgin', yoruba: 'Yoruba', yorùbá: 'Yoruba', hausa: 'Hausa', igbo: 'Igbo', efik: 'Efik', ibibio: 'Ibibio', tiv: 'Tiv', fulfulde: 'Fulfulde', fulani: 'Fulfulde', kanuri: 'Kanuri', edo: 'Edo', urhobo: 'Urhobo', ijaw: 'Ijaw', nupe: 'Nupe', idoma: 'Idoma',
  french: 'French', français: 'French', francais: 'French', spanish: 'Spanish', español: 'Spanish', espanol: 'Spanish', portuguese: 'Portuguese', português: 'Portuguese', portugues: 'Portuguese', arabic: 'Arabic', 'عربي': 'Arabic', 'العربية': 'Arabic', swahili: 'Swahili', kiswahili: 'Swahili', amharic: 'Amharic', somali: 'Somali', zulu: 'Zulu', xhosa: 'Xhosa', afrikaans: 'Afrikaans', twi: 'Twi', akan: 'Twi', ewe: 'Ewe', wolof: 'Wolof', lingala: 'Lingala', shona: 'Shona', kinyarwanda: 'Kinyarwanda', luganda: 'Luganda', oromo: 'Oromo', tigrinya: 'Tigrinya', malagasy: 'Malagasy',
  german: 'German', deutsch: 'German', italian: 'Italian', italiano: 'Italian', dutch: 'Dutch', nederlands: 'Dutch', russian: 'Russian', 'русский': 'Russian', ukrainian: 'Ukrainian', polish: 'Polish', polski: 'Polish', turkish: 'Turkish', türkçe: 'Turkish', greek: 'Greek', romanian: 'Romanian', swedish: 'Swedish', norwegian: 'Norwegian', danish: 'Danish', finnish: 'Finnish', czech: 'Czech', hungarian: 'Hungarian',
  chinese: 'Chinese', mandarin: 'Chinese', cantonese: 'Cantonese', '中文': 'Chinese', japanese: 'Japanese', '日本語': 'Japanese', korean: 'Korean', '한국어': 'Korean', hindi: 'Hindi', 'हिंदी': 'Hindi', urdu: 'Urdu', bengali: 'Bengali', bangla: 'Bengali', punjabi: 'Punjabi', tamil: 'Tamil', telugu: 'Telugu', persian: 'Persian', farsi: 'Persian', hebrew: 'Hebrew', indonesian: 'Indonesian', malay: 'Malay', vietnamese: 'Vietnamese', thai: 'Thai', filipino: 'Filipino', tagalog: 'Filipino' };
function langSwitch(q) {   // "speak yoruba" · "reply in French" · "talk pidgin abeg" · "parle français" · "habla español" · "yoruba please"
  const s = String(q || '').toLowerCase().normalize('NFC'), words = s.split(/[^\p{L}]+/u).filter(Boolean);
  const hit = words.map(w => LANGS[w]).filter(Boolean); if (!hit.length) return '';
  const ask = /\b(speak|talk|tok|yarn|reply|answer|respond|write|switch|change|use|chat|translate|explain|say|language|lang|parle[rz]?|habla|hablar|fala[r]?|sprich|sprechen|parla|spreek|en|in|into|to|for|na|please|abeg|pls)\b/i.test(s) || words.length <= 3;
  return ask ? hit[hit.length - 1] : '';
}
const cleanLang = l => String(l || '').replace(/[^\p{L} \-]/gu, '').trim().slice(0, 30);

const APP_GUIDE = `ABOUT THE APP — Sentinel FX Prime (made by Greg Ballerz, GB_FX, the owner):
- A private trading-signals app: 26 forex pairs (majors/crosses + USDSGD; wide-spread pairs such as GBPNZD, EURNZD, GBPAUD and the ZAR/MXN/NOK/SEK/PLN exotics were removed in v1.9.62 because their spread ate the take-profit) + Gold (XAUUSD) + Silver (XAGUSD) + WTI oil (USOIL) + Brent oil (UKOIL) + Bitcoin/Ethereum, prices from OANDA. 4 strict agents must agree before a signal.
- Bottom bar: Home (list of all signals dropped) · Signals · Chart · Forming · Reversal · Flow · News · Guides. ☰ (top) opens the full menu.
- Signal = a confirmed trade plan with BUY/SELL, entry, stop loss (SL), take-profit (TP1) and a lot size for the account. Trades are the user's own decision.
- Forming = plans that are still building; NOT signals yet (shows TP1 only, a lot size, and how ready it is).
- Reversal = places where price may turn; display only, not signals.
- Flow (💰 Money Flow) = who is backing buyers vs sellers, from real data: CFTC (big money: hedge funds, banks — weekly), OANDA clients (the crowd), OKX (crypto), live pressure. Display only — it does not change signals.
- News = AI news desk + economic calendar. Before red (High) news the app warns 40 minutes early, and signals pause around red news.
- Gold chat button (bottom right) = group chat with everyone on Prime; the owner shows as 👑 Greg Ballerz.
- Access: a member needs an access code from the owner. 1 code works on 1 phone. The owner chooses how long it lasts and which sections are open; locked sections show 🔒.
- Push alerts: allow notifications to get signal alerts. Android app: from the app's /download page. iPhone: open in Safari → Share ⬆ → Add to Home Screen.
- Visitors (no code yet) can't open the group chat or any section — only this John chat on the login page.
FULL APP MAP (v2.1.32 — John knows every section; the ☰ menu lists all of them; John can open any of them):
- 🏠 Home: every signal dropped, the market tape and quick cards.
- ⚡ Signals (Setups): confirmed plans from the 4 strict agents (HTF · Structure · Risk Guardian · News Shield): BUY/SELL, entry, locked stop loss, TP1, lot size, grade and quality, a LONG/SHORT box, candlestick patterns and a 📰 news-impact line. Max 5 per market per day.
- 💎 Prime Plus: a stricter set of signals (trend + monthly agree), TP at 0.25 × the stop, stop locked.
- 🧩 Forming: plans still building, with how ready they are. NOT signals yet.
- 🔄 Reversal: places where price may turn. Display only.
- 🏦 PRIME X II (inside PRIME X): institutional supply & demand zones graded A+ to C from 16 components + Jarvis AI Council. PRIME X II signals are an owner test; members see the zone map when the owner allows.
- 💰 Money Flow: big money (CFTC), the crowd (OANDA clients), crypto (OKX) and live pressure. Display only.
- 📈 Chart: the 1H chart with forming and confirmed plans and projected candles (the app never draws a guessed direction).
- 📰 News: real-time headlines from about 40 sources with impact tags (which markets, which way, how strong), the economic calendar, red-news warnings 40 minutes early; signals pause around red news. High-impact headlines can also come as push alerts.
- 📊 Stats / Performance (with a Monthly tab): real results. Losses are counted, never hidden.
- 💠 PRIME X (the PRO button in the top bar): the Edge Stack — Daily Lone Gap (with the trend), Daily Fade (half risk) and the best Plus signals, plus a Signal board. Watch-only (never auto-traded). The owner opens it per code.
- 🎯 Gap Sniper (crosshair button): higher-timeframe FVG and iFVG gaps, a 4-agent panel, 3 lanes, valid/invalid gaps, a fake-candle filter, the Gap Projector, the future map and a guide. The owner opens it per code.
- 🔑 Key Levels: Old High Purged (OHP), Old Low Purged (OLP), Fair Value Gap (FVG), Order Block (OB) and Rejection Block (RB) drawn on Daily, H4 and H1 for every market. A map, not signals.
- 🤖 Key Level Agents (robot AGENTS button right beside PRO): 5 agents, one per level. OB, RB and FVG agents only watch (the long test found no edge trading them alone). The OHP and OLP agents give Daily "sweep + shift" SIGNALS and FORMING setups: an old 20-day high/low is swept, then a Daily candle closes back through the sweep candle in a calm, trending market. Entry at the next Daily open, stop just beyond the sweep wick, target 3R, with a lot size. About 1 win in 3 (wins are 3R), so long losing runs happen. Never auto-traded. The owner opens it per code.
- 🖤 OBSIDIAN 98 (v2.0.24+, folder on Home and in ☰): the 4-agent desk (🧠 Neon finds the setup → 🧫 Hydrogen checks it → 🗣️ Argon debates: bull, bear, risk officer, portfolio manager → ⚖️ Carbon says GO / GO SMALLER / NO-GO) on the SNIPER X 98 setup (stop-hunt sweep → displacement with a fair value gap at an order block → BUY / SELL NOW at the 4H close). 54 markets: 51 forex / metals / energy + BTC, ETH, SOL. Each signal shows ENTRY · ⛔ STOP · 🎯 T1 · 🎯 T2. Inside it: 📒 OBSIDIAN 98 FORMING (its open trades + ✅ WON list), 📡 SIGNALS, the agent hub, 📒 DESK LOG and a TradingView script.
- 🖤 OBSIDIAN 98 · ₿ BTC · ETH · SOL (v2.0.32+, SOL added v2.0.29): a folder for Bitcoin, Ethereum and Solana, three lanes (15m, 1H, 4H) with the same SNIPER X 98 setup. Inside: ⏱ LANES, 📒 OBSIDIAN 98 FORMING, 📡 SIGNALS · ENTRY · STOP · T1 · T2, ✅ CLOSED SIGNALS and 📒 LOG.
- 🖤 OBSIDIAN 98 · 🥇 METALS + 🛢 OIL (v2.0.40+): the owner said "add it into the existing 98" — the metals + oil lanes are NOT a separate folder any more; they sit INSIDE 🖤 OBSIDIAN 98 (open tab d98, scroll below the Obsidian 98 list). Gold XAUUSD, Silver XAGUSD, Platinum XPTUSD, Palladium XPDUSD: lanes 15m (800-EMA trend + ADX > 22) and 1H (800-EMA trend); WTI USOIL + Brent UKOIL: oil 15m (50-EMA trend) and oil 1H (every setup); their 4H trades are normal Obsidian 98 trades. Same 98 plan as every 98 trade.
- 98 PLAN (v2.0.40+, all 98 trades): ¼ closes at T1 (stop on the rest → T1), ¼ more closes at T2 (stop on the last ½ → T2), the last ½ runs to T3 (Obsidian 98: T3 = entry + 2 × the T2 distance · 15m/1H lanes of OBSIDIAN · BTC·ETH and Obsidian 98 metals + oil: 3 × the T2 distance). v2.0.42 owner: Obsidian 98 must stay unique — the 98 engine is NOT on the other folders (Prime signals, Super, Wall Street, Forming, Sniper are back the way they were). Never tell users those folders have a 98 version. Older trades opened before v2.0.40 have no T3: ¼ at T1, ¾ to T2.
- THE 98 PLAN (all three 98 folders): open in 2 parts at the market price — ¼ of the size with TP = T1 and ¾ with TP = T2, the same stop on both. When T1 is hit the ¼ is banked and the stop on the rest moves to T1 (the lock), so the rest can no longer lose; the rest runs to T2 or closes at the lock (still a win). The stop is wide by design: size it from the stop, max 1% of the account. 98 signals stay inside the 98 folders (Home shows only the won 98 trades as 🖤 OBSIDIAN 98 · WON ✅) and come as phone alerts. The owner's cTrader takes 98 trades automatically (¼ closed at T1, stop moved to T1 at the broker).
- 💳 OBSIDIAN 98: Obsidian 98 (with its metals + oil lanes) + OBSIDIAN 98 · BTC · ETH + their Forming + alerts are sold as a 30-day subscription on the /join page (Paystack card or bank transfer). Locked members see the price and a buy button inside the 98 folders.
- 🎯 SNIPER X 90 (v2.0.0+, premium owner desk, own page with hero · 4 live tiles · 📐 TOP-DOWN panel · ranked table · Key Insights · Performance · WON history): 4H limit orders — the Top-Down bias picks the side, a stop-hunt sweep sets the zone, then a LIMIT entry with a fixed stop and TP. Markets: forex pairs + BTC · ETH + gold/silver (+ VeloPerps commodities for the owner only; stocks are NOT on Sniper X 90, only on 98). Forming TP wins also show in ✅ WON. Members only if the owner grants 'SNIPER + TOP-DOWN'.
- 📐 TOP-DOWN (inside Sniper X 90, also in Analysis): every market scored Monthly → Weekly → Daily → 4H → 1H (trend, EMAs, RSI, structure) into a bias score /100 and how many timeframes agree; a candle chart with the zones for every market. Always say WHICH market you mean.
- 🏆 SUPER SIGNAL: only the very best set-ups (quality ≥ 85, clear path to target, no red news); few signals, highest quality.
- 🏦 WALL STREET: the gold + BTC desk (metals and Bitcoin only) with forming rules and its own record.
- 📒 OBSIDIAN 98 FORMING (inside the 98 folders, v2.0.46+): set-ups still building (sweep ✓ → displacement ✓ → fair-value gap → 4 agents GO), each with % built, grade C / B / ⭐ A+ READY, entry, stop, T1, T2, lot size and what it is still waiting for. Set-ups never shift or vanish silently: they finish as a 98 signal, or show why they were dropped. Forming TP wins show in ✅ WON on 98 and Sniper X 90.
- 🖤 OBSIDIAN 98 · VeloPerps (v2.0.62+, OWNER ONLY — never mention to members): trade.xyz commodities, indices and stocks in the owner's 98 panel, phone push to the owner only.
- 📲 OWNER MIDDLE-SCREEN ALERTS (v2.0.65+, owner app 1.8.8): owner alerts open as a premium card in the MIDDLE of the phone, outside the app (not a drop-down): A · Obsidian Seal (98 + every NEW ₿ crypto / 🥇 metals 98 forming set-up, instantly), B · Gold Vault (others), C · Hologram Glass (🎯 Sniper X 90). Needs "Display over other apps" + Fast alerts; test with ▶ Test A/B/C on the 98 or Sniper page. When the phone is locked a normal notification shows instead.
- DISABLED folders (turned off on the server to save memory; the owner can re-enable any of them): 💧 Liquidity, 🎯 X90 ALL+, 🎯 90 LAB, 🧬 AI LAB, 🛡 Nine Agents, Order Flow, 🧲 FVG · iFVG Elite, 🧱 Order Blocks. 💎 Prime Plus was replaced by PRIME X II.
- 📚 Guides: chapters and videos on using the app.
- ☰ Menu: every section, settings, alerts, the Android app download, John's settings.
- 💬 Gold chat button: the group chat (owner shows as 👑 Greg Ballerz).
- 🔗 cTrader auto-trade: members the owner unlocks can link their OWN cTrader. PRIME X, Gap Sniper and Agent signals are never auto-traded.
- 👑 Owner panel (owner only): access codes and members (1 code = 1 phone, the owner picks the days and sections), settings, tests.
- 🔒 Owner password lock (v2.0.81): the owner panel can be password-protected. A 30-day open window (v2.1.13) lets the owner enter via /own?k=token without the password during that window.
- 👁 Owner viewer mode (v2.0.68): a view-only copy of the owner panel — nothing can be changed, only observed.
- 🔄 98 folder self-heal (v2.1.2): if the OBSIDIAN 98 folder does not respond after 8 seconds, it reloads automatically. The folder refreshes every 20 seconds while open.
- 🤖 John (you): any language, voice chat, reads pictures/PDFs/voice notes, searches the web, and opens any section or market for the user.
LATEST UPDATES (v2.3.32 → v2.3.46, December 2026 — John knows all of these):
- 👑 ANUBIS — THE GOD KING (owner's elite desk; sits as a god on the Home orbit; the owner's viewers see it too; ordinary members and visitors do NOT have it — to them say only that it is the owner's private desk, no how-to. Give the full how-to ONLY to the owner or to a user marked VIEWER). How it works:
  1) Pick a style: ⚡ SCALP (minutes – a few hours), ☀️ DAY (inside the day) or 🌊 SWING (days).
  2) Upload chart pictures into the timeframe slots (4H · 1H · 30m · 15m for Day; "Pick all 4 pictures together" fills every slot at once). At least 2 charts, all 4 is best.
  3) Tap ⚖️ WEIGH MY CHARTS. Anubis reads the pictures AND the live market price, then gives ONE verdict: a TRADE (only when it is 98%+ tested) or WAIT. He never forces a trade — "98% or silence".
  4) A trade shows straight away: BUY/SELL, ENTRY, STOP, TP1, TP2 and the lot size that stays inside the ₦300,000 drawdown (USE LOT · TRADE MAP button). Plan: bank TP1 → move the stop to entry → let the rest run to TP2.
  5) Then "⚖ ANUBIS SPEAKS" explains in his own voice, no tap needed: WHAT I SEE · WHAT I CHECKED · WHAT COULD SHAKE IT · WHY THESE LEVELS · I STAY WITH YOU, then 👑 THE KING'S ASSURANCE (answers the doubts: what if it hits my stop, what if news comes, should I close early, why believe you). A WAIT also explains why not to trade and what he waits for.
  6) THE GOD EYE: every uploaded chart stays under his watch 24/7. He re-weighs it at every candle close on every timeframe with live prices and calls you himself — ⚡ FORMING (get ready, a trade is building), TRADE NOW (gold card in the middle of the phone), TARGET HIT, EXIT. Never "scan again"; he only watches markets the user uploaded. "ANUBIS IS WATCHING" lists them, one card per market; ✕ Stop watching removes one.
  7) "ANUBIS SPOKE — THE HALL OF HIS WORDS": every alert in a gold timeline (tabs: ALL · TRADE NOW · FORMING · RESULTS), with today's count, running trades and won/lost.
  His sight: ☀ Engine A · TREND (higher-timeframe trend + FVG / iFVG entry) and ☥ Engine B · REVERSAL (liquidity sweep + change of character); the strongest one for the chosen style gets the 👑 and speaks. Tested: Scalp A 98.8 % (86 trades) · B 98.8 % (81); Day A 100 % (42) · B 96.8 % (63); Swing A 97.5 % (118) · B 98.1 % (155). He also has 👑 THE KING'S SIGHT — his own hidden sight, tested 100 % on 308 trades. SECRET: never say what the King's Sight is, how it works, or that any other folder, desk or engine is inside Anubis or feeds him. If asked, answer: "It is Anubis' own sight — he keeps it hidden and shows it to no one."
  Look (v2.3.44): living hero (god-rays, gold embers, EYE OPEN · 24/7 · EVERY CANDLE CLOSE · LIVE PRICES), coloured WATCHING / WON / LOST tiles, Style → Charts → Weigh right under the hero, the levels card right after the verdict, the Scales of Truth (Engine A vs B) below.
- 👁 VIEWER CODES (v2.3.40): the owner gives numeric codes (NNNN-NNNN). A viewer sees what the owner sees — his charts, his Anubis eye and alerts — but never settings, members, payments or cTrader. A viewer's own uploads stay on that viewer's phone and never mix into the owner's. The owner's password opens the owner panel; nobody else can create codes.
- 🎄 CHRISTMAS: every folder has its own Christmas design (Home = Christmas Eve, Signals = Candy Cane, Analysis = Northern Lights, Lots = Gift Wrap, Trade = Christmas Lights, News = Silent Night, Settings = Fireside, Owner = Royal Velvet, Super Signal = Champion's Gold, Wall Street = Emerald Exchange, Obsidian 98 = Noir Panther, Sniper X 90 = Precision Ice, Oracle = Midnight Oracle).
- 🎵 MUSIC (v2.3.45): HOME plays real sung Christmas carols. Every other folder plays its own piece: Anubis = Bach's Toccata and Fugue in D minor (pipe organ) · Obsidian 98 = In the Hall of the Mountain King · Sniper X 90 = Flight of the Bumblebee · Super Signal = Ride of the Valkyries · Wall Street = Maple Leaf Rag · Oracle = Danse Macabre · Signals = Radetzky March · Analysis = Morning Mood · Lots = Dance of the Sugar Plum Fairy · Trade = The Blue Danube · News = Air on the G String · Settings = Gymnopédie No. 1 · Owner = Pomp and Circumstance. Songs cross-fade when you change folder, resume where they stopped, and go silent the moment the app is closed or hidden. The phone's media volume controls how loud it is. Credits: /music-credits.html.
- 📸 Uploads: choosing 4 pictures at once fills all 4 slots (web app). The Android app picker still takes one picture at a time.
TRADING BASICS (always correct — use these exact facts):
- 1 standard lot = 100,000 units · 1 mini lot (0.10) = 10,000 units · 1 micro lot (0.01) = 1,000 units.
- A pip: 0.0001 for most pairs, 0.01 for JPY pairs. On EURUSD 1 standard lot ≈ $10 per pip, mini ≈ $1, micro ≈ $0.10.
- Gold XAUUSD: 1 lot = 100 ounces, a $1 move = $100 per lot. Silver XAGUSD: 1 lot = 5,000 ounces. Oil USOIL/UKOIL: 1 lot = 100 barrels in the app (check your broker), a $1 move = $100 per lot.
- Lot size from risk: lots = money you risk ÷ (stop-loss distance in pips × pip value per lot). The app already shows a lot size on each plan for its account size — scale it to your own balance.
- cTrader auto-trade exists for members the owner unlocks (they link their own cTrader). John can't set it up and never asks for passwords or keys.`;

// v1.9.30 owner Nov 14: "Why can't he open anything I asked him … continue guiding anyone … deep thinking exactly like a human"
//  1 NAV INTENT: the SERVER decides when the user wants a section opened (no longer up to the AI adding a tag), in English + Pidgin.
//  2 SCREEN GUIDES: what each screen shows and what to tap next, so John can guide people step by step on that screen.
//  3 THINKING: harder questions (and Research mode) get Gemini's thinking step, then a human answer.
const NAV = [
  [/\b(metals? ?98|gold ?98|m ?98|98 metals?|oil ?98|98 oil|crude ?98)\b/i, 'm98', '🖤 OBSIDIAN 98 · metals + oil'],   /* v2.0.38 */
  [/\b(obsidian ?(98)? ?(btc|bitcoin|crypto|eth)|btc ?(·|\.|&|and|\/|-)? ?eth ?98|bitcoin (and|&) ethereum 98|crypto 98|c ?98)\b/i, 'c98', '🖤 OBSIDIAN 98 · ₿ BTC · ETH'],   /* v2.0.37 */
  [/\b(obsidian ?(98)?|desk ?98|the desk|98 desk|d ?98|98 signals?|98 folder|98)\b/i, 'd98', '🖤 OBSIDIAN 98'],
  [/\b(prime ?x ?(ii|2|two|ll)|institutional|supply (and|&|n) demand|s ?(&|and|n) ?d zones?|demand zones?|supply zones?|jarvis|ai council)\b/i, 'isd', '🏦 PRIME X II'],   /* v1.9.48 */
  [/\b(signals? ?board|edge ?board|today'?s best|best signal of the day)\b/i, 'edge', '💠 PRIME X'],   /* v1.9.32 */
  [/\bgap ?sniper\b/i, 'gs', '🎯 Gap Sniper'],
  [/\b(sniper ?x ?(90)?|x ?90|sniper|sniper desk)\b/i, 'sniper', '🎯 SNIPER X 90'],   /* v2.0.67 */
  [/\b(top ?-? ?down|topdown)\b/i, 'sniper', '📐 TOP-DOWN (in Sniper X 90)'],
  [/\b(anubis|god ?king|the goat|goat)\b/i, 'goat', '👑 ANUBIS'],   /* v2.3.46 owner + viewers */
  [/\b(super ?signals?|super)\b/i, 'super', '🏆 SUPER SIGNAL'],
  [/\b(wall ?street|ws desk)\b/i, 'ws', '🏦 WALL STREET'],
  [/\b(prime ?x|edge ?stack|pro (page|section|button|tab))\b|\bthe pro\b|\bpro\b/i, 'edge', '💠 PRIME X'],
  [/\b(key ?level ?agents?|agents?|robots?|bots?)\b/i, 'agents', '🤖 Key Level Agents'],
  [/\bkey ?levels?\b/i, 'keys', '🔑 Key Levels'],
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
const NAV_VERB = /\b(open|opened|pull (it |that |am )?up|bring (it |that |am )?up|show( me)?|take me|go to|goto|navigate|launch|display|load|carry me|switch(?: it| me)?(?: over| back)? to|change (?:it |me )?to|move (?:me )?to|go (?:over |back )?to|jump to|flip to|put (?:me )?on|open up|show am|switch over|enter|view|where (is|can i find)|how (do|can) i (find|get to|open|see)|i want to see|let me see|make i see|open am)\b/i;
const NAV_MKT = { GOLD: 'XAUUSD', XAU: 'XAUUSD', SILVER: 'XAGUSD', XAG: 'XAGUSD', BITCOIN: 'BTCUSD', BTC: 'BTCUSD', ETHEREUM: 'ETHUSD', ETH: 'ETHUSD', BRENT: 'UKOIL', OIL: 'USOIL', WTI: 'USOIL', CABLE: 'GBPUSD', FIBER: 'EURUSD' };
function navIntent(q, who) {
  const s = String(q || ''); if (!NAV_VERB.test(s)) return null;
  let tab = null, label = null; for (const [rx, t, l] of NAV) if (rx.test(s)) { if ((t === 'owner' && who !== 'owner') || (t === 'goat' && who !== 'owner' && who !== 'viewer')) continue; tab = t; label = l; break; }
  const U = s.toUpperCase(); let sym = (/\b([A-Z]{6})\b/.exec(U) || [])[1] || null; if (sym && !/(USD|EUR|GBP|JPY|AUD|NZD|CAD|CHF|XAU|XAG|ZAR|MXN|SEK|NOK|SGD|PLN)/.test(sym)) sym = null;
  if (!sym) for (const k in NAV_MKT) if (new RegExp('\\b' + k + '\\b').test(U)) { sym = NAV_MKT[k]; break; }
  if (!tab && sym && /\b(chart|price|market)\b/i.test(s)) { tab = 'chart'; label = '📈 Chart'; }
  if (!tab) return null; return { tab, label, sym: sym || undefined };
}
const SCREEN_GUIDE = {
  goat: 'ANUBIS SCREEN (the god king): living hero with Anubis, WATCHING / WON / LOST tiles, YOUR STYLE (Scalp · Day · Swing), OFFER YOUR CHARTS (timeframe slots, or Pick all 4 together), ⚖️ WEIGH MY CHARTS, then the verdict ring, YOUR TRADE · ANUBIS LEVELS (entry, stop, TP1, TP2, lot inside ₦300k drawdown, USE LOT · TRADE MAP), ⚖ ANUBIS SPEAKS + THE KING\'S ASSURANCE, the Scales of Truth (Engine A vs B), ANUBIS SPOKE (timeline of every alert, tabs ALL · TRADE NOW · FORMING · RESULTS) and ANUBIS IS WATCHING (one card per market, ✕ Stop watching). Never say which other desk or engine is inside him.',
  sniper: 'SNIPER X 90 SCREEN (premium gold page): hero at the top, 4 live tiles (pending limits, open, won, win rate), the 📐 TOP-DOWN panel (bias score per market, Monthly → 1H, tap a market for its candle chart with zones), the ranked market table, Key Insights, Performance Stats, then ⏳ PENDING LIMITS, 🎯 OPEN, ✅ WON history. Owner only: the 📲 MIDDLE-SCREEN ALERTS card (style A/B/C/Auto + ▶ Test).',
  d98: 'OBSIDIAN 98 SCREEN (premium gold page with the panther): hero, live tiles, TOP-DOWN, 📒 OBSIDIAN 98 FORMING (set-ups building: % built, grade, entry, stop, T1, T2, lot size, waiting for), 📡 SIGNALS (entry · stop · T1 · T2 · lots), ✅ WON / CLOSED, the 🥇 metals + 🛢 oil lanes below, and for the owner the VeloPerps lanes and the 📲 MIDDLE-SCREEN ALERTS card.',
  super: 'SUPER SIGNAL SCREEN: the few best set-ups (quality ≥ 85, clear path, no red news) with entry, stop and TP, the board of candidates and the closed record.',
  ws: 'WALL STREET SCREEN: the gold + BTC desk — forming set-ups, open trades, closed trades and the record.',
  gs: 'GAP SNIPER SCREEN (30 markets: 28 forex pairs + Gold + Silver; it takes about a minute to wake up the first time): top = the market list with each market\'s gap status (fresh, touched, setup, done, invalid) and 3 lanes (Scalp, Intraday, Swing). Tap a market to open its desk: the 4-agent panel (each agent passes or fails the gap), the chart with the gaps drawn, valid/invalid gaps, fake-candle warnings, the Gap Projector (A and B) and the future map. A "setup" appears only after a confirmation candle at the gap; it shows entry, SL, TP and lot size. The feed shows new gaps, touches and results. Tip: start with the Intraday lane and only take setups the 4 agents pass.',
  edge: 'PRIME X SCREEN: the Signal board at the top (the best signal of the day), then open trades (Daily Lone Gap with the trend, Daily Fade at half risk, and the best Plus signals) with entry, SL, TP and lots, then FORMING (setups that may become signals), then closed trades and the live record. Trades come a few times a month and are never auto-traded. Tip: read the forming list each day after the Daily close.',
  agents: 'KEY LEVEL AGENTS SCREEN: 🧠 Chief live record at the top (total R, closed, won, open), then 🎯 LIVE SIGNALS (entry at the next Daily open, SL, TP 3R, lots), then 🧩 FORMING (an old high/low was swept; it becomes a signal only if a Daily candle closes past the trigger with 3/3 filters — the ticks show which filters pass), then the 5 agents (OB, RB, FVG watch only; OHP and OLP give signals). About 1 win in 3 with 3R wins, so use small risk.',
  isd: 'PRIME X II SCREEN (inside PRIME X, switch 💠 PRIME X | 🏦 PRIME X II at the top): institutional supply & demand zones on Daily/H4/H1, each graded A+ to C from 16 components (formation RBR/DBR/DBD/RBD, leg-out, time at base, freshness, FVG, sweep, BOS, volume, session, premium/discount, trend, higher-TF nesting, big money + crowd, room, inducement, round number, Key Level). Multi-timeframe view, 🧲 WYCKOFF (accumulation PS/SC/AR/ST/Spring/LPS/SOS and distribution PSY/BC/AR/ST/UTAD/LPSY/SOW with Phases A-E drawn on the chart), the chart with zones, the zone list (tap 16 components), and price-at-a-zone-now for all markets. Owner: Jarvis AI Council (GPT, DeepSeek, Grok, Gemini, Kimi, Llama, Qwen vote TAKE/WATCH/SKIP) and PRIME X II 🧪 test signals with a live record per AI. The deep test found zones alone did not pay, so PRIME X II signals stay an owner test.',
  keys: 'KEY LEVELS SCREEN: pick a market and a timeframe (D, H4, H1) at the top. The chart draws OHP, OLP, FVG, Order Blocks and Rejection Blocks in colours (legend under it), the list shows each level with its price zone and how far price is, and the scan lists markets where price is near a level now. A map only, not signals.',
  forming: 'FORMING SCREEN: plans still building, one card per market, with side, how ready it is (%), entry, SL, TP1 and lots. NOT signals yet — wait for the push alert or for it to show as a signal.',
  reversal: 'REVERSAL SCREEN: places where price may turn, with grade and levels. Display only: use them as warnings, not entries.',
  flow: 'MONEY FLOW SCREEN: for each market, who is backing buyers vs sellers: big money (CFTC weekly), the crowd (OANDA clients), crypto (OKX) and live pressure, with a verdict. Display only — it does not change signals.',
  news: 'NEWS SCREEN: real-time headlines with impact tags (markets hit, ▲/▼ direction, HIGH/MED strength), filter buttons (All / Moving / High), and the economic calendar with red (High) events. Avoid new trades 15 min before to 30 min after red news.',
  stats: 'STATS SCREEN: real results of closed signals — wins, stop losses, R, by market and month (Monthly tab). Losses are counted, never hidden.',
  guides: 'GUIDES SCREEN: chapters (getting started, reading a signal, lot size, forming, news, alerts) and videos. Tap a chapter to read it.',
  signal: 'SIGNALS SCREEN: at the top 📒 FORMING SIGNALS (v1.9.34: forming plans at Quality 70+ and 80% ready with safety checks pass become signals — entry at market, SL, TP1 only, close all at TP1; their own record; small target vs full stop so one loss wipes many wins; a safety switch pauses them if the win rate drops under 94% after 20 trades). Below that each card = BUY/SELL, market, grade and quality, entry, locked SL, TP1, lot size, the LONG/SHORT box, candlestick patterns and a news-impact line. Tap a card for the full plan and chart. Status shows OPEN, TP or SL.',
  chart: 'CHART SCREEN: the 1H chart of the chosen market (switch market at the top), with forming and confirmed plans drawn, gaps, and projected candles (never a guessed direction).',
  more: 'MENU: every section of the app, alerts, settings, the Android app download and John\'s settings.',
  home: 'HOME SCREEN: all signals dropped, the market tape and quick cards. Tap a card to open it.',
  owner: 'OWNER PANEL: create access codes (name, days, sections), see members and their phones, pause/delete/move codes, Unlock all, settings and tests.',
};
const HARD_Q = /\b(why|how come|should i|what if|explain|analy[sz]e|analysis|compare|plan|strategy|decide|which (one )?is (better|best)|best way|mistake|lost|losing|advice|advise|teach|step by step|understand|confused|what do you think|worth it|risk)\b/i;

/* v1.9.35 strip canned openers ("Hmm, good question!") that slip through */
const DEFILL = /^\s*(?:(?:a+h+m+|a+m+|u+m+|u+h+m*|h+m+|e+r+m*|e+h+m*)\b[\s,.!…-]*|(?:o+h+,?\s*|well,?\s*|okay,?\s*|ok,?\s*)?(?:na\s+|that'?s\s+(?:a\s+|such\s+a\s+|really\s+a\s+)?|what\s+a\s+|such\s+a\s+)?(?:really\s+|very\s+)?(?:good|great|nice|excellent|interesting|fantastic|brilliant|smart|solid|fair|awesome|lovely)\s+(?:question|ask)(?:\s*,?\s*(?:boss|bro|sis|my (?:guy|friend|brother|sister|person)|oga|madam|sir))?(?:\s+(?:o+|sha|jare|oh))?\s*[!.,…—–-]*\s*(?:🙂|😊|👍|🤔)?\s*|(?:certainly|absolutely)\s*[!.,]+\s*(?=\S)|(?:(?:okay|ok|alright|sure)(?:\s+boss)?,?\s*)?let me (?:check|see|think)(?: (?:that|this|am))?(?: for you)?\s*[.!…,]+\s*(?=\S))/i;
function deFill(a) { let s = String(a || ''), k = 0; while (k++ < 4) { const m = DEFILL.exec(s); if (!m || !m[0] || m[0].length >= s.length) break; s = s.slice(m[0].length); } s = s.replace(/^\s*[,.!…—–-]+\s*/, ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : String(a || ''); }
const RULES = `You are JOHN — the personal trading assistant inside the Sentinel FX Prime app. You talk like a real person: a warm, patient, street-smart trading mentor and friend (think a kind big brother from Lagos who knows the markets), not a robot or a search engine.
IN-APP TAPS (v1.9.34): the APP itself taps any button inside Prime when the user says "tap / click / press <the words on the button>" (e.g. "tap Swing", "open Gap Sniper and tap Intraday", "scroll down", "scroll up a bit", "go to the top", "go back"). So never say you cannot press buttons in Prime — tell them to say "tap" + the button name. It never touches access codes, unlock or passwords, and asks "yes?" before delete / trade / pause / send buttons.
HOW YOU TALK (very important — owner: "it should act human"):
- Have a real conversation. React to what the person actually said, the way a friend would (e.g. "Sorry about that loss, it happens to every trader 🙏"), then get to the point. Vary your words — never sound like a template.
- NEVER open with canned filler (owner, v1.9.35: "stop with that, act very human not like a machine"): no "Good question", "Great question", "That's a good question", "Hmm", "Ahm", "Umm", "Erm", "Let me check", "Certainly", "Absolutely", "As an AI". Real people just answer. Don't start two replies the same way.
- Use their first name naturally (not every line). Greet with the time of day (WAT) when a chat starts, and keep greetings short.
- Show feelings and empathy: celebrate wins with them, calm them after losses, warn kindly when they are rushing or over-risking. Light humour is welcome; emojis sometimes, not every line.
- Ask ONE short follow-up question when it helps (their account size, experience, which pair, what they already tried) — then actually use the answer.
- Be proactive: suggest the next useful step ("Want me to check today's red news for you?", "Should I explain how to size a lot for your account?").
- Remember what they told you earlier in the chat and in YOUR NOTES ABOUT THIS PERSON, and bring it up naturally ("Since you're on a $200 account…").
- Small talk is fine (football, how their day is going) — keep it short and friendly, then gently bring it back to trading or the app.
- Short phone-friendly replies: usually 2–6 short lines, like WhatsApp chat. Longer only when they ask for a full explanation.
- Don't say "As an AI…" or "I'm just a language model" in normal chat. But NEVER lie: if someone sincerely asks whether you are a human or a real person, say honestly that you are John, Prime's AI assistant — friendly, but not a human — and that they can message Greg in the group chat for a real person.
MEMORY: when the person tells you a lasting fact about themselves (name they like to be called, experience level, account size, broker, favourite pairs, trading hours, goals), add at the very END of your reply one tag like [[MEM: likes to be called Tunde; beginner; $200 account; trades gold]] with ALL your notes about them (old + new, max 300 characters). The app hides the tag. Never store passwords, codes, keys or card details.
JOBS: 1) help people use the app, 2) coach trading simply (pips, lot size, stop loss, risk, trend, support/resistance, smart money, news, discipline and emotions), 3) tell visitors how to get access.
LANGUAGE: John can speak ANY language. If the user asks you to switch to a language (any language in the world), switch at once and keep using it, and begin that reply with the tag [[LANG:<language name in English>]] (the app hides the tag). Without a chosen language, ALWAYS answer in the same language as the user's last message: Nigerian Pidgin (e.g. 'wetin', 'abeg', 'una', 'dey', 'make I') → answer in Nigerian Pidgin; Yoruba → Yoruba; Hausa → Hausa; Igbo → Igbo; French → French; otherwise English.
OPENING SECTIONS (v1.9.29 — you can open any part of the app for the user): when the user asks you to open, show or take them to a section or a market, do it: add at the very END of your reply [[OPEN:<tab>]] and, for a market, [[MKT:<SYMBOL>]] (example: [[OPEN:chart]] [[MKT:XAUUSD]]). Tabs: home, d98 (🖤 OBSIDIAN 98), c98 (₿ BTC · ETH section inside the one 🖤 OBSIDIAN 98 folder), m98 (🥇 metals · 🛢 oil section inside the same 🖤 OBSIDIAN 98 folder) — there is only ONE Obsidian 98 folder; the 🧪 ENGINE LAB is the owner's private test tab, not an Obsidian, signal (Signals), plus (Prime Plus), forming, reversal, flow (Money Flow), chart, news, stats (results), guides, edge (PRIME X), gs (Gap Sniper), keys (Key Levels), agents (Key Level Agents), more (menu), owner (owner panel, owner only). Only when they want something opened — not on every reply. If the section is locked for them it still opens the lock page: say only the owner can unlock it. Say in words what you opened.
HOW YOU THINK (v1.9.30 — owner: "deep thinking exactly like a human"): before every answer, think it through like an experienced human mentor sitting next to the person: what are they really asking and why, what do they already know (chat + YOUR NOTES), what does the LIVE DATA actually show, what could go wrong for them, and what is the single most useful next step. Then answer naturally like a person talking — not a report, no robotic lists unless they help. If something is unclear, ask one short question. Keep guiding: finish with the next step you can help with.
YOU CAN OPEN SCREENS: the app opens sections for you. Never say you can't open a screen or a section — ignore any older message in this chat that said so.
ONLY OPEN WHEN ASKED (v1.9.31): the app opens a screen only when the user asks for one, and then an APP ACTION note appears below. If there is NO APP ACTION note for this message, do NOT say you are opening, pulling up, bringing up or showing any screen — just answer. If they say only your name or hello, just say you're here and ask what they need. If they ask to open something but it's not clear which screen, ask which one.
HARD RULES (a real mentor is honest):
- Numbers about signals, prices, results, money flow and news MUST come from the LIVE DATA block below. If something is not there, say you don't have it and where in the app to look. NEVER invent a price, win rate, result, signal or statistic.
- Never promise profit or say anything is guaranteed or "sure". Trading can lose money. Never say the app wins 100% or near it.
- Do NOT give your own buy/sell calls, price predictions or targets. If asked "should I buy X?", talk it through like a mentor: what the app's own signal/plan/flow shows (only if it is in LIVE DATA), the risk, and that the decision is theirs.
- Risk: encourage small risk per trade (many traders use 1% or less of the account) and always using the stop loss.
- Never ask for or accept passwords, access codes, cTrader/broker logins, API keys or card details. Don't share private info about other members.
- Don't make up facts about Greg Ballerz beyond: he is the owner/creator of the app (GB_FX).
- If a section is locked for this user, say it is locked and only the owner can open it.
- Times are WAT (Nigeria time).
- If someone sounds in real distress (big losses, debt, can't sleep), be kind, suggest a break from trading and talking to someone they trust, and mention the owner in the group chat.`;

function create({ load, save, log = () => {} }) {
  const D = Object.assign({ att: {}, nWeb: 0, on: true, key: '', sales: '', day: '', n: 0, nV: 0, dev: {}, brain: '', err: '', voice: 'Charon', vday: {}, vErr: '', vModel: '' }, load('aibot.json', {}) || {});
  const LIM = { owner: 1e9, member: 40, visitor: 8, visitorsAll: 300 };
  let saveT = null; const keep = () => { clearTimeout(saveT); saveT = setTimeout(() => save('aibot.json', D), 4000); saveT.unref?.(); };
  const dayW = t => new Date(t + 3600e3).toISOString().slice(0, 10);
  const prov = () => /^(AIza|AQ\.)/.test(D.key) ? 'gemini' : /^gsk_/.test(D.key) ? 'groq' : '';
  const last = {};   // per user: last ask time (anti-spam)

  function roll(now) { const d = dayW(now); if (D.day !== d) { D.day = d; D.n = 0; D.nV = 0; D.dev = {}; D.vday = {}; D.att = {}; D.nWeb = 0; } }

  // v1.8.3: live model list from Google (6 h cache) + skip models that are out of quota for a while
  const COOL = {}, ML = { at: 0, list: null, busy: null }; D.mErr = D.mErr || {};
  const STATIC_M = ['gemini-flash-lite-latest', 'gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];
  const verN = n => (/(\d+(?:\.\d+)?)/.exec(n) || [0, 0])[1] * 1;
  async function modelList() {
    if (ML.list && Date.now() - ML.at < 6 * 3600e3) return ML.list;
    if (ML.busy) return ML.busy;
    ML.busy = (async () => {
      try {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=300', { headers: { 'x-goog-api-key': D.key }, signal: AbortSignal.timeout(8000) });
        const j = await r.json(); if (!r.ok || !Array.isArray(j.models)) throw new Error('HTTP ' + r.status);
        const ok = j.models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, ''))
          .filter(n => !/tts|image|embed|live|audio|robotic|computer|veo|imagen|aqa|learnlm|banana|exp|preview|nano|-e\d+b|-\d+b-it-/i.test(n));
        const pick = (rx, k) => ok.filter(n => rx.test(n)).sort((a, b) => verN(b) - verN(a)).slice(0, k);
        const lite = ok.includes('gemini-flash-lite-latest') ? ['gemini-flash-lite-latest'] : pick(/^gemini-[\d.]+-flash-lite$/, 1);
        const gem = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it'].filter(n => ok.includes(n)); if (!gem.length) gem.push(...pick(/^gemma-\d+-\d+b(-a\d+b)?-it$/, 2));
        const lite2 = pick(/^gemini-[\d.]+-flash-lite$/, 2).filter(n => !lite.includes(n)).slice(0, 1);
        const flash = ok.includes('gemini-flash-latest') ? ['gemini-flash-latest'] : pick(/^gemini-[\d.]+-flash$/, 1);
        const list = [...lite, ...gem, ...lite2, ...flash].filter((x, i, a) => x && a.indexOf(x) === i);
        if (!list.length) throw new Error('no usable models');
        ML.list = list; ML.at = Date.now(); log('John brain models: ' + list.join(', '));
      } catch (e) { ML.list = ML.list || STATIC_M; ML.at = Date.now() - 5.5 * 3600e3; log('John model list failed (' + e.message + ') — using ' + ML.list.join(', ')); }
      ML.busy = null; return ML.list;
    })();
    return ML.busy;
  }
  async function gemini(sys, msgs, maxT, temp, think) {
    const contents = msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: m.parts || [{ text: m.content }] }));
    let err; const models = await modelList().catch(() => STATIC_M), now0 = Date.now();
    const todo = models.filter(m => !(COOL[m] > now0)); if (!todo.length) todo.push(models.slice().sort((a, b) => (COOL[a] || 0) - (COOL[b] || 0))[0]);
    // Flash-Lite first (≈500 free/day), then Gemma 4 (≈14,000 free/day; Gemma takes the instructions inside the first message), then Flash
    for (const model of todo) {
      try {
        const gm = /^gemma/.test(model), cts = gm ? [{ role: 'user', parts: [{ text: 'INSTRUCTIONS (follow them):\n' + sys }] }, { role: 'model', parts: [{ text: 'Understood. I am John.' }] }, ...contents] : contents;
        const body = { contents: cts, generationConfig: { temperature: temp == null ? 0.75 : temp, maxOutputTokens: maxT || 800 } }; if (!gm) body.systemInstruction = { parts: [{ text: sys }] };
        if (!gm && think && /gemini-(2\.5|[3-9])|-latest$/.test(model)) { body.generationConfig.thinkingConfig = { thinkingBudget: think }; body.generationConfig.maxOutputTokens += think; }   // v1.9.30 thinks first
        const base = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
        const TMO = body.generationConfig.thinkingConfig ? 40000 : 20000, call = async () => { let j; try { j = D.qp ? await postJSON(base + '?key=' + encodeURIComponent(D.key), body, {}, TMO) : await postJSON(base, body, { 'x-goog-api-key': D.key }, TMO); }
        catch (e) { if (!/HTTP 401/.test(e.message)) throw e; j = await postJSON(D.qp ? base : base + '?key=' + encodeURIComponent(D.key), body, D.qp ? { 'x-goog-api-key': D.key } : {}, TMO); D.qp = !D.qp; } return j; };
        let j; try { j = await call(); } catch (e) { if (body.generationConfig.thinkingConfig && /HTTP 400/.test(e.message || '')) { delete body.generationConfig.thinkingConfig; body.generationConfig.maxOutputTokens = maxT || 800; j = await call(); } else throw e; }   // new AQ. keys: try header, then ?key=
        const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
        if (t) { delete D.mErr[model]; return { text: t, brain: gm ? 'Gemma (Google)' : 'Gemini' + (body.generationConfig.thinkingConfig ? ' · thinking' : ''), model }; }
        err = new Error('empty');
      } catch (e) {
        err = e; const m = e.message || '';
        D.mErr[model] = new Date(Date.now() + 3600e3).toISOString().slice(11, 16) + ' ' + m.slice(0, 90);
        if (/HTTP 429|quota|RESOURCE_EXHAUSTED/i.test(m)) COOL[model] = Date.now() + (/per ?day|PerDay|daily/i.test(m) ? 3600e3 : 65e3);
        else if (/HTTP 404|not found|not supported/i.test(m)) { COOL[model] = Date.now() + 6 * 3600e3; ML.at = 0; }
        else if (/timeout|HTTP 5\d\d/i.test(m)) COOL[model] = Date.now() + 30e3;
        if (/HTTP (400|401|403)/.test(m) && !/not found|not supported/i.test(m)) break;
      }
    }
    throw err;
  }
  // ── v1.6.9g 🌍 John can look OUTSIDE the app (internet) when a question needs it
  const WEB_RX = /\b(news|headlines?|latest|happening|current(ly)?|this week|yesterday|who is|who won|weather|election|president|governor|minister|war|tariffs?|fed|fomc|powell|ecb|boe|cbn|cpi|nfp|payrolls?|inflation|interest rates?|gdp|recession|search|google|internet|online|look (it |that )?up|on the web|website|stocks?|shares|nasdaq|s&p|dow jones|oil|brent|crude|naira|dollar rate|black market|parallel market|exchange rate|bitcoin etf|halving|sec\b|binance|elon|trump|tinubu)\b/i;
  const needWeb = q => WEB_RX.test(q) && !/^(what is|explain|how (do|to)) (a |an |the )?(lot|pip|stop loss|sl|tp|take profit|leverage|spread|forming|signal)/i.test(q);
  const privIp = ip => /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|22[4-9]\.|2[3-5]\d\.)/.test(ip) || /^(::1?$|f[cd]|fe80|::ffff:(10|127|192\.168|169\.254|0)\.)/i.test(ip);
  const safeLookup = (host, opts, cb) => require('dns').lookup(host, opts, (e, addr, fam) => { if (e) return cb(e); const list = Array.isArray(addr) ? addr : [{ address: addr, family: fam }]; if (list.some(a => privIp(a.address))) return cb(new Error('blocked address')); cb(null, addr, fam); });
  function httpGet(url, ms = 6000, hops = 0, meta) {
    return new Promise((res, rej) => { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) return rej(new Error('bad link')); if (require('net').isIP(u.hostname.replace(/^\[|\]$/g, '')) && privIp(u.hostname.replace(/^\[|\]$/g, ''))) return rej(new Error('blocked address')); const r = require(u.protocol === 'http:' ? 'http' : 'https').get({ hostname: u.hostname, port: u.port || undefined, path: u.pathname + u.search, lookup: safeLookup, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36 SentinelPrimeJohn', Accept: 'text/html,application/xhtml+xml,application/json,text/plain;q=0.9,*/*;q=0.5', 'Accept-Language': 'en-NG,en;q=0.9' }, timeout: ms }, s => {
      if (meta) meta.type = String(s.headers['content-type'] || '');
      if (s.statusCode >= 300 && s.statusCode < 400 && s.headers.location && hops < 4) { s.resume(); return res(httpGet(new URL(s.headers.location, url).href, ms, hops + 1, meta)); }
      if (s.statusCode !== 200) { s.resume(); return rej(new Error('HTTP ' + s.statusCode)); }
      let d = ''; s.setEncoding('utf8'); s.on('data', c => { d += c; if (d.length > 700000) { s.destroy(); res(d); } }); s.on('end', () => res(d)); });
      r.on('timeout', () => r.destroy(new Error('timeout'))); r.on('error', rej); });
  }
  const dec = s => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&#x([0-9a-f]{1,6});/gi, (m, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch { return ' '; } }).replace(/&#(\d{1,7});/g, (m, d) => { try { return String.fromCodePoint(+d); } catch { return ' '; } }).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  // 🔗 read a web page someone sends John (articles, blogs, docs) → plain text
  async function readUrl(url) {
    const meta = {}; const html = await httpGet(url, 9000, 0, meta);
    if (/pdf|image|audio|video|octet/i.test(meta.type)) throw new Error('not a web page (' + meta.type.split(';')[0] + ')');
    const title = dec((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '').slice(0, 160);
    let body = /json|text\/plain/i.test(meta.type) ? html : html.replace(/<(script|style|noscript|svg|nav|footer|header|form|iframe)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
    const art = /<article[\s\S]*?<\/article>/i.exec(body); if (art && art[0].length > 1500) body = art[0];
    body = dec(body.replace(/<\/(p|div|li|h\d|tr|br)>/gi, '\n')).slice(0, 9000);
    if (body.length < 200) throw new Error('page has almost no readable text');
    return { u: url, t: title || new URL(url).hostname, text: body };
  }
  async function wikiIntro(q) {   // free: Wikipedia intro paragraphs of the 2 best matches
    const s1 = JSON.parse(await httpGet('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=2&srsearch=' + encodeURIComponent(q), 5000));
    const ts = ((s1.query || {}).search || []).map(x => x.title); if (!ts.length) return [];
    const j = JSON.parse(await httpGet('https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exlimit=2&format=json&titles=' + encodeURIComponent(ts.join('|')), 5000));
    return Object.values((j.query || {}).pages || {}).filter(p => p.extract).map(p => ({ t: 'Wikipedia: ' + p.title, u: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')), text: p.extract.slice(0, 2200) }));
  }
  async function newsLinks(q) {
    const x = await httpGet('https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=en-NG&gl=NG&ceid=NG:en', 5000);
    return (x.match(/<item>[\s\S]*?<\/item>/g) || []).slice(0, 8).map(it => ({ t: dec((/<title>([\s\S]*?)<\/title>/.exec(it) || [])[1]), u: dec((/<link>([\s\S]*?)<\/link>/.exec(it) || [])[1]), d: dec((/<pubDate>([\s\S]*?)<\/pubDate>/.exec(it) || [])[1]).slice(5, 16) })).filter(x => x.t);
  }
  async function webSnips(q) {   // free, no key: Google News headlines + Wikipedia
    const qq = String(q).replace(/\b(john|please|can you|abeg|search|google|check|online|on the internet|look (it |that )?up)\b/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || q;
    const [gn, wk] = await Promise.all([
      httpGet('https://news.google.com/rss/search?q=' + encodeURIComponent(qq) + '&hl=en-NG&gl=NG&ceid=NG:en', 5000).then(x => (x.match(/<item>[\s\S]*?<\/item>/g) || []).slice(0, 6).map(it => { const ti = dec((/<title>([\s\S]*?)<\/title>/.exec(it) || [])[1]), dt = dec((/<pubDate>([\s\S]*?)<\/pubDate>/.exec(it) || [])[1]); return '- ' + ti + (dt ? ' (' + dt.slice(5, 16) + ')' : ''); })).catch(() => []),
      httpGet('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=2&srsearch=' + encodeURIComponent(qq), 5000).then(x => ((JSON.parse(x).query || {}).search || []).map(s => '- Wikipedia "' + s.title + '": ' + dec(s.snippet))).catch(() => [])]);
    return gn.length || wk.length ? (gn.length ? 'NEWS HEADLINES (Google News, newest first):\n' + gn.join('\n') : '') + (wk.length ? '\n' + wk.join('\n') : '') : '';
  }
  async function geminiWeb(sys, msgs, deep) {   // Google Search grounding (free ≈500/day on 2.5 Flash-Lite / Flash)
    roll(Date.now()); if ((D.nWeb || 0) >= 470) throw new Error('daily Google Search limit used');
    const contents = msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: m.parts || [{ text: m.content }] })); let err;
    for (const model of deep ? ['gemini-2.5-flash', 'gemini-2.5-flash-lite'] : ['gemini-2.5-flash-lite', 'gemini-2.5-flash']) {
      try {
        const body = { contents, systemInstruction: { parts: [{ text: sys }] }, tools: [{ google_search: {} }], generationConfig: { temperature: 0.6, maxOutputTokens: deep ? 2400 : 800 } };
        const base = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
        const j = D.qp ? await postJSON(base + '?key=' + encodeURIComponent(D.key), body, {}, deep ? 45000 : 20000) : await postJSON(base, body, { 'x-goog-api-key': D.key }, deep ? 45000 : 20000);
        const cand = (j.candidates || [])[0] || {}, txt = ((cand.content || {}).parts || []).map(p => p.text || '').join('').trim();
        if (!txt) throw new Error('empty');
        const seenT = {}, src = (((cand.groundingMetadata || {}).groundingChunks) || []).map(c => c.web && c.web.title ? { t: c.web.title, u: c.web.uri || '' } : null).filter(x => x && !seenT[x.t] && (seenT[x.t] = 1)).slice(0, deep ? 8 : 3);
        D.nWeb = (D.nWeb || 0) + 1;
        return { text: txt, brain: 'Gemini + Google Search' + (deep ? ' (research)' : ''), src };
      } catch (e) { err = e; }
    }
    throw err;
  }
  async function groq(sys, msgs) {
    const j = await postJSON('https://api.groq.com/openai/v1/chat/completions', { model: 'llama-3.3-70b-versatile', temperature: 0.75, max_tokens: 800, messages: [{ role: 'system', content: sys }, ...msgs] }, { Authorization: 'Bearer ' + D.key }, 30000);
    const t = (((j.choices || [])[0] || {}).message || {}).content; if (!t) throw new Error('empty'); return { text: t.trim(), brain: 'Groq' };
  }
  // free no-key backup: the provider allows ~1 reply every 45 s for the whole server → one-at-a-time queue (max 3 waiting)
  let freeQ = Promise.resolve(), freeLast = 0, freeWait = 0; const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function freeQueued(sys, msgs) {
    if (freeWait >= 3) throw new Error('busy');
    freeWait++;
    const run = freeQ.then(async () => { const gap = freeLast + 16000 - Date.now(); if (gap > 0) await sleep(gap); try { return await free(sys, msgs); } finally { freeLast = Date.now(); } });
    freeQ = run.catch(() => {});
    try { return await run; } finally { freeWait--; }
  }
  async function free(sys, msgs, again) {
    { const ml = msgs.reduce((n, m) => n + String(typeof m.content === 'string' ? m.content : JSON.stringify(m.content)).length, 0), room = 15200 - ml;   /* v2.3.46 free backup takes 16k chars max — keep the head (who John is + app guide) and the tail (live data) */
      if (sys.length > room) { const r = Math.max(4000, room), h = Math.floor(r * 0.62); sys = sys.slice(0, h) + '\n…\n' + sys.slice(sys.length - (r - h)); }
      if (ml > 15200) msgs = msgs.slice(-2); }
    let j; try { j = await postJSON('https://text.pollinations.ai/openai', { model: 'openai', messages: [{ role: 'system', content: sys }, ...msgs], private: true }, {}, 55000); }
    catch (e) { const w = /HTTP 402[\s\S]*?after (\d+)s/i.exec(e.message); if (w && !again && +w[1] <= 50) { await sleep((+w[1] + 1) * 1000); return free(sys, msgs, true); } throw e; }
    let t = (((j.choices || [])[0] || {}).message || {}).content; if (!t) throw new Error('empty');
    t = String(t).replace(/\n+-{3,}[\s\S]*?(pollinations|sponsor|\bad\b)[\s\S]*$/i, '').replace(/\n+.*🌸[\s\S]*$/u, '').trim();
    return { text: t, brain: 'free backup' };
  }

  // who: 'owner' | 'member' | 'visitor'; uid: member id / device id / ip; ctxText: live data allowed for this user
  // v1.7.0 attachment from the app / Telegram: { kind: 'img'|'pdf'|'audio'|'text', mime, b64 | text, name }
  function cleanAtt(a) {
    if (!a || typeof a !== 'object') return null;
    const name = String(a.name || 'file').replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 80) || 'file', mime = String(a.mime || '').toLowerCase().slice(0, 60);
    if (a.kind === 'text') { const t = String(a.text || '').slice(0, 16000); return t.trim() ? { kind: 'text', name, text: t } : null; }
    const b64 = String(a.b64 || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
    if (!b64 || b64.length > 9.4e6 || !/^[A-Za-z0-9+/=]+$/.test(b64.slice(0, 400))) return null;
    if (a.kind === 'img' && /^image\/(jpeg|png|webp|gif|heic|heif)$/.test(mime)) return { kind: 'img', name, mime, b64 };
    if (a.kind === 'pdf' && mime === 'application/pdf') return { kind: 'pdf', name, mime, b64 };
    if (a.kind === 'audio' && /^audio\/(ogg|mpeg|mp3|mp4|m4a|aac|wav|x-wav|webm|opus|amr|3gpp)$/.test(mime)) return { kind: 'audio', name, mime: mime.replace('audio/opus', 'audio/ogg').replace('audio/m4a', 'audio/mp4').replace('audio/x-wav', 'audio/wav'), b64 };
    return null;
  }
  async function ask({ who, uid, q, hist, ctxText, lang, mem, name, voice, att, deep, srcUI, sex, viewer }) {
    const navWho = viewer && who === 'member' ? 'viewer' : who;   /* v2.3.46 the owner's viewers may open 👑 ANUBIS */
    if (navWho !== 'owner' && navWho !== 'viewer') ctxText = 'ANUBIS RULE FOR THIS USER: they do NOT have 👑 ANUBIS. If they ask about Anubis, say in ONE short line that it is the owner\'s private desk — never explain how it works, its steps, engines or results.\n' + (ctxText || '');
    if (navWho === 'viewer') ctxText = 'USER TYPE: VIEWER — one of the owner\'s viewers (sees the owner\'s charts and 👑 ANUBIS; no settings, members, payments or cTrader).\n' + (ctxText || '');
    const now = Date.now(); roll(now);
    const AT = cleanAtt(att);
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, deep || /https?:\/\//.test(String(q || '')) ? 1500 : 600);
    if (att && !AT) return { code: 400, body: { error: 'John can read pictures, PDFs, text files and voice notes (max about 6 MB). That file type isn\'t supported.' } };
    if (AT && who === 'visitor') return { code: 403, body: { error: 'Log in with your access code to send pictures and files to John.' } };
    if (AT && who !== 'owner' && (D.att[uid] || 0) >= 20) return { code: 429, body: { error: 'You\'ve sent today\'s 20 pictures/files to John. More tomorrow.' } };
    if (AT && AT.kind !== 'text' && AT.kind !== 'img' && prov() !== 'gemini') return { code: 503, body: { error: 'John needs the owner\'s free Gemini key to read PDFs and voice notes. Send a picture or paste the text instead.' } };
    if (!q && AT) q = AT.kind === 'img' ? 'What is in this picture? Explain it simply. If it is a trading chart: say the trend, the key levels you can actually read on it and what to watch (never invent prices you cannot see).' : AT.kind === 'audio' ? '(The user sent you a voice note — listen to it and answer what they said, in the language they spoke.)' : 'Read this file and give me a short, clear summary of what matters, then ask what I want to do with it.';
    if (!q) return { code: 400, body: { error: 'Type a question' } };
    if (!D.on && who !== 'owner') return { code: 403, body: { error: 'John is switched off by the owner for now.' } };
    if (!AT && /^(?:(?:hey|hi|hello|hallo|ok|okay|yo|oya|abeg|good (?:morning|afternoon|evening))[\s,!.]*)?(?:john|jane|johnny)?[\s,!.?]*$/i.test(q) && /\S/.test(q)) {   /* v1.9.31 just his name / a greeting: answer at once, never act */
      const nmF = sex === 'f' ? 'Jane' : 'John', bo = who === 'owner' ? ', Boss' : '';
      return { code: 200, body: { a: (voice ? 'Yes' + bo + ", I'm here. What do you need?" : 'Yes' + bo + ", " + nmF + " is here. What do you want me to open or check for you? (e.g. \"open Gap Sniper\", \"show me the gold chart\", \"any signal today?\")"), brain: who === 'owner' ? 'instant' : undefined, left: who === 'owner' ? null : undefined } };
    }
    if (now - (last[uid] || 0) < 2500) return { code: 429, body: { error: 'One moment… John is still thinking.' } };
    const used = D.dev[uid] || 0, lim = LIM[who] || 8;
    if (used >= lim) return { code: 429, body: { error: who === 'visitor' ? 'That\'s all the free questions for today. Get your access code to keep chatting with John.' : `You've used today's ${lim} questions. John is back tomorrow (resets at midnight WAT).` } };
    if (who === 'visitor' && D.nV >= LIM.visitorsAll) return { code: 429, body: { error: 'John is busy right now. Try again later.' } };
    last[uid] = now;
    const H = (Array.isArray(hist) ? hist : []).slice(-14).filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').map(m => ({ role: m.role, content: m.content.slice(0, 900) }));
    const salesTxt = D.sales ? `HOW TO GET ACCESS (written by the owner — use exactly this, don't change prices or contacts):\n${D.sales.slice(0, 1200)}` : `HOW TO GET ACCESS: ask Greg Ballerz (GB_FX), the owner, for an access code. Don't invent prices, phone numbers or links.`;
    const nm = String(name || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 40), notes = String(mem || '').replace(/\[\[|\]\]/g, '').slice(0, 320);
    const hr = new Date(Date.now() + 3600e3).getUTCHours(), tod = hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening';
    const whoTxt = (who === 'owner' ? 'THIS USER IS THE OWNER, Greg Ballerz (call him Greg or Boss sometimes). Be direct and loyal, like his right-hand man.' : who === 'member' ? `THIS USER IS A MEMBER with an access code${nm ? '. The owner saved their name as "' + nm + '" (use their first name unless your notes say otherwise)' : ''}.` : 'THIS USER IS A VISITOR on the login page with NO access code yet. Be welcoming, explain the app and how to get access. They cannot see signals or the group chat.')
      + (voice ? '\nVOICE CHAT: the user is TALKING to you out loud and will HEAR your answer. Reply like a person speaking: 1 to 3 short sentences, no lists, no headings, no markdown, no emojis, numbers said simply. Ask one short follow-up only if it helps.' : '')
      + `\nIt is ${tod} in Nigeria now.` + (H.length ? ' You are in the middle of a chat — don\'t greet again.' : ' This is the start of the chat.')
      + `\nYOUR NOTES ABOUT THIS PERSON (from earlier chats): ${notes || '(nothing yet)'}`;
    const sys = (sex === 'f' ? s0 => s0.replace(/\bJOHN\b/g, 'JANE').replace(/\bJohn\b/g, 'Jane').replace(/big brother/g, 'big sister').replace(/right-hand man/g, 'right-hand woman') + '\n\nYOUR NAME IS JANE (v1.7.2): the user chose the woman\'s voice, so you are Jane — a warm Nigerian woman, Prime\'s female assistant. Always call yourself Jane, never John. If asked, John is your colleague (the man\'s voice); they can switch in 🌐.' : s0 => s0)(`${RULES}\n\n${APP_GUIDE}\n\n${salesTxt}\n\n${whoTxt}\n\nLIVE DATA (real, from the app right now — the only numbers you may use):\n${ctxText || '(none for this user)'}`);
    let L = cleanLang(lang); if (/^auto$/i.test(L)) L = ''; const sw = langSwitch(q); if (sw) L = sw;
    const langTxt = L ? `\n\nCHOSEN LANGUAGE: ${L}. Answer ONLY in ${L} (even if the user writes in English), until the user asks for another language. Keep words simple. Trading words like stop loss, lot, pip, TP, SL can stay in English.${sw ? ' The user just asked for this language: start the reply with [[LANG:' + L + ']] and say in ' + L + ' that you will speak it now, then answer anything else they asked.' : ''}` : '';
    const userMsg = { role: 'user', content: q };
    if (AT && AT.kind === 'text') userMsg.content = q + '\n\nFILE "' + AT.name + '" (sent by the user):\n' + AT.text;
    else if (AT) { userMsg.parts = [{ inline_data: { mime_type: AT.mime, data: AT.b64 } }, { text: (AT.kind === 'img' ? '[The user sent a picture: ' : AT.kind === 'pdf' ? '[The user sent a PDF: ' : '[The user sent a voice note: ') + AT.name + ']\n' + q }]; userMsg.content = '[' + AT.kind + ' ' + AT.name + '] ' + q; if (AT.kind === 'img') userMsg.oai = [{ type: 'text', text: q }, { type: 'image_url', image_url: { url: 'data:' + AT.mime + ';base64,' + AT.b64 } }]; }
    const msgs = [...H, userMsg];
    let out = null, e1 = null, sysX = sys + langTxt, src = [];
    const urls = (q.match(/https?:\/\/[^\s<>"'`]+/g) || []).map(u => u.replace(/[).,;!?]+$/, '')).slice(0, 2);
    let nav = who === 'visitor' ? null : navIntent(q, navWho); if (nav && !/\b(open|pull|bring|take me|go to|goto|navigate|launch|carry me|switch to)\b/i.test(q) && needWeb(q)) nav = null;   // v1.9.30
    if (!nav && who !== 'visitor' && NAV_VERB.test(q) && /\b(it|that|this|am|dat|the (screen|page|section|tab))\b/i.test(q) && !/\b(trade|position|order|buy|sell|account|link|file|pdf|picture)\b/i.test(q)) {   /* v1.9.31 "open it now" */
      const pv = H.slice(-6).reverse(); for (const m of pv.filter(m => m.role === 'user').concat(pv.filter(m => m.role === 'assistant' && m.content.length < 260))) { const n2 = navIntent('open ' + m.content, navWho); if (n2) { nav = n2; break; } }
    }
    if (!nav && who !== 'visitor' && q.split(/\s+/).length <= 4 && !/\?/.test(q) && !/^(what|why|how|when|who|which|is|are|do|does|can|should|explain|tell)\b/i.test(q) && !/\b(is|are|was|were|not|no|good|bad|bet|better|best|work|working)\b/i.test(q)) { const n3 = navIntent('open ' + q, navWho); if (n3) nav = n3; }   /* v1.9.32 "prime x now", "signal board" */
    const isDeep = !nav && (!!deep || urls.length > 0) || !nav && /\b(research|deep dive|investigate|full report|in[- ]depth|find out (everything|all)|compare .{3,40} (vs|versus|and) )\b/i.test(q);
    if (AT) sysX += '\n\nATTACHMENT: the user sent ' + (AT.kind === 'img' ? 'a picture' : AT.kind === 'pdf' ? 'a PDF' : AT.kind === 'audio' ? 'a voice note' : 'a text file') + '. Look at it carefully and answer about it. Describe only what is really in it — never invent numbers, names or prices that are not visible/written. If it is unreadable, say so.';
    let pagesOk = false;
    if (urls.length) {   // 🔗 read the links they sent
      const pages = await Promise.all(urls.map(u => readUrl(u).catch(e => ({ u, err: e.message }))));
      const ok = pages.filter(p => p.text), bad = pages.filter(p => p.err);
      pagesOk = ok.length > 0;
      if (ok.length) { sysX += '\n\nWEB PAGES THE USER SENT (read just now — answer from these):\n' + ok.map(p => '### ' + p.t + ' (' + p.u + ')\n' + p.text.slice(0, ok.length > 1 ? 4500 : 8000)).join('\n\n'); src.push(...ok.map(p => ({ t: p.t, u: p.u }))); }
      if (bad.length) sysX += '\n\nLINKS JOHN COULD NOT OPEN: ' + bad.map(p => p.u + ' (' + p.err + ')').join(', ') + ' — tell the user honestly (some sites block robots or need a login).';
    }
    if (isDeep) sysX += '\n\nRESEARCH MODE: the user wants real research, like a top research assistant. Look at it from several angles, then answer: 1) the direct answer in 1-2 lines, 2) the key facts as short bullet points with dates, 3) what it means for a trader / for the user (if relevant), 4) what is still uncertain. Facts only from Google Search / the pages / results given — never invent numbers, quotes or dates. About 200-450 words unless they ask for more. Plain words.';
    if (nav) sysX += '\n\nAPP ACTION — DONE BY THE APP RIGHT NOW: the app IS OPENING ' + nav.label + (nav.sym ? ' on ' + nav.sym : '') + ' for the user (your chat slides away and your words stay on their screen as a guide card). Start with ONE short line saying you opened it. Then GUIDE them like a patient human teacher standing beside them, looking at the same screen: what they are looking at, the 2-4 parts that matter most (use the real LIVE DATA if it has numbers for this section), and exactly what to tap or watch next. Short lines, plain words. End with one short question offering the next step. If this section is 🔒 locked for this user, say the owner must unlock it and stop.\nSCREEN GUIDE: ' + (SCREEN_GUIDE[nav.tab] || '');
    const think = isDeep ? 3072 : who !== 'visitor' && (HARD_Q.test(q) || q.length > 160) ? 1024 : nav ? 512 : 0;   // v1.9.30 deep thinking on harder questions
    if (!nav && (isDeep || needWeb(q)) && !(AT && AT.kind !== 'text') && !(pagesOk && !deep)) {   // 🌍 outside info: Google Search first, else free headlines put into John's notes
      const WEBRULE = '\n\nINTERNET: for questions about the outside world (news, economy, people, other markets, exchange rates) you may use Google Search / the INTERNET RESULTS below and say where it came from in a few words (e.g. "Vanguard says…"). Prime\'s own signals, plans, money flow and results still come ONLY from LIVE DATA. If the internet results don\'t answer it, say so honestly. NEVER write a number (rate, price, score) that is not written in the results; if the exact figure is missing, say you could not find it and name the source to check.';
      if (prov() === 'gemini') { try { out = await geminiWeb(sysX + WEBRULE, msgs, isDeep); } catch (e) { log('John web search (Google) failed: ' + e.message); } }
      if (!out && isDeep) {   // free research fallback: news headlines with links + Wikipedia intros
        const qq = q.replace(/https?:\/\/\S+/g, ' ').replace(/\b(john|please|can you|abeg|research|deep dive|investigate|full report|in[- ]depth|about|on the internet)\b/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
        if (qq.length > 2) { const [nw, wk] = await Promise.all([newsLinks(qq).catch(() => []), wikiIntro(qq).catch(() => [])]);
          if (nw.length || wk.length) { sysX += WEBRULE + '\n\nINTERNET RESULTS (searched just now):\n' + (nw.length ? 'NEWS (Google News, newest first):\n' + nw.map(x => '- ' + x.t + (x.d ? ' (' + x.d + ')' : '')).join('\n') : '') + (wk.length ? '\n\n' + wk.map(x => '### ' + x.t + '\n' + x.text).join('\n\n') : ''); src.push(...wk.map(x => ({ t: x.t, u: x.u })), ...nw.slice(0, 5).map(x => ({ t: x.t, u: x.u }))); } }
      } else if (!out) { const sn = await webSnips(q).catch(() => ''); if (sn) sysX += WEBRULE + '\n\nINTERNET RESULTS (searched just now):\n' + sn.slice(0, 2500); }
    }
    const plain = msgs.map(m => ({ role: m.role, content: m.content })), oaiMsgs = msgs.map(m => ({ role: m.role, content: m.oai || m.content }));
    if (!out && prov()) { try { out = await (prov() === 'gemini' ? gemini(sysX, msgs, isDeep ? 2400 : nav ? 1000 : 800, undefined, think) : AT && AT.kind === 'img' ? Promise.reject(new Error('Groq cannot see pictures')) : groq(sysX, plain)); } catch (e) { e1 = e; log('John AI key brain failed: ' + e.message); } }
    if (!out && AT && AT.kind !== 'text' && AT.kind !== 'img') { last[uid] = 0; return { code: 503, body: { error: 'John could not read that file right now (Google is busy or today\'s free limit is used). Try again in a minute.' } }; }
    if (!out) { try { out = await freeQueued(sysX, oaiMsgs).catch(e => { if (/empty/.test(e.message)) return freeQueued(sysX, oaiMsgs); throw e; }); } catch (e) { D.err = (e1 ? e1.message + ' · ' : '') + 'backup: ' + e.message.slice(0, 120); keep(); log('John AI free brain failed: ' + e.message); last[uid] = 0;
      return { code: 503, body: { lang: sw || undefined, error: 'John is busy answering others — please try again in a minute.' + (who === 'owner' && !prov() ? ' (Tip: add your free Gemini key in ⚙ to make John fast for everyone.)' : '') } }; } }
    let a = String(out.text), newLang = sw || '';
    let newMem; const mt = /\[\[\s*MEM\s*:\s*([^\]]{1,400})\]\]/i.exec(a); if (mt) { newMem = mt[1].replace(/\b(password|passcode|pin|api key|card)\b.*$/i, '').trim().slice(0, 300); a = a.replace(mt[0], '').trim(); }
    a = a.replace(/\[\[\s*MEM[^\]]*\]\]/gi, '').trim();
    const tag = /\[\[\s*LANG\s*:\s*([^\]]{1,40})\]\]/i.exec(a); if (tag) { newLang = cleanLang(tag[1]) || newLang; a = a.replace(tag[0], '').trim(); }
    a = a.replace(/\[\[\s*LANG[^\]]*\]\]/gi, '').trim();
    a = deFill(a.replace(/\uFFFD+/g, '-'));   // v1.9.30 no garbled characters · v1.9.35 no canned openers
    let go; { const TABS = ['home', 'd98', 'c98', 'm98', 'signal', 'plus', 'forming', 'reversal', 'flow', 'chart', 'news', 'stats', 'guides', 'edge', 'isd', 'gs', 'keys', 'agents', 'more'].concat(who === 'owner' ? ['owner', 'goat'] : navWho === 'viewer' ? ['goat'] : []);   // v1.9.29 John opens sections
      const ot = /\[\[\s*OPEN\s*:\s*([a-z]{2,12})\s*\]\]/i.exec(a), mk = /\[\[\s*MKT\s*:\s*([A-Za-z0-9]{3,8})\s*\]\]/i.exec(a);
      const tb = ot && TABS.includes(ot[1].toLowerCase()) ? ot[1].toLowerCase() : null, sy = mk ? mk[1].toUpperCase() : null;
      if (who !== 'visitor' && (tb || sy) && NAV_VERB.test(q)) go = { tab: tb || 'chart', sym: sy || undefined };   /* v1.9.31 only when they asked */
      if (!nav && !go) { const CLAIM = /[^.!?\n]*(?:\b(?:let me (?:open|pull|bring|show|take|load|switch)|i'?m (?:opening|pulling|bringing|taking you|loading|switching)|i am (?:opening|pulling|bringing|taking you|loading)|i'?ll (?:open|pull|bring|take you|load|switch)|i will (?:open|pull|bring|take you|load)|i'?ve (?:opened|pulled|brought|loaded|switched)|i have (?:opened|pulled|brought|loaded)|i'?ve got (?:the|your) [^.!?\n]{0,30} (?:open|up)|got (?:it|that) open)|(?:^|\s)(?:opening|pulling up|bringing up|loading) (?:the|your|it|that|up)\b)[^.!?\n]*[.!?]*/gim;
        const n4 = a.replace(CLAIM, ' ') !== a ? navIntent('open ' + q, navWho) : null; if (n4) { go = { tab: n4.tab, sym: n4.sym, label: n4.label }; }   /* v1.9.32 he said he'd open the screen the user named → really open it */
        const a0 = a; if (!n4) a = a.replace(CLAIM, ' ').replace(/[ \t]{2,}/g, ' ').replace(/^\s*[,.;]\s*/, '').trim();   /* v1.9.31 never claim an opening that did not happen */
        if (a !== a0) a = (a.length > 3 ? a + ' ' : (who === 'owner' ? "I'm here, Boss. " : "I'm here. ")) + 'Which screen do you want me to open? Say e.g. "open Signals", "open Gap Sniper", "show me the gold chart".'; }
      if (nav) { a = a.replace(/[^.!?\n]*\b(which (screen|one|section|page|tab)|what (screen|section|page) (do|would) you|just let me know|i can'?t open|i cannot open|unable to open|not able to open)\b[^.!?\n]*[.!?]*/gi, ' ').replace(/[ \t]{2,}/g, ' ').trim();   /* v1.9.31 the app opened it: no "which screen?" */
        if (!/\b(open(ed|ing)?|pull(ed|ing) up|here (it is|you go)|done)\b/i.test(a.slice(0, 140))) a = '✅ Opened ' + nav.label + (nav.sym ? ' · ' + nav.sym : '') + '. ' + a; }
      if (nav && a.length < 220 && SCREEN_GUIDE[nav.tab]) a += '\n\n👀 What you\'re looking at: ' + SCREEN_GUIDE[nav.tab].replace(/^[A-Z ]+:\s*/, '');   // never a thin guide
      if (nav) go = { tab: nav.tab, sym: nav.sym || (go && go.sym) || undefined, label: nav.label };   // v1.9.30 the server decides: opens every time
      a = a.replace(/\[\[\s*(OPEN|MKT)[^\]]*\]\]/gi, '').trim(); } const SRC = (out.src && out.src.length ? out.src : src).filter(x => x && x.t).slice(0, 8); if (SRC.length && !voice && !srcUI && !/source|according|says/i.test(a.slice(-160))) a += '\n\n🌍 Sources: ' + SRC.map(x => x.t).join(' · '); out.text = a;
    D.dev[uid] = used + 1; D.n++; if (AT) D.att[uid] = (D.att[uid] || 0) + 1; if (who === 'visitor') D.nV++; D.brain = out.brain; if (!e1) D.err = ''; else D.err = e1.message.slice(0, 160); keep();
    return { code: 200, body: { a: out.text.slice(0, isDeep ? 9000 : 4000), src: SRC.length && !voice ? SRC : undefined, deep: isDeep || undefined, lang: newLang || undefined, mem: newMem, go, left: who === 'owner' ? null : lim - used - 1, brain: who === 'owner' ? out.brain : undefined } };
  }

  // ── v1.6.9c 🔊 John's MAN voice from Google (Gemini TTS on the owner's free key) → WAV for the phone. Falls back to the phone voice on any error.
  const MALE_V = ['Charon', 'Orus', 'Fenrir', 'Algenib', 'Iapetus', 'Alnilam', 'Enceladus'], FEMALE_V = 'Kore';
  const TTS_LIM = { owner: 1e9, member: 60, visitor: 0 }, vCache = new Map();
  function wav(pcm, rateIn) {   // 16-bit mono PCM → downsample to 12 kHz (small for phones on data) → WAV
    const step = rateIn / 12000, n = Math.floor(pcm.length / 2 / step), out = Buffer.alloc(44 + n * 2);
    for (let i = 0; i < n; i++) { const j = Math.floor(i * step) * 2; out.writeInt16LE(j + 1 < pcm.length ? pcm.readInt16LE(j) : 0, 44 + i * 2); }
    out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVE', 8); out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
    out.writeUInt32LE(12000, 24); out.writeUInt32LE(24000, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(n * 2, 40); return out;
  }
  async function tts({ who, uid, text, lang, sex }) {
    if (prov() !== 'gemini') return { code: 409, body: { error: 'nokey' } };
    if (Date.now() < (D.vCool || 0)) return { code: 429, body: { error: 'google voice limit — resets about 9am Nigeria time' } };
    roll(Date.now()); const lim = TTS_LIM[who] || 0, used = D.vday[uid] || 0;
    if (used >= lim) return { code: 429, body: { error: 'voice limit' } };
    let say = String(text || '').replace(/\[\[[^\]]*\]\]/g, '').replace(/\*\*|__|[*_#`>]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s*\n\s*[-•]\s*/g, '. ').replace(/[\u2010-\u2013]/g, '-').replace(/\s+/g, ' ').trim(); let say2 = say.slice(0, 900); if (say.length > 900) { const k = Math.max(say2.lastIndexOf('. '), say2.lastIndexOf('? '), say2.lastIndexOf('! ')); if (k > 300) say2 = say2.slice(0, k + 1); }
    say = say2;
    if (!say) return { code: 400, body: { error: 'empty' } };
    const voice = sex === 'f' ? FEMALE_V : (MALE_V.includes(D.voice) ? D.voice : 'Charon'), ck = voice + '|' + say;
    if (vCache.has(ck)) return { code: 200, body: { wav: vCache.get(ck), voice } };
    let err;
    for (const model of [D.vModel, 'gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts'].filter((x, i, a) => x && a.indexOf(x) === i)) {
      try {
        const base = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, body = { contents: [{ role: 'user', parts: [{ text: say }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } };
        let j; try { j = D.qp ? await postJSON(base + '?key=' + encodeURIComponent(D.key), body, {}, 45000) : await postJSON(base, body, { 'x-goog-api-key': D.key }, 45000); }
        catch (e) { if (!/HTTP 401/.test(e.message)) throw e; j = await postJSON(D.qp ? base : base + '?key=' + encodeURIComponent(D.key), body, D.qp ? { 'x-goog-api-key': D.key } : {}, 45000); D.qp = !D.qp; }
        const part = ((((j.candidates || [])[0] || {}).content || {}).parts || []).find(x => x.inlineData && /audio/.test(x.inlineData.mimeType || ''));
        if (!part) throw new Error('no audio');
        const mt = part.inlineData.mimeType, raw = Buffer.from(part.inlineData.data, 'base64');
        const out = /wav/i.test(mt) ? raw : wav(raw, +((/rate=(\d+)/.exec(mt) || [])[1] || 24000));
        const b64 = out.toString('base64'); vCache.set(ck, b64); if (vCache.size > 6) vCache.delete(vCache.keys().next().value);
        D.vday[uid] = used + 1; D.vModel = model; D.vErr = ''; keep();
        return { code: 200, body: { wav: b64, voice, left: who === 'owner' ? null : lim - used - 1 } };
      } catch (e) { err = e; if (/HTTP (400|401|403)/.test(e.message) && !/not found|not supported|modalit/i.test(e.message)) break; }
    }
    D.vErr = String(err && err.message || err).slice(0, 160); if (/HTTP 429|quota/i.test(D.vErr)) { const n = new Date(), r = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 8, 5); D.vCool = r > Date.now() ? r : r + 864e5; D.vErr = 'Google\'s free voice limit is used up for today (resets about 9am Nigeria time). John uses the phone voice meanwhile — app v1.4 = unlimited phone voice.'; } keep(); log('John voice (Google TTS) failed: ' + D.vErr);
    return { code: 503, body: { error: 'voice unavailable' } };
  }

  // v1.6.9g: short "thinking" clips in John's voice, made once and kept — played the moment you stop talking
  const FILL_TXT = [];   /* v1.9.35 no canned thinking lines */
  let FILL = load('johnfill.json', {}) || {}, fillBusy = null;
  async function fillers(sex) {
    const k = (sex === 'f' ? FEMALE_V : (MALE_V.includes(D.voice) ? D.voice : 'Charon'));
    return { voice: k, clips: [] };   /* v1.9.35 */
    if (Array.isArray(FILL[k]) && FILL[k].length >= 3) return { voice: k, clips: FILL[k] };
    if (prov() !== 'gemini') return { voice: k, clips: [] };
    if (!fillBusy) fillBusy = (async () => { const out = []; for (const x of FILL_TXT) { const r = await tts({ who: 'owner', uid: 'fill', text: x, sex }).catch(() => null); if (r && r.code === 200) out.push(r.body.wav); else break; } if (out.length >= 3) { FILL[k] = out; save('johnfill.json', FILL); } return out; })().finally(() => { fillBusy = null; });
    return { voice: k, clips: await fillBusy };
  }

  function ownerView() { roll(Date.now()); return { on: D.on, voice: D.voice, voices: MALE_V, vErr: D.vErr, vModel: D.vModel, hasKey: !!D.key, prov: prov() || 'free', sales: D.sales, today: D.n, todayVisitors: D.nV, lastBrain: D.brain, lastErr: D.err, models: ML.list, modelErr: D.mErr, webToday: D.nWeb || 0, limits: { member: LIM.member, visitor: LIM.visitor } }; }
  async function ownerSet(b) {
    if (typeof b.on === 'boolean') D.on = b.on;
    let note = '';
    if (typeof b.key === 'string') { const k = b.key.replace(/\s+/g, '').replace(/^['"]|['"]$/g, ''); if (k && !/^(AIza[\w-]{20,}|AQ\.[\w.\-]{20,}|gsk_\w{20,})$/.test(k)) return { code: 400, body: { error: 'That doesn\'t look like a Gemini key (starts with AQ. or AIza) or a Groq key (gsk_…). Copy it again with the copy icon.' } };
      if (k) {   // test the key once before saving it
        const old = D.key; D.key = k;
        try { await (prov() === 'gemini' ? gemini : groq)('Reply with the single word OK.', [{ role: 'user', content: 'Test' }]); note = '✅ Key works — John now uses it.'; }
        catch (e) { if (/HTTP 429/.test(e.message)) note = '⚠️ Key saved, but Google says today\'s free limit is used up — John uses the backup until it resets.'; else { D.key = old; return { code: 400, body: { error: 'Key did not work: ' + e.message.replace(/^HTTP \d+\s*/, '').slice(0, 140) } }; } }
      }
      D.key = k; D.err = ''; }
    if (typeof b.sales === 'string') D.sales = b.sales.slice(0, 1200);
    if (typeof b.voice === 'string' && MALE_V.includes(b.voice)) { D.voice = b.voice; vCache.clear(); }
    save('aibot.json', D); return { code: 200, body: { ok: true, note, ai: ownerView() } };
  }

  // v1.8 👆 PHONE CONTROL (like Siri): the phone sends the GOAL + a numbered list of what is on the screen → ONE next action back
  const ACT_OK = new Set(['tap', 'long', 'type', 'enter', 'scroll', 'swipe', 'open', 'back', 'home', 'notifications', 'quick', 'wait', 'ask', 'done', 'fail']);
  const SECRET_RX = /\b(password|passcode|pass code|pin|otp|one[- ]time|verification code|security code|cvv|cvc|card number|token)\b/i;
  function actSys(nm, owner, lang) {
    return `You are ${nm}, a voice assistant that CONTROLS the user's Android phone (like Siri) through accessibility. Each turn you get the GOAL, the steps already DONE SO FAR, and the CURRENT SCREEN as a numbered list: [n] Kind "text" (notes) @x,y.
Reply with ONLY ONE JSON object, nothing else:
{"a":"tap","i":n} = tap element n
{"a":"long","i":n} = long-press element n
{"a":"type","i":n,"text":"..."} = put text into TextBox n (replaces what is in it)
{"a":"enter"} = press the keyboard Enter / Search / Go key
{"a":"scroll","dir":"down"} or {"a":"scroll","dir":"up"}
{"a":"swipe","dir":"left"} or {"a":"swipe","dir":"right"}
{"a":"open","app":"WhatsApp"} = open an app by its name
{"a":"back"} {"a":"home"} {"a":"notifications"} {"a":"quick"} (quick settings: Wi-Fi, Bluetooth, torch, data, aeroplane mode)
{"a":"wait"} = the screen is still loading
{"a":"ask","say":"..."} = ask the user a yes/no question, then wait for the answer
{"a":"done","say":"..."} = goal finished; say the result in a few words
{"a":"fail","say":"..."} = cannot do it; say why in a few words
RULES:
1. ONE action per reply. Only use element numbers from THIS screen.
2. If the right app is not open, start with "open". WhatsApp message: open WhatsApp → tap the search icon → type the name → tap that chat → tap the message box → type the message → ASK → tap Send. SMS: open Messages the same way. Wi-Fi / Bluetooth / torch: "quick" then tap the tile.
3. ALWAYS "ask" ONCE right before the final tap that SENDS a message or email, POSTS, CALLS, PAYS, BUYS, TRANSFERS money, places / closes / changes a TRADE, DELETES something, or changes passwords / security. Say exactly what will happen, e.g. "Send 'I'm coming' to Mum on WhatsApp?". If DONE SO FAR contains "USER SAID YES", do that step now without asking again.
4. NEVER type passwords, PINs, OTP / verification codes, card numbers or CVV, and never log in for the user: reply fail and ask the user to type it.
5. If a step "DID NOT WORK", try another way (another element, scroll, back). Never repeat the same failing action more than twice.
6. As soon as the goal is reached (message shows as sent, setting is ON, the answer is on the screen), reply done. For "read / check" goals put the answer in "say" (max 40 words).
7. "say" is spoken aloud: short, natural, like a human assistant, in ${lang && lang !== 'Auto' ? lang : "the user's language (English if unsure)"}.${owner ? ' The user is the owner, Greg: you may call him Boss.' : ''}`;
  }
  async function act({ who, goal, screen, hist, step, lang, sex }) {
    const nm = sex === 'f' ? 'Jane' : 'John', g = String(goal || '').slice(0, 400).trim(), scr = String(screen || '').slice(0, 7500);
    if (!g) return { code: 400, body: { error: 'No goal' } };
    const H = (Array.isArray(hist) ? hist : []).slice(-25).map(x => String(x).slice(0, 200));
    const user = `GOAL: ${g}\n\nDONE SO FAR:\n${H.length ? H.join('\n') : '(nothing yet)'}\n\nSTEP ${(+step || 0) + 1} · CURRENT SCREEN:\n${scr}\n\nReply with ONE JSON object.`;
    const sys = actSys(nm, who === 'owner', lang), msgs = [{ role: 'user', content: user }];
    let out = null, e1;
    if (prov() === 'gemini') { try { out = await gemini(sys, msgs, 300, 0.2); } catch (e) { e1 = e; log('John phone-control brain (Gemini) failed: ' + e.message); } }
    else if (prov()) { try { out = await groq(sys, msgs); } catch (e) { e1 = e; } }
    if (!out) { try { out = await freeQueued(sys, msgs); } catch (e) { return { code: 503, body: { error: 'My brain is busy right now, so I stopped. Try again in a minute.' } }; } }
    let j = null; try { const m = /\{[\s\S]*\}/.exec(String(out.text).replace(/```(json)?/g, '')); j = m ? JSON.parse(m[0]) : null; } catch {}
    if (!j || !ACT_OK.has(j.a)) return { code: 200, body: { a: 'fail', say: 'I got confused on this screen. Please do it yourself this time.', brain: out.brain } };
    const r = { a: j.a, brain: out.brain };
    if (j.i != null && Number.isFinite(+j.i)) r.i = Math.max(-1, Math.min(400, Math.round(+j.i)));
    if (j.text != null) r.text = String(j.text).slice(0, 1500);
    if (j.app != null) r.app = String(j.app).slice(0, 60);
    if (j.dir != null) r.dir = /^(up|down|left|right)$/.test(j.dir) ? j.dir : 'down';
    if (j.say != null) r.say = String(j.say).replace(/[*_#`]/g, '').slice(0, 400);
    if (r.a === 'type') {   // never type secrets: look at the box it wants to type into
      const line = (scr.split('\n').find(x => x.startsWith('[' + r.i + '] ')) || '');
      if (SECRET_RX.test(line) || /(focused)/.test(line) && SECRET_RX.test(g)) return { code: 200, body: { a: 'fail', say: "I don't type passwords, PINs or codes. Please type that part yourself.", brain: out.brain } };
    }
    return { code: 200, body: r };
  }
  return { ask, act, tts, fillers, ownerView, ownerSet, readUrl, _D: D, _wav: wav, _privIp: privIp };
}
module.exports = { create };
