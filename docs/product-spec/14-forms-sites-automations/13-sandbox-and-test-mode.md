# 14.13 Sandbox and test mode

Header: repo read at branch head `1946c860` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the place where an integrator tries things without touching a real workspace: test keys, a separate data space, suppressed side effects, and a stated way to promote a scenario to live. Keys and scopes are `07-public-api-and-keys.md` (PAPI-002, PAPI-003); webhooks are `06-webhooks-and-events.md`; publishing states are FRS-001; the automation dry run is AUE-007.

Read in the tree before writing:

- `packages/core/src/ai/settings.ts` holds provider settings on one row and has no environment concept, so "test mode" is a new column family rather than an existing switch.
- `apps/web/src/server/onlinesigning.ts`, `bounded-fetch.ts` and `pinned-fetch-node.ts` are the outbound request layer a suppressed side effect has to go through, which is what makes suppression enforceable in one place rather than in every handler.
- `packages/core/src/notification-center/` is the delivery path that must not send to a real person from test mode.
- No sandbox, environment or test-data table exists. Every table here is `[ ]` new with a migration placeholder.
- `../research/gap4-forms-publishing-apis.md` section 4 gives a sandbox reason as an idea input and is a comparison only; nothing numeric is taken from it.

### SBX-001 A test key opens a separate data space, and the two never mix

- **Parent / sub-features:** root of 14.13. Children SBX-002 (side effects), SBX-003 (promotion).
- **What it does:** A key is either live or test, a test key reads and writes only test data, and no request can cross between the two spaces.
- **Rules and edge cases:**
  - 1. The key row carries its environment (`live` or `test`), and the environment is part of the key's identity, not a header the client chooses per request.
  - 2. A test key cannot read a live object and a live key cannot read a test object; both return the same 404 as a missing object (PAPI-005 rule 6).
  - 3. Test data lives in the same tables with an environment column rather than a parallel database, so one code path serves both and a schema change cannot drift.
  - 4. Every quota, rate limit and usage meter counts test traffic separately and never against the workspace's plan (USE-001 rule 3), which is stated on the usage screen.
  - 5. Test data is deleted on a stated schedule, and the schedule is shown in the sandbox screen, so nobody builds a demo on it and loses it without warning.
  - 6. A test key cannot be created on a workspace that has no live key, because the sandbox is for integrating, not for avoiding the setup.
  - 7. The console states the environment on every screen and on every response header, so a developer cannot confuse which space they are in.
  - 8. An idempotency key is scoped by environment as well as by route (PAPI-007 rule 4), so a replay in test cannot collide with a live one.
  - 9. A test creates a live and a test object with the same fields and asserts each key sees only its own, in both directions.
  - 10. A test asserts a test request leaves every live usage meter unchanged.
- **Data:** an `environment` column on keys, objects and meters (`new`), migration number placeholder.
- **API and events:** `POST /api/keys` with an environment (`new`). Events `key.created`.
- **UI:** the sandbox screen with the environment banner and the deletion schedule.
- **Repo placement:** core `packages/core/src/api/environment.ts` (`new`), tests (`new`).
- **Dependencies:** PAPI-002, PAPI-007, USE-001, PAPI-005.
- **Acceptance:**
  - [ ] The environment is on the key, not a per-request header.
  - [ ] Cross-environment reads return the same 404 as a missing object.
  - [ ] Test traffic never counts against the plan.
  - [ ] The deletion schedule is shown.
  - [ ] Both directions are asserted by one test.
- **Test plan:** a two-direction isolation test; a meter-unchanged test; an idempotency-scope test; a deletion-schedule test.
- **Sources:** our design; the sandbox reason in `../research/gap4-forms-publishing-apis.md` section 4 is an idea input only.
- **Baseline:** `[ ]` no environment concept exists.
- **Arabic and RTL:** The banner and screen are translated; identifiers stay Latin.

### SBX-002 Side effects in test mode go nowhere real

