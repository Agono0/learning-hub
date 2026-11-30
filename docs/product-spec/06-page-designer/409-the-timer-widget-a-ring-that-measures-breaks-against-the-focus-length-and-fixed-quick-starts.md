# 06.409 Page designer: the timer widget, a ring that measures breaks against the focus length and fixed quick starts

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The widget is `apps/web/src/components/dashboard/TimerWidget.tsx` (189 lines): `TimerWidget`, the inner `SpringRing` and the registry entry `timerWidgetDef`. It reads `useGlobalTimer` (`apps/web/src/lib/use-global-timer.tsx`) and the engine in `packages/core/src/focus-timer/index.ts`. The provider's own faults (double completion, the cancel during a break, the stale prefs) are in `410` (AMB-41000) of lane 08 and are not repeated. The widget registry is `407`. All claims are a reading of the code and nothing was run.

### DSG-40900 A break ring that starts almost full or stays empty

- **Parent / sub-features:** child of DSG-40800, children DSG-40900.1 (the maths), DSG-40900.2 (the phases), DSG-40900.3 (the label)
- **What it does:** Sets the fraction that the ring shows in each phase.
- **Rules and edge cases:**
  - 1. The widget computes `progress = 1 - remaining / max(1, plannedMinutes * 60)` for every running phase, which includes focusing, breaking and paused. `plannedMinutes` is the focus length. The engine keeps the break length apart, as `breakMinutes` (default 5, 1 to 30) and `longBreakMinutes`.
  - 2. In a break, `remaining` counts down from the break length but the divisor is still the focus length. With a 25 minute focus and a 5 minute break the ring starts at 0.8 and goes to 1.0. It looks nearly done when the break begins.
  - 3. With a 15 minute focus and a 30 minute long break, `remaining` is bigger than the divisor, so the value is negative at the start and the clamp (0 to 1) holds it at 0 until the remaining time drops under 15 minutes. The ring does not move for half of the break.
  - 4. With a 1 minute focus and a 5 minute break the ring sits at 0 for the first four minutes and then fills in the last minute.
  - 5. The fix reads the length of the current phase. The engine adds a `phaseMinutes` (or the widget derives it from `breakMinutes` when the phase is a break and from `plannedMinutes` otherwise) and the helper returns the fraction. One pure function in the engine serves the widget, the nav chip and the focus page.
  - 6. When the focus phase flips to the break, the ring spring (see DSG-40901) animates from near 1 to the new value. The spring should be reset at the flip so it does not unwind a full ring.
  - 7. A unit test covers the three length pairs above in the break phase.
- **Data:** none new.
- **API and events:** none.
- **UI:** the ring in the running panel.
- **Repo placement:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `packages/core/src/focus-timer/index.ts`.
- **Dependencies:** DSG-40800.
- **Acceptance:**
  - [ ] The break ring starts empty.
  - [ ] Long breaks are handled.
  - [ ] One helper serves all timer views.
  - [ ] The spring resets at the phase flip.
  - [ ] A unit test covers three pairs.
- **Test plan:** unit (the fraction helper for 25/5, 15/30 and 1/5 at start, middle and end), manual script (a 1 minute focus and read the break ring).
- **Sources:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `packages/core/src/focus-timer/index.ts`, `apps/web/src/lib/use-global-timer.tsx`.
- **Baseline:** `[x]` the focus-length divisor for all phases, the clamp and the separate break fields as read; `[ ]` a phase length. The three looks are a calculation from the formula, not seen.
- **Arabic and RTL:** The ring fills clockwise in all locales and does not mirror. The label has the phase and the remaining time in one translated sentence.

### DSG-40901 A spring that is rebuilt around a ring that already animates

- **Parent / sub-features:** child of DSG-40900, children DSG-40901.1 (the spring), DSG-40901.2 (the motion check), DSG-40901.3 (the state copy)
- **What it does:** Sets how the ring's fill moves between ticks.
- **Rules and edge cases:**
  - 1. `SpringRing` holds a copy of the value in state, drives a `useSpring` motion value and writes each change back into the state (`setRingValue`). So each frame of the spring re-renders the component. The progress changes once a second, and the spring settles in well under a second, so the page re-renders about 20 to 40 times a second for a second, on every tick.
  - 2. The widget is mounted only while a timer runs, so the cost lasts only then. The dashboard has other widgets that re-render with the provider's one hertz tick (the provider keeps a counter state for the clock), and the whole widget row follows that tick.
  - 3. `motionOK()` is called in the render body, in the effect and in the event callback. It reads the media query each time. When the setting changes during a session, the three places can disagree for a moment, and the ring may show an old state value.
  - 4. The comment calls the kit's own ring "a 500ms CSS dash-offset lerp". The spring is a second layer on top of a ring that already animates its dash offset, so a pair of animations act on one property (a reading, since `ProgressRing` was not opened for this file).
  - 5. The proposal: drop the state copy and set the dash offset through the motion value directly (a `style` binding), or drop the spring and keep the kit's transition. The owner of the kit picks one.
  - 6. The e-ink and reduced motion branch pins the value, which is right and stays.
  - 7. A test counts the renders of the ring over one tick with motion on.
