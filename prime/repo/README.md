# Sentinel FX Prime — by Greg Ballerz (GB_FX)

Private signal desk: 28 forex pairs + gold + silver, OANDA prices only, 4 strict agents
(① HTF Weekly/Daily/4H/1H · ② Structure: SMC + FVG/iFVG trend entries or cross-pair 1H stretch reversion · ③ Risk Guardian · ④ News Shield).

94% mode: TP1 = 0.08 × stop, whole trade closes at TP1, stop-loss locked.
2-year OANDA test with spread included: 1,491 trades, 94.0% wins, −4.7R (about break-even). A test, not a guarantee. Not financial advice.

Run: `node server.js` (Node 18+). Env: `OANDA_API_TOKEN`, `OANDA_ENV=practice`. Android app: `/download`.
