# 08.413 Ambient focus: the standard session friction gate, a timer that runs behind it and transitions that throw

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The gate machine is `createFrictionGate`, `tickGate` and `tickBreath` in `packages/core/src/focus.ts` (constants at lines 18 to 25, the reducer at line 127, `tickBreath` at line 254). The page uses it in `apps/web/app/focus/page.tsx`: `armGate` (line 540), `finishGate` (line 555), the two buttons (lines 870 and 877) and the overlay (line 888 onward). The log route is `POST /api/friction` (`apps/web/src/server/handlers/friction/route.ts`) and the Max Focus gate is a separate component (`MaxFocusExitGate`, lane 37). The page timer is `411` and the blocked attempt report is `400`. All claims are a reading of the code and nothing was run.

### AMB-41300 A gate of about 68 seconds that the timer ignores

- **Parent / sub-features:** child of AMB-41200, children AMB-41300.1 (the length), AMB-41300.2 (the clock), AMB-41300.3 (the text)
- **What it does:** Sets how long the gate takes and what happens to the session while it runs.
- **Rules and edge cases:**
  - 1. The machine has a 10 second countdown (`COUNTDOWN_SECONDS`), then three breaths of a 4-7-8 cycle (4, 7 and 8 seconds, 19 seconds each, `BREATHS_REQUIRED` is 3), then the written reflection. The first tick only moves from armed to countdown. So the screen holds the person for 1 + 10 + 57 = 68 ticks, about 68 seconds, before the text box appears.
  - 2. The page drives the gate with a 1 second interval started when `gate` is set. The session timer on the same page keeps running in its own interval. A person who arms the gate with 40 seconds left reaches the reflection after the session has ended.
  - 3. When the session reaches zero, the tick calls `endSession(true, ...)`. Its `finally` block clears the gate and the reflection text (`411`, AMB-41102). So the overlay vanishes in the middle of a sentence, the text is gone, and the XP toast says the session was completed. The person asked to end early and is paid for finishing, and nothing explains it.
  - 4. A different order is also possible: the person finishes the gate with "Abort the session" at the same second that the timer ends. Both paths call `endSession`. The shared `endingRef` stops the second one, so the first caller decides if the row is completed or not.
  - 5. The countdown text says the gate "is not a punishment" and quotes the prompt. The overlay has no time estimate. A person cannot tell that the gate takes over a minute.
  - 6. The proposal: pause the page's end timer while a gate is open, or end the gate when the timer ends and keep the person's text in a draft. The owner of the rules picks one, and the text shows the steps ("Step 1 of 3").
  - 7. A test arms the gate with 5 seconds left and expects the written rule.
- **Data:** none.
- **API and events:** none new.
- **UI:** the overlay.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `packages/core/src/focus.ts`.
- **Dependencies:** AMB-41200.
- **Acceptance:**
  - [ ] The timer and the gate follow one rule.
  - [ ] The text is not lost at the end of the timer.
  - [ ] The steps and the length are shown.
  - [ ] The rule is written down.
  - [ ] A test covers an arm near the end.
- **Test plan:** unit (the number of ticks from armed to reflection), component test (arm the gate and advance the clock past the session end), manual script (a 1 minute session and the gate at 40 seconds).
- **Sources:** `apps/web/app/focus/page.tsx`, `packages/core/src/focus.ts`.
- **Baseline:** `[x]` the 10 second countdown, the three 19 second breaths, the independent timer interval and the cleared gate in `endSession` as read; `[ ]` a shared rule. The 68 second figure is a count of ticks from the code, not timed.
- **Arabic and RTL:** The step words are translated. The countdown digits use locale digits.

### AMB-41301 A full screen overlay that is not a dialog

- **Parent / sub-features:** child of AMB-41300, children AMB-41301.1 (the role), AMB-41301.2 (the focus), AMB-41301.3 (the live text)
- **What it does:** Makes the gate usable with a keyboard and a reader.
- **Rules and edge cases:**
  - 1. The overlay is a `div` with `fixed inset-0 z-50`. It has no `role="dialog"`, no `aria-modal`, no label and no focus trap. The page behind it stays in the tab order, so Tab from the text box can land on the "End early" button under the overlay.
  - 2. Only the reflection phase moves focus (the text box has `autoFocus`). In the countdown and breathing phases focus stays on the button that opened the gate, which is hidden by the overlay. A keyboard user has nowhere to go until the reflection.
  - 3. The countdown number (a very large digit) and the breath label change every second, and neither is in a live region. A reader says nothing during the 68 seconds, then finds a text box.
  - 4. The gate has no Escape key. That is intended, since the gate must not be skipped, and it needs a visible explanation of the one way out ("Abort the session", which appears only in the reflection phase).
  - 5. The breathing circle uses the `breathe` CSS class. Whether that animation stops under the reduced motion setting is not shown in this file (a gap, to check in the stylesheet).
  - 6. The proposal: `role="dialog"`, `aria-modal`, a label from the phase heading, focus moved to the dialog at the start and restored to the opening button at the end, a polite live region that announces the phase changes (not every second), and the reduced motion rule for the circle.
  - 7. A test opens the gate and expects the focus to be inside it and a label on it.
