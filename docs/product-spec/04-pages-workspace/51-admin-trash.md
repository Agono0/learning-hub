# 04.51 Admin view of workspace trash

Admins see and manage trash across all spaces. Personal trash and TTL are in the lifecycle file (04.30) and trash.ts (TRASH_TTL_DAYS=30).

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Trash is per person; there is no admin view.

### PGS-610 [ ] Workspace trash list

- **Parent / sub-features:** parent PGS-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** Admins see trashed pages across spaces they administer.
- **Rules and edge cases:**
  1. Admins see trashed pages across spaces they administer.
  2. Rows show page id count, trashed by, trashed at and days left.
  3. Titles show only for readable pages, else Hidden page.
  4. Sort is soonest purge first.
  5. Filter by space, person and date.
  6. The list loads 50 at a time.
  7. Private pages of others are listed without titles.
  8. Opening the list is an audit event.
- **Data:** none new.
- **API and events:** `GET /api/workspaces/[id]/trash?space=&by=`.
- **UI:** admin table.
- **Repo placement:** `apps/web/src/components/settings/AdminTrash.tsx` (new).
- **Dependencies:** page lifecycle (04.30), audit log (PGS-540)
- **Acceptance:**
  - [ ] Hidden page shows no title.
  - [ ] Sorted by soonest purge.
  - [ ] Opening is audited.
- **Test plan:** list tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Table mirrors.

### PGS-611 [ ] Restore by admin

- **Parent / sub-features:** parent PGS-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** An admin can restore a page to its old parent.
- **Rules and edge cases:**
  1. An admin can restore a page to its old parent.
  2. If the parent is gone it restores to the space root.
  3. Restored pages keep ids and links.
  4. Bulk restore acts on 50 pages.
  5. Restoring a child restores needed parents too, with a count.
  6. Restore notifies the person who trashed it.
  7. Restore fails if a limit would be exceeded, with the reason.
  8. Restore is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/workspaces/[id]/trash/restore` {ids[]}.
- **UI:** row action and bulk bar.
- **Repo placement:** `packages/core/src/pages/admin-restore.ts` (new).
- **Dependencies:** usage limits (PGS-532)
- **Acceptance:**
  - [ ] Missing parent goes to root.
  - [ ] 51 ids are refused.
  - [ ] Limit breach blocks with reason.
- **Test plan:** restore tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages translated.

### PGS-612 [ ] Purge by admin

- **Parent / sub-features:** parent PGS-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** Purge removes pages permanently before the TTL.
- **Rules and edge cases:**
  1. Purge removes pages permanently before the TTL.
  2. It needs typing the count.
  3. Pages under legal hold are skipped and counted.
  4. Attachments only used by purged pages are queued for deletion after 7 days.
  5. Purge cannot be undone and the dialog says so.
  6. Bulk limit is 500 pages.
  7. Backups still hold the data until they expire.
  8. Purge is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/workspaces/[id]/trash/purge`.
- **UI:** purge dialog.
- **Repo placement:** `packages/core/src/pages/admin-purge.ts` (new).
- **Dependencies:** attachment links (KNW-613)
- **Acceptance:**
  - [ ] Held pages are skipped.
  - [ ] 501 is refused.
  - [ ] Dialog states it is permanent.
- **Test plan:** purge tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog translated.

### PGS-613 [ ] Trash retention setting

- **Parent / sub-features:** parent PGS-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** Retention is 7 to 90 days, default 30.
- **Rules and edge cases:**
  1. Retention is 7 to 90 days, default 30.
  2. A change applies to newly trashed pages only.
  3. Shortening never purges already trashed pages early.
  4. The setting is admin only.
  5. The new value shows on each row as days left.
  6. Lowest value is 7 to leave room for recovery.
  7. A change is an audit event.
  8. A reset action restores 30.
- **Data:** `workspaces.trash_days`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/workspaces/[id]/trash-settings`.
- **UI:** settings number field.
- **Repo placement:** `packages/core/src/pages/trash-retention.ts` (new).
- **Dependencies:** trash.ts
- **Acceptance:**
  - [ ] Value 6 is rejected.
  - [ ] Old pages keep their date.
  - [ ] Reset gives 30.
- **Test plan:** setting tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Number uses digit setting.

### PGS-614 [ ] Empty trash

- **Parent / sub-features:** parent PGS-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** Empty trash purges everything the admin can purge.
- **Rules and edge cases:**
  1. Empty trash purges everything the admin can purge.
  2. It asks to type the count.
  3. It reports purged and skipped counts.
  4. It runs as a job and shows progress.
  5. A job can be cancelled; completed purges stay.
  6. Only one empty job runs at a time.
  7. It never touches pages under hold.
  8. The result is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/workspaces/[id]/trash/empty`.
- **UI:** button with progress bar.
- **Repo placement:** `packages/core/src/pages/empty-trash.ts` (new).
- **Dependencies:** admin purge (PGS-612)
- **Acceptance:**
  - [ ] Second job is refused while one runs.
  - [ ] Cancel keeps finished purges.
  - [ ] Counts are exact.
- **Test plan:** job tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Progress is announced to screen readers.
