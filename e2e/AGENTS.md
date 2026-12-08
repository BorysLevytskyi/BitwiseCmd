# AGENTS.md

This file documents how to work with the e2e suite as an agent. Its scope is the `e2e/` folder of the BitwiseCmd repo.

## Purpose

E2E UI tests for the BitwiseCmd web app (bitwise expression calculator). The suite drives a browser via WebdriverIO v10 and Jasmine to validate bitwise/math operations, binary rendering, IP/CIDR networking utilities, and interactive bit-flips in results.

## Tech Stack

- WebdriverIO 10 (local runner) + Jasmine
- WebdriverIO built-in browser management: downloads a pinned Chrome for Testing build plus matching chromedriver (no chromedriver npm package)
- Node.js ES modules (`type: module`)

## Project Layout

- `wdio.conf.js` — WDIO config (pinned Chrome, `maxInstances: 3`, `bail: 1`, `baseUrl` from `BASE_URL` or `https://bitwisecmd.com`, screenshot on failure).
- `package.json` — scripts and devDependencies.
- `test/pageobjects`
  - `page.js` — base page object with `open(path)`.
  - `main.page.js` — page object for BitwiseCmd interactions: open with hash args, send/execute expressions, flip bits, read results.
- `test/specs`
  - `bitwisecmd-spec.js` — core operations (non‑annotated mode), sanity checks, themes, GUID, IP/CIDR, bitwise ops.
  - `bitwisecmd-annotated-spec.js` — annotated types enabled; 32/64‑bit promotion behavior and interactive flips.
  - `interactions-spec.js` — flipping bits in number/expression/IP rows; undo behavior.
  - `networking-spec.js` — IP address lists and subnet calculations.
  - `decimal-on-right-spec.js` — the Decimal on the Right setting: base-10 numbers labeled in hex with base 10 on the right; `-decright:on`/`-decright:off` and the settings toggle.
  - `digit-separator-spec.js` — `_` between digits of a number (`1_000_000`, `0xff_ff`, `0x_ff`), as in C#; misplaced separators are errors.
  - `remainder-spec.js` — the `%` remainder operator: sign of the result, annotated widths, C precedence, remainder by zero.
  - `assertions-spec.js` — examples of assertion formats.
- `test/utils`
  - `assertions.js` — helpers: `expectNoErrors`, `assertOperation`, `assertExpressionResult`, `assertMultipleExpressionResults`.
  - `resultTableReader.js` — parses result tables into key/value objects.
  - `utils.js` — small logging/pretty helpers.

## Running Tests

Prereqs: Node.js. Chrome is downloaded automatically by WDIO on first run (cached in `~/.cache/wdio`).

- Install deps: `npm ci` (from `e2e/`)
- Default (prod site, or `BASE_URL` if set): `npm test`
- Local dev server on port 3000 (`npm start` in repo root): `npm run test-local`
- Local build on port 3030 (`npm run build && npm run serve-build` in repo root): `npm run test-build`
- From repo root: `npm run e2e` (same as `test-build`)
- Single spec: `npx wdio run ./wdio.conf.js --spec ./test/specs/interactions-spec.js`

Environment variables read by `wdio.conf.js`:

- `BASE_URL` — app URL (default `https://bitwisecmd.com`; `--baseUrl` on the CLI wins).
- `HEADLESS=1` or `CI=true` — run Chrome headless.
- `CHROME_VERSION` — override the pinned Chrome for Testing version.
- `WDIO_CACHE_DIR` — where downloaded Chrome/chromedriver are stored (default: OS temp dir).

Failure screenshots and logs go to `e2e/artifacts/` (git-ignored, uploaded by CI on failure).

## Test Conventions

- Opening the app: `MainPage.open(startupArgs?)` navigates using a hash with `-notrack` and optional expressions joined by `||`.
- Sending expressions:
  - Use `MainPage.sendCommand('expr')` to type and submit (Enter).
  - Prefer `MainPage.executeExpression('expr')` inside tests — it clears previous results first.
