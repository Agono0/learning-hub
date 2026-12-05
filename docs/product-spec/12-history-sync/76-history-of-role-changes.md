# 12.76 History of role changes

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against HIS-480 and packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The record is read only.

### HIS-820 Member role change record

- **Parent / sub-features:** parent HIS-001, children HIS-820.1 to HIS-820.2
- **What it does:** Records each change of a member's role on a page or workspace.
- **Rules and edge cases:**
  1. Each change keeps member, old role, new role, actor and time.
  2. The record is read only.
  3. Owners can read it for their pages.
  4. The member can read their own entries.
  5. Entries are kept 365 days (proposal).
  6. A test asserts that members can read their own entries.
- **Data:** role change rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `GET /api/history/roles`.
- **UI:** a role log.
- **Repo placement:** `packages/core/src/history/roles.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Entry written.
  - [ ] Read only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] HIS-480 covers link permission only; no member role record.
- **Arabic and RTL:** Names keep their direction.

### HIS-821 Role change causes

- **Parent / sub-features:** parent HIS-820, children HIS-821.1 to HIS-821.2
- **What it does:** Records why a role changed.
- **Rules and edge cases:**
  1. Cause is one of manual, grant ended, request approved, member left, group change.
  2. A system cause shows system as actor.
  3. A group change lists the group.
  4. The cause is shown in plain words.
  5. A cause cannot be edited.
  6. A test asserts that cause is one of five values.
- **Data:** cause column; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a cause label.
- **Repo placement:** `packages/core/src/history/role-cause.ts` (new)
- **Dependencies:** HIS-820, COL-1170
- **Acceptance:**
  - [ ] Five causes.
  - [ ] Read only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cause exists.
- **Arabic and RTL:** Labels are translated.

### HIS-822 Role history filter

- **Parent / sub-features:** parent HIS-820, children HIS-822.1 to HIS-822.2
- **What it does:** Finds changes quickly.
- **Rules and edge cases:**
  1. Filters: member, actor, cause and date range.
  2. Filters combine with and.
  3. Results page at 50 rows.
  4. The date range uses the display zone from HIS-770.
  5. A filter with no result shows a plain note.
  6. A test asserts and combination.
- **Data:** none.
- **API and events:** query parameters on `GET /api/history/roles`.
- **UI:** filter chips.
- **Repo placement:** `packages/core/src/history/role-filter.ts` (new)
- **Dependencies:** HIS-820, HIS-770
- **Acceptance:**
  - [ ] Filters combine.
  - [ ] Paging holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No filter exists.
- **Arabic and RTL:** Chip order flips in RTL.

### HIS-823 Role change and live sessions

- **Parent / sub-features:** parent HIS-820, children HIS-823.1 to HIS-823.2
- **What it does:** States what happens to open sessions.
- **Rules and edge cases:**
  1. A lower role takes effect on live connections within 5 seconds.
  2. A raised role takes effect within 5 seconds too.
  3. Unsent edits above the new role are rejected and flagged.
  4. The member sees a role changed banner.
  5. The change is logged before it applies.
  6. A test asserts log before apply.
- **Data:** none.
- **API and events:** none.
- **UI:** a banner.
- **Repo placement:** `packages/core/src/history/role-live.ts` (new)
- **Dependencies:** HIS-820
- **Acceptance:**
  - [ ] Applies in 5 seconds.
  - [ ] Logged first.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No live role rule exists.
- **Arabic and RTL:** Banner text is translated.

### HIS-824 Role history export

- **Parent / sub-features:** parent HIS-820, children HIS-824.1 to HIS-824.2
- **What it does:** Lets an owner export the record.
- **Rules and edge cases:**
  1. Export is a CSV with UTC and zone name.
  2. Export holds ids and display names.
  3. Export is limited to owners.
  4. Export is logged.
  5. Rows past 10,000 split into files.
  6. A test asserts that a split happens past 10,000.
- **Data:** none.
- **API and events:** `GET /api/history/roles/export`.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/history/role-export.ts` (new)
- **Dependencies:** HIS-820
- **Acceptance:**
  - [ ] CSV right.
  - [ ] Split works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No role export exists.
- **Arabic and RTL:** Digits stay Latin for tool use.

### HIS-825 Role record and member removal

- **Parent / sub-features:** parent HIS-820, children HIS-825.1 to HIS-825.2
- **What it does:** States retention after a member leaves.
- **Rules and edge cases:**
  1. A removed member's entries stay with the name replaced by Former member after 30 days (proposal).
  2. The member id stays as an opaque value.
  3. A returning member gets the same opaque id.
  4. Entries are removed when the workspace is deleted.
  5. A data request returns the member's own entries.
  6. A test asserts that names are replaced after 30 days.
- **Data:** none.
- **API and events:** none.
- **UI:** a Former member label.
- **Repo placement:** `packages/core/src/history/role-retention.ts` (new)
- **Dependencies:** HIS-820
- **Acceptance:**
  - [ ] Replacement runs.
  - [ ] Data request works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No retention rule exists.
- **Arabic and RTL:** Label is translated.
