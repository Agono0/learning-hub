# 04.64 Error and state detail for tabs, lock, session restore, navigation states and export

Per state and per error detail that deepens PGS-008, PGS-009, PGS-082, PGS-090 and PGS-110. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-008, 009, 082, 090 and 110 state the main rules; failure and state detail is not written out.

### PGS-780 [ ] Tab limits and restore

- **Parent / sub-features:** deepens PGS-008. Children .1 rules, .2 states, .3 errors.
- **What it does:** Tabs are capped at 20 per window with a message at the cap, per PGS-008 rule 6.
- **Rules and edge cases:**
  1. Tabs are capped at 20 per window with a message at the cap, per PGS-008 rule 6.
  2. Tab state, order and active tab restore per device after restart, per rule 1.
  3. A restored tab for a page the person lost access to closes with a notice.
  4. Closing the last tab opens the workspace home, per rule 2.
  5. A side peek is not a tab and never enters tab state, per rule 7.
  6. Restore of more than 20 saved tabs keeps the first 20.
  7. Tab titles resolve at render time.
  8. Tab state is cleared on sign out.
- **Data:** none new.
- **API and events:** none; local.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/tabs-state.ts` (new).
- **Dependencies:** PGS-008
- **Acceptance:**
  - [ ] 21st tab refused with message.
  - [ ] Peek never in state.
  - [ ] Lost access closes with notice.
- **Test plan:** tab tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-781 [ ] Split view conflicts

- **Parent / sub-features:** deepens PGS-008. Children .1 rules, .2 states, .3 errors.
- **What it does:** A split keeps independent scroll and selection per pane, per PGS-008 rule 4.
- **Rules and edge cases:**
  1. A split keeps independent scroll and selection per pane, per PGS-008 rule 4.
  2. Editing the same page in both panes follows the conflict rule of PGS-092.
  3. Closing one pane keeps the other and its state.
  4. A split of a deleted page closes that pane with a notice, per rule 5.
  5. Only one split level is allowed in the first version.
  6. Dragging a tab to the edge splits, per rule 3.
  7. Pop out is desktop only and is hidden on web.
  8. Pane sizes persist per device within 20 and 80 percent.
- **Data:** none new.
- **API and events:** none; local.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/shell/split.ts` (new).
- **Dependencies:** PGS-008
- **Acceptance:**
  - [ ] Closing a pane keeps the other.
  - [ ] Pop out hidden on web.
  - [ ] Pane size clamps.
- **Test plan:** split tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-782 [ ] Lock enforcement

- **Parent / sub-features:** deepens PGS-009. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every block write and setProps fail with PageLockedError in the repository layer, per PGS-009 rule 2.
- **Rules and edge cases:**
  1. Every block write and setProps fail with PageLockedError in the repository layer, per PGS-009 rule 2.
  2. A plugin cannot bypass the lock.
  3. An import into a locked page is refused naming it, per rule 5.
  4. A locked page shows a lock chip, no caret and no drag handles, per rule 1.
  5. Unlocking needs edit permission and is recorded in history, per rule 3.
  6. A viewer never sees the lock control, per rule 7.
  7. The error is typed and the UI shows the lock notice, not a generic error.
  8. A test calls every write path on a locked page.
- **Data:** none new.
- **API and events:** all write routes.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/lock-guard.ts` (new).
- **Dependencies:** PGS-009
- **Acceptance:**
  - [ ] Every write path fails typed.
  - [ ] Import names the locked page.
  - [ ] Viewer sees no control.
- **Test plan:** write path tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-783 [ ] Lock scope and copies

- **Parent / sub-features:** deepens PGS-009. Children .1 rules, .2 states, .3 errors.
- **What it does:** Locking a parent does not lock children, per PGS-009 rule 4.
- **Rules and edge cases:**
  1. Locking a parent does not lock children, per PGS-009 rule 4.
  2. A duplicate of a locked page is unlocked, per rule 6.
  3. A move keeps the lock.
  4. Bulk actions skip locked pages and count them.
  5. Lock state shows in the tree as an icon with text for screen readers.
  6. Locks are listed in the page properties panel.
  7. Lock and unlock are audit events.
  8. Replace across pages skips locked pages.
- **Data:** none new.
- **API and events:** `PUT /api/pages/[id]/lock`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/lock-scope.ts` (new).
- **Dependencies:** PGS-009
- **Acceptance:**
  - [ ] Children are not locked by parent.
  - [ ] Duplicate is unlocked.
  - [ ] Bulk skips and counts.
- **Test plan:** lock scope tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-784 [ ] Session restore rules

