# Platform: API handlers R (spatial palace 3d, starter, streaks, study plan, study session preview)

Grounded in `apps/web/src/server/handlers/{spatial/palace-3d/route.ts,starter/route.ts,streaks/route.ts,study-plan/route.ts,study-session/preview/route.ts}` (read this session).

### PLAT-1505 Spatial palace 3d route contract

- **What it does:** spatial/palace-3d/route.ts (65 lines) is `/api/spatial/palace-3d`: 3D spatial memory palace scenes, archetypes, and loci layout.
- **Repo placement:** `apps/web/src/server/handlers/spatial/palace-3d/route.ts`.
- **Rules:**
  - A 3D scene is a view of an existing 2D palace: its loci are the palace's own items with their real card links.
  - GET with a palaceId returns the saved scene, or unsaved, a layout generated from the palace's items; with an archetype it returns a fresh preview layout; GET never writes, per the header.
  - POST saves a scene, answering 404 when the palace does not exist; layouts generate through `generateArchetypeLoci` and validate against `palace3dSceneSchema` from core.
- **Acceptance:**
  - [ ] GET never writes.
  - [ ] Saving against a missing palace is a 404.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/spatial/palace-3d/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` palace layout; `@learning-hub/db` palace repos.
- **Notes:** The 2D palace base is DISC-977; the spatial studio is PLAT-1403.

### PLAT-1506 Starter route contract

- **What it does:** starter/route.ts (32 lines) is `/api/starter`: the runtime-neutral starter course library and curated seed installer.
- **Repo placement:** `apps/web/src/server/handlers/starter/route.ts`.
- **Rules:**
  - Works identically on web (Node) and the Windows/Android Tauri web worker (OPFS), per the header.
  - GET returns the catalog status through `getStarterCatalogStatus`; POST validates seedCore (default true) and up to 20 course slugs (1-80 chars each), then installs through `installStarterPack` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] Installs are idempotent against the catalog status.
  - [ ] Slug lists over 20 are rejected.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/starter/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` starter pack.
- **Notes:** Seeded content, not user data.

### PLAT-1507 Streaks route contract

- **What it does:** streaks/route.ts (61 lines) is `GET /api/streaks`: streak state plus XP/level summary plus fresh-start banner info.
- **Repo placement:** `apps/web/src/server/handlers/streaks/route.ts`.
- **Rules:**
  - The streak row is get-or-create: select the single row, insert a default when missing.
  - Levels compute through `computeLevel`, fresh-start detection through `isFreshStartMoment`, and day keys through `dayKey`, all from core; streak updates go through `updateStreakInTx` inside `withTransaction`.
- **Acceptance:**
  - [ ] A first call creates the streak row.
  - [ ] The level derives from XP through core only.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/streaks/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` streaks and xpEvents; core level helpers.
- **Notes:** Surfaced in the dashboard payload (PLAT-1472) and Today hero (DISC-905).

### PLAT-1508 Study plan route contract

- **What it does:** study-plan/route.ts (92 lines) is `/api/study-plan`: the M4 study planner (milestone label recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/study-plan/route.ts`.
- **Rules:**
  - GET returns the saved plan if any plus the live facts to build one: active courses with remaining hours, upcoming exams, saved weeklyMinutes.
  - POST rebuilds and saves the weekly template (weeklyMinutes, restDay); courses and exams come from the DB, never from the client, per the header.
  - GET with `format=ics` returns the saved plan as an iCalendar file of all-day events for the next 8 weeks, download-friendly via Content-Disposition.
- **Acceptance:**
  - [ ] Plan inputs never trust client-supplied courses or exams.
  - [ ] The ICS export covers 8 weeks of all-day events.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/study-plan/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` study plan repos.
- **Notes:** The calendar feed (DISC-955) includes these blocks.

### PLAT-1509 Study session preview route contract

- **What it does:** study-session/preview/route.ts (46 lines) is `/api/study-session/preview`: choose a bounded set of cards by deck, tag, state, lapses, due window, and estimated recall, and get the review queue link for exactly that list.
- **Repo placement:** `apps/web/src/server/handlers/study-session/preview/route.ts`.
- **Rules:**
  - Read-only: it does not schedule, review, or change any card; at most 100 cards come back (the review queue's explicit-list cap), so Start never truncates; every response carries assumptions and a per-filter funnel, per the header.
  - Preview runs through `runStudySession` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] Previews never exceed the 100-card cap.
  - [ ] The per-filter funnel shows what each filter removed.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/study-session/preview/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` study session runner.
- **Notes:** Client side is the study session studio (DISC-920); the re-check-on-start rule lives there.
