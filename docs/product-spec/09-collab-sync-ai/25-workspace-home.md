# 09.25 The workspace home

Repo facts checked at commit 37105ab against `apps/web/app/` (no workspace route), `packages/db/src/schema.ts` (notes, decks, comments, members tables), COL-151 (the first minute inside a shared workspace), COL-039 (collaboration digest), COL-190 (bounds per shared surface), HIS-060 (bounded list queries), COL-031 (roles and permission matrix). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member who opens a workspace lands wherever the last link took them. There is no page that says what this workspace is for, what is in it and what needs them today. These entries define that page, its sections, its empty states and the rule that it never becomes a second notification inbox.

### COL-280 What the workspace home shows

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-280.1 to COL-280.3
- **What it does:** Gives each workspace one home page with a short description, the member's own work and a bounded list of what is in the workspace.
- **Rules and edge cases:**
  1. The home shows, in order: workspace name and description, the member's assignments, the catch-up card when there are changes, recent pages, and a members summary.
  2. The description is editable by owners and shown as plain text, never rendered as markup.
  3. Each section has its own empty state sentence, and the page never shows an empty section without one.
  4. The page loads in one request with bounded queries, and each section caps at 10 rows with a link to its full view (HIS-060).
  5. A member with no role beyond reader sees the same sections without the owner controls.
  6. The page states the member's role once, in one word, near the name.
  7. A workspace with no pages at all shows the first-page action instead of empty lists (COL-151).
  8. A test asserts one request, the 10-row caps and the presence of an empty state in each section.
- **Data:** reads workspace, membership, notes, decks and assignments; no new table.
- **API and events:** `GET /api/workspaces/:id/home`; no event.
- **UI:** `apps/web/app/workspace/[id]/page.tsx` (new) with the five sections.
- **Repo placement:** `packages/core/src/workspace/home.ts` (new); handler `apps/web/src/server/handlers/workspaces/[id]/home/route.ts` (new); components in `apps/web/src/components/workspace/` (new).
- **Dependencies:** COL-151, COL-039, COL-190, HIS-060, COL-031.
- **Acceptance:**
  - [ ] The five sections appear in the stated order.
  - [ ] The page loads in one request.
  - [ ] Each section caps at 10 rows.
  - [ ] Every section has an empty state.
- **Test plan:** a handler test for the single-request shape; a query-count test; component tests per empty state.
- **Sources:** none external.
- **Baseline:** [ ] No workspace route exists; there is no home page for a shared workspace.
- **Arabic and RTL:** Section headings and empty states are Arabic-ready; the page mirrors in RTL and page names keep their own direction.

### COL-281 The member's own work first

- **Parent / sub-features:** parent COL-280, children COL-281.1 to COL-281.2
- **What it does:** Puts assignments and review requests addressed to the member above everything else, with the count and the nearest due date.
- **Rules and edge cases:**
  1. Assignments are ordered by due date, with undated ones last.
  2. Each row shows the object name, the kind (study, review, comment reply) and the due date when one exists.
  3. An overdue item is marked with a word, not only a colour, and sorts before the rest (COL-205).
  4. A member with nothing assigned sees one sentence and no empty list.
  5. Completing an assignment from the home removes it without a page reload and without changing its history entry.
  6. An assignment on an object the member can no longer read is removed from the list and the member is told once (COL-036).
  7. The section caps at 10 rows and links to the full list.
  8. A test asserts overdue items sort first and that a completed item leaves the list immediately.
- **Data:** reads assignments; no new table.
- **API and events:** part of the home read; completion emits the existing assignment event.
- **UI:** the first content section on the home, with a count in its heading.
- **Repo placement:** `packages/core/src/workspace/assignments.ts` (new); component `apps/web/src/components/workspace/AssignmentList.tsx` (new).
- **Dependencies:** COL-280, COL-036, COL-162, COL-205.
- **Acceptance:**
  - [ ] Overdue items sort first and carry a word.
  - [ ] Undated items sort last.
  - [ ] Completion removes the row without reload.
  - [ ] An unreadable assignment is removed and told once.
- **Test plan:** unit tests over ordering; a completion test; a permission test.
- **Sources:** none external.
- **Baseline:** [ ] No assignment surface exists outside a shared deck.
- **Arabic and RTL:** Due dates use the learner's calendar setting and Western digits; the overdue word is one translatable label.

### COL-282 Recent pages and who changed them

- **Parent / sub-features:** parent COL-280, children COL-282.1 to COL-282.2
- **What it does:** Lists the pages changed most recently with the member who changed each one and the time, so a reader can see the workspace's pulse.
- **Rules and edge cases:**
  1. Rows are ordered by last change, newest first, and a page appears once however many edits it had.
  2. Each row shows the page name, the last editor's display name and the time in a relative form for the last day.
  3. A page changed by a member the reader blocked still appears, with the name shown plainly (COL-252).
  4. A page the reader cannot read is excluded before the list is built.
  5. The list caps at 10 rows and links to the full page list, which itself is paged (HIS-060).
  6. A workspace whose pages are all older than 30 days says the workspace has been quiet rather than showing stale rows as new.
  7. A test asserts one row per page and that an unreadable page is excluded.
