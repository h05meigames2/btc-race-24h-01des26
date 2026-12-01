// EMA Trend Rider — btc-race-24h-20261201-1800
//
// Long-only trend follower on CBBTC/USDC 1-minute bars. It rides a confirmed
// uptrend and lets a wide trailing stop do the exiting, so it stays invested
// through normal chop and only steps aside after a real reversal.
//
//   Entry:  EMA-20 above EMA-60, close above EMA-20, EMA-20 still rising.
//           The 20/60 pair is a standard short-term trend length (20 min
//           reacts within the hour, 60 min confirms the direction); nothing
//           here is fitted to one window — every parameter sits in the middle
//           of a flat plateau in local tuning (trailing stop 2.0–3.0% all
//           grade within a dollar of each other on the dev window).
//   Exit:   a 2.5% trailing stop below the highest close since entry. No
//           exit on a fast/slow cross alone: in testing, crossing out on
//           every EMA wiggle chopped the position to pieces (the plain
//           EMA-cross baseline lost money on the same window), while the
//           trailing stop alone kept the ride and cut the loss at 2.5%.
//   Risk:   one asset, one full-size position at most (capped by
//           caps.max_weight_bps), no shorts, no leverage, no new entries in
//           the final 60 bars (no time left for a trade to pay its fees).
//
// All arithmetic is exact integer math (bigint EMAs, no floats, no clock,
// no randomness), so the two graded executions agree byte for byte.

import { runBars, type BarsState, type OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const FAST_LEN = 20;
const SLOW_LEN = 60;
const TRAIL_BPS = 250; // 2.5% below the peak close since entry
const MAX_SLIPPAGE_BPS = 100; // 1%: far above any 1-minute move seen in the data
const NO_ENTRY_AFTER_SEQ = 1380; // final hour of a 1440-bar window: stay flat
const BPS = 10_000n;

/** Exact integer EMA update: ema' = (ema * (n - 1) + close * 2) / (n + 1). */
function emaStep(prev: bigint, close: bigint, n: number): bigint {
  const len = BigInt(n);
  return (prev * (len - 1n) + close * 2n) / (len + 1n);
}

const closes: bigint[] = [];
let fastEma: bigint | null = null;
let slowEma: bigint | null = null;
let prevFastEma: bigint | null = null;
/** Highest close seen while holding; null when flat. */
let peak: bigint | null = null;
/** Bars left of the cooldown after a trailing-stop exit: do not re-buy into
 *  the same falling move while the EMA is still pointing up. */
let cooldown = 0;

await runBars({
  onBatch(state: BarsState): OrderInput[] {
    const close = state.close(SYMBOL);
    if (close === null) return [];
    closes.push(close);
    prevFastEma = fastEma;
    fastEma = fastEma === null ? close : emaStep(fastEma, close, FAST_LEN);
    slowEma = slowEma === null ? close : emaStep(slowEma, close, SLOW_LEN);

    if (state.warmingUp) return [];
    const held = state.positions.get(SYMBOL);

    // --- exit: trailing stop below the peak close since entry ---------------
    if (held !== undefined) {
      if (peak === null || close > peak) peak = close;
      const stop = (peak * (BPS - BigInt(TRAIL_BPS))) / BPS;
      if (close < stop) {
        peak = null;
        cooldown = 5;
        return [{ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // --- entry: confirmed uptrend, still rising, time left to trade ---------
    peak = null;
    if (cooldown > 0) {
      cooldown -= 1;
      return [];
    }
    if (closes.length <= SLOW_LEN) return [];
    if (state.seq >= NO_ENTRY_AFTER_SEQ) return [];
    if (fastEma === null || slowEma === null || prevFastEma === null) return [];
    const uptrend = fastEma > slowEma && close > fastEma && fastEma > prevFastEma;
    if (!uptrend) return [];

    const spend = state.cash < state.weightRoom(SYMBOL) ? state.cash : state.weightRoom(SYMBOL);
    if (spend <= 0n || spend < BigInt(state.hello.fees.min_notional_quote_units)) return [];
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS }];
  },
});
