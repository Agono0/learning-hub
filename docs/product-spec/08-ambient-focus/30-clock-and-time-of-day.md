# 08.30 Ambient focus: clock and time of day

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-clock-a11y.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `packages/core/src/circadian/` and `apps/web/src/lib/audio-engine.ts`. Everything below is our design unless a Sources line says otherwise. Nothing here reads a calendar, a location or a person's habits to decide what to show.

### AMB-3000 A clock on the ambient screen

- **Parent / sub-features:** child of AMB-1100, children AMB-3000.1 (form), AMB-3000.2 (format), AMB-3000.3 (limits)
- **What it does:** Shows the current time in the ambient scene in the user's chosen format, or not at all, since a clock is sometimes the opposite of focus.
- **Rules and edge cases:**
  - 1. The clock is off by default and can be set to analogue, digital 24 hour, or digital 12 hour.
  - 2. The format follows the workspace language setting unless the user overrides it, and the override is per device.
  - 3. Digits follow the user's numeral preference, so an Arabic page can show Arabic digits or Latin digits (DSG-1703 rules applied locally).
  - 4. The clock reads the device time and never a server time, and says nothing about time zones.
  - 5. A clock that cannot read the device time shows nothing rather than a wrong time.
  - 6. The clock is not a timer and never shows session remaining time; that is a separate element (AMB-1102).
  - 7. The clock updates at most once a minute, and never animates a seconds hand unless the user chose a seconds display.
- **Data:** clock format preference per device.
- **API and events:** none.
- **UI:** a clock element in the ambient scene.
- **Repo placement:** ambient renderer.
- **Dependencies:** AMB-1100, AMB-1703.
- **Acceptance:**
  - [ ] Off by default, three forms.
  - [ ] Format follows language with a per device override.
  - [ ] Device time only, no time zone text.
  - [ ] No seconds unless chosen.
- **Test plan:** UI (each clock form and digit style), unit (missing device time).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/clock/clock-display.ts` holds the four formats with off by default, the workspace language format with a per device override, the user's numeral preference, the device as the only source, nothing at all when the device time cannot be read, the refusal to show remaining time and the once-a-minute update with a seconds hand only when chosen; the clock element is not built.
- **Arabic and RTL:** Analogue clock mirrored so the numerals run in the page direction; digital clock right aligned in RTL.

### AMB-3001 Time of day as a scene hint

- **Parent / sub-features:** child of AMB-3000, children AMB-3001.1 (windows), AMB-3001.2 (source), AMB-3001.3 (limits)
- **What it does:** Lets a scene follow the time of day, so a session in the evening looks different from one in the morning, using only the device clock.
- **Rules and edge cases:**
  - 1. The day is split into four windows by the user's own settings: morning, afternoon, evening, night, with defaults of 5 to 12, 12 to 17, 17 to 21 and 21 to 5.
  - 2. The window boundaries are the user's, editable in one settings section, and never derived from sunrise, location or a season.
  - 3. A scene declares whether it supports time of day variants; a scene without variants renders the same at any hour.
  - 4. A window change happens at the boundary with the standard scene transition (AMB-2802), never a flash.
  - 5. Time of day is local only and never sent to any server or used in any statistic.
  - 6. A device with a wrong clock produces a wrong window and nothing breaks; the app does not correct or question the device time.
  - 7. The window setting never affects the session timer, the record or the break rhythm.
- **Data:** four window boundaries per device.
- **API and events:** none.
- **UI:** a time of day section in scene settings.
- **Repo placement:** ambient renderer, settings.
- **Dependencies:** AMB-3000, AMB-1100.
- **Acceptance:**
  - [ ] Four user defined windows.
  - [ ] No sunrise or location inference.
  - [ ] Transition at boundaries only.
  - [ ] Local only, never in statistics.
- **Test plan:** unit (window resolution at boundaries), time travel test (cross a boundary during a session).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/clock/day-windows.ts` holds the four windows with the user's own boundaries, the wrap past midnight, boundary validation, variants only where a scene declares them, the standard scene transition, local-only time of day, no correction of the device clock and no effect on the timer, the record or the break rhythm; the scene variant rendering is not built.
- **Arabic and RTL:** Window labels translated; times shown in the user's format.

### AMB-3002 A scene that dims over the session

