# 08.79 Ambient focus: the battery runs low during a session

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from `apps/web/../packages/core/src/focus-lock/battery.ts` and the session record code. Everything below is our design unless a Sources line says otherwise. The battery reading is AMB-1900s and the record is AMB-2000s; this covers a session that may be cut short.

### AMB-7700 A battery that is running down

- **Parent / sub-features:** child of AMB-1900, children AMB-7700.1 (reading), AMB-7700.2 (message), AMB-7700.3 (limits)
- **What it does:** Tells a user their session may end soon, once, since a session that dies silently looks like a fault.
- **Rules and edge cases:**
  - 1. At 15 percent the app shows one line stating the battery is low and that the session may end.
  - 2. The line appears once per session and never repeats at a lower level.
  - 3. The line carries no sound and no vibration, and it is not a system notification.
  - 4. The app never ends a session because of a battery reading.
  - 5. A test asserts one line per session at the threshold.
  - 6. A test asserts no repeat at a lower level.
  - 7. A test asserts the session keeps running.
- **Data:** battery reading.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code, battery.
- **Dependencies:** AMB-1900.
- **Acceptance:**
  - [ ] One line at 15 percent.
  - [ ] No repeat.
  - [ ] Silent.
  - [ ] Never ends the session.
- **Test plan:** unit (threshold), integration (battery drop).
- **Sources:** our design.
- **Baseline:** `[ ]` battery module exists for focus lock, no session line.
- **Arabic and RTL:** The line uses locale digits.

### AMB-7701 A device that shuts down mid session

- **Parent / sub-features:** child of AMB-7700, children AMB-7701.1 (record), AMB-7701.2 (reason), AMB-7701.3 (limits)
- **What it does:** Uses the interrupted session rule rather than inventing a battery specific one.
- **Rules and edge cases:**
  - 1. A session cut off by a shutdown is closed on the next start with the minutes marked before it (AMB-7400 rule 1).
  - 2. The record states the session ended when the app closed unexpectedly and does not blame the battery, since the app cannot know why.
  - 3. The minutes kept are the whole minutes marked and no more.
  - 4. The app never guesses how long the device kept running after the last mark.
  - 5. A test asserts the record closes with the marked minutes.
  - 6. A test asserts no battery blame string appears.
  - 7. A test asserts no guessed minutes.
- **Data:** session record.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-7700, AMB-7400.
- **Acceptance:**
  - [ ] Closed on next start.
  - [ ] No battery blame.
  - [ ] Marked minutes only.
  - [ ] No guesses.
- **Test plan:** integration (shutdown), unit (record).
- **Sources:** our design.
- **Baseline:** `[ ]` no battery specific rule.
- **Arabic and RTL:** Not applicable.

### AMB-7702 Starting a session on a low battery

- **Parent / sub-features:** child of AMB-7700, children AMB-7702.1 (allowed), AMB-7702.2 (no block), AMB-7702.3 (limits)
- **What it does:** Lets a user start anyway, since a low battery is their call and not the app's.
- **Rules and edge cases:**
  - 1. A session starts normally on a low battery, with the same line as any other session.
  - 2. The app never refuses a start because of a battery reading and never offers a shorter session in its place.
  - 3. The line never asks the user to charge the device first.
  - 4. The app never changes the session's length because of a battery reading.
  - 5. A test asserts a start on a low battery.
  - 6. A test asserts no refusal path exists.
  - 7. A test asserts the length is unchanged.
- **Data:** battery reading, session length.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code.
- **Dependencies:** AMB-7700.
- **Acceptance:**
  - [ ] Starts anyway.
  - [ ] No refusal.
  - [ ] No charge ask.
  - [ ] Length unchanged.
- **Test plan:** unit (start), integration (low battery).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for starting low.
- **Arabic and RTL:** Not applicable.

### AMB-7703 A device that charges during a session

- **Parent / sub-features:** child of AMB-7700, children AMB-7703.1 (line), AMB-7703.2 (repeat), AMB-7703.3 (limits)
- **What it does:** Keeps a charged device from producing a second message.
- **Rules and edge cases:**
  - 1. Where the device is charged above the threshold during a session, the app shows no message about it.
  - 2. The low battery line already shown is not withdrawn, and no follow up says the battery is fine.
  - 3. A session that later drops below the threshold again shows no second line, since the line is once per session.
  - 4. The app never shows a battery percentage anywhere in the session screen.
  - 5. A test asserts no message on charging.
  - 6. A test asserts no second line.
  - 7. A test asserts no percentage is rendered.
- **Data:** battery reading.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code.
- **Dependencies:** AMB-7700.
- **Acceptance:**
  - [ ] Silent on charge.
  - [ ] No follow up.
  - [ ] No second line.
  - [ ] No percentage shown.
- **Test plan:** unit (charge), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for charging.
- **Arabic and RTL:** Not applicable.

### AMB-7704 What a battery reading does not do

- **Parent / sub-features:** child of AMB-7700, children AMB-7704.1 (no advice), AMB-7704.2 (wording), AMB-7704.3 (limits)
- **What it does:** Keeps the app from advising a user about their device.
- **Rules and edge cases:**
  - 1. No copy tells a user to charge, to save power or to close other apps.
  - 2. No copy warns that the device is hot, throttled or unhealthy.
  - 3. The app never reads a battery level outside a session, and no reading is stored.
  - 4. The help states that a session runs whatever the battery level, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no advice string exists.
  - 7. A test asserts no reading is stored.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-7700.
- **Acceptance:**
  - [ ] No charging advice.
  - [ ] No device health warning.
  - [ ] No reading stored.
  - [ ] Runs regardless, stated.
- **Test plan:** copy review, unit (no store).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
