'use strict';
/* Separate AMUN-RA research catalogue. Definitions are structural only. None is
   an alert or a performance claim. Pattern version changes require a new study. */
const VERSION = 'AMUN_RA_CATALOG_V1';
const CATALOG = Object.freeze([
  { id: 'doji', version: 1, name: 'Doji', family: 'indecision', bias: 'neutral', bars: 1, conflict: 'neutral', precedence: 10, needs: 'ATR and completed decision bar', definition: 'real body at most 10 percent of range; range at least 0.45 ATR' },
  { id: 'hammer', version: 1, name: 'Hammer', family: 'reversal', bias: 'bullish', bars: 1, conflict: 'bullish-reversal', precedence: 50, needs: 'downtrend, ATR and completed decision bar', definition: 'lower wick at least twice body and 48 percent of range; upper wick limited; close in upper half' },
  { id: 'shooting-star', version: 1, name: 'Shooting star', family: 'reversal', bias: 'bearish', bars: 1, conflict: 'bearish-reversal', precedence: 50, needs: 'uptrend, ATR and completed decision bar', definition: 'upper wick at least twice body and 48 percent of range; lower wick limited; close in lower half' },
  { id: 'bullish-engulfing', version: 1, name: 'Bullish engulfing', family: 'reversal', bias: 'bullish', bars: 2, conflict: 'bullish-reversal', precedence: 70, needs: 'downtrend, ATR and two completed bars', definition: 'bullish real body covers prior bearish real body within 5 percent ATR tolerance' },
  { id: 'bearish-engulfing', version: 1, name: 'Bearish engulfing', family: 'reversal', bias: 'bearish', bars: 2, conflict: 'bearish-reversal', precedence: 70, needs: 'uptrend, ATR and two completed bars', definition: 'bearish real body covers prior bullish real body within 5 percent ATR tolerance' },
  { id: 'bullish-harami', version: 1, name: 'Bullish harami', family: 'reversal', bias: 'bullish', bars: 2, conflict: 'bullish-reversal', precedence: 40, needs: 'downtrend, ATR and two completed bars', definition: 'small bullish real body is inside a prior bearish real body' },
  { id: 'bearish-harami', version: 1, name: 'Bearish harami', family: 'reversal', bias: 'bearish', bars: 2, conflict: 'bearish-reversal', precedence: 40, needs: 'uptrend, ATR and two completed bars', definition: 'small bearish real body is inside a prior bullish real body' },
  { id: 'inside-bar', version: 1, name: 'Inside bar', family: 'compression', bias: 'neutral', bars: 2, conflict: 'neutral', precedence: 25, needs: 'ATR and two completed bars', definition: 'decision range lies within prior range using 5 percent ATR tolerance' },
  { id: 'outside-bar', version: 1, name: 'Outside bar', family: 'expansion', bias: 'contextual', bars: 2, conflict: 'neutral', precedence: 30, needs: 'ATR and two completed bars', definition: 'decision bar exceeds both extremes of prior bar using 5 percent ATR tolerance' },
  { id: 'tweezer-bottom', version: 1, name: 'Tweezer bottom', family: 'reversal', bias: 'bullish', bars: 2, conflict: 'bullish-reversal', precedence: 55, needs: 'downtrend, ATR and two completed bars', definition: 'two completed bars have low prices within 5 percent ATR; second bar bullish' },
  { id: 'tweezer-top', version: 1, name: 'Tweezer top', family: 'reversal', bias: 'bearish', bars: 2, conflict: 'bearish-reversal', precedence: 55, needs: 'uptrend, ATR and two completed bars', definition: 'two completed bars have high prices within 5 percent ATR; second bar bearish' },
  { id: 'morning-star', version: 1, name: 'Morning star', family: 'reversal', bias: 'bullish', bars: 3, conflict: 'bullish-reversal', precedence: 80, needs: 'downtrend, ATR and three completed bars', definition: 'bearish impulse, small middle body, bullish close beyond midpoint of first body' },
  { id: 'evening-star', version: 1, name: 'Evening star', family: 'reversal', bias: 'bearish', bars: 3, conflict: 'bearish-reversal', precedence: 80, needs: 'uptrend, ATR and three completed bars', definition: 'bullish impulse, small middle body, bearish close beyond midpoint of first body' },
  { id: 'three-white-soldiers', version: 1, name: 'Three white soldiers', family: 'continuation', bias: 'bullish', bars: 3, conflict: 'bullish-continuation', precedence: 75, needs: 'uptrend, ATR and three completed bars', definition: 'three consecutive strong bullish closes' },
  { id: 'three-black-crows', version: 1, name: 'Three black crows', family: 'continuation', bias: 'bearish', bars: 3, conflict: 'bearish-continuation', precedence: 75, needs: 'downtrend, ATR and three completed bars', definition: 'three consecutive strong bearish closes' },
  { id: 'bullish-marubozu', version: 1, name: 'Bullish marubozu', family: 'continuation', bias: 'bullish', bars: 1, conflict: 'bullish-continuation', precedence: 35, needs: 'ATR and completed decision bar', definition: 'body at least 82 percent of range and range at least 0.7 ATR' },
  { id: 'bearish-marubozu', version: 1, name: 'Bearish marubozu', family: 'continuation', bias: 'bearish', bars: 1, conflict: 'bearish-continuation', precedence: 35, needs: 'ATR and completed decision bar', definition: 'body at least 82 percent of range and range at least 0.7 ATR' }
]);
const byId = new Map(CATALOG.map(x => [x.id, x]));
function get(id) { const entry = byId.get(id); return entry ? { ...entry } : null; }
function all() { return CATALOG.map(x => ({ ...x })); }
module.exports = { VERSION, all, get };
