# Web test contracts: explicit review card lists, undo guard, and unified search

Grounded in `apps/web/tests/{review-card-ids,review-undo-route,search-nl-api,search-tasks-unified}.test.ts` (read this session).

### PLAT-1141 Review explicit card-ids suite contract

- **What it does:** tests/review-card-ids.test.ts (126 lines) pins GET /api/review?cardIds=... for exam prep days: an explicit card list that keeps eligibility checks, stays inside the chosen deck, is validated and capped, and never writes.
- **Repo placement:** `apps/web/tests/review-card-ids.test.ts` over `src/server/handlers/review/route` and `src/server/handlers/review/card-ids`.
- **Rules:**
  - `parseCardIds` treats an absent param as no list; a well-formed comma list parses to ids; empty segments, zero, negatives, fractions, non-numerics, duplicates, and whitespace-only input all fail; a list longer than MAX_EXPLICIT_CARD_IDS fails.
  - With no list, the ordinary queue is untouched: `explicit` is false, earlyCount is 0, only due cards come back.
  - With a list, exactly those cards return in the order given, even when not due; not-due cards count into earlyCount and previews are present.
  - Eligibility is not bypassed: unknown, suspended, and buried cards reject the whole request with 400 and the response names every offending id.
  - A list cannot escape the chosen deck: deckId plus a card from another deck returns 400 naming the out-of-scope card.
  - Duplicate, malformed, empty, and over-long (101 id) lists each return 400.
  - Reads never write: the cards and revlog tables are byte-identical before and after successful and failing reads.
- **Acceptance:**
  - [ ] Order preservation and earlyCount semantics hold for a mixed due/far list.
  - [ ] Cross-deck escape is rejected naming only the out-of-scope card.
- **Baseline:** [x] Implemented: `apps/web/tests/review-card-ids.test.ts` shipped.
- **Dependencies:** PLAT-983, DISC-330, DISC-460.
- **Notes:** The naming-the-offenders response is what lets the exam-prep UI show which cards dropped out and why.

### PLAT-1142 Review undo guard suite contract

- **What it does:** tests/review-undo-route.test.ts (136 lines) pins POST /api/review/undo: the normal undo path, and 409/400 guards for stale, replayed, cross-card, forged, and out-of-range undo payloads that leave the card untouched.
- **Repo placement:** `apps/web/tests/review-undo-route.test.ts` over `src/server/handlers/review/undo/route` and `@learning-hub/db` `executeReview`.
- **Rules:**
  - The happy path undoes the latest review: 200 with revlogUndone true and the card back to its pre-review counters (reps 0 in the fixture).
  - A stale undo (a newer review happened since) returns 409 and the card row is unchanged, field for field.
  - A replayed undo body after a newer review returns 409 with the card unchanged.
  - A revlogId that belongs to another card returns 409 with the target card unchanged.
  - A forged preReview (reps bumped by 5) returns 400 with the card unchanged.
  - An out-of-range preReview (difficulty 99) returns 400 with the card unchanged.
  - Every failure path compares the full card row, not a subset of fields.
- **Acceptance:**
  - [ ] Happy-path undo restores pre-review state.
  - [ ] All five guard paths leave the card row deep-equal to its pre-request state.
- **Baseline:** [x] Implemented: `apps/web/tests/review-undo-route.test.ts` shipped.
- **Dependencies:** PLAT-1141, DISC-449, DISC-460.
- **Notes:** Undo is a replay surface, so the guard treats the client payload as untrusted: server recomputes, mismatches are conflicts, nothing partial applies.

### PLAT-1143 Search and NL search API suite contract

- **What it does:** tests/search-nl-api.test.ts (118 lines) pins GET /api/search across knowledge surfaces and POST /api/search/nl: manual mode as a deterministic keyword plan and graceful fallback when AI is unavailable.
- **Repo placement:** `apps/web/tests/search-nl-api.test.ts` over `src/server/handlers/search/route` and `src/server/handlers/search/nl/route`.
- **Rules:**
  - GET /api/search with a keyword returns 200 ok with a hits array that spans surfaces: a seeded note matches by content.
  - An empty query returns 200 ok with an empty hits array, not an error.
  - POST /api/search/nl in manual mode returns ok with usedAI false, needsSetup false, the plan echoing the question in queries, and a hits array.
  - POST /api/search/nl in ai mode with no AI provider configured falls back to the manual plan: ok, usedAI false, needsSetup true, plan containing the question, hits still an array.
  - The suite records the repo convention that every AI feature has a manual mode (its Rule 9) as the reason the fallback exists.
- **Acceptance:**
  - [ ] Manual mode never reports usedAI or needsSetup.
  - [ ] AI mode without a provider still answers with a usable plan and hits.
- **Baseline:** [x] Implemented: `apps/web/tests/search-nl-api.test.ts` shipped.
- **Dependencies:** PLAT-983, PLAT-1141.
- **Notes:** needsSetup true is a signal, not a failure: the response stays 200 so the UI can offer setup inline.

### PLAT-1144 Unified search tasks suite contract

- **What it does:** tests/search-tasks-unified.test.ts (107 lines) pins tasks ranking inside the same /api/search envelope as knowledge surfaces: title and notes matching, done flagging, exclusion rules, and prepend-not-replace ordering.
- **Repo placement:** `apps/web/tests/search-tasks-unified.test.ts` over `src/server/handlers/search/route` with tasks created through the SP repo (`createTaskItem`, `completeTaskItem`).
- **Rules:**
  - An open task found by title returns as a `task` hit with its title, `done: false`, href `/tasks`, and ranks first: tasks prepend the knowledge-surface hits, they never replace them.
  - Task notes match too, and the hit snippet carries the note text.
  - A completed task's hit carries `done: true`.
  - An empty query returns no task hits (no search-everything behavior).
  - Won't-do tasks are excluded from task hits (recorded in the suite header as its scope).
  - The DB is isolated per run via LEARNING_HUB_DB set to a temp file before any db import resolves.
- **Acceptance:**
  - [ ] A title match lands the task hit at position 0 with kind task.
  - [ ] A notes match surfaces the note text in the snippet.
- **Baseline:** [x] Implemented: `apps/web/tests/search-tasks-unified.test.ts` shipped.
- **Dependencies:** PLAT-1143, PLAT-1030.
- **Notes:** Prepend-not-replace is the load-bearing ordering rule: knowledge hits keep their envelope shape and tasks sit ahead of them.
