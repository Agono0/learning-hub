# 04.62 Error and state detail for the page entity, favorites, trash, templates and workspaces

**Status:** reachable - `packages/core/src/workspace/identity.ts` exists and the import graph reaches it; `packages/core/tests/workspace-identity.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-001, PGS-003, PGS-004, PGS-006 and PGS-007. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-001, 003, 004, 006 and 007 state the main rules; failure and state detail is not written out.

### PGS-740 [ ] Page parent and tree integrity

- **Parent / sub-features:** deepens PGS-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page has exactly one parent except a root page, per PGS-001 rule 1.
- **Rules and edge cases:**
  1. A page has exactly one parent except a root page, per PGS-001 rule 1.
  2. A write that would orphan a page is refused.
  3. A move into a descendant is refused with the chain shown.
  4. A parent deleted in the same operation moves its subtree to trash together, per rule 4.
  5. No live child can sit under a deleted parent.
  6. A tree check job finds pages with missing parents and reports them without changing data.
  7. Depth is capped at 20 levels.
  8. A deeper move is refused with the limit.
- **Data:** none new.
- **API and events:** page write routes.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/tree-integrity.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] Orphaning write refused.
  - [ ] Cycle move refused.
  - [ ] Depth 21 refused.
- **Test plan:** tree tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-741 [ ] Page open failure states

- **Parent / sub-features:** deepens PGS-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page whose body fails to load still renders title, icon and properties, per PGS-001 rule 5.
- **Rules and edge cases:**
  1. A page whose body fails to load still renders title, icon and properties, per PGS-001 rule 5.
  2. The body area shows a repair state with Retry and Download raw.
  3. Retry runs up to 3 times with backoff.
  4. A body that fails validation opens read only.
  5. Raw data stays downloadable.
  6. The failure is logged with the page id only.
  7. The tree and search keep working.
  8. A repaired page writes one history entry.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]` partial result.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/BodyRepair.tsx` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] Title renders without body.
  - [ ] Raw is downloadable.
  - [ ] Repair is one history entry.
- **Test plan:** failure tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-742 [ ] Offline created pages and ids

- **Parent / sub-features:** deepens PGS-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page created offline gets a client id the server accepts, per PGS-001 rule 6.
- **Rules and edge cases:**
  1. A page created offline gets a client id the server accepts, per PGS-001 rule 6.
  2. A retry with the same id never creates a duplicate.
  3. An id collision returns a conflict and the client generates a new id once.
  4. Ids are time ordered unique ids.
  5. The page shows a pending mark until acknowledged.
  6. Children created offline under it follow in order.
  7. A rejected create shows the reason and keeps the text.
  8. Old note ids resolve through alias rows, per rule 7.
- **Data:** none new.
- **API and events:** `POST /api/pages` with `id`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/client-id.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] Retry makes no duplicate.
  - [ ] Alias resolves old note id.
  - [ ] Rejected create keeps text.
- **Test plan:** id tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-743 [ ] Duplicate title warning

- **Parent / sub-features:** deepens PGS-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** Titles are not unique, per PGS-001 rule 2.
- **Rules and edge cases:**
  1. Titles are not unique, per PGS-001 rule 2.
  2. A duplicate under the same parent shows a gentle warning at creation.
  3. The warning does not block saving.
  4. The warning names how many siblings share the title.
  5. Comparison is case insensitive and trimmed.
  6. Empty titles show Untitled and are never counted as duplicates.
  7. The warning appears once per page per session.
  8. Renaming into a duplicate shows the same warning.
- **Data:** none new.
- **API and events:** none; client check.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/DuplicateTitleHint.tsx` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] Warning does not block.
  - [ ] Untitled is not duplicate.
  - [ ] Shows once per session.
- **Test plan:** hint tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-744 [ ] Favorites states

