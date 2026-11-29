# 12.44 History of a deck's cards

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks, noteBullets with `cardId`), HIS-190 to HIS-195 (study progress history), HIS-029 (versions), HIS-473 (card source marker), COL-163 (reviewing a shared deck's content). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Study progress has a history. The cards themselves, their front, back and tags, do not. When a card changes, past ratings refer to text that no longer exists. These entries state a card edit record.

### HIS-500 A card edit is recorded

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-500.1 to HIS-500.3
- **What it does:** Records each change to a card's front, back or tags.
- **Rules and edge cases:**
  1. A row holds card id, field, old value, new value, actor and time.
  2. Creating a card writes an initial row with empty old values.
  3. A change that differs only in trailing spaces is not recorded.
  4. A change by import or sync merge names the source as actor (HIS-034).
  5. Edits within 5 minutes by the same actor on the same field become one row (proposal).
  6. A test asserts the whitespace rule and the 5-minute merge.
- **Data:** card edit rows; no new table.
- **API and events:** card update path; event `card.edited`.
- **UI:** a history list on the card editor.
- **Repo placement:** `packages/core/src/history/cards.ts` (new).
- **Dependencies:** HIS-029, HIS-034.
- **Acceptance:**
  - [ ] Six fields per row.
  - [ ] Whitespace-only changes are ignored.
  - [ ] Imports name their source.
  - [ ] Quick edits merge into one row.
- **Test plan:** unit tests per rule; a merge-window test.
- **Sources:** none external; the 5-minute window is our proposal.
- **Baseline:** [ ] Cards hold current text with no edit history.
- **Arabic and RTL:** Card text keeps its own direction in the row.

### HIS-501 A rating on text that changed

- **Parent / sub-features:** parent HIS-500, children HIS-501.1 to HIS-501.2
- **What it does:** States how past ratings relate to the card text they were given on.
- **Rules and edge cases:**
  1. A rating row keeps the card edit row id current at rating time.
  2. A card edited so that its meaning changed can be marked by its editor as a major change.
  3. A major change keeps the review state but flags ratings before it as on older text (HIS-190).
  4. A minor change flags nothing.
  5. Statistics count ratings before a major change as a separate group (HIS-192).
  6. A test asserts the flag and the separate group.
- **Data:** `edit_id` on rating rows; no new table.
- **API and events:** none.
- **UI:** a major-change checkbox on save.
- **Repo placement:** `packages/core/src/history/card-rating.ts` (new).
- **Dependencies:** HIS-500, HIS-190, HIS-192.
- **Acceptance:**
  - [ ] Ratings keep the edit id.
  - [ ] Major changes flag older ratings.
  - [ ] Minor changes flag nothing.
  - [ ] Statistics separate the groups.
- **Test plan:** unit tests per rule; a statistics test.
- **Sources:** none external.
- **Baseline:** [ ] Ratings do not point at card text versions.
- **Arabic and RTL:** The checkbox label is Arabic-ready.

### HIS-502 Restoring an earlier card text

- **Parent / sub-features:** parent HIS-500, children HIS-502.1 to HIS-502.2
- **What it does:** States how a member restores an earlier card value.
- **Rules and edge cases:**
  1. A member with edit access restores one field from any row.
  2. The restore writes a new row and keeps rows between.
  3. A restore on a shared deck notifies no one, because card edits are not a notified class (COL-450).
  4. A restore never changes review state.
  5. A restore of a deleted card is done from trash, not from this list (HIS-194).
  6. A test asserts the new row and the unchanged review state.
- **Data:** none.
- **API and events:** `POST /api/cards/:id/restore`; event `card.edited`.
- **UI:** a restore action per history row.
- **Repo placement:** `packages/core/src/history/card-restore.ts` (new).
- **Dependencies:** HIS-500, HIS-194, COL-450.
- **Acceptance:**
  - [ ] Restoring writes a row.
  - [ ] Review state is unchanged.
  - [ ] No notification is sent.
  - [ ] Deleted cards restore from trash.
- **Test plan:** unit tests per rule; a state test.
- **Sources:** none external.
- **Baseline:** [ ] Card text cannot be restored.
- **Arabic and RTL:** The restore confirmation is Arabic-ready.

### HIS-503 Card edits in a shared deck

- **Parent / sub-features:** parent HIS-500, children HIS-503.1 to HIS-503.2
- **What it does:** States who sees card edits made by others in a shared deck.
- **Rules and edge cases:**
  1. Members with read access see card edit rows with actor names.
  2. A guest sees no edit rows.
  3. An edit by a member who left keeps the name as text (HIS-431).
  4. A reviewer of the deck can filter by actor and by date (COL-163).
  5. A card edited by two members at once produces two rows and the later write wins as the current text (HIS-034).
  6. A test asserts the guest exclusion and the two-row case.
- **Data:** none.
- **API and events:** read paths filter by role; no new event.
- **UI:** an actor filter on the list.
- **Repo placement:** `packages/core/src/history/card-shared.ts` (new).
- **Dependencies:** HIS-500, HIS-431, COL-163, HIS-034.
- **Acceptance:**
  - [ ] Members see edits with names.
  - [ ] Guests see none.
  - [ ] Left members keep their name as text.
  - [ ] Concurrent edits make two rows.
- **Test plan:** unit tests per role; a concurrency test.
- **Sources:** none external.
- **Baseline:** [ ] No shared card edit record exists.
- **Arabic and RTL:** Names keep their own direction.

### HIS-504 Card edits and a deck export

- **Parent / sub-features:** parent HIS-500, children HIS-504.1 to HIS-504.2
- **What it does:** States whether edit history travels with a deck export or share.
- **Rules and edge cases:**
  1. A deck export carries current card text only by default.
  2. An export option adds the edit rows as a JSON sidecar.
  3. A deck share never carries edit rows (COL-165).
  4. An import of a sidecar creates rows with the importer as actor and the original time kept in a separate field.
  5. The workspace bundle includes edit rows (COL-440).
  6. A test asserts the default exclusion and the importer-as-actor rule.
- **Data:** none.
- **API and events:** export path; no new event.
- **UI:** an include-history checkbox on deck export.
- **Repo placement:** `packages/core/src/history/card-export.ts` (new).
- **Dependencies:** HIS-500, COL-165, COL-440.
- **Acceptance:**
  - [ ] Default export has current text only.
  - [ ] The option adds a sidecar.
  - [ ] Shares never carry rows.
  - [ ] Imports record the importer.
- **Test plan:** unit tests per path; an import test.
- **Sources:** none external.
- **Baseline:** [ ] No card history exists to export.
- **Arabic and RTL:** Exported text keeps its own direction.

### HIS-505 Keeping card edit history

- **Parent / sub-features:** parent HIS-500, children HIS-505.1 to HIS-505.2
- **What it does:** States retention for card edit rows.
- **Rules and edge cases:**
  1. Rows are kept for 1 year, then only the latest 10 per card remain (proposal).
  2. Rows are kept while the card is in trash and removed with its final deletion.
  3. A member can clear rows for their own cards in a personal deck, and the clear is recorded.
  4. Owners can clear rows in a shared deck only for cards they authored.
  5. Clearing never changes current text or review state.
  6. A test asserts the reduction to 10 and the owner limit.
- **Data:** none.
- **API and events:** `DELETE /api/cards/:id/history`; event `card.history_cleared`.
- **UI:** a clear action with a two-line explanation.
- **Repo placement:** `packages/core/src/history/card-retention.ts` (new).
- **Dependencies:** HIS-500, HIS-203, HIS-194.
- **Acceptance:**
  - [ ] Rows reduce to 10 after a year.
  - [ ] Trash keeps rows until final deletion.
  - [ ] Owners clear only their own cards.
  - [ ] Clears do not touch text or state.
- **Test plan:** unit tests per rule; a retention test.
- **Sources:** none external; the 1-year and 10-row values are our proposals.
- **Baseline:** [ ] No retention rule exists for card edits.
- **Arabic and RTL:** The explanation is Arabic-ready.
