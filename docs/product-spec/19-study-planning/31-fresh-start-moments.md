# 19.31 Fresh start moments

**Status:** reachable - `packages/core/src/freshStart.ts` exists and the import graph reaches it; `packages/core/tests/freshStart.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/freshStart.ts` (83 lines, read in full): `nextFreshStart(from)` at line 40 returns the next of three landmarks (new year, new month, new week with Monday as the week start), today counted when today is the landmark, as `{date, label}`; `streakBrokeWithinDays(lastActiveDate, today, withinDays = 7)` at line 71 is true only when the gap is 2 to 7 days. The header says the nudge is calm, one line, no guilt and no push notification, and day buckets are UTC to match `dayKey`. A finding: UTC buckets differ from Cairo local days (UTC+2 or +3), so near midnight the landmark can be a day off. This file states how the nudge is used in planning.

### PLN-362 Naming the next landmark

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** The planner names the next clean-slate day with one calm line.
- **Rules and edge cases:**
  - 1. `nextFreshStart` considers the next Jan 1, the next 1st of a month and the next Monday.
  - 2. The earliest of the three wins, and today counts if it is one of them.
  - 3. The result is a day key and a label, shown with the prefix Fresh start.
  - 4. The label never contains guilt words, and a test scans for a stated word list.
  - 5. Only one nudge is shown at a time.
  - 6. The nudge is read only and starts nothing.
  - 7. A nudge is not repeated within the same day after the learner dismisses it.
  - 8. A test uses Dec 31, Jan 1, a Monday, a Sunday and the 1st of a month, and asserts the winner each time.
- **Data:** none stored, a dismissal day key (`new`).
- **API and events:** none. Events: `freshstart.dismissed` (`new`).
- **UI:** a one line card on the plan page.
- **Repo placement:** `packages/core/src/freshStart.ts:40`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] The earliest landmark wins.
  - [ ] Dismissal holds for the day.
- **Test plan:** a five-date test; a dismissal test; a word scan test.
- **Sources:** `packages/core/src/freshStart.ts:40`.
- **Baseline:** `[x]` the function exists, the card is `[unverified]`.
- **Arabic and RTL:** The label has Arabic text as a proposal, and the date uses the user's calendar and numerals.

### PLN-363 When a broken streak is still young

- **Parent / sub-features:** PLN-362.
- **What it does:** The nudge is offered after a short break and never after a long one.
- **Rules and edge cases:**
  - 1. A streak is alive while the last active day is today or yesterday.
  - 2. A break is recent when the gap is 2 to 7 days, counting today, with 7 as the default.
  - 3. A blank or missing last active date means no streak started and no nudge.
  - 4. A gap of 8 days or more gives no nudge, so an old break is not reopened.
  - 5. The function reads only its arguments.
  - 6. The nudge text never states how many days were missed.
  - 7. A learner can turn the nudge off.
  - 8. A test uses gaps 0, 1, 2, 7 and 8 and asserts false, false, true, true, false.
- **Data:** the streak row read only.
- **API and events:** none.
- **UI:** a settings switch.
- **Repo placement:** `packages/core/src/freshStart.ts:71`.
- **Dependencies:** PLN-362.
- **Acceptance:**
  - [ ] Only gaps 2 to 7 give a nudge.
  - [ ] No missed day count is shown.
- **Test plan:** a gap table test; a blank test; a switch test.
- **Sources:** `packages/core/src/freshStart.ts:71`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-364 Day buckets and the learner's time zone

