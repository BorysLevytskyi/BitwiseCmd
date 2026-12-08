Agent Guidelines for This Repository

Scope
- These instructions apply to the entire repository.

Theme Styling Policy
- Theme CSS lives only in `src/css/`:
  - `theme-<name>.css` — one per theme (`.light`, `.dark`, `.midnight`, `.graphite`, `.oceanic`, `.spectrum`, `.pastel`, `.bladerunner`): defines the theme's CSS variables on `.app-root.<name>`, plus any effects unique to that theme.
  - `theme.css` — shared rules that apply those variables to the UI (`.app-root .component { color: var(--...) }`).
  - `index.css` — imports the theme files, plus global element styles, layout and utilities.
- Do NOT place theme-specific rules in component-scoped stylesheets (e.g., files under `src/shell/components/*.css`). Component CSS must remain theme-agnostic.
- If a component needs theme-dependent colors, read a variable in its CSS with a fallback (`color: var(--host-part-color, coral)`), or add a rule to `theme.css`; set per-theme values in the `theme-*.css` files. A new variable must be used somewhere — stylelint does not catch unused ones.
- Hide theme effects behind the user's preferences where relevant (e.g., wrap animations in `@media (prefers-reduced-motion: no-preference)`).

Layout Rules
- Global layout modifiers that affect multiple views (e.g., centered vs. stretched layout) live in `src/css/index.css`.

CSS Conventions
- Use native CSS: nesting (`&`), `:is()`, range media queries (`@media (width <= 800px)`), `min()`/`clamp()`, `color-mix()` and space-separated `rgb()`. Vite (Lightning CSS) lowers syntax for the build targets, so no preprocessor is needed.
- Avoid `!important`; fix specificity or set a variable instead (see `.cookie-disclaimer`).
- Prefer flexbox/grid over floats and fluid sizes over fixed pixel widths with breakpoints.
- Style keyboard focus with `:focus-visible`; never remove focus outlines globally.
- In `src/css/index.css`, utilities (`.soft`, `.zero`, ...) come after component rules so they win at equal specificity.
- Run `npm run lint:css` (stylelint, also run by CI) after changing CSS.

TypeScript Linting
- Run `npm run lint` (Oxlint with type-aware rules, also run by CI) after changing TS/TSX. It runs with `--deny-warnings`, so warnings fail CI too: fix them, or turn the rule off in `.oxlintrc.json` if it does not fit the codebase.
- Config is `.oxlintrc.json`. ESLint/typescript-eslint is not used because they need the JS compiler API, which TypeScript 7 no longer ships; Oxlint's type-aware mode (`oxlint-tsgolint`) is built on TypeScript 7 itself.

Examples
- Good: `src/css/theme-bladerunner.css` — `.bladerunner .top-links :is(a, button):hover { text-shadow: ... }`
- Avoid: `src/shell/components/TopLinks.css` — `.bladerunner .top-links button { ... }`

Testing
- After changing styles, verify all themes (Light/Dark/Midnight/Graphite/Oceanic/Spectrum/Pastel/Bladerunner) render legibly, at desktop and phone widths, and that component CSS contains no theme-specific selectors.

Unit Tests
- Unit tests that check expression or operation results assert the hand-computed value and also compare it with the JavaScript engine. The full rule is in `.claude/rules/unit-tests.md`.


E2E Tests
- End-to-end UI tests live in `e2e/` (WebdriverIO, separate `package.json`). See `e2e/AGENTS.md`.
- Assert results with `assertOperation`; `assertExpressionResult` and `assertOperationResult` are reserved for extreme "god" expressions, enforced by `npm run lint` (`e2e/.oxlintrc.json`). Do not write spec-local result readers. The full rule is in `.claude/rules/e2e-tests.md`.
- Run locally against a build: `npm run build && npm run serve-build`, then `npm run e2e`.
- CI (`.github/workflows/pr-ci.yml`) runs CSS lint, unit and e2e checks on every PR to `master`.

GitHub CLI and Actions
- The `gh` CLI is installed and authenticated, so agents can open PRs and run, watch and debug GitHub Actions directly.
- Workflows:
  - `pr-ci.yml` — `unit` (CSS lint, TS lint, unit tests) and `e2e` jobs; runs on PRs to `master` and pushes to `master`.
  - `deploy-to-production.yml` — manual (`workflow_dispatch`). Builds, runs e2e against the build, publishes to `gh-pages`, waits for bitwisecmd.com to serve the new commit, then runs e2e against production. Only trigger it when explicitly asked.
  - `manual-e2e.yml` — manual e2e run against any URL (input `base-url`, default `https://bitwisecmd.com`).
- Common commands:
  - Open a PR: `gh pr create --base master --title "..." --body-file <file>`
  - Watch PR checks: `gh pr checks <pr> --watch`
  - Failed job logs: `gh run view <run-id> --log-failed`
  - Failure artifacts (e2e log + screenshots): `gh run download <run-id> -n e2e-results`
  - Trigger workflows: `gh workflow run deploy-to-production.yml --ref master`, `gh workflow run manual-e2e.yml --ref master -f base-url=<url>`
  - Watch a run: `gh run list --workflow <file> --limit 1`, then `gh run watch <run-id> --exit-status`
- Troubleshooting notes:
  - PR workflows test the merge of the PR into the current `master` (`refs/pull/<n>/merge`), not the branch tip. If CI fails but local passes, check `git log <branch>..origin/master` for newer `master` commits.
  - CI uses `npm ci` on Node 24 (npm 11). Keep `package-lock.json` in sync with `package.json`; regenerate with npm 11 (`npx npm@11 install --package-lock-only`) if npm versions disagree.
  - Never merge a PR or deploy to production unless explicitly asked.
