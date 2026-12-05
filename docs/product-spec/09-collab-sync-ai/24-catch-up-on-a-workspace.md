# 09.24 Catching up on a shared workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (no last-seen, unread or read-marker column on notes, comments or members), COL-039 (collaboration digest), COL-173 (a page that changes while you are away), HIS-060 (bounded list queries), HIS-072 (recent activity list), COL-123 (snippets and result labels). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member who is away for a week comes back to a workspace with no indication of what moved. The digest covers what arrives while notifications are on, and the activity log lists events without saying which ones a given member has already read. These entries give a member a place to resume from and a short account of what changed since.

### COL-270 Where a member left off

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-270.1 to COL-270.3
- **What it does:** Records, per member per workspace, the point they last looked, so the app can say what happened after it.
- **Rules and edge cases:**
  1. The marker is a time and a set of object ids, updated when a member opens a page, a comment thread or the workspace activity view.
  2. The marker is per member and per workspace, and is never shared or shown to another member.
  3. Opening a page updates its object id; opening the workspace view updates the time.
  4. A marker is written at most once a minute per member, so reading a long page does not write on every scroll.
  5. A member with no marker is treated as new, and the workspace offers the onboarding path instead of a catch-up (COL-151).
  6. A marker older than 90 days is treated as absent (proposal), because a catch-up over months is noise.
  7. A member's marker is deleted when they leave the workspace, and never restored with a rejoin.
  8. A test asserts one write per minute at most and that a marker is never readable by another member.