- **Parent / sub-features:** PLN-362.
- **What it does:** The spec states that landmarks are UTC days and what that means for local time.
- **Rules and edge cases:**
  - 1. A finding: the module uses UTC getters, so a landmark day changes at 00:00 UTC.
  - 2. In Cairo that is 02:00 or 03:00 local, so between local midnight and then the landmark is still yesterday.
  - 3. The header says this matches `dayKey` so client and server agree.
  - 4. The planner either accepts the offset or converts with the learner's zone, a decision recorded as an open question for the owner.
  - 5. If converted, the conversion uses the zone rules in the time zone file.
  - 6. Whichever is chosen, tests cover 23:30 and 00:30 local on a landmark eve.
  - 7. A streak uses the same bucket rule so the two never disagree.
  - 8. A test sets the zone to Cairo and asserts the stated landmark at 00:30 local.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/freshStart.ts:15`.
- **Dependencies:** PLN-362.
- **Acceptance:**
  - [ ] The bucket rule is stated.
  - [ ] Both sides agree.
- **Test plan:** a Cairo test; a UTC test; a streak-agreement test.
- **Sources:** `packages/core/src/freshStart.ts:1` to `:10`.
- **Baseline:** `[~]` UTC rule confirmed by reading, local conversion `[ ]`.
- **Arabic and RTL:** Local dates show in the user's calendar.

### PLN-365 One nudge and no notification

- **Parent / sub-features:** PLN-362.
- **What it does:** A fresh start never sends a push notification.
- **Rules and edge cases:**
  - 1. The header says no push notifications, and the spec keeps that rule.
  - 2. The nudge is shown only inside the app.
  - 3. It does not add to the reminder channels in PLN-326.
  - 4. It is never tied to a streak loss message.
  - 5. It never uses urgency words.
  - 6. It is shown at most once a day.
  - 7. It is hidden while a focus session runs.
  - 8. A test lists the reminder kinds and asserts none is a fresh start.
- **Data:** none.
- **API and events:** none.
- **UI:** a dashboard card.
- **Repo placement:** `packages/core/src/freshStart.ts`.
- **Dependencies:** PLN-362, PLN-326.
- **Acceptance:**
  - [ ] No push exists for it.
  - [ ] It is hidden in a session.
- **Test plan:** a kind-list test; a session test; a frequency test.
- **Sources:** `packages/core/src/freshStart.ts:1`.
- **Baseline:** `[x]` by design.
- **Arabic and RTL:** The card mirrors.

### PLN-366 Starting a plan from a landmark

- **Parent / sub-features:** PLN-362.
- **What it does:** The nudge can open the plan creator with the landmark date as the start.
- **Rules and edge cases:**
  - 1. The action opens the creator with the start date filled.
  - 2. The learner can change the date.
  - 3. Nothing is created until the learner saves.
  - 4. The plan uses the plan templates in PLN-344 as options.
  - 5. A start date in the past is refused.
  - 6. A start date today is allowed.
  - 7. The action is counted without content.
  - 8. A test opens the creator from a nudge and asserts the filled date and no created plan.
- **Data:** none new.
- **API and events:** none. Events: `freshstart.opened` (`new`).
- **UI:** an action on the card.
- **Repo placement:** `packages/core/src/freshStart.ts`.
- **Dependencies:** PLN-362, PLN-344.
- **Acceptance:**
  - [ ] Nothing is created until saved.
  - [ ] A past date is refused.
- **Test plan:** a fill test; a past-date test; a no-create test.
- **Sources:** `packages/core/src/freshStart.ts:15`.
- **Baseline:** `[ ]` action not found.
- **Arabic and RTL:** The creator mirrors.

### PLN-367 Testing calendar math

- **Parent / sub-features:** PLN-362.
- **What it does:** The date logic is tested across year, month and week edges.
- **Rules and edge cases:**
  - 1. Tests cover Dec 31 to Jan 1 across a year.
  - 2. Tests cover a leap day and Feb 28 in a non-leap year.
  - 3. Tests cover each weekday for the next Monday.
  - 4. Tests cover the 31st into a month with 30 days.
  - 5. All tests pass a fixed Date, never the clock.
  - 6. A test asserts the function does not change its input Date.
  - 7. A table of 50 dates is checked against a second independent calculation in the test.
  - 8. A test asserts the label is one of three known strings.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/freshStart.test.ts` `[unverified]` exists.
- **Dependencies:** PLN-362.
- **Acceptance:**
  - [ ] Edges are covered.
  - [ ] The input Date is unchanged.
- **Test plan:** an edge table test; an immutability test; a label test.
- **Sources:** `packages/core/src/freshStart.ts:40`.
- **Baseline:** `[~]` a test file may exist, not opened.
- **Arabic and RTL:** Not applicable.
