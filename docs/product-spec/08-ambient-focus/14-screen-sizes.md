# 08.14 Ambient focus: screens from phone to wall display

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/components/focus/SoundscapeBar.tsx` and `apps/web/app/globals.css` (responsive variables). Everything below is our design unless a Sources line says otherwise.

### AMB-1400 Screen size classes for the ambient screen

- **Parent / sub-features:** child of AMB-010, children AMB-1400.1 (classes), AMB-1400.2 (content per class), AMB-1400.3 (rotation)
- **What it does:** The ambient screen has four layouts, one each for a phone, a tablet, a desktop window and a wall or TV display, chosen by the available size and not by device detection.
- **Rules and edge cases:**
  - 1. Classes: compact under 600 px, medium 600 to 1023, large 1024 to 1919, wall 1920 and above; orientation is separate.
  - 2. Class is chosen from the container size, so a small browser window on a large monitor gets the compact layout.
  - 3. Content per class: compact shows timer and one source; medium adds a second source; large adds the soundscape bar expanded; wall shows the largest clock and up to four sources.
  - 4. Rotation or resizing reflows within 200 ms and never restarts the timer or audio.
  - 5. The chosen class is remembered per device for the next launch, but never overrides the measured size.
  - 6. A wall display hides every interactive control after 10 seconds of no input and shows them on any input.
  - 7. Text scales with the class but never below the accessibility minimum for the class.
- **Data:** size class derived at runtime; remembered class per device.
- **API and events:** none.
- **UI:** the same screen component with four layout variants.
- **Repo placement:** ambient screen component and CSS.
- **Dependencies:** AMB-010, AMB-1100.
- **Acceptance:**
  - [ ] Class comes from container size only.
  - [ ] Reflow never restarts the timer or audio.
  - [ ] Wall hides controls after 10 seconds.
  - [ ] Text minimums per class hold.
- **Test plan:** visual (four classes, both orientations), manual script (resize during a session), UI (wall input reveal).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/app/focus/page.tsx` is a single responsive view; a four class model is not confirmed.
- **Arabic and RTL:** All four classes mirror; numerals follow the locale setting at every size.

### AMB-1401 Phone: ambient screen in portrait and landscape

- **Parent / sub-features:** child of AMB-1400, children AMB-1401.1 (portrait), AMB-1401.2 (landscape), AMB-1401.3 (notch)
- **What it does:** On a phone the ambient screen fills the viewport, respects safe areas and keeps the timer readable in both orientations.
- **Rules and edge cases:**
  - 1. The screen uses the full viewport height and pads for safe areas on every edge, including the notch and the home indicator.
  - 2. Portrait shows the timer above the sources; landscape shows the timer beside the sources with the timer on the start edge.
  - 3. The timer never sits under the status bar or a camera cutout; a check runs on first layout and shifts content if needed.
  - 4. Browser chrome collapsing or expanding must not shift the timer; layout uses the largest stable viewport unit available.
  - 5. The exit control stays in the same corner in both orientations and is at least 44 by 44 px.
  - 6. Double tap does not zoom the screen; the ambient screen opts out of page zoom while keeping browser font scaling.
  - 7. The screen keeps running when the phone locks, as far as the platform allows, and the timer stays accurate on return.
- **Data:** none new.
- **API and events:** none.
- **UI:** portrait and landscape variants of the compact class.
- **Repo placement:** ambient screen component and CSS.
- **Dependencies:** AMB-1400, AMB-1003.
- **Acceptance:**
  - [ ] Safe areas respected on all edges.
  - [ ] No shift when browser chrome changes.
  - [ ] Exit control meets 44 px.
  - [ ] Timer accurate after the phone locks.