- **Data:** reads pages with last-editor fields; no new table.
- **API and events:** part of the home read; no event.
- **UI:** third section on the home with a link to all pages.
- **Repo placement:** `packages/core/src/workspace/recent.ts` (new); component `apps/web/src/components/workspace/RecentPages.tsx` (new).
- **Dependencies:** COL-280, COL-211, HIS-060, COL-252.
- **Acceptance:**
  - [ ] One row per page.
  - [ ] An unreadable page is excluded.
  - [ ] Relative times apply only within a day.
  - [ ] A quiet workspace says so.
- **Test plan:** unit tests for dedupe and relative time; a permission test; a component test for the quiet state.
- **Sources:** none external.
- **Baseline:** [ ] No recent-pages list exists.
- **Arabic and RTL:** Relative time phrases are Arabic-ready with Arabic plural forms; names keep their own direction.

### COL-283 The members summary

- **Parent / sub-features:** parent COL-280, children COL-283.1 to COL-283.2
- **What it does:** Shows how many members there are, who the owners are and who joined recently, without turning the home into a directory.
- **Rules and edge cases:**
  1. The summary shows the member count, the owner names and up to three members who joined in the last 30 days.
  2. A guest is counted separately and marked as a guest (COL-032).
  3. A member who has not signed in for 90 days is marked as inactive in the count breakdown, not removed from it (proposal).
  4. Only owners see the inactive breakdown; other members see the total.
  5. The summary links to the member directory for the full list (COL-033).
  6. Names are display names, and a member with no display name is shown by a neutral label rather than an address.
  7. A test asserts guests are counted separately and that the inactive breakdown is owner-only.
- **Data:** reads members; no new table.
- **API and events:** part of the home read; no event.
- **UI:** members section with a count, owner names and a directory link.
- **Repo placement:** `packages/core/src/workspace/members-summary.ts` (new); component `apps/web/src/components/workspace/MembersSummary.tsx` (new).
- **Dependencies:** COL-280, COL-032, COL-033, COL-210.
- **Acceptance:**
  - [ ] Guests are counted separately and marked.
  - [ ] The inactive breakdown is owner-only.
  - [ ] A member without a display name gets a neutral label.
  - [ ] The summary links to the directory.
- **Test plan:** unit tests per role; a label test for the missing display name; a component test.
- **Sources:** none external; the 90-day inactivity mark is our proposal.
- **Baseline:** [ ] No members summary exists.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms; names keep their own direction and the guest label is translatable.

### COL-284 The home does not become an inbox

- **Parent / sub-features:** parent COL-280, children COL-284.1 to COL-284.2
- **What it does:** Fixes what the home may not do: no notification list, no unread badge, no auto-refresh loop, no ordering by notification recency.
- **Rules and edge cases:**
  1. The home shows no notification list and no unread count; notifications stay in their own surface (COL-090).
  2. The home refreshes on open and on an explicit action, not on a timer.
  3. The home never marks anything read on the member's behalf, except the catch-up marker it owns (COL-270).
  4. The home is not the default landing page for a notification link; a notification opens its object directly.
  5. The home does not show a count of everything in the workspace, because that number invites treating it as a queue.
  6. A failed section load shows that section's error with a retry, while the other sections still render.
  7. A test asserts no timer and that one failed section does not blank the page.
- **Data:** none.
- **API and events:** no events.
- **UI:** per-section error states with a retry.
- **Repo placement:** component-level behavior in `apps/web/src/components/workspace/`; no server change.
- **Dependencies:** COL-280, COL-090, COL-270.
- **Acceptance:**
  - [ ] No notification list or unread count appears.
  - [ ] There is no timer refresh.
  - [ ] A failed section does not blank the page.
  - [ ] The home marks nothing read except its own marker.
- **Test plan:** a timer test with a fake clock; a partial-failure component test; a marker test.
- **Sources:** none external.
- **Baseline:** [ ] The boundary is undecided today because no home exists.
- **Arabic and RTL:** Error and retry copy is Arabic-ready; nothing else is direction-specific.

### COL-285 The home for a member who is only reading

- **Parent / sub-features:** parent COL-280, children COL-285.1 to COL-285.2
- **What it does:** States what a reader sees on the home, since most members of a shared study workspace read more than they write.
- **Rules and edge cases:**
  1. A reader sees the description, recent pages, the members summary and any page shared with them directly.
  2. A reader sees no assignments section unless something is assigned to them, and then only their own.
  3. Owner controls are absent rather than disabled, so a reader is not shown a locked door.
  4. A reader's catch-up card works the same as anyone's (COL-271).
  5. A reader who is also a guest sees the guest label on their own role line and no members summary (COL-032).
  6. A reader cannot open the settings section from the home, and the link is not rendered.
  7. A test asserts the absence of owner controls and of the members summary for a guest.
- **Data:** reads membership role; no new table.
- **API and events:** part of the home read.
- **UI:** role-dependent section rendering.
- **Repo placement:** `packages/core/src/workspace/home.ts`; components in `apps/web/src/components/workspace/`.
- **Dependencies:** COL-280, COL-271, COL-031, COL-032.
- **Acceptance:**
  - [ ] A reader sees no owner controls.
  - [ ] A guest sees no members summary.
  - [ ] A reader's assignments appear only when they exist.
  - [ ] The settings link is not rendered for a reader.
- **Test plan:** role matrix tests; a guest test; a component test for absent controls.
- **Sources:** none external.
- **Baseline:** [ ] No role-dependent home exists.
- **Arabic and RTL:** Role words are Arabic-ready and the guest label is one translatable phrase.
