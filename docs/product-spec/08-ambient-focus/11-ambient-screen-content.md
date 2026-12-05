# 08.11 Ambient focus: what the ambient screen shows

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/ambient-clock.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/components/focus/SoundscapeBar.tsx`, `packages/core/src/focus-soundscape.ts` and `packages/core/src/circadian` (dimming helpers). Everything below is our design unless a Sources line says otherwise.

### AMB-1100 Content sources for the ambient screen

- **Parent / sub-features:** child of AMB-010, children AMB-1100.1 (sources), AMB-1100.2 (priority), AMB-1100.3 (offline)
- **What it does:** The ambient screen picks what to show from a fixed, ordered list of sources the user enabled, and falls back in a predictable way when a source is empty.
- **Rules and edge cases:**
  - 1. Sources: clock, session timer, current task, next planned block, streak, a user chosen note or quote, a local image and a breathing prompt. Nothing else.
  - 2. Each source is on or off per ambient scene, and at most four are on at once so the screen stays quiet.
  - 3. Priority order when two sources compete for the same slot is: timer, current task, next block, streak, note, image.
  - 4. An empty source is skipped, never rendered as a placeholder or a zero.
  - 5. With no sources on, the screen shows the clock only; with the clock off too, it shows a plain background with a small session indicator.
  - 6. Every source works offline from local data; the note and image are stored locally.
  - 7. A source that needs data from a closed session shows the last known value with its age, or nothing if older than a day.
- **Data:** `AmbientScene.sources[]` with per source settings.
- **API and events:** none.
- **UI:** a source picker with four toggles and a preview.
- **Repo placement:** `apps/web/app/focus/page.tsx` (extended), core `packages/core/src/ambient/sources.ts` (new).
- **Dependencies:** AMB-010, AMB-500.
- **Acceptance:**
  - [ ] Limit of four sources is enforced.
  - [ ] Priority order is deterministic.
  - [ ] Empty sources never render placeholders.
  - [ ] Everything works offline.
- **Test plan:** unit (priority resolver), UI (toggle all sources off), manual script (open the screen offline).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/sources.ts` holds the eight sources, the four source cap, the priority order and the rule that skips empty and day-old sources; the screen's source picker is not built.
- **Arabic and RTL:** Note text keeps its own direction; clock and timer use locale digits; the layout mirrors.

### AMB-1101 Motion limits on the ambient screen

- **Parent / sub-features:** child of AMB-1100, children AMB-1101.1 (allowed motion), AMB-1101.2 (reduced motion), AMB-1101.3 (battery)
- **What it does:** Caps the motion the ambient screen may use so it stays calm and cheap to render: slow fades, a breathing pulse and a drifting gradient, nothing else.
- **Rules and edge cases:**
  - 1. Allowed: fades over at least 800 ms, a breathing pulse between 4 and 8 seconds per cycle, and a gradient drift slower than 30 seconds per cycle.
  - 2. Not allowed: parallax, particles, video backgrounds, marquees, or any motion tied to audio volume.
  - 3. Reduced motion turns off the pulse and drift and keeps only fades of 200 ms or less.
  - 4. Motion pauses when the window is not visible and when the device reports low battery.
  - 5. At most one animated element is on screen at a time.
  - 6. Animation uses transform and opacity only, never layout properties.
  - 7. The screen holds 30 frames per second or better on the reference mid range device, measured with the pulse and drift on.
- **Data:** scene `motion` setting; system reduced motion preference.
- **API and events:** none.
- **UI:** motion toggle with a preview of the pulse.
- **Repo placement:** ambient screen component and CSS in `apps/web/app/globals.css`.
- **Dependencies:** AMB-1100.
- **Acceptance:**
  - [ ] Only the three allowed motion types exist.
  - [ ] Reduced motion removes pulse and drift.
  - [ ] Animation stops when hidden or on low battery.
  - [ ] Frame rate target met on the reference device.