- **Data:** none.
- **API and events:** none.
- **UI:** the ring.
- **Repo placement:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `apps/web/src/ui/Progress.tsx`.
- **Dependencies:** DSG-40900.
- **Acceptance:**
  - [ ] One animation drives the ring.
  - [ ] No per-frame state writes.
  - [ ] `motionOK` is read once per decision.
  - [ ] The reduced motion path is unchanged.
  - [ ] A render count test exists.
- **Test plan:** component test (render count over a tick), manual script (the browser profiler during a running timer).
- **Sources:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `apps/web/src/ui/Progress.tsx`.
- **Baseline:** `[x]` the state write per spring change, the three `motionOK` reads and the dash offset claim in the comment as read; `[ ]` one driver. The render rate is an estimate from the spring settings, not measured.
- **Arabic and RTL:** None. The ring is not text.

### DSG-40902 Quick starts that ignore the person's settings

- **Parent / sub-features:** child of DSG-40900, children DSG-40902.1 (the minutes), DSG-40902.2 (the primary), DSG-40902.3 (the start call)
- **What it does:** Sets what the idle widget offers.
- **Rules and edge cases:**
  - 1. The idle widget offers four buttons from a constant, 15, 25, 45 and 60 minutes, and marks 25 as primary. It never reads the saved timer settings (the focus length, the break length, auto break), so a person who set 50 minutes in their settings still sees 25 as the primary choice.
  - 2. The start call is `timer.start({ plannedMinutes: m })`. The engine fills the other fields with its own defaults (break 5, long break and so on) or the provider's cached preferences (`410`, AMB-41000 notes that the cache is read once). So the widget's button and the settings page can start different breaks.
  - 3. The `loading` prop on each button is the constant `false`, so a double click on a slow start sends two start calls. The engine accepts the first and the provider ignores or replaces the second (see `410`). The button does not show a pending state.
  - 4. The start call result is discarded with `void`, so a failure (the server session create) shows no message in the widget.
  - 5. The text says "The timer keeps running and notifies you, even if you leave this page". The notification depends on the permission state and on the provider being mounted in the app shell. The widget makes the claim without checking.
  - 6. The proposal: the primary button is the saved focus length, the other buttons are fixed steps around it, the button shows a pending state, an error shows a toast, and the claim text appears only when notifications are allowed.
  - 7. A test saves 50 minutes and expects 50 as the primary button.
- **Data:** the saved timer settings (existing).
- **API and events:** the provider's `start`.
- **UI:** the idle widget.
- **Repo placement:** `apps/web/src/components/dashboard/TimerWidget.tsx`.
- **Dependencies:** DSG-40901.
- **Acceptance:**
  - [ ] The primary minutes follow the settings.
  - [ ] A pending state blocks a second click.
  - [ ] A failed start shows a message.
  - [ ] The notify text matches the permission.
  - [ ] A test covers the saved 50.
- **Test plan:** component test (settings 50, double click, a rejected start), manual script (save 50 minutes and open the home page).
- **Sources:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `apps/web/src/lib/use-global-timer.tsx`.
- **Baseline:** `[x]` the constant minutes, the constant `false` loading prop, the discarded promise and the fixed claim text as read; `[ ]` the settings and a pending state. Nothing was run.
- **Arabic and RTL:** Button labels use "N min" with a translated unit and a locale digit. The row of buttons mirrors.

### DSG-40903 A paused break, a hidden second hand and a clock in the browser's locale

