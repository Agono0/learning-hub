# 12.23 A member's own contributions

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts`, where author columns exist in four places and not in the ones this file first assumed: `comment_comments.author_id` (not null), `page_snapshots.author_id` (not null, default `'local'`), `course_announcements.author_id` and `course_imports.author_id`. `workspace_pages`, `notes`, `decks`, `task_attachments` and `workspace_files` carry no author or uploader column at all. `workspace_members` stores `display_name`, `removed_at`, `removal_branch` (`'transfer' | 'archive' | 'delete'`, ADX-003), `state` (`'active' | 'invited' | 'suspended'`) and a nullable `actor_id`, HIS-029 (activity log), HIS-023 (version authors and attribution), HIS-203 (retention and export), COL-210 (owner, editor and contributor), COL-214 (ownership when a member is removed). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member writes pages, comments and decks in workspaces other people own, then leaves. Nothing lists what they wrote, and nothing lets them take a copy before access ends. These entries give a member an index of their own contributions and a way to export it, without exposing anything about anyone else.

### HIS-290 A list of what you wrote

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-290.1 to HIS-290.3
- **What it does:** Shows a member every page, comment, deck and attachment they authored, across every workspace they can currently read.
- **Rules and edge cases:**
  1. The list covers four kinds: pages, comments, decks, attachments.
  2. Each row shows the object name, the workspace, the created time and the last edit time.
  3. Only objects the member can currently read appear; access lost since writing removes the row and the count.
  4. The list is per member and never visible to another member, including owners.
  5. Rows are ordered by last edit, newest first, with a filter per kind and per workspace.
  6. A comment the member later deleted does not appear; a comment an owner removed appears with a removed marker and no text (COL-254).
  7. The list caps at 200 rows with an exact total, and pages beyond that (HIS-060).
  8. A test asserts another member cannot read the list and that a deleted comment is absent.
- **Data:** derived from author columns; no new table.
- **API and events:** `GET /api/me/contributions`; no event.
- **UI:** a settings screen section with the kind and workspace filters.
- **Repo placement:** `packages/core/src/contributions/index.ts` (new); handler `apps/web/src/server/handlers/me/contributions/route.ts` (new); page `apps/web/app/settings/contributions/page.tsx` (new).
- **Dependencies:** HIS-029, HIS-023, COL-210, HIS-060.
- **Acceptance:**
  - [ ] Four kinds are listed.
  - [ ] Only currently readable objects appear.
  - [ ] Another member cannot read the list.
  - [ ] The total is exact when the list is capped.
- **Test plan:** authorization tests across two members; a permission-loss test; a paging test.
- **Sources:** none external.
- **Baseline:** [~] Authorship is recorded and readable, but not as this entry's list. `page_audit_log` carries the actor on every page action and is read back per page by `listPageAudit` (`packages/db/src/repos/page-audit.ts:66`) through `GET /api/pages/[id]/audit`, and `getActivityTimeline` behind `GET /api/timeline` gives one learner's own activity stream from the append-only ledgers (reviews, XP, focus, planted trees, coins, friction). [ ] Missing: a per-member contribution list across object types, and the authorship rule this entry asks for. The four kinds are also not equal: comments carry an author column, page authorship lives per snapshot (`page_snapshots.author_id`, default `'local'`), and pages, decks and attachments carry none, so three of the four kinds need an author column before this list can be built. That is a schema change, and it is blocked while migrations above 432 are frozen: the block is named here rather than resolved, and the requirement is not reduced to the two kinds that would work today.
- **Arabic and RTL:** Object names keep their own direction; times use the learner's calendar setting and counts use Western digits.

### HIS-291 What counts as a contribution

- **Parent / sub-features:** parent HIS-290, children HIS-291.1 to HIS-291.2
- **What it does:** Fixes the rule for authorship: the author of the object as recorded, not the last editor, and states the cases where that is not obvious.
- **Rules and edge cases:**
  1. A page counts for the member recorded as its author, even if others edited it afterwards.
  2. A comment counts for its author, and an edit by a moderator does not move authorship.
  3. A deck counts for its creator, and a copy of it counts for the member who made the copy (COL-145).
  4. An attachment counts for the member who uploaded it.
  5. A version a member wrote counts only as an edit of a page they did not author; it appears in the page's history, not as a separate contribution.
  6. Content created by the assistant on a member's behalf counts for that member, with a marker that it was assistant-written (COL-047).
  7. Content created by an import counts for the member who ran the import, with a marker.
  8. A test asserts authorship does not move on a later edit and that a copy counts for the copier.
- **Data:** reads author and provenance fields; no new table.
- **API and events:** part of the contributions read.
- **UI:** a provenance marker on assistant-written and imported rows.
- **Repo placement:** `packages/core/src/contributions/authorship.ts` (new).
- **Dependencies:** HIS-290, COL-145, COL-047, HIS-180.
- **Acceptance:**
  - [ ] Later edits do not move authorship.
  - [ ] A copy counts for the copier.
  - [ ] Assistant-written content is marked.
  - [ ] Imported content is marked.
- **Test plan:** unit tests per case; a provenance marker test; a copy test.
- **Sources:** none external.
- **Baseline:** [~] Authorship exists in one of the four object tables and defaults to `'local'` where it does: `comment_comments.author_id` is the only object-level author column, `page_snapshots.author_id` records who wrote each version and defaults to `'local'` for a single-user write, and `workspace_pages`, `decks` and the attachment tables have no author column at all. No rule states the cases this entry fixes, and rule 1 has nothing to read for three of the four kinds.
- **Arabic and RTL:** Marker words are Arabic-ready; object names keep their own direction.

### HIS-292 Exporting your own contributions

- **Parent / sub-features:** parent HIS-290, children HIS-292.1 to HIS-292.2
- **What it does:** Lets a member export the list and the content they authored, in one file, before losing access to a workspace.
- **Rules and edge cases:**
  1. The export holds a manifest of the list plus one file per page and deck the member authored, and a single file for their comments.
  2. Comments are exported with the page name and the time, and without other members' comments.
  3. A page exported this way includes the member's own text and not the parts other members added after their last edit, which are marked as omitted.
  4. The export states what was omitted and why, so a reader is not misled about completeness.
  5. An export of more than 500 pages is split into numbered parts, each with its own manifest (proposal).
  6. The export runs on demand and finishes with a download link that expires after 24 hours.
  7. A test asserts other members' comments are absent and that the omitted-parts statement is present.
- **Data:** export job and manifest; no new table.
- **API and events:** `POST /api/me/contributions/export`; event `export.ready`.
- **UI:** export action with the part count and the expiry stated.
- **Repo placement:** `packages/core/src/contributions/export.ts` (new); handler `apps/web/src/server/handlers/me/contributions/export/route.ts` (new).
- **Dependencies:** HIS-290, HIS-051, COL-117, HIS-203.
- **Acceptance:**
  - [ ] Other members' comments are absent.
  - [ ] The omitted-parts statement is present.
  - [ ] Large exports are split with per-part manifests.
  - [ ] The download link expires after 24 hours.
- **Test plan:** an export content test; a split test with a stubbed page count; a link-expiry test.
- **Sources:** none external; the 500-page split and 24-hour link are our proposals.
- **Baseline:** [ ] No per-member export exists, and there is no workspace export either: the exports in the tree are per object type (the deck export at `apps/web/src/server/handlers/export/route.ts`, plus notes, highlights, courses, databases, vault canvases, the page graph and template packs) and per admin (members export, audit export, export bundles under `apps/web/src/server/handlers/admin/`). None of them selects by author.
- **Arabic and RTL:** Exported page text keeps its own direction; the manifest is English keys with the content untouched.

### HIS-293 Contributions you can no longer read

- **Parent / sub-features:** parent HIS-290, children HIS-293.1 to HIS-293.2
- **What it does:** States what a member keeps after access ends: the fact that they wrote something, and no content.
- **Rules and edge cases:**
  1. After access ends, the row stays with the object name, the workspace name and the time, and no content.
  2. The member is told once that access ended and that the content is no longer available to them.
  3. An export after access ends contains the names and times only, with a statement that content was not included.
  4. A member removed for a policy reason sees the same as any other removal; the reason is not disclosed in this list (COL-035).
  5. Access restored later brings the content back into the list and the export.
  6. A member cannot use this list to read content they lost access to by any indirect route.
  7. A test asserts no content appears after access ends and that restored access brings it back.
- **Data:** reads membership state at read time; no new table.
- **API and events:** part of the contributions read and export.
- **UI:** rows marked as no longer accessible, with the content action absent.
- **Repo placement:** `packages/core/src/contributions/access.ts` (new).
- **Dependencies:** HIS-290, COL-035, COL-214, HIS-292.
- **Acceptance:**
  - [ ] Names and times survive lost access.
  - [ ] No content appears after access ends.
  - [ ] The member is told once.
  - [ ] Restored access brings content back.
- **Test plan:** access-state tests across removal and restore; an export test; an indirect-read test.
- **Sources:** none external.
- **Baseline:** [ ] No contribution list exists, so no access rule is stated. The access state itself is readable at read time: `workspace_members` carries `state` (`'active' | 'invited' | 'suspended'`), `removed_at` and `removal_branch`, so "can this member still read this workspace" is a column read rather than a new concept.
- **Arabic and RTL:** The access-ended sentence is one translatable string; names keep their own direction.

### HIS-294 Attribution after you leave

- **Parent / sub-features:** parent HIS-290, children HIS-294.1 to HIS-294.2
- **What it does:** States what the workspace keeps about a member who left, so their name does not vanish from pages they wrote.
- **Rules and edge cases:**
  1. A departed member's name stays on pages, comments and versions they authored, marked as a former member.
  2. The display name used is the one at the time of departure, kept as a stored value, not looked up live.
  3. An owner may not replace a departed author's name with their own.
  4. A departed member's profile link is removed, and the name is plain text.
  5. A member who asked for their name to be shortened before leaving has that value stored (COL-033).
  6. The workspace export keeps the same attribution.
  7. A test asserts a departed author's name is stored, marked, and not rewritten by an owner.
- **Data:** attribution rows store a name snapshot at departure; no new table.
- **API and events:** written when membership ends; no new event.
- **UI:** former-member marker next to the name.
- **Repo placement:** `packages/core/src/contributions/attribution.ts` (new); membership end path.
- **Dependencies:** HIS-290, COL-214, COL-033, HIS-023.
- **Acceptance:**
  - [ ] The name is stored, not looked up.
  - [ ] The former-member marker appears.
  - [ ] An owner cannot rewrite the name.
  - [ ] The profile link is gone.
- **Test plan:** unit tests over the departure write; an owner-rewrite test; an export attribution test.
- **Sources:** none external.
- **Baseline:** [~] A stored name per membership already exists: `workspace_members` carries `display_name` alongside `removed_at`, `removal_branch` (`'transfer' | 'archive' | 'delete'`) and `state`, so a departure can keep the name on the membership row instead of looking it up live. What is missing is the content side: the author columns that exist store an id whose resolution to that stored name is defined nowhere, nothing marks a former member on a page, comment or version, and nothing forbids an owner rewriting the name.
- **Arabic and RTL:** The former-member marker is one translatable phrase; stored names keep their own direction.

### HIS-295 Keeping the contribution index honest

- **Parent / sub-features:** parent HIS-290, children HIS-295.1 to HIS-295.2
- **What it does:** States how the list stays correct when objects are deleted, restored, copied or moved between workspaces.
- **Rules and edge cases:**
  1. Deleting an object removes it from the list on the next read, and restoring it brings it back with its original created time.
  2. Moving a page to another workspace changes the workspace shown, not the authorship.
  3. A copy is a new row for the copier and leaves the original row untouched.
  4. A permanent delete removes the row and leaves a count of removed items for 30 days, so a member can see why a total changed (proposal).
  5. The list is computed from live rows on every read, so there is no index to drift.
  6. A read of more than 200 rows is paged rather than recomputed, and the total comes from a count query in the same read.
  7. A test asserts a delete removes and a restore returns the row with the original time, and that no stored index exists.
- **Data:** none beyond existing tables.
- **API and events:** part of the contributions read.
- **UI:** the removed-items count for the last 30 days at the foot of the list.
- **Repo placement:** `packages/core/src/contributions/index.ts`.
- **Dependencies:** HIS-290, HIS-001, HIS-081, HIS-060.
- **Acceptance:**
  - [ ] A delete removes the row on the next read.
  - [ ] A restore returns the original created time.
  - [ ] A move changes only the workspace shown.
  - [ ] No stored index exists.
- **Test plan:** unit tests per transition; a count test asserting one count query; a paging test.
- **Sources:** none external; the 30-day removed count is our proposal.
- **Baseline:** [ ] No index exists, and no rule states these transitions, though the transitions are representable: `workspace_pages` carries `deleted_at` and `deleted_root_id`, so a delete is a stamp on the row rather than a row loss and a restore can keep the original `created_at`.
- **Arabic and RTL:** The removed-items sentence is Arabic-ready with Western digits.
