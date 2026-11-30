# 12.52 History of voice notes and reading lists

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` (`sha:` blob identity) and `apps/web/public/sw.js`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-690 notes and COL-700 lists sync, restore and age.

### HIS-580 Syncing audio

- **Parent / sub-features:** parent HIS-000, children HIS-580.1 to HIS-580.2
- **What it does:** A voice note syncs as an immutable blob.
- **Rules and edge cases:**
  1. The blob is identified by content hash, like other blobs in `packages/db/src/sync.ts`.
  2. Two devices with one hash store one copy.
  3. A note uploads in chunks and resumes after a drop.
  4. Metadata syncs before the blob; a card shows a pending mark until the blob arrives.
  5. A failed upload retries up to 5 times, then stays queued (proposal).
  6. A test asserts the single copy by hash.
- **Data:** none beyond COL-690.
- **API and events:** sync path.
- **UI:** a pending mark.
- **Repo placement:** `packages/core/src/sync/voice.ts` (new).
- **Dependencies:** COL-690, HIS-034
- **Acceptance:**
  - [ ] Hash identity.
  - [ ] Resume works.
  - [ ] Pending mark shows.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `sha:` blob identity exists in `packages/db/src/sync.ts`; audio notes do not.
- **Arabic and RTL:** None.

### HIS-581 Deleting and trash for audio

- **Parent / sub-features:** parent HIS-580, children HIS-581.1 to HIS-581.2
- **What it does:** States the life of a deleted note.
- **Rules and edge cases:**
  1. A deleted note keeps its blob for 30 days (proposal).
  2. Restore brings back the note.
  3. After 30 days the blob is removed once no row refers to it.
  4. A blob shared by copies of one note is kept until all are gone.
  5. The count removed appears in the sync summary (HIS-535).
  6. A test asserts the shared blob rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/voice-trash.ts` (new).
- **Dependencies:** HIS-580, HIS-535
- **Acceptance:**
  - [ ] 30-day trash.
  - [ ] Shared blobs stay.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No audio cleanup exists.
- **Arabic and RTL:** None.

### HIS-582 Audio in backup and export

- **Parent / sub-features:** parent HIS-580, children HIS-582.1 to HIS-582.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A workspace backup includes notes and a size figure shown before it starts.
  2. A member backup includes that member's own notes only.
  3. A card export carries a link list, not audio, unless the owner adds it.
  4. A restore of a missing blob is skipped and counted.
  5. Hashes are verified on restore.
  6. A test asserts hash verification.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a size preview.
- **Repo placement:** `packages/core/src/restore/voice.ts` (new).
- **Dependencies:** HIS-580, HIS-050
- **Acceptance:**
  - [ ] Size is previewed.
  - [ ] Hashes verified.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No audio backup exists.
- **Arabic and RTL:** The preview is Arabic-ready.

### HIS-583 List sync

- **Parent / sub-features:** parent HIS-580, children HIS-583.1 to HIS-583.2
- **What it does:** States how lists merge.
- **Rules and edge cases:**
  1. Items merge by id; position is last write per item.
  2. A removed item wins over an older move.
  3. Marks merge as a set per member and item.
  4. An unmark wins when later than the mark.
  5. No merge creates a duplicate link.
  6. A test asserts removal and unmark.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/lists.ts` (new).
- **Dependencies:** COL-700, HIS-034
- **Acceptance:**
  - [ ] Items merge by id.
  - [ ] Later unmark wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No list sync exists.
- **Arabic and RTL:** None.

### HIS-584 List history

- **Parent / sub-features:** parent HIS-580, children HIS-584.1 to HIS-584.2
- **What it does:** States the record.
- **Rules and edge cases:**
  1. Create, add, remove, reorder, date change and delete are recorded.
  2. Editors see actor and time.
  3. Reorders are coalesced to one row per minute per actor (proposal).
  4. Kept for 1 year (proposal).
  5. A removed member's name stays as text (HIS-431).
  6. A test asserts the coalescing.
- **Data:** list history rows.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/history/lists.ts` (new).
- **Dependencies:** COL-700, HIS-431
- **Acceptance:**
  - [ ] Six events.
  - [ ] Reorders coalesce.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No list history exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-585 Offline lists

- **Parent / sub-features:** parent HIS-580, children HIS-585.1 to HIS-585.2
- **What it does:** States offline behavior.
- **Rules and edge cases:**
  1. Lists and marks work offline for readable items.
  2. Links to uncached items show as available online.
  3. Marks made offline merge on sync.
  4. A list deleted meanwhile shows a notice and drops queued marks, counted.
  5. Storage use counts toward the quota (HIS-106).
  6. A test asserts the queued mark drop.
- **Data:** none.
- **API and events:** sync path.
- **UI:** an online-only mark.
- **Repo placement:** `packages/core/src/sync/list-offline.ts` (new).
- **Dependencies:** COL-700, HIS-106
- **Acceptance:**
  - [ ] Marks queue.
  - [ ] Deleted lists drop marks.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No list offline use exists.
- **Arabic and RTL:** The notice is Arabic-ready.