- **Test plan:** visual (pulse and drift), performance (frame timing with the screen open for 10 minutes), a11y (reduced motion on).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/motion.ts` allows the three motions at their floors, refuses the forbidden ones by name, shortens fades under reduced motion and stops on a hidden window, low battery or a second moving element; the CSS and the motion toggle are not built.
- **Arabic and RTL:** Motion is direction neutral; the drift direction follows the start edge.

### AMB-1102 Clock and date on the ambient screen

- **Parent / sub-features:** child of AMB-1100, children AMB-1102.1 (formats), AMB-1102.2 (size), AMB-1102.3 (drift)
- **What it does:** Shows a large clock and optional date in the user's chosen format and numerals, with no seconds by default and no time zone surprises.
- **Rules and edge cases:**
  - 1. Formats: 24 hour or 12 hour with a locale day period, and the date in short, long or none.
  - 2. Numerals follow the user's number setting, so Arabic-Indic digits appear when chosen, with no separate switch here.
  - 3. Seconds are off by default and can be turned on; with seconds on the clock updates once per second without a visible layout shift.
  - 4. The clock uses the device time zone and shows the zone name only if the user turns it on.
  - 5. Size scales with the viewport between a floor of 40 px and a ceiling of 240 px.
  - 6. If the device clock jumps by more than 2 minutes, the display updates immediately and no animation runs across the jump.
  - 7. The date uses the user's chosen calendar system, not the locale default, when the two differ.
- **Data:** `clock` settings: format, date style, seconds, zone label, calendar.
- **API and events:** none.
- **UI:** clock settings with a live preview.
- **Repo placement:** ambient clock component.
- **Dependencies:** AMB-1100, locale settings from the Arabic and RTL area.
- **Acceptance:**
  - [ ] Numerals follow the number setting.
  - [ ] No layout shift with seconds on.
  - [ ] Clock jump handled without animation.
  - [ ] Calendar choice wins over locale default.
- **Test plan:** unit (formatter across locales and calendars), visual (12 and 24 hour, Arabic digits), manual script (change the system clock).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/clock.ts` formats the clock and date with the user's numerals and calendar, keeps seconds off by default, scales between 40 px and 240 px and flags a clock jump; the clock component is not built.
- **Arabic and RTL:** This is the main RTL surface: the date string direction, the day period placement and the digits all follow the locale, and the clock never mixes an Arabic period with Latin digits.

### AMB-1103 Note and quote cards

- **Parent / sub-features:** child of AMB-1100, children AMB-1103.1 (note), AMB-1103.2 (quote), AMB-1103.3 (rotation)
- **What it does:** Shows one short note or quote the user wrote or saved, with a length limit and an optional slow rotation through a small list.
- **Rules and edge cases:**
  - 1. The note is stored locally and limited to 240 characters; longer text is truncated at a word boundary with an ellipsis.
  - 2. Quotes come from a bundled local list or the user's own saved lines; nothing is fetched from the network.
  - 3. Rotation, when on, changes the line every 5 minutes with an 800 ms crossfade and never changes mid session pause.
  - 4. The line is centered and wraps to at most three lines; beyond that it shrinks one step, to a floor of 16 px.
  - 5. A note marked private is never shown on the ambient screen when the screen is set to "visible in a shared space" mode.
  - 6. The bundled quote list is attributed where an author is known, and never attributes an uncertain quote.
  - 7. Rotation order is shuffled once per day with a stable seed so the same day looks the same on reload.
- **Data:** local `ambient_notes` and `ambient_quotes`, bundled quotes file.
- **API and events:** none.
- **UI:** note editor and rotation toggle in the ambient settings.
- **Repo placement:** ambient note component, bundled data file.
- **Dependencies:** AMB-1100.
- **Acceptance:**
  - [ ] Length limit and truncation rule.
  - [ ] No network fetch for quotes.
  - [ ] Rotation is stable per day.
  - [ ] Private notes hidden in shared space mode.
