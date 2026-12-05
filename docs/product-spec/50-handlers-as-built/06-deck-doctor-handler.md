# 50.6 Deck Doctor handler (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/decks/doctor/route.ts` (re-exported by `apps/web/app/api/decks/doctor/route.ts`), the diagnosis code in `packages/core/src/doctor.ts` (`diagnoseDeck`, `calculateHealthScore`, `LEECH_LAPSE_THRESHOLD`) and the sheet that calls it, `apps/web/src/components/DeckDoctorSheet.tsx`. The inventory entry in `25-platform-specific/229-decks-focus-routes.md` states the route in a few lines (diagnose, apply in one transaction, no grading state). These entries state the numbers, the action rules and the gaps between the action payload and what is applied. Nothing here was run; `apps/web/tests/decks-doctor.test.ts` was read for coverage only.

### DDR-101 Diagnosing a deck: health score, leeches and the action list

- **Parent / sub-features:** DDR (Deck Doctor handler). Children: DDR-102, DDR-103.
- **What it does:** `GET /api/decks/doctor?deckId=` reads one deck and all of its cards and returns a diagnosis: a health score from 0 to 100, lint findings per card, a list of proposed actions, generation suggestions for hard cards and card counts. It changes nothing.
- **Rules and edge cases:**
  1. `deckId` is coerced to a positive integer. A missing or invalid value fails validation with 400. An unknown deck returns 404 with `{ error: 'Deck not found' }`.
  2. Every card of the deck is read, suspended cards included, with no limit. All of them are linted.
  3. A leech is a card with 8 or more lapses (`LEECH_LAPSE_THRESHOLD`). A card with no lapse value counts as 0.
  4. The score starts at 100 and loses 5 per error finding, 2 per warning, 0.5 per info finding and 4 per leech, rounded and clamped to 0 to 100. An empty deck scores 100. Because penalties are per finding, a deck of a few cards with several findings each reaches 0 quickly.
  5. `cleanCards` counts cards with no finding and fewer than 8 lapses.
  6. Actions are built in this order. A rename to "Comprehensive Deck" when the trimmed lowercase name is one of "untitled", "new deck", "deck", "default", "cards" or is 2 characters or fewer. A suspend for each leech that is not already suspended. A delete for the higher id of each near-duplicate pair found by rule W6 (one delete per pair). A regenerate-cloze for each basic card flagged by rule W11. Then one manual action per remaining rule, listing the card ids and a hint.
  7. The sibling id of a W6 pair is read from the finding message with the pattern `card (\d+)`. When the message has no id, no delete action is proposed for that finding.
  8. Cards with 4 or more lapses also get a generation suggestion, so the suggestion list starts at a lower bar than the leech rule.
- **Data:** reads `decks` (id, name, description) and `cards` (id, deck, type, content, source, tags, suspended, lapses, reps).
- **API and events:** returns the `DeckDiagnosis` object as JSON. No events.
- **UI:** `DeckDoctorSheet.tsx` fetches the diagnosis when the sheet is open and a deck is chosen (query key `deck-doctor`). It splits actions into One-Click Fixes (non-manual) and manual hints.
- **Repo placement:** handler lines 21 to 23 and 56 to 113; `packages/core/src/doctor.ts` lines 84 to 308.
- **Dependencies:** the card linter used by `lintDeck`; deck and card tables from `@learning-hub/db`.
- **Acceptance:**
  - [ ] An unknown deck id returns 404 and a non-numeric one returns 400.
  - [ ] A deck with no cards scores 100 and proposes no actions.
  - [ ] A card with 8 lapses that is not suspended yields a suspend action; the same card already suspended does not, though it still counts as a leech in the score.
  - [ ] Target: the score is bounded per card so one noisy card cannot drive a large deck to 0; the present formula is per finding and documents the present state.
- **Test plan:** the existing test checks that a seeded deck returns a score, findings and actions, 404 for an unknown deck and 400 for a bad query. Add unit cases for the 8-lapse edge (7 and 8), the generic-name list and the unmatched W6 message.
- **Sources:** the files above (read).
- **Baseline:** [x] works as described; the per-finding penalty is a design choice, not a defect, until the target above is adopted.
- **Arabic and RTL:** names and card text are passed to the linter as stored. The generic-name list is English only, so an Arabic placeholder name such as one meaning "untitled" is never proposed for a rename.

### DDR-102 Applying fixes: one transaction, per-action status

- **Parent / sub-features:** DDR. Parent DDR-101.
- **What it does:** `POST /api/decks/doctor` applies a list of mechanical actions to one deck inside a single database transaction and reports, for each action, whether it was applied or skipped.
- **Rules and edge cases:**
  1. The body needs a positive `deckId` and a non-empty `actions` array. An empty array, an unknown `kind` or a non-positive id fails validation with 400.
  2. Four kinds are accepted: `suspend-card`, `delete-card`, `regenerate-cloze` and `rename-deck`. The `manual` kind that the diagnosis returns is not accepted, so a client must filter it out before posting (the sheet does).
  3. The deck must exist, otherwise 404. Existence is checked before the transaction starts.
  4. Actions run in the order sent. Card actions only match a card in the posted deck; a card id from another deck is reported as skipped and left untouched.
  5. The response is `{ ok: true, deckId, appliedCount, summary }`, where each summary row has `kind`, `targetId` and `status` of `applied` or `skipped`. `appliedCount` counts the applied rows. The call returns 200 even when every action was skipped.
  6. If any step throws, the transaction rolls back and none of the actions persist; the error goes through `withRoute`. A skip is not an error and does not roll anything back.
  7. The `rule` string on each action is required but is not checked against any list and is not stored.
  8. The route reads and writes only `cards` and `decks` fields named in DDR-103 plus the tombstone table; it does not touch memory state, review logs or XP.