- **Parent / sub-features:** deepens PGS-003. Children .1 rules, .2 states, .3 errors.
- **What it does:** Favorites reorder by drag and sync within a workspace, per PGS-003 rule 1.
- **Rules and edge cases:**
  1. Favorites reorder by drag and sync within a workspace, per PGS-003 rule 1.
  2. A deleted page shows a struck row with a remove action, per rule 3.
  3. A restored page returns to its old favorite position.
  4. A renamed page shows the new title, per rule 5.
  5. The section hides when empty, per rule 6.
  6. A favorite the person lost access to is removed with a count notice.
  7. Up to 100 favorites per workspace.
  8. The 101st is refused with the limit.
- **Data:** none new.
- **API and events:** `/api/favorites`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/favorites-state.ts` (new).
- **Dependencies:** PGS-003
- **Acceptance:**
  - [ ] Restore keeps position.
  - [ ] Lost access removes with notice.
  - [ ] 101st refused.
- **Test plan:** favorite tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-745 [ ] Recents rules

- **Parent / sub-features:** deepens PGS-003. Children .1 rules, .2 states, .3 errors.
- **What it does:** Recents cap at 20 per device and never sync, per PGS-003 rule 2.
- **Rules and edge cases:**
  1. Recents cap at 20 per device and never sync, per PGS-003 rule 2.
  2. A side peek does not add to recents, per rule 7.
  3. Opening a page moves it to the top.
  4. A deleted page leaves recents immediately.
  5. A page without access is removed on next sync.
  6. Clearing recents asks no confirm and is undoable for 10 seconds.
  7. Recents survive restart on the same device.
  8. Recents are private to the device.
- **Data:** none new.
- **API and events:** none; local.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/recents.ts` (new).
- **Dependencies:** PGS-003
- **Acceptance:**
  - [ ] Cap is 20.
  - [ ] Peek is excluded.
  - [ ] Clear is undoable.
- **Test plan:** recents tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-746 [ ] Restore edge cases

- **Parent / sub-features:** deepens PGS-004. Children .1 rules, .2 states, .3 errors.
- **What it does:** Restoring a subtree restores descendants deleted in the same operation only, per PGS-004 rule 1.
- **Rules and edge cases:**
  1. Restoring a subtree restores descendants deleted in the same operation only, per PGS-004 rule 1.
  2. A parent that is gone places the page at the top level with a notice naming it, per rule 2.
  3. A restored database row re-checks the row limit, per rule 6.
  4. A failed limit check blocks that row and lists it.
  5. A link to a trashed page shows a trash notice with restore, per rule 4.
  6. Restore is one history entry.
  7. Restore needs edit rights on the destination.
  8. Restoring twice is a no op.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/restore`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/restore.ts` (new).
- **Dependencies:** PGS-004
- **Acceptance:**
  - [ ] Earlier deleted children stay in trash.
  - [ ] Gone parent notice shown.
  - [ ] Second restore is no op.
- **Test plan:** restore tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-747 [ ] Purge and empty trash

- **Parent / sub-features:** deepens PGS-004. Children .1 rules, .2 states, .3 errors.
- **What it does:** Empty trash needs typing delete, per PGS-004 rule 3.
- **Rules and edge cases:**
  1. Empty trash needs typing delete, per PGS-004 rule 3.
  2. The purge job deletes pages older than 30 days with assets nothing else references, per rule 5.
  3. A page under hold is skipped.
  4. The job logs counts and never page titles.
  5. A purge failure retries next day and reports after 3 failures.
  6. Assets still referenced elsewhere stay.
  7. The purge never runs during a restore of the same subtree.
  8. Per person trash and admin trash follow rule 7.
