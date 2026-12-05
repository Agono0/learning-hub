# 08.136 Ambient focus: a session that runs past its length

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The session clock runs through `apps/web/src/lib/use-global-timer.tsx` and the sound through `apps/web/src/lib/audio-engine.ts`. The session's record is AMB-9100 and its end is AMB-9200.

### AMB-13600 A session that reaches the length the user chose

- **Parent / sub-features:** child of AMB-9100, children AMB-13600.1 (the end), AMB-13600.2 (the sound), AMB-13600.3 (limits)
- **What it does:** Ends a session at the length the user chose and keeps the extra minutes out of the record.
- **Rules and edge cases:**
  - 1. A session reaches its length and the app marks it ended at that length and never at the minute the user closes the screen.
  - 2. The app keeps the sound going until the user stops it or closes the session, on the rule in AMB-12002.
  - 3. The app never adds a minute it did not count to the session's length.
  - 4. A session ended by the app keeps the scene the user chose and the app never swaps in a longer scene.
  - 5. The app never shows a line counting up past the chosen length.
  - 6. A session that reaches its length while the screen is off ends at that length and the app never needs the screen on.
  - 7. The app never starts a second session when the first reaches its length.
- **Data:** sessions.ended_at, sessions.minutes, sessions.ended_by (`length` or `user`); migration 040.
- **API and events:** emits `focus.session.ended` with the counted minutes.
- **UI:** the session screen; states: counting, reached the length, closed by the user.
- **Repo placement:** core focus module (new), web lib `apps/web/src/lib/use-global-timer.tsx`, db repo for sessions (path unknown at 37105ab).
- **Dependencies:** AMB-9100, AMB-9200, AMB-12002.
- **Acceptance:**
  - [ ] Ends at the chosen length.
  - [ ] Sound keeps until stopped.
  - [ ] No extra minute added.
  - [ ] Scene kept.
  - [ ] Works with the screen off.
- **Test plan:** unit (session end at the length), manual script (run a one minute session, leave the screen off).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and carries no rule for a session past its length.
- **Arabic and RTL:** Direction independent.

### AMB-13601 A session the user lets run on

- **Parent / sub-features:** child of AMB-13600, children AMB-13601.1 (the extra), AMB-13601.2 (the record), AMB-13601.3 (limits)
- **What it does:** Lets a session run past its length when the user keeps working, and records the extra minutes honestly.
- **Rules and edge cases:**
  - 1. A session the user lets run on keeps counting and the app never ends it at the chosen length.
  - 2. The record keeps the minutes the session actually ran and the app never cuts them at the chosen length.
  - 3. The app never shows a line about going past the length.
  - 4. The app never asks the user to extend the session and never shows a control for it.
  - 5. The extra minutes go into the same session and the app never makes a second session for them.
  - 6. A session that runs past its length by more than the app's own stop of two hours, proposal, ends there and the app never counts beyond.
  - 7. A session that runs on while the app is closed counts up to the last minute the app saw and the app never counts the gap.
