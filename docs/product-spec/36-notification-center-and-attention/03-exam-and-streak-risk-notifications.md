# 36.3 Exam and streak risk notifications

**Status:** reachable - `apps/web/src/server/handlers/dashboard/route.ts` exists and the import graph reaches it; `packages/core/tests/notifications.test.ts` imports it; not driven in a browser.

Header: derived from `packages/core/src/notifications.ts` and the exam and streak mapping in `apps/web/src/server/handlers/dashboard/route.ts` on branch docs/product-spec-1. The day-count arithmetic itself is covered by the agenda folder (folder 35) and is only pointed to here.

### NTI-121 Approaching exam items, cap and tones

- **Parent / sub-features:** NTI-101. Children: NTI-123, NTI-124.
- **What it does:** up to two upcoming exams appear in the bell, soonest first. An exam with `daysLeft` of 3 or less is danger tone, anything later is warning tone. The detail line reads "in N day(s)", or "exam is today" when the count is 0. Danger items add to the bell badge.
- **Rules and edge cases:**
  1. The day count comes from `examDaysLeft` in the dashboard handler. For how that value rounds on the exam day and the day before, see the agenda folder (folder 35). This entry only defines what the bell does with the number.
  2. The cap is two, applied by `slice(0, 2)` in `buildNotifications`. The handler query also limits to two, so the slice never trims today, but it protects callers that pass more.
  3. The tone boundary is inclusive: 3 is danger, 4 is warning. Only 1 and 10 are tested.
  4. The item id is `exam:<title>`; collisions are handled in NTI-141.
  5. An exam whose date has passed is excluded by the handler query (`date >= today`), so it leaves the bell without any "missed" message.
  6. The exam items come first in the list, ahead of due cards, regardless of tone.
- **Data:** `examDates` rows (`title`, `date` as YYYY-MM-DD, `courseId`). No new column.
- **API and events:** `notifications[]` items with ids `exam:<title>`.
- **UI:** top rows of the bell panel; danger uses the danger text colour, warning the warning colour.
- **Repo placement:** `packages/core/src/notifications.ts`, dashboard handler, tests `packages/core/tests/notifications.test.ts`.
- **Dependencies:** NTI-101, NTI-141, folder 35 (agenda).
- **Acceptance:**
  - [x] An exam one day out is danger and one ten days out is warning (existing test).
  - [ ] A test pins 3 as danger and 4 as warning.
  - [ ] A test passes three exams and asserts two items.
- **Test plan:** unit tests on the boundary and the cap; manual: add exams at 2 and 8 days and read the colours.
- **Sources:** `packages/core/src/notifications.ts`, `packages/core/tests/notifications.test.ts`, `apps/web/src/server/handlers/dashboard/route.ts` (read). Folder 13 entry NTF-046 describes countdown steps (week, three days, day before, morning); the shipped bell has two tones and no steps, left open for reconciliation.
- **Baseline:** [x] items and tones shipped in `notifications.ts`; boundary and cap untested.
- **Arabic and RTL:** exam titles are user text and need bidi isolation. The "day(s)" wording needs plural forms (NTI-162).

### NTI-123 Exam items have no time horizon

- **Parent / sub-features:** NTI-121. Children: none.
- **What it does:** this entry records how far ahead an exam reaches the bell: with no limit. The next two exams show as warning items even when the date is many months away, so a distant exam sits in the panel every day and trains the learner to ignore it.
- **Rules and edge cases:**
  1. AS-BUILT: the handler selects the next two rows with `date >= today` ordered ascending and applies no upper date bound. `buildNotifications` adds none either.
  2. A warning item does count toward the badge, so a far-off exam keeps a red badge on the bell every day.
  3. Proposal: show an exam only inside a horizon, for example the same window the countdown channel uses. The value is a proposal to settle with the owner of folder 13 NTF-046, not a measured number.
  4. If an exam is hidden by the horizon, the Today open-loop list (`openLoops`) still shows it, so it is not lost.
  5. A horizon must be computed in whole days from the same day key as the rest of the dashboard.
  6. With two exams, one near and one far, only the near one should remain, and the far one must not take the second slot from a nearer exam that is not yet fetched.
- **Data:** none new. A horizon could be a constant in core or a setting (folder 13).
- **API and events:** none new.
- **UI:** no new UI; fewer rows.
- **Repo placement:** `packages/core/src/notifications.ts` (filter on `daysLeft`), handler exam query.
- **Dependencies:** NTI-121, folder 13 NTF-046, folder 35 (agenda).
- **Acceptance:**
  - [ ] An exam beyond the horizon is absent from `notifications` and present in `openLoops`.
  - [ ] An exam inside the horizon keeps its tone rules.
  - [ ] A test covers one near and one far exam together.
- **Test plan:** unit test with exams at 2 and 120 days; manual: add an exam 4 months out and compare bell and Today.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (query without upper bound, read), `packages/core/src/notifications.ts` (read).
- **Baseline:** [x] built: `NOTIFICATION_EXAM_HORIZON_DAYS = 14` in `packages/core/src/notifications.ts`, and exams past it are filtered out of `notifications`.
- **Arabic and RTL:** no direction-specific behavior.

### NTI-124 Exam item links to the course list, not the exam

