# 08.118 Ambient focus: the session when the battery is low

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The repo's battery gate is `shouldAutoUnlockBattery` in `packages/core/src/focus-lock/battery.ts`, with `DEFAULT_BATTERY_UNLOCK_THRESHOLD` at 15 percent, and it applies to a locked session only. A session's end is AMB-5000 and the record is AMB-9100.

### AMB-11800 A session that runs while the battery is low

- **Parent / sub-features:** child of AMB-5000, children AMB-11800.1 (the session), AMB-11800.2 (the scene), AMB-11800.3 (limits)
- **What it does:** Keeps an ambient session running when the battery drops, and leaves the choice to the user.
- **Rules and edge cases:**
  - 1. A session keeps running at a low battery and the app never ends it for the battery.
  - 2. The app never stops a scene's sound for the battery and never lowers a volume for it.
  - 3. The app never shows a battery figure on the session screen.
  - 4. The app never asks the user to charge the phone and never shows a warning about the battery.
  - 5. The battery gate in `battery.ts` applies to a locked session and the app never applies it to an ambient one.
  - 6. A session that ends because the device shut down records what the clock gives, on the rule in AMB-11501.
  - 7. The app never saves battery by shortening a session's own time.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** timer.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Sound untouched.
  - [ ] No battery figure.
  - [ ] No warning.
  - [ ] Gate not applied here.
- **Test plan:** unit (session at 10 percent), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-lock/battery.ts` force-unlocks a locked session at `DEFAULT_BATTERY_UNLOCK_THRESHOLD` 15 percent at commit 37105ab, and no ambient rule reads the battery.
- **Arabic and RTL:** Direction independent.

### AMB-11801 A session ended by the device shutting down

- **Parent / sub-features:** child of AMB-11800, children AMB-11801.1 (the record), AMB-11801.2 (the words), AMB-11801.3 (limits)
- **What it does:** Keeps a session that the device killed from reading as a session the user ended.
- **Rules and edge cases:**
  - 1. A session cut off by the device records the length its start gives up to the last moment the app wrote, and the app never records more.
  - 2. The app never invents an end time for a session it did not see end.
  - 3. The record shows the session without a note about the device and the app never explains the cut.
  - 4. The app never marks the session as unfinished and never offers to resume it.
  - 5. A day's total counts the part that was recorded and the app never estimates the rest.
  - 6. The app never removes the session because it has no end.
  - 7. The app never counts sessions cut off by a device.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-11800.
- **Acceptance:**
  - [ ] Length from what was written.
  - [ ] No invented end.
  - [ ] No note.
  - [ ] Not marked unfinished.
  - [ ] No estimate.
- **Test plan:** unit (session with no end time), check a day's total.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session without an end at commit 37105ab.
- **Arabic and RTL:** The record follows the device's language.

### AMB-11802 A scene picked to spare the battery

- **Parent / sub-features:** child of AMB-11800, children AMB-11802.1 (the user's choice), AMB-11802.2 (the app's part), AMB-11802.3 (limits)
- **What it does:** Lets a user choose a lighter scene themselves, without the app choosing for them.
- **Rules and edge cases:**
  - 1. A user may choose the silent scene to spare the battery, on the rule in AMB-11600, and the app never does it for them.
  - 2. The app never switches a scene when the battery drops.
  - 3. The app never shows a scene as cheaper on battery and never ranks scenes by it.
  - 4. The app never tells a user that a scene uses more battery.
  - 5. A scene change made for the battery is a scene change like any other and the record shows the name the session ended with, on the rule in AMB-11602.
  - 6. The app never keeps the battery in mind when it starts a session.
  - 7. The app never asks whether to go silent when the battery is low.
- **Data:** scenes, sessions.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-11800.
- **Acceptance:**
  - [ ] User chooses.
  - [ ] No automatic switch.
  - [ ] No battery ranking.
  - [ ] No battery claim.
  - [ ] Record shows the final name.
- **Test plan:** unit (scene state at a low battery), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene rule reads the battery at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11803 A break at a low battery

- **Parent / sub-features:** child of AMB-11800, children AMB-11803.1 (the break), AMB-11803.2 (the sound), AMB-11803.3 (limits)
- **What it does:** Keeps a break whole when the battery is low, on the same rule as a session.
- **Rules and edge cases:**
  - 1. A break keeps running at a low battery and the app never cuts it short.
  - 2. A break's sound stays as it was chosen and the app never lowers it for the battery.
  - 3. The app never turns a break into a session at a low battery.
  - 4. A break that ends with the device shutting down records what was written, on the rule in AMB-11801.
  - 5. The app never shows a battery line on a break's screen.
  - 6. A break started by hand follows the rule in AMB-11200 and counts the same way.
  - 7. The app never asks the user to end a break for the battery.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** timer.
- **Dependencies:** AMB-11800.
- **Acceptance:**
  - [ ] Break keeps running.
  - [ ] Sound untouched.
  - [ ] Never becomes a session.
  - [ ] No battery line.
  - [ ] Nothing asked.
- **Test plan:** unit (break at a low battery).
- **Sources:** our design.
- **Baseline:** `[ ]` no break rule reads the battery at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11804 What a low battery never changes

- **Parent / sub-features:** child of AMB-11800, children AMB-11804.1 (no permission), AMB-11804.2 (no report), AMB-11804.3 (limits)
- **What it does:** Keeps the app from asking for battery permissions or reporting on the battery.
- **Rules and edge cases:**
  - 1. The app never asks for a permission to read the battery for a session.
  - 2. The app never counts how often a device ran low and never reports it.
  - 3. The app never shows a battery figure anywhere in the app.
  - 4. The app never sends the battery level with a session's record.
  - 5. The app never warns that a long session may outlast the battery.
  - 6. The app never keeps a session's own time differently at a low battery.
  - 7. The help states in one sentence that a session runs until the user ends it and the app never ends it for the battery.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11800.
- **Acceptance:**
  - [ ] No permission asked.
  - [ ] No counts.
  - [ ] No figure anywhere.
  - [ ] Nothing sent with a record.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the permission list.
- **Sources:** our design.
- **Baseline:** `[ ]` no battery figure is shown in the app at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
