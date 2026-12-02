# 18.67 Reader focus presentation and permissions

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover focus mode with fullscreen and wake lock, and the permission center, grounded in `apps/web/src/platform/pwa.ts` and `apps/web/src/platform/permissions.ts` (read). Core reading is 18.4.

### RCH-001 Focus presentation: full screen and wake lock

- **Parent / sub-features:** RCH-000 reader presentation. Child RCH-002.
- **What it does:** Reading focus mode uses the existing fullscreen and screen wake lock functions, with an always visible exit and no failure that breaks reading.
- **Rules and edge cases:**
  1. Verified: `requestFocusPresentation()` requests fullscreen on the document element if not already fullscreen, ignoring a rejection, then requests a `'screen'` wake lock if the browser has one and none is held, storing it; any thrown error is swallowed.
  2. Verified: `releaseFocusPresentation()` releases the lock, clears it and exits fullscreen if active, ignoring errors.
  3. Rule: both are called only from a user action (enter focus mode, leave focus mode) because browsers refuse fullscreen otherwise.
  4. Rule: the wake lock is lost by the browser when the tab is hidden; on `visibilitychange` back to visible the lock is requested again once, so the screen stays awake only while the reader is visible.
  5. Rule: the exit control stays reachable by keyboard (Escape and a visible button) and by screen reader; entering fullscreen announces 'Focus mode on' and leaving announces 'Focus mode off'.
  6. A browser that lacks the wake lock API simply reads without it; no message is needed unless the user turned on Keep screen awake, in which case the setting row says 'Not supported on this device'.
  7. The screen is never kept awake outside the reader.
- **Data:** Setting `reader.keep_awake` boolean default false (device local). No table.
- **API and events:** Browser APIs `requestFullscreen`, `navigator.wakeLock.request('screen')`. Event `reader.focus_mode {on}`.
- **UI:** A Focus mode button in the reader toolbar with state text, an exit button that appears on tap or key, and a setting row for Keep screen awake.
- **Repo placement:** `packages/core/src/reader/focus-presentation.ts` (new), tests `packages/core/tests/focus-presentation.test.ts` (new)
- **Dependencies:** LNS-001, PTN-007
- **Acceptance:**
  - [ ] Entering focus mode from the button requests fullscreen and the lock; leaving releases both.
  - [ ] If fullscreen is rejected the reader still enters focus mode without it.
  - [ ] After switching tabs and back, the lock is requested once again.
  - [ ] Escape leaves focus mode and returns focus to the button.
  - [ ] On a device without the wake lock API the setting row says it is not supported.
- **Test plan:** Unit with stubbed document and navigator: `enter_requests_fullscreen_and_lock`, `fullscreen_rejection_ignored`, `lock_not_requested_twice`, `visibility_return_requests_lock_once`, `release_clears_lock_and_exits_fullscreen`, `no_wakelock_api_no_throw`, `announces_on_and_off`.
- **Sources:** `apps/web/src/platform/pwa.ts` (`requestFocusPresentation`, `releaseFocusPresentation`, read).
- **Baseline:** `[~]` the two functions exist, swallow errors and never block a session (`apps/web/src/platform/pwa.ts`, verified). Re request on visibility, announcements, exit control and the setting row are `[ ]`.
- **Arabic and RTL:** Focus mode labels are bilingual; the exit button sits at the inline end.

### RCH-002 Permission Center for reader features

- **Parent / sub-features:** RCH-001.
- **What it does:** One Permission Center screen shows each permission the reader and capture need, its true status and one action, using the adapter that already hides platform differences.
- **Rules and edge cases:**
  1. Verified: `apps/web/src/platform/permissions.ts` is the only module that talks to OS and browser permission APIs and it consumes the catalog in `@learning-hub/core/permissions` (`PERMISSION_CATALOG`, `PERMISSION_IDS`).
  2. Statuses the catalog cannot query resolve to 'manual' on their platform and 'unsupported' elsewhere, never a fabricated 'granted' (verified in the file header and tested: 'requestPermission for manual capabilities returns unsupported (never fakes a prompt)').
  3. `detectPermissions()` never throws; one failing probe degrades only that permission to a safe default.
  4. `onPermissionsMaybeChanged(listener)` re checks on window focus and when the document becomes visible, so a change in system settings shows when the user returns.
  5. Ask preferences are device local in `localStorage` key `lh-permission-prefs` and never synced; corrupt storage returns empty prefs.
  6. The screen lists each permission with the words Granted, Denied, Not asked, Manual or Not supported, a reason sentence, and one action button that matches the status.
  7. A permission is asked at most once per session unless the user presses its button (one ask rule, tested as 'the nudge uses the same one-ask decision function as the center').
- **Data:** Device local `lh-permission-prefs {decisions, lastAskedAt}` (verified shape).
- **API and events:** `detectPermissions`, `requestPermission(id)`, `recordPermissionDecision`, `resetPermissionPrefs`, `onPermissionsMaybeChanged` (verified).
- **UI:** A list of rows; each row has the permission name, status word, reason, and a button (Allow, Open system settings, or none).
- **Repo placement:** `PERMISSION_CATALOG` and `detectPermissions` in `apps/web/src/platform/permissions.ts`, with `usePermissionSnapshot` in `apps/web/src/lib/use-permissions.ts` and `packages/core/src/permissions/index.ts`.
- **Dependencies:** SWK-003, GTE-001
- **Acceptance:**
  - [ ] Each of the five statuses renders with a word and not only a color.
  - [ ] Returning from system settings updates the status without a reload.
  - [ ] A manual capability never shows a prompt.
  - [ ] Corrupt prefs storage does not break the screen.
  - [ ] A denied permission shows how to change it and does not ask again by itself.
- **Test plan:** Existing tests in `apps/web/tests` for permissions (names verified: 'detects notifications as undetermined/unsupported without a DOM', 'never throws on corrupt prefs storage', 'every catalog entry renders: status presentation must cover all five statuses', 'readiness drives the header'). New: `focus_event_rechecks_status`, `visibility_hidden_does_not_recheck`, `one_ask_rule_center_and_nudge_agree`.
- **Sources:** `apps/web/src/platform/permissions.ts` (read), `packages/core/src/permissions/index.ts` (catalog).
- **Baseline:** `[x]` adapter, detection, prefs and re check hook exist with tests (`apps/web/src/platform/permissions.ts`, verified). Reader specific rows and accessibility checks of the screen are `[ ]`.
- **Arabic and RTL:** Status words and reasons exist in Arabic; the row layout mirrors.
