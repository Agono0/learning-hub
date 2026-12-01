# 22.25 Health checks

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/worker/src/index.ts` line 113 (path /health or / returns `ok: true`, worker name `learning-hub-engagement` and version `1.0.0` as a literal) and in the header of `apps/server/src/index.ts` line 7 (GET /health liveness plus resolved DB path; default host 127.0.0.1, no auth). The worker version is a hard coded string, a finding. No readiness or dependency check was found by search of both files.

### REL-2607 What the worker health route returns

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** The worker answers health with a fixed small body.
- **Rules and edge cases:**
  - 1. GET on /health or / returns 200 with ok true.
  - 2. The body has the worker name and a version string.
  - 3. The version is the literal 1.0.0 at line 117, a finding: it does not change with releases.
  - 4. The route needs no key and reads no data.
  - 5. The route responds even if the database is down, so it is liveness not readiness.
  - 6. It adds the CORS headers the other routes add, `[unverified]` since jsonResponse was not opened.
  - 7. A test calls both paths and asserts the same body.
  - 8. A test asserts the route does not call storage.
- **Data:** none.
- **API and events:** `GET /health`, `GET /`.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts:113`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] Both paths return the same body.
  - [ ] No storage is touched.
- **Test plan:** a both-paths test; a no-storage test; a method test.
- **Sources:** `apps/worker/src/index.ts:113`.
- **Baseline:** `[x]` exists, the literal version is the gap.
- **Arabic and RTL:** Not applicable, machine output.

### REL-2608 A version that follows the build

- **Parent / sub-features:** REL-2607.
- **What it does:** The health version is the real build version.
- **Rules and edge cases:**
  - 1. The version is injected at build time from the package version.
  - 2. A literal version in source is a defect once this is done.
  - 3. The value matches the release tag in a release check.
  - 4. A mismatch fails the release step.
  - 5. The body adds a build id with the short commit, `proposal`.
  - 6. The body never includes secrets or paths.
  - 7. A dev build says dev.
  - 8. A test builds twice with two versions and asserts each reports its own.
- **Data:** none.
- **API and events:** the same route.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`, build config (`new`).
- **Dependencies:** REL-2607.
- **Acceptance:**
  - [ ] No literal version remains.
  - [ ] A mismatch fails the check.
- **Test plan:** a two-build test; a mismatch test; a no-secret test.
- **Sources:** `apps/worker/src/index.ts:117`.
- **Baseline:** `[x]` `resolveBuildInfo` reads `APP_VERSION`/`APP_BUILD`/`APP_CHANNEL`; the worker's `1.0.0` literal and the server's `0.1.0` literal are gone.
- **Arabic and RTL:** Not applicable.

### REL-2609 The local server health route

- **Parent / sub-features:** REL-2607.
- **What it does:** The local server reports liveness and the resolved database path.
- **Rules and edge cases:**
  - 1. GET /health returns liveness and the resolved DB path, per the header.
  - 2. The server binds 127.0.0.1 by default and the header warns there is no auth.
  - 3. The DB path in the body is a path on the learner's own machine and the body never leaves it.
  - 4. A non-local host flag prints a warning at start, `proposal`.
  - 5. A learner-facing message says the server is for local use.
  - 6. The route is the first thing a launch script polls.
  - 7. A launch script waits up to 10 seconds, `proposal`.
  - 8. A test starts the server on a temp DB and asserts the path in the body.
- **Data:** none.
- **API and events:** `GET /health` on port 3300 by default.
- **UI:** none.
- **Repo placement:** `apps/server/src/index.ts`.
- **Dependencies:** REL-2607.
- **Acceptance:**
  - [ ] The default bind is local.
  - [ ] The body shows the DB path.
- **Test plan:** a temp-DB test; a bind test; a warning test.
- **Sources:** `apps/server/src/index.ts:7`.
- **Baseline:** `[x]` documented in the header, body shape `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2610 Liveness is not readiness

- **Parent / sub-features:** REL-2607.
- **What it does:** The spec separates alive from ready and states what is missing.
- **Rules and edge cases:**
  - 1. A finding: neither file has a readiness check, searched `apps/worker/src/index.ts` and `apps/server/src/index.ts`.
  - 2. Ready for the server means the DB opens and migrations are at head, `proposal`.
  - 3. Ready for the worker means its storage binding answers, `proposal`.
  - 4. A not-ready answer is a 503 with a reason in words.
  - 5. A load balancer is not part of this product, so readiness is for scripts and tests.
  - 6. Liveness stays cheap and never touches storage.
  - 7. Readiness is rate limited to one per second per caller, `proposal`.
  - 8. A test makes the DB unavailable and asserts 503 on readiness and 200 on liveness.
- **Data:** none.
- **API and events:** `GET /ready` (`new`).
- **UI:** none.
- **Repo placement:** `apps/server/src/index.ts`, `apps/worker/src/index.ts`.
- **Dependencies:** REL-2607.
- **Acceptance:**
  - [ ] Readiness is separate.
  - [ ] A down DB gives 503.
- **Test plan:** a down-DB test; a migration-head test; a rate test.
- **Sources:** `apps/server/src/index.ts:7`, `apps/worker/src/index.ts:113`.
- **Baseline:** `[x]` `/healthz` and `/health` are liveness; `/ready` runs the checks and answers 503 when a required one fails (REST server and worker).
- **Arabic and RTL:** Not applicable.

### REL-2611 Health in the release check

- **Parent / sub-features:** REL-2607.
- **What it does:** The release process calls health on a built artifact before it ships.
- **Rules and edge cases:**
  - 1. The release step starts the built server and polls health.
  - 2. It fails if the version in the body differs from the tag.
  - 3. It fails if health takes longer than 10 seconds to answer, `proposal`.
  - 4. It stops the server after the check.
  - 5. It runs on one platform in CI only, to keep cost at zero.
  - 6. It logs the status and version only.
  - 7. It uses a temp DB, never a learner's.
  - 8. A test of the script fails on a wrong version.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/release-check.mjs` (`new`).
- **Dependencies:** REL-2607.
- **Acceptance:**
  - [ ] A wrong version fails the step.
  - [ ] A temp DB is used.
- **Test plan:** a wrong-version test; a timeout test; a temp-DB test.
- **Sources:** `apps/server/src/index.ts:7`.
- **Baseline:** `[ ]` no release check calls readiness yet; the check scripts do not talk to a running host.
- **Arabic and RTL:** Not applicable.

### REL-2612 What health must never expose

- **Parent / sub-features:** REL-2607.
- **What it does:** Health bodies are public by design and hold nothing private.
- **Rules and edge cases:**
  - 1. No learner data, card counts or deck names appear.
  - 2. No secrets, keys or tokens appear.
  - 3. The server DB path is shown only on the local interface.
  - 4. The worker body is the same for every caller.
  - 5. Error bodies do not include stack traces.
  - 6. A header scan finds no server banner with a version beyond the body, `proposal`.
  - 7. These rules are checked by one test per route.
  - 8. A test lists the body keys and asserts they match an allowed list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/worker.test.ts`.
- **Dependencies:** REL-2607.
- **Acceptance:**
  - [ ] Keys match an allowed list.
  - [ ] No stack trace appears.
- **Test plan:** a key-list test; a stack-trace test; a banner test.
- **Sources:** `apps/worker/src/index.ts:113`.
- **Baseline:** `[x]` `findHealthLeaks` fails a payload with a path, environment value or connection string; `/health` no longer returns the database path.
- **Arabic and RTL:** Not applicable.