- **Parent / sub-features:** SBX-001. Children SBX-002.1 (outbound), SBX-002.2 (record).
- **What it does:** In test mode no email, webhook, publish, share or payment request reaches a real destination; each attempt is recorded as suppressed and shown in the request log.
- **Rules and edge cases:**
  - 1. Suppression happens in the outbound layer (`bounded-fetch.ts`, the notification path, the publish path), so a new handler inherits it instead of having to remember it.
  - 2. A webhook in test mode fires only to an endpoint the developer registered for test mode, and a live endpoint registered earlier is never called from test.
  - 3. An email or notification attempt is recorded with its intended recipient masked, and nothing is sent.
  - 4. A publish or share attempt returns a test URL that serves the test object and is marked as test on the page, so a link shared by mistake cannot be mistaken for real.
  - 5. A payment or subscription request is refused outright rather than suppressed, because a suppressed charge is a confusing state to debug and a real one is worse.
  - 6. Each suppression is visible in the request log with the reason, so a developer sees why nothing arrived.
  - 7. A test asserts no outbound request leaves for any destination other than the test endpoint, by running every side-effecting route with a test key.
  - 8. The suppression list is stated on the sandbox screen, so nobody wonders why their email did not arrive.
  - 9. A test asserts a payment route returns a refusal, not a success.
  - 10. A live key is unaffected by the test endpoint registry, and a test asserts a live webhook still fires to its live endpoint.
- **Data:** a test-endpoint registry and suppression records (`new`).
- **API and events:** part of the request log. Events `sandbox.suppressed`.
- **UI:** the request log's suppressed rows and the sandbox screen's list.
- **Repo placement:** the outbound layer (`[~]` exists), core `packages/core/src/api/suppress.ts` (`new`), tests (`new`).
- **Dependencies:** SBX-001, WHK-003, NTF-001, FRS-001.
- **Acceptance:**
  - [ ] Suppression lives in the outbound layer.
  - [ ] A live endpoint is never called from test.
  - [ ] Recipients are masked in the record and nothing is sent.
  - [ ] Payment routes are refused, not suppressed.
  - [ ] Every suppression is visible with its reason.
- **Test plan:** a route sweep asserting no outbound calls; a payment-refusal test; a live-unaffected test.
- **Sources:** our design; the outbound modules are read in the tree.
- **Baseline:** `[~]` the outbound layer exists; there is no suppression concept.
- **Arabic and RTL:** Masked recipients keep their script; the log mirrors.

### SBX-003 A scenario can be promoted to live with a stated diff

- **Parent / sub-features:** SBX-001. Children SBX-003.1 (record), SBX-003.2 (replay).
- **What it does:** A developer can record a sequence of test requests and replay it against live, with a preview of what would be created and what differs, rather than retyping the calls by hand.
- **Rules and edge cases:**
  - 1. A scenario is a recorded list of requests with their bodies, and it never stores a live key or any secret.
  - 2. The replay preview states how many objects would be created and which of them already exist, before anything is written.
  - 3. The replay uses the idempotency rule, so running it twice does not duplicate what it created (PAPI-007).
  - 4. A request in the scenario that targeted a test-only endpoint is skipped on replay with a stated reason.
  - 5. The diff is per object: created, unchanged, or conflicting, and a conflict is shown with both values and is not applied without a choice.
  - 6. A scenario is bounded in size and request count, and the bound is stated.
  - 7. Replay is available to a workspace owner only, because it writes live data.
  - 8. The replay records who ran it and the resulting object ids, so a support question about a bulk creation has an answer.
  - 9. A test records a three-request scenario, replays it, replays it again, and asserts the counts and the no-duplicate rule.
  - 10. A test asserts a scenario containing a test-only endpoint skips it and reports the skip.
- **Data:** `scenarios(id, workspace_id, requests JSON, created_by, created_at)` (`new`).
- **API and events:** `POST /api/scenarios/:id/replay` (`new`). Events `scenario.replayed`.
- **UI:** the scenario list with the replay preview.
- **Repo placement:** core `packages/core/src/api/scenario.ts` (`new`), tests (`new`).
- **Dependencies:** SBX-001, PAPI-007, ADX-001.
- **Acceptance:**
  - [ ] A scenario stores no key or secret.
  - [ ] The preview states creates and existing objects before writing.
  - [ ] A second replay does not duplicate.
  - [ ] A test-only endpoint is skipped with a reason.
  - [ ] Replay is owner-only and recorded.
- **Test plan:** a double-replay test; a skip test; a conflict-diff test; an owner-only test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scenario or replay exists.
- **Arabic and RTL:** Bodies keep their text as authored; the preview table mirrors.
