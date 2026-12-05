# 08.115 Ambient focus: the session with the screen off

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's shared timer lives in `apps/web/src/lib/use-global-timer.tsx`, which already listens for the page being hidden. A session's end is AMB-5000 and its record is AMB-9100.

### AMB-11500 A session that keeps counting with the screen off

- **Parent / sub-features:** child of AMB-5000, children AMB-11500.1 (the count), AMB-11500.2 (the chime), AMB-11500.3 (limits)
- **What it does:** Keeps a session's time right while the phone's screen is off and the page is in the background.
- **Rules and edge cases:**
  - 1. A session counts the time the screen is off, and the app never pauses because the page was hidden.
  - 2. The app works out a session's time from the clock at each check and never from a count of ticks it missed.
  - 3. A session that ran past its end while the screen was off shows its end time and its own length, on the rule in AMB-5000.
  - 4. The app never adds the time between the screen going off and the page waking twice.
  - 5. A session's chime plays when the page wakes if it could not play while hidden, on the rule in AMB-11100.
  - 6. The app never keeps the screen awake on its own to protect a session.
  - 7. The app never shows a session as paused because the device slept.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** timer.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Hidden time counted.
  - [ ] Time from the clock.
  - [ ] No double count.
  - [ ] Chime on wake.
  - [ ] Screen never held awake.
- **Test plan:** unit (session across a hidden page), device check with the screen off.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` listens for the page being hidden at commit 37105ab and no session rule reads the clock across a sleep.
- **Arabic and RTL:** Direction independent.

### AMB-11501 A session ended while the phone slept

- **Parent / sub-features:** child of AMB-11500, children AMB-11501.1 (the record), AMB-11501.2 (the words), AMB-11501.3 (limits)
- **What it does:** Records a session that ended with the screen off without marking it as broken.
- **Rules and edge cases:**
  - 1. A session that ended while the device slept records its full length and the app never records a shorter one.
  - 2. The record shows the end time the clock gives and the app never shows the time the page woke.
  - 3. The app never marks the session as interrupted and never adds a note about the screen.
  - 4. The session's scene stays as it was chosen and the app never changes it on wake.
  - 5. The app never splits one session into two because the page went away.
  - 6. A session that ended while the app was closed records the same way, on the rule in AMB-10500.
  - 7. The app never shows a session's length as a rounded figure when it was cut by a sleep.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-11500.
- **Acceptance:**
  - [ ] Full length recorded.
  - [ ] Clock's end time.
  - [ ] Not marked interrupted.
  - [ ] One session, not two.
  - [ ] Exact length.
- **Test plan:** unit (record across a sleep), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no session record reads the clock across a sleep at commit 37105ab.
- **Arabic and RTL:** The record follows the device's language.

### AMB-11502 A break with the screen off

- **Parent / sub-features:** child of AMB-11500, children AMB-11502.1 (the break), AMB-11502.2 (its end), AMB-11502.3 (limits)
- **What it does:** Keeps a break's own time while the screen is off, on the same rule as a session.
- **Rules and edge cases:**
  - 1. A break counts its time with the screen off and the app never ends it early.
  - 2. A break that ran past its end shows its end time when the page wakes.
  - 3. The app never turns a break into a session because the screen was off.
  - 4. A break started by hand follows the rule in AMB-11200 and counts the same way.
  - 5. The app never adds a break's hidden time to a session's length.
  - 6. A break's sound stays as it was chosen and the app never changes it on wake.
  - 7. The app never shows a break as paused on wake.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** timer.
- **Dependencies:** AMB-11500.
- **Acceptance:**
  - [ ] Break counts hidden time.
  - [ ] End time from the clock.
  - [ ] Never becomes a session.
  - [ ] Not added to a session.
  - [ ] Not shown paused.
- **Test plan:** unit (break across a hidden page).
- **Sources:** our design.
- **Baseline:** `[ ]` no break rule reads the clock across a sleep at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11503 A page that wakes after a long time

- **Parent / sub-features:** child of AMB-11500, children AMB-11503.1 (what shows), AMB-11503.2 (the day's total), AMB-11503.3 (limits)
- **What it does:** Keeps a page honest when the device slept through several hours and several sessions would have ended.
- **Rules and edge cases:**
  - 1. A page that wakes after a long sleep shows the session that was running as ended, with its own end time.
  - 2. The app never starts a second session for the time it slept and never counts that time.
  - 3. The app never adds a session the user did not start while the device slept.
  - 4. A day's total counts the session that ended and nothing after it, on the rule in AMB-10100.
  - 5. The app never fills a gap in the day with an estimate.
  - 6. A user who starts a session on waking starts it from the clock at that moment.
  - 7. The app never asks what happened while the device slept.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** timer.
- **Dependencies:** AMB-11500.
- **Acceptance:**
  - [ ] Session shown ended.
  - [ ] No session for the sleep.
  - [ ] Total counts one session.
  - [ ] No estimate.
  - [ ] Nothing asked.
- **Test plan:** unit (page wake after six hours), check the day's total.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a page waking after a long sleep at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11504 What a sleeping device never changes

- **Parent / sub-features:** child of AMB-11500, children AMB-11504.1 (no permission), AMB-11504.2 (no counters), AMB-11504.3 (limits)
- **What it does:** Keeps the app from asking for anything to stay awake or from reporting on the screen.
- **Rules and edge cases:**
  - 1. The app never asks for a permission to keep the screen on.
  - 2. The app never shows a line about the screen going off.
  - 3. The app never counts how often the page was hidden and never reports it.
  - 4. The app never warns that a session may be cut short by the device.
  - 5. The app never asks the user to leave the page open.
  - 6. The app never changes a scene's sound because the page was hidden.
  - 7. The help states in one sentence that a session keeps its own time while the screen is off.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11500.
- **Acceptance:**
  - [ ] No permission asked.
  - [ ] No line about the screen.
  - [ ] No counts.
  - [ ] No warning.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the permission list.
- **Sources:** our design.
- **Baseline:** `[ ]` no such rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
