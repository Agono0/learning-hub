# 08.117 Ambient focus: a timer that drifts

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's shared timer is `apps/web/src/lib/use-global-timer.tsx`. A session's end is AMB-5000 and its record is AMB-9100.

### AMB-11700 A session's time taken from the clock

- **Parent / sub-features:** child of AMB-5000, children AMB-11700.1 (the figure), AMB-11700.2 (the end), AMB-11700.3 (limits)
- **What it does:** Works out a session's time from the clock so a slow page cannot make it short.
- **Rules and edge cases:**
  - 1. A session's time is the difference between the clock when it started and the clock now, and the app never adds up ticks.
  - 2. A page that ticks slowly still shows the right figure and the app never shows a figure behind the clock.
  - 3. A session's end comes from the same sum and the app never ends it a tick late.
  - 4. The app never corrects a figure after the session ends and never rewrites a recorded length.
  - 5. A device whose clock is changed mid session follows the new clock, on the rule in AMB-10500.
  - 6. The app never rounds a session's length to the minute while it runs.
  - 7. The app never shows a session's figure from a second timer running beside the first.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** timer.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Figure from the clock.
  - [ ] Slow page still right.
  - [ ] End from the same sum.
  - [ ] Length never rewritten.
  - [ ] One timer only.
- **Test plan:** unit (timer with a slow tick), device check under load.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the app's shared timer at commit 37105ab and no session rule states the figure comes from the clock.
- **Arabic and RTL:** The figure follows the device's numerals.

### AMB-11701 A record whose length does not match its times

- **Parent / sub-features:** child of AMB-11700, children AMB-11701.1 (what is stored), AMB-11701.2 (what shows), AMB-11701.3 (limits)
- **What it does:** Keeps a session's stored length and its two times from disagreeing in the record.
- **Rules and edge cases:**
  - 1. A session stores its start and its end, and the app never stores a length worked out separately.
  - 2. A record shows the length the two times give and the app never shows a stored length beside them.
  - 3. A session whose end is earlier than its start is not recorded and the app says nothing about it.
  - 4. The app never adjusts one of a session's times to make a length fit.
  - 5. A day's total adds the lengths the times give, on the rule in AMB-10100.
  - 6. The app never shows a length in seconds and never shows a fraction of a minute.
  - 7. The app never keeps two lengths for one session.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-11700.
- **Acceptance:**
  - [ ] Two times stored.
  - [ ] Length from the times.
  - [ ] Impossible session dropped.
  - [ ] Times never adjusted.
  - [ ] One length only.
- **Test plan:** unit (record with a bad pair of times), check a day's total.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions and no rule fixes a stored length at commit 37105ab.
- **Arabic and RTL:** The record follows the device's language.

### AMB-11702 A clock that jumps forward

- **Parent / sub-features:** child of AMB-11700, children AMB-11702.1 (the session), AMB-11702.2 (the day), AMB-11702.3 (limits)
- **What it does:** Keeps a session from recording a length the user never sat through.
- **Rules and edge cases:**
  - 1. A clock that jumps forward during a session leaves the session running and the app never ends it for the jump.
  - 2. A session that would record a length longer than the app's own limit ends at that limit, and the app never records more.
  - 3. The app never splits a session at the jump and never shows two sessions.
  - 4. A day's total never counts more than the day holds and the app never shows a day longer than twenty four hours.
  - 5. A user who corrects the clock after the session sees the length the times gave at the end.
  - 6. The app never asks the user about their clock.
  - 7. The app never shows a warning about a clock change.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-11700.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Length capped.
  - [ ] No split.
  - [ ] Day never past a day.
  - [ ] Nothing asked.
- **Test plan:** unit (session across a clock jump), check a day's total.
- **Sources:** our design.
- **Baseline:** `[ ]` no clock jump rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11703 A clock that jumps back

- **Parent / sub-features:** child of AMB-11700, children AMB-11703.1 (the session), AMB-11703.2 (the record), AMB-11703.3 (limits)
- **What it does:** Keeps a session alive when the clock goes back, without recording a negative length.
- **Rules and edge cases:**
  - 1. A clock that jumps back leaves the session running and the app never ends it for the jump.
  - 2. A session whose end would be earlier than its start is not recorded, on the rule in AMB-11701.
  - 3. The app never shows a negative figure and never counts backwards.
  - 4. The app never resets the session's start to the new clock.
  - 5. A session ended after a backward jump records the length the two times give, and the app says nothing about the jump.
  - 6. A day's total never goes down when the clock goes back.
  - 7. The app never asks the user to set their clock.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-11700.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No negative figure.
  - [ ] Start never reset.
  - [ ] Total never falls.
  - [ ] Nothing asked.
- **Test plan:** unit (session across a backward jump).
- **Sources:** our design.
- **Baseline:** `[ ]` no clock jump rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11704 What the app never does about drift

- **Parent / sub-features:** child of AMB-11700, children AMB-11704.1 (no correction), AMB-11704.2 (no report), AMB-11704.3 (limits)
- **What it does:** Keeps the app from trying to fix a session's time after the fact.
- **Rules and edge cases:**
  - 1. The app never rewrites a recorded session to correct its length.
  - 2. The app never spreads a drift across a day's sessions.
  - 3. The app never counts a drift and never reports one.
  - 4. The app never shows a line about a session's accuracy.
  - 5. The app never adds a hidden second to a session to cover a slow page.
  - 6. The app never keeps a second copy of a session's times for a correction.
  - 7. The help states in one sentence that a session's time comes from the device's clock.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11700.
- **Acceptance:**
  - [ ] No rewriting.
  - [ ] No spreading.
  - [ ] No counts.
  - [ ] No accuracy line.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (record after a drift).
- **Sources:** our design.
- **Baseline:** `[ ]` no correction path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
