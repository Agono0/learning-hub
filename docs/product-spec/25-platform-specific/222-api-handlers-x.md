# Platform: API handlers X (from-text mining, quick review, review stats, review undo, share import)

**Status:** reachable - `apps/web/src/server/handlers/cards/from-text/route.ts` exists and the import graph reaches it; `apps/web/tests/review-undo-route.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{cards/from-text/route.ts,hud/quick-review/route.ts,review/stats/route.ts,review/undo/route.ts,share/import/route.ts}` (read this session).

### PLAT-1520 Cards from text route contract

- **What it does:** cards/from-text/route.ts (68 lines) is `POST /api/cards/from-text`: sentence mining, turning free text (a note, a highlight, pasted material) into cloze card drafts for preview-then-save.
- **Repo placement:** `apps/web/src/server/handlers/cards/from-text/route.ts`.
- **Rules:**
  - Mode ai uses the cloze-generator feature when a provider is configured and falls back to the manual heuristic otherwise; mode manual always uses the heuristic in `packages/core/src/sentence-mining.ts`.
  - Drafts are never saved here: the client saves picked ones via POST /api/cards, so the learner stays the editor.
- **Acceptance:**
  - [ ] Manual mode never requires a provider.
  - [ ] This route writes no card rows.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cards/from-text/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` cloze candidates; `@/lib/ai`.
- **Notes:** Preview-then-save is the recorded editorial rule.

### PLAT-1521 HUD quick review route contract

- **What it does:** hud/quick-review/route.ts (17 lines) returns top due cards for fast desktop HUD micro-review.
- **Repo placement:** `apps/web/src/server/handlers/hud/quick-review/route.ts`.
- **Rules:**
  - Limit defaults to 3, capped at 10; reads through `getDueCardsForAudio`.
- **Acceptance:**
  - [ ] The limit cap holds at 10.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/hud/quick-review/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` due-cards repo.
- **Notes:** Feeds the HUD micro-review loop in DISC-890's family.

### PLAT-1522 Review stats route contract

- **What it does:** review/stats/route.ts (29 lines) returns true retention (from the append-only revlog via v_true_retention), today's review counts, and the 30-day due forecast.
- **Repo placement:** `apps/web/src/server/handlers/review/stats/route.ts`.
- **Rules:**
  - All aggregations come from the shared stats repo so the web app, headless server, MCP, and CLI answer identically.
  - Wrapped in the ApiError envelope; the header notes it was the last bare-JSON route, so every /api route now fails with the same error shape (the header's TD-08 label is recorded descriptively).
- **Acceptance:**
  - [ ] All four surfaces return identical stats.
  - [ ] Errors use the shared envelope.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/review/stats/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` stats repos.
- **Notes:** Cross-surface consistency is the point of the shared repo.

### PLAT-1523 Review undo route contract

- **What it does:** review/undo/route.ts (67 lines) restores a card row to its pre-review state from the client-posted preReview snapshot plus optional revlogId.
- **Repo placement:** `apps/web/src/server/handlers/review/undo/route.ts`.
- **Rules:**
  - Strictly append-only: never runs DELETE FROM revlog; instead records an undo tombstone in `revlog_undos` via `undoCardReview`, which derived views (v_true_retention, v_daily_reviews), analytics, and the FSRS-6 optimizer automatically exclude.
  - Conflicts surface as `UndoConflictError`; the header's numbered hard-rule citation is recorded descriptively.
- **Acceptance:**
  - [ ] No revlog row is ever deleted.
  - [ ] Tombstoned undos disappear from derived views.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/review/undo/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` undo repo.
- **Notes:** Tombstones keep the ledger append-only.

### PLAT-1524 Share import route contract

- **What it does:** share/import/route.ts (147 lines) imports a deck or course from an lh-share/v1 envelope or base64 string.
- **Repo placement:** `apps/web/src/server/handlers/share/import/route.ts`.
- **Rules:**
  - Share strings come from other people, so their payload validates exactly like first-party input: every card through `validateCardContent`, courses through the LHCF parser; any invalid item rejects the whole import with 422 and path-addressed errors, so nothing is half-imported.
  - Envelopes decode through `decodeShareString` and `shareEnvelopeSchema`.
- **Acceptance:**
  - [ ] One invalid item rejects the entire import with 422.
  - [ ] Errors address the failing path.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/share/import/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` share and curriculum parsing.
- **Notes:** Sibling of share/export in PLAT-1501.
