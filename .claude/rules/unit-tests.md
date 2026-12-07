---
paths:
  - "src/**/*.test.ts"
  - "src/**/*.test.tsx"
---

# Unit tests: verify results against the JavaScript engine

- Every unit test that checks the result of an expression or operation (parser, `BitwiseOperation`, `calc`, `calc.engine`) asserts the hand-computed expected value as a literal, and also asserts that the result matches the JavaScript engine: `expect(actual).toBe('3')` plus `expect(actual).toBe(String(eval(input)))`. The JavaScript check is in addition to the literal, never instead of it.
- See `src/expression/godExpression.test.ts`, `src/expression/operatorOrder.test.ts` and `src/core/calc.compatibility.test.ts` for the pattern. Prefer `it.each` or a loop over many inputs (including negatives, zero and boundary values such as `0x7fffffff`, `-0x80000000`) over a single case.
- Make the JavaScript expression mean the same thing as the BitwiseCmd one:
  - Operator order: JavaScript applies C precedence. Parse with `{ operatorOrder: 'c' }`, or, for left-to-right (the default), give JavaScript the expression with explicit brackets (`2+3*4` → `(2+3)*4`).
  - 32-bit numbers: bitwise operators in JavaScript work on signed 32 bits, but its arithmetic does not wrap and `>>>` gives an unsigned number. Compare as `Number(eval(js)) | 0` when the result is 32-bit.
  - Division: BitwiseCmd truncates toward zero, so write `a / b` as `(a / b | 0)` (or `Math.trunc`) for JavaScript.
  - 64-bit numbers: compare with `BigInt` (`BigInt.asIntN(64, ...)`, or `BigInt.asUintN` for unsigned) instead of `Number`.
  - Unsigned operands (`u` suffix): compare with `>>> 0` for 32 bits, `BigInt.asUintN(64, ...)` for 64 bits.
- Results JavaScript cannot give (errors such as division by zero, where JavaScript returns `Infinity`/`NaN`; bit widths; labels and formatting) are checked with literals only, with no JavaScript comparison.
