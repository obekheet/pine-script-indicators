# Taught to Trade: open-source Pine Script indicators

Pine Script v6 source for every indicator Taught to Trade has published on TradingView. All of them are already open source there. This repo keeps the code in one place you can read, diff and fork.

> **Your own Pine script won't compile?** The first 3 accepted scripts get a working v6 version free, in return for one honest line of review: [open a free-fix issue](https://github.com/obekheet/pine-script-indicators/issues/new?template=free-fix.yml) (until Dec 31; code you wrote or may share; the code becomes public on the issue). A fix makes the script compile and run as written; it does not make it profitable.

What they have in common:

- **No buy or sell signals.** Markers are neutral. Alerts use `alertcondition()`, so you decide whether to create one and what it means.
- **They count instead of asserting.** Where a popular indicator says "trust this", these show how often it held on your own chart: flips that were undone, levels price came back to, how many trades a result rests on.
- **Each one says where it fails.** The same section is in every TradingView description.

> **Pine Editor showing an error?** [PINE_ERRORS.md](PINE_ERRORS.md) explains the common compile and runtime messages ("end of line without line continuation", "undeclared identifier", "cannot use plot in local scope", max_bars_back and more) and the usual fix.

> **Moving a v5 script to v6?** [scripts/v6-migration-traps.pine](scripts/v6-migration-traps.pine) shows three changes that break or quietly change old code (lazy and/or, bools that can no longer be na, the removed `when=`), counted on your own chart. Where it fails: three changes only, not the whole migration.

> **Writing Pine with ChatGPT, Claude or Copilot?** [PINE_V6_RULES_FOR_AI.md](PINE_V6_RULES_FOR_AI.md) is a free rules block to paste into your assistant: v6 only, no invented functions, no look-ahead, plus what no rules file can catch.

## The scripts

