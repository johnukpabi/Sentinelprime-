# Anubis AUTO-HUNT backtest — 21 Dec 2026 (on LIVE 2.3.49 code, nothing deployed)
Script: prime/work/anubis_auto_bt.js (real ANB.weigh, guards ON, session rule, only ≥98% engines, 1 trade at a time per market,
TP1 before stop = win, spread included, Day uses the live 🔄 turn-EXIT). OANDA candles, 48 markets
(33 FX, gold, silver, platinum, palladium, WTI, Brent, gas, SPX, NAS, US30, UK100, DE30, JP225, BTC, ETH).

| Style | Period | Won | Stopped | Win % | Early EXIT (turn) | Finds/day |
|---|---|---|---|---|---|---|
| Scalp (A+B) | 88 days | 1276 | 38 | 97.1 | — | 15.0 |
| Day (A) | 362 days | 2073 | 3 | 99.9 | 496 (405 would have won anyway, 91 saved from the stop; avg cut 0.16× stop) | 7.1 |
| Swing (B) | 1086 days | 3199 | 21 | 99.3 | — | 3.0 |
| C King's Sight | live 29 Nov–21 Dec | 308 | 0 | 100 | — | ~13 |
Full breakdown: summary.txt. Raw per market: res_*.jsonl

## Is TP1-only profitable? (same trades, P&L in "stops": 1 = one full stop-loss)
TP1 averages 0.02× the stop (swing 0.008×). Win = +TP1 size, stop = −1 (+spread), Day turn-EXIT = actual cut.
| Style | Trades | Win % | TP1-only net | Half at TP1 + rest to TP2 (BE stop) | Markets in profit |
|---|---|---|---|---|---|
| Scalp (88 d) | 1314 | 97.1 | −11.6 | −21.8 | 19/48 |
| Day (362 d) | 2572 | 99.9 | −32.8 (496 turn-exits × −0.16 eat it) | −50.8 | 11/48 |
| Swing (1086 d) | 3220 | 99.3 | +6.1 | −3.8 | 30/48 |
| King's Sight (live 3 wks) | 308 | 100 | ≈ +6 (308 × 0.02) | — | — |

## Day exit-plan search (day_opt.py on 2572 real Day trades, split in two halves of the year)
Live plan (TP1 + turn-EXIT): −16.2 / −16.6 stops. Day stops sit ≈ 8+ ATR(15m) away; TP1 ≈ 0.02× stop.
Searched TP 0.05–1× stop / TP1, BE 0.03–0.3, turn-exit on/off, hold 4 h–100 h, stop ×1/0.75/0.5 → only 6 plans gain in both halves, all ≈ coin-flip (win 43–50 %, +0.00–0.03 stop/trade, drawdown 30–57 stops). No plan with win ≥ 90 % gains. No class/hour/side filter holds in both halves.
→ v2.3.50 build 5: Day auto-hunt OFF (HSTY = ['swing']). King's Sight + Swing keep hunting.

## Day UPGRADE search (21 Dec, after build 7 put Day back on)
Scripts: day_up.js (pullback refill from path data), day_up2.js (new 15m entry on real candles), /tmp/ab/up3.js.
- Day signal alone has no short-term direction edge (mean move at +1..+64 bars ≈ −0.07..−0.25 ATR; +1.2 ATR only by ~50 h).
- Pullback refill with close stop (day_up.js): only low-win (11–25 %) plans gain, drawdown 100+ R → rejected.
- DAY SNIPER (day_up2.js): same Day signal → wait ≥0.5 ATR pullback (within 48×15m) → 15m close breaks last 3-bar high/low →
  enter, stop 0.15 ATR past the pullback extreme, target 2R, hold up to 400 bars.
  non-FX (metals, oil, indices, crypto): H1 149 tr 38.9 % +25R dd13 | H2 177 tr 37.3 % +21R dd12  → +46R/yr (≈ +₦13.8M at ₦300k/R)
  FX: −41R / −55R → FX stays out.  R 1.0: 52 % win, +7/+6R. R 0.75: 58 %, +3/+5R. R 0.5: 64 %, loses.
  Neighbouring params also gain in both halves (robust). Win % can't go near 98 and still gain.

## DAY FVG PRO research (21 Dec) — dayfvg.js (+ /tmp/ab/fx1..fx4.js). Spread charged, Day = flat by 20:00 UTC.
- 15m, 48 markets, 1 yr: 211,918 setups (108,597 FVG with displacement ≥0.8 ATR · 103,321 iFVG = opposite FVG closed through with a body).
  Context tested: H1/H4/D1 trend (EMA), H4 slope, H1/H4/15m structure (BOS), liquidity sweep before the leg, discount/premium of
  prior day, prior-day high/low taken, displacement size, gap size, candle close quality, session hours, FVG vs iFVG.
  Plans: entry edge / CE, stop past leg / past zone, target 0.5R–2R or opposite liquidity, break-even.
  BEFORE spread every slice is 49–52 % at 1:1 (coin flip). After spread all lose. e.g. trend-aligned (H4+D1+H1 BOS)+sweep+session,
  1:1 → H1 −170R / H2 −44R; 2:1 → −84R / −11R.
- 1H, 3 yrs (Dec 2023–Dec 2026): 179,659 setups. No filter/plan gains in all 3 years (best: −14R, +151R, +231R).
- Anubis Day signal → first 15m FVG/iFVG retest in the same direction: all lose (1:1 −43R/−60R; FX worse; non-FX mixed).
- Conclusion: FVG/iFVG on their own carry no edge over spread on these 48 markets. Only robust Day gainer remains DAY SNIPER (non-FX, 2R, ~38 %).