- **Parent / sub-features:** NTI-121. Children: none.
- **What it does:** tapping an exam item in the bell always opens `/courses`. The same exam on the Today open-loop list opens `/courses/exam?id=<courseId>` when the exam is tied to a course. The bell is the more urgent surface and has the less direct link.
- **Rules and edge cases:**
  1. AS-BUILT: `buildNotifications` hard-codes `href: '/courses'` for every exam item.
  2. The handler's open-loop mapping uses `courseId` and falls back to `/courses` when it is null, which is the behaviour the bell should share.
  3. The notification input type has no `courseId` field, so core cannot build the better link until the input gains one.
  4. An exam without a course keeps `/courses`.
  5. The static-export rule applies: links use query strings, not dynamic path segments, as the lesson link does.
  6. If the course was deleted but the exam row remains, the link opens a missing course page, so the target page must show a clear message.
- **Data:** `examDates.courseId` (nullable) is already selected by the handler.
- **API and events:** the `href` field on exam items.
- **UI:** same row; only the target changes.
- **Repo placement:** `packages/core/src/notifications.ts` (input gains `courseId`), dashboard handler mapping.
- **Dependencies:** NTI-121.
- **Acceptance:**
  - [ ] An exam with a course links to `/courses/exam?id=<courseId>`.
  - [ ] An exam with no course links to `/courses`.
  - [ ] A deleted course shows a clear message on the target page.
- **Test plan:** unit tests for both link shapes; manual: tap the item.
- **Sources:** `packages/core/src/notifications.ts` (fixed href value `/courses`, an in-app link target and not a file path), `apps/web/src/server/handlers/dashboard/route.ts` (`openLoops` exam href, read).
- **Baseline:** [x] built: the dashboard route sets `href` to `/courses/exam?id=<courseId>` when the exam has a course and `AGENDA_HREFS.exam` when it has none.
- **Arabic and RTL:** no direction-specific behavior.

### NTI-122 Streak at risk item

- **Parent / sub-features:** NTI-101. Children: NTI-125.
- **What it does:** when the learner has a running streak and has not yet reviewed today, the bell shows "N-day streak at risk" with the detail that one review keeps it alive. Tone is warning and the link goes to the review queue.
- **Rules and edge cases:**
  1. All three must hold: `current > 0`, `lastActiveDate` is not null, and `lastActiveDate` differs from `today`.
  2. A new user with no streak row has `lastActiveDate` null and never sees the item.
  3. `today` is the day key from `dayKey(now)`, which the handler comments describe as the same UTC key used by the agenda and XP totals. Near local midnight the risk can appear or clear at an odd local hour.
  4. The item appears as soon as the new day starts, even at one minute past midnight, not when the day is nearly over.
  5. Reviewed today (`lastActiveDate` equals `today`) removes the item (existing test).
  6. The warning tone adds to the badge.
- **Data:** `streaks` row: `current`, `lastActiveDate`.
- **API and events:** item id `streak` in `notifications[]`.
- **UI:** warning row with the count in the title.
- **Repo placement:** `packages/core/src/notifications.ts`, handler `streakState`, tests `notifications.test.ts`.
- **Dependencies:** streak repo `getStreakRow`, NTI-101.
- **Acceptance:**
  - [x] Reviewed yesterday and not today raises the item; reviewed today removes it.
  - [ ] A test covers `current` 0 with a non-null `lastActiveDate`.
  - [ ] A test covers `lastActiveDate` null with `current` above 0.
- **Test plan:** unit for the three conditions; manual: set the streak row to yesterday and open the bell.
- **Sources:** `packages/core/src/notifications.ts`, `packages/core/tests/notifications.test.ts`, `apps/web/src/server/handlers/dashboard/route.ts` (read). Folder 13 entry NTF-041 is the push counterpart.
- **Baseline:** [x] shipped in `notifications.ts`; edge cases untested.
- **Arabic and RTL:** the count in the title follows the numeral setting. No direction-specific behavior otherwise.

### NTI-125 Streak item ignores freezes and the weekend amulet

- **Parent / sub-features:** NTI-122. Children: none.
- **What it does:** the dashboard streak object carries `freezes` and `weekendAmulet`, which protect a streak from a missed day. The attention input has neither, so a streak that a freeze would cover still shows as "at risk", and on a weekend with the amulet on it can warn about a day that does not count.
- **Rules and edge cases:**
  1. AS-BUILT: `NotificationsInput.streak` holds only `current` and `lastActiveDate`; the handler builds `streakState` from those two fields of the row.
  2. Showing "at risk" when a freeze exists is not false, since a freeze is spent on a miss, but the wording hides that the learner is covered.
  3. Proposal: with `freezes > 0` change the detail to say a freeze would be used, keep the warning tone off or lower, and never drop the item.
  4. With `weekendAmulet` on and today a weekend day, no loss is possible, so the item should not appear. How weekend is decided (local or UTC) must follow the streak rules, which are not defined in this folder.
  5. The fallback streak object returned for a new user has `freezes: 2` and `weekendAmulet: false`, so the fields exist even with no row.
  6. The badge must not count a covered streak as needing attention.
- **Data:** `streaks.freezes`, `streaks.weekendAmulet` (existing); no new column.
- **API and events:** none new; the notification input is extended.
- **UI:** a different detail line and tone for a covered streak.
- **Repo placement:** `packages/core/src/notifications.ts`, dashboard handler `streakState`.
- **Dependencies:** NTI-122, the streak rules owner (unknown folder).
- **Acceptance:**
  - [ ] With a freeze available the item says it is covered and does not raise the badge.
  - [ ] With no freeze the item is unchanged.
  - [ ] The amulet case follows the streak rules and has a test.
- **Test plan:** unit tests over freezes 0 and 2 and the amulet; manual with a seeded streak row.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (streak fields and `streakState`, read), `packages/core/src/notifications.ts` (read).
- **Baseline:** [x] built: the streak risk reads `freezes` and `weekendAmulet` and stays quiet when either covers the day (`notifications.ts`).
- **Arabic and RTL:** no direction-specific behavior.
