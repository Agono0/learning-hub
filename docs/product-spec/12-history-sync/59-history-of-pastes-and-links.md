# 12.59 History of pastes and links

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` and `apps/web/public/sw.js`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded and how COL-830 pastes and COL-840 links behave across sync.

### HIS-650 A paste as one edit

- **Parent / sub-features:** parent HIS-000, children HIS-650.1 to HIS-650.2
- **What it does:** States how a paste syncs.
- **Rules and edge cases:**
  1. A paste syncs as one edit with its blocks, not as typed text.
  2. Two devices pasting the same block into one page both keep their copies.
  3. An undo of a paste on one device removes only that paste.
  4. A paste made offline keeps its provenance marks.
  5. A paste into a page deleted meanwhile is kept in trash with the page.
  6. A test asserts that undo removes only that paste.
- **Data:** none beyond COL-830.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/paste.ts` (new).
- **Dependencies:** COL-830, HIS-034
- **Acceptance:**
  - [ ] Paste is one edit.
  - [ ] Provenance survives offline.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No paste sync rule exists.
- **Arabic and RTL:** None.

### HIS-651 Provenance in history

- **Parent / sub-features:** parent HIS-650, children HIS-651.1 to HIS-651.2
- **What it does:** States the record.
- **Rules and edge cases:**
  1. The edit row stores source page id and time, never the source text.
  2. Editors see the source title when they can read it.
  3. Deleting the source page keeps the row with a deleted source mark.
  4. Kept as long as the edit rows are kept (HIS-500).
  5. Provenance is excluded from member exports of other people's pages.
  6. A test asserts that source text is not stored.
- **Data:** provenance on edit rows.
- **API and events:** none.
- **UI:** a source line in history.
- **Repo placement:** `packages/core/src/history/provenance.ts` (new).
- **Dependencies:** COL-835, HIS-500
- **Acceptance:**
  - [ ] Ids only.
  - [ ] Deleted source marked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No provenance record exists.
- **Arabic and RTL:** None.

### HIS-652 Links across moves and restores

- **Parent / sub-features:** parent HIS-650, children HIS-652.1 to HIS-652.2
- **What it does:** States how links survive.
- **Rules and edge cases:**
  1. A restore of a page keeps its id and so its links.
  2. A restore of a deleted workspace keeps item ids.
  3. A copy of an item gets a new id and new links.
  4. A move across workspaces gets a new id and a pointer record for 90 days (proposal).
  5. Pointer records are readable only by those who can read both ends.
  6. A test asserts that copies get new ids.
- **Data:** pointer rows.
- **API and events:** none.
- **UI:** a moved note.
- **Repo placement:** `packages/core/src/sync/link-moves.ts` (new).
- **Dependencies:** COL-845, HIS-311
- **Acceptance:**
  - [ ] Restores keep ids.
  - [ ] Pointers expire.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No pointer record exists.
- **Arabic and RTL:** The note is Arabic-ready.

### HIS-653 Open counters and privacy

- **Parent / sub-features:** parent HIS-650, children HIS-653.1 to HIS-653.2
- **What it does:** States what is counted.
- **Rules and edge cases:**
  1. Only a total per item is kept, no viewer ids.
  2. Counters sync as increments and merge by sum.
  3. An offline open is counted on sync.
  4. Counters reset when an item is copied.
  5. Counters are excluded from backups of member data.
  6. A test asserts that sums merge.
- **Data:** a counter field.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/open-counter.ts` (new).
- **Dependencies:** COL-845, HIS-034
- **Acceptance:**
  - [ ] Totals only.
  - [ ] Sums merge.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No counter exists.
- **Arabic and RTL:** None.

### HIS-654 Return targets and offline

- **Parent / sub-features:** parent HIS-650, children HIS-654.1 to HIS-654.2
- **What it does:** States device handling.
- **Rules and edge cases:**
  1. A link opened offline shows the cached item when it is cached, or a needs-connection page.
  2. The return target after sign-in is local to the device.
  3. A QR scan on a device with no network keeps the link in the app for 10 minutes (proposal).
  4. A stale cached item shows its age.
  5. Links never write to the cache by themselves.
  6. A test asserts the needs-connection page.
- **Data:** none.
- **API and events:** none.
- **UI:** a needs-connection page.
- **Repo placement:** `packages/core/src/sync/link-offline.ts` (new).
- **Dependencies:** COL-841, HIS-034
- **Acceptance:**
  - [ ] Cached or message.
  - [ ] No write by link.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `apps/web/public/sw.js` handles offline pages; deep link behavior is not stated.
- **Arabic and RTL:** The page is Arabic-ready.

### HIS-655 Export and audit

- **Parent / sub-features:** parent HIS-650, children HIS-655.1 to HIS-655.2
- **What it does:** States what appears.
- **Rules and edge cases:**
  1. A page export can include provenance marks as text when chosen.
  2. Link counters are excluded from exports.
  3. The workspace audit shows counts of copy-control changes.
  4. No audit row carries clipboard content.
  5. Exports state what was left out.
  6. A test asserts that the audit has no clipboard content.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/paste-export.ts` (new).
- **Dependencies:** HIS-650, HIS-414
- **Acceptance:**
  - [ ] Opt-in provenance.
  - [ ] Audit shows counts.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No such export exists.
- **Arabic and RTL:** The note is Arabic-ready.
