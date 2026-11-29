# 08.70 Ambient focus: the screen before any session today

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from the focus screen code and the session record code. Everything below is our design unless a Sources line says otherwise. Starting a session is AMB-2700 and the record views are AMB-900s; this covers the screen a user sees before a session.

### AMB-6800 What the focus screen shows before a session

- **Parent / sub-features:** child of AMB-2700, children AMB-6800.1 (contents), AMB-6800.2 (no goal), AMB-6800.3 (limits)
- **What it does:** Shows the one thing a user came to do, with no dashboard of figures to read first.
- **Rules and edge cases:**
  - 1. The screen shows the chosen scene, its name and a start control, and nothing else above the fold.
  - 2. No streak, total hours, best day or percentage appears on this screen, since those live in the records (AMB-902).
  - 3. The screen never shows a daily goal, a target or a remaining amount, since the app has none.
  - 4. A session can be started with one action, and the action states the planned length it will use.
  - 5. The screen never greets the user by name or comments on the time of day.
  - 6. A test asserts the screen has no figure from the records and no goal.
  - 7. A test asserts one action starts the session with the stated length.
- **Data:** chosen scene, planned length.
- **API and events:** none.
- **UI:** the focus screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-2700.
- **Acceptance:**
  - [ ] Scene, name and start only.
  - [ ] No figures.
  - [ ] No goal.
  - [ ] Length stated on the action.
- **Test plan:** unit (screen contents), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the pre-session screen.
- **Arabic and RTL:** The screen mirrors; the scene name renders in its own direction.

### AMB-6801 Changing the planned length before starting

- **Parent / sub-features:** child of AMB-6800, children AMB-6801.1 (change), AMB-6801.2 (remembered), AMB-6801.3 (limits)
- **What it does:** Lets a user set the length before starting, since the length is the one choice a session needs.
- **Rules and edge cases:**
  - 1. The planned length can be changed on this screen from a short fixed list of lengths, and the list is the same one the session uses.
  - 2. The chosen length is remembered for the next session and is not reset when a session ends.
  - 3. Changing the length never starts a session.
  - 4. The screen states the length in minutes, and a length over an hour is shown in hours and minutes.
  - 5. There is no custom length field and no length in seconds.
  - 6. A test asserts the length is remembered and that changing it starts nothing.
  - 7. A test asserts an hour or more is shown in hours and minutes.
- **Data:** planned length.
- **API and events:** none.
- **UI:** a length control.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6800.
- **Acceptance:**
  - [ ] Fixed list of lengths.
  - [ ] Remembered.
  - [ ] Never starts a session.
  - [ ] Hours and minutes over an hour.
- **Test plan:** unit (length state), integration (change then start).
- **Sources:** our design.
- **Baseline:** `[ ]` no length rule for this screen.
- **Arabic and RTL:** Minutes use locale digits.

### AMB-6802 Coming back after a session ended

- **Parent / sub-features:** child of AMB-6800, children AMB-6802.1 (state), AMB-6802.2 (no nudge), AMB-6802.3 (limits)
- **What it does:** Returns the screen to the same simple state, since a user starting again does not need a summary of the last one.
- **Rules and edge cases:**
  - 1. After a session ends, the focus screen returns to its pre-session state with the same scene and length.
  - 2. The screen does not show the last session's time, a comparison with yesterday or a message about the last session.
  - 3. The screen never invites the user to start another session, and never counts how many they have done today.
  - 4. The end screen's summary is shown once at the end (AMB-600 rule on the end screen) and is not repeated here.
  - 5. A test asserts the screen shows no figure after a session.
  - 6. A test asserts no second session prompt appears.
  - 7. A test asserts the same scene and length carry over.
- **Data:** chosen scene, planned length.
- **API and events:** none.
- **UI:** the focus screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6800.
- **Acceptance:**
  - [ ] Same simple state.
  - [ ] No last session figures.
  - [ ] No start again prompt.
  - [ ] Scene and length carried over.
- **Test plan:** integration (end a session then return), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no return rule.
- **Arabic and RTL:** Not applicable beyond the layout.

### AMB-6803 A day with no session yet

- **Parent / sub-features:** child of AMB-6800, children AMB-6803.1 (nothing shown), AMB-6803.2 (records), AMB-6803.3 (limits)
- **What it does:** Keeps an empty day from producing a message, since a message about not having focused is a reproach.
- **Rules and edge cases:**
  - 1. A day with no session shows nothing on the focus screen about it, and no zero is displayed.
  - 2. The records page shows the day as empty with a plain line, and never as a failed day or a missed goal (AMB-903 rule 4).
  - 3. No copy says the user has not focused yet, is behind or should start.
  - 4. There is no streak to break and no daily target to miss, so no message about either appears.
  - 5. A test asserts no zero and no reproach line on the focus screen.
  - 6. A test asserts the records page shows an empty day plainly.
  - 7. A test asserts no behind or should start string exists.
- **Data:** session records.
- **API and events:** none.
- **UI:** the focus screen and the records page.
- **Repo placement:** focus session, records.
- **Dependencies:** AMB-6800, AMB-903.
- **Acceptance:**
  - [ ] Nothing on the focus screen.
  - [ ] Empty day stated plainly.
  - [ ] No reproach.
  - [ ] No target to miss.
- **Test plan:** unit (empty day), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no empty day rule.
- **Arabic and RTL:** The line is translated.

### AMB-6804 What this screen does not include

- **Parent / sub-features:** child of AMB-6800, children AMB-6804.1 (no dashboard), AMB-6804.2 (wording), AMB-6804.3 (limits)
- **What it does:** States that the pre-session screen is not a home dashboard and does not change what it shows over time.
- **Rules and edge cases:**
  - 1. There is no home dashboard, no widget grid and no summary card on this screen.
  - 2. The screen never changes its contents based on the time of day, the day of the week or how long since the last session.
  - 3. No copy calls the screen a home, a hub or a today view.
  - 4. There is no motivational quote, tip or fact of the day.
  - 5. The help states that the screen shows the chosen scene and the length, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no quote, tip or dashboard section exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6800.
- **Acceptance:**
  - [ ] No dashboard.
  - [ ] Nothing time dependent.
  - [ ] Not called a home or hub.
  - [ ] Scene and length, stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