- **Test plan:** unit (truncation, seeded shuffle), UI (rotation over a day simulated), manual script (mark a note private).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/note-cards.ts` cuts a note at 240 characters on a word boundary, hides private notes in a shared space, rotates on a per-day seeded order and floors the size at 16 px; the note editor and the bundled quote list are not built.
- **Arabic and RTL:** Arabic notes are measured by rendered width, not character count, so the three line limit holds; mixed direction notes get an explicit direction marker.

### AMB-1104 Local image and gradient backgrounds

- **Parent / sub-features:** child of AMB-1100, children AMB-1104.1 (image), AMB-1104.2 (gradient), AMB-1104.3 (privacy)
- **What it does:** The user can set a local image or a themed gradient as the background, with a legibility overlay that keeps the clock readable.
- **Rules and edge cases:**
  - 1. Images are picked from the device, stored locally, capped at 4 MB and downscaled to 2560 px on the long edge.
  - 2. The legibility overlay is a scrim whose opacity is computed from the image's average luminance so the clock always reaches 4.5:1 against the area behind it.
  - 3. Gradients come from the active theme's print safe palette, so the ambient screen matches the rest of the app.
  - 4. No image is uploaded anywhere; the file never leaves the device.
  - 5. A user can blur the background; blur is at most 24 px and is applied with a single cached layer, not per frame.
  - 6. An image that fails to decode falls back to the gradient with a notice.
  - 7. The background is per scene, so a shared study room scene can have its own.
- **Data:** local `ambient_background` with image reference, blur and scrim values.
- **API and events:** none.
- **UI:** background picker with image, gradient and blur controls and a contrast readout.
- **Repo placement:** ambient background component, local storage layer.
- **Dependencies:** AMB-1100, AMB-1101, MKT-600.
- **Acceptance:**
  - [ ] Image never leaves the device.
  - [ ] Scrim reaches 4.5:1 for the clock.
  - [ ] Blur is a single cached layer.
  - [ ] Decode failure falls back with a notice.
- **Test plan:** unit (luminance to scrim calculation), visual (clock over bright and dark images), manual script (pick a 12 MB image).
- **Sources:** our design.
- **Baseline:** `[ ]` no ambient background.
- **Arabic and RTL:** Backgrounds are direction neutral; the scrim sample area follows the clock position, which mirrors in RTL.

### AMB-1105 Brightness and night dimming

- **Parent / sub-features:** child of AMB-1100, children AMB-1105.1 (dimming), AMB-1105.2 (schedule), AMB-1105.3 (limits)
- **What it does:** Dims the ambient screen at night and during long sessions, within limits that keep the clock readable, and never changes the device brightness itself.
- **Rules and edge cases:**
  - 1. Dimming lowers the rendered surface brightness, not the device setting, because the app cannot change system brightness reliably on every platform.
  - 2. Night dimming follows a schedule (default 22:00 to 06:00) or the user's circadian settings when those are on.
  - 3. Dimming never drops the clock below 3:1 contrast against its background; below that the clock keeps its contrast and only the surrounding surface dims.
  - 4. After 90 minutes with no interaction the screen dims one more step, to the same contrast floor.
  - 5. Any input restores full brightness over 400 ms.
  - 6. Dimming is off during a session that has the screen awake setting on, so the two do not fight.
  - 7. The dimming curve is linear in perceptual lightness, not in RGB values.
- **Data:** dim settings: schedule, max dim, floor.
- **API and events:** none.
- **UI:** a dim level slider with a preview and a schedule toggle.
- **Repo placement:** ambient screen component, reuse of `packages/core/src/circadian` helpers.
- **Dependencies:** AMB-1100, AMB-500.
- **Acceptance:**
  - [ ] Contrast floor is respected at maximum dim.
  - [ ] Dimming never touches the system brightness.
  - [ ] Input restores within 400 ms.
  - [ ] No conflict with keep awake.
- **Test plan:** unit (dim curve, contrast floor), visual (maximum dim), manual script (schedule crossing at 22:00).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/dimming.ts` dims along perceptual lightness to a 3:1 contrast floor, follows the night window and the idle step, and stands down for keep-awake; it never touches the device brightness. `packages/core/src/circadian` holds no dimming helpers, so nothing was reused from it.
- **Arabic and RTL:** Dimming is neutral; the schedule label uses locale digits and the time format from AMB-1102.

### AMB-1106 Empty ambient screen

- **Parent / sub-features:** child of AMB-1100, children AMB-1106.1 (default), AMB-1106.2 (offline), AMB-1106.3 (first use)
- **What it does:** Defines what the ambient screen shows when nothing is configured, offline, or on first use, so it is never a blank rectangle.
- **Rules and edge cases:**
  - 1. Default scene: clock, session timer when a session runs, and a gradient from the active theme.
  - 2. Offline with no cached data: clock and gradient only, plus a small offline note that fades after 5 seconds.
  - 3. First use shows the default scene with a single line telling the user how to change it, dismissible and never shown again.
  - 4. If the theme fails to load, the screen uses neutral tokens and keeps the clock.
  - 5. The screen never shows an error page; failures degrade to clock and background.
  - 6. A session ending returns the screen to the default scene, not to a blank state.
  - 7. The empty state has no call to action button on the screen itself; the hint is text only so the screen stays quiet.
- **Data:** default scene constant.
- **API and events:** none.
- **UI:** text hint on first use only.
- **Repo placement:** ambient screen component.
- **Dependencies:** AMB-1100, MKT-706.
- **Acceptance:**
  - [ ] Default scene always renders.
  - [ ] Failures degrade to clock and background.
  - [ ] Hint appears once.
  - [ ] Session end returns to the default scene.
- **Test plan:** UI (first use, offline, broken theme), manual script (end a session on the ambient screen).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/empty-screen.ts` returns the default scene, the offline line, neutral tokens on a theme failure and the one-time hint, and never a call to action; the screen component is not built.
- **Arabic and RTL:** The hint and offline note are translated and mirror; the clock keeps locale formats.
