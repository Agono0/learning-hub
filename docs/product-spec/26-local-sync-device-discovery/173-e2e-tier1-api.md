# E2E test contracts: tier 1 API features

Grounded in `tests/e2e/tier1-features/{api-curriculum-analytics-reading,api-decks-cards,api-focus-goals-habits,api-notes-ideas-graph,api-review}.test.ts` (read this session).

### DISC-749 E2E curriculum, analytics, and reading API contract

- **What it does:** tests/e2e/tier1-features/api-curriculum-analytics-reading.test.ts (157 lines) drives the curriculum, analytics, reading, highlights, achievements, settings, and streaks routes end to end.
- **Repo placement:** `tests/e2e/tier1-features/api-curriculum-analytics-reading.test.ts` via `helpers/api-client` (callRoute) against the web route handlers, with `@learning-hub/db` tracks, courses, units, and lessons tables.
- **Rules:**
  - Each route is called through callRoute against the real handler and a real database.
  - Curriculum data flows from the db tables into the curriculum route response.
- **Acceptance:**
  - [ ] The pinned route set responds correctly over the seeded database.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/api-curriculum-analytics-reading.test.ts` shipped.
- **Dependencies:** DISC-687, PLAT-1159.
- **Notes:** Tier 1 means core features working through the real stack, not unit seams.

### DISC-750 E2E decks and cards lifecycle contract

- **What it does:** tests/e2e/tier1-features/api-decks-cards.test.ts (179 lines) pins the decks and cards API lifecycle: create, read, update, and delete across the deck and card routes.
- **Repo placement:** `tests/e2e/tier1-features/api-decks-cards.test.ts` over `app/api/decks`, `decks/[id]`, `cards`, and `cards/[id]` routes with CardRow, DeckRow, and DeckSummary row types.
- **Rules:**
  - A deck is created, then cards within it, exercising the full lifecycle in order.
  - Responses match the shared row types the helpers define.
- **Acceptance:**
  - [ ] The lifecycle completes against the real handlers and database.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/api-decks-cards.test.ts` shipped.
- **Dependencies:** DISC-749.
- **Notes:** The lifecycle ordering catches referential bugs that per-route unit tests structurally miss.

### DISC-751 E2E focus, goals, friction, habits contract

- **What it does:** tests/e2e/tier1-features/api-focus-goals-habits.test.ts (181 lines) pins the focus sessions, goals, friction events, habits, and habit check-in routes.
- **Repo placement:** `tests/e2e/tier1-features/api-focus-goals-habits.test.ts` over `app/api/{goals,focus,focus/[id],friction,habits,habits/checkin}` with FocusSessionRow, FrictionEventRow, GoalRow, and HabitRow types.
- **Rules:**
  - Each route round-trips its entity through the real handler.
  - Friction events recorded here are the same signal the extension captures (PLAT-1242).
- **Acceptance:**
  - [ ] All six route surfaces respond with their pinned row shapes.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/api-focus-goals-habits.test.ts` shipped.
- **Dependencies:** PLAT-1242, DISC-749.
- **Notes:** Friction flows from browser to API to report; this suite pins the API leg.

### DISC-752 E2E notes, ideas, and graph contract

- **What it does:** tests/e2e/tier1-features/api-notes-ideas-graph.test.ts (131 lines) pins the notes, ideas, idea evolution, and knowledge graph routes.
- **Repo placement:** `tests/e2e/tier1-features/api-notes-ideas-graph.test.ts` over `app/api/{notes,notes/[id],ideas,ideas/evolve,graph}` with IdeaRow and NoteRow types.
- **Rules:**
  - Notes and ideas create and read back through their routes.
  - The evolve route advances an idea; the graph route exposes the linked structure.
- **Acceptance:**
  - [ ] Created notes and ideas appear in the graph response.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/api-notes-ideas-graph.test.ts` shipped.
- **Dependencies:** DISC-665, DISC-749.
- **Notes:** The graph route is the integration point: notes and ideas that do not link are invisible to it.

### DISC-753 E2E review API contract

- **What it does:** tests/e2e/tier1-features/api-review.test.ts (126 lines) pins POST /api/review: the grade-a-card round trip with its result shape.
- **Repo placement:** `tests/e2e/tier1-features/api-review.test.ts` over the review route, asserting on ok, card, preReview state, revlogId, and intervalDays.
- **Rules:**
  - A review returns the updated card, the pre-review state snapshot, the revlog id, and the new interval.
  - The result shape is pinned by the ReviewResult interface at the top of the suite.
- **Acceptance:**
  - [ ] A grade round-trips with all pinned fields present.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/api-review.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-749.
- **Notes:** preReview in the response is what lets a client undo a grade without a second fetch (PLAT-1142).