- **Data:** writes `cards` (suspended, type, content, delete) and `decks` (name); writes a deletion tombstone through `recordDeletionTombstone`.
- **API and events:** the POST response above. No events; the sheet invalidates the `deck-doctor`, `cards` and decks queries on success and shows "Applied N fix(es) successfully."
- **UI:** "Apply Safe Fixes" posts every non-delete action in one call. A delete is posted alone, after a confirm step (`confirmDeleteId`). The sheet shows `appliedCount` and does not list skipped rows.
- **Repo placement:** handler lines 25 to 54 and 115 to 207; sheet lines 54 to 70 and 181 to 270.
- **Dependencies:** DDR-101 (the actions come from the diagnosis); `withTransaction` and the tombstone helper in `@learning-hub/db`.
- **Acceptance:**
  - [ ] A request with one valid and one cross-deck card id returns 200 with one applied and one skipped row.
  - [ ] A request whose second action throws leaves the first action's change unwritten.
  - [ ] A body with a `manual` action returns 400.
  - [ ] Target: the sheet reports skipped actions to the learner; today it reports only the applied count and documents the present state.
- **Test plan:** the existing test applies four actions at once and checks all four effects and `appliedCount` of 4, and checks 400 for an empty list. Add cases for a cross-deck id, a repeated delete of the same card and a forced mid-transaction error.
- **Sources:** the files above (read).
- **Baseline:** [x] works; the skip-only 200 and the unchecked `rule` field are as-built behavior.
- **Arabic and RTL:** not applicable to the route; the sheet text is English only.

### DDR-103 What each action really changes

- **Parent / sub-features:** DDR. Parent DDR-102.
- **What it does:** records, action by action, what the handler writes and where the written result differs from what the payload suggests.
- **Rules and edge cases:**
  1. `suspend-card` sets `suspended` to true for the card in the posted deck. The status is `applied` when the update matches a row, so a card that is already suspended is reported as applied.
  2. `delete-card` reads the card in the posted deck, deletes it, then records a deletion tombstone from its natural key (deck, source key, type, content). The tombstone is written only when a natural key is computed. A missing card is skipped. Deleting the same card twice in one request gives applied then skipped.
  3. `regenerate-cloze` works only on a `basic` card that has basic content. It trims front and back and rewrites the card as a cloze with text `front: {{c1::back}}`, one answer (the trimmed back) and mode `basic`. Any other card type is skipped. The card keeps its id, deck, tags, source and memory state, so lapses and due date carry over to the new cloze form.
  4. `rename-deck` ignores the `deckId` inside the action and renames the deck named by the top-level `deckId`. The new name is not trimmed and is only checked for length 1 or more, so a name of spaces is accepted. The `to` value in a proposal is "Comprehensive Deck", which is a placeholder, not a descriptive name.
  5. The regenerated cloze is built from the front and back text only. Images, audio, extra fields or a back that already contains markup are not handled; a back with several facts becomes one long blank.
  6. The `reason` text on a delete proposal is shown by the client only; the POST schema has no field for it.
- **Data:** `cards.suspended`, `cards.type`, `cards.content`, card rows (delete), tombstone rows, `decks.name`.
- **API and events:** none beyond DDR-102.
- **UI:** the sheet's rename, suspend, delete and cloze buttons post a single action each, and "Apply Safe Fixes" posts the batch.
- **Repo placement:** handler lines 128 to 195; `packages/core/src/doctor.ts` lines 309 to 350 holds a separate `applyDoctorAction` helper (a database-neutral description of the same operations).
- **Dependencies:** DDR-102; `computeRecordNaturalKey` and `recordDeletionTombstone`.
- **Acceptance:**
  - [ ] After a delete, the natural key of the removed card has a tombstone and the card id no longer exists.
  - [ ] After a cloze regeneration, the card has type `cloze`, the same id and unchanged lapses and due date.
  - [ ] A rename posted with a different `deckId` inside the action still renames only the top-level deck.
  - [ ] Target: a whitespace-only name is rejected with 400; today it is accepted and documents the present state.
- **Test plan:** the existing test checks suspension, deletion, cloze type and text, and the new deck name. Add a check for the tombstone, for an already-suspended card, for a non-basic card in a cloze action and for a whitespace name.
- **Sources:** the files above (read). The helper at `doctor.ts` 309 to 350 was read but the route does not call it.
- **Baseline:** [x] works; the unused neutral helper and the untrimmed rename are as-built gaps.
- **Arabic and RTL:** the cloze text joins front and back with an ASCII colon and a space regardless of text direction, so an Arabic front reads with the colon on its visual left.
