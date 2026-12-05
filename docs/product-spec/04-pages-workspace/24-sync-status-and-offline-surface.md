# 04.24 Sync status and offline surface

**Status:** reachable - `apps/web/src/lib/sync-state.ts` exists and the import graph reaches it; `apps/web/tests/sync-state-store.test.ts` imports it; not driven in a browser.

What a person sees about saving and syncing: the status indicator, offline mode, pending changes, conflicts and recovery. The sync engine is lanes 12 and 26; this file owns the visible states and their exact wording rules.

Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (conflict and offline behavior), `../research/appflowy-inventory-09-offline-sync.md` (offline sync states), `../research/obsidian-inventory-05-sync.md` (sync status). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The editor saves through API calls with no queue and no visible state. There is no offline store for page edits and no status indicator.

### PGS-350 [ ] Status indicator states

- **Parent / sub-features:** parent PGS-350. Children .1 states, .2 timing, .3 access.
- **What it does:** A small indicator shows one of five states: saved, saving, offline, conflict and error.
- **Rules and edge cases:**
  1. Saved shows after the last local change is acknowledged by the server.
  2. Saving shows only if the acknowledgement takes longer than 800 ms, so a quick save does not flicker.
  3. Offline shows when the network check fails twice in 5 seconds, with the count of pending changes.
  4. Conflict shows when the server reports a divergent version that needs a choice.
  5. Error shows when a save fails after 3 retries with backoff of 1, 3 and 9 seconds, and offers retry.
  6. The indicator is a button that opens a detail popover with the state, the last saved time and the pending count.
  7. State changes are announced politely in a live region, and error is announced assertively.
  8. The indicator never relies on color alone; each state has an icon and a word.
- **Data:** none; client state machine.
- **API and events:** `GET /api/health/sync` for the network check.
- **UI:** an indicator in the page header, a popover.
- **Repo placement:** `apps/web/src/components/sync/SyncStatus.tsx` (new), `apps/web/src/lib/sync-state.ts` (new).
- **Dependencies:** lane 12, lane 26.
- **Acceptance:**
  - [ ] No flicker under 800 ms.
  - [ ] Error offers retry after 3 retries.
  - [ ] State changes are announced.
- **Test plan:** state machine test with a fake clock; live region test.
- **Sources:** `../research/appflowy-inventory-09-offline-sync.md` (behavior only); our state names.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Words are translated; the popover anchors to the inline end side.

### PGS-351 [ ] Offline editing queue

- **Parent / sub-features:** parent PGS-350. Children .1 queue, .2 order, .3 limits.
- **What it does:** Edits made offline are kept in a local queue and sent in order when the network returns.
- **Rules and edge cases:**
  1. Each change is appended to a local queue with a monotonic number and the page id.
  2. The queue is stored in the browser database and survives reload and a closed tab.
  3. On reconnect the queue sends in order per page, and pages can send in parallel up to 4 at once.
  4. A queue over 5000 changes or 20 MB shows a warning and keeps the queue; it never drops changes silently.
  5. A change that the server rejects is moved to a rejected list with the reason, and the person is told once.
  6. An attachment waits in a separate upload queue and uploads after its page changes.
  7. The pending count in the popover is the number of changes not yet acknowledged.
  8. Clearing site data warns that unsent changes will be lost, when the queue is not empty.
- **Data:** a local store `pending_changes`; no server table.
- **API and events:** `POST /api/sync/changes`; emits `sync.flushed`.
- **UI:** a pending count, a rejected list.
- **Repo placement:** `apps/web/src/lib/sync-queue.ts` (new).
- **Dependencies:** PGS-350.
- **Acceptance:**
  - [ ] The queue survives reload.
  - [ ] Nothing is dropped silently.
  - [ ] Rejected changes are listed.
- **Test plan:** reload test; rejection test; limit warning test.
- **Sources:** `../research/appflowy-inventory-09-offline-sync.md` (behavior only); our state names.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting.

### PGS-352 [ ] Conflict choice dialog

- **Parent / sub-features:** parent PGS-350. Children .1 detect, .2 choose, .3 merge.
- **What it does:** When two edits cannot merge, a dialog lets the person pick or combine.
- **Rules and edge cases:**
  1. A conflict is raised only for a change the automatic merge cannot resolve, such as two edits to the same property.
  2. Text edits in the same block merge by the sync engine and never reach this dialog.
  3. The dialog shows my version and the other version side by side, with the author and time of each.
  4. Choices are keep mine, keep theirs, and for text properties combine both in one field.
  5. Until chosen the page shows my version and keeps the other as a draft, so nothing is lost.
  6. A choice is applied as one change and the loser is saved as a named version Conflict.
  7. A conflict left open for 7 days is resolved by keeping the later edit and a notice is shown.
  8. The dialog is a modal with focus trap and the first choice focused.
