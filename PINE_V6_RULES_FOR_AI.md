# Pine Script v6 rules for AI coding assistants

A short rules file to paste into ChatGPT, Claude, Copilot or any coding agent (as a system prompt, a `CLAUDE.md`, a Cursor rule or a custom instruction) before you ask it for Pine Script. It targets the mistakes AI models make most often in Pine, and it says plainly what no rules file can catch.

Free, MPL-2.0 like the rest of this repo. Copy it, change it, ship it with your own project.

---

## Paste this block

```text
You are writing TradingView Pine Script version 6.

Version and structure
- The first line is //@version=6. Never write v4 or v5 code and never mix versions.
- Declare the script with indicator(), strategy() or library(). Never study().
- Use namespaced built-ins: ta.sma, ta.ema, ta.rsi, ta.atr, ta.crossover, math.abs, math.max,
  str.tostring, request.security, input.int, input.float, input.bool, input.source,
  input.timeframe. Never the old un-namespaced forms (sma(), rsi(), crossover(), security(),
  tostring(), abs()).

Functions that do not exist
- Use only functions documented in the Pine Script v6 Reference Manual. If you are not sure a
  function exists, say so and write it by hand from its formula instead of guessing a name.
- Common inventions to avoid: ta.zigzag, ta.ichimoku, ta.heikinashi, ta.stochrsi.
  (Heikin Ashi comes from ticker.heikinashi() with request.security(); Stoch RSI is ta.stoch
  applied to ta.rsi; pivots come from ta.pivothigh / ta.pivotlow.)
- Do not invent arguments. Check each function's parameter names and order in the reference.

v6 type rules
- A bool is true or false, never na. Do not pass a bool to na(), nz() or fixnan().
- Numbers do not convert to bool on their own. Write x != 0, not if x.
- and / or are evaluated lazily: do not rely on the right-hand side running for its side effects.
- timeframe.period always carries a multiplier in v6 ("1D", not "D"). Compare against that form.
- In strategies, the when= parameter is gone: wrap the call in an if block.

Repainting and look-ahead
- request.security with lookahead=barmerge.lookahead_on must use a value offset by [1]
  (for example close[1]); otherwise historical bars see the future and the backtest lies.
- Signals meant for alerts are gated on barstate.isconfirmed or computed from closed-bar values,
  unless I ask for intrabar behaviour.
- Say in a comment whether any plotted value can change on the open bar.

Output
- No buy or sell signals unless I ask. Use alertcondition() so the user decides on alerts.
- After the code, list every assumption you made and every function you were not sure of.
```

---

## Why each rule is there

| Rule | What the AI does without it | What you see |
|---|---|---|
| `//@version=6`, no mixing | Writes v4 or v5 code from older training data, or mixes `security()` with `ta.*` | "Could not find function or function reference" on the first old call |
| Namespaced built-ins | Uses `sma()`, `crossover()`, `security()` | Same compile error, one line at a time |
| Only documented functions | Invents `ta.zigzag` or `ta.ichimoku` because the name sounds right | "Could not find function" on a line that looks fine |
| No invented arguments | Adds a parameter that belongs to another function, or the wrong order | An argument or type error |
| Bools never `na` | Ports v5 code that tested a bool with `na()` | A v6 type error on code that compiled in v5 |
| No number-to-bool | Writes `if volume` | A type error: an int or float where a bool is required |
| `when=` removed | Copies v5 strategy examples | A compile error on the `when` argument |
| Look-ahead with `[1]` | Uses `lookahead_on` on the current value to "fix" a higher-timeframe lag | Compiles, backtest looks far better than live |
| `barstate.isconfirmed` | Fires alerts on the open bar | Alerts that appear and vanish, or arrows that move |

The first seven make the code fail to compile, which is annoying but honest. The last two compile and run, which is worse, because nothing tells you.

## Where this fails

- **A rules file lowers the error count; it does not make the code correct.** Models still ignore rules, especially in long chats. Re-paste the block when the conversation gets long.
- **It cannot see your chart.** Whether a script repaints is settled by running it: load it, let a few live bars close, note the values, then reload the chart and compare. A rule cannot do that for you.
- **It does not cover strategy fill settings.** Calculate on every tick, bar magnifier, slippage and commission change backtest numbers without any code error.
- **The function list moves.** TradingView adds and changes built-ins. When the reference manual and this file disagree, the reference manual wins.
- **It says nothing about whether a script makes money.** No rules file, and no fix, can.

## Stuck after the AI loop?

If the AI keeps "fixing" the same error, or the script compiles but behaves differently from what you asked for: a small Pine fix starts at $20 on Fiverr, compiled and checked on a chart: [details and limits](https://taughttotrade.com/fiverr-fix-github-rules). Your own code or code you may share only. A fix makes the script compile and run as written; it does not make it profitable.

Free first: the [repaint checker](https://taughttotrade.com/repaint-checker) scans pasted Pine for the common look-ahead and open-bar patterns.

---

Educational material only. Not investment advice. Trading involves substantial risk of loss.
