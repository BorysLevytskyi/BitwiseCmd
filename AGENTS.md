Agent Guidelines for This Repository

Scope
- These instructions apply to the entire repository.

Theme Styling Policy
- Centralize all theme-related CSS (e.g., `.light`, `.dark`, `.midnight`, `.bladerunner`, and future themes) in `src/index.css` only.
- Do NOT place theme-specific rules in component-scoped stylesheets (e.g., files under `src/shell/components/*.css`). Component CSS must remain theme-agnostic.
- If a component needs theme-dependent styling, add/adjust the selectors in `src/index.css` that target the component’s markup (e.g., `.app-root.<theme> .component-selector { ... }`).
- Prefer grouping theme rules together by theme block in `src/index.css` for readability and consistency.

Layout Rules
- Global layout modifiers that affect multiple views (e.g., centered vs. stretched layout) should also live in `src/index.css`.

Examples
- Good: `src/index.css` — `.bladerunner .top-links button { color: #ff7fb0 }`
- Avoid: `src/shell/components/TopLinks.css` — `.bladerunner .top-links button { ... }`

Testing
- After changing theme styles, verify all themes (Light/Dark/Midnight/Bladerunner) render legibly and that component CSS contains no theme-specific selectors.


E2E Tests
- End-to-end UI tests live in `e2e/` (WebdriverIO, separate `package.json`). See `e2e/AGENTS.md`.
- Run locally against a build: `npm run build && npm run serve-build`, then `npm run e2e`.
- CI (`.github/workflows/pr-ci.yml`) runs unit and e2e checks on every PR to `master`.

GitHub CLI and Actions
- The `gh` CLI is installed and authenticated, so agents can open PRs and run, watch and debug GitHub Actions directly.
- Workflows:
  - `pr-ci.yml` — `unit` and `e2e` jobs; runs on PRs to `master` and pushes to `master`.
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