- **Data:** none.
- **API and events:** none.
- **UI:** the overlay.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-41300.
- **Acceptance:**
  - [ ] The overlay is a labeled modal dialog.
  - [ ] Focus is trapped and restored.
  - [ ] Phase changes are announced.
  - [ ] Reduced motion stops the circle.
  - [ ] A test checks focus.
- **Test plan:** component test (open the gate and read the active element and the role), manual script (a screen reader through the whole gate).
- **Sources:** `apps/web/app/focus/page.tsx`.
- **Baseline:** `[x]` the plain `div` overlay, the single `autoFocus` and the absence of live regions as read; `[ ]` the dialog semantics. The stylesheet was not opened for the reduced motion rule.
- **Arabic and RTL:** The overlay text is centred and mirrors safely. The breath labels are translated.

### AMB-41302 A gate that throws when a button is pressed twice

- **Parent / sub-features:** child of AMB-41300, children AMB-41302.1 (the reducer), AMB-41302.2 (the handler), AMB-41302.3 (the resume)
- **What it does:** Sets what happens when the page sends an action that the machine does not allow.
- **Rules and edge cases:**
  - 1. `tickGate` throws a `GateError` for any action that does not fit the phase (the core comment calls this the design). The page's `finishGate` calls `tickGate(gate, { type: 'reflect', ... })` or `{ type: 'abort' }` before its `try` block. A second press while the first is still running finds the phase already `outcome`, and the reducer throws.
  - 2. The call is inside an async function that the buttons start with `void`, so the throw becomes an unhandled rejection and not a message. The first press has already posted the log, so the state stays consistent, and the console shows an error.
  - 3. The machine has a `resume` action for the proceeded outcome and a `disarm` action to cancel before the countdown. The page uses neither. It waits 600 ms and sets the gate to null (a `setTimeout`), and it has no way to cancel the gate once it is armed, which is the stated design.
  - 4. The 600 ms timer is not cleared if the page unmounts, and it calls `setGate` on an unmounted component (harmless in current React, and still untidy).
  - 5. The log call is best effort: a failure is swallowed (`catch {}`). The route is the append-only honesty log. A failed call leaves a proceeded or aborted gate with no row, and nothing says so. The log's GET shows only the last 20 rows.
  - 6. The proposal: the handler returns early when a gate action is already in flight (a `pending` flag), the buttons are disabled then, a failed log call keeps a retry in a local queue, and the page dispatches `resume` through the machine.
  - 7. A test presses the proceed button twice and expects one log row and no unhandled error.
- **Data:** the `friction_events` rows (existing).
- **API and events:** `POST /api/friction`.
- **UI:** the reflection buttons.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-41301.
- **Acceptance:**
  - [ ] A double press sends one row.
  - [ ] No unhandled rejection.
  - [ ] A failed log call is retried.
  - [ ] `resume` is dispatched.
  - [ ] A test covers the double press.
- **Test plan:** component test (two quick clicks and a failing log call), manual script (click proceed twice and read the console).
- **Sources:** `apps/web/app/focus/page.tsx`, `packages/core/src/focus.ts`, `apps/web/src/server/handlers/friction/route.ts`.
- **Baseline:** `[x]` the throwing reducer, the `tickGate` call outside the `try`, the unused `resume` and `disarm`, and the swallowed log error as read; `[ ]` a pending flag and a retry. The unhandled rejection is a reading of the call order.
- **Arabic and RTL:** None for the code. The retry notice is translated.

### AMB-41303 What the log keeps and what the route lets in

