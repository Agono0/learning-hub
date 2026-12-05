# 04.30 Page lifecycle states and archive

**Status:** reachable - `packages/core/src/tasks/trash.ts` exists and the import graph reaches it; `packages/core/tests/tasks-trash.test.ts` imports it; not driven in a browser.

The states a page moves through: draft, active, archived, trashed and purged, with exact transitions and what each state does to search, links and sharing. PGS-004 and PGS-148 own trash and retention, PGS-161 the untitled draft. This file owns the archive state and the full transition table.

Research: `../research/notion-inventory-04-sharing.md` (archived and deleted pages), `../research/capacities-inventory-01-core-model.md` (object states), `../research/appflowy-inventory-07-collaboration-sharing.md` (page trash). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `notes` (line 40) has no state column other than a deleted marker used by trash (`packages/core/src/tasks/trash.ts`, 30 day window). There is no archive state.

### PGS-410 [ ] State table and allowed transitions

- **Parent / sub-features:** parent PGS-410. Children .1 states, .2 transitions, .3 refusals.
- **What it does:** One table lists the page states and which moves between them are allowed.
- **Rules and edge cases:**
  1. States are draft, active, archived, trashed and purged, and purged is final.
  2. Draft to active happens on first explicit save or after the first 10 words, as PGS-162 defines.
  3. Active to archived, active to trashed, archived to active, archived to trashed and trashed to active are allowed; trashed to archived is not.
  4. A refused transition shows the current state and the allowed next states.
  5. Every transition writes a page event with actor and time.
  6. Transitions on a locked page need the unlock first, except purge by the retention job.
  7. The state is a single column so a page is never in two states.
  8. The table is a constant in code and a test asserts every pair.
