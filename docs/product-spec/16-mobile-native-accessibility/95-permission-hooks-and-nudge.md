# 16.95 Permission hooks and nudge

**Status:** reachable - `apps/web/src/components/PermissionNudge.tsx` exists and the import graph reaches it; `packages/core/tests/permissions.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the permission catalog, the ask rules and the snapshot hooks, read from the core permissions module, `use-permissions.ts` and the nudge. Test files exist by name. By reading, not run: manual permissions can never count as granted, and 'later' behaves like 'never'. The cited research is unverified.

### PMH-001 Permission catalog, statuses and readiness numbers

- **Parent / sub-features:** PMH-000 permission hooks and nudge. Children PMH-002, PMH-003.
- **What it does:** The catalog of four permissions, five statuses and the readiness summary, with two cases where the summary can never reach all granted.
- **Rules and edge cases:**
  1. Verified: four permission ids exist (notifications, push, exact alarms, battery optimization); five statuses (granted, denied, undetermined, manual, unsupported); three decisions (ask now, later, never); four platforms (web, android, ios, desktop); each entry has a summary, the list of what stops working when denied, grant steps per platform, the app features it enables and an impact from 1 to 4 (notifications 1, push 2, exact alarms 3, battery 4).
  2. Verified: exact alarms and battery optimization have `canQuery` and `canRequest` false, so their status is always 'manual' on Android and 'unsupported' elsewhere; they can never become 'granted' in the app.
  3. Verified defect by reading, not run: `permissionReadiness` counts a permission as granted only when its status is 'granted'; a manual one stays pending forever and its features stay in `blockedFeatures`, so on Android the summary line can never say 'All permissions granted': with notifications granted and push unsupported the line is '1 of 3 granted' plus a pending list that names exact alarms and battery, even after the user followed the steps.
  4. Verified: `permissionSummaryLine` returns 'No permissions needed on this platform' when nothing applies, 'All permissions granted' when all applicable are granted, else '<granted> of <applicable> granted' plus ' · <titles lowercased, comma separated> pending'.
  5. Verified: a snapshot for a platform is made from the catalog's platform list; web push is 'unsupported' inside the desktop app (it delivers through the OS), and when the browser has no Notification API both notifications and push are 'unsupported'.
  6. Verified: snapshot data and decisions are device facts and never go to the database (a design rule in the file header); this is by reading the header, and the repo's reason (autonomy research) is an unverified claim.
  7. Rule: a manual permission has a per device 'I did this' mark (local, with the date) that moves it to 'confirmed by you' and counts as granted in the summary, shown with the note 'Not checked by the app'; it resets when the user taps 'Check again'.
  8. Rule: the summary line keeps the honest word 'manual' for these in the list, for example '2 of 3 granted, battery: check by hand'.
  9. Rule: the grant steps are text per platform and are tested for completeness: each platform in an entry's list has at least 3 steps (proposal; the existing test checks the entries are documented, exact rule not read).
- **Data:** `PermissionDef {id, title, summary, deniedImpact[], platforms[], canQuery, canRequest, grantSteps, enables[], impact}`; snapshot `Partial<Record<PermissionId, PermissionStatus>>`; proposed local `permissionManualMarks {id: isoDate}`.
- **API and events:** `permissionReadiness`, `permissionSummaryLine`, `isSettled`, `isActionable`, `mergeSnapshot`, `emptySnapshot` (exist).
- **UI:** Permission Center header line, per item status chips, grant steps.
- **Repo placement:** packages/core/src/permissions/index.ts (exists)
- **Dependencies:** PMH-002
- **Acceptance:**
  - [ ] On Android with notifications granted, push unsupported, and both manual items marked done, the line says 'All permissions granted' with a note about the manual marks.
  - [ ] Without marks the line lists exact alarms and battery as pending by hand.
  - [ ] The desktop app shows push as unsupported and does not count it.
  - [ ] A browser without Notification shows 'No permissions needed on this platform' or the right count.
  - [ ] Status and marks never leave the device.
- **Test plan:** Tests (core; the existing file covers a unique id set, complete entries, promptable and manual rules, impact order, settled and actionable, offers, the throttle, picking the highest impact, null cases, readiness, the summary line, merge, corrupt prefs and decisions; new names): `android_manual_items_block_all_granted_today` (documents the defect), `manual_mark_counts_as_granted` (fails today), `summary_lists_manual_by_hand`, `desktop_push_unsupported_not_counted`, `no_notification_api_both_unsupported`, `readiness_blocked_features_exclude_granted`, `summary_no_permissions_text`, `summary_two_of_three_with_pending_titles`; web: `check_again_clears_mark`.
- **Sources:** `packages/core/src/permissions/index.ts` (lines 1 to 434), `apps/web/src/lib/use-permissions.ts` (all 114 lines), `apps/web/src/platform/permissions.ts` (greps over 302 lines), `apps/web/src/components/PermissionNudge.tsx` (header comment and greps) and test names in `packages/core/tests/permissions.test.ts`.
- **Baseline:** `[x]` the catalog, statuses, readiness and summary exist with tests (verified by name and reading; not run); manual marks and the manual wording are `[ ]`; the cited research is unverified.
- **Arabic and RTL:** All catalog texts are English (verified) and need Arabic; grant steps name OS menus that differ by device language.

### PMH-002 Ask rules: later, never and the 3 day throttle

- **Parent / sub-features:** PMH-001, PMH-003.
- **What it does:** When the app may ask. The code and the comments disagree about what 'later' means.
- **Rules and edge cases:**
  1. Verified: `shouldOfferPrompt` offers only when the status is undetermined, the permission can be requested, the decision is not 'never' or 'later', and the last ask was at least 3 days ago (`PROMPT_THROTTLE_MS` = 259,200,000 ms); a bad timestamp is not treated as a block.
  2. Verified defect (before this slice): 'later' was treated exactly like 'never': `shouldOfferPrompt` returned false for both with no date check, and `withDecision` stored `lastAskedAt` only for 'ask now', so a 'later' left no date and hid the ask until the user reset guidance. Built: 'later' is dated like an ask and comes back after the same three days, and a stored 'later' with no date on it (an older build's data) counts as expired and is offered once more rather than hiding forever.
  3. Verified: `nextPermissionToAsk` takes the offerable ones and returns the lowest impact number first; with notifications granted and the rest unsupported or manual it returns null and the banner disappears.
  4. Verified: the nudge shows one ask at a time, has buttons for the request, 'later', a secondary ask-now and a dismiss with 'never'; the hook `useNextPermissionToAsk` reads prefs from state set after mount to avoid a server and browser mismatch.
  5. Verified: choosing the request records 'ask now' (the throttle date is set) before the OS prompt; if the user then denies in the OS prompt, the status becomes 'denied' and the app does not ask again; the nudge then shows nothing and the Permission Center shows grant steps.
  6. Rule (built): 'later' stores its date and hides the ask for 3 days, matching the `PermissionNudge` comment; after that it is offered again once, and a second 'later' after the wait becomes 'never' in `withDecision`. A second 'later' before the wait stays 'later' and only moves the date.
  7. Rule: 'never' stays final until the user presses reset in the Permission Center, as the file header states.
  8. Rule: a permission whose status changes to granted or denied outside the app (OS settings) clears an old 'later' for it.
  9. Rule: the ask never appears during a timed session, a focus lock or an exam (proposal, depends on those screens' state).
- **Data:** `PermissionPromptPrefs {decisions, lastAskedAt}` in local storage key `lh-permission-prefs` (verified key); unknown ids are dropped on read.
- **API and events:** `shouldOfferPrompt(id, status, prefs, now)`, `nextPermissionToAsk`, `withDecision`, `parsePermissionPrefs` (exist).
- **UI:** `PermissionNudge` banner with request, later, never.
- **Repo placement:** packages/core/src/permissions/index.ts, apps/web/src/components/PermissionNudge.tsx (exist)
- **Dependencies:** PMH-001, PMH-003
- **Acceptance:**
  - [x] After 'later', the ask returns after 3 days and not before.
  - [x] After 'never', it never returns until reset.
  - [ ] An ask-now 2 days ago is not offered; 3 days ago is.
  - [ ] Notifications are offered before push, push before the manual ones (which are never offered).
  - [ ] A permission granted in OS settings is not asked again.
  - [ ] No ask appears in a locked focus session.
- **Test plan:** Tests (built, in `packages/core/tests/permissions.test.ts`, 25 in the file): `later_comes_back_after_three_days_and_not_before`, `later_twice_becomes_never`, `later_twice_before_the_wait_stays_later`, `later_without_a_date_offered_once`, `with_decision_dates_ask_and_later`, plus the existing later/never, throttle, ordering and null cases. Still open: `os_change_clears_later`, `never_survives_reload` (storage-level), `nudge_hidden_in_focus_lock`, `nudge_one_at_a_time`.
- **Sources:** `packages/core/src/permissions/index.ts` (lines 1 to 434), `apps/web/src/lib/use-permissions.ts` (all 114 lines), `apps/web/src/platform/permissions.ts` (greps over 302 lines), `apps/web/src/components/PermissionNudge.tsx` (header comment and greps) and test names in `packages/core/tests/permissions.test.ts`.
- **Baseline:** `[x]` the ask logic and tests exist (verified by running `packages/core/tests/permissions.test.ts`, 25 cases), and the 'later' meaning and the second-later rule are built. Still `[ ]`: clearing an old 'later' when the OS status changes to granted or denied, and hiding the nudge during a focus lock or exam.
- **Arabic and RTL:** Banner and button texts need Arabic; the banner placement mirrors in a right to left layout.

### PMH-003 Snapshot refresh and the request flow

- **Parent / sub-features:** PMH-001, PMH-002.
- **What it does:** How the app learns the real status and updates it after a request.
- **Rules and edge cases:**
  1. Verified: `usePermissionSnapshot` reads the snapshot through react-query with a stale time of 60,000 ms and no garbage collection time limit; it refetches when the window regains focus or the page becomes visible again (the focus and visibilitychange listeners are removed on cleanup).
  2. Verified: `useRequestPermission` calls the platform request, writes the returned status into the cached snapshot (filling missing ids with 'undetermined') and then invalidates the query so a real re-read follows; it returns the status so the caller can say granted or denied honestly.
  3. Verified: the platform adapter returns 'unsupported' for a request when the permission is not for the current platform or cannot be requested; the web path needs the Notification API; a native path exists for the desktop app; push has its own branch (not read in full here, unverified).
  4. Verified: preferences are read from local storage after mount, parsed with a schema that falls back to empty on corrupt data; writes are in a try block (lines near 258; failure behavior unverified).
  5. Verified: reset clears all decisions and throttle dates and invalidates the snapshot, so the next read is fresh.
  6. Rule: a browser that blocks local storage (private mode with storage off) keeps prefs in memory for the session and shows no error.
  7. Rule: after a request, a toast says 'Notifications are on' or 'Notifications are blocked. Open settings to change this' with the grant steps; it never says granted when the status is undetermined (the user closed the dialog).
  8. Rule: re-detection on focus is limited to once per 5 seconds so quick tab flips do not repeat checks (proposal; today every focus fires a refetch).
  9. Rule: the snapshot never includes a push endpoint or token; only the status.
- **Data:** Query key `['permissions','snapshot']`; `PermissionSnapshot`; local key `lh-permission-prefs`.
- **API and events:** `detectPermissions`, `requestPermission`, `getPermissionPrefs`, `recordPermissionDecision`, `resetPermissionPrefs`, `onPermissionsMaybeChanged` (exist in the platform adapter).
- **UI:** Request button with loading state, toast, Permission Center reset.
- **Repo placement:** apps/web/src/lib/use-permissions.ts, apps/web/src/platform/permissions.ts (exist)
- **Dependencies:** PMH-001, PMH-002
- **Acceptance:**
  - [ ] Flipping the switch in OS settings and returning to the app updates the status within one focus event.
  - [ ] Closing the OS dialog leaves 'undetermined' and the toast does not say granted.
  - [ ] Reset clears decisions and re-reads the snapshot.
  - [ ] Blocked local storage does not crash.
  - [ ] Two focus events within 5 seconds cause one check.
- **Test plan:** Tests (new, `apps/web/tests/use-permissions.test.tsx`, with a fake adapter): `focus_refetches_snapshot`, `focus_twice_within_5s_one_check` (fails today), `request_granted_updates_cache_then_invalidates`, `request_dismissed_stays_undetermined`, `request_missing_ids_filled_undetermined`, `unsupported_request_returns_unsupported`, `reset_clears_prefs_and_invalidates`, `corrupt_storage_defaults`, `storage_blocked_in_memory_fallback`, `listeners_removed_on_unmount`, `toast_text_denied_has_steps`.
- **Sources:** `packages/core/src/permissions/index.ts` (lines 1 to 434), `apps/web/src/lib/use-permissions.ts` (all 114 lines), `apps/web/src/platform/permissions.ts` (greps over 302 lines), `apps/web/src/components/PermissionNudge.tsx` (header comment and greps) and test names in `packages/core/tests/permissions.test.ts`.
- **Baseline:** `[~]` the hooks, adapter and storage exist (verified by reading, not run; only greps were run over the adapter); the focus limit, the memory fallback and the toast rules are `[ ]`.
- **Arabic and RTL:** Toast and button texts need Arabic; no layout-specific logic.
