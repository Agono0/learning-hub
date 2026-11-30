# 50.15 Deck handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/decks/route.ts`, `decks/[id]/route.ts` and `packages/db/src/repos/stats.ts` (`getDeckSummaries`). The deck doctor route is specced separately in `06-deck-doctor-handler.md` (DKD); this file covers the two plain deck routes, which have no inventory entry in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### DKV-101 Listing decks with live counts

- **Parent / sub-features:** DKV (deck handlers). Children: DKV-102..104.
- **What it does:** `GET /api/decks` lists every deck with its card total, due count and new-card count, ordered by name.
- **Rules and edge cases:**
  1. The aggregate SQL exists exactly once, in `getDeckSummaries` (`packages/db/src/repos/stats.ts` line 197), shared with the headless server.
  2. `due` counts unsuspended cards with `due <= now`; `newCards` counts state 0 cards, SUSPENDED ONES INCLUDED (there is no suspended check on that sum, unlike `due`).
  3. `hasCustomWeights` derives as `fsrsWeights` being an array of exactly 21 numbers; a 17 or 19 element legacy vector stored by an older client reports false even though it is non-null.
  4. The route takes no parameters and is not wrapped in `withRoute`; the response is the bare `{ decks }`.
- **Data:** reads `decks` left-joined with `cards`.
- **API and events:** `GET /api/decks`. No events.
- **UI:** the decks page (`apps/web/app/decks/page.tsx`).
- **Repo placement:** `apps/web/src/server/handlers/decks/route.ts` GET; `getDeckSummaries` in `packages/db/src/repos/stats.ts`.
- **Dependencies:** RVQ-101 (the same due semantics drive the queue).
- **Acceptance:**
  - [ ] A suspended new card counts in `newCards` but not in `due` (current behavior).
  - [ ] Decks order by name ascending.
- **Test plan:** repo test for the two count semantics; handler smoke via `apps/web/tests/routes-smoke.test.ts`.
- **Sources:** the header files (read).
- **Baseline:** [x] works as described; rule 2's asymmetry is flagged for the owner.
- **Arabic and RTL:** deck names sort by SQLite's default collation, so Arabic names order by code point, not locale rules.

### DKV-102 Creating a deck: unique names, gentle defaults

- **Parent / sub-features:** DKV. Parent DKV-101.
- **What it does:** `POST /api/decks` creates a deck with a name, optional description and emoji.
- **Rules and edge cases:**
  1. `name` must trim to at least one character; whitespace-only names are 400.
  2. Name uniqueness is enforced by a pre-insert lookup: an existing deck with the same name answers 409 `deck name already exists` AND returns the existing deck row, so the client can offer to open it.
  3. Defaults: `description` null, `emoji` 📚. No retention, weights or delay settings are accepted at creation; those come through PATCH.
  4. The response is 201 `{ ok: true, deck }`.
- **Data:** writes `decks`.
- **API and events:** `POST /api/decks`. No events.
- **UI:** the decks page.
- **Repo placement:** `apps/web/src/server/handlers/decks/route.ts` POST.
- **Dependencies:** DKV-103.
- **Acceptance:**
  - [ ] Creating "Bio" twice answers 409 with the first deck in the body.
  - [ ] `"   "` as a name answers 400.
- **Test plan:** handler tests for the 400 and 409 paths.
- **Sources:** the header files (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior; Arabic names work and dedupe exactly.

### DKV-103 Editing a deck: clamped retention, nullable overrides

- **Parent / sub-features:** DKV. Parent DKV-101.
- **What it does:** `PATCH /api/decks/[id]` edits name, description, emoji and the FSRS overrides that steer the review pipeline.
- **Rules and edge cases:**
  1. The id must be a positive integer (`parseId`), else 400; a missing deck is 404 `not found`.
  2. `desiredRetention` uses three-state semantics: absent keeps, null clears to the global default, a number is CLAMPED to 0.5..0.97 (not rejected), matching the scheduler clamp in `getScheduler`.
  3. `fsrsWeights` validates through `fsrsWeightsSchema` from core: absent keeps, null clears, otherwise the schema's own rules apply (17, 19 or 21 element vectors migrate per FSO-103).
  4. `delayedFeedback` flips the deck's blind grading (Butler and Roediger 2008); absent keeps.
  5. `name` applies only when it trims non-empty (`body.name?.trim() || existing.name`), so a whitespace name silently keeps the old one rather than failing. There is NO uniqueness check on rename, unlike create: two decks can end up sharing a name.
  6. `description` accepts null to clear; `emoji` ignores null (`??` keeps existing).
- **Data:** writes `decks`.
- **API and events:** `PATCH /api/decks/[id]`. No events.
- **UI:** the decks page settings panel; retention and weights consumed by RVQ-104 and FSO-101.
- **Repo placement:** `apps/web/src/server/handlers/decks/[id]/route.ts` PATCH; `fsrsWeightsSchema` in `packages/core/src/fsrs-optimizer.ts`.
- **Dependencies:** DKV-102; FSO-103 (the same schema on the optimizer route).
- **Acceptance:**
  - [ ] `desiredRetention: 0.99` stores 0.97.
  - [ ] `desiredRetention: null` returns the deck to the global default.
  - [ ] Renaming to an existing deck's name succeeds (current behavior, flagged).
- **Test plan:** handler tests for the clamp and the null semantics; a test pinning the rename-without-uniqueness behavior.
- **Sources:** the header files (read).
- **Baseline:** [~] works; the unchecked rename collision is an open question for the owner.
- **Arabic and RTL:** no direction-specific behavior.

### DKV-104 Deleting a deck: cascading cards, tombstoned name

- **Parent / sub-features:** DKV. Parent DKV-101.
- **What it does:** `DELETE /api/decks/[id]` removes the deck and every card in it, and records a tombstone so sync does not resurrect it.
- **Rules and edge cases:**
  1. Id parsing and the 404 match DKV-103.
  2. The natural key for the tombstone is computed BEFORE the delete from `{ name }` alone (`computeRecordNaturalKey('decks', { name })`).
  3. Cards and deck delete in ONE transaction, cards first, so a failure leaves both.
  4. Card rows are hard-deleted; no per-card tombstones are recorded for the cascade (unlike CDK-105's single-card delete), so a multi-device sync can reintroduce individual cards of a deleted deck while the deck itself stays tombstoned (flagged).
  5. The response is `{ ok: true }` with no counts.
- **Data:** deletes from `cards` and `decks`; writes a deletion tombstone.
- **API and events:** `DELETE /api/decks/[id]`. No events.
- **UI:** the decks page.
- **Repo placement:** `apps/web/src/server/handlers/decks/[id]/route.ts` DELETE; tombstone helpers in `packages/db`.
- **Dependencies:** CDK-104 and CDK-105 (the card-side delete paths).
- **Acceptance:**
  - [ ] Deleting a deck with 50 cards removes both deck and cards atomically.
  - [ ] The deck name tombstone exists after the delete.
- **Test plan:** handler test with seeded cards; a tombstone assertion.
- **Sources:** the header files (read).
- **Baseline:** [~] works; the missing per-card tombstones on cascade are an owner note.
- **Arabic and RTL:** no direction-specific behavior.