- **Parent / sub-features:** deepens PGS-082. Children .1 rules, .2 states, .3 errors.
- **What it does:** The restore target is per device and not per account, per PGS-082 rule 1.
- **Rules and edge cases:**
  1. The restore target is per device and not per account, per PGS-082 rule 1.
  2. A deleted last page opens its parent or Today with a one line notice, per rule 2.
  3. After two crashes within 30 seconds of launch the app falls back to Today, per rule 3.
  4. Sidebar sections and scroll restore with the page, per rule 4.
  5. A start at Today preference always wins and the last page stays in recents, per rule 5.
  6. State is written on page change with a 500 ms debounce, per rule 6.
  7. The target is cleared on sign out, per rule 7.
  8. Restore is silent with no dialog.
- **Data:** none new.
- **API and events:** none; local.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/session-restore.ts` (new).
- **Dependencies:** PGS-082
- **Acceptance:**
  - [ ] Crash loop falls back to Today.
  - [ ] Debounce is 500 ms.
  - [ ] Sign out clears target.
- **Test plan:** restore tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-785 [ ] Navigation states

- **Parent / sub-features:** deepens PGS-090. Children .1 rules, .2 states, .3 errors.
- **What it does:** Moving to a page ends in loaded, loading, not found, denied, offline cached or error, per PGS-090 summary.
- **Rules and edge cases:**
  1. Moving to a page ends in loaded, loading, not found, denied, offline cached or error, per PGS-090 summary.
  2. Loading shows a skeleton that matches the layout, per rule 1.
  3. Not found and denied render the same page and copy, per rule 2.
  4. An error keeps shell, sidebar and breadcrumb, per rule 3.
  5. Offline cached shows the cache age and disables writes, per rule 4.
  6. A failed transition keeps the previous page with a toast, per rule 5.
  7. Every state offers retry, go home or open parent, per rule 6.
  8. The not found route exists and is directly reachable, per rule 7.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/app/not-found.tsx`.
- **Dependencies:** PGS-090
- **Acceptance:**
  - [ ] Denied equals not found.
  - [ ] Failed transition keeps page.
  - [ ] Each state has an action.
- **Test plan:** state tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-786 [ ] Loading and timeout behavior

- **Parent / sub-features:** deepens PGS-090. Children .1 rules, .2 states, .3 errors.
- **What it does:** A skeleton shows after 150 ms and not before.
- **Rules and edge cases:**
  1. A skeleton shows after 150 ms and not before.
  2. A load over 10 seconds becomes an error with retry.
  3. Retry uses backoff of 1, 2 and 4 seconds.
  4. Three failures show a persistent error with a go home action.
  5. A cancelled navigation aborts its request.
  6. A slow load never blocks the sidebar.
  7. The skeleton is announced as loading to screen readers.
  8. The previous page stays until the new one is ready.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/nav-loading.ts` (new).
- **Dependencies:** PGS-090
- **Acceptance:**
  - [ ] Skeleton after 150 ms.
  - [ ] Timeout at 10 seconds.
  - [ ] Cancel aborts request.
- **Test plan:** loading tests with a fake clock.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-787 [ ] Selection export rules

- **Parent / sub-features:** deepens PGS-110. Children .1 rules, .2 states, .3 errors.
- **What it does:** A multi page export keeps the tree shape when pages share a parent and flattens otherwise, per PGS-110 rule 1.
- **Rules and edge cases:**
  1. A multi page export keeps the tree shape when pages share a parent and flattens otherwise, per PGS-110 rule 1.
  2. The report states which happened.
  3. A block range export adds the nearest preceding heading, per rule 2.
  4. More than 100 pages asks for confirmation with the count, per rule 3.
  5. A selection with an unreadable page is refused as a whole naming the page, per rule 4.
  6. Export order follows tree order, per rule 5.
  7. An empty selection disables export with a hint, per rule 6.
  8. The last format is remembered per user, per rule 7.
- **Data:** none new.
- **API and events:** `POST /api/export/selection`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/export/selection.ts` (new).
- **Dependencies:** PGS-110
- **Acceptance:**
  - [ ] Unreadable page refuses all.
  - [ ] 101 pages asks confirm.
  - [ ] Flatten is reported.
- **Test plan:** export tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-788 [ ] Export failure states

- **Parent / sub-features:** deepens PGS-110. Children .1 rules, .2 states, .3 errors.
- **What it does:** A failed export leaves no partial file.
- **Rules and edge cases:**
  1. A failed export leaves no partial file.
  2. A timeout at 120 seconds reports the page that was running.
  3. Locked and archived pages export normally and are marked in the report.
  4. Attachments missing from storage are listed and the export continues.
  5. The report counts pages, blocks and files.
  6. Output over 2 GB splits into numbered archives.
  7. Cancel stops the job and removes temporary files.
  8. An export is one job at a time per person.
- **Data:** none new.
- **API and events:** export job.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/export/failure.ts` (new).
- **Dependencies:** PGS-110
- **Acceptance:**
  - [ ] No partial file on failure.
  - [ ] Missing attachments listed.
  - [ ] 2 GB splits.
- **Test plan:** failure tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
