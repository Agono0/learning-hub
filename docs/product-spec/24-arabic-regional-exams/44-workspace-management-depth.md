# 24.44 Workspace management depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-367+). Anchors: workspaces ARE-191 block, member scope ARE-289, retention ARE-292, share modules (verified `share.ts`, `share-channel-sync.ts`).

### ARE-367 Workspace roles and permissions

- **Parent / sub-features:** ARE-191.
- **What it does:** workspaces have owner, co-teacher and member roles; the permission matrix is fixed and shown in the workspace settings.
- **Rules and edge cases:**
  1. Owners do everything; co-teachers build exams, grade and invite, but cannot close the workspace or remove the owner.
  2. Members take exams, see their own results and the shared scope (ARE-289).
  3. Role changes notify the affected person in-app (NCH-005 rules).
  4. The matrix renders from the permission registry so it cannot drift from behavior.
  5. A workspace always has exactly one owner; transfer requires the new owner's acceptance.
- **Data:** Role rows per member.
- **API and events:** Workspace routes.
- **UI:** Role matrix; member list.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-191, ARE-289, NCH-005.
- **Acceptance:**
  - [ ] Co-teacher refused at close (handler test).
  - [ ] Matrix matches enforced behavior (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Role names are catalog entries.

### ARE-368 Member capacity and honest limits

- **Parent / sub-features:** ARE-367.
- **What it does:** workspaces state a member capacity (200 `proposal`) and performance expectations near it, before anyone hits them.
- **Rules and edge cases:**
  1. The invite flow warns at 80 percent of capacity with the exact numbers.
  2. At capacity, invites refuse with the reason and the option to remove stale members.
  3. The capacity exists to keep sync and grading lists responsive; the screen says so plainly.
  4. Capacity is per workspace, not per teacher account.
  5. The number lives in one constant so adjusting it is a spec-visible change.
- **Data:** Capacity constant; member counts.
- **API and events:** Workspace routes.
- **UI:** Capacity warnings.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-191, ARE-296, ARE-367.
- **Acceptance:**
  - [ ] Invite at capacity refused (handler test).
  - [ ] Warning threshold renders (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-369 Workspace archival

- **Parent / sub-features:** ARE-194.
- **What it does:** archiving a workspace freezes it: no new exams or invites, existing data stays readable per the share terms.
- **Rules and edge cases:**
  1. Members see the workspace marked archived with the archive date.
  2. Archived workspaces keep grading possible for in-flight work for 30 days (`proposal`), then read-only.
  3. The owner unarchives freely; the action logs in the audit trail (ARE-170).
  4. Archiving never deletes anything; deletion follows ARE-194 and ARE-292 rules separately.
  5. Archived workspaces collapse to a section at the end of the workspace list.
- **Data:** Archive flag with dates.
- **API and events:** Workspace routes.
- **UI:** Archive flow; list section.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-194, ARE-292, ARE-367.
- **Acceptance:**
  - [ ] Archived workspace refuses new invites (handler test).
  - [ ] Unarchive logs to trail (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-370 Workspace data export for teachers

- **Parent / sub-features:** ARE-252.
- **What it does:** teachers export their workspace data: exams, rubrics, member list, published results, as one archive with a manifest.
- **Rules and edge cases:**
  1. The export includes only what the teacher role may see (ARE-289 scope); member-private data is never included.
  2. The manifest lists contents with counts and the export date.
  3. Member names export only where the member chose a visible name (PFL-001); aliases export otherwise.
  4. The archive follows the backup portability rules (BKS-004) so it stays readable.
  5. The export action logs in the audit trail (ARE-170).
- **Data:** Archive files with manifest.
- **API and events:** Workspace routes; export route.
- **UI:** Export flow.
- **Repo placement:** Workspaces; settings.
- **Dependencies:** ARE-170, ARE-252, ARE-289, BKS-004, PFL-001.
- **Acceptance:**
  - [ ] Export contains only scoped data (unit test).
  - [ ] Manifest counts match (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Manifest machine-readable; UI copy localizes.

### ARE-371 Workspace templates

- **Parent / sub-features:** ARE-295.
- **What it does:** a workspace saves as a template: structure, exam skeletons, rubric templates, settings; members and their data never copy.
- **Rules and edge cases:**
  1. Applying a template to a new workspace previews every element before creating.
  2. Templates version with the app and refuse to apply when their schema is newer (packet version pattern, ARE-301).
  3. The template list shows source workspace, created date and element counts.
  4. Templates share between teachers via the share modules (verified) with the same link rules (SHS-002).
  5. Deleting a template never affects workspaces created from it.
- **Data:** Template rows.
- **API and events:** Workspace routes; share routes.
- **UI:** Template list; apply preview.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-295, ARE-301, ARE-367, SHS-002.
- **Acceptance:**
  - [ ] Template contains no member rows (unit test).
  - [ ] Newer schema refuses (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (share verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-372 Workspace activity feed

- **Parent / sub-features:** ARE-216.
- **What it does:** the teacher board carries an activity feed: joins, submissions, grades published, disputes, each item linking its target.
- **Rules and edge cases:**
  1. The feed keeps 100 items (`proposal`) per workspace, oldest rolling off.
  2. Items group by day with locale-correct dates (FMT block).
  3. The feed respects the member's notification choices for what also pushes (NCH-005).
  4. Feed items never contain answer content, only event facts.
  5. The feed renders offline from synced data.
- **Data:** Activity rows.
- **API and events:** Workspace routes.
- **UI:** Activity feed.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-216, ARE-289, FMT-001, NCH-005.
- **Acceptance:**
  - [ ] Feed caps at 100 (unit test).
  - [ ] Items link correctly (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates and strings localize.
