# 08.81 Ambient focus: what the timer shows

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from the session record code and `SoundscapeBar.tsx`. Everything below is our design unless a Sources line says otherwise. Session length is AMB-1900s and the in app indicator is AMB-1303; this covers the numbers on screen.

### AMB-7900 The time left

- **Parent / sub-features:** child of AMB-1900, children AMB-7900.1 (display), AMB-7900.2 (update), AMB-7900.3 (limits)
- **What it does:** Shows how much of the session is left, since that is the one number a user looks for.
- **Rules and edge cases:**
  - 1. The session screen shows the minutes and seconds left, and it shows nothing else as a large number.
  - 2. The display updates once a second and never more often.
  - 3. The display counts down from the length the user set and never counts up.
  - 4. The app shows no percentage, no ring and no bar for the session's progress.
  - 5. A test asserts the display counts down.
  - 6. A test asserts one update per second.
  - 7. A test asserts no percentage or ring is rendered.
- **Data:** elapsed count.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-1900.
- **Acceptance:**
  - [ ] Minutes and seconds.
  - [ ] One update per second.
  - [ ] Counts down.
  - [ ] No ring or percentage.
- **Test plan:** unit (update rate), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` timer display rules unstated.
- **Arabic and RTL:** Digits use the locale; the display mirrors.

### AMB-7901 How the numbers are written

- **Parent / sub-features:** child of AMB-7900, children AMB-7901.1 (digits), AMB-7901.2 (hours), AMB-7901.3 (limits)
- **What it does:** Keeps the numbers readable in the user's own script and for long sessions.
- **Rules and edge cases:**
  - 1. Digits follow the user's locale, and the display never mixes two digit systems.
  - 2. A session shorter than an hour shows minutes and seconds, and one longer shows hours, minutes and seconds.
  - 3. The separator between the parts is a colon in every locale, and it is not mirrored.
  - 4. The display never shows a leading zero on the hours part when there are no hours.
  - 5. A test asserts one digit system at a time.
  - 6. A test asserts the hour form appears only past an hour.
  - 7. A test asserts the colon is not mirrored.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-7900.
- **Acceptance:**
  - [ ] Locale digits.
  - [ ] Hour form past an hour.
  - [ ] Colon unmirrored.
  - [ ] No stray leading zero.
- **Test plan:** unit (format), visual check in both directions.
- **Sources:** our design.
- **Baseline:** `[ ]` format rules unstated.
- **Arabic and RTL:** Digits and separator follow the rules above.

### AMB-7902 The last minute

- **Parent / sub-features:** child of AMB-7900, children AMB-7902.1 (change), AMB-7902.2 (no sound), AMB-7902.3 (limits)
- **What it does:** Keeps the end of a session from arriving as a surprise, without a countdown show.
- **Rules and edge cases:**
  - 1. In the last minute the display stays the same size and colour, and only the numbers change.
  - 2. No sound, no vibration and no colour change marks the last minute.
  - 3. The app never counts the last ten seconds out loud or in words.
  - 4. The display never flashes, pulses or animates as the session ends.
  - 5. A test asserts no sound or vibration in the last minute.
  - 6. A test asserts no animation exists.
  - 7. A test asserts the size and colour are unchanged.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-7900.
- **Acceptance:**
  - [ ] Same look.
  - [ ] Silent.
  - [ ] No spoken countdown.
  - [ ] No animation.
- **Test plan:** unit (last minute), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no last minute rule.
- **Arabic and RTL:** Not applicable.

### AMB-7903 Hiding the timer

- **Parent / sub-features:** child of AMB-7900, children AMB-7903.1 (hide), AMB-7903.2 (record), AMB-7903.3 (limits)
- **What it does:** Lets a user turn the numbers off, since watching a clock is not the point of a focus session.
- **Rules and edge cases:**
  - 1. A setting hides the timer for a session, and the session runs and records as usual.
  - 2. With the timer hidden the app shows nothing in its place, and no progress mark appears.
  - 3. The setting is remembered for later sessions and can be turned back on at any time.
  - 4. Hiding the timer never changes a session's length and never pauses it.
  - 5. A test asserts a session records with the timer hidden.
  - 6. A test asserts nothing replaces the timer.
  - 7. A test asserts the setting is remembered.
- **Data:** display setting.
- **API and events:** none.
- **UI:** the session screen and settings.
- **Repo placement:** session screen, settings.
- **Dependencies:** AMB-7900.
- **Acceptance:**
  - [ ] Hideable.
  - [ ] Nothing in its place.
  - [ ] Remembered.
  - [ ] Length unchanged.
- **Test plan:** unit (setting), integration (record).
- **Sources:** our design.
- **Baseline:** `[ ]` no hide setting.
- **Arabic and RTL:** Not applicable.

### AMB-7904 What the timer does not do

- **Parent / sub-features:** child of AMB-7900, children AMB-7904.1 (no target), AMB-7904.2 (wording), AMB-7904.3 (limits)
- **What it does:** Keeps the timer from becoming a scoreboard.
- **Rules and edge cases:**
  - 1. The timer never shows a daily total, a streak, a best session or a goal.
  - 2. The timer never states that a user is ahead, behind or on track.
  - 3. No copy calls the timer a countdown to success or a productivity clock.
  - 4. The help states that the timer counts down the session the user set, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no total or streak field is rendered.
  - 7. A test asserts no goal wording exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-7900.
- **Acceptance:**
  - [ ] No totals.
  - [ ] No streaks.
  - [ ] No on track wording.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
