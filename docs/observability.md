# Observability, health and release tooling

What the app records about itself, what a host answers when someone asks
whether it is working, and how a build says which build it is. The code lives in
`packages/core/src/observability`, `packages/core/src/health`,
`packages/core/src/release`, `packages/core/src/flags` and
`packages/core/src/test-health`. Spec: `docs/product-spec/22-observability-testing-release`.

## Events

`defineEvent(name, fields, note)` declares an event; `registerEvent` puts it in
one registry. An event has a dotted lowercase name (`review.graded`), at most
eight typed fields, and a timestamp the recorder adds.

- **No content, no identity.** A field named `email`, `text`, `card_front`,
  `token` or anything ending in one of those is refused when the definition is
  written and again when a payload arrives (`FORBIDDEN_EVENT_KEYS`). A string
  field is a token of at most 80 characters.
- **A closed set of values.** An `enum` field carries its values, and a field
  with more than 50 distinct values is reported by `checkDistinctValues`: that
  is content wearing a string's type.
- **One meaning per name.** Registering the same name with a different shape
  throws, so two features cannot disagree about what `review.graded` means.

## Counts

A feature declares the counts it exposes with `defineCounts`, each with a unit,
a description and a source. `buildCountsView` renders the contract against
samples and reports two things a dashboard usually hides: a promised count the
feature did not supply appears as `missing`, and a sample that matches no
definition appears as `unknown`. Silence is not a zero.

## Decision records

When the app does not do something it records why, from a closed set of codes
(`budget-exhausted`, `flag-off`, `rate-limited`, `offline`, `conflict`,
`permission-missing`, …). `recordDecision` refuses an outcome without a code, and
`explainDecision` says whether the user can act on it. The code is stable; the
sentence is a translation of `decision.<code>`.

## Retention

`EVENT_RETENTION` states a period, an action and a reason for every family of
record: app events and worker events 90 days, crash reports 180, support reports
and access logs a year, decision records two years, the local log a month.
`planEventPrune` returns one batch of ids, oldest first, capped at 500, so a
cleanup job cannot run long. A family with no rule throws instead of being kept
forever by accident.

## Health

Two questions, two answers (`packages/core/src/health`):

- **Liveness** (`/healthz` on the REST server, `/health` on the worker): alive,
  with the version, build and channel the build injected. `APP_VERSION`,
  `APP_BUILD` and `APP_CHANNEL` come from the build; a missing value is reported
  as `0.0.0-dev`, never guessed from a package file.
- **Readiness** (`/ready`): can this host do its job. A required check that
  fails answers 503; an optional one that fails answers 200 with `degraded`. A
  check that throws or runs past its budget is a failure, not a hang.

Neither payload carries a path, an environment value or a connection string:
`findHealthLeaks` fails a test that adds one. The REST server's `/health` used
to return the database path; it no longer does.

## Versions, channels and rollout

- `parseVersion` / `compareVersions` / `nextBuildNumber` / `androidVersionCode`:
  one rule set for a version, a monotonic build number and a version code the
  store accepts.
- `buildIdentity` gives `1.4.2 (412) beta`, the string every artefact and crash
  report uses, so a beta report is never read as a store report.
- `CHANNEL_MATRIX` says what a channel may do. A store build never self-updates;
  a beta build may not run a destructive migration, charge a user, publish a
  material or delete an account (`betaGuard`).
- `rolloutBucket` hashes an install id and a flag key (FNV-1a, stable across
  releases), so a staged rollout widens without moving people between stages.
  `shouldHalt` needs at least 200 sessions before it calls a crash rate bad.
- `checkVersionSupport` tells an old build that it is unsupported, with one
  action; an unknown platform is reported as unknown, not guessed.

## Release notes and the store

`buildReleaseNotes` refuses a note with no "Not done" section, or an empty one
nobody reviewed. `STORE_CHECKLIST` lists what a store build must prove, each
item naming its evidence; `evaluateStoreSubmission` blocks on a missing blocking
item and warns on the rest.

## Flags

A flag is declared in code with an owner, a default, and an expiry for an
experiment. `resolveFlag` decides in a fixed order: kill switch, local override,
expiry, channel, rollout, default. The reason is part of the result, so a
diagnostics screen can say why a feature is off. `flagHygiene` reports expired
experiments and open-ended release flags.

## Test health

`buildFlakeReport` orders flaky tests by what they cost, `classifyFlake` tells a
network flake on CI from a wrong assertion, and `checkSuiteDurations` says when a
suite no longer fits its job. `scripts/check-test-hygiene.mjs` enforces the
quarantine rules: an entry needs an owner, a reason and a deadline, and its file
must exist.

## Checks that run before a merge

| Check               | Command                 | What it fails on                                                   |
| ------------------- | ----------------------- | ------------------------------------------------------------------ |
| Spec honesty        | `npm run check:spec`    | an id defined twice, a folder README whose counts are wrong        |
| Test hygiene        | `npm run check:tests`   | a quarantine with no owner/deadline, a fixture with a real address |
| Performance budgets | `npm run check:perf`    | a route over its JS budget in the production build                 |
| Tooling unit tests  | `npm run check:tooling` | a broken check script                                              |

`check:perf` runs in CI's build job after `npm run build`: `perf/measure-web-perf.mjs`
reads the app-router manifest and sums the JS each route ships. The budget check
prints the screens it could not measure rather than assuming they pass. Paint and
interaction budgets are not measured yet and are named as such in
`perf/budgets.json`.
