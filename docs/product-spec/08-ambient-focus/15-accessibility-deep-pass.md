# 08.15 Ambient focus: accessibility pass

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/audio-safety.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/components/ambient/SceneAudioControl.tsx`, `apps/web/src/lib/audio-engine.ts` and `apps/web/src/lib/speech.ts` (existing speech helpers). Everything below is our design unless a Sources line says otherwise.

### AMB-1500 Screen reader model for the ambient screen

- **Parent / sub-features:** child of AMB-600, children AMB-1500.1 (landmarks), AMB-1500.2 (live regions), AMB-1500.3 (verbosity)
- **What it does:** The ambient screen has a defined reading order and announces state changes politely, so a screen reader user knows the time remaining without being interrupted constantly.
- **Rules and edge cases:**
  - 1. Landmarks: a main region with the timer, a region for the current task, a region for the soundscape controls and a region for the exit control.
  - 2. The timer is a `timer` role element updated at most once per minute for the announcement, while the visual countdown runs per second.
  - 3. State changes (start, pause, resume, end, break) announce politely, and only one announcement is queued at a time so a burst collapses.
  - 4. The remaining time is available on demand by focusing the timer, which reads hours, minutes and seconds in words.
  - 5. Decorative backgrounds and gradients are hidden from the accessibility tree.
  - 6. The soundscape bar reads as a set of controls with the current soundscape name and volume, not as a list of unlabeled sliders.
  - 7. No announcement ever includes the task text unless the user turned on reading the task.
- **Data:** none new.
- **API and events:** none.
- **UI:** landmark structure and live regions.
- **Repo placement:** ambient screen component.
- **Dependencies:** AMB-600, AMB-1303.
- **Acceptance:**
  - [ ] Four landmarks present.
  - [ ] Timer announces at most once a minute.
  - [ ] Burst announcements collapse.
  - [ ] Task text not announced by default.
- **Test plan:** a11y (VoiceOver and TalkBack style checks with the platform reader), UI (state change burst).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/src/lib/speech.ts` exists for speech output; the screen reader model is not defined.
- **Arabic and RTL:** Time is read in the locale language with locale digits spoken correctly; announcements never mix languages mid sentence.

### AMB-1501 Single switch and keyboard only operation

- **Parent / sub-features:** child of AMB-1500, children AMB-1501.1 (focus order), AMB-1501.2 (switch), AMB-1501.3 (shortcuts)
- **What it does:** The whole ambient screen can be operated with a keyboard or a single switch, with a short focus order and no traps.
- **Rules and edge cases:**
  - 1. Focus order: timer, task, soundscape controls, note, exit. Five stops maximum in the default layout.
  - 2. Focus is always visible with a 2 px ring at 3:1 contrast, and focus never moves on its own except when the layout changes.
  - 3. A single switch user can cycle stops and activate with one key, and the cycle is linear with no hidden stops.
  - 4. No modal traps focus; the exit dialog returns focus to the exit control when dismissed.
  - 5. Shortcuts never require two keys held at once; the primary action has a single key binding.
  - 6. The screen announces the focused element name and role, and its value when it has one.
  - 7. Autoplay audio never starts without a focusable control to stop it.
- **Data:** none new.
- **API and events:** none.
- **UI:** focus order and visible rings.
- **Repo placement:** ambient screen component, `apps/web/src/lib/shortcut-overrides.ts`.
- **Dependencies:** AMB-1500, AMB-1403.
- **Acceptance:**
  - [ ] Five stops maximum.
  - [ ] No focus trap.
  - [ ] Single key primary action.
  - [ ] Audio always stoppable from the keyboard.
- **Test plan:** a11y (keyboard only pass, switch emulation), UI (dialog focus return).
- **Sources:** our design.
- **Baseline:** `[x]` `apps/web/src/lib/shortcut-overrides.ts` supports remappable shortcuts; the ambient focus order is not defined.
- **Arabic and RTL:** Focus order follows the visual order, which mirrors in RTL; shortcut keys are physical keys, unchanged by direction.

### AMB-1502 Non visual timer feedback

