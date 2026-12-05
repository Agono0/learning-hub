# 08.334 Ambient focus: a session while the battery is nearly empty

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user hears with the screen off is AMB-32100, a session the app picks up after a forced close is AMB-32400, and the focus timer lives in `packages/core/src/focus-timer.ts`.

### AMB-33400 A session while the battery is nearly empty

- **Parent / sub-features:** child of AMB-32100, children AMB-33400.1 (the low battery), AMB-33400.2 (the user), AMB-33400.3 (limits)
- **What it does:** Says plainly when a session runs on a nearly empty battery, and never changes the user's own settings to save power.
- **Rules and edge cases:**
  - 1. A session on a nearly empty battery says so in one plain line, on the rule in AMB-32100.
  - 2. The app never changes the user's own settings to save power, on the rule in AMB-33404.
  - 3. A user who sees the line sees how much time the battery has left, on the rule in AMB-33400.
  - 4. The app never turns a sound off to save power without the user's yes, on the rule in AMB-33400.
  - 5. A user who carries on sees the session's own time run, on the rule in AMB-33402.
  - 6. The app never counts a low battery as a stopped session, on the rule in AMB-33404.
  - 7. A user who plugs the device in sees the line go, on the rule in AMB-33401.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: low battery.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Settings kept.
  - [ ] Battery time shown.
  - [ ] Nothing turned off.
  - [ ] Line goes on charge.
- **Test plan:** unit (battery path), manual script (run a session on a nearly empty battery).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs a session's own timer at commit 37105ab and no rule covers a nearly empty battery.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33401 A device that turns itself off mid session

- **Parent / sub-features:** child of AMB-33400, children AMB-33401.1 (the power off), AMB-33401.2 (the user), AMB-33401.3 (limits)
- **What it does:** Picks the session up when the device comes back after a power off, and never counts the dark time as focus.
- **Rules and edge cases:**
  - 1. A session comes back after the device turned itself off, on the rule in AMB-32100.
  - 2. The app never counts the time the device was off as focus, on the rule in AMB-33404.
  - 3. A user who turns the device on sees one plain line that the session came back, on the rule in AMB-33401.
  - 4. The app never restarts a session the user had ended before the power off, on the rule in AMB-33401.
  - 5. A user who carries on sees the timer where it stood, on the rule in AMB-33400.
  - 6. The app never counts a power off as a finished session, on the rule in AMB-33404.
  - 7. A user who ends it sees the time before the power off kept, on the rule in AMB-33401.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: back after power off.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-33400.
- **Acceptance:**
  - [ ] Session picked up.
  - [ ] Dark time not counted.
  - [ ] Line shown.
  - [ ] Ended sessions stay ended.
  - [ ] Time kept.
- **Test plan:** unit (power off path), manual script (let the device die mid session and charge it).
- **Sources:** our design.
- **Baseline:** no rule covers a device that turns itself off mid session at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33402 A session the user starts with very little battery left

- **Parent / sub-features:** child of AMB-33400, children AMB-33402.1 (the start), AMB-33402.2 (the user), AMB-33402.3 (limits)
- **What it does:** Lets a user start a session with very little battery and tells them plainly it may not reach the end.
- **Rules and edge cases:**
  - 1. A user starts a session with very little battery, on the rule in AMB-32100.
  - 2. The app never stops a user starting a session for the battery, on the rule in AMB-33404.
  - 3. A user who starts it sees one plain line that it may not reach the end, on the rule in AMB-33402.
  - 4. The app never changes the session's own length for the battery, on the rule in AMB-33402.
  - 5. A user who reaches the end hears the sound as usual, on the rule in AMB-33400.
  - 6. The app never counts a session that stopped for power as finished, on the rule in AMB-33404.
  - 7. A user who starts a shorter session sees the same line, on the rule in AMB-33402.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: little battery.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-33400.
- **Acceptance:**
  - [ ] Start allowed.
  - [ ] Nothing blocked.
  - [ ] Line shown.
  - [ ] Length kept.
  - [ ] Reaching the end works.
- **Test plan:** unit (start path), manual script (start a session at the lowest battery level).
- **Sources:** our design.
- **Baseline:** no rule covers a session started with very little battery at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33403 A sound the user turns off to save battery

- **Parent / sub-features:** child of AMB-33400, children AMB-33403.1 (the saving), AMB-33403.2 (the user), AMB-33403.3 (limits)
- **What it does:** Lets a user keep the session's own timer while turning the sound off to save battery, and never turns the timer off too.
- **Rules and edge cases:**
  - 1. A user turns the sound off and keeps the timer, on the rule in AMB-32100.
  - 2. The app never turns the timer off when the user saves battery, on the rule in AMB-33404.
  - 3. A user who saves battery sees one plain line that the timer still runs, on the rule in AMB-33403.
  - 4. The app never changes the user's own sound choice for the saving, on the rule in AMB-33403.
  - 5. A user who looks sees the timer where it stood, on the rule in AMB-33400.
  - 6. The app never counts a silent session as a stopped one, on the rule in AMB-33404.
  - 7. A user who turns the sound back on hears it join, on the rule in AMB-33403.
- **Data:** the session's own time and sound.
- **API and events:** none.
- **UI:** the session; states: saving battery.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-33400.
- **Acceptance:**
  - [ ] Sound off, timer on.
  - [ ] Timer kept.
  - [ ] Line shown.
  - [ ] Sound choice kept.
  - [ ] Sound back on works.
- **Test plan:** unit (saving path), manual script (turn the sound off mid session and let it run).
- **Sources:** our design.
- **Baseline:** no rule covers turning a sound off to save battery at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33404 What a low battery never changes

- **Parent / sub-features:** child of AMB-33400, children AMB-33404.1 (the limits), AMB-33404.2 (the user), AMB-33404.3 (limits)
- **What it does:** Keeps a low battery a fact about the device, and never a change to the user's settings, sounds or history.
- **Rules and edge cases:**
  - 1. A low battery never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 2. A low battery never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A low battery never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 4. A low battery never changes the user's own session history, on the rule in AMB-33404.
  - 5. A low battery never changes another person's own session, on the rule in AMB-33404.
  - 6. A low battery never changes the device's own power settings, on the rule in AMB-33404.
  - 7. A low battery never changes what the app stores about the user's own time, on the rule in AMB-33404.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any low battery.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-33400.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] Volume kept.
  - [ ] History kept.
  - [ ] Power settings kept.
- **Test plan:** unit (no stored change), manual script (run a session on low battery and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a low battery never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