- **Data:** `pages.state` enum column. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/state` with `{to}`; emits `page.state.changed`.
- **UI:** a state badge and a menu of allowed moves.
- **Repo placement:** `packages/core/src/pages/lifecycle.ts` (new), tests `packages/core/tests/lifecycle.test.ts` (new).
- **Dependencies:** PGS-004, PGS-161.
- **Acceptance:**
  - [ ] Every pair is tested.
  - [ ] Trashed to archived is refused.
  - [ ] Each transition logs an event.
- **Test plan:** exhaustive pair table test; lock test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our transition table.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** State names are translated; badges keep the word as well as an icon.

### PGS-411 [ ] Archive a page

- **Parent / sub-features:** parent PGS-410. Children .1 archive, .2 children, .3 unarchive.
- **What it does:** Archiving hides a page from daily work without deleting it.
- **Rules and edge cases:**
  1. Archive keeps content, links, history and shares, and sets the state to archived.
  2. The page leaves the tree, the quick switch and default search, and shows under an Archive section.
  3. Archiving a page with children asks whether to archive children too; the default is yes.
  4. Incoming links still resolve and show an archived badge, and open the page read only.
  5. An archived page cannot be edited; editing needs Unarchive first.
  6. Unarchive returns the page to its parent, or to the space root if the parent is archived or gone.
  7. An archived page keeps counting toward storage but not toward the page count limit of a plan.
  8. Archive is undoable from the toast for 10 seconds.
- **Data:** `pages.archived_at`, `archived_by`.
- **API and events:** `POST /api/pages/[id]/archive`; emits `page.archived`.
- **UI:** an Archive action and section.
- **Repo placement:** `apps/web/src/components/pages/ArchivePage.tsx` (new).
- **Dependencies:** PGS-410.
- **Acceptance:**
  - [ ] Archived pages leave default search.
  - [ ] Unarchive falls back to the space root.
  - [ ] Links show a badge.
- **Test plan:** archive and unarchive tests; link render test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our transition table.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Badge sits at the inline end of the title.

### PGS-412 [ ] Archived page in search, links and graph

- **Parent / sub-features:** parent PGS-410. Children .1 search, .2 graph, .3 mentions.
- **What it does:** Each feature has a fixed rule for archived pages.
- **Rules and edge cases:**
  1. Search excludes archived pages unless the filter Include archived is on, shown as a chip.
  2. The graph hides archived nodes by default and offers a toggle; with it on they are drawn dimmed.
  3. Unlinked mention scans and link suggestions never propose an archived page as a target.
  4. Backlinks from archived pages are listed in a collapsed group with a count.
  5. Autocomplete never suggests an archived page.
  6. Counts in the tag manager include archived pages in a separate figure.
  7. Export of a space includes archived pages only if the option is on.
  8. Published archived pages are unpublished at archive time.
- **Data:** none.
- **API and events:** filters on existing routes.
- **UI:** chips and toggles.
- **Repo placement:** `packages/core/src/pages/archive-filter.ts` (new).
- **Dependencies:** PGS-410, PGS-411.
- **Acceptance:**
  - [ ] Search excludes archived by default.
  - [ ] Graph toggle works.
  - [ ] Archive unpublishes.
- **Test plan:** filter tests per surface.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our transition table.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dimmed style is paired with a label.

### PGS-413 [ ] Bulk archive and auto archive rules

- **Parent / sub-features:** parent PGS-410. Children .1 bulk, .2 rule, .3 preview.
- **What it does:** Many pages can be archived by selection or by a rule that a manager sets.
- **Rules and edge cases:**
  1. Bulk archive uses the selection of PGS-420 and shows a count and the first 10 titles before applying.
  2. A rule archives pages not edited for a chosen period of 90, 180 or 365 days within a chosen space.
  3. A rule never archives pinned pages, favorites of anyone, daily pages or pages with open tasks.
  4. A rule runs weekly and sends managers one summary of the count archived.
  5. Every rule run can be undone for 7 days as one job.
  6. A rule is off by default.
  7. A rule can be dry run, which lists what it would archive without changing anything.
  8. Rules are logged in the audit log.
- **Data:** `archive_rules(id, space_id, idle_days, enabled, last_run_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/spaces/[id]/archive-rules`; emits `archive.rule.ran`.
- **UI:** a rules form with dry run.
- **Repo placement:** `packages/core/src/pages/archive-rules.ts` (new).
- **Dependencies:** PGS-410, PGS-411.
- **Acceptance:**
  - [ ] Pinned pages are never archived.
  - [ ] Dry run changes nothing.
  - [ ] Run undo lasts 7 days.
- **Test plan:** rule fixtures; dry run test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our transition table.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Period names are translated.

### PGS-414 [ ] Lifecycle state in sharing and publish

- **Parent / sub-features:** parent PGS-410. Children .1 share, .2 publish, .3 request.
- **What it does:** State changes keep sharing and publishing predictable.
- **Rules and edge cases:**
  1. Archive keeps share rows, but link access shows an Archived message to readers and blocks edits.
  2. Trash stops all access except for owners and managers who can restore.
  3. Restore from trash returns shares as they were, except published state which is not restored.
  4. A page in draft is visible only to its author until first save.
  5. Access requests to an archived page tell the requester it is archived and notify managers.
  6. Transfer of ownership (PGS-451) is allowed in archived state, not in trashed state.
  7. Guests lose access to archived pages in the same step as the archive.
  8. The message wording comes from the permission message catalog.
- **Data:** none.
- **API and events:** none.
- **UI:** state messages.
- **Repo placement:** `packages/core/src/pages/lifecycle-access.ts` (new).
- **Dependencies:** PGS-410, PGS-325.
- **Acceptance:**
  - [ ] Draft is author only.
  - [ ] Guests lose access at archive.
  - [ ] Restore does not republish.
- **Test plan:** access matrix per state.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our transition table.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are full sentences in Arabic, reviewed by a native reader.

### PGS-415 [ ] Purge and legal hold

- **Parent / sub-features:** parent PGS-410. Children .1 purge, .2 hold, .3 proof.
- **What it does:** Purge removes data for good, and a hold can stop it.
- **Rules and edge cases:**
  1. Purge runs when the trash window ends and removes page text, blocks, attachments not used elsewhere and index rows.
  2. History rows are purged with the page, and backups keep their copies until their own retention ends, which the dialog states.
  3. An admin can place a hold on a space or page, which stops purge and archive rules and shows a hold badge.
  4. A hold needs a reason of up to 300 characters and is logged.
  5. A hold is released by an admin only.
  6. A purge result writes a record with the page id, time and counts but no text.
  7. A manual purge from trash needs the typed word Delete and is irreversible, as the dialog says.
  8. Purge never runs on a page under hold, even if the owner empties trash.
- **Data:** `pages.hold_reason`, `hold_by`, `purge_log`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/hold`, `DELETE /api/pages/[id]`; emits `page.purged`.
- **UI:** a hold badge and a purge dialog.
- **Repo placement:** `packages/core/src/pages/purge.ts` (new).
- **Dependencies:** PGS-410, PGS-148.
- **Acceptance:**
  - [ ] Holds stop purge.
  - [ ] Records hold no text.
  - [ ] Manual purge needs typed word.
- **Test plan:** hold test; purge record test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our transition table.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Typed word is localized with the English word also accepted.