- **Parent / sub-features:** child of DSG-40900, children DSG-40903.1 (the controls), DSG-40903.2 (the text), DSG-40903.3 (the read-out)
- **What it does:** Sets the controls and the words in the running panel.
- **Rules and edge cases:**
  - 1. The panel offers Pause, Resume and End in every running phase. During a break the primary action is also Pause, and a pause of a break is allowed by the engine (it keeps `pausedPhaseWasBreak`). The label says "Pause" and the badge says the phase, so a person cannot tell whether they pause the break or the next focus.
  - 2. "End" during a break calls `cancel`, which in `410` sends a PATCH for a session that is already settled (AMB-41000). The button label says "End" for a break that has already paid the session, and the panel gives no hint that the focus is kept.
  - 3. The clock text is `aria-hidden`, and the ring label carries "phase, clock remaining". The label changes every second, so a reader that follows the node may speak it every second (a reading, depends on the reader). A better label updates each minute, or on pause and phase change only.
  - 4. The break line reads "Ends at" with `toLocaleTimeString([], ...)`, which uses the browser locale. It shows a 12 hour clock for some locales and 24 hour for others, while the focus page's "done by" line uses 24 hour (`411`, AMB-41103). The two screens disagree for one person.
  - 5. The focus line reads "Cycle N, auto-break on" with a separator dot, in English text inside the component. These strings are not in the translation table.
  - 6. The proposal: say "Pause break" or "Pause focus", show a short note on End during a break, move the strings to the translation table and format the time through the shared locale helper.
  - 7. A test renders a paused break and expects the label to name the break.
- **Data:** none.
- **API and events:** the provider's `pause`, `resume` and `cancel`.
- **UI:** the running panel.
- **Repo placement:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** DSG-40902.
- **Acceptance:**
  - [ ] The pause label names the phase.
  - [ ] End during a break says what it does.
  - [ ] The ring label changes less often.
  - [ ] The time uses the shared locale format.
  - [ ] Strings are translated.
- **Test plan:** component test (a paused break and an End in a break), manual script (a reader on the running panel).
- **Sources:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `packages/core/src/focus-timer/index.ts`.
- **Baseline:** `[x]` the same Pause label in both phases, the one second label, the browser locale time and the English strings as read; `[ ]` the new labels and the locale helper. The reader speech is not tested.
- **Arabic and RTL:** The time and the cycle number use locale digits. The action row mirrors, and the Open Focus link sits at the end side.

### DSG-40904 A waiting-for-break state that no view shows and nothing can continue

- **Parent / sub-features:** child of DSG-40903, children DSG-40904.1 (the state), DSG-40904.2 (the views), DSG-40904.3 (the call)
- **What it does:** Sets what the widget and the chip do when a focus block ends with auto-break off.
- **Rules and edge cases:**
  - 1. The engine has five phases. With `autoBreak` off, a finished focus block parks in `awaiting_break` (engine line 288), so that the person chooses to continue. The provider exposes `continueToBreak` (line 269), which starts the break.
  - 2. No component calls `continueToBreak`. A search of the web app finds only its definition in the provider. So the state has no control that leaves it, apart from starting a new timer or ending it.
  - 3. The widget treats running as focusing, breaking or paused only. In `awaiting_break` it shows the idle quick-start block ("Start a focus block" and four buttons). The person who just finished 25 minutes sees an offer to start another, and no break offer.
  - 4. The nav chip hides itself in both `idle` and `awaiting_break`. So during this state the whole page shows no sign of the timer.
  - 5. The phase label for the state comes from `describePhase`. It is built for the nav and focus views, and the widget never shows it in this state.
  - 6. The proposal: in `awaiting_break` the widget shows "Focus complete" with two buttons, "Start break" (calls `continueToBreak`) and "Skip break" (a new focus or idle). The chip shows a small dot, and the state ends after a set time (a proposal for the owner of the engine to set).
  - 7. A test puts the provider in `awaiting_break` and expects a button that calls `continueToBreak`.
- **Data:** none.
- **API and events:** none.
- **UI:** the widget, the chip.
- **Repo placement:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `apps/web/src/components/TimerChip.tsx`.
- **Dependencies:** DSG-40903.
- **Acceptance:**
  - [ ] The widget shows a state for the wait.
  - [ ] A button continues to the break.
  - [ ] A skip choice exists.
  - [ ] The chip shows the wait.
  - [ ] A test covers the state.
- **Test plan:** component test (the provider in `awaiting_break` and a click on Start break), manual script (turn auto-break off, finish a short block, read the home page).
- **Sources:** `apps/web/src/components/dashboard/TimerWidget.tsx`, `apps/web/src/components/TimerChip.tsx`, `apps/web/src/lib/use-global-timer.tsx`, `packages/core/src/focus-timer/index.ts`.
- **Baseline:** `[x]` the state in the engine, the provider function with no caller and the chip and widget handling as read, and an engine test for the park; `[ ]` any control in the web app. Nothing was run.
- **Arabic and RTL:** The two buttons are translated and mirror in RTL.
