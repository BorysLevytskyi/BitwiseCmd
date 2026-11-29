# Modernization Checklist

Recommendations for modernizing the BitwiseCmd codebase, roughly in priority order.

## 1. Convert class components to hooks

- [x] Expose `subscribe()` / `getSnapshot()` on `AppState` and read it via `useSyncExternalStore` (add a `useAppState(selector)` hook)
- [x] `AppRoot`: replace deprecated `componentWillMount`, fix the never-unsubscribed `appState.onChange()` listener, stop copying the whole mutable `AppState` into component state
- [x] `BitwiseResultView` / `ExpressionElementTableRow`: replace `forceUpdate()` (caused by in-place operand mutation) with a `useReducer` re-render; `maxSeenLengthNumberOfBits` → state
- [ ] Make expression operands immutable so the `useReducer` re-render counters in `BitwiseResultView` / `IpAddressView` can go
- [x] `BinaryString` to function component
- [x] `InputBox` to function component
- [x] `IpAddressView` to function component

## 2. Fix numeric sort bug in `BitwiseResultView`

- [x] `src/expression/components/BitwiseResultView.tsx` — `model.items.map(i => i.maxBitSize).sort().reverse()[0]` sorts numbers as strings (`[8, 16]` → max `8`). Replace with `Math.max(...)` and cover with a test.

## 3. Add a TS/TSX linter

- [x] Oxlint with type-aware rules (`.oxlintrc.json`). ESLint + `typescript-eslint` is not an option: it needs the JS compiler API that TypeScript 7 dropped
- [x] Add `npm run lint` and run it in CI alongside `lint:css`
- [x] Clear remaining lint warnings, then run with `--deny-warnings` in CI

## 4. Syntax cleanups

- [x] `var` → `const`/`let` (`calc.ts`, `formatter.ts`, `hash.ts`, `BinaryString.tsx`, `appStateStore.ts`, ...)
- [x] `x !== null && x !== undefined ? x : y` → `x ?? y` (`AppState`, `formatter`, ...)
- [x] `Object.assign({}, X)` → `{ ...X }`
- [x] `.substr()` → `.slice()` (`core/utils.tsx`)
- [x] Replace `any` in components (`BinaryString` event, `onValueChanged: any`, `(err as any).message`)
- [x] Replace remaining `any` (`cmd.command` handler, `logLines`, `window` in `analytics.ts`)
- [x] Drop `core/is.ts` in favor of `typeof` / `Array.isArray` (or make them real `obj is T` type guards)
- [x] Remove dead code: `enableNewUi = ... || true` in `AppRoot`, commented-out block in `cmd.ts`, web-vitals comments in `index.tsx`
- [x] Fix typos (`DEFUALT_COMMAND_OPTIONS`)

## 5. Dependencies and config

- [x] Move `@testing-library/*`, `@types/*`, `typescript` to `devDependencies`
- [x] Remove unused `web-vitals` and `src/reportWebVitals.ts`
- [x] Replace `uuid` with `crypto.randomUUID()`
- [x] Bump tsconfig `target` to `es2022`; enable `verbatimModuleSyntax`, `noUnusedLocals`, `noUnusedParameters`
- [x] Enable `noUncheckedIndexedAccess` (37 errors today; each index needs a real check, not a `!`)
- [x] Delete stray `TEMP_whats.tsx` from the repo root

## 6. State persistence

- [x] Merge persisted data with defaults (`{ ...DEFAULT_DATA, ...parsed }`) instead of a bare `JSON.parse(...) as PersistedAppData`; simplify the defaulting in the `AppState` constructor
- [x] Type `uiTheme` as a union of theme names and `env` as `Env`
- [x] Replace random `generateKey()` with an incrementing counter

## 7. Smaller items

- [ ] Typed command registry in `module.tsx` files (`{ match, render }`) for easier testing
- [x] `WhatsNewResultView`: fix invalid nested `<p>` and render the changelog from a data array