- **Parent / sub-features:** child of AMB-3001, children AMB-3002.1 (curve), AMB-3002.2 (control), AMB-3002.3 (limits)
- **What it does:** Lets a scene gradually reduce its own brightness over a long session, at a rate the user sets, with a floor so the screen never becomes unreadable.
- **Rules and edge cases:**
  - 1. Dimming is a scene property, off by default, with two rates: gentle and moderate.
  - 2. The dim never goes below 60 percent of the scene's starting brightness, so text on the screen stays readable.
  - 3. Any interaction with the app restores the starting brightness for 30 seconds, then the curve resumes from where it was.
  - 4. Dimming pauses during a break and resumes after it, and a break never counts toward the curve.
  - 5. The user can pin brightness at any moment, which stops the curve for that session.
  - 6. Dimming is a scene brightness change, not a device brightness change; the app never touches the system brightness.
  - 7. The curve is a scene manifest value, so a reviewer can see the rate and floor for every scene.
- **Data:** dim rate per scene, per session pin state.
- **API and events:** none.
- **UI:** a dim rate control in scene settings and a pin action.
- **Repo placement:** ambient renderer.
- **Dependencies:** AMB-3001, AMB-2800.
- **Acceptance:**
  - [ ] Off by default, two rates.
  - [ ] 60 percent floor.
  - [ ] Interaction restores for 30 seconds.
  - [ ] Never touches system brightness.
- **Test plan:** unit (curve and floor), visual check of a dimmed scene, manual script (interact and watch it resume).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/clock/dimming.ts` holds the two rates with dimming off by default, the 60 percent floor, the thirty second restore after an interaction, break time excluded from the curve, pinning for the session, no system brightness change and the manifest check on rate and floor; the renderer is not built.
- **Arabic and RTL:** Not applicable; dimming carries no text.

### AMB-3003 When the device clock changes

- **Parent / sub-features:** child of AMB-3000, children AMB-3003.1 (jumps), AMB-3003.2 (timer), AMB-3003.3 (limits)
- **What it does:** Keeps a session honest when the device clock jumps, from a manual change, a time zone travel or a network correction, so the timer does not gain or lose time.
- **Rules and edge cases:**
  - 1. The session timer uses a monotonic clock, not wall clock time, so a wall clock jump cannot change session length.
  - 2. The displayed clock follows the wall clock and may jump; the timer does not.
  - 3. A jump of more than 2 minutes during a session adds a note to the session record naming that the clock changed, without a cause.
  - 4. A time zone change during a session does not change the displayed clock's format or the record's timestamps, which stay in the session's start time zone.
  - 5. A scene's time of day window is re-evaluated after a jump, so the scene may change once.
  - 6. A backward jump never makes the timer negative or extends the session.
  - 7. No session is ever discarded because of a clock jump.
- **Data:** monotonic timer, start time zone, clock change note.
- **API and events:** none.
- **UI:** a note in the session record when a jump happened.
- **Repo placement:** session state.
- **Dependencies:** AMB-3000, AMB-1600.
- **Acceptance:**
  - [ ] Monotonic timer.
  - [ ] Jump note above 2 minutes.
  - [ ] Record timestamps in the start time zone.
  - [ ] Never negative or extended.
- **Test plan:** unit (clock jump simulation), manual script (change the device clock mid session).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/clock/clock-change.ts` holds the monotonic timer, the displayed clock free to jump, the note over two minutes with no cause named, the start zone kept for timestamps, one window re-evaluation after a jump, no negative or extended timer and no discarded session; the jump detection is not wired.
- **Arabic and RTL:** The record note is translated; timestamps keep their original format.

### AMB-3004 A clock in a room and on a shared display

- **Parent / sub-features:** child of AMB-3000, children AMB-3004.1 (room), AMB-3004.2 (shared), AMB-3004.3 (limits)
- **What it does:** Shows one clock for everyone in a room and nothing about anyone's time zone, so a shared screen does not become a comparison of where people are.
- **Rules and edge cases:**
  - 1. In a room the clock shows the host's device time, labelled as the room's time, only if the host enabled a clock at all.
  - 2. No participant's local time is shown to anyone.
  - 3. A shared display shows the display device's own time, since that is the time people in the room can see on a wall clock.
  - 4. The room's session timer is shared; the wall clock is not synchronised or corrected across devices.
  - 5. A participant whose device time differs from the host's is not told, and nothing is reconciled.
  - 6. Clock format in a room follows the host's choice for the room scene; participants see the room's format, not their own.
  - 7. Time zone information never appears on a shared display.
