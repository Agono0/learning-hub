# 08.41 Ambient focus: accessibility of scenes and sound

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `apps/web/src/lib/speech.ts` and `SoundscapeBar.tsx`. Everything below is our design unless a Sources line says otherwise.

### AMB-3900 A scene with no visuals

- **Parent / sub-features:** child of AMB-1000, children AMB-3900.1 (mode), AMB-3900.2 (behaviour), AMB-3900.3 (limits)
- **What it does:** Runs a scene's sound with no animation at all, for a user who cannot or does not want moving visuals.
- **Rules and edge cases:**
  - 1. A setting turns off all scene visuals and keeps the sound, and it applies across scenes.
  - 2. With visuals off the session screen shows a still, static layout with the timer and nothing that moves.
  - 3. The setting is respected by every scene, including scenes whose pack declares movement (AMB-3303).
  - 4. Turning visuals off does not reduce sound quality or stop the soundscape.
  - 5. The setting is separate from the system's reduce motion preference, and either one turning visuals off is enough.
  - 6. The choice is remembered per device.
  - 7. A test asserts no animated element renders while the setting is on.
- **Data:** visuals setting.
- **API and events:** none.
- **UI:** a toggle in focus settings.
- **Repo placement:** focus session, settings.
- **Dependencies:** AMB-1000.
- **Acceptance:**
  - [ ] Visuals off keeps sound.
  - [ ] Static layout, nothing moving.
  - [ ] Every scene respects it.
  - [ ] System reduce motion also respected.
- **Test plan:** unit (render check), visual check with the setting on.
- **Sources:** our design.
- **Baseline:** `[ ]` no visuals off setting.
- **Arabic and RTL:** The toggle and labels are translated; static layout mirrors.

### AMB-3901 Reading a scene without seeing it

- **Parent / sub-features:** child of AMB-3900, children AMB-3901.1 (description), AMB-3901.2 (announcement), AMB-3901.3 (limits)
- **What it does:** Gives every scene a short written description, so a screen reader user knows what a scene looks like before choosing it.
- **Rules and edge cases:**
  - 1. Every scene has a description of at most 200 characters, written by its author and checked at submission (AMB-3301).
  - 2. The description names what moves, what colours dominate and whether there is any flashing.
  - 3. The description is read by the screen reader when a scene is focused in the list, not only on its details page.
  - 4. A scene with no description is refused at submission, and a bundled scene without one gets a written description before release.
  - 5. The description is never generated from the scene's name.
  - 6. Descriptions are shown as text on the details page too, so they are useful to everyone.
  - 7. A test asserts every scene in the catalog has a non empty description.
- **Data:** scene description field.
- **API and events:** none.
- **UI:** descriptions in the list and on details.
- **Repo placement:** scene catalog, moderation checks.
- **Dependencies:** AMB-3900.
- **Acceptance:**
  - [ ] Every scene has a description, 200 characters max.
  - [ ] Movement, colours and flashing stated.
  - [ ] Read on focus in the list.
  - [ ] Missing description refused.
- **Test plan:** unit (catalog completeness), manual screen reader pass.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene descriptions.
- **Arabic and RTL:** Descriptions are written per language by the author; a missing translation falls back to the author's language with a marker.

### AMB-3902 Flashing and sudden sound limits

- **Parent / sub-features:** child of AMB-3900, children AMB-3902.1 (flashing), AMB-3902.2 (sudden sound), AMB-3902.3 (limits)
- **What it does:** Caps the two things that can make an ambient scene unpleasant or harmful for some users.
- **Rules and edge cases:**
  - 1. No scene may flash more than three times per second, and the check refuses a pack that does.
  - 2. A scene's description states whether it flashes at all, and a scene that flashes is marked in the list.
  - 3. No sound may start above the current volume without a fade of at least 300 milliseconds.
  - 4. A sudden sound is refused at submission, and a check runs on every update (AMB-3802 rule 3).
  - 5. A user setting caps peak volume, and it applies to every scene and sound pack.
  - 6. The peak volume cap is respected by scene transitions and by the session start chime.
  - 7. A test asserts a pack with a flash rate above three per second is refused.
- **Data:** flash rate, fade times, peak cap.
- **API and events:** none.
- **UI:** a flashing marker in the list and a peak volume setting.
- **Repo placement:** audio engine, moderation checks, settings.
- **Dependencies:** AMB-3900, AMB-3303.
- **Acceptance:**
  - [ ] Three per second flash cap, enforced.
  - [ ] Flashing marked in the list.
  - [ ] 300 millisecond fade minimum.
  - [ ] Peak volume cap applies everywhere.
