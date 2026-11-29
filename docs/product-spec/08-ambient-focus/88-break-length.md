# 08.88 Ambient focus: the break between sessions

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from the session record code and the timer. Everything below is our design unless a Sources line says otherwise. Session length is AMB-8500s and pausing is AMB-2000s; this covers the break.

### AMB-8600 Setting a break

- **Parent / sub-features:** child of AMB-8500, children AMB-8600.1 (length), AMB-8600.2 (optional), AMB-8600.3 (limits)
- **What it does:** Lets a user set a break, since the gap between sessions is part of the habit.
- **Rules and edge cases:**
  - 1. A break is set in whole minutes from 1 to 60, and it is off by default.
  - 2. A break that is off means a session ends and the next one starts when the user starts it.
  - 3. The break length is kept for later sessions until the user changes it.
  - 4. The app never adds a break the user did not set and never suggests one.
  - 5. A test asserts the range ends are enforced.
  - 6. A test asserts off by default.
  - 7. A test asserts no suggested break.
- **Data:** break length.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen, settings.
- **Dependencies:** AMB-8500.
- **Acceptance:**
  - [ ] 1 to 60 minutes.
  - [ ] Off by default.
  - [ ] Choice kept.
  - [ ] Never suggested.
- **Test plan:** unit (range), integration (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no break setting.
- **Arabic and RTL:** Digits follow the locale.

### AMB-8601 The break screen

- **Parent / sub-features:** child of AMB-8600, children AMB-8601.1 (shows), AMB-8601.2 (audio), AMB-8601.3 (limits)
- **What it does:** Keeps a break quiet and short on the screen, since a break is a rest and not a lesson.
- **Rules and edge cases:**
  - 1. The break screen states the time left in the break and nothing else.
  - 2. The scene stops for the break, and no other sound plays in its place.
  - 3. The break screen offers skip and end, and no other action.
  - 4. The app never plays a sound to mark the start or the end of a break.
  - 5. A test asserts the time left.
  - 6. A test asserts no sound plays.
  - 7. A test asserts the two actions only.
- **Data:** break state.
- **API and events:** none.
- **UI:** the break screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-8600.
- **Acceptance:**
  - [ ] Time left only.
  - [ ] Scene stops.
  - [ ] Skip and end.
  - [ ] No sound.
- **Test plan:** unit (screen), integration (break).
- **Sources:** our design.
- **Baseline:** `[ ]` no break screen.
- **Arabic and RTL:** The screen mirrors.

### AMB-8602 Skipping a break

- **Parent / sub-features:** child of AMB-8600, children AMB-8602.1 (skip), AMB-8602.2 (record), AMB-8602.3 (limits)
- **What it does:** Lets a user end a break early without it counting as a session.
- **Rules and edge cases:**
  - 1. Skip ends the break at once and returns to the session screen with the next session offered.
  - 2. The record states the break was skipped and how long it ran.
  - 3. A skipped break is never counted as a session and never as a completed break.
  - 4. The app never starts the next session on its own after a skip.
  - 5. A test asserts the skip ends the break.
  - 6. A test asserts the record line.
  - 7. A test asserts no automatic start.
- **Data:** break record.
- **API and events:** none.
- **UI:** the break screen.
- **Repo placement:** session code.
- **Dependencies:** AMB-8600.
- **Acceptance:**
  - [ ] Skip ends it.
  - [ ] Record states skipped.
  - [ ] Not counted as a session.
  - [ ] No automatic start.
- **Test plan:** unit (skip), integration (record).
- **Sources:** our design.
- **Baseline:** `[ ]` no skip rule.
- **Arabic and RTL:** The record line is translated.

### AMB-8603 A break that runs out

- **Parent / sub-features:** child of AMB-8600, children AMB-8603.1 (end), AMB-8603.2 (record), AMB-8603.3 (limits)
- **What it does:** Settles what happens when a break finishes while the app is in the background.
- **Rules and edge cases:**
  - 1. A break that runs out ends at its length, and the session screen shows the next session offered.
  - 2. The record states the break ran its length.
  - 3. The app shows no notice when a break ends and plays no sound.
  - 4. The app never starts a session after a break without the user's action.
  - 5. A test asserts the break ends at its length.
  - 6. A test asserts the record.
  - 7. A test asserts no notice and no automatic start.
- **Data:** break record.
- **API and events:** none.
- **UI:** the break screen.
- **Repo placement:** session code.
- **Dependencies:** AMB-8600.
- **Acceptance:**
  - [ ] Ends at its length.
  - [ ] Record states it.
  - [ ] No notice.
  - [ ] No automatic start.
- **Test plan:** unit (end), integration (background).
- **Sources:** our design.
- **Baseline:** `[ ]` no end rule.
- **Arabic and RTL:** Not applicable.

### AMB-8604 What a break does not promise

- **Parent / sub-features:** child of AMB-8600, children AMB-8604.1 (no advice), AMB-8604.2 (wording), AMB-8604.3 (limits)
- **What it does:** Keeps the break from telling a user what to do with it.
- **Rules and edge cases:**
  - 1. The break screen never suggests stretching, breathing, drinking water or looking away.
  - 2. No copy calls a break a reward, a rest earned or a well done.
  - 3. The app never counts breaks, totals them or compares them.
  - 4. The help states that a break is off unless the user sets one, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no activity suggestion exists.
  - 7. A test asserts no break count is rendered.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8600.
- **Acceptance:**
  - [ ] No activity suggestions.
  - [ ] No reward wording.
  - [ ] No break counts.
  - [ ] Off by default, stated.
- **Test plan:** copy review, unit (no field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
