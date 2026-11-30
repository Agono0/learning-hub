# 08.75 Ambient focus: the device clock changes mid session

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from the session record code and the timer. Everything below is our design unless a Sources line says otherwise. Session length is AMB-1900s and the record is AMB-2000s; this covers a clock that moves while a session runs.

### AMB-7300 A clock that jumps forward

- **Parent / sub-features:** child of AMB-2000, children AMB-7300.1 (length), AMB-7300.2 (record), AMB-7300.3 (limits)
- **What it does:** Keeps a session's length from being decided by a clock the user changed.
- **Rules and edge cases:**
  - 1. A session's length is measured from a monotonic count started when the session began, not from wall clock times.
  - 2. A clock that jumps forward does not end the session early and does not shorten the recorded length.
  - 3. The record's start and end times are wall clock times and may not match the length, and the record states the length as measured.
  - 4. The app never rewrites a finished record's times when the clock changes later.
  - 5. A test asserts the length holds across a forward jump.
  - 6. A test asserts the record carries the measured length.
  - 7. A test asserts a later clock change does not touch the record.
- **Data:** session record, elapsed count.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code, timer.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Monotonic length.
  - [ ] No early end.
  - [ ] Measured length recorded.
  - [ ] Records never rewritten.
- **Test plan:** unit (jump forward), integration (record).
- **Sources:** our design.
- **Baseline:** `[ ]` clock source unstated.
- **Arabic and RTL:** Times use locale format.

### AMB-7301 A clock that jumps backward

- **Parent / sub-features:** child of AMB-7300, children AMB-7301.1 (length), AMB-7301.2 (negative), AMB-7301.3 (limits)
- **What it does:** Keeps a backward jump from producing a session longer than it was.
- **Rules and edge cases:**
  - 1. A backward jump does not add time to a session, and the measured length never exceeds the length the user set.
  - 2. No record ever states a negative length or a session longer than its set length.
  - 3. The end time recorded may be earlier than the start time, and the record shows the length as measured with no correction.
  - 4. The app never adjusts a record to make the times look consistent.
  - 5. A test asserts the length never exceeds the set length.
  - 6. A test asserts no negative length is written.
  - 7. A test asserts no correction pass exists.
- **Data:** session record.
- **API and events:** none.
- **UI:** the session screen and the record view.
- **Repo placement:** session code, timer.
- **Dependencies:** AMB-7300.
- **Acceptance:**
  - [ ] No added time.
  - [ ] Never longer than set.
  - [ ] No negative length.
  - [ ] No correction.
- **Test plan:** unit (jump backward), integration (record view).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a backward jump.
- **Arabic and RTL:** Times use locale format.

### AMB-7302 A session that spans a daylight saving change

- **Parent / sub-features:** child of AMB-7300, children AMB-7302.1 (length), AMB-7302.2 (display), AMB-7302.3 (limits)
- **What it does:** Handles the clock change that happens on a schedule, since a session at that hour is not a mistake.
- **Rules and edge cases:**
  - 1. A session that crosses a daylight saving change keeps its measured length, and nothing is added or lost.
  - 2. The record states the length in minutes and the times in the user's local zone at each end.
  - 3. The record never states a length worked out by subtracting the two times.
  - 4. The app never asks the user to correct a session for a clock change.
  - 5. A test asserts the length across both directions of the change.
  - 6. A test asserts the length is not derived from the times.
  - 7. A test asserts no correction prompt exists.
- **Data:** session record, time zone.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code, record view.
- **Dependencies:** AMB-7300.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Times in local zone.
  - [ ] Never subtracted.
  - [ ] No correction ask.
- **Test plan:** unit (both directions), integration (record view).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a scheduled change.
- **Arabic and RTL:** Times use locale format and digits.

### AMB-7303 A clock changed while the app is closed

- **Parent / sub-features:** child of AMB-7300, children AMB-7303.1 (record), AMB-7303.2 (order), AMB-7303.3 (limits)
- **What it does:** Keeps a clock change between sessions from reordering what the user already did.
- **Rules and edge cases:**
  - 1. Records are ordered by the time they were written, which the app keeps in a form a clock change cannot move.
  - 2. A record written before a clock change stays before the records written after it, whatever their wall clock times say.
  - 3. The record view states times as they were recorded and never re-sorts by them.
  - 4. The app never edits a record's time to keep the order tidy.
  - 5. A test asserts the order holds across a clock change between sessions.
  - 6. A test asserts the view does not sort by wall clock time.
  - 7. A test asserts no record time is edited.
- **Data:** record order, write time.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** record view, record store.
- **Dependencies:** AMB-7300.
- **Acceptance:**
  - [ ] Order by write time.
  - [ ] Order holds.
  - [ ] No re-sort.
  - [ ] No time edited.
- **Test plan:** unit (order), integration (view).
- **Sources:** our design.
- **Baseline:** `[ ]` order source unstated.
- **Arabic and RTL:** Times use locale format.

### AMB-7304 What a clock change does not do

- **Parent / sub-features:** child of AMB-7300, children AMB-7304.1 (no warning), AMB-7304.2 (wording), AMB-7304.3 (limits)
- **What it does:** Keeps the app from telling a user their clock is wrong or that their records are suspect.
- **Rules and edge cases:**
  - 1. The app never warns that the device clock changed, never asks the user to fix it and never offers to sync it.
  - 2. The app never marks a record as inaccurate, odd or worth checking.
  - 3. No copy blames a clock for a length a user did not expect.
  - 4. The help states that a session's length is measured while it runs, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no clock warning exists.
  - 7. A test asserts no inaccurate mark exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-7300.
- **Acceptance:**
  - [ ] No clock warning.
  - [ ] No suspect mark.
  - [ ] No blame.
  - [ ] Measured length stated.
- **Test plan:** copy review, unit (no warning path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
