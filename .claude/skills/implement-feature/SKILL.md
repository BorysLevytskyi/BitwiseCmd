---
name: implement-feature
description: Implement a new BitwiseCmd feature test-first — write a failing e2e test that pins down the behavior, stop for the user to review it, then implement the feature with unit tests until both pass. Use when the user invokes /implement-feature or asks to implement a feature test-first.
argument-hint: "<feature description>"
---

# Implement Feature

The feature to build is described in `$ARGUMENTS`. If it is empty or too vague to write a concrete test for (you cannot say what the user types and what the page should show), ask the user before doing anything else.

The flow has two phases separated by a hard stop. Do not write any implementation code in phase 1.

## Phase 1 — Failing e2e test

### 1.1 Understand the behavior

- Read the code that the feature touches (`src/core`, `src/expression`, `src/networking`, `src/shell`, …) enough to know where it will go and what the UI renders today.
- Read `e2e/AGENTS.md` and the existing specs, page objects and helpers in `e2e/test/` before writing anything. Follow its conventions (ES modules with file extensions, `MainPage.executeExpression`, `assertOperation` / `assertExpressionResult`, no `fit`/`fdescribe`).
- If the current branch is `master`, create a feature branch: `git switch -c feature/<short-slug>`. Do not commit.

### 1.2 Write the test

- Add the test to the spec it belongs with (`bitwisecmd-spec.js`, `interactions-spec.js`, `networking-spec.js`, …), or a new `e2e/test/specs/<area>-spec.js` if none fits.
- Test user-visible behavior: what is typed, what rows/values appear, what a click changes. Cover the main case and the edge cases that matter (e.g. annotated on/off if bit widths are involved, error input).
- Extend `main.page.js` or `test/utils` only when the existing helpers cannot express the check. If the feature adds new result cells, decide the `data-test-name` the implementation must use and rely on it in the test.

### 1.3 Prove it fails for the right reason

Start the dev server in the background (`npm start`, port 3000) if it is not already running, then run only the new or changed spec:

```bash
cd e2e && npx wdio run ./wdio.conf.js --baseUrl http://localhost:3000 --spec ./test/specs/<spec>.js
```

The new test must fail, and the failure must be the feature's absence (a wrong or missing value, an unexpected error row, a missing element) — not a typo, import error, bad selector or timeout in your test code. Existing tests in the spec must still pass. Fix the test until both hold. Read the failure log, and the screenshot in `e2e/artifacts/screenshots/` if it is not obvious.

### 1.4 Stop for review

Show the user:
- the file(s) and the test code you added (or the diff: `git diff e2e/`);
- in plain words, the behavior the test specifies, including any choice you made that the request did not settle (output format, edge-case handling, naming);
- the failure output proving it fails, trimmed to the relevant lines.

End your turn by asking the user to review the test. Do not start phase 2 until they approve it. If they ask for changes, update the test, re-run 1.3, and ask again.

## Phase 2 — Implementation and unit tests

### 2.1 Implement

- Implement the feature following the repo's `AGENTS.md` (theme CSS only in `src/css/`, native CSS conventions, no `!important`, etc.).
- Do not change the approved e2e test to make it pass. If the implementation shows the test is wrong, stop and explain why before changing it.

### 2.2 Unit tests

- Add vitest tests next to the code you changed (`<module>.test.ts` or `.test.tsx` beside it, matching existing files such as `src/core/calc.test.ts`). Cover the logic in detail: edge cases, invalid input, boundary values — things too fine-grained for e2e.
- For components, use `@testing-library/react` as the existing `*.test.tsx` files do.

### 2.3 Verify

Run all of these and fix every failure:

```bash
npm test             # unit tests
npm run lint         # oxlint, warnings fail CI
npm run lint:css     # only if CSS changed
```

Then the e2e suite, focused first and then in full against a production build:

```bash
cd e2e && npx wdio run ./wdio.conf.js --baseUrl http://localhost:3000 --spec ./test/specs/<spec>.js
npm run build && npm run serve-build   # serve-build in the background
npm run e2e
```

If the UI or CSS changed, check every theme at desktop and phone widths as `AGENTS.md` asks. If you added a spec file, add it to the layout list in `e2e/AGENTS.md`.

Stop the dev server and `serve-build` processes you started.

### 2.4 Report

Summarize what was implemented (files changed), the unit tests added, and the results of each check above. Say plainly if anything was skipped or still fails. Do not commit, push or open a PR unless the user asks.