- **Test plan:** visual (notched and non notched phones, both orientations), manual script (lock the phone mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` phone specific ambient layout not defined.
- **Arabic and RTL:** Landscape places the timer on the start edge, which is the right in RTL; safe area padding mirrors.

### AMB-1402 Tablet: split ambient view

- **Parent / sub-features:** child of AMB-1400, children AMB-1402.1 (split), AMB-1402.2 (keyboard), AMB-1402.3 (stage manager)
- **What it does:** On a tablet the ambient screen can split with a notes panel beside the timer, and it behaves correctly when the OS resizes the app window.
- **Rules and edge cases:**
  - 1. The split is optional and off by default; when on, the timer keeps at least 55 percent of the width.
  - 2. The notes panel is the same local note as AMB-1303 and saves on blur.
  - 3. A hardware keyboard can toggle the split, start and pause the timer, and exit the lock, with the shortcuts shown in a small overlay on first use.
  - 4. When the OS resizes the window below 600 px the split collapses to the compact layout and the note panel becomes a sheet.
  - 5. External keyboard focus never lands on a hidden element in the collapsed panel.
  - 6. The screen handles a stage manager style window with rounded corners and a floating window without clipping the timer.
  - 7. Rotating the tablet keeps the split ratio and the note scroll position.
- **Data:** split state local per device.
- **API and events:** none.
- **UI:** a split toggle and a shortcut overlay.
- **Repo placement:** ambient screen component.
- **Dependencies:** AMB-1400, AMB-1303.
- **Acceptance:**
  - [ ] Timer keeps 55 percent.
  - [ ] Collapse below 600 px.
  - [ ] No focus on hidden elements.
  - [ ] Split ratio and scroll survive rotation.
- **Test plan:** visual (split, collapsed, floating window), a11y (keyboard focus order).
- **Sources:** our design.
- **Baseline:** `[ ]` tablet split view not defined.
- **Arabic and RTL:** The notes panel sits on the end edge and mirrors; the split ratio is unchanged.

### AMB-1403 Desktop window and full screen

- **Parent / sub-features:** child of AMB-1400, children AMB-1403.1 (window), AMB-1403.2 (full screen), AMB-1403.3 (shortcuts)
- **What it does:** On a desktop the ambient screen works in a normal window and in full screen, with the same content and a small set of keyboard shortcuts in both.
- **Rules and edge cases:**
  - 1. In a window the screen scales the timer to the window, not to the monitor.
  - 2. Full screen requests the browser's full screen API and exits cleanly on Escape, keeping the session running.
  - 3. Shortcuts: space to pause or resume, S to start, E to exit the lock, F for full screen; each is remappable through the existing shortcut overrides.
  - 4. A shortcut that conflicts with a browser shortcut is not bound and says so in the shortcut list.
  - 5. Losing window focus dims the screen slightly but never pauses the session.
  - 6. The window title shows the remaining time so a taskbar or dock preview is useful.
  - 7. Returning from full screen restores the previous window size exactly.
- **Data:** none new.
- **API and events:** none.
- **UI:** shortcut list in the ambient settings.
- **Repo placement:** ambient screen component, `apps/web/src/lib/shortcut-overrides.ts` (extended).
- **Dependencies:** AMB-1400, AMB-1005.
- **Acceptance:**
  - [ ] Escape leaves full screen without ending the session.
  - [ ] Conflicts are not bound and are listed.
  - [ ] Window size restored exactly.
  - [ ] Title shows remaining time.
- **Test plan:** UI (full screen in and out), manual script (conflict with a browser shortcut), visual (window scaling).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/src/lib/shortcut-overrides.ts` exists for remapping; ambient shortcuts are not defined.
- **Arabic and RTL:** Shortcut letters are Latin on a Latin keyboard; the list is translated and the screen mirrors.

### AMB-1404 Wall and TV display

- **Parent / sub-features:** child of AMB-1400, children AMB-1404.1 (legibility), AMB-1404.2 (burn in), AMB-1404.3 (input)
- **What it does:** A wall or TV sized ambient display is legible from a few metres, avoids static bright elements that cause burn in, and has no small controls.
- **Rules and edge cases:**
  - 1. Minimum text height at the wall class is 24 px for secondary text and 120 px for the timer on a 1920 wide display.
  - 2. Contrast target rises to 7:1 for the timer and 4.5:1 for secondary text, because viewing distance reduces perceived contrast.
  - 3. Elements drift by a few pixels over 10 minutes, at most 2 percent of the screen, to avoid burn in; the drift is not perceptible in a single glance.
  - 4. No element stays at full brightness for more than 30 minutes; the dimming step from AMB-1105 applies.
  - 5. Controls are hidden until input, and the input target is a large centered area rather than a small button.
  - 6. The screen never shows a cursor, a hover state or a tooltip at this class.
  - 7. A TV remote's arrow keys and select work for pause, resume and exit; nothing requires typing.
- **Data:** none new.
- **API and events:** none.
- **UI:** wall class layout with hidden controls and a large input area.
- **Repo placement:** ambient screen component and CSS.
- **Dependencies:** AMB-1400, AMB-1105.
- **Acceptance:**
  - [ ] Size and contrast minimums hold at 1920.
  - [ ] Drift stays under 2 percent.
  - [ ] No hover or tooltip at this class.
  - [ ] Remote keys cover the three actions.
- **Test plan:** visual (1920 and 3840 widths, measured contrast), manual script (remote keys), long run check for drift.
- **Sources:** our design.
- **Baseline:** `[ ]` no wall display class.
- **Arabic and RTL:** The wall layout mirrors; Arabic secondary text gets a larger minimum size because of its diacritics and shaping.

### AMB-1405 Small window and picture in picture

- **Parent / sub-features:** child of AMB-1400, children AMB-1405.1 (minimum), AMB-1405.2 (picture in picture), AMB-1405.3 (content)
- **What it does:** In a very small window or a picture in picture style mini view, the ambient screen drops to the timer and nothing else, and never breaks.
- **Rules and edge cases:**
  - 1. Below 360 px wide or 240 px tall the screen shows the timer only, at the largest size that fits.
  - 2. Picture in picture uses the browser's document picture in picture where available and falls back to a small always-on-top window where the platform allows; both are marked unverified per platform.
  - 3. The mini view shows remaining time, a pause control and the exit control, nothing else.
  - 4. The mini view and the main window never both run a timer (AMB-1005).
  - 5. Closing the mini view leaves the session running.
  - 6. Text in the mini view never truncates the timer; the font size shrinks to a floor of 20 px and then the view stops shrinking.
  - 7. Audio keeps playing from the main app; the mini view never opens a second audio context.
- **Data:** none new.
- **API and events:** none.
- **UI:** a minimal timer view.
- **Repo placement:** ambient screen component, mini view module.
- **Dependencies:** AMB-1400, AMB-1005.
- **Acceptance:**
  - [ ] Timer only below the minimum size.
  - [ ] One timer across main and mini.
  - [ ] Closing the mini leaves the session running.
  - [ ] Single audio context.
- **Test plan:** UI (resize below 360 px), manual script (open and close the mini view), handler (audio context count).
- **Sources:** our design.
- **Baseline:** `[ ]` no mini view.
- **Arabic and RTL:** The mini view mirrors and uses locale digits; the timer never truncates in either direction.

### AMB-1406 Handoff between screens

- **Parent / sub-features:** child of AMB-1400, children AMB-1406.1 (move), AMB-1406.2 (state), AMB-1406.3 (audio)
- **What it does:** Moving a running session from one screen to another keeps the timer, the scene and the audio position, without restarting anything.
- **Rules and edge cases:**
  - 1. Handoff happens by opening the ambient screen on the second device and choosing "continue here".
  - 2. The timer continues from the same elapsed time, measured from the original start, not restarted.
  - 3. The scene, sources and volume transfer; the background image transfers only if it exists on the second device, else the gradient is used with a notice.
  - 4. Audio fades out on the first device and in on the second with a 400 ms crossfade and no overlap longer than 200 ms.
  - 5. The first device shows "moved to <device>" and offers a "bring it back" action for 60 seconds.
  - 6. A handoff while offline is refused with a clear reason, because the two devices cannot agree on the state.
  - 7. Handoff never merges two sessions; if the second device already runs one, the user chooses which to keep.
- **Data:** session handoff token with device ids and elapsed time.
- **API and events:** events `session.handoff.started`, `session.handoff.completed`.
- **UI:** a continue here action and a moved banner with bring it back.
- **Repo placement:** session sync module, ambient screen.
- **Dependencies:** AMB-1400, AMB-1306.
- **Acceptance:**
  - [ ] Elapsed time continues from the original start.
  - [ ] Audio crossfades without a long overlap.
  - [ ] Offline handoff is refused with a reason.
  - [ ] Two sessions are never merged.
- **Test plan:** manual script (handoff between a laptop and a tablet), unit (elapsed time math), handler (offline attempt).
- **Sources:** our design.
- **Baseline:** `[ ]` no handoff.
- **Arabic and RTL:** Banners are translated and mirror; device labels keep their own direction.
