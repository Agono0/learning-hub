# 08.101 Ambient focus: the first run

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts` and `apps/web/src/lib/speech.ts`. The scenes a user has are AMB-4000; the session itself is AMB-2000.

### AMB-10000 The first screen of the app

- **Parent / sub-features:** child of AMB-1000, children AMB-10000.1 (what it asks), AMB-10000.2 (what it does not ask), AMB-10000.3 (limits)
- **What it does:** Opens the app on a session the user can start, and asks for nothing before it.
- **Rules and edge cases:**
  - 1. The first screen offers one control to start a session and one to pick a scene, and the app asks for no account, no name and no goal.
  - 2. A session starts at the app's own length, which the first screen shows as words rather than a number field.
  - 3. The app never shows a tour, a carousel or a series of cards to press through.
  - 4. The app never asks for the microphone, a notice or a calendar at the first run.
  - 5. Where a user starts a session from the first screen, the app does not ask anything else before the session runs.
  - 6. The app keeps no record of a first run and never shows the first screen again after a session has run.
  - 7. The first screen draws in the device's mode and language, on the rules in DSG-9302 for mode.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** app shell.
- **Dependencies:** AMB-1000.
- **Acceptance:**
  - [ ] Start and scene on the first screen.
  - [ ] No account asked for.
  - [ ] No tour.
  - [ ] Nothing else asked before a session.
  - [ ] Never shown twice.
- **Test plan:** device check of a fresh install, then a session, then a reopen.
- **Sources:** our design.
- **Baseline:** `[ ]` the app opens on a session screen with its scene controls, and nothing in the repo holds a first run state.
- **Arabic and RTL:** The first screen follows the device's language and direction.

### AMB-10001 A first session that ends

- **Parent / sub-features:** child of AMB-10000, children AMB-10001.1 (the end), AMB-10001.2 (the record), AMB-10001.3 (limits)
- **What it does:** Lets a user's first session end as any session does, without a second set of screens.
- **Rules and edge cases:**
  - 1. A first session ends with the same chime and the same sentence as any session, on the rules in AMB-9200.
  - 2. The record after a first session shows one day and one session, with no guidance about what to do next.
  - 3. The app never asks a user to set a goal, a habit or a reminder after a first session.
  - 4. The app never offers a longer length after a first session, and the next session starts at the same length.
  - 5. The app never counts a first session separately and never marks the record as new.
  - 6. A first session stopped early leaves the record as empty as it was, on the rule in AMB-9303.
  - 7. The app never asks for a notice permission after a session, since it has none to ask for.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen, the record view.
- **Repo placement:** session state.
- **Dependencies:** AMB-10000.
- **Acceptance:**
  - [ ] Same end as any session.
  - [ ] One day, one session in the record.
  - [ ] Nothing asked afterwards.
  - [ ] Length unchanged.
  - [ ] No notice permission.
- **Test plan:** device check of a first session end and of one stopped early.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps a session's length and scene and has no first run notion.
- **Arabic and RTL:** The record follows the device's language.

### AMB-10002 A device with no sound

- **Parent / sub-features:** child of AMB-10000, children AMB-10002.1 (silent device), AMB-10002.2 (no speech), AMB-10002.3 (limits)
- **What it does:** Keeps the app usable on a device that will not play sound, without a wall of setup.
- **Rules and edge cases:**
  - 1. Where a device will not play sound, the app still starts a session and says nothing about the sound until the user asks for a scene.
  - 2. The app never blocks a session for want of sound and never shows a setup screen for it.
  - 3. Where the device has no speech, the end notice shows on screen, on the rule in AMB-9201.
  - 4. The app never asks the user to allow sound at the first run, since a session runs without it.
  - 5. A scene that will not play shows one line in the scene list, as AMB-9900 says of a missing sound.
  - 6. The app never changes a device setting and never asks the user to change one.
  - 7. The app keeps no record of a device's sound and sends nothing about it anywhere.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen, the scene list.
- **Repo placement:** app shell.
- **Dependencies:** AMB-10000.
- **Acceptance:**
  - [ ] Session runs without sound.
  - [ ] No setup screen.
  - [ ] End notice on screen.
  - [ ] No permission asked.
  - [ ] Device settings untouched.
- **Test plan:** device checks with sound off and with speech absent.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` builds a scene's sound and `apps/web/src/lib/speech.ts` exports `isSpeechAvailable()`, and no screen asks either at a first run.
- **Arabic and RTL:** The line is translated.

### AMB-10003 The app opened on a phone for the first time

- **Parent / sub-features:** child of AMB-10000, children AMB-10003.1 (the layout), AMB-10003.2 (the length control), AMB-10003.3 (limits)
- **What it does:** Keeps a phone's first screen to one column with the start control within reach.
- **Rules and edge cases:**
  - 1. The first screen on a phone holds the start control, the length and the scene in one column, with the start control nearest the thumb.
  - 2. The length is shown as words the user can press, and the app never opens a keyboard at a first run.
  - 3. The app never scrolls the first screen and never puts the scene list behind a second press.
  - 4. The app never asks the user to turn the phone or to open the app full screen.
  - 5. A small phone shows the same controls in the same order, with the scene list shorter rather than moved.
  - 6. The app never draws a banner about the app itself on the first screen.
  - 7. The start control is at least the size of a fingertip and never sits under the device's own bar.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen on a phone.
- **Repo placement:** app shell.
- **Dependencies:** AMB-10000.
- **Acceptance:**
  - [ ] One column.
  - [ ] Start nearest the thumb.
  - [ ] No keyboard at a first run.
  - [ ] No scrolling on the first screen.
  - [ ] No banner.
- **Test plan:** device check on a small phone and a large one.
- **Sources:** our design.
- **Baseline:** `[ ]` no first run state exists.
- **Arabic and RTL:** The column mirrors and the controls keep their order.

### AMB-10004 What the first run does not promise

- **Parent / sub-features:** child of AMB-10000, children AMB-10004.1 (no account), AMB-10004.2 (no sync), AMB-10004.3 (limits)
- **What it does:** Keeps the first run free of an account, a trial and a promise the app cannot keep.
- **Rules and edge cases:**
  - 1. The app asks for no account, no address and no payment at a first run and at any later point.
  - 2. The app never offers a trial, a plan or a limit that lifts with payment.
  - 3. No copy promises that a session will improve a user's focus, on the rule in AMB-9904.
  - 4. The app never syncs a first session to another device, since there is nothing to sync.
  - 5. The app never asks a user to invite another person at a first run.
  - 6. No copy calls the first screen a setup or a welcome, since it is the session screen.
  - 7. The help states in one sentence that the app opens on a session and needs nothing set up.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10000.
- **Acceptance:**
  - [ ] No account asked for.
  - [ ] No trial or plan.
  - [ ] No focus claim.
  - [ ] No sync.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no payment or account path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no first run state and no account path exist.
- **Arabic and RTL:** The sentence is translated.
