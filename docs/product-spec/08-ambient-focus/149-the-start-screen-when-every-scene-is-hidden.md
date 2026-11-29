# 08.149 Ambient focus: the start screen when every scene is hidden

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user hides is AMB-14100 and the start screen is AMB-12700. Scenes come from `packages/core/src/focus-soundscape.ts`.

### AMB-14900 Every scene hidden

- **Parent / sub-features:** child of AMB-12700, children AMB-14900.1 (the screen), AMB-14900.2 (the session), AMB-14900.3 (limits)
- **What it does:** Lets a user start a session in silence when they have hidden every scene, without the app forcing one back.
- **Rules and edge cases:**
  - 1. The start screen with every scene hidden offers a silent session and the app never shows a scene the user hid, on the rule in AMB-14100.
  - 2. The app never unhides a scene to have something to play.
  - 3. The app never shows a line saying no scene is available.
  - 4. A session started from that screen runs in silence and counts its minutes like any other.
  - 5. The app never picks a scene from the catalog on its own.
  - 6. The app keeps the control that shows the hidden scenes, on the rule in AMB-14102.
  - 7. The app never shows a line about silence.
- **Data:** scene_prefs.hidden read for the screen.
- **API and events:** none.
- **UI:** the start screen; states: every scene hidden, silent session.
- **Repo placement:** core focus module `packages/core/src/focus-soundscape.ts`, web component `apps/web/src/components/SoundscapeBar.tsx`.
- **Dependencies:** AMB-14100, AMB-12700, AMB-14102.
- **Acceptance:**
  - [ ] Silent session offered.
  - [ ] No hidden scene shown.
  - [ ] No scene unhidden.
  - [ ] Minutes counted.
  - [ ] No line shown.
- **Test plan:** unit (start screen with every scene hidden), manual script (hide every scene, start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` lists scenes at commit 37105ab and carries no rule for every scene being hidden.
- **Arabic and RTL:** Direction independent.

### AMB-14901 A silent session and its record

- **Parent / sub-features:** child of AMB-14900, children AMB-14901.1 (the record), AMB-14901.2 (the words), AMB-14901.3 (limits)
- **What it does:** Keeps a silent session's record honest, with no scene name invented for it.
- **Rules and edge cases:**
  - 1. A silent session's record says it had no scene and the app never writes a scene name for it.
  - 2. The app never counts a silent session under a scene's minutes, on the rule in AMB-14400.
  - 3. The app never shows a blank space where a scene name goes.
  - 4. A silent session counts in a week's total like any other, on the rule in AMB-13700.
  - 5. The app never shows a line about a silent session in the record.
  - 6. The app never changes a silent session's record when the user unhides a scene later.
  - 7. The app never treats a silent session as a break, on the rule in AMB-12400.
- **Data:** sessions.scene_id null for a silent session, migration 040.
- **API and events:** emits `focus.session.ended`.
- **UI:** the record; states: silent session, session with a scene.
- **Repo placement:** core focus module, db repo for sessions (path unknown).
- **Dependencies:** AMB-14900, AMB-14400, AMB-13700.
- **Acceptance:**
  - [ ] No scene name written.
  - [ ] Not under a scene's minutes.
  - [ ] No blank gap.
  - [ ] In the week's total.
  - [ ] No line shown.
- **Test plan:** unit (record with no scene), manual script (run a silent session, read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a session with no scene exists at commit 37105ab.
- **Arabic and RTL:** The record's words for a silent session are translated and follow the page's direction.

### AMB-14902 A user who unhides one scene

- **Parent / sub-features:** child of AMB-14900, children AMB-14902.1 (the scene), AMB-14902.2 (the start), AMB-14902.3 (limits)
- **What it does:** Puts a scene back on the start screen when the user unhides one, without starting it.
- **Rules and edge cases:**
  - 1. A scene the user unhides appears on the start screen at once and the app never starts it.
  - 2. The app never makes the unhidden scene the default and never marks it as chosen.
  - 3. The app keeps the silent option on the screen beside the scene and the app never removes it.
  - 4. The app never shows a line about a scene coming back.
  - 5. A user who starts a session after unhiding gets the scene only if they pick it.
  - 6. The app never changes a past session's record when a scene comes back.
  - 7. The app keeps the scene's place in the list's order, on the rule in AMB-13300.
- **Data:** scene_prefs.hidden cleared for the scene.
- **API and events:** PATCH `/api/focus/scenes/:id`.
- **UI:** the start screen; states: silent only, silent and one scene.
- **Repo placement:** core focus module, web component `apps/web/src/components/SoundscapeBar.tsx`.
- **Dependencies:** AMB-14900, AMB-14102, AMB-13300.
- **Acceptance:**
  - [ ] Scene appears at once.
  - [ ] Not started.
  - [ ] Silent option kept.
  - [ ] Picked by the user only.
  - [ ] Place in order kept.
- **Test plan:** UI (unhide a scene), manual script (unhide one scene, start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for every scene hidden exists at commit 37105ab.
- **Arabic and RTL:** The scene's name follows the page's direction.

### AMB-14903 Every scene hidden on one device

- **Parent / sub-features:** child of AMB-14900, children AMB-14903.1 (the state), AMB-14903.2 (the words), AMB-14903.3 (limits)
- **What it does:** Keeps the start screen the same when the user hid every scene on another device.
- **Rules and edge cases:**
  - 1. A user who hid every scene on one device sees the silent start screen on the other, on the rule in AMB-14103.
  - 2. The app never keeps a scene visible on one device because it was visible there before.
  - 3. The app never shows a line about another device.
  - 4. A hide made while offline reaches the other device when the first is back online.
  - 5. The app never restores a scene on one device when the other unhides it, unless the user does so.
  - 6. The app never shows a different start screen on each device.
  - 7. The app never counts the devices a user runs.
- **Data:** scene_prefs.hidden with the last write time.
- **API and events:** PATCH `/api/focus/scenes/:id`; the last write wins.
- **UI:** the start screen; states: silent on both, waiting to send.
- **Repo placement:** core focus module, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-14900, AMB-14103.
- **Acceptance:**
  - [ ] Silent screen on both.
  - [ ] No stale visible scene.
  - [ ] No line about devices.
  - [ ] Offline hide sent later.
  - [ ] Same screen on both.
- **Test plan:** unit (last write wins), manual script (hide every scene on one device, open the other).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for every scene hidden exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14904 What a silent start never does

- **Parent / sub-features:** child of AMB-14900, children AMB-14904.1 (no push), AMB-14904.2 (no report), AMB-14904.3 (limits)
- **What it does:** Keeps a silent session a choice and never a problem the app tries to fix.
- **Rules and edge cases:**
  - 1. The app never asks the user to pick a scene and never shows a prompt about sound.
  - 2. The app never plays a chime in a silent session and never plays one at its end, on the rule in AMB-11200.
  - 3. The app never reports that a user runs silent sessions.
  - 4. The app never tells another person about a silent session.
  - 5. The app never counts silent sessions in anything the user sees.
  - 6. The app never changes the catalog because a user hid every scene.
  - 7. The help states in one sentence that a session can run in silence.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14900, AMB-11200.
- **Acceptance:**
  - [ ] No prompt about sound.
  - [ ] No chime.
  - [ ] Nothing reported.
  - [ ] Nothing counted.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no notification path reads the hidden state, manual script (run a silent session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a silent session exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
