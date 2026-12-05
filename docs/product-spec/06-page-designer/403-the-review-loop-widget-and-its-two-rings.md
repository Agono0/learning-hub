# 06.403 Page designer: the review loop widget and its two rings

**Status:** reachable - `apps/web/src/components/dashboard/DailyLoopWidget.tsx` exists and the import graph reaches it; `packages/core/tests/streaks-zone.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The widget is `DailyLoopWidget` and its tile `LoopTileView` in `apps/web/src/components/dashboard/DailyLoopWidget.tsx` (171 lines, registry id `daily-loop`, full width, first in `BUILT_IN_WIDGETS`). It reads only the dashboard payload from `apps/web/src/server/handlers/dashboard/route.ts` (`dueCount`, `reviewsToday`, `runningFocus`), through `getDueCardCount` and `getTodayReviewTallies` in `packages/db/src/repos/stats.ts`. The existing mention of the widget in `01-layout-and-widgets.md` is a list of files, and the next up card is `NextUpCard` (covered in the earlier 06 files). This file covers the rings, the day boundary and the badge.

### DSG-40300 A due ring that fills by one twentieth per card

- **Parent / sub-features:** child of DSG-010, children DSG-40300.1 (the fraction), DSG-40300.2 (the comment), DSG-40300.3 (the label)
- **What it does:** Sets how the "Due now" ring fills, since the code and its comment disagree.
- **Rules and edge cases:**
  - 1. The fraction is `dueCount / max(dueCount, 20)` capped at 1, or 0 when nothing is due. With 1 card due the ring is 5 percent full, with 10 it is half, and from 20 up it is full.
  - 2. The constant's comment says any real queue reads as "ready". Under the formula one or two cards read as an almost empty ring.
  - 3. The ring label for screen readers says "N cards due", so the spoken form and the picture differ for small queues.
  - 4. The text under the number says "Due now" when cards are due and "all clear" when none are, in lower case and with no capital, unlike its sibling label.
  - 5. A ring that says "ready" fills fully for any queue above 0, and the number carries the size. Or the comment is changed to say the ring is a scale to 20. The spec picks one.
  - 6. The due count is every unsuspended card whose due date is not after now (`getDueCardCount`). It includes cards due earlier today and cards long overdue in one number.
  - 7. The count is taken when the dashboard payload is built, so it is right at that moment and old after the tab stays open (the dashboard query refetch is covered by the page entries).
- **Data:** `dueCount`.
- **API and events:** `GET /api/dashboard`.
- **UI:** the first tile of the strip; states: all clear, some due, 20 or more due.
- **Repo placement:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`.
- **Dependencies:** DSG-010.
- **Acceptance:**
  - [ ] The ring and its comment say the same thing.
  - [ ] One due card is visible in the ring.
  - [ ] The spoken label matches the picture.
  - [ ] The "all clear" label has a capital like its sibling.
  - [ ] The count is defined once as due or overdue.
