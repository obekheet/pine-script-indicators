# Pine Script errors: what the common messages mean and how to fix them

The compile and runtime messages people hit most in TradingView's Pine Editor, in plain words, with the usual fix. Written for Pine v5 and v6. Free; copy what helps.

> **Still stuck after this?** The first 3 accepted scripts are fixed free for one honest line of review: [open a free-fix issue](https://github.com/obekheet/pine-script-indicators/issues/new?template=free-fix.yml) (until Dec 31; the code becomes public on the issue). Otherwise it can be fixed or moved to v6 for you from $20 on Fiverr: [details and limits](https://taughttotrade.com/fiverr-fix-github-errors). Code you wrote or may share only; an AI model drafts each fix and it is compiled before delivery.

## First, three things that solve most of it

1. **Read the line number, then the line above it.** The editor reports where it gave up, which is often one line after the mistake. An unclosed bracket on line 12 is reported on line 13.
2. **Check the version line.** The first line should be `//@version=6` (or 5). Code written for one version pasted under another version's line causes half of the errors below. The editor's menu has a converter for older versions; it rewrites what it can and leaves comments where it cannot.
3. **Paste the error and the line into an AI chat**, with the version line. For a compile error this usually works, at no cost. If you write Pine with an assistant, [PINE_V6_RULES_FOR_AI.md](PINE_V6_RULES_FOR_AI.md) prevents many of these in the first place.

## Syntax error at input 'end of line without line continuation'

The parser reached the end of a line and was still expecting more.

- **An unclosed bracket.** Count `(` and `)` on the reported line and the one before. A missing `)` on a long `plot()` or `input()` call is the most common cause.
- **A continued line that is not indented, or indented by a multiple of four spaces.** A long expression may continue on the next line, but the continuation must be indented, and not by 4 or 8 spaces (those mean "a block inside an if or function"). Two spaces or a tab works.
- **A block body that is not indented.** Lines under `if`, `for`, `while` or `f(x) =>` need four spaces or a tab. Mixed tabs and spaces from a copied script look right and compile wrong: reindent and try again.

## Mismatched input 'X' expecting 'end of line without line continuation'

The same family: the parser found `X` where it expected the line to end.

- `X` is `)` or `]`: one closing bracket too many.
- `X` is `=`: you probably meant `:=` (reassigning an existing variable) or `==` (a comparison).
- `X` is `else`: the `else` is not aligned with its `if`, or the body between them is indented wrongly.

## Undeclared identifier 'X'

The script uses a name it has never seen defined.

- **Typo or case.** Pine is case sensitive: `Close` is not `close`.
- **Namespace (v4 code under a v5/v6 line).** `sma()` is `ta.sma()`, `rsi()` is `ta.rsi()`, `sum()` is `math.sum()`, `security()` is `request.security()`, `tostring()` is `str.tostring()`. The editor's converter handles these mechanically.
- **Defined inside a block, used outside.** A variable first assigned inside an `if` does not exist after it. Declare it before (`float x = na`) and assign inside with `:=`.
- **Used before its line.** Pine reads top to bottom; define functions and variables above where they are used.

## Could not find function or function reference 'study'

The script says `study(...)` under a v5 or v6 version line, where the declaration is `indicator(...)`. `study(title, shorttitle, overlay)` maps directly onto `indicator(title, shorttitle, overlay)`. The same message with `ta.sum` means `math.sum`; with `security`, `request.security`; with `input.resolution`, `input.timeframe`.

## Cannot use 'plot' in local scope

`plot()`, `plotshape()`, `plotchar()`, `hline()`, `fill()`, `bgcolor()` and `alertcondition()` can only sit at the top level, never inside an `if`, `for` or function. Move the call out and put the condition inside it:

```pine
// not allowed
if longCondition
    plotshape(true, style=shape.triangleup)

// allowed
plotshape(longCondition ? true : na, style=shape.triangleup)
```

Drawings (`label.new`, `line.new`, `box.new`) are allowed inside blocks.

## Cannot call 'na' with argument 'x'=... (series bool)

From v5 a bool is only `true` or `false`, never `na`, so `na(someBoolean)` is rejected (usually in code converted from v4). Test what was meant: `not someBoolean`, or test the number that feeds the condition, such as `na(close[20])`.

## The script must have one indicator(), strategy() or library() function call

The declaration line is missing, misspelled, or there are two (one script pasted under another). Exactly one, near the top.

## Cannot assign a tuple to a variable / Tuple size mismatch

Some functions return several values: `ta.macd()` returns three, `ta.supertrend()` two. Unpack into the same number of names:

```pine
[macdLine, signalLine, hist] = ta.macd(close, 12, 26, 9)
```

## Pine cannot determine the referencing length of a series. Try using max_bars_back

The script reads `x[n]` with a computed `n`, so the compiler cannot reserve enough history. From cheap to blunt: use a fixed number where you can; `max_bars_back(x, 500)` on that series; or `max_bars_back = 500` in `indicator()`, which costs memory on every series. The runtime cousin, "The requested historical offset (N) is beyond the historical buffer's limit", is the same problem found while running.

## Script requesting too many securities

Every `request.security()` call with a different symbol, timeframe or expression counts toward a per-script limit. Ask for several values in one call and reuse the result:

```pine
[o, h, l, c] = request.security(syminfo.tickerid, "D", [open, high, low, close])
```

## Runtime: Loop is too long / Memory limits exceeded

These show after the script compiles, as a red mark on the chart. A loop ran past the time allowed on one bar, or the script holds too many drawings or array elements. Lower the loop bound, exit early, cap arrays with `array.shift()`, delete old labels and lines. If a published script works for others, the difference is usually the chart: a one-second chart with years of history runs the same loop many more times.

## Fixing the error is not fixing the script

Every message above is about whether a script can run, not whether it is right. The problems that matter compile without a word:

- `request.security()` with `barmerge.lookahead_on`, or reading a higher timeframe's unfinished bar: history shows signals the live chart never had, and they change after a reload.
- A strategy entering on the current bar's close before the bar has closed: the backtest fills at prices that were never offered.
- `alert()` inside a condition that flickers within a bar: the alert fires and the marker it should match never prints.

## Where this fails

- **Messages change between versions.** The wording here is from v5 and v6; older scripts print older text, and TradingView rewrites messages from time to time.
- **One error at a time.** The editor stops at the first problem; a converted script can have thirty.
- **The converter does not finish the job.** It leaves comments where it could not convert; read them.
- **AI fixes can compile and be wrong.** A chatbot asked to "make it compile" sometimes deletes the failing line or swaps in a function that returns something else. Diff its output against your original.
- **This file cannot see your script.** Causes are listed by how common they are, not by which applies to you.

*Educational only. Not financial advice. Nothing here recommends buying or selling anything, and a script that compiles is not shown to be correct or safe to trade. Pine Script and TradingView are products of TradingView, Inc.; this repo is not affiliated with them.*