- **Data:** uses version rows with a conflict flag; lane 12.
- **API and events:** `POST /api/sync/conflicts/[id]/resolve`; emits `sync.conflict.resolved`.
- **UI:** a side by side dialog.
- **Repo placement:** `apps/web/src/components/sync/ConflictDialog.tsx` (new).
- **Dependencies:** PGS-350, PGS-330.
- **Acceptance:**
  - [ ] Text edits never reach the dialog.
  - [ ] The loser is saved as a version.
  - [ ] Open for 7 days auto resolves.
- **Test plan:** conflict fixture test; timer test.
- **Sources:** `../research/appflowy-inventory-09-offline-sync.md` (behavior only); our state names.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The two sides lay out in reading order; mine is on the leading side.

### PGS-353 [ ] Reconnect and catch up

- **Parent / sub-features:** parent PGS-350. Children .1 detect, .2 pull, .3 messages.
- **What it does:** After a gap the app pulls remote changes and shows a short summary.
- **Rules and edge cases:**
  1. On reconnect the app sends the queue first, then pulls changes since the last known version.
  2. The summary says how many pages changed while away, up to 99+, and links to a list.
  3. An open page updates in place and a changed block is flashed for 1.5 seconds unless reduced motion is on.
  4. A page changed while the person had unsent edits shows a banner with a compare action.
  5. A page deleted remotely while open shows a gone state and keeps the local draft for 30 days.
  6. Reconnect uses backoff capped at 30 seconds and a manual retry button.
  7. The pull is paged at 200 changes per request.
  8. Reconnect events are logged locally for diagnostics, not sent to the server.
- **Data:** none new.
- **API and events:** `GET /api/sync/changes?since=`; emits `sync.caught_up`.
- **UI:** a summary toast, a banner, a flash.
- **Repo placement:** `apps/web/src/lib/sync-catchup.ts` (new).
- **Dependencies:** PGS-350.
- **Acceptance:**
  - [ ] Queue sends before pull.
  - [ ] A remote delete keeps the draft 30 days.
  - [ ] Reduced motion skips the flash.
- **Test plan:** order test; delete test; motion test.
- **Sources:** `../research/appflowy-inventory-09-offline-sync.md` (behavior only); our state names.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting; flash spans the block in its direction.

### PGS-354 [ ] Per page sync detail

- **Parent / sub-features:** parent PGS-350. Children .1 last synced, .2 devices, .3 export log.
- **What it does:** A page can show when it last synced and which devices have the latest version.
- **Rules and edge cases:**
  1. The page menu shows Last synced with the time, and the exact time in a tooltip.
  2. A device list shows device names and the version each holds, up to 10 devices.
  3. A device behind by more than 7 days is marked stale.
  4. The log of sync events for the page shows the last 50 events in a table.
  5. A person can force a full resync of one page, which re-pulls the page and replaces local state after a confirm.
  6. A forced resync keeps unsent edits in a draft before replacing.
  7. Device names are set by the person, with a default of platform and a number.
  8. The detail is hidden from guests.
- **Data:** `devices(user_id, device_id, name, last_seen_at, last_version)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/sync`; emits none.
- **UI:** a sync detail popover, a device list.
- **Repo placement:** `apps/web/src/components/sync/PageSyncDetail.tsx` (new).
- **Dependencies:** PGS-350, lane 26.
- **Acceptance:**
  - [ ] Resync keeps a draft.
  - [ ] Stale devices are marked.
  - [ ] Guests do not see it.
- **Test plan:** stale test; resync test; role test.
- **Sources:** `../research/appflowy-inventory-09-offline-sync.md` (behavior only); our state names.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Times use the user calendar; device names keep their script.

### PGS-355 [ ] Storage pressure and cleanup

- **Parent / sub-features:** parent PGS-350. Children .1 quota, .2 warn, .3 clear cache.
- **What it does:** The app warns when local storage is nearly full and offers safe cleanup.
- **Rules and edge cases:**
  1. The app reads the storage estimate at start and every 10 minutes while open.
  2. A warning shows at 80 percent of the quota and an error at 95 percent.
  3. The cleanup action clears cached attachments and previews, never the pending queue.
  4. Pages marked available offline are never cleared by cleanup.
  5. A person can mark a page or space available offline, which stores its blocks and attachments up to 200 MB per space.
  6. The setting panel lists storage by category: pages, attachments, previews and queue.
  7. If persistent storage is not granted the app asks once and explains why.
  8. A full store keeps the queue in memory and warns that closing the tab will lose it.
- **Data:** none.
- **API and events:** none; browser storage API.
- **UI:** a storage panel with categories and a cleanup action.
- **Repo placement:** `apps/web/src/components/settings/StoragePanel.tsx` (new).
- **Dependencies:** PGS-350, PGS-351.
- **Acceptance:**
  - [ ] Cleanup never clears the queue.
  - [ ] Offline pages are kept.
  - [ ] 80 and 95 thresholds work.
- **Test plan:** threshold test with a mocked estimate; cleanup test.
- **Sources:** `../research/appflowy-inventory-09-offline-sync.md` (behavior only); our state names.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sizes use the digit setting and unit labels in the interface language.