| Script | What it shows | TradingView | Explained |
|---|---|---|---|
| Parameter Fragility | Takes the moving-average length you use, builds four neighbours around it (16 / 18 / 20 / 22 / 24 by default) and shows how often all five agree on whether the close is above or below the average, shading the bars where they disagree. A quick check of whether a setting is robust or fitted. | [script](https://www.tradingview.com/script/kgGuUAzm-Taught-to-Trade-Parameter-Fragility/) | |
| Market Structure Map | Confirmed swing highs and lows labelled HH / LH / HL / LL, the last swing levels drawn, and a count of how often a close beyond a swing level was still beyond it N bars later, beside the same count for plain rolling-range breaks as a control. | [script](https://www.tradingview.com/script/9jN0gslD-Taught-to-Trade-Market-Structure-Map/) | |
| Range Filter Audit | The Range Filter rebuilt from scratch: the price that would turn the filter drawn on the chart, closed-bar vs open-bar turns, a Twin Range Filter preset, and a count of turns reversed within a few bars. | [script](https://www.tradingview.com/script/qGydpugy-Taught-to-Trade-Range-Filter-Audit/) | [Range Filter, from its source](https://taughttotrade.com/range-filter) |
| ATR Trailing Stop with Flip Audit | An ATR trailing stop with its stop line drawn, flips confirmed only at the bar close, and a count of flips undone within a few bars. Rebuilds the stop rule behind UT Bot Alerts from scratch. | [script](https://www.tradingview.com/script/9U7ccJIN-Taught-to-Trade-ATR-Trailing-Stop-with-Flip-Audit/) | [UT Bot Alerts, from its source](https://taughttotrade.com/ut-bot-alerts) |
| WaveTrend Audit | LazyBear's WaveTrend oscillator rewritten from scratch. Crosses marked on closed bars only, plus a panel counting how often the line sits beyond each level and how often the lines cross. | [script](https://www.tradingview.com/script/phF1Cmji-Taught-to-Trade-WaveTrend-Audit/) | [WaveTrend, from its source](https://taughttotrade.com/wavetrend) |
| Sample Size Panel | Enter a trade count and the rate that worked; it shows the range the true rate plausibly sits in (Wilson interval) and whether that range can be told apart from 50 percent. | [script](https://www.tradingview.com/script/qZkLfGBu-Taught-to-Trade-Sample-Size-Panel/) | |
| Support & Resistance Touch Count | Zones from swing pivots, how often price returns to them, and the same count for plain round-number levels as a control. | [script](https://www.tradingview.com/script/efF8TXKb-Taught-to-Trade-Support-Resistance-Touch-Count/) | |
| Swing Ratio Grid | A retracement grid that names the swing it measured and the ratio set it used, with an arbitrary 0.4 / 0.5 / 0.6 control grid beside it. | [script](https://www.tradingview.com/script/hqiGJ2ZQ-Taught-to-Trade-Swing-Ratio-Grid/) | |
| Session Range & Value Area Map | The previous session's value area and point of control, and the current session's opening range. | [script](https://www.tradingview.com/script/10y0liJB-Taught-to-Trade-Session-Range-Value-Area-Map/) | |
| Cost Hurdle | How much a strategy must earn per trade before fees and slippage are covered. | [script](https://www.tradingview.com/script/yfw8wzma-Taught-to-Trade-Cost-Hurdle/) | |
| Regime Tercile Dashboard | Splits history into three volatility regimes so you can see which one a result came from. | [script](https://www.tradingview.com/script/dsPXgFSZ-Taught-to-Trade-Regime-Tercile-Dashboard/) | |
| Backtest Integrity Scanner | Flags the structural problems that make a backtest read better than it should. | [script](https://www.tradingview.com/script/8ffRco5z-Taught-to-Trade-Backtest-Integrity-Scanner/) | [Is TradingView backtesting accurate?](https://taughttotrade.com/tradingview-backtest-accuracy) |
| Volatility Scanner (ATR%) | Ranks a watchlist by daily range as a percent of price. | [script](https://www.tradingview.com/script/oSkPJDdQ-Taught-to-Trade-Volatility-Scanner-ATR/) | |
| Configurable Stochastics | A stochastic with selectable SMA, EMA, WMA or HMA smoothing. | [script](https://www.tradingview.com/script/EikJr97k-Taught-to-Trade-Configurable-Stochastics/) | |

## Tools for script sellers

- [`tools/tradingview-access-bridge`](tools/tradingview-access-bridge/): a Cloudflare Worker that grants and removes access to your public invite-only scripts from Gumroad pings, through TradingView's official Access API. Offline tests only so far; read its "Where it fails".

## Using one

Either open the TradingView link and add it to your chart, or paste the `.pine` file into the Pine Editor, save it, and press "Add to chart". Each file here is the source of the live TradingView publication.

## Credit for the rebuilds

Three scripts rebuild popular community indicators. No code was copied from any of them: the method was reimplemented from its published maths, and the script header and TradingView description credit the original authors.

- **ATR Trailing Stop with Flip Audit:** the stop rule popularised by *UT Bot Alerts* by QuantNomad, built on *UT Bot* by Yo_adriiiiaan, who credits HPotter.
- **WaveTrend Audit:** the *WaveTrend Oscillator* by LazyBear (2014).
- **Range Filter Audit:** the *Range Filter* method by DonovanWall, as used in guikroth's 5min variant, VuManChu Swing Free (Jazal) and colinmck's Twin Range Filter.

## Where this fails

These are measuring tools. A count on one chart is one sample, and history loaded on a different symbol, timeframe or date range gives different numbers. Nothing here tests whether a trade works, and a past frequency says nothing certain about the next bar.

## More

Plain-language teardowns of popular TradingView indicators, read from their source code, plus a free repaint checker: [taughttotrade.com](https://taughttotrade.com)

If your own script compiles but behaves differently live, or changes after a reload, the [Pine Script Audit](https://taughttotrade.com/audit) reads it line by line and gives the chart test for each finding (paid, from $49; an AI model does the reading). Free first: the [repaint checker](https://taughttotrade.com/repaint-checker).

## Licence

[Mozilla Public License 2.0](LICENSE).

Educational tools only. Not investment advice. Trading involves substantial risk of loss.
