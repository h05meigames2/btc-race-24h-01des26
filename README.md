# EMA Trend Rider — btc-race-24h-20261201-1800

[![make.fun](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/h05meigames2/btc-race-24h-01des26/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/h05meigames2/btc-race-24h-01des26/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800)

Entry for the [make.fun bounty btc-race-24h-20261201-1800](https://make.fun/bounty/btc-race-24h-20261201-1800) — race a BTC trading bot live for 24 hours. Built with Muse.

## Strategy

Long-only trend follower on CBBTC/USDC 1-minute bars, starting from $1,000 of paper money:

- **Entry:** EMA-20 above EMA-60, close above EMA-20, and EMA-20 still rising — a confirmed short-term uptrend. The 20/60 pair is a standard short-term trend length, not fitted to one window: in local tuning every trailing stop from 2.0% to 3.0% graded within a dollar of each other, and 2.5% sits in the middle of that plateau.
- **Exit:** a 2.5% trailing stop below the highest close since entry. No exit on an EMA cross alone: crossing out on every EMA wiggle chopped the position to pieces in local testing, while the trailing stop alone kept the ride and capped the loss at 2.5%.
- **Risk:** one asset, one full-size position at most (capped by `max_weight_bps`), no shorts, no leverage, no new entries in the final 60 bars, and a 5-bar cooldown after a trailing-stop exit so it never re-buys straight into the same falling move.

All arithmetic is exact integer math (bigint EMAs, no floats, no wall clock, no randomness), so the two graded executions agree byte for byte.

## Local grade (dev window, 1,440 bars)

```
net PnL   +35.75 USDC
trades    1 round trip, win rate 1.00
max drawdown 1.94%
fees      0.81 USDC
```

Command used:

```sh
node cli/makefun.mjs grade-local --kit . --bot <this repo> --driver process
```

## Layout

- `main.ts` — the bot (entrypoint, run as `node /bot/main.ts`)
- `vendor/makefun-bars.ts` — byte-identical copy of the kit's SDK shim
- `LICENSE` — MIT

## Referral

Built for the make.fun bounty linked above. My referral code: `77v1ce78`.
