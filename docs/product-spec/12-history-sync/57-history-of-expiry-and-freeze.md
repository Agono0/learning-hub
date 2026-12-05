# 12.57 History of membership end dates and freezes

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `workspaceMembers` (`packages/db/src/schema.ts:3905`), the nearest neighbours that do exist (`streakState.freezes` `:1023`, member `state: 'suspended'` `:3918`, `removedAt` `:3924`), the absence of any workspace-freeze table or membership event, and the sync lists (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded and how COL-790 end dates and COL-800 freezes sync.

### HIS-630 End date record

- **Parent / sub-features:** parent HIS-000, children HIS-630.1 to HIS-630.2
- **What it does:** States the record of end dates.
- **Rules and edge cases:**
  1. Set, change, remove, warn and apply are recorded with actor and time.
  2. Owners see the record; members see their own end date only.
  3. Kept 1 year (proposal).
  4. The record links to the membership event (HIS-152).
  5. A removed owner's name stays as text (HIS-431).
  6. A test asserts the five events.
- **Data:** end date history rows.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/history/end-dates.ts` (new).
- **Dependencies:** COL-790, HIS-152, HIS-431
- **Acceptance:**
  - [ ] Five events.
  - [ ] Members see own only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] There is no end date on a membership and no record of one being set. `workspaceMembers` (`packages/db/src/schema.ts:3905`) holds `state` (`active`, `invited`, `suspended`), `joinedAt`, `invitedBy`, `removedAt`, `removalBranch` and `actorId`, and no `endsAt` or scheduled-end column; nothing records a set, change, remove, warn or apply, so the five events of rule 1 have no row and rule 4's link to a membership event has no event to link to (membership events return nothing across `packages/db` and `packages/core`). Removal is immediate and one-shot: `removedAt` plus a `removalBranch` of transfer, archive or delete.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-631 Applying an end date offline

- **Parent / sub-features:** parent HIS-630, children HIS-631.1 to HIS-631.2
- **What it does:** States device behavior.
- **Rules and edge cases:**
  1. The end is enforced by the server at the date.
  2. A device offline past the date keeps cached content readable until next sync, then loses it.
  3. Cached content is cleared within one sync after the end.
  4. Queued edits after the end are refused and counted.
  5. Study state stays with the member.
  6. A test asserts the clear after sync.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a no-access state.
- **Repo placement:** `packages/core/src/sync/end-apply.ts` (new).
- **Dependencies:** COL-792, HIS-034
- **Acceptance:**
  - [ ] Clear on next sync.
  - [ ] Edits refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] Nothing to sync and nothing to enforce: with no end date column, no server check runs at a date and no client learns of one, so rules 1 to 4 describe machinery that does not exist. What a device does have is the member row itself, which merges as an ordinary mutable row because `workspace_members` is in neither the append-only list nor the skip list (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`).
- **Arabic and RTL:** The state is Arabic-ready.

### HIS-632 Freeze record

- **Parent / sub-features:** parent HIS-630, children HIS-632.1 to HIS-632.2
- **What it does:** States the record of freezes.
- **Rules and edge cases:**
  1. Freeze, thaw and auto thaw are recorded with actor or auto and time.
  2. Refused writes during a freeze are counted per day, not listed.
  3. Owners see the record.
  4. Kept 1 year (proposal).
  5. The record shows the planned end time.
  6. A test asserts counts, not lists, for refusals.
- **Data:** freeze history rows.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/history/freeze.ts` (new).
- **Dependencies:** COL-800
- **Acceptance:**
  - [ ] Events recorded.
  - [ ] Refusals counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] There is no workspace freeze. The word freeze in the schema belongs to other families: `streakState.freezes` (`packages/db/src/schema.ts:1023`) is a streak protection count, and a comment at `:1042` notes that Elo stays frozen while ranked play is off. The nearest thing to a freeze on a member is the `suspended` member state (`:3918`), which is a state with no actor, no time and no planned end, so freeze, thaw and auto-thaw are not recorded anywhere.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-633 Syncing the frozen state

- **Parent / sub-features:** parent HIS-630, children HIS-633.1 to HIS-633.2
- **What it does:** States how clients learn of it.
- **Rules and edge cases:**
  1. The frozen state syncs as an event with its time.
  2. A client applies it at once when online.
  3. An offline client learns on next sync and refuses edits only after that, while the server refuses them anyway.
  4. A thaw syncs the same way.
  5. Both states carry a version so an older event never overrides a newer one.
  6. A test asserts that versions order events.
- **Data:** a state version.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/freeze.ts` (new).
- **Dependencies:** COL-800, HIS-171
- **Acceptance:**
  - [ ] Versioned events.
  - [ ] Server is the authority.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No freeze state exists to sync, so there is no event, no version and no ordering rule to apply. The member row carries `state` and merges by timestamp like any mutable row, which is a different guarantee from rule 5's versioned event: two devices writing `suspended` and `active` reconcile by row time, not by an event version.
- **Arabic and RTL:** None.

### HIS-634 Backups during and after

- **Parent / sub-features:** parent HIS-630, children HIS-634.1 to HIS-634.2
- **What it does:** States restore behavior.
- **Rules and edge cases:**
  1. A backup taken during a freeze records the state.
  2. Restoring it does not freeze the target workspace.
  3. Restoring end dates already past marks those memberships as ended, not active.
  4. The summary states counts of ended and restored members.
  5. A restore into a frozen workspace is refused until thaw.
  6. A test asserts the refusal into a frozen workspace.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/freeze.ts` (new).
- **Dependencies:** HIS-630, HIS-050
- **Acceptance:**
  - [ ] No auto freeze on restore.
  - [ ] Frozen targets refuse.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] No rule is written for a freeze, and the default restore cannot honour the ones the entry proposes. `restoreAll` (`packages/db/src/backup.ts:313`) truncates every non-device-local table and reinserts the file's rows, so a backup taken while a member was suspended restores that `state` verbatim, and a past end date - if one existed - would be restored as data rather than evaluated, because nothing reads it. Rules 2, 3 and 5 have no code path; the behaviour is recorded, not changed.
- **Restore default:** instance 4 in `appendix-restore-default.md`.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-635 Export and audit

- **Parent / sub-features:** parent HIS-630, children HIS-635.1 to HIS-635.2
- **What it does:** States what appears.
- **Rules and edge cases:**
  1. The workspace export carries the freeze and end date records as dates and counts.
  2. Member exports carry the member's own end date.
  3. The audit shows counts of ended memberships per month.
  4. No names appear in the audit counts.
  5. Exports state what was left out.
  6. A test asserts no names in the audit.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/end-export.ts` (new).
- **Dependencies:** HIS-630, HIS-414
- **Acceptance:**
  - [ ] Counts only.
  - [ ] Own date in member export.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] Nothing to export or audit: there are no end date records and no freeze records, so a workspace export has no dates and counts to carry, a member export has no end date of its own to show, and an audit has no per-month count of ended memberships. What an export does carry is the member row as it stands, including `removedAt` and `removalBranch`.
- **Arabic and RTL:** The note is Arabic-ready.