- **Data:** `member_seen` (workspace_id, member_id, last_seen_at, seen_object_ids json); migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/collab/seen`; no event, because the marker is private bookkeeping.
- **UI:** none of its own; feeds COL-271 and the page list.
- **Repo placement:** `packages/core/src/catchup/marker.ts` (new); handler `apps/web/src/server/handlers/collab/seen/route.ts` (new); write hook in `apps/web/src/components/`.
- **Dependencies:** COL-039, HIS-072, COL-151.
- **Acceptance:**
  - [ ] The marker is per member per workspace.
  - [ ] Writes are throttled to one a minute.
  - [ ] A marker is never readable by another member.
  - [ ] Leaving deletes the marker.
- **Test plan:** unit tests for the throttle with a fixed clock; an authorization test for reads; a leave test.
- **Sources:** none external.
- **Baseline:** [ ] No read marker exists on any table; the activity log has no per-member position.
- **Arabic and RTL:** No direction-specific behavior; nothing from the marker is displayed directly.

### COL-271 What changed since then

- **Parent / sub-features:** parent COL-270, children COL-271.1 to COL-271.3
- **What it does:** Shows a short summary of the changes since the marker: pages edited, comments added, members joined, with counts and a link to each group.
- **Rules and edge cases:**
  1. The summary covers four groups: pages changed, comments added, members changed, files added.
  2. Each group shows a count and up to five names; the rest are behind a link to the filtered activity list.
  3. Changes a member cannot read are excluded before counting, so the count never implies hidden content (COL-121 pattern).
  4. A change made by the member themselves is excluded from the summary.
  5. The summary is built from the activity log in one bounded query, with a cap of 200 events (HIS-060).
  6. When the cap is reached, the summary says it is partial and links to the full list rather than showing a wrong count.
  7. A workspace with no changes since the marker says so in one sentence and offers nothing else.
  8. A test asserts own changes are excluded and that a capped summary states it is partial.
- **Data:** reads the activity log; no new table.
- **API and events:** `GET /api/collab/catchup?workspaceId=`; no event.
- **UI:** catch-up card at the top of the workspace home, dismissed by a close action that advances the marker.
- **Repo placement:** `packages/core/src/catchup/summary.ts` (new); handler `apps/web/src/server/handlers/collab/catchup/route.ts` (new); component `apps/web/src/components/collab/CatchUpCard.tsx` (new).
- **Dependencies:** COL-270, COL-121, HIS-060, HIS-072.
- **Acceptance:**
  - [ ] Own changes are excluded.
  - [ ] Unreadable content is excluded before counting.
  - [ ] A capped summary says it is partial.
  - [ ] An unchanged workspace shows one sentence.
- **Test plan:** unit tests over the grouping and the cap; a permission test; a component test for the empty state.
- **Sources:** none external.
- **Baseline:** [ ] No catch-up summary exists; the digest covers notifications only.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms; names keep their own direction and the card mirrors in RTL.

### COL-272 The order of what to read first

- **Parent / sub-features:** parent COL-270, children COL-272.1 to COL-272.2
- **What it does:** Orders the changed pages by how much a member is likely to care: pages they own, pages they commented on, then everything else by recency.
- **Rules and edge cases:**
  1. Order is: pages the member owns, then pages they commented on or were assigned, then other changed pages by recency.
  2. Ties inside a group break by the time of the last change.
  3. A page changed only in a block the member cannot see does not appear (COL-211).
  4. The order is stable within one request, so a refresh does not shuffle equally ranked pages.
  5. A page changed by a member the reader blocked is still listed, because blocking hides messages, not pages (COL-252).
  6. The list caps at 50 rows and links to the full activity list for the rest (HIS-060).
  7. A test asserts the three groups appear in order and that the order is stable across two identical reads.
- **Data:** reads ownership, comment authorship and activity log; no new table.
- **API and events:** part of `GET /api/collab/catchup`; no event.
- **UI:** the changed-pages group in the catch-up card, with a reason line per row ("you own this", "you commented").
- **Repo placement:** `packages/core/src/catchup/order.ts` (new); component `apps/web/src/components/collab/CatchUpCard.tsx`.
- **Dependencies:** COL-271, COL-211, COL-210, COL-252.
- **Acceptance:**
  - [ ] The three groups appear in the stated order.
  - [ ] Order is stable across identical reads.
  - [ ] A blocked member's page still appears.
  - [ ] The list caps at 50 with a link to the rest.
- **Test plan:** unit tests over ordering with fixed data; a stability test running the same read twice; a permission test.
- **Sources:** none external.
- **Baseline:** [ ] No ordered catch-up list exists.
- **Arabic and RTL:** Reason lines are short Arabic-ready phrases; page names keep their own direction.

### COL-273 Catch-up is not a notification

- **Parent / sub-features:** parent COL-270, children COL-273.1 to COL-273.2
- **What it does:** States that the catch-up card never pushes, never counts as a notification and never changes the notification log, so it cannot become a second inbox.
- **Rules and edge cases:**
  1. The catch-up card produces no push, no email and no notification log entry.
  2. Closing the card advances the marker and produces no notification event.
  3. The card appears only on the workspace home, not on a page a member opened directly from a link.
  4. A member who muted the workspace still sees the catch-up card, because it is a read aid, not a notification (COL-099).
  5. Quiet hours never hide the card; they only affect notifications.
  6. The card is not counted in the unread badge on the app icon, because that badge counts notifications.
  7. A test asserts the card writes no notification log entry and does not change the badge count.
- **Data:** none.
- **API and events:** no events.
- **UI:** card placement on the workspace home only.
- **Repo placement:** component placement in `apps/web/app/workspace/page.tsx` (new); no server change.
- **Dependencies:** COL-271, COL-090, COL-099, COL-094.
- **Acceptance:**
  - [ ] The card writes no notification entry.
  - [ ] The card does not change the badge count.
  - [ ] A muted workspace still shows the card.
  - [ ] The card appears only on the workspace home.
- **Test plan:** unit test asserting no notification write; a UI test for placement; a badge test.
- **Sources:** none external.
- **Baseline:** [ ] No catch-up surface exists, so the boundary is undecided today.
- **Arabic and RTL:** Card copy is Arabic-ready; nothing in it depends on direction beyond normal mirroring.

### COL-274 Returning after a long absence

- **Parent / sub-features:** parent COL-270, children COL-274.1 to COL-274.2
- **What it does:** Handles the case where the marker is very old or the member was removed and rejoined, without dumping months of change on them.
- **Rules and edge cases:**
  1. Beyond 90 days the card summarizes by week with counts only, and no page names.
  2. A member who left and rejoined starts fresh; their old marker is not restored.
  3. A member returning to a workspace whose owner changed sees the ownership change as the first line (COL-183).
  4. A workspace archived while the member was away shows the archived state instead of a catch-up (COL-182).
  5. A member whose role changed to a narrower one sees only what the new role allows, and the card says the role changed.
  6. The card never offers a bulk mark-all-read action, because reading is per page.
  7. A test asserts the weekly summary beyond 90 days and that a rejoin starts fresh.
- **Data:** reads the marker and activity log; no new table.
- **API and events:** part of `GET /api/collab/catchup`.
- **UI:** the card's long-absence variant with weekly counts.
- **Repo placement:** `packages/core/src/catchup/long-absence.ts` (new); component variant in `apps/web/src/components/collab/CatchUpCard.tsx`.
- **Dependencies:** COL-270, COL-271, COL-183, COL-182.
- **Acceptance:**
  - [ ] Beyond 90 days the summary is weekly counts only.
  - [ ] A rejoin starts fresh.
  - [ ] An archived workspace shows its state instead of a catch-up.
  - [ ] A role change is stated.
- **Test plan:** unit tests with fixed clocks at 89 and 91 days; a rejoin test; a role-change test.
- **Sources:** none external; the 90-day threshold is our proposal.
- **Baseline:** [ ] No long-absence handling exists.
- **Arabic and RTL:** Week labels follow the learner's locale; counts use Western digits.

### COL-275 Catch-up across several workspaces

- **Parent / sub-features:** parent COL-270, children COL-275.1 to COL-275.2
- **What it does:** Gives one entry point that lists workspaces with changes since the member's last visit, in the order of most recent change.
- **Rules and edge cases:**
  1. The list shows workspaces with at least one change since that workspace's marker.
  2. Each row shows the workspace name and a count of changed pages, with no content from the workspace.
  3. A member in more than 20 workspaces sees the 20 most recently changed and a link to the rest (proposal).
  4. A workspace the member cannot currently read is excluded, even if it changed while they could.
  5. The list is built from markers in one query, not one query per workspace.
  6. Opening a workspace from the list advances that workspace's marker only when the member opens a page there.
  7. A test asserts one query for the list and that an unreadable workspace is excluded.
- **Data:** reads `member_seen`; no new table.
- **API and events:** `GET /api/collab/catchup/workspaces`.
- **UI:** section on the home screen listing workspaces with changes.
- **Repo placement:** `packages/core/src/catchup/workspaces.ts` (new); handler `apps/web/src/server/handlers/collab/catchup/workspaces/route.ts` (new); home component in `apps/web/src/components/`.
- **Dependencies:** COL-270, COL-271, COL-185, HIS-060.
- **Acceptance:**
  - [ ] The list is one query.
  - [ ] An unreadable workspace is excluded.
  - [ ] Counts appear without content.
  - [ ] The 20-workspace cap links to the rest.
- **Test plan:** a query-count test; an authorization test; a component test for the cap.
- **Sources:** none external; the 20-workspace cap is our proposal.
- **Baseline:** [ ] No cross-workspace view exists.
- **Arabic and RTL:** Workspace names keep their own direction; the list mirrors in RTL and counts use Western digits.