- **Parent / sub-features:** child of AMB-1500, children AMB-1502.1 (chimes), AMB-1502.2 (spoken), AMB-1502.3 (haptics)
- **What it does:** A user who cannot see the timer can hear the session milestones, and can have the remaining time spoken on request.
- **Rules and edge cases:**
  - 1. Milestone chimes at start, halfway, 5 minutes left, 1 minute left and end, each a distinct short tone under 300 ms.
  - 2. Spoken remaining time on demand with one key, reading hours and minutes without seconds.
  - 3. Optional spoken announcements at 5 minutes and 1 minute left, off by default and opt in.
  - 4. Haptics on supported devices mirror the chimes with distinct patterns; where unsupported, nothing happens and nothing claims otherwise.
  - 5. Chimes respect the system's reduce sound setting and the app's own volume; a muted session still ends with a visible state change.
  - 6. Chime volume follows the soundscape volume but never drops below audibility when the soundscape is loud; it ducks the soundscape by 6 dB during the chime.
  - 7. Every chime has a visual counterpart so a deaf user gets the same information.
- **Data:** chime settings per session.
- **API and events:** none.
- **UI:** a chime settings section with a test button.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` (extended), `apps/web/src/lib/speech.ts` (extended).
- **Dependencies:** AMB-1500, AMB-100.
- **Acceptance:**
  - [ ] Five distinct chimes.
  - [ ] Spoken time on one key.
  - [ ] Ducking works.
  - [ ] Visual counterpart for every chime.
- **Test plan:** manual script (full session with chimes), a11y (screen reader plus chimes together), unit (ducking gain).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/src/lib/audio-engine.ts` and `speech.ts` exist; milestone chimes and spoken time are not implemented.
- **Arabic and RTL:** Spoken time uses the locale language and its number words; chimes are language neutral.

### AMB-1503 Reduced motion and vestibular safety

- **Parent / sub-features:** child of AMB-1500, children AMB-1503.1 (respect), AMB-1503.2 (replacements), AMB-1503.3 (override)
- **What it does:** The ambient screen honours the system reduce motion setting fully, replacing motion with opacity changes and keeping all information.
- **Rules and edge cases:**
  - 1. With reduce motion on, the breathing pulse and gradient drift are off; fades are capped at 200 ms.
  - 2. The timer still counts down visually; only the transition animation is removed.
  - 3. No parallax, zoom, or scale animation exists anywhere on the screen, with or without the setting.
  - 4. An in app override can turn motion back on for a user whose system setting is on, and the app says what it is doing.
  - 5. Motion never continues while the screen is not visible (AMB-1101).
  - 6. The setting applies to the locked screen and the wall display too.
  - 7. Every reduced motion state is tested in the accessibility pass, not assumed.
- **Data:** system preference plus in app override.
- **API and events:** none.
- **UI:** a motion toggle that shows the system state.
- **Repo placement:** ambient screen CSS and component.
- **Dependencies:** AMB-1500, AMB-1101.
- **Acceptance:**
  - [ ] Pulse and drift off under reduce motion.
  - [ ] No parallax or zoom anywhere.
  - [ ] Override is explicit and explained.
  - [ ] Applies to locked and wall screens.
- **Test plan:** visual (reduce motion on and off), a11y pass, manual script (override).
- **Sources:** our design.
- **Baseline:** `[ ]` no reduce motion handling in the ambient screen.
- **Arabic and RTL:** Direction neutral.

### AMB-1504 High contrast and forced colors

- **Parent / sub-features:** child of AMB-1500, children AMB-1504.1 (forced colors), AMB-1504.2 (high contrast mode), AMB-1504.3 (backgrounds)
- **What it does:** The ambient screen stays readable with forced colors and in a high contrast mode, and backgrounds never hide the timer.
- **Rules and edge cases:**
  - 1. Under forced colors the screen uses system colors for text and borders and drops decorative backgrounds.
  - 2. The app's own high contrast mode raises the timer to 7:1 and removes the scrim in favor of a solid surface.
  - 3. A background image is disabled under forced colors, because the system palette cannot guarantee contrast over it.
  - 4. Focus rings use system highlight colors under forced colors.
  - 5. Icons that carry meaning have text alternatives; purely decorative icons are hidden.
  - 6. The soundscape bar keeps its controls visible and labeled under forced colors.
  - 7. Contrast is measured in the high contrast mode in the accessibility pass, with the numbers recorded.
