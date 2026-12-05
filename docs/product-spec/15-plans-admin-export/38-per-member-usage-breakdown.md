# 15.38 Per-member usage breakdown

**Status:** reachable - `packages/core/src/admin/member-usage.ts` exists and the import graph reaches it; `packages/core/tests/member-usage.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the question an owner asks when a limit bites: who is using what. Members and the member list are ADX-001; entitlements are ENT-001; the member-count limit is ENT-005's family; workspace usage metrics are OPS-003's family. This file sits beside `05-roles-and-permissions-matrix.md` (PRM-005) in spirit: visibility follows authority.

Read in the tree before writing:

- No user or usage table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- OPS-003's family owns workspace-level metrics; this file owns the per-member breakdown of the counters a plan limits, and it never becomes a surveillance surface, per rules 8 and 11.
- RPT-002's privacy rules bind: per-member usage is a management view for owners and admins, never a ranking, never an analytic, never a digest line.

### USG-001 The owner sees each member's count of each limited thing, current period

- **Parent / sub-features:** root of 15.38. Children USG-002 (the rules), USG-003 (the export and the record).
- **What it does:** A per-member usage view lists, for each member, their count of each plan-limited quantity for the current period, next to the workspace total, so a limit conversation has facts.
- **Rules and edge cases:**
  - 1. The rows are members and the columns are the limited quantities the plan actually gates, each with the member's count and the workspace total, for the current period, with the period's reset date stated.
  - 2. The view exists so an owner can answer "who is using the thing we are about to pay more for", and its header says that in one line, so nobody mistakes it for a scoreboard.
  - 3. Only owners and the roles the matrix (PRM-005) states can see it; a member sees their own row and nothing else.
  - 4. The counts are the same counters the limits read (ENT-001), never a second reckoning, so the view can never disagree with the wall it explains.
  - 5. A member who left keeps their row for the period with a marker, because a limit conversation about last month needs the departed usage it actually included.
  - 6. A test seeds per-member usage and asserts the rows, the totals and the reset date.
  - 7. A test asserts the roles: owner sees all rows, member sees their own, others are refused.
  - 8. A test removes a member and asserts the marked row persists for the period.
- **Data:** `member_usage_periods(id, workspace_id, member_id, metric_key, period_start, count)` (`new`), migration number placeholder.
- **API and events:** `GET /api/workspaces/:id/usage/members` (`new`). No events.
- **UI:** the per-member usage view.
- **Repo placement:** core `packages/core/src/admin/member-usage.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-001, PRM-005, ADX-001, OPS-003.
- **Acceptance:**
  - [ ] Per-member counts of each gated quantity with totals and reset date.
  - [ ] The header states the purpose in one line.
  - [ ] Roles: owner all rows, member own row only.
  - [ ] Counts are the limits' own counters.
  - [ ] Departed members keep a marked row for the period.
- **Test plan:** a counting test; a roles test; a departed-member test.
- **Sources:** our design.
- **Baseline:** `[ ]` no per-member usage view exists.
- **Arabic and RTL:** The view is translated; numbers use the locale's formats.

### USG-002 The view is management, not surveillance, and the boundaries are stated

- **Parent / sub-features:** USG-001. Children USG-002.1 (what it never shows), USG-002.2 (freshness).
- **What it does:** The view carries only plan-limited counters, never activity, content or time, and it says how fresh the numbers are.
- **Rules and edge cases:**
  - 1. The columns are exactly the plan-limited quantities and nothing else: no review counts, no streaks, no last-active, no content access, and the view's own note says why, because a usage view that creeps becomes a watching tool (rule 8).
  - 2. Adding a column requires the quantity to be plan-limited, and the rule is stated beside the view, so a future spec cannot grow it quietly.
  - 3. The numbers state their freshness, updated within a stated window, because a limit decision made on a stale count is a wrong decision with a confident face.
  - 4. The view never ranks or sorts by default into a league table; default order is the member list's own order, and sorting is a user action, stated, because a default ranking manufactures a contest nobody asked for.
  - 5. The view is never sent to anyone: it appears in no email, no digest (RPT-002) and no automation, and the rule is stated where the view is built.
  - 6. A test asserts the column set equals the plan-limited set and no other field leaks.
  - 7. A test asserts the freshness note and the default order.
  - 8. A test asserts no outbound surface carries the view.
- **Data:** the usage rows (USG-001).
- **API and events:** part of USG-001's route. No new events.
- **UI:** the view's notes and ordering.
- **Repo placement:** core `packages/core/src/admin/member-usage.ts` (`new`), tests (`new`).
- **Dependencies:** USG-001, RPT-002, ENT-001.
- **Acceptance:**
  - [ ] Columns are exactly the gated quantities, with the note.
  - [ ] Growth requires plan-limited status, stated.
  - [ ] Freshness is stated on the view.
  - [ ] No default ranking.
  - [ ] No outbound surface carries it.
- **Test plan:** a column-set test; a freshness-and-order test; a no-outbound test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such view exists.
- **Arabic and RTL:** The notes are translated.

### USG-003 The breakdown exports with the period stated, and reads are on the record

- **Parent / sub-features:** USG-001. Children USG-003.1 (the export), USG-003.2 (the audit).
- **What it does:** The view exports as CSV with the period and workspace named; reads of the per-member view write an audit row, because who looked at whose usage is itself sensitive.
- **Rules and edge cases:**
  - 1. The export is CSV, workspace and period named on its first lines, columns matching the view, so the file stands alone in a folder of exports.
  - 2. The export respects the same roles as the view, and a member's export contains their own row only, never the whole list.
  - 3. Each read of the per-member view by an owner or admin writes an audit row (PRM-040) with actor and time, and the note on the view says reads are logged, because quiet looking at per-member data is the kind of thing a workspace deserves to see in its own record.
  - 4. Historical periods are readable for a stated retention, so last quarter's limit conversation still has its facts after the period rolls.
  - 5. A test exports and asserts the file's header lines, columns and role scoping.
  - 6. A test reads the view and asserts the audit row with actor and time.
  - 7. A test reads a past period within retention and asserts the rows.
- **Data:** the usage rows and the read-audit rows (USG-001).
- **API and events:** part of USG-001's route with `format=csv`. No new events.
- **UI:** the export action and the logged-reads note.
- **Repo placement:** core `packages/core/src/admin/member-usage.ts` (`new`), tests (`new`).
- **Dependencies:** USG-001, USG-002, PRM-040, CSV-002.
- **Acceptance:**
  - [ ] CSV export names workspace and period.
  - [ ] Export respects roles.
  - [ ] Reads are audited with the note shown.
  - [ ] Past periods are readable within a stated retention.
- **Test plan:** an export test; an audit test; a historical test.
- **Sources:** our design.
- **Baseline:** `[ ]` no export or audit exists.
- **Arabic and RTL:** The CSV headers are translated per CSV-002; dates use the locale's format.
