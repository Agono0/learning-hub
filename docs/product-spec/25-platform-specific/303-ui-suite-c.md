# Platform Spec Entries - UI Suite C

Platform-specific entries for the platform-specific lane. Batch 174, file 3 of 3: the feature browser specs, closing the UI suite vein. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1871 Leagues browser specs contract

What it does: Three league specs. leagues.spec.ts: competitive leagues e2e (lh-leagues/v1) driving the /leagues UI through a full season lifecycle - create, join, log points, close a round (promotion), duel to a decision, seed a tournament bracket; setup goes through the UI forms, not API seeding, so the forms themselves are under test. leagues-remote-gate.spec.ts: with LH_REMOTE_LEAGUES unset (the default), the API must refuse writes and the /leagues page must not show the remote panel - a default install never reaches a network authority by accident. leagues-remote-panel.spec.ts: rendered check of the remote panel with the API mocked in the browser (the server keeps the feature gated), exercising the real client UI: layout, roster, moderation log, membership actions.

Repo placement: `apps/web/tests/ui/leagues.spec.ts`, `leagues-remote-gate.spec.ts`, `leagues-remote-panel.spec.ts`.

Rules:

- Season lifecycle driven through UI forms, not API seeding.
- Gated-off is tested: default installs refuse remote writes and hide the panel.
- The gated panel is still rendered-checked against mocked APIs.

Acceptance:

- [x] Full lifecycle e2e through forms
- [x] Gate-off refusal and hidden-panel pins

Baseline: Implemented. Leagues browser specs shipped.

Dependencies: DISC-1322 league invites (the gated groundwork); DISC-1347 remote leagues tests.

Notes: The gate spec is the inactive-groundwork promise made executable.

### PLAT-1872 Course browser specs contract

What it does: Two course specs. course-authoring.spec.ts: the authoring page at phone size (390x844) - no page-level sideways overflow, every tab reachable, and the last control on each tab clears the bottom navigation at max scroll; real Chromium, so layout is measured. depth-courses-search.spec.ts: depth pass for /search and /courses - search hits are mock-backed (the /api/search response is fulfilled in the browser) so highlight/link behavior is deterministic, while the Courses page runs against the real fixture DB.

Repo placement: `apps/web/tests/ui/course-authoring.spec.ts`, `depth-courses-search.spec.ts`.

Rules:

- Authoring: no overflow, all tabs reachable, last control clears bottom nav.
- Search deterministic via mock; courses real via fixture DB.

Acceptance:

- [x] Measured phone-layout gates for authoring
- [x] Deterministic search plus real courses depth pass

Baseline: Implemented. Course browser specs shipped.

Dependencies: course frontier PLAT-1828 (the authoring target); search tests DISC-1346.

Notes: Same mock-what-is-nondeterministic, keep-real-what-is-not split as the other visual specs.

### PLAT-1873 Exam browser specs contract

What it does: Two exam specs. exam-prep.spec.ts: rendered check of the exam prep page with the API mocked in the browser - real client UI over fixture data, not a live schedule; the planning math is covered by core, API and e2e tests. final-set.spec.ts: the delivery set captured at the final head - key routes in light and dark plus the command palette and the onboarding sheet; routes run against the real fixture DB, and the onboarding sheet is mock-backed (/api/settings patched in the browser so the first-run state shows).

Repo placement: `apps/web/tests/ui/exam-prep.spec.ts`, `final-set.spec.ts`.

Rules:

- Rendered checks assert UI, not math (math lives in core/API/e2e tiers).
- Onboarding first-run state produced by patching settings, never external services.

Acceptance:

- [x] Fixture-backed exam prep rendering
- [x] Light/dark delivery set with mocked first-run onboarding

Baseline: Implemented. Exam browser specs shipped.

Dependencies: PLAT-1829 curriculum engine (the math covered elsewhere); readiness specs.

Notes: The tier division is explicit in the headers: browser specs own pixels, not predictions.

### PLAT-1874 Review browser specs contract

What it does: Three review-path specs. arena-3d.spec.ts: /arena-3d against the isolated DB clone, single-worker like the smoke spec, covering the arena's three promises. quick-review.spec.ts: regression pin - GET /api/hud/quick-review rows are keyed id; the Today widget used to read cardId, so every grade posted cardId=undefined and /api/review answered 400; runs against the seeded fixture DB with real handlers. review-explicit.spec.ts: rendered check of /review?cardIds=... (an exam-prep day) with the API mocked - the explicit list auto-starts, the request carries the list, early (not due) cards are labelled, and nothing is answered by loading.

Repo placement: `apps/web/tests/ui/arena-3d.spec.ts`, `quick-review.spec.ts`, `review-explicit.spec.ts`.

Rules:

- quick-review's id-versus-cardId regression stays pinned against real handlers.
- Explicit review lists auto-start and never auto-answer.

Acceptance:

- [x] Arena promises browser-covered
- [x] Field-name regression and explicit-list semantics pinned

Baseline: Implemented. Review browser specs shipped.

Dependencies: DISC-1315 arena-3d page; PLAT-1781 QuickReviewWidget (the regression's subject).

Notes: The quick-review pin is a field-name bug that once made every widget grade a 400; the test is its permanent guard.

### PLAT-1875 Studio browser specs contract

What it does: The remaining studio and page browser specs, all against the isolated DB clone via the shared single-worker config: embodied-learning (scenario library loads, a scenario opens into studio phases, the mismatch analyzer scores pasted said|showed pairs), feedback-studio (practice a scenario with a confidence judgment, then analyze pasted feedback and read the HUD metrics), implementation-intentions (build an if-then plan, evaluate its quality, project automaticity), readiness (rendered check over mocked API; forecast math covered by core and API tests), retention-planner (API stubbed so no account setting is read or changed; covers assumptions, budget result, exhaustion, error, and the apply/restore flow including refusing to restore after an outside change), share-channels (the four flows render and the publish form validates; engine behavior covered by core vitest), study-session (rendered check over mocked API; selection logic covered by core, API and e2e).

Repo placement: `apps/web/tests/ui/` (embodied-learning, feedback-studio, implementation-intentions, readiness, retention-planner, share-channels, study-session specs).

Rules:

- Studio specs exercise the page the way a learner does.
- Rendered checks mock the API; logic coverage stays in core/API/e2e tiers.
- Retention planner never touches a real account setting, and restore-after-outside-change must refuse.

Acceptance:

- [x] Seven studio/page browser specs with recorded scopes

Baseline: Implemented. Studio browser specs shipped.

Dependencies: the studio entries each spec names; PLAT-1861 (the shared harness).

Notes: With this entry the Playwright suite is fully specced: 27 specs across the six groups of this batch.

---

_Batch 174, file 3 of 3. Entries PLAT-1871 through PLAT-1875. Sources: apps/web/tests/ui heads (leagues trio, course-authoring, depth-courses-search, exam-prep, final-set, arena-3d, quick-review, review-explicit, and the studio specs), 2026-11-29._