- **Parent / sub-features:** child of AMB-41300, children AMB-41303.1 (the fields), AMB-41303.2 (the checks), AMB-41303.3 (the read)
- **What it does:** Sets what a gate run leaves behind.
- **Rules and edge cases:**
  - 1. The route takes a trigger (`break_focus`, `relapse` or `distraction`), an optional `proceeded` flag, a reflection, a session id and `delaySec`. It stores a row with `proceeded` false unless the flag is exactly true.
  - 2. The route refuses a proceed with no reflection (400, "Proceeding requires the written reflection"). The reflection is trimmed and stored, with no maximum length in the schema, so a very large text is accepted (the request body limit of the platform is the only bound; to confirm).
  - 3. `delaySec` defaults to 10 when it is missing. A run that sent no delay shows as ten seconds, and the countdown is ten seconds, so a missing value looks like a real one. The page always sends the measured delay, which starts at the arm time and so includes the whole 68 seconds.
  - 4. The `distraction` trigger exists in the schema and is used by the extension report (`400`). The page's two buttons send `break_focus` and `relapse` only.
  - 5. The session id is not checked against the table, so a row can point at a session that does not exist, and the foreign key (if any) decides (a schema reading to confirm).
  - 6. The GET returns the 20 newest rows with no filter and no paging, and has no `withRoute` wrapper (it is a plain function), so an error there skips the shared error format.
  - 7. A test posts a missing delay and a large reflection and expects the written rules.
- **Data:** `friction_events` (existing).
- **API and events:** `GET /api/friction`, `POST /api/friction`.
- **UI:** the honesty log on the page, if any.
- **Repo placement:** `apps/web/src/server/handlers/friction/route.ts`.
- **Dependencies:** AMB-41302.
- **Acceptance:**
  - [ ] The reflection has a maximum length.
  - [ ] A missing delay is stored as unknown.
  - [ ] The session id is checked.
  - [ ] GET uses the shared wrapper and can page.
  - [ ] A test covers the checks.
- **Test plan:** unit (the route with no delay, with a 100 000 character reflection and with an unknown session id), manual script (post with curl).
- **Sources:** `apps/web/src/server/handlers/friction/route.ts`, `apps/web/app/focus/page.tsx`.
- **Baseline:** `[x]` the default of 10, the proceed rule, the missing length limit and the unwrapped GET as read; `[ ]` the limits and the paging. The foreign key behaviour is not checked.
- **Arabic and RTL:** The reflection can be in any language and is stored as is. The log view takes its own direction per row.

### AMB-41304 A relapse button that sits next to a leave button and means the opposite

- **Parent / sub-features:** child of AMB-41300, children AMB-41304.1 (the labels), AMB-41304.2 (the outcome), AMB-41304.3 (the words)
- **What it does:** Sets what the two buttons say and do.
- **Rules and edge cases:**
  - 1. The running panel has "End early, friction gate" and "Log relapse, friction gate". Both open the same gate with a different trigger. The gate's first line differs only slightly ("Ending early?" and "Before you go back...").
  - 2. After a relapse trigger, "proceed" keeps the session running and "Abort" closes it with `completed: false`. For a break trigger the same two outcomes apply. So the trigger changes only the log row and one line of text, and the person ends in the same two states.
  - 3. "Relapse" has no definition on the page. A learner can read it as "I got distracted", and it is a charged word for a study timer. The page elsewhere promises calm and no shaming (the outcome text says "No guilt").
  - 4. The leak count and the relapse log are two counts of related things. A tab switch is a leak and a log row is a relapse, and the two do not meet in one view. The history list shows leaks only (`397`).
  - 5. The button labels carry an arrow character in the source (the end early label), which is non-ascii text in a label that a reader says as "right arrow".
  - 6. The proposal: one button "I want to stop", with the choice of the reason inside the gate (leaving or got distracted), a plain word for a relapse ("I got pulled away"), and one place that shows leaks and gate outcomes together.
  - 7. A test opens the gate from each label and expects the written trigger in the log row.
- **Data:** none new.
- **API and events:** `POST /api/friction`.
- **UI:** the two buttons and the gate title.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-41303.
- **Acceptance:**
  - [ ] One entry button, a reason inside.
  - [ ] The wording is plain and calm.
  - [ ] Leaks and gate results share a view.
  - [ ] No arrow in the label text.
  - [ ] A test covers both reasons.
- **Test plan:** component test (open the gate each way and read the posted trigger), manual script (read both labels with a screen reader).
- **Sources:** `apps/web/app/focus/page.tsx`, `packages/core/src/focus.ts`.
- **Baseline:** `[x]` the two buttons, the same two outcomes and the arrow in the label as read; `[ ]` one entry and the plain wording. The word choice is a proposal for the owner of the copy.
- **Arabic and RTL:** The arrow flips or is dropped in RTL. The relapse word needs a gentle translation checked by a native speaker.