- **Test plan:** component test (0, 1, 10, 20 and 45 due), unit (the fraction function).
- **Sources:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`, `packages/db/src/repos/stats.ts`.
- **Baseline:** `[x]` the formula, the comment, the two labels and the count query as read; `[ ]` agreement between the comment and the formula, and any capital on "all clear".
- **Arabic and RTL:** The ring fills clockwise in left to right and counter clockwise in right to left (a spec rule, the kit ring was not read).

### DSG-40301 A reviews ring that resets at two in the morning in Cairo

- **Parent / sub-features:** child of DSG-40300, children DSG-40301.1 (the day), DSG-40301.2 (the offset), DSG-40301.3 (the label)
- **What it does:** Sets which day "Reviews today" counts, since the server uses a UTC day.
- **Rules and edge cases:**
  - 1. `getTodayReviewTallies` counts rows whose `reviewed_at` begins with today's key from `dayKey(now)`. `dayKey` takes an offset in minutes and the route passes none, so the key is the UTC date.
  - 2. For a person in a place two hours ahead of UTC, such as Cairo in winter, reviews done between midnight and 2 AM local time count for the previous day, so the ring does not return to 0 at local midnight but two hours later.
  - 3. If the person's zone uses summer time, the cut moves by an hour twice a year. Which offset applies to a given person was not checked here.
  - 4. The focus minutes of the same payload use the same UTC day start (`T00:00:00.000Z`), so both numbers agree with each other and disagree with the wall clock.
  - 5. The comment in the route calls this the same day key the agenda and the XP totals use, so a change touches all of them.
  - 6. The route takes the person's offset (a setting or the browser's value) and passes it to the tally, the focus sum and the agenda together.
  - 7. Undone reviews are left out (the query excludes rows with an undo), so the number can go down after an undo.
- **Data:** `revlog.reviewed_at`, `revlog_undos`, the proposed offset.
- **API and events:** `GET /api/dashboard`, with a new offset parameter (proposal).
- **UI:** the second tile; states: 0, between 1 and 19, 20 or more.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`, `packages/db/src/repos/stats.ts`.
- **Dependencies:** DSG-40300.
- **Acceptance:**
  - [ ] The day follows the person's offset.
  - [ ] The three numbers move together.
  - [ ] A review at 00:30 local counts for the new day.
  - [ ] An undo lowers the number.
  - [ ] The day rule is written in the spec.
- **Test plan:** unit (the tally at 23:30 UTC and 00:30 UTC with an offset of 120), manual script (set the device clock to 00:30 and review a card).
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts`, `packages/db/src/repos/stats.ts`, `packages/core/src/streaks.ts`.
- **Baseline:** `[x]` the UTC key, the focus sum with the same start and the undo exclusion as read; `[ ]` an offset in the route. Other lanes may own the day rule for the whole app and this entry is a pointer to it.
- **Arabic and RTL:** Digits follow the locale. The "/ 20" part reads in order.

### DSG-40302 A target of twenty that nobody can change

- **Parent / sub-features:** child of DSG-40300, children DSG-40302.1 (the constant), DSG-40302.2 (the setting), DSG-40302.3 (the overshoot)
- **What it does:** Sets where the daily review target comes from.
- **Rules and edge cases:**
  - 1. `REVIEW_TARGET` is 20 in the widget file, and its comment says "profile-configurable later". No setting for it was found in the settings page in this pass.
  - 2. The same number is the ring's full point, the "/ 20" next to the value and the spoken label "N of 20 reviews today".
  - 3. After 20 the ring stays full and the number keeps counting, so 60 reads "60 / 20". A person who does three times the target sees a ratio above one.
  - 4. A person with 3 cards due can never reach the target, and a person with 400 due finds 20 a small share.
  - 5. The target comes from the profile and defaults to 20, and the dashboard payload carries it.
  - 6. Above the target the label shows the number alone, or "20 done" and the extra count, and does not print "60 / 20".
  - 7. The next up card (`NextUpCard`) marks reviews as done at one or more review (`reviewsToday > 0`), a different rule from this ring. The two cards do not agree on what "done" means.
- **Data:** a target in the profile (proposal).
- **API and events:** `GET /api/dashboard` (a new `reviewTarget` field, proposal).
- **UI:** the second tile and the next up dots.
- **Repo placement:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`, `apps/web/src/components/dashboard/NextUpCard.tsx`.
- **Dependencies:** DSG-40301.
- **Acceptance:**
  - [ ] The target is a setting with a default of 20.
  - [ ] The payload carries it.
  - [ ] Above the target the label reads well.
  - [ ] The two cards use one definition of done.
  - [ ] The spoken label follows the same text.
