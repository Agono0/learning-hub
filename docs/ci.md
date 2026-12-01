# CI

CI tests the code. It never builds the Windows or Android apps and never
publishes anything. Releases are built only when someone asks for one.

## What runs when

`ci.yml` starts with a `changes` job. It runs `scripts/ci-changes.mjs`, which
reads the files a push or pull request changed and turns them into a list of
jobs. The rules are unit-tested in `scripts/ci-changes.test.mjs` (the `changes`
job runs that test first).

| Change                                                     | What runs                                                               |
| ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| Docs only (`docs/**`, `*.md`)                              | Nothing. Commitlint on PRs. The gate passes.                            |
| Native shell only (`apps/native`)                          | Static checks on the changed files, native bundle check on PRs          |
| One workspace                                              | That workspace and the ones that depend on it, `vitest --changed`       |
| Web app code, or core/db/ai-adapters (web depends on them) | Production build, 4 Playwright shards, dev share job, production checks |
| New or changed Playwright spec only                        | Production build and only those specs, in one shard                     |
| Lockfile, root config, `ci.yml`, the planner, no base      | Everything                                                              |

`packages/core/tests/architecture.test.ts` scans the source tree (it does not import it), so `vitest --changed` never selects it. The unit job therefore runs it explicitly whenever `@learning-hub/core` is in the changed set, so a runtime import cycle cannot slip past an affected-only run.

Accessibility fixture specs (`accessibility-controls`, `accessibility-overlays`) run in
their own development-mode job, `Accessibility fixtures (dev mode)`, because their
`/dev/accessibility-*` routes return 404 in the production bundle the shards serve.
The planner turns that job on (`a11y_dev`) for a full run, for a change to either
spec, to web UI code (`src/ui`, `src/components`, `src/lib`, the fixture routes) or
to the Playwright config, and only when the spec files exist. Production shards
ignore these two specs and run `accessibility-fixture-production.spec.ts`, which
asserts the routes are absent. The shard jobs call `npm run test:ui --workspace
@learning-hub/web -- ...` so `--shard` and spec filters reach Playwright.

Rules that keep it safe:

- A workspace change also runs every workspace that depends on it
  (computed from each `package.json`).
- The CLI, MCP and server are spawned by the e2e suite, not imported, so a change
  there runs the whole e2e suite.
- An unknown file at the repo root counts as a global change and runs everything.
- A missing or unusable diff base runs everything.

## Checks that hold the docs and the suite to their word

The `static` job also runs three checks that are cheap and catch drift:

- `npm run check:spec` (`scripts/check-spec-honesty.mjs`): every spec entry id is
  defined once across the whole spec tree, a folder README that states its file
  and entry counts states the real ones, and a pinned commit is sha-shaped.
- `npm run check:tests` (`scripts/check-test-hygiene.mjs`): a quarantined test has
  an owner, a reason and a deadline that has not passed, and no fixture carries a
  real mail provider address. It also prints, without failing, the files that use
  the real clock or `Math.random`.
- `npm run check:tooling`: the unit tests for those scripts and for the
  performance budget check.

The `build` job measures the production build (`scripts/measure-web-perf.mjs`)
and compares it with `perf/budgets.json` (`npm run check:perf`). A route over its
JavaScript budget fails the build job; a screen nobody measured is printed as
unmeasured. See `docs/observability.md`.

## The gate

`gate` ("Typecheck, lint, test, e2e, build") always runs. A job the planner
skipped counts as passed. A failed or cancelled job, or a failed planner, fails
the gate. It is safe to make it the single required status check. Main has no
branch protection today, so nothing is required yet.

## Push to main

Main runs the same path-aware tests against the commit before the push. It does
not build the apps and it does not trigger any release.

## Releases

- `native.yml` (Windows installer, Android APKs): version tag `v*` or manual run.
- `nightly.yml` (signed manifest, patches, prerelease, channel pointer): manual run only.
  The old 02:30 UTC cron and the "every green CI on main" trigger were removed.
- `promote.yml` (move the beta or stable pointer): manual run only, unchanged.

## Caching

- npm: `setup-node` cache on every job.
- Playwright browsers: cached by Playwright version.
- Next.js build cache: PRs restore the cache main saved, only main saves. One
  entry per main build instead of one per PR commit, so the 10 GB repo cache
  stops evicting the Rust and Gradle caches.
- Rust (`native-check.yml`) and Gradle (`native.yml`): unchanged.

## Cost knobs

- `UI_SHARDS` in `scripts/ci-changes.mjs` sets the Playwright shard count for a full run.
- A pull request cancels its own older runs (`concurrency`).
