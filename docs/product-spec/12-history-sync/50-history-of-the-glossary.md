# 12.50 History of the glossary and proposals

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` (`mergeBackup`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-650 proposals and COL-660 terms sync, restore and age.

### HIS-560 Syncing a term

- **Parent / sub-features:** parent HIS-000, children HIS-560.1 to HIS-560.2
- **What it does:** A term syncs as a row with latest edit winning per field.
- **Rules and edge cases:**
  1. Name and definition merge by latest edit time per field.
  2. Two new terms with the same folded name merge into one and the later one's definition is kept as a history row.
  3. Delete syncs as a tombstone that wins over older edits.
  4. Aliases merge as a set with removals recorded.
  5. Sync never leaves two terms with the same folded name.
  6. A test asserts the same-name merge.
- **Data:** none beyond COL-660.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/terms.ts` (new).
- **Dependencies:** COL-660, HIS-034
- **Acceptance:**
  - [ ] Fields merge per time.
  - [ ] Names stay unique.
  - [ ] Tombstones win.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Backup merge exists in `packages/db/src/sync.ts`; terms do not exist.
- **Arabic and RTL:** None.

### HIS-561 Term edit history

- **Parent / sub-features:** parent HIS-560, children HIS-561.1 to HIS-561.2
- **What it does:** States the record of term changes.
- **Rules and edge cases:**
  1. Each edit keeps old text, new text, actor and time.
  2. Editors and owners see the record; readers do not.
  3. The last 50 edits per term are kept (proposal).
  4. A merge records both term ids.
  5. A removed member's name stays as text (HIS-431).
  6. A test asserts the 50-edit cap.
- **Data:** term edit rows.
- **API and events:** none.
- **UI:** a history link on a term.
- **Repo placement:** `packages/core/src/history/terms.ts` (new).
- **Dependencies:** HIS-560, HIS-431
- **Acceptance:**
  - [ ] Edits are recorded.
  - [ ] Cap is 50.
  - [ ] Readers see none.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No term history exists.
- **Arabic and RTL:** Old and new text keep their direction.

### HIS-562 Restoring a term

- **Parent / sub-features:** parent HIS-560, children HIS-562.1 to HIS-562.2
- **What it does:** States restore behavior.
- **Rules and edge cases:**
  1. Restoring an older version creates a new edit row.
  2. A restore that would collide with another term name is refused with a clear error.
  3. Links are unchanged by a text restore.
  4. Trash restore uses the 30-day rule (COL-665).
  5. A restore is recorded with actor and time.
  6. A test asserts the collision refusal.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a restore action.
- **Repo placement:** `packages/core/src/restore/terms.ts` (new).
- **Dependencies:** HIS-560, COL-665
- **Acceptance:**
  - [ ] Restores are edits.
  - [ ] Collisions are refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No term restore exists.
- **Arabic and RTL:** The error is Arabic-ready.

### HIS-563 Proposal history

- **Parent / sub-features:** parent HIS-560, children HIS-563.1 to HIS-563.2
- **What it does:** States the record of proposals.
- **Rules and edge cases:**
  1. Create, decide, withdraw and expire are recorded.
  2. Editors see the record with names; the proposer sees their own.
  3. Accepted proposals link to the edit row (HIS-500).
  4. The record is kept 1 year (proposal).
  5. A removed deck keeps no proposal rows.
  6. A test asserts the link and the deck removal.
- **Data:** proposal history rows.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/history/proposals.ts` (new).
- **Dependencies:** COL-650, HIS-500
- **Acceptance:**
  - [ ] Four events recorded.
  - [ ] Links hold.
  - [ ] Deck removal clears rows.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No proposal history exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-564 Proposals while offline

- **Parent / sub-features:** parent HIS-560, children HIS-564.1 to HIS-564.2
- **What it does:** States how drafts queue.
- **Rules and edge cases:**
  1. A proposal written offline queues and sends on sync.
  2. If the card changed meanwhile, the fix shows against the new text with a note.
  3. If the deck is gone, the proposal is dropped and counted.
  4. A queued proposal can be withdrawn before it sends.
  5. The 10-open cap is checked at send.
  6. A test asserts the cap check at send.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a queued mark.
- **Repo placement:** `packages/core/src/sync/proposals.ts` (new).
- **Dependencies:** COL-650, HIS-034
- **Acceptance:**
  - [ ] Drafts queue.
  - [ ] Caps are checked at send.
  - [ ] Drops are counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No proposal queue exists.
- **Arabic and RTL:** The note is Arabic-ready.

### HIS-565 Cleanup of old rows

- **Parent / sub-features:** parent HIS-560, children HIS-565.1 to HIS-565.2
- **What it does:** States aging.
- **Rules and edge cases:**
  1. Expired proposals are removed from lists 7 days after expiry (proposal).
  2. Term edit rows past the cap are removed oldest first.
  3. Cleanup runs on sync.
  4. Cleanup never removes the current term or card.
  5. Counts appear in the sync summary (HIS-535).
  6. A test asserts the current rows survive.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/glossary-cleanup.ts` (new).
- **Dependencies:** HIS-560, HIS-535
- **Acceptance:**
  - [ ] Old rows go.
  - [ ] Current rows stay.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cleanup exists.
- **Arabic and RTL:** None.
