# 08.87 Ambient focus: changing the session length

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from the session record code and the timer. Everything below is our design unless a Sources line says otherwise. Session length is AMB-1900s and the timer display is AMB-7900; this covers a length the user changes.

### AMB-8500 Setting the length before a session

- **Parent / sub-features:** child of AMB-1900, children AMB-8500.1 (control), AMB-8500.2 (range), AMB-8500.3 (limits)
- **What it does:** Lets a user pick a length in a small range, so a session is a length they chose.
- **Rules and edge cases:**
  - 1. The length is chosen in whole minutes from 5 to 120, with a control for each end.
  - 2. The chosen length is kept for later sessions until the user changes it.
  - 3. The length is stated in the user's digits and in minutes, with no hours form below an hour.
  - 4. The app never picks a length for the user and never suggests one.
  - 5. A test asserts the range ends are enforced.
  - 6. A test asserts the choice is kept.
  - 7. A test asserts no suggested length appears.
- **Data:** session length.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen, settings.
- **Dependencies:** AMB-1900.
- **Acceptance:**
  - [ ] 5 to 120 minutes.
  - [ ] Choice kept.
  - [ ] Locale digits.
  - [ ] Never suggested.
- **Test plan:** unit (range), integration (start).
- **Sources:** our design.
- **Baseline:** `[ ]` length range unstated.
- **Arabic and RTL:** Digits follow the locale.

### AMB-8501 Changing the length during a session

- **Parent / sub-features:** child of AMB-8500, children AMB-8501.1 (not possible), AMB-8501.2 (next), AMB-8501.3 (limits)
- **What it does:** Keeps a running session's length fixed, since a moving target is not a session.
- **Rules and edge cases:**
  - 1. The length control is not offered while a session runs.
  - 2. A length changed after a session ends applies to the next session and never to a finished record.
  - 3. The record of a finished session keeps the length it ran with, even if the user changes the setting afterwards.
  - 4. The app never extends or shortens a running session.
  - 5. A test asserts no control during a session.
  - 6. A test asserts a finished record keeps its length.
  - 7. A test asserts no change to a running session.
- **Data:** session length, session record.
- **API and events:** none.
- **UI:** the session screen and record view.
- **Repo placement:** session screen.
- **Dependencies:** AMB-8500.
- **Acceptance:**
  - [ ] No control while running.
  - [ ] Next session only.
  - [ ] Finished records unchanged.
  - [ ] Never mid session.
- **Test plan:** unit (state), integration (session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a change mid session.
- **Arabic and RTL:** Not applicable.

### AMB-8502 A length and the breaks after it

- **Parent / sub-features:** child of AMB-8500, children AMB-8502.1 (break), AMB-8502.2 (no scaling), AMB-8502.3 (limits)
- **What it does:** Keeps a shorter session from producing a break longer than the work.
- **Rules and edge cases:**
  - 1. The break length is set by the user and is never worked out from the session length.
  - 2. A 5 minute session may carry a 10 minute break, and the app does not shorten it.
  - 3. Changing the session length never changes the break length.
  - 4. The app never scales a break to a session and never states a recommended break.
  - 5. A test asserts the break is unchanged by a session length change.
  - 6. A test asserts a long break with a short session is allowed.
  - 7. A test asserts no scaling path exists.
- **Data:** break length.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-8500.
- **Acceptance:**
  - [ ] Break set by the user.
  - [ ] Never shortened.
  - [ ] Unchanged by length changes.
  - [ ] No recommended break.
- **Test plan:** unit (settings), integration (session).
- **Sources:** our design.
- **Baseline:** `[ ]` break rule unstated.
- **Arabic and RTL:** Not applicable.

### AMB-8503 A length longer than the user expected

- **Parent / sub-features:** child of AMB-8500, children AMB-8503.1 (stated), AMB-8503.2 (end), AMB-8503.3 (limits)
- **What it does:** Keeps a long session from being a surprise, since 120 minutes is a big block of a day.
- **Rules and edge cases:**
  - 1. The start screen states the chosen length in minutes before the session starts.
  - 2. A session of an hour or more states its length in hours and minutes on the start screen.
  - 3. The app never starts a session of an hour or more without the length on screen.
  - 4. The app never warns that a length is long or asks the user to confirm it.
  - 5. A test asserts the length on the start screen.
  - 6. A test asserts the hours form past an hour.
  - 7. A test asserts no confirmation dialog.
- **Data:** session length.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-8500.
- **Acceptance:**
  - [ ] Length stated before start.
  - [ ] Hours form past an hour.
  - [ ] Never unstated.
  - [ ] No confirmation.
- **Test plan:** unit (format), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` start screen rule unstated.
- **Arabic and RTL:** Digits and units follow the locale.

### AMB-8504 What the length does not promise

- **Parent / sub-features:** child of AMB-8500, children AMB-8504.1 (no goal), AMB-8504.2 (wording), AMB-8504.3 (limits)
- **What it does:** Keeps the length from becoming a target the app measures a user against.
- **Rules and edge cases:**
  - 1. The app never sets a daily goal, a weekly target or a recommended length.
  - 2. No copy says a longer session is better, deeper or more productive.
  - 3. The app never compares a session with the user's earlier sessions.
  - 4. The help states the length range and that the choice is kept, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no goal field exists.
  - 7. A test asserts no comparison path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8500.
- **Acceptance:**
  - [ ] No goals.
  - [ ] No better or worse wording.
  - [ ] No comparisons.
  - [ ] Range stated.
- **Test plan:** copy review, unit (no field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