- Reading results:
  - `MainPage.getResults()` returns result blocks as `ExpressionResultObject` instances.
  - `ExpressionResultObject.shouldBe(expected)` compares parsed table rows to expected shapes.
  - `resultTableReader` collects cells, using `data-test-name` if present, otherwise the first CSS class as the key; cells and rows (such as the bit ruler) with `data-test-name="ignore"` are skipped.
  - The bit ruler (bit positions above the bits) is off by default. Open with `-ruler:on` or `-ruler:off` to set it.

### Assertions

Use helpers from `test/utils/assertions.js`:

- `expectNoErrors()` — asserts no `.result .error` entries.
- `assertOperation(op, expected)` — runs, checks no errors, validates the result. The default for every expression a test runs.
- `assertExpressionResult(expected)` — compares the last result block. Reserved for extreme "god" expressions.
- `assertOperationResult(op, expectedLastRow)` — checks only the last row. Reserved for extreme "god" expressions.

Do not write spec-local functions that read result cells; extend these helpers or the page object instead. See `.claude/rules/e2e-tests.md`. `npm run lint` (`lint:e2e`) fails on an import of the two reserved helpers unless a `// oxlint-disable-next-line no-restricted-imports -- <reason>` comment allows it.
- `assertMultipleExpressionResults(expectedResults)` — validates multiple result blocks in order.

Expected rows can be provided as:

- Object form: `{ sign: '|', label: '2', bin: '00000010', other: '0x2' }`
- Array form with sign: `["|", "2", "00000010", "0x2"]`
- Compact tabbed line: `["\t|\t2\t00000010\t0x2"]`

The normalizer converts all to `{ sign, label, bin, other }` for comparison.

### Modes and Toggles

- Annotation: `-annotate:on` shows fixed‑width bit strings (32/64); `-annotate:off` shows minimal width.
- Emphasis: `-em:on` emphasizes byte grouping; `-em:off` shows compact bits for small values.

### Expression Evaluation

- Operator precedence is ignored. The app evaluates expressions strictly left‑to‑right, including mixes of arithmetic (`+`, `-`, `*`, `/`) and bitwise operators (`|`, `&`, `^`, `~`, shifts). Tests must assert intermediate rows in left‑to‑right order.
- Parentheses are not supported. Any expression containing `(` or `)` should be treated as invalid and is expected to surface an error row. Avoid parentheses in general tests; add explicit error‑expecting tests when necessary.

### Interactions

- Bit flips: `MainPage.flipBit(bitNumber[, rowNumber])` clicks `.flipable` bits within `tr.row-with-bits`.
  - Indexing is 1‑based.
- Undo: `MainPage.click('button.undo')`.

## Coding Guidelines (for this repo)

- ES modules: use `import`/`export` with file extensions (e.g., `./utils.js`).
- Keep changes minimal, focused, and consistent with existing style.
- Prefer adding specs under `test/specs`; extend page objects/utilities when needed.
- When asserting results, prefer helpers over bespoke parsing.
- Use `data-test-name` attributes when adding new cells in the app under test (if applicable) to ensure stable selectors/keys.
- Convert `$$` results with `Array.from(...)` before `.map` — in WDIO the element array's `.map` is async and returns a Promise.

## Agent Checklist

1. Install deps and run a focused spec before a full run if iterating quickly.
2. Avoid `fdescribe`/`fit` in committed code.
3. Use `assertOperation` and `assertExpressionResult` to keep assertions consistent.
4. When changing result parsing, update `resultTableReader` and keep `data-test-name` usage consistent.
5. Validate against both annotated on/off modes if your change affects bit widths.

## Quick Commands

- Run all against prod: `npm test`
- Run against local build: `npm run test-build`
- Single spec: `npx wdio run ./wdio.conf.js --spec ./test/specs/interactions-spec.js`
