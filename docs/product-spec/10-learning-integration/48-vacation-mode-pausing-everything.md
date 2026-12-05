# 10.48 Vacation mode: pausing everything at once

**Status:** reachable - `packages/core/src/decks/vacation.ts` exists and the import graph reaches it; `packages/core/tests/vacation.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the whole-account pause: one switch for the two weeks away. Pausing one deck until a date is `35-pausing-a-deck-until-a-date.md` (SZN-001's family); snoozing one card is `38-snoozing-a-card-until-a-date.md`; the day boundary is `27-timezones-and-the-day-boundary.md` (TZP-001). This file changes no scheduler math: it states what a global pause does to due dates, streaks and plans, leaning on those files' own rules.

Read in the tree before writing:

- SZN-001's family already shifts a paused deck's due dates by the pause; vacation mode applies that same per-deck mechanism to every deck at once, so no new scheduler rule is invented here.
- Streaks are STA-002's family; what a pause does to a streak is stated there, and this file defers to it rather than inventing a freeze (STA-002 already rules that a freeze, if ever added, is a distinct recorded event).
- Notifications are NTF-001's gate; what fires during a pause is stated in VAC-002.

### VAC-001 One switch pauses every deck until a stated date, using the per-deck mechanism

- **Parent / sub-features:** root of 10.48. Children VAC-002 (streaks, plans and notifications), VAC-003 (coming back).
- **What it does:** The learner sets a return date; every deck is paused until that date by the same mechanism a single-deck pause uses, with due dates shifted by the pause on return.
- **Rules and edge cases:**
  - 1. The switch asks for the return date and nothing else, and shows the count of decks and due cards it will cover, so the pause is a decision with a size.
  - 2. Under the switch, each deck's pause is the ordinary one (SZN-001's family): due dates shift by the paused span on return, and no card silently piles up.
  - 3. A deck already paused to a later date keeps its later date; the vacation never shortens a pause the learner already set, stated where the switch is confirmed.
  - 4. The vacation switch can be ended early, which ends exactly the pauses it started, per VAC-003.
  - 5. New decks created during a vacation are not paused, because the pause is a snapshot of what existed, and the home screen says so while the vacation runs.
  - 6. A test vacations over three decks and asserts each one's ordinary pause with the return date.
  - 7. A test asserts a longer pre-existing pause is kept.
  - 8. A test creates a deck mid-vacation and asserts it is unpaused and the note shows.
- **Data:** `vacations(id, started_at, return_date, ended_at)` plus the per-deck pause rows it creates (`new`), migration number placeholder.
- **API and events:** `POST /api/vacation`, `DELETE /api/vacation` (`new`). Events `vacation.started`, `vacation.ended`.
- **UI:** the vacation switch on the study home, with the covered counts.
- **Repo placement:** core `packages/core/src/decks/vacation.ts` (`new`), reusing the per-deck pause (exists per SZN), tests (`new`).
- **Dependencies:** SZN-001, TZP-001, DKC-001.
- **Acceptance:**
  - [ ] One date, one switch, counts shown.
  - [ ] Due dates shift by the ordinary mechanism.
  - [ ] Longer pre-existing pauses are kept.
  - [ ] New decks stay unpaused, stated on screen.
- **Test plan:** a multi-deck test; a longer-pause test; a new-deck test.
- **Sources:** our design.
- **Baseline:** `[~]` per-deck pause exists; the global switch is `[ ]`.
- **Arabic and RTL:** The switch and notes are translated; dates use the locale's format.

### VAC-002 A vacation does not break a streak, freeze a plan, or fire a single notification

- **Parent / sub-features:** VAC-001. Children VAC-002.1 (the streak), VAC-002.2 (plans and notifications).
- **What it does:** During a vacation the streak is preserved as paused, plan adherence pauses its window, and no study notification fires until the return date.
- **Rules and edge cases:**
  - 1. The streak screen shows the vacation span as paused days, distinct from studied days and from missed days, per STA-002's own honesty rule: a vacation is neither work nor failure, and the display says which.
  - 2. If a recorded freeze or repair ever exists (STA-002's family leaves that door closed in the first release), a vacation is not one: it is its own recorded span, and the two never mix.
  - 3. Plan adherence (24-plan-adherence.md) excludes the vacation span from its window and says so on screen, so a holiday never reads as a collapse in the adherence figure.
  - 4. No study notification fires during the vacation: reminders, due-count nudges and digests all hold at NTF-001's gate until the return date, and the vacation screen lists what is held.
  - 5. An exam inside the vacation span warns at set-up time, before the switch is taken, because pausing past an exam is a decision that deserves its own moment (XPR-001's family owns the exam).
  - 6. A test vacations over a streak and asserts the paused-days display.
  - 7. A test asserts adherence excludes the span and no notification fires.
  - 8. A test sets a vacation over an exam and asserts the warning.
- **Data:** the vacation row (VAC-001).
- **API and events:** part of VAC-001's routes. No new events.
- **UI:** the streak display, the adherence note, the held-notifications list and the exam warning.
- **Repo placement:** core `packages/core/src/decks/vacation.ts` (`new`), stats screens (exist, touched), tests (`new`).
- **Dependencies:** VAC-001, STA-002, NTF-001, XPR-001.
- **Acceptance:**
  - [ ] Vacation days display as their own kind.
  - [ ] Adherence excludes the span, stated.
  - [ ] All study notifications hold until return, listed.
  - [ ] An exam in the span warns before confirming.
- **Test plan:** a streak test; a notification-silence test; an exam-warning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no vacation semantics exist.
- **Arabic and RTL:** All displays are translated.

### VAC-003 Coming back is one screen: what waits, what shifted, and a soft first day

- **Parent / sub-features:** VAC-001. Children VAC-003.1 (the return screen), VAC-003.2 (ending early).
- **What it does:** On the return date the pauses end; a single screen says how many cards are due after the shift and offers the ordinary daily cap to keep the first days humane.
- **Rules and edge cases:**
  - 1. On return, each deck's due dates have shifted by the paused span per SZN-001's rule, so the first day back holds roughly a normal day, not a mountain.
  - 2. The return screen states what happened in plain numbers: decks paused, days away, cards due today after the shift, and links the deck list.
  - 3. Daily caps (DKC-004's family) apply as usual on the days after return, and the screen says so, because the cap is the mechanism that keeps a return humane, not a special vacation rule.
  - 4. Ending the vacation early ends exactly the pauses the vacation started, shifts by the actual span, and leaves pre-existing longer pauses untouched, symmetric with VAC-001 rule 3.
  - 5. A vacation forgotten past its return date ends on that date automatically; there is no "still on vacation" state to clean up.
  - 6. A test returns and asserts the shifted dues and the return screen's numbers.
  - 7. A test ends early and asserts only vacation-started pauses end.
  - 8. A test passes the return date and asserts automatic end.
- **Data:** the vacation row (VAC-001).
- **API and events:** part of VAC-001's routes. Events `vacation.returned`.
- **UI:** the return screen.
- **Repo placement:** core `packages/core/src/decks/vacation.ts` (`new`), tests (`new`).
- **Dependencies:** VAC-001, VAC-002, DKC-004.
- **Acceptance:**
  - [ ] Dues shift by the paused span.
  - [ ] The return screen states the numbers.
  - [ ] Ordinary caps govern the days after.
  - [ ] Early end touches only vacation pauses.
  - [ ] The vacation ends itself on the return date.
- **Test plan:** a return-shift test; an early-end test; an auto-end test.
- **Sources:** our design.
- **Baseline:** `[ ]` no return flow exists.
- **Arabic and RTL:** The return screen is translated; counts use the locale's digits.
