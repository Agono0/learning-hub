# Local Sync Spec Entries - Test Suite B

Local-sync and device-discovery entries for the local-sync lane. Batch 171, file 2 of 3: update, arena, study, review and online test groups. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1341 Update tests contract

What it does: The update-* test group (6 files): banner, channel flag, controller, notes API, plus the settings/sideload/manifest siblings the controller tests reference. update-controller.test.ts pins SSR safety and gating for UpdateController (the app-shell update wiring): node env, renderToString (no effects run), fresh module imports for env-dependent constants; the effect-driven flow (scheduler to verified manifest to banner to apply) is exercised by the scheduler, banner, sideload and manifest tests, while this file proves the component is hydration-safe and calm.

Repo placement: `apps/web/tests/update-*.test.ts` (6 files).

Rules:

- SSR safety proven via renderToString with no effects.
- Effect-driven flows are pinned at their stage tests, not the controller.

Acceptance:

- [x] Hydration-safe controller pin plus stage-level flow tests

Baseline: Implemented. Update tests shipped.

Dependencies: PLAT-1793 updater bridge, PLAT-1805 update progress (the surfaces under test).

Notes: The split - SSR proof here, flow proof in the stage tests - is recorded in the test header itself.

### DISC-1342 Arena tests contract

What it does: The arena-* test group (5 files): API settlement, card timeline, export buttons, progress panel, run estimate. arena-api.test.ts pins the server-issued run settlement contract: GET builds a session from real due cards through the review engine and ISSUES a server-owned runId bound to the exact queue it dealt; POST settles only against that run - invented cards and repeated cards are rejected (400), unknown runs 404, a fresh in-progress claim 409s.

Repo placement: `apps/web/tests/arena-*.test.ts` (5 files).

Rules:

- Settlement only against a server-issued run bound to its dealt queue.
- Invented or repeated cards are 400; unknown runs 404; in-progress claims 409.

Acceptance:

- [x] Server-issued settlement contract pinned

Baseline: Implemented. Arena tests shipped.

Dependencies: arena vein; DISC-1315 arena-3d page (a client of the same contract).

Notes: The anti-cheat rules live in the settlement contract, and these tests are their enforcement record.

### DISC-1343 Study session tests contract

What it does: The study-* test group (4 files): planner matrix integration, session API, session CLI args, session form.

Repo placement: `apps/web/tests/study-*.test.ts` (4 files).

Rules:

- CLI-arg parity is pinned alongside the API (the CLI and web share the session logic).

Acceptance:

- [x] API, CLI-arg, form and planner-matrix pins

Baseline: Implemented. Study session tests shipped.

Dependencies: study session vein; CLI entries (the parity consumer).

Notes: CLI-arg tests keep the terminal client honest against the same session rules.

### DISC-1344 Review tests contract

What it does: The review-* test group (4 files): bidi (bidirectional cards), card ids, setup a11y, undo route.

Repo placement: `apps/web/tests/review-*.test.ts` (4 files).

Rules:

- The undo route and review setup accessibility each carry a dedicated pin.

Acceptance:

- [x] Bidi, card-id, a11y and undo pins

Baseline: Implemented. Review tests shipped.

Dependencies: review service PLAT-1283; review setup a11y entries.

Notes: Undo is settlement-adjacent, so it gets the same dedicated-route treatment as arena settlement.

### DISC-1345 Online rooms tests contract

What it does: The online-* test group (4 files): guest label, rooms reissue, signing, socket lifecycle.

Repo placement: `apps/web/tests/online-*.test.ts` (4 files).

Rules:

- Signing and socket lifecycle are pinned separately (identity versus transport).

Acceptance:

- [x] Guest labeling, reissue, signing and lifecycle pins

Baseline: Implemented. Online rooms tests shipped.

Dependencies: online study rooms vein; league-remote family (the signing model).

Notes: Reissue gets its own pin because room re-entry is where stale identity bugs live.

---

_Batch 171, file 2 of 3. Entries DISC-1341 through DISC-1345. Sources: apps/web/tests file inventory and heads (update-controller.test.ts, arena-api.test.ts), 2026-11-29._