- **Data:** none new.
- **API and events:** job `trash.purge`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/purge.ts` (new).
- **Dependencies:** PGS-004
- **Acceptance:**
  - [ ] Referenced assets stay.
  - [ ] Held pages skipped.
  - [ ] Titles not logged.
- **Test plan:** purge tests with a fake clock.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-748 [ ] Template creation errors

- **Parent / sub-features:** deepens PGS-006. Children .1 rules, .2 states, .3 errors.
- **What it does:** Using a template copies independently, per PGS-006 rule 1.
- **Rules and edge cases:**
  1. Using a template copies independently, per PGS-006 rule 1.
  2. Saving a page with more than 200 descendants is refused with the count, per rule 6.
  3. A template name is 1 to 80 characters and unique per owner.
  4. A template with learning blocks asks before creating cards and states the count, per rule 3.
  5. Declining creates the page without cards.
  6. A failed copy rolls back the whole page.
  7. An unfilled variable shows its name in brackets, per rule 4.
  8. A template from an older version keeps unknown blocks as placeholders, per rule 5.
- **Data:** none new.
- **API and events:** `POST /api/templates/[id]/use`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/template-use.ts` (new).
- **Dependencies:** PGS-006
- **Acceptance:**
  - [ ] 201 descendants refused.
  - [ ] Decline skips cards.
  - [ ] Rollback is whole.
- **Test plan:** template tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-749 [ ] Template pack import safety

- **Parent / sub-features:** deepens PGS-006. Children .1 rules, .2 states, .3 errors.
- **What it does:** A pack with a script, an external fetch or a path outside the template folder is refused, per PGS-006 rule 7.
- **Rules and edge cases:**
  1. A pack with a script, an external fetch or a path outside the template folder is refused, per PGS-006 rule 7.
  2. The refusal names the first offending item type, not its content.
  3. Pack size is at most 10 MB.
  4. A pack holds at most 100 templates.
  5. A partial pack is never imported.
  6. Imported templates are labeled with their source pack.
  7. A pack is validated before any write.
  8. Import is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/templates/import`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/template-pack.ts` (new).
- **Dependencies:** PGS-006
- **Acceptance:**
  - [ ] Script is refused.
  - [ ] No partial import.
  - [ ] Over 100 refused.
- **Test plan:** pack tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-750 [ ] Switching workspaces

- **Parent / sub-features:** deepens PGS-007. Children .1 rules, .2 states, .3 errors.
- **What it does:** Switching is instant and keeps open page and tree scroll, per PGS-007 rule 1.
- **Rules and edge cases:**
  1. Switching is instant and keeps open page and tree scroll, per PGS-007 rule 1.
  2. Data never crosses workspaces in search, links or graph, per rule 2.
  3. A switch while a save is pending finishes the save first.
  4. A switch to a workspace the person lost access to shows the not available state.
  5. The active workspace is restored per device and never synced, per rule 7.
  6. A deep link to another workspace asks to switch.
  7. The switcher lists up to 20, per rule 6.
  8. The 21st is refused with the limit.
- **Data:** none new.
- **API and events:** client state.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/workspace-switch.ts` (new).
- **Dependencies:** PGS-007
- **Acceptance:**
  - [ ] No cross workspace data.
  - [ ] Pending save finishes.
  - [ ] 21st refused.
- **Test plan:** switch tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-751 [ ] Workspace sync keys and theme

- **Parent / sub-features:** deepens PGS-007. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each workspace has its own sync key, per PGS-007 rule 3.
- **Rules and edge cases:**
  1. Each workspace has its own sync key, per PGS-007 rule 3.
  2. Theme applies only inside that workspace, per rule 4.
  3. A name is 1 to 60 characters.
  4. An icon is an emoji or an uploaded image under 1 MB.
  5. A missing icon shows initials.
  6. Key rotation is part of deletion, per rule 5.
  7. Key material is never logged.
  8. Theme changes apply without reload.
- **Data:** none new.
- **API and events:** `PATCH /api/workspaces/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspace/identity.ts` (new).
- **Dependencies:** PGS-007
- **Acceptance:**
  - [ ] Name over 60 refused.
  - [ ] Theme stays inside workspace.
  - [ ] Keys not logged.
- **Test plan:** identity tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
