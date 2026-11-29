# 16.82 Page titles and focus notifications

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover page titles (WCAG 2.4.2), the tracked tab title and Max Focus notifications, grounded in `apps/web/app/layout.tsx`, `apps/web/src/lib/use-tracked-title.ts`, `packages/core/src/tasks/work-context.ts` and `apps/web/src/lib/use-max-focus-notifier.tsx` (read).

### PGT-001 Page titles on every screen
- **Parent / sub-features:** PGT-000 titles. Children PGT-002, PGT-003.
- **What it does:** Each page needs its own title (WCAG 2.4.2); today almost all pages share one.
- **Rules and edge cases:**
  1. Verified in `apps/web/app/layout.tsx`: the root `metadata.title` is the fixed string 'Learning HUB'.
  2. Verified by search: only 5 files under `apps/web/app` export `metadata` or `generateMetadata` (the root layout and the pages `inquiry`, `anchored`, `argumentation`, `reciprocal-teaching`), against 116 `page.tsx` files, so about 111 pages show the same tab title and the same title in the screen reader's page change announcement and in browser history.
  3. Rule: root metadata uses a template `{title: {default: 'Learning HUB', template: '%s | Learning HUB'}}` (Next.js metadata feature, to be confirmed against the repo's version) and every page exports a title or sets it through a shared helper.
  4. Rule: the title starts with the unique part (page name first, app name last), at most 60 characters, no counts or timers in it (except the tracked title of PGT-002).
  5. Rule: pages with data (a source, a deck, a course) use the item name: 'Reading: Title | Learning HUB'; a missing or empty name falls back to the page type.
  6. Rule: on client navigation the title changes in the same render as the heading, and focus moves to the page heading (see TRN-002), so a screen reader hears the new page.
  7. Rule: a CI check lists every `page.tsx` without a title and fails when the list grows (the existing 111 are listed as a baseline file that must shrink).
- **Data:** Baseline file `titles-missing.txt` with route paths (proposal).
- **API and events:** Next.js `metadata` export or `generateMetadata` per page.
- **UI:** Browser tab, history and window list show the page name.
- **Repo placement:** `packages/core/src/apps/web/app/**/page.tsx (116 files), apps/web/app/layout.tsx (exists).ts` (new), tests `packages/core/tests/layout.tsx (exists).test.ts` (new)
- **Dependencies:** TRN-002
- **Acceptance:**
  - [ ] Every page has a distinct title.
  - [ ] The root template is applied.
  - [ ] The missing list is not allowed to grow.
  - [ ] A dynamic page title uses the item name.
  - [ ] No title is longer than 60 characters.
- **Test plan:** Tests (new): `every_page_has_title_or_baseline`, `missing_list_does_not_grow`, `titles_unique_per_route` (static ones), `dynamic_title_uses_item_name`, `title_max_60`, `title_changes_on_client_nav`. Check inputs: the file tree; outputs: route lists.
- **Sources:** `apps/web/app/layout.tsx`, `apps/web/src/lib/use-tracked-title.ts`, `packages/core/src/tasks/work-context.ts` and `apps/web/src/lib/use-max-focus-notifier.tsx` (read) and a file count search.
- **Baseline:** `[~]` a root title and 4 page titles exist (verified); the template, the other 111 titles and the CI check are `[ ]`.
- **Arabic and RTL:** Arabic titles use the Arabic page name first and the app name last; direction follows the page language.

### PGT-002 The tracked tab title
- **Parent / sub-features:** PGT-001.
- **What it does:** The tab title can show tracked task time; the hook exists but no screen uses it, and its update rule would be stale.
- **Rules and edge cases:**
  1. Verified in `trackedTitle` (`packages/core/src/tasks/work-context.ts`): while a task is tracked the title is `<time> · <task title>` (for example `12m · Write the spec`); idle with tracked time today is `Today 1h 5m`; an empty day returns `DEFAULT_TAB_TITLE` which is 'Learning HUB'.
  2. Verified in `useTrackedTitle` (`apps/web/src/lib/use-tracked-title.ts`): it writes `document.title` in an effect, never at render; it can be disabled (`enabled`, used by Max Focus which owns the chrome); on unmount it sets the title to the literal 'Learning HUB'.
  3. Verified by search: no component under `apps/web/src` calls `useTrackedTitle` (only the hook file itself), so the feature is not live.
  4. Gap, verified by reading: the effect depends on the task title, the time map identity, the task count and the day, not on a clock, so unless the parent re-renders every minute the `12m` figure freezes; fix (proposal): a one minute interval inside the hook while tracking.
  5. Gap: unmount restores 'Learning HUB', not the page's own title, so after leaving a tracking page the tab loses the title of PGT-001; fix: restore the title saved at mount.
  6. Gap: the day is `new Date().toISOString().slice(0, 10)`, which is the UTC date, not the user's local day; near midnight in Cairo (UTC+2) the total for 'today' is wrong for up to 2 hours; fix: build the day from the local date.
  7. Rule: tracked time in a title is not announced by screen readers on each change; the title changes at most once per minute.
  8. Rule: the tracked title keeps the page name: `12m · Task | Reading` is not allowed, the page name is dropped only while tracking (proposal) and restored after.
- **Data:** No stored data; reads `tasks` and `currentTask` (verified shape `{title, timeSpentOnDay}`).
- **API and events:** `trackedTitle`, `useTrackedTitle` (exist).
- **UI:** Browser tab title only.
- **Repo placement:** `packages/core/src/packages/core/src/tasks/work-context.ts, apps/web/src/lib/use-tracked-title.ts (exist).ts` (new), tests `packages/core/tests/use-tracked-title.ts (exist).test.ts` (new)
- **Dependencies:** PGT-001
- **Acceptance:**
  - [ ] A tracked task shows its minutes in the tab and the number grows each minute.
  - [ ] Leaving the page restores the page title, not the app default.
  - [ ] At 00:30 Cairo time the today total counts the local day.
  - [ ] With Max Focus the hook writes nothing.
  - [ ] A screen is actually calling the hook.
- **Test plan:** Existing tests: `packages/core/tests/tasks-work-context.test.ts` (read, title cases). New: `minute_tick_updates_title` (fake clock), `unmount_restores_saved_title` (expected fail today), `local_day_not_utc_at_0030_cairo` (expected fail today), `max_focus_disables_hook`, `title_changes_at_most_once_per_minute`, `hook_is_used_by_a_screen` (expected fail today).
- **Sources:** `apps/web/app/layout.tsx`, `apps/web/src/lib/use-tracked-title.ts`, `packages/core/src/tasks/work-context.ts` and `apps/web/src/lib/use-max-focus-notifier.tsx` (read).
- **Baseline:** `[~]` the formatter and the hook exist (verified); no screen uses the hook, and the clock, restore and local day fixes are `[ ]`.
- **Arabic and RTL:** Time units in the title follow the language setting.

### PGT-003 Max Focus notifications and accessibility
- **Parent / sub-features:** PGT-001, FNL-001.
- **What it does:** The Max Focus lock sends two notifications; they must be understandable without sight and honest about the exit rule.
- **Rules and edge cases:**
  1. Verified in `use-max-focus-notifier.tsx`: `maxFocusNotificationDecision(prev, next)` returns `engaged` when there was no session and now there is, `unlocked` when there was one and now none, otherwise null (no re-fire while polling).
  2. Verified copy: engaged title 'Max Focus engaged' with body 'Locked until HH:MM. Exits need your PIN and a written reason.' (or 'The lock is on. Exits need your PIN and a written reason.' when the end time is invalid); unlocked title 'Max Focus unlocked' with body 'The lock lifted. Focus Studio shows how the session ended.'
  3. Verified: on web hosts the toast uses `requireInteraction` and the shared tag `max-focus-session`, so the unlock replaces the engaged one instead of stacking; every decision, delivered or suppressed, is logged to `/api/notifications/log`; preferences come from `/api/notifications/prefs` and fall back to defaults when the request fails.
  4. Gap: the time uses `toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})`, which uses the browser locale and may show 24 hour or 12 hour text unlike the app setting; and the copy is English only.
  5. Rule: a persistent notification that requires interaction must have a way to dismiss from the keyboard and screen reader (the OS handles this on web; on native the plain equivalent must not be sticky).
  6. Rule: the in app lock screen shows the same words and the end time in a text element, not only in the notification, so a user who blocked notifications still gets them.
  7. Rule: a screen reader user hears 'Max Focus engaged, locked until 10:30' once through the live region when the lock starts and once when it lifts.
  8. Rule: the exit path (PIN and written reason) is reachable by keyboard and has a labeled field for each, with no time limit on typing the reason.
- **Data:** Lock shape `{active, mode, sessionId, endsAt}` (verified).
- **API and events:** `maxFocusNotificationDecision`, `maxFocusNotificationCopy`, `useMaxFocusNotifier` (exist).
- **UI:** Notification, lock screen text, exit form.
- **Repo placement:** `packages/core/src/apps/web/src/lib/use-max-focus-notifier.tsx (exists).ts` (new), tests `packages/core/tests/use-max-focus-notifier.tsx (exists).test.ts` (new)
- **Dependencies:** PGT-001, FNL-001
- **Acceptance:**
  - [ ] engaged then unlocked replace each other by tag.
  - [ ] The end time follows the app time format.
  - [ ] The lock screen repeats the notification text.
  - [ ] The live region announces start and end once each.
  - [ ] The exit form is operable by keyboard.
- **Test plan:** Tests (new, pure functions first): `decision_null_to_session_engaged`, `decision_session_to_null_unlocked`, `decision_same_session_null`, `copy_engaged_with_end_time`, `copy_engaged_invalid_end_time`, `copy_unlocked`, `tag_is_max_focus_session`, `end_time_uses_app_format` (expected fail today), `lock_screen_repeats_text`, `live_region_announces_once`.
- **Sources:** `apps/web/app/layout.tsx`, `apps/web/src/lib/use-tracked-title.ts`, `packages/core/src/tasks/work-context.ts` and `apps/web/src/lib/use-max-focus-notifier.tsx` (read).
- **Baseline:** `[~]` decision, copy, tag and logging exist (verified); the app time format, the lock screen text and the live region are `[ ]`.
- **Arabic and RTL:** The notification copy exists in Arabic and the end time uses the user's digits setting.