- **Data:** none new.
- **API and events:** none.
- **UI:** a high contrast toggle in appearance settings.
- **Repo placement:** ambient screen CSS.
- **Dependencies:** AMB-1500, AMB-1104.
- **Acceptance:**
  - [ ] Forced colors uses system palette and drops the image.
  - [ ] High contrast reaches 7:1.
  - [ ] Controls stay visible.
  - [ ] Contrast numbers recorded.
- **Test plan:** visual (forced colors emulation, high contrast), unit (contrast measurement).
- **Sources:** our design.
- **Baseline:** `[ ]` no forced colors handling.
- **Arabic and RTL:** Forced colors are direction neutral; the high contrast toggle is translated.

### AMB-1505 Text scaling to 200 percent

- **Parent / sub-features:** child of AMB-1500, children AMB-1505.1 (layout), AMB-1505.2 (truncation), AMB-1505.3 (fixed sizes)
- **What it does:** The ambient screen remains usable when text is scaled to 200 percent, without clipping the timer or pushing the exit control off screen.
- **Rules and edge cases:**
  - 1. All text uses relative units; no text size is fixed in pixels except the timer floor.
  - 2. At 200 percent the timer shrinks its font steps to fit, down to a floor of 40 px, rather than clipping.
  - 3. The task title truncates at two lines at 200 percent with a tooltip, and the exit control stays reachable without scrolling.
  - 4. The soundscape bar wraps its controls to two rows at 200 percent instead of hiding any.
  - 5. No horizontal scrolling appears at 200 percent in any supported size class.
  - 6. The note field grows with its text and never scrolls inside a fixed height box.
  - 7. The accessibility pass checks 200 percent in all four size classes.
- **Data:** none new.
- **API and events:** none.
- **UI:** relative typography throughout.
- **Repo placement:** ambient screen CSS.
- **Dependencies:** AMB-1500, AMB-1400.
- **Acceptance:**
  - [ ] No clipping at 200 percent.
  - [ ] No horizontal scroll.
  - [ ] Exit always reachable.
  - [ ] Checked in all four classes.
- **Test plan:** visual (200 percent in four classes), a11y pass.
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/app/globals.css` uses relative typography in places; a 200 percent pass on the ambient screen is not confirmed.
- **Arabic and RTL:** Arabic text at 200 percent gets the same checks; the line height is raised for diacritics.

### AMB-1506 Audio accessibility and control

- **Parent / sub-features:** child of AMB-1500, children AMB-1506.1 (captions), AMB-1506.2 (volume), AMB-1506.3 (silence)
- **What it does:** Every sound the ambient screen makes is controllable and described, and the screen is fully usable in silence.
- **Rules and edge cases:**
  - 1. Any spoken content (a voice guide or spoken time) has a text equivalent on screen while it plays.
  - 2. The soundscape and chimes have separate volume controls, each with a numeric value and a mute.
  - 3. Nothing plays automatically on first use; the first soundscape starts only after a user action.
  - 4. Silence is a valid configuration and the screen keeps every function without audio.
  - 5. Audio never plays over another app's audio without the user starting it, and interruptions are handled as in AMB-1003.
  - 6. The soundscape bar states the current soundscape in text, not only by icon.
  - 7. A deaf user can complete a whole session with chimes off and get every milestone visually.
- **Data:** separate volumes, mute flags.
- **API and events:** none.
- **UI:** two volume controls with numeric values and a mute each.
- **Repo placement:** `apps/web/src/components/ambient/SceneAudioControl.tsx` (extended).
- **Dependencies:** AMB-1500, AMB-1003.
- **Acceptance:**
  - [ ] Text equivalent for spoken content.
  - [ ] Separate volumes.
  - [ ] Nothing autoplays on first use.
  - [ ] Full function in silence.
- **Test plan:** manual script (session with all audio off), UI (volume controls), a11y (text equivalents).
- **Sources:** our design.
- **Baseline:** `[x]` corrected 2026-12-02: `SoundscapeBar.tsx` does not exist in this repo and never did. Playback controls live in `apps/web/src/components/ambient/SceneAudioControl.tsx`, mounted at `apps/web/src/components/ambient/SceneScreen.tsx:226`; a separate chime volume and the silence guarantees are in `packages/core/src/audio/safety.ts` and `packages/core/src/notifications/catalogue.ts`.
- **Arabic and RTL:** Spoken content text equivalents are shown in the same language as the speech; the bar mirrors.
