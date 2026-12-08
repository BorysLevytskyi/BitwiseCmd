---
paths:
  - "e2e/**/*.js"
---

# E2E tests: assert results with the shared helpers

- Check what an expression shows with `assertOperation(expression, expectedRows)` from `e2e/test/utils/assertions.js`. It types the expression, checks there are no errors and compares every row of the result. Use it for every expression a test runs; do not split it into `executeExpression` followed by a separate check.
- `assertExpressionResult` and `assertOperationResult` are reserved for EXTREME "god" expressions (`god-expression-spec.js`) that produce hundreds of rows. Never use them in new tests of ordinary expressions, settings or features. To check a result after a setting changes, type the expression again with `assertOperation`.
- This is enforced by `npm run lint` (`lint:e2e`, config `e2e/.oxlintrc.json`): importing either helper fails unless the import has `// oxlint-disable-next-line no-restricted-imports -- <reason>` above it. Add that comment only for god expressions, or when the user explicitly allows it; never to make a new test pass lint.
- Never write spec-local functions that read cells, rows or values of a result (`$$('td')`, `getText()` over cells, custom table parsers). If the helpers cannot express a check, extend `test/utils/assertions.js`, `test/utils/resultTableReader.js` or `test/pageobjects/main.page.js`, and use that from the spec.
- Expected rows use the helper formats: object (`{ sign: '|', label: '2', bin: '00000010', other: '0x2' }`) or array (`["|", "2", "00000010", "0x2"]`). See `e2e/AGENTS.md`.
