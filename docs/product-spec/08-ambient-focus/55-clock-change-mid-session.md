# 08.55 Ambient focus: a session that spans a clock change

Repo checked at commit 19e12154. Template: `../00-entry-template.md`. Baseline read from the timer and record code plus `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise. Times and zones in records are AMB-5002; this covers the clock moving under a running session.

### AMB-5300 A session that crosses a daylight saving change

- **Parent / sub-features:** child of AMB-5002, children AMB-5300.1 (timer), AMB-5300.2 (record), AMB-5300.3 (limits)
- **What it does:** Keeps the timer measuring real elapsed time when the clock jumps forward or back, since a focus session is about minutes spent, not clock digits.
- **Rules and edge cases:**
  - 1. The timer counts elapsed real time, so a 60 minute session takes 60 minutes even when the clock jumps.
  - 2. A forward jump never shortens a session, and a backward jump never lengthens it.
  - 3. The record stores start and end as instants with their zone, so the elapsed time is computable from them.
  - 4. The record shows the elapsed focused time as the source of truth, and the clock times as context.
  - 5. A session spanning a jump states once in its record that the clock changed, without naming a cause it cannot know.
  - 6. No copy says a session was shorter or longer because of the clock.
  - 7. A test asserts a 60 minute session across a forward jump records 60 minutes.
- **Data:** instants and zone per record.
- **API and events:** none.
- **UI:** clock times with the elapsed time.
- **Repo placement:** focus session, focus records.
- **Dependencies:** AMB-5002.
- **Acceptance:**
  - [ ] Elapsed real time.
  - [ ] No shortening or lengthening from a jump.
  - [ ] Instants plus zone stored.
  - [ ] Clock change stated once.
- **Test plan:** unit (jump fixtures both directions), integration (simulated jump).
- **Sources:** our design.
- **Baseline:** `[ ]` no clock change handling.
- **Arabic and RTL:** Times use locale formats; the elapsed figure stays left to right.

### AMB-5301 Daily totals when a day is 23 or 25 hours

- **Parent / sub-features:** child of AMB-5300, children AMB-5301.1 (totals), AMB-5301.2 (boundary), AMB-5301.3 (limits)
- **What it does:** Keeps a day's total correct when the day itself is not 24 hours, so totals do not lose or gain an hour.
- **Rules and edge cases:**
  - 1. Daily totals are computed from session records by their instant and the device's zone, never by dividing elapsed time by 24.
  - 2. A session that spans midnight is attributed to the day it started, and the rule is stated in the history help.
  - 3. On a 23 or 25 hour day the total is still the sum of that day's sessions, and no correction is applied.
  - 4. Weekly totals sum the daily totals and never assume seven equal days.
  - 5. A total never counts a session twice when a boundary shifts, and the change is stated once when it moves a session.
  - 6. No copy says a day always has 24 hours.
  - 7. A test asserts a day with a forward jump totals its sessions correctly.
- **Data:** totals by day.
- **API and events:** none.
- **UI:** the weekly total and history help.
- **Repo placement:** focus records.
- **Dependencies:** AMB-5300, AMB-4001.
- **Acceptance:**
  - [ ] Totals from records, not division.
  - [ ] Midnight span attributed to the start day, stated.
  - [ ] 23 and 25 hour days handled.
  - [ ] No double counting.
- **Test plan:** unit (jump day fixtures), integration (weekly total).
- **Sources:** our design.
- **Baseline:** `[ ]` no day length handling.
- **Arabic and RTL:** Totals use locale digits.

### AMB-5302 The device's zone changes mid session

- **Parent / sub-features:** child of AMB-5300, children AMB-5302.1 (travel), AMB-5302.2 (record), AMB-5302.3 (limits)
- **What it does:** Handles a zone change under a running session, which happens on a plane or a train rather than at a clock change.
- **Rules and edge cases:**
  - 1. The timer is unaffected by a zone change, since it counts elapsed time.
  - 2. The record stores the zone at start and the zone at end when they differ, and states that the zone changed.
  - 3. The record's displayed clock times use the start zone for the start and the end zone for the end, each labelled.
  - 4. A zone change never moves a session to another day silently; if it would, the history states the move once (AMB-5002 rule 3).
  - 5. No copy says the app knows where the user is, and no location is read (AMB-4304 rule 3 is the scene side).
  - 6. A session that crosses two zone changes records both, in order.
  - 7. A test asserts a zone change leaves the elapsed time unchanged.
- **Data:** zones per record.
- **API and events:** none.
- **UI:** labelled clock times.
- **Repo placement:** focus session, focus records.
- **Dependencies:** AMB-5300.
- **Acceptance:**
  - [ ] Timer unaffected.
  - [ ] Both zones stored when they differ.
  - [ ] Labelled clock times.
  - [ ] No location read.
- **Test plan:** unit (zone change fixture), integration (two changes).
- **Sources:** our design.
- **Baseline:** `[ ]` no zone change handling.
- **Arabic and RTL:** Zone labels stay Latin; times use locale formats.

### AMB-5303 The timer during a clock change

- **Parent / sub-features:** child of AMB-5300, children AMB-5303.1 (display), AMB-5303.2 (alerts), AMB-5303.3 (limits)
- **What it does:** Keeps the countdown display honest during a jump, so the number on screen never appears to jump backwards.
- **Rules and edge cases:**
  - 1. The countdown continues from the elapsed time, so a clock jump never makes the remaining time jump.
  - 2. A session that ends during a jump still ends at its planned elapsed time, and the end cue plays once.
  - 3. The halfway cue is based on elapsed time and never fires twice because of a jump.
  - 4. The screen never shows a negative remaining time, and overtime is shown as time past the planned end (AMB-1701).
  - 5. A paused session that spans a jump resumes with the same remaining time it had.
  - 6. No copy says the timer corrects itself after a clock change.
  - 7. A test asserts no cue fires twice across a jump.
- **Data:** elapsed time.
- **API and events:** none.
- **UI:** the countdown.
- **Repo placement:** focus session.
- **Dependencies:** AMB-5300.
- **Acceptance:**
  - [ ] Countdown from elapsed time.
  - [ ] Cues fire once.
  - [ ] No negative remaining time.
  - [ ] Paused resume keeps remaining time.
- **Test plan:** unit (cue count across a jump), manual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no display rules.
- **Arabic and RTL:** The countdown mirrors in position; digits follow AMB-5000.

### AMB-5304 What this handling does not promise

- **Parent / sub-features:** child of AMB-5300, children AMB-5304.1 (no time travel), AMB-5304.2 (wording), AMB-5304.3 (limits)
- **What it does:** Keeps the app from claiming a clock change is compensated for in ways it cannot be.
- **Rules and edge cases:**
  - 1. No copy says the app adds or removes an hour, or corrects a day's length.
  - 2. No copy promises a total is unaffected by a device's clock being wrong, since a wrong clock changes the recorded instants.
  - 3. The help says a record's times come from the device's clock, in one sentence.
  - 4. No copy promises the app detects a clock change it was not running through.
  - 5. No copy says sessions recorded on different devices can be compared exactly, since clocks differ (AMB-4003).
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string claims an hour is added or removed.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one sentence in the history help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5300.
- **Acceptance:**
  - [ ] No add or remove an hour claim.
  - [ ] Device clock named as the source.
  - [ ] No detection claim.
  - [ ] No exact cross device comparison.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
