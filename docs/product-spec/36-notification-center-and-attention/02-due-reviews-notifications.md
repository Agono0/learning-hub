# 36.2 Due reviews notifications

**Status:** reachable - `apps/web/src/components/AppShell.tsx` exists and the import graph reaches it; `packages/core/tests/notifications.test.ts` imports it; not driven in a browser.

Header: derived from `packages/core/src/notifications.ts` and `apps/web/src/components/NotificationBell.tsx` on branch docs/product-spec-1. Boundary: reminder scheduling belongs to the reminders folder, delivery policy to folder 13.

### NTI-111 Due cards item in the bell

- **Parent / sub-features:** NTI-101. Children: NTI-112.
- **What it does:** when at least one card is due now, the bell lists one item titled "N cards due" ("1 card due" for one). It links to the review queue and uses the info tone, so it informs without raising the badge.
- **Rules and edge cases:**
  1. `dueCount` of 0 produces no item. Negative or non-integer counts are not guarded in `buildNotifications`, so the caller must pass a count from `getDueCardCount`.
  2. The id is the fixed string `due`, so there is never more than one due item.
  3. The singular form is chosen only for exactly 1. Other numbers, including 0 if it ever reached the string, use the plural.
  4. The count is evaluated when the dashboard is fetched. A learner who finishes the queue sees the old item until the query refetches, so the count can lag a finished session.
  5. The detail line is fixed English text about the forgetting curve and is not the number of overdue days.
  6. The item is placed after exams and before the streak item.
- **Data:** `dueCount: number` input, from `getDueCardCount({ now })` in the stats repo exported by `@learning-hub/db`.
- **API and events:** `GET /api/dashboard`, field `notifications[]` with `id: 'due'`, `href: '/review'`.
- **UI:** one row in the bell panel with the info tone colour. Click closes the panel and navigates.
- **Repo placement:** `packages/core/src/notifications.ts` (`buildNotifications`), dashboard handler, test `packages/core/tests/notifications.test.ts`.
- **Dependencies:** NTI-101, review queue route `/review`.
- **Acceptance:**
  - [x] 12 due cards plus a risky streak yields ids `due` then `streak` in that order.
  - [ ] A test pins the singular title for one due card.
  - [ ] A dashboard handler test asserts that a review commit lowers the due item on the next fetch.
- **Test plan:** unit tests for 0, 1 and 2 due cards; manual: review all cards and reopen the bell.
- **Sources:** `packages/core/src/notifications.ts`, `packages/core/tests/notifications.test.ts`, `apps/web/src/server/handlers/dashboard/route.ts` (read).
- **Baseline:** [x] shipped in `notifications.ts`; singular title untested.
- **Arabic and RTL:** the title builds the plural with an English rule. Arabic has dual and several plural forms, so the string needs a locale-aware formatter. Digits follow the numeral setting.

### NTI-112 One local due-cards reminder per day from the bell

- **Parent / sub-features:** NTI-111. Children: none.
- **What it does:** the bell component can fire one OS-level reminder a day, for example "N cards due for review", when the learner has switched reminders on in the bell panel. It is opt-in and asks for permission when switched on. If an exam item exists it is used as the message instead of the due count.
- **Rules and edge cases:**
  1. The switch is stored in `localStorage` key `lh-reminders-enabled`, so it is per browser profile and not synced between devices.
  2. The last fire day is stored in `lh-reminders-last-fire` and is written only after `deliverLocalNotification` returns success. A revoked permission therefore does not use up the day.
  3. Nothing fires when `dueCount` is 0 and there is no exam item.
  4. The fire day key is `new Date().toISOString().slice(0, 10)`, a UTC date, so for a learner east of UTC the day can roll over at a local hour that is not midnight.
  5. When the platform has no Notification API at all, the switch stays on and only the in-app list works.
  6. The effect runs on mount and on each data change, so a data refetch on the same day does not fire again.
- **Data:** two localStorage keys. No database column.
- **API and events:** no route. It calls `requestPermission('notifications')` and `deliverLocalNotification` from `apps/web/src/platform/permissions.ts`.
- **UI:** "Reminders: on/off" text button in the bell panel header; bell icon switches between Bell and BellOff.
- **Repo placement:** `apps/web/src/components/NotificationBell.tsx`; test `apps/web/tests/ui/notification-bell.spec.ts` (Playwright, read: with permission granted and the opt-in key set, one notification is delivered per page load although the shell mounts two bells).
- **Dependencies:** NTI-111, NTI-121, permission adapter.
- **Acceptance:**
  - [x] The reminder fires at most once per day and only marks the day after success.
  - [ ] A test covers a denied permission followed by a granted one on the same day.
  - [ ] A test pins the day key against a UTC offset of plus 3 hours.
- **Test plan:** component test with a mocked adapter; manual: toggle on, deny permission, confirm no day is consumed.
- **Sources:** `apps/web/src/components/NotificationBell.tsx`, `apps/web/src/platform/permissions.ts` (read).
- **Baseline:** [~] built in the bell; the reminder now goes through the delivery gate via `planDailyReminder` in `daily-reminder.ts` (NTI-151); no test of the gated path in the bell.
- **Arabic and RTL:** the notification title and body are English literals and need translation. Digits follow the numeral setting.

### NTI-104 Two bell instances and a double daily reminder

- **Parent / sub-features:** NTI-112. Children: none.
- **What it does:** because the shell mounts a bell in the sidebar and another in the phone top bar at once, the once-a-day reminder logic runs twice on page load. Both instances can pass the "not fired today" check before either has written the day, and then both send the OS notification.
- **Rules and edge cases:**
  1. AS-BUILT: the reminder effect reads `lh-reminders-last-fire`, then starts an async delivery, and writes the day only after delivery succeeds. Two instances effecting in the same tick both see the old value.
  2. Both instances use the same query key, so the dashboard request is shared. The data arrives for both at once, which makes the race likely.
  3. The window is small but real on every load that has the reminder on and cards due.
  4. Proposal: write a claim for the day before delivering and clear it on failure, so a failed delivery still does not consume the day. Or keep a single bell mounted (NTI-105).
  5. A second browser tab has the same race across tabs, because the key is shared storage and each tab has its own bell.
  6. A claim must carry a short expiry so a crash does not block the day.
- **Data:** the existing localStorage keys; a claim value would be an addition.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/NotificationBell.tsx`; `apps/web/src/components/AppShell.tsx` if one bell is kept.
- **Dependencies:** NTI-112, NTI-105.
- **Acceptance:**
  - [ ] With the reminder on and cards due, a load sends one notification, not two.
  - [ ] A failed delivery leaves the day available for a retry.
  - [ ] Two tabs open together send one notification.
- **Test plan:** component test mounting two bells with a mocked adapter; manual with two tabs.
- **Sources:** `apps/web/src/components/NotificationBell.tsx` (reminder effect, read), `apps/web/src/components/AppShell.tsx` (two bell references, read).
- **Baseline:** [x] guarded: the bell calls `claimDailyReminder(localStorage, today)` before it fires, so a second instance the same day does not repeat it.
- **Arabic and RTL:** no direction-specific behavior.