- **Test plan:** unit (flash refusal, fade check), manual audio check at the cap.
- **Sources:** our design.
- **Baseline:** `[ ]` no flashing or sudden sound limits.
- **Arabic and RTL:** Labels translated; numbers use locale digits.

### AMB-3903 Controlling a session without touch

- **Parent / sub-features:** child of AMB-3900, children AMB-3903.1 (keyboard), AMB-3903.2 (screen reader), AMB-3903.3 (limits)
- **What it does:** Makes starting, pausing and ending a session possible with a keyboard and a screen reader, since a focus session is a thing people start many times a day.
- **Rules and edge cases:**
  - 1. Start, pause, resume and end each have a keyboard shortcut, listed in the shortcut help (DSG-3300).
  - 2. Every control is reachable in a sensible tab order and has a label a screen reader reads as its action.
  - 3. The timer's remaining time is announced on request, not on every tick.
  - 4. Pausing and resuming announce the new state once, without interrupting the soundscape.
  - 5. The session end summary is reachable by keyboard and its figures are read as text, not only drawn.
  - 6. Focus is never trapped in the session screen, and ending a session returns focus to the control that started it.
  - 7. A test asserts every session control has an accessible name and a shortcut.
- **Data:** shortcut bindings, labels.
- **API and events:** none.
- **UI:** session controls with labels and shortcuts.
- **Repo placement:** focus session, shortcuts.
- **Dependencies:** AMB-3900.
- **Acceptance:**
  - [ ] Four controls with shortcuts.
  - [ ] Remaining time on request only.
  - [ ] Summary readable as text.
  - [ ] Focus returns after ending.
- **Test plan:** manual keyboard pass, manual screen reader pass, unit (label check).
- **Sources:** our design.
- **Baseline:** `[ ]` no keyboard or screen reader path documented.
- **Arabic and RTL:** Labels translated; shortcut keys stay Latin.

### AMB-3904 Sound cues that are not only sound

- **Parent / sub-features:** child of AMB-3900, children AMB-3904.1 (cues), AMB-3904.2 (alternatives), AMB-3904.3 (limits)
- **What it does:** Makes sure nothing important in a session is communicated by sound alone, for a user with sound off or a hearing loss.
- **Rules and edge cases:**
  - 1. The three cues that matter are: session start, the halfway point and session end, and each has a visual counterpart.
  - 2. The visual counterpart is a short change on the still layout, not a moving animation when visuals are off (AMB-3900).
  - 3. A user can turn sound cues off entirely and keep the visual ones.
  - 4. No cue is delivered by haptics alone either, since a device may have no haptics.
  - 5. The session end summary appears visually regardless of any cue setting.
  - 6. Cue settings are per device and separate from the soundscape volume.
  - 7. A test asserts each of the three cues renders a visual change when sound cues are off.
- **Data:** cue settings.
- **API and events:** none.
- **UI:** a cues section in focus settings.
- **Repo placement:** focus session, settings.
- **Dependencies:** AMB-3900.
- **Acceptance:**
  - [ ] Three cues, each with a visual counterpart.
  - [ ] Sound cues can be off.
  - [ ] Nothing depends on haptics alone.
  - [ ] Summary always visual.
- **Test plan:** unit (cue render test), manual pass with sound off.
- **Sources:** our design.
- **Baseline:** `[ ]` cues are sound only.
- **Arabic and RTL:** Labels translated; the visual counterpart mirrors.

### AMB-3905 What accessibility here does not promise

- **Parent / sub-features:** child of AMB-3900, children AMB-3905.1 (no conformance claim), AMB-3905.2 (limits), AMB-3905.3 (reporting)
- **What it does:** Keeps the app from claiming a standard it has not been tested against, and gives a user a route to report a barrier.
- **Rules and edge cases:**
  - 1. No copy claims conformance with any accessibility standard or level.
  - 2. No copy says the app is fully accessible or usable by everyone.
  - 3. The help page states what is supported today: visuals off, scene descriptions, keyboard session control, visual cues.
  - 4. A user can report an accessibility barrier from the help form, and the report is treated as a defect rather than a feature request.
  - 5. The report asks what the user was doing and what happened, and nothing about their condition.
  - 6. No copy offers a separate accessible mode or a simplified version of the product.
  - 7. A test asserts no user facing string names a standard or a conformance level.
- **Data:** statement text, barrier reports.
- **API and events:** none.
- **UI:** a support section in help and a report form.
- **Repo placement:** strings, support.
- **Dependencies:** AMB-3900.
- **Acceptance:**
  - [ ] No conformance claim.
  - [ ] Four supported items listed.
  - [ ] Barrier reports treated as defects.
  - [ ] No separate accessible mode offered.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The statement is translated with the same limits.
