# 15.101 Member activity in the member list

Header: repo read at branch head `802f60de` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the last-active marker an owner sees per member: what it counts, how coarse it is, and who never sees it. The member list is ADX-001; deactivation is `55-deactivating-a-member.md`; the dormant workspace is `40-a-dormant-workspace.md`.

Read in the tree before writing:

- `04-admin-and-workspace-controls.md` (ADX-001) for the member list's columns

### MLA-001 The member list shows a coarse last-active date, and nothing finer

- **Parent / sub-features:** ADX-001. Children MLA-001.1 (the marker), MLA-001.2 (the coarseness).
- **What it does:** Each member row shows when the member last did anything in the workspace, rounded to the day, so an owner can see who has drifted away before a seat decision.
- **Rules and edge cases:**
  - 1. Last-active is any authenticated action in the workspace: a read, a write, a sign-in; the definition is stated in a tooltip, because a number without a definition starts arguments.
  - 2. The marker is a day, never a time, and older than a week it coarsens to a week, then a month, because a member's hour-by-hour presence is not the owner's business and a precise clock invites surveillance.
  - 3. The marker updates at most once per day per member, so the store is not a second event log.
  - 4. The owner and admins see the marker; ordinary members do not see each other's, because presence between peers is social pressure the tool should not manufacture.
  - 5. The marker covers workspace activity only; a member's private pages and other workspaces never feed it.
  - 6. The deactivation flow (55's family) shows the marker with the member's name, because "they have not opened the workspace in four months" is the fact the decision usually turns on.
  - 7. The marker is not exportable through the member-list export (42's family) as anything finer than the coarse value, and the export says so, because an export that sharpens what the screen blurs is a leak with a download button.
  - 8. A member can see their own last-active marker in their own settings, per the ordinary rule that a person can see what the tool says about them.
  - 9. The dormant-workspace signal (40's family) reads the same store, so two features never disagree about what quiet means.
- **Data:** `workspace_members.last_active_day date` (`new` column, migration placeholder 087).
- **API and events:** none new; the member list payload carries the coarse value.
- **UI:** the member-list column with the tooltip; the member's own settings line.
- **Repo placement:** the updater as a daily job or write-path touch (`new`, chosen against the event pipeline's existing shape); the column in the members screen.
- **Dependencies:** ADX-001; the families of 40, 42, 55.
- **Acceptance:**
  - [ ] The marker is day-coarse and coarsens with age.
  - [ ] Only owner, admins and the member themselves see it.
  - [ ] The export carries no finer value.
- **Test plan:** a coarsening test; a permission test; an export-content test.
- **Sources:** our design; the coarseness rule follows the product's privacy posture (PRM family's defaults).
- **Baseline:** [ ] verify the members screen's data source before adding the column to its payload.
- **Arabic and RTL:** relative dates render as localized words ("منذ شهر") with the locale's digits.

### MLA-002 Last-active never drives an automatic action

- **Parent / sub-features:** MLA-001.
- **What it does:** No rule in the product deactivates, demotes or nags a member for inactivity on its own; the marker informs the owner and stops there.
- **Rules and edge cases:**
  - 1. There is no auto-deactivate setting, because an owner who wants a member gone must make that call as a named act (55's family), with its audit and its notice.
  - 2. Inactivity never changes a role, a permission or a seat count by itself; a seat the member holds is held until a person acts (ENT-004).
  - 3. The product never messages the member about their own inactivity on the workspace's behalf, because a "we noticed you are gone" mail is the workspace's voice and the workspace did not choose to send it.
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none; this file constrains other features.
- **Dependencies:** MLA-001; the families of 55 and ENT-004.
- **Acceptance:**
  - [ ] No code path acts on last-active without a member-management act behind it.
- **Test plan:** a grep-level test asserting the column has no consumer outside the named surfaces.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no surface.
