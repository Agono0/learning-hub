# 09.70 Merging shared decks

**Status:** reachable - `packages/db/src/schema.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks, noteBullets with `cardId`) and `packages/db/src/sync.ts` (`mergeBackup`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. An owner combines two decks of one workspace into one. This is a person-driven merge, not the sync merge.

### COL-730 Choosing what to merge

- **Parent / sub-features:** parent COL-163, children COL-730.1 to COL-730.2
- **What it does:** An owner picks a source deck and a target deck.
- **Rules and edge cases:**
  1. Both decks must be in the same workspace and the owner must be an owner or editor of both.
  2. The target keeps its id, name and members.
  3. The source is left as it was until the merge is confirmed.
  4. A deck with an open challenge or goal shows a warning (COL-670, COL-600).
  5. The source and target cannot be the same deck.
  6. A test asserts the same-workspace and same-deck refusals.
- **Data:** none; new migration, number assigned at implementation, if a merge job row is used.
- **API and events:** `POST /api/decks/:id/merge`; event `deck.merge_started`.
- **UI:** a merge action in deck settings.
- **Repo placement:** `packages/core/src/decks/merge-plan.ts` (new).
- **Dependencies:** COL-163, COL-600
- **Acceptance:**
  - [ ] Same workspace only.
  - [ ] Source is untouched until confirm.
  - [ ] Warnings show.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No deck merge exists; `mergeBackup` in `packages/db/src/sync.ts` merges backups, not decks.
- **Arabic and RTL:** Deck names keep their own direction.

### COL-731 The preview

- **Parent / sub-features:** parent COL-730, children COL-731.1 to COL-731.2
- **What it does:** Shows what will happen before anything changes.
- **Rules and edge cases:**
  1. The preview lists cards to add, cards that look duplicate and cards that conflict by id.
  2. Counts show for each class.
  3. Nothing is written during preview.
  4. A preview expires after 15 minutes (proposal).
  5. A preview is recomputed if either deck changes.
  6. A test asserts that preview writes nothing.
- **Data:** a short-lived preview token.
- **API and events:** `GET /api/decks/:id/merge/preview`.
- **UI:** a preview panel.
- **Repo placement:** `packages/core/src/decks/merge-preview.ts` (new).
- **Dependencies:** COL-730
- **Acceptance:**
  - [ ] Three classes counted.
  - [ ] No writes.
  - [ ] Expiry holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No preview exists.
- **Arabic and RTL:** Counts use Western digits.

### COL-732 Duplicates

- **Parent / sub-features:** parent COL-730, children COL-732.1 to COL-732.2
- **What it does:** States how likely duplicates are handled.
- **Rules and edge cases:**
  1. Two cards are likely duplicates when front and back text match after trimming and case folding.
  2. The owner chooses per card: keep both, keep target, or keep source.
  3. A bulk choice applies to all duplicates.
  4. Default is keep both so nothing is lost.
  5. Similarity beyond exact match is not used.
  6. A test asserts that default keeps both.
- **Data:** none.
- **API and events:** none.
- **UI:** a per-card choice list.
- **Repo placement:** `packages/core/src/decks/merge-duplicates.ts` (new).
- **Dependencies:** COL-730
- **Acceptance:**
  - [ ] Exact match only.
  - [ ] Default keeps both.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No duplicate rule exists.
- **Arabic and RTL:** Folding ignores Arabic diacritics.

### COL-733 Members and schedules

- **Parent / sub-features:** parent COL-730, children COL-733.1 to COL-733.2
- **What it does:** States what happens to study state.
- **Rules and edge cases:**
  1. Members of the source who lack target access are not added; the owner is told how many.
  2. Schedules for source cards move with the cards (HIS-533).
  3. A duplicate resolved to keep target keeps the target schedule.
  4. A duplicate resolved to keep source takes the source schedule for members who had one.
  5. Ratings of the source deck are not merged (COL-612).
  6. A test asserts the schedule choice for duplicates.
- **Data:** none.
- **API and events:** none.
- **UI:** a members note in the preview.
- **Repo placement:** `packages/core/src/decks/merge-members.ts` (new).
- **Dependencies:** COL-730, HIS-533, COL-612
- **Acceptance:**
  - [ ] Schedules follow cards.
  - [ ] Ratings are not merged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No merge study rules exist.
- **Arabic and RTL:** None.

### COL-734 Running the merge

- **Parent / sub-features:** parent COL-730, children COL-734.1 to COL-734.2
- **What it does:** States the commit.
- **Rules and edge cases:**
  1. The merge runs as one job and either completes or changes nothing.
  2. It records card edits as a move with the source deck id (HIS-500).
  3. The source deck is archived, not deleted, with a link to the target.
  4. Members are notified once with the card count.
  5. A second merge on the same source is refused while archived.
  6. A test asserts all-or-nothing.
- **Data:** a merge job row.
- **API and events:** events `deck.merge_done`, `deck.merge_failed`.
- **UI:** a progress state.
- **Repo placement:** `packages/core/src/decks/merge-run.ts` (new).
- **Dependencies:** COL-730, HIS-500
- **Acceptance:**
  - [ ] Atomic.
  - [ ] Source archived.
  - [ ] One notice.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No merge job exists.
- **Arabic and RTL:** The notice is Arabic-ready.

### COL-735 Undoing a merge

- **Parent / sub-features:** parent COL-730, children COL-735.1 to COL-735.2
- **What it does:** States the way back.
- **Rules and edge cases:**
  1. An owner can undo within 14 days (proposal) if the target has not had more than 100 edits since (proposal).
  2. Undo restores the source deck and returns its cards.
  3. Cards edited since stay in the target with their edits.
  4. Undo is recorded with actor and time.
  5. After the window undo is refused with the reason.
  6. A test asserts the window and edit limit.
- **Data:** none.
- **API and events:** `POST /api/decks/:id/merge/undo`.
- **UI:** an undo action.
- **Repo placement:** `packages/core/src/decks/merge-undo.ts` (new).
- **Dependencies:** COL-730, HIS-194
- **Acceptance:**
  - [ ] Window holds.
  - [ ] Edited cards stay.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No merge undo exists.
- **Arabic and RTL:** The reason text is Arabic-ready.
