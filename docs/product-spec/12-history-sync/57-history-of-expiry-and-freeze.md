# 12.57 History of membership end dates and freezes

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded and how COL-790 end dates and COL-800 freezes sync.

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
- **Baseline:** [ ] No end date record exists.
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
- **Baseline:** [ ] No end date sync exists.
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
- **Baseline:** [ ] No freeze record exists.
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
- **Baseline:** [ ] No freeze sync exists.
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
- **Baseline:** [ ] No restore rule exists.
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
- **Baseline:** [ ] No such export exists.
- **Arabic and RTL:** The note is Arabic-ready.
