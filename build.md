# Building BitwiseCmd

The app is built with [Vite](https://vite.dev) and tested with [Vitest](https://vitest.dev).

## Available Scripts

- `npm start` runs the dev server at [http://localhost:3000](http://localhost:3000), with hot reload.
- `npm test` runs the unit tests once. `npm run test:watch` runs them in watch mode.
- `npm run build` type-checks with `tsc` and builds the production bundle into `build/`.
- `npm run preview` serves `build/` at [http://localhost:3030](http://localhost:3030).
- `npm run serve-build` serves `build/` at port 3030 with `http-server` (what CI uses).
- `npm run e2e` runs the end-to-end tests in `e2e/` against the served build.
- `npm run deploy` publishes `build/` to the `gh-pages` branch.

Static files that are copied to the build as is (favicon, `CNAME`, `analytics.js`, images) live in `public/`. The HTML entry point is `index.html` at the repository root.