- **Test plan:** component test (19, 20, 60 reviews), unit (the shared done rule).
- **Sources:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`, `apps/web/src/components/dashboard/NextUpCard.tsx`.
- **Baseline:** `[x]` the constant, the "later" comment, the "/ 20" label and the `> 0` rule in the next up card as read; `[ ]` a setting and a shared rule. The settings page was searched for the word "target" only.
- **Arabic and RTL:** The "/ 20" part keeps its order inside a right to left line with an isolate.

### DSG-40303 A focus badge that shows the plan and not the time that is left

- **Parent / sub-features:** child of DSG-40300, children DSG-40303.1 (the badge), DSG-40303.2 (the link), DSG-40303.3 (the stale session)
- **What it does:** Sets what the header badge says while a focus session is open.
- **Rules and edge cases:**
  - 1. The badge reads "Focus running" and the planned minutes, from `runningFocus.plannedMinutes`. It does not show the minutes left or the minutes gone, though the payload carries the start time.
  - 2. The badge links to `/focus` and has a 44 pixel touch height, with a pulsing dot.
  - 3. The open session is the one `getOpenFocusSession` returns: not completed and not ended. A session that was left open by a crash stays "running" until it is ended, and the badge says so with the original plan.
  - 4. A page that has been open for an hour does not know the session ended in another window, until the dashboard is refetched (the timer hook invalidates it on completion, as the file comment says).
  - 5. The badge shows the time left, counted from the start time with the clock of the page, and "overrun" when it is past the plan.
  - 6. Under the Max Focus lock the badge's link goes to the same page, and the lock itself is enforced elsewhere (AMB-900 family).
  - 7. The widget has no button of its own, by the "display only" rule in its comment, so the only way out is the link.
- **Data:** `runningFocus {id, startedAt, plannedMinutes}`.
- **API and events:** `GET /api/dashboard`.
- **UI:** the header badge; states: no session, running, overrun.
- **Repo placement:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`.
- **Dependencies:** DSG-40300, AMB-900.
- **Acceptance:**
  - [ ] The badge shows the time left.
  - [ ] An overrun is named.
  - [ ] A crash left session is shown as stale or ended by the server.
  - [ ] The link goes to the session.
  - [ ] No new button is added.
- **Test plan:** component test (a start time 10 and 70 minutes ago on a 25 minute plan), integration (an open session older than its plan).
- **Sources:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Baseline:** `[x]` the planned minutes in the badge, the link and the open session query as read; `[ ]` a time left, an overrun state and handling of a stale open session (whether the focus handler ends a stale one was not read in this pass).
- **Arabic and RTL:** The dot sits at the start side. The dot between "running" and the minutes uses a neutral separator.

### DSG-40304 Limits of the review loop widget

- **Parent / sub-features:** child of DSG-40303, children DSG-40304.1 (motion), DSG-40304.2 (scope), DSG-40304.3 (data)
- **What it does:** Holds the limits of the widget and of its motion.
- **Rules and edge cases:**
  - 1. The widget fetches nothing. A broken payload never reaches it, since the dashboard page owns the loading and error states.
  - 2. The ring springs to each new fraction with a stiffness of 400 and damping of 28 only when `motionOK()` is true. With reduced motion or e-ink the spring is set at once and the ring shows the exact value.
  - 3. The big number counts up with `useGsapCountUp` under the same rule, and is static in server rendering.
  - 4. `motionOK()` is read during render and in effects, so a change of the system setting while the page is open takes effect on the next render of the tile.
  - 5. Two tiles share four pastel classes by index. Only the first two are used today, peach and blue.
  - 6. The widget has no settings, as the registry has no options (DSG-006).
  - 7. Focus minutes, level and streak live in the hero tiles, so no number on the page has two homes, as the comment promises. This spec keeps that rule.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the widget.
- **Repo placement:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`.
- **Dependencies:** DSG-40303, DSG-006.
- **Acceptance:**
  - [ ] No fetch in the widget.
  - [ ] Reduced motion shows exact values.
  - [ ] The hero tiles keep focus, level and streak.
  - [ ] The widget has no settings.
  - [ ] A motion change applies on the next render.
- **Test plan:** component test (mock `motionOK` false and true), manual script (turn on reduced motion and review a card).
- **Sources:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`, `apps/web/src/lib/useGsapCountUp.ts`.
- **Baseline:** `[x]` no fetch, the spring numbers, the two motion guards and the registry entry as read; `[ ]` a test of the motion states.
- **Arabic and RTL:** No new direction rule.