- **Data:** sessions.minutes counted from `started_at` to `ended_at`; no separate extra column.
- **API and events:** emits `focus.session.ended` once.
- **UI:** the session screen; states: past the length, ended at the stop.
- **Repo placement:** core focus module, web lib `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-13600.
- **Acceptance:**
  - [ ] Counting continues.
  - [ ] Minutes recorded as run.
  - [ ] No line about it.
  - [ ] No extend control.
  - [ ] Stops at two hours.
- **Test plan:** unit (minutes past the length), manual script (run a session ten minutes past its length).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a session past its length exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13602 A session the app ends while the user is away

- **Parent / sub-features:** child of AMB-13600, children AMB-13602.1 (the end), AMB-13602.2 (the record), AMB-13602.3 (limits)
- **What it does:** Keeps a session that ends while the phone is in a pocket from counting time nobody spent on it.
- **Rules and edge cases:**
  - 1. A session the app ends while the user is away counts up to the app's own stop of two hours, proposal, and the app never counts the hours after it.
  - 2. The app never marks the session as abandoned and never asks the user what happened.
  - 3. The record keeps the scene and the minutes and the app never throws the session away.
  - 4. The app never shows a line about a session ended while away.
  - 5. The app never splits one session into two because the app was closed part way.
  - 6. A session that ends while the app is closed ends at the stop and the app never counts to the moment the app opened again.
  - 7. The app never treats the stop as a break, on the rule in AMB-12400.
- **Data:** sessions.ended_at set to the stop time; sessions.ended_by `stop`.
- **API and events:** emits `focus.session.ended`.
- **UI:** the session screen on the next open; states: ended while away, record shown.
- **Repo placement:** core focus module, web lib `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-13600, AMB-13601, AMB-12400.
- **Acceptance:**
  - [ ] Counts to the stop only.
  - [ ] Not marked abandoned.
  - [ ] Record kept.
  - [ ] No line shown.
  - [ ] One session, not two.
- **Test plan:** unit (session across an app restart), manual script (start a session, close the app, open it the next day).
- **Sources:** our design.
- **Baseline:** `[ ]` no stop rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13603 A session that runs past midnight

- **Parent / sub-features:** child of AMB-13600, children AMB-13603.1 (the split), AMB-13603.2 (the day), AMB-13603.3 (limits)
- **What it does:** Keeps a session that crosses midnight as one session while its minutes land on the two days it touched.
- **Rules and edge cases:**
  - 1. A session that runs past midnight stays one session and the app never splits it into two.
  - 2. The minutes before midnight land on the day that ended and the minutes after land on the day that began.
  - 3. The app uses the device's own day boundary and never a fixed offset from a service.
  - 4. The app never shows a line about a session crossing midnight.
  - 5. A habit marked in that session lands on the day the mark was made, on the rule in AMB-11300.
  - 6. The app never moves the whole session to the earlier day.
  - 7. A session that starts and ends after midnight counts only on the new day.
- **Data:** sessions.minutes_by_day (json of two entries when the session crosses midnight), migration 040.
- **API and events:** emits `focus.session.ended` with both day totals.
- **UI:** the session screen; states: one session, two days.
- **Repo placement:** core focus module, db repo for sessions (path unknown).
- **Dependencies:** AMB-13600, AMB-11300.
- **Acceptance:**
  - [ ] One session.
  - [ ] Minutes split at midnight.
  - [ ] Device day boundary.
  - [ ] Habit on the mark's day.
  - [ ] No line shown.
- **Test plan:** unit (session across midnight), manual script (run a session over midnight with the device clock set).
- **Sources:** our design.
- **Baseline:** `[ ]` no day split rule exists at commit 37105ab.
- **Arabic and RTL:** The day boundary follows the device's own locale and the app never applies a different calendar for an Arabic page.

### AMB-13604 What running past the length never does

- **Parent / sub-features:** child of AMB-13600, children AMB-13604.1 (no nag), AMB-13604.2 (no report), AMB-13604.3 (limits)
- **What it does:** Keeps a long session from becoming a warning, a streak or a message about the user's discipline.
- **Rules and edge cases:**
  - 1. The app never warns the user about a long session and never suggests a break because of its length.
  - 2. The app never shows a badge or a streak for a long session.
  - 3. The app never reports a session's length to a service, including the model features.
  - 4. The app never compares one session's length with another's.
  - 5. The app never changes the chosen length of a future session because of a past one.
  - 6. The app never sends a message to another person about a long session.
  - 7. The help states in one sentence that a session counts the minutes it ran.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-13600.
- **Acceptance:**
  - [ ] No warning.
  - [ ] No badge or streak.
  - [ ] Nothing reported.
  - [ ] No comparison.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a session length, manual script (run a long session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule against a length warning exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
