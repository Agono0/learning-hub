# 08.106 Ambient focus: the record on a phone

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and `packages/core/src/habits.ts`. The record view is AMB-9100; the week view is AMB-10100.

### AMB-10500 A day's record on a phone

- **Parent / sub-features:** child of AMB-9100, children AMB-10500.1 (the shape), AMB-10500.2 (the total), AMB-10500.3 (limits)
- **What it does:** Shows one day's sessions on a phone as a short list with the day's total at the top.
- **Rules and edge cases:**
  - 1. A day's record draws the day's name, its total in words and then one line per session, newest first.
  - 2. A session's line shows the time it started, the minutes it ran and the scene it played, in that order.
  - 3. A day with one session draws one line and no summary, and the app never pads a short day.
  - 4. The app never draws a chart on a phone's day view, since the week view holds the bars, on the rule in AMB-10100.
  - 5. A session's note draws under its line, cut with a mark, on the rule in AMB-9503.
  - 6. The app never shows a count of sessions for the day and never a streak.
  - 7. A day with no session draws one line saying there is nothing and keeps the day's name at the top.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view on a phone.
- **Repo placement:** session record.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] Name, total, then lines.
  - [ ] Start, minutes, scene in order.
  - [ ] No chart on the day view.
  - [ ] No counts.
  - [ ] Empty day has its line.
- **Test plan:** device check of a day with one and with several sessions.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps a session's start, length and scene, and no phone layout for a day's record exists.
- **Arabic and RTL:** The list reads right to left and times follow the device's digits.

### AMB-10501 Scrolling through days on a phone

- **Parent / sub-features:** child of AMB-10500, children AMB-10501.1 (the scroll), AMB-10501.2 (the ends), AMB-10501.3 (limits)
- **What it does:** Lets a user move from day to day on a phone without a calendar.
- **Rules and edge cases:**
  - 1. The record scrolls a day at a time and stops with one day's name at the top, so a user never sees two days' names in one place.
  - 2. A user reaches the day before by scrolling up and the day after by scrolling down, and the app never opens a date picker.
  - 3. The scroll stops at the day of the user's first session and never shows empty days before it.
  - 4. The scroll stops at today and never shows a day that has not happened.
  - 5. The app never loads a month's days at once and never jumps a week on a flick.
  - 6. A day opened from the week view, on the rule in AMB-10100, lands with that day at the top.
  - 7. The app never keeps a user's scroll place and always opens on today.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view on a phone.
- **Repo placement:** session record.
- **Dependencies:** AMB-10500.
- **Acceptance:**
  - [ ] One day at a time.
  - [ ] No date picker.
  - [ ] Stops at the first session.
  - [ ] Stops at today.
  - [ ] Opens on today.
- **Test plan:** device check of the scroll's ends, unit (day landing from the week view).
- **Sources:** our design.
- **Baseline:** `[ ]` no phone record layout exists.
- **Arabic and RTL:** The scroll follows the device's direction.

### AMB-10502 A phone with a small screen

- **Parent / sub-features:** child of AMB-10500, children AMB-10502.1 (the line), AMB-10502.2 (text size), AMB-10502.3 (limits)
- **What it does:** Keeps a session's line readable on a small phone and at a large text setting.
- **Rules and edge cases:**
  - 1. A session's line holds its three facts on one line where they fit, and wraps the scene to a second line where they do not.
  - 2. At the largest text setting the line takes two lines rather than dropping a fact.
  - 3. The app never cuts a scene's name to make a line fit and never drops the minutes.
  - 4. A day's total keeps its place at the top and grows with the text rather than scrolling away.
  - 5. The app never puts a session's line in two columns on a small screen.
  - 6. A note under a line keeps at least a few words before its mark at any text setting.
  - 7. The app never asks the reader to change their text setting.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view on a phone.
- **Repo placement:** session record.
- **Dependencies:** AMB-10500.
- **Acceptance:**
  - [ ] Facts kept at every size.
  - [ ] Two lines at the largest setting.
  - [ ] Nothing cut or dropped.
  - [ ] Total stays at the top.
  - [ ] Note keeps a few words.
- **Test plan:** device check on a small phone at the largest text setting.
- **Sources:** our design.
- **Baseline:** `[ ]` no phone record layout exists.
- **Arabic and RTL:** Lines follow the device's language.

### AMB-10503 The record opened during a session

- **Parent / sub-features:** child of AMB-10500, children AMB-10503.1 (the running session), AMB-10503.2 (editing), AMB-10503.3 (limits)
- **What it does:** Keeps the running session visible in the record without letting a user change its length.
- **Rules and edge cases:**
  - 1. A running session draws at the top of today's record with its time counting, and the app never writes it as a finished session.
  - 2. The app never lets a user change a running session's length from the record, since a length is set when it starts.
  - 3. A user may stop the running session from the record, and the app ends it as any session ends, on the rule in AMB-9202.
  - 4. The app never counts a running session in the day's total until it ends.
  - 5. A note cannot be written against a running session, on the rule in AMB-9500.
  - 6. The record keeps its place while the running session's time changes, so the page does not jump each minute.
  - 7. The app never shows a running session in a week's bars, on the rule in AMB-10100.
- **Data:** session.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-10500.
- **Acceptance:**
  - [ ] Running session at the top.
  - [ ] Length not changeable.
  - [ ] Stop works from the record.
  - [ ] Not in the total until it ends.
  - [ ] No note on a running session.
- **Test plan:** device check of the record during a session, unit (total before and after).
- **Sources:** our design.
- **Baseline:** `[ ]` no record view draws a running session.
- **Arabic and RTL:** Direction follows the device.

### AMB-10504 What the phone record leaves out

- **Parent / sub-features:** child of AMB-10500, children AMB-10504.1 (no charts), AMB-10504.2 (no export), AMB-10504.3 (limits)
- **What it does:** Keeps the phone's day view to the day, with the other tools where they belong.
- **Rules and edge cases:**
  - 1. The day view offers no export control, and taking the record out lives on its own screen, on the rule in AMB-9800.
  - 2. The day view shows no habit, no page and no marketplace, and the app keeps those views apart.
  - 3. The app never shows a summary sentence about a day and never calls a day good or quiet.
  - 4. The day view never compares itself with another day and shows no average.
  - 5. The app never sends a day's record by mail or message and offers no share control.
  - 6. The day view holds no settings and no control that changes the app's behaviour.
  - 7. The help states in one sentence that the record shows each session's start, its minutes and its scene.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10500.
- **Acceptance:**
  - [ ] No export on the day view.
  - [ ] No other views mixed in.
  - [ ] No summary sentence.
  - [ ] No comparison.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the day view's controls.
- **Sources:** our design.
- **Baseline:** `[ ]` no phone record layout exists.
- **Arabic and RTL:** The sentence is translated.
