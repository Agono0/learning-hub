# 12.50 History of the glossary and proposals

**Status:** reachable - `apps/web/app/courses/course/page.tsx` exists and the import graph reaches it; `packages/db/tests/page-history-diff-cache.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against the glossary route (`apps/web/src/server/handlers/curriculum/glossary/route.ts`), the only proposal table (`channelProposals`, `packages/db/src/schema.ts:2801`) and its one reader (`packages/db/src/repos/share-channel-analytics.ts`), the sync lists (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`) and `mergeBackup` (`:725`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-650 proposals and COL-660 terms sync, restore and age.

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
- **Baseline:** [ ] There is no term record. The glossary is derived per request: `/api/curriculum/glossary` (`apps/web/src/server/handlers/curriculum/glossary/route.ts:22`) reads each lesson's `content.keyTerms` (`:44`) and joins a card that mentions the term, returning `term`, `definition`, `lessonId` and `cardId`. Nothing stores a term with a name, definition, alias set, folded-name uniqueness or tombstone, so none of rules 1 to 5 has a row to act on, and `shared_decks`-style sync never sees one (control: `glossary` across `packages` and `apps` finds this route and its panel at `apps/web/app/courses/course/page.tsx:545`-`:546`, and no table).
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
- **Baseline:** [ ] No term history exists, because there is no term row to edit: the glossary is rebuilt from `lessons.content.keyTerms` on every read (`apps/web/src/server/handlers/curriculum/glossary/route.ts:44`), so an edit to a lesson's key terms leaves the old text nowhere and no actor or time is recorded at all.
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
- **Baseline:** [ ] No term restore exists. There is no stored term and no version of one, so there is nothing to restore from; the restore machinery that does exist covers cards (`restoreCardVersion`, `packages/db/src/repos/card-versions.ts:69`) and pages (`recordPageRestore`, `packages/db/src/repos/page-history.ts:757`), and the glossary is not one of them.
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
- **Baseline:** [~] A proposal is a row with a decision time, not an action log. `channelProposals` (`packages/db/src/schema.ts:2801`) keeps `channelId`, `authorHandle`, `title`, `note`, `baseVersion`, `operationsJson`, `status`, `acceptedVersion`, `createdAt` and `decidedAt`, so a proposal's current state and when it was decided are recoverable. What is missing: create, withdraw and expire are not separate rows, nothing links an accepted proposal to a card edit row, and no retention applies. The only reader found is a status count by author (`packages/db/src/repos/share-channel-analytics.ts:32`-`:42`).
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
- **Baseline:** [ ] No proposal queue exists. Nothing persists a proposal written offline: the only `outbox` in `packages/core` is an in-memory operation buffer inside the collaboration session (`packages/core/src/collab-merge/session.ts:34`), which does not survive the process, and `channelProposals` has no pending or queued state (`status` defaults to `open` at `packages/db/src/schema.ts:2811`).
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
- **Baseline:** [ ] No cleanup exists for either family. There are no term edit rows to trim, since terms are derived from lesson content (`apps/web/src/server/handlers/curriculum/glossary/route.ts:44`), and proposals have no expiry path: `'expired'` appears for access requests, API tokens, certificates and import undo in `packages/db/src/repos` and `packages/core/src/share-channels`, never for a proposal, whose statuses are `open` and whatever a decision writes (`acceptedVersion`, `decidedAt`, `packages/db/src/schema.ts:2812`-`:2815`).
- **Arabic and RTL:** None.
