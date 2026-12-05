# Device sync: images, insights, journal, leagues routes

**Status:** reachable - `apps/web/src/server/handlers/images/route.ts` exists and the import graph reaches it; `apps/web/tests/journal-route.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{images,insights/untested,journal,journal/weekly,leagues}/route.ts` (read this session).

### DISC-1056 Images upload route contract

- **What it does:** images/route.ts (35 lines) uploads an image for occlusion cards.
- **Repo placement:** `apps/web/src/server/handlers/images/route.ts`.
- **Rules:**
  - Bytes persist through the ImageStore port (base64 in the images.data column; no filesystem write); this route only validates (the MIME allow-list and 8 MB cap live here by design) and relays; POST multipart returns id, filename, mime.
- **Acceptance:**
  - [ ] Over-8MB or disallowed MIME is rejected here.
  - [ ] No filesystem writes occur.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/images/route.ts` shipped.
- **Dependencies:** `@/server/storage` ImageStore port.
- **Notes:** Occlusion generation is PLAT-1540.

### DISC-1057 Untested insights route contract

- **What it does:** insights/untested/route.ts (24 lines) is the "Read but never tested" panel: reading sources and notes consumed but producing zero retrieval practice, most-recently-opened first, capped at 20.
- **Repo placement:** `apps/web/src/server/handlers/insights/untested/route.ts`.
- **Rules:**
  - Lives under insights, not analytics, per the header's recorded rationale: a study-behavior diagnosis ("what to change") rather than a performance chart ("how well did you recall"); the SQL filter and cap live in the db repo.
- **Acceptance:**
  - [ ] Only zero-practice sources appear.
  - [ ] The cap holds at 20.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/insights/untested/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` insights repo.
- **Notes:** Fluency-illusion detection, kin to PLAT-1549.

### DISC-1058 Journal route contract

- **What it does:** journal/route.ts (59 lines) lists journal entries in a day range (default today) and upserts one entry.
- **Repo placement:** `apps/web/src/server/handlers/journal/route.ts`.
- **Rules:**
  - Days resolve through `calendarDay` and core `dayKey` with the client tzOffset; entries validate through `validateJournalEntry`; the AI sub-route is separate.
- **Acceptance:**
  - [ ] Range reads honor tzOffset.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/journal/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` journal validation; `@learning-hub/db`.
- **Notes:** journal/ai was specced in DISC-960's cohort.

### DISC-1059 Journal weekly route contract

- **What it does:** journal/weekly/route.ts (64 lines) aggregates the journal week: focus sessions, habit logs, and journal entries folded through core `aggregateWeek`, anchored to Monday.
- **Repo placement:** `apps/web/src/server/handlers/journal/weekly/route.ts`.
- **Rules:**
  - The week anchors to Monday computed through `dayKey` with the client tzOffset.
- **Acceptance:**
  - [ ] Weeks start Monday in the client's timezone.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/journal/weekly/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` week aggregation.
- **Notes:** Distinct from the weekly review report in PLAT-1514.

### DISC-1060 Leagues route contract

- **What it does:** leagues/route.ts (376 lines) is the competitive study leagues surface (lh-leagues/v1): seasons with divisions and promotion/relegation, duels, and tournaments.
- **Repo placement:** `apps/web/src/server/handlers/leagues/route.ts`.
- **Rules:**
  - All operations go through the shared leagues repository (`packages/db repos/leagues`): awardLeaguePoints, createDuelFromDeck, closeLeagueRound, and siblings.
- **Acceptance:**
  - [ ] Every mutation routes through the shared repo.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/leagues/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` leagues repos.
- **Notes:** Remote league sync is DISC-960's cohort; the envelope version lh-leagues/v1 is recorded.