- **Data:** room clock setting per room scene.
- **API and events:** none.
- **UI:** a clock in the room scene when enabled.
- **Repo placement:** room client, ambient renderer.
- **Dependencies:** AMB-3000, AMB-1200.
- **Acceptance:**
  - [ ] Host time only, labelled as the room's time.
  - [ ] No participant local time.
  - [ ] Shared display uses its own time.
  - [ ] No time zone text anywhere.
- **Test plan:** manual script (two devices in different zones), visual check of a shared display.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/clock/room-clock.ts` holds the host's clock labelled as the room's time, no participant's local time shown, the display device's own time on a shared display, no wall clock synchronisation, no reconciliation of a differing device time, the host's format and no zone on a shared display; the room client is not built.
- **Arabic and RTL:** Room clock format follows the room language; the label is translated.

### AMB-3005 Clock accessibility

- **Parent / sub-features:** child of AMB-3000, children AMB-3005.1 (contrast), AMB-3005.2 (announcement), AMB-3005.3 (limits)
- **What it does:** Makes the clock readable at a glance and silent to a screen reader unless asked, since a clock that announces every minute is a nuisance.
- **Rules and edge cases:**
  - 1. The clock meets a 4.5 to 1 contrast ratio against the scene behind it, and a scene whose background moves must keep that ratio at the darkest and lightest frame.
  - 2. The clock is exposed to assistive technology as text with a label, and it does not announce changes on its own.
  - 3. A user can ask for the time on demand through the scene's own accessible action, which reads it once.
  - 4. The clock is never the only way to know session state; remaining time is always available as text elsewhere (AMB-2803).
  - 5. The clock scales with the user's text size setting, up to 200 percent, without overlapping the scene's other elements.
  - 6. The analogue form has a text alternative naming the time, not a description of hands.
  - 7. Under reduced motion a seconds display, if enabled, updates without a sweeping animation.
- **Data:** none.
- **API and events:** none.
- **UI:** clock with a text alternative and an on demand read.
- **Repo placement:** ambient renderer.
- **Dependencies:** AMB-3000, AMB-2803.
- **Acceptance:**
  - [ ] 4.5 to 1 contrast at both extremes of a moving background.
  - [ ] No automatic announcements.
  - [ ] Text alternative for the analogue form.
  - [ ] Scales to 200 percent without overlap.
- **Test plan:** contrast measurement on the darkest and lightest frames, a11y pass, visual check at 200 percent text size.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/clock/clock-a11y.ts` holds the 4.5 to 1 contrast held at the darkest and lightest frame, text with a label and no live announcements, the time read on demand once, the clock never the only state indicator, scaling to 200 percent, the analogue text alternative and stepped seconds under reduced motion; the accessible action is not wired.
- **Arabic and RTL:** Contrast rules are direction neutral; the label and text alternative are translated.

### AMB-3006 What time of day is not

- **Parent / sub-features:** child of AMB-3001, children AMB-3006.1 (no advice), AMB-3006.2 (no inference), AMB-3006.3 (review)
- **What it does:** Keeps time of day a visual hint, never a suggestion about when a person should work, sleep or rest.
- **Rules and edge cases:**
  - 1. No copy suggests a best time to work, to stop working, or to sleep.
  - 2. The app never infers a schedule, a chronotype or a routine from usage times.
  - 3. No scene name or description implies a health or sleep benefit (AMB-2806 rules apply).
  - 4. Evening and night scenes carry no warning about late work.
  - 5. Usage times are not recorded per person for any analysis; only session start and end appear in the session record the user can see.
  - 6. A time of day window is described as a display setting, in those words, in settings.
  - 7. Wording is checked by the prohibited terms test used for the other statements in this folder.
- **Data:** none beyond the session record.
- **API and events:** none.
- **UI:** settings wording and scene descriptions.
- **Repo placement:** settings, strings file.
- **Dependencies:** AMB-3001.
- **Acceptance:**
  - [ ] No timing advice anywhere.
  - [ ] No chronotype or routine inference.
  - [ ] No warnings about late work.
  - [ ] Described as a display setting.
- **Test plan:** copy review, unit (wording test), review (no usage time aggregation).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/clock/time-claims.ts` holds the prohibited time copy list, the refusal to infer a routine or chronotype, the scene name benefit check, only session start and end recorded, the display-setting label for a window and the shared prohibited terms test; the settings copy is not written.
- **Arabic and RTL:** Wording translated with the same restraint; no advice is added in translation.
