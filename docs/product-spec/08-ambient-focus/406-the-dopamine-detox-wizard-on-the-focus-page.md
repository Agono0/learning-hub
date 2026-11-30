# 08.406 Ambient focus: the dopamine detox wizard on the focus page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The wizard is the last block of `apps/web/app/focus/page.tsx` (the `detox` query, the `detoxStep` mutation and the "Dopamine detox wizard" panel). Its data is `apps/web/src/server/handlers/onboarding/detox/route.ts`, which keeps the state in `user_settings.detoxWizard`. The route contract has an entry in the 25 lane (PLAT-1494) and is not repeated here. This file covers what the person sees and what each step claims. The distraction list the third step points at is in `404-the-distraction-log-and-the-device-owner-panel.md`.

### AMB-40600 Ten steps that the person ticks and the app never checks

- **Parent / sub-features:** child of AMB-900, children AMB-40600.1 (the steps), AMB-40600.2 (the proof), AMB-40600.3 (the honest label)
- **What it does:** Sets what "Mark done" means for each of the ten steps, since the route accepts any known step id with no evidence.
- **Rules and edge cases:**
  - 1. The ten step ids are `why`, `baseline`, `list`, `remove`, `phone_room`, `grayscale`, `notify`, `dopamine_menu`, `ifthen` and `first_session`. Each has a label and one line of detail.
  - 2. The button posts the step id with `done: true`. The route checks only that the id is known, then merges `{[id]: true}` into the stored state.
  - 3. Seven steps are about the phone or the person's habits (remove a trigger, grayscale, notifications) that no code can see, so a plain tick is the only possible record. The panel says "one-time setup" and no more.
  - 4. The step `list` says "Confirm the distraction list", and it can be ticked with an empty list. The step `first_session` says "Run one focus session with the friction gate on", and it can be ticked without any session.
  - 5. The two steps with something to check are checked by the app when they can be: `list` is ready when the list has a row, and `first_session` when a friction gated session exists. The button for a checkable step is disabled with the reason when the check fails.
  - 6. The text on the panel says which steps are self reported, so the count "3/10" is not read as a measured result.
  - 7. A step that is ticked can be unticked. The route already accepts `done: false`, and the panel offers no control for it.
- **Data:** `user_settings.detoxWizard`, a map of step id to boolean.
- **API and events:** `POST /api/onboarding/detox { step, done }`.
- **UI:** the wizard panel; states: hidden, steps open, a step done.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/onboarding/detox/route.ts`.
- **Dependencies:** AMB-900, AMB-40400.
- **Acceptance:**
  - [ ] Checkable steps are checked.
  - [ ] A failed check shows the reason.
  - [ ] Self reported steps are labeled.
  - [ ] A tick can be undone.
  - [ ] The count is not called a measure.
- **Test plan:** component test (the list step with 0 and 1 rows), integration (post `done: false`).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/onboarding/detox/route.ts`.
- **Baseline:** `[x]` the ten ids, the unchecked merge of any known id and the `done: false` path as read; `[ ]` any check for `list` or `first_session`, any label for self report and an untick control.
- **Arabic and RTL:** Step labels and details are translated, and their quoted if-then line keeps its blanks in the person's language.

### AMB-40601 A wizard that disappears when the tenth tick lands

- **Parent / sub-features:** child of AMB-40600, children AMB-40601.1 (the hide), AMB-40601.2 (the memory), AMB-40601.3 (the reopen)
- **What it does:** Sets what happens at completion, since the panel is drawn only while the wizard is not done.
- **Rules and edge cases:**
  - 1. The panel condition is `detox.data && !detox.data.done`. The route sets `done` when every one of the ten ids is true.
  - 2. On the tenth tick the mutation refetches, the flag turns true and the whole panel is removed at once. There is no closing line, no thanks and no summary.
  - 3. After that the focus page has no way to show the steps again, so the "why" and the if-then plan the person made are not visible anywhere on it.
  - 4. The wizard does not store the person's words. The steps ask for a sentence (the why) and an if-then plan, and the route has no field for either. Only a boolean is kept.
  - 5. The last tick shows a short closing line for a few seconds, and the page keeps a quiet link such as "Review the setup" that reopens the list.
  - 6. The reopen shows the steps as done, and lets the person untick any of them.
  - 7. While the query loads nothing is drawn, so the panel appears late on a slow load and pushes nothing above it.
- **Data:** `detox.done` computed by the route.
- **API and events:** `GET /api/onboarding/detox`.
- **UI:** the wizard panel and a reopen link; states: loading, open, done, reopened.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-40600.
- **Acceptance:**
  - [ ] The last tick shows a closing line.
  - [ ] The steps can be reopened.
  - [ ] An untick works on the reopened list.
  - [ ] The page says that words are not kept, or keeps them.
  - [ ] A slow load shows no jump.
- **Test plan:** component test (nine then ten steps), manual script (finish the wizard and look for the steps).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/onboarding/detox/route.ts`.
- **Baseline:** `[x]` the hide condition, the route's `done` rule and the absence of a text field as read; `[ ]` a closing line and a reopen link.
- **Arabic and RTL:** The reopen link follows the page direction.

### AMB-40602 A count of ten that is a literal

- **Parent / sub-features:** child of AMB-40600, children AMB-40602.1 (the count), AMB-40602.2 (stored keys), AMB-40602.3 (the total)
- **What it does:** Sets how the progress figure is worked out, since the heading counts true values and prints a fixed "10".
- **Rules and edge cases:**
  - 1. The heading counts every true value in the stored state map and prints "/10" as text.
  - 2. The route builds the state with known ids only, so today the count equals the number of ticked steps. An old key from a removed step would still count.
  - 3. If a step is added or removed, the total in the heading is wrong until the text is changed, while the route's `done` rule follows the array.
  - 4. A state map with an old key set to true and nine real steps ticked shows "10/10" and still keeps the wizard open, because `done` needs all ten known ids.
  - 5. The heading counts only ids in the step list and prints the list length.
  - 6. The route's `done` and the heading's count share one helper.
  - 7. A test removes a step from the list and checks both numbers.
- **Data:** the state map and the step list.
- **API and events:** none new.
- **UI:** the wizard heading.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/onboarding/detox/route.ts`.
- **Dependencies:** AMB-40601.
- **Acceptance:**
  - [ ] The total comes from the list.
  - [ ] An old key is not counted.
  - [ ] One helper gives both numbers.
  - [ ] "10/10" and an open wizard cannot both show.
  - [ ] A test covers a removed step.
- **Test plan:** unit (the helper with an old key), component test (heading with nine steps).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/onboarding/detox/route.ts`.
- **Baseline:** `[x]` the literal "10", the true value count and the `done` rule over the known ids as read; `[ ]` a shared helper and the filter for old keys.
- **Arabic and RTL:** The figure "3/10" is shown with the locale's digits, with the slash kept in order.

### AMB-40603 A tick that fails without a word

- **Parent / sub-features:** child of AMB-40600, children AMB-40603.1 (the failure), AMB-40603.2 (the pending state), AMB-40603.3 (the order)
- **What it does:** Sets what the person sees while a tick is saved and when it fails.
- **Rules and edge cases:**
  - 1. The mutation has a success handler that refetches the wizard and no error handler. A failed post leaves the step open with no message.
  - 2. The button does not use the pending flag, so a double click sends two posts. The route merges the same key twice, so the result is the same and the cost is a second write.
  - 3. The row changes only after the refetch, so on a slow connection the button seems dead for the length of the two requests.
  - 4. A step is shown ticked as soon as the click lands (optimistic), and is put back with a short line if the post fails.
  - 5. The button is disabled while its own post is pending, and the other steps stay usable.
  - 6. The steps are an ordered list but can be ticked in any order, with no rule that one step needs another. The order is a suggestion, and the text says so.
  - 7. Ticked rows are dimmed to half opacity, which keeps the label readable for most themes and may fall below contrast on some (unverified in a render).
- **Data:** none new.
- **API and events:** `POST /api/onboarding/detox`.
- **UI:** the "Mark done" button and the row; states: idle, pending, failed, done.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-40602.
- **Acceptance:**
  - [ ] A failure shows a line.
  - [ ] The button is disabled while pending.
  - [ ] The tick shows at once and rolls back on failure.
  - [ ] Any order is allowed and stated.
  - [ ] Dimmed rows keep readable contrast.
- **Test plan:** component test (a rejected post, a double click), manual script (throttle the network and tick a step).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/onboarding/detox/route.ts`.
- **Baseline:** `[x]` the mutation with only a success handler, the button without a pending check and the half opacity on done rows as read; `[ ]` an error line, a disabled state and a roll back.
- **Arabic and RTL:** The step number and the button sit on the start and end sides, and swap in right to left.

### AMB-40604 Limits of the detox wizard

- **Parent / sub-features:** child of AMB-40603, children AMB-40604.1 (claims), AMB-40604.2 (scope), AMB-40604.3 (single user)
- **What it does:** Holds the limits of the wizard and its wording.
- **Rules and edge cases:**
  - 1. The wizard is a checklist with advice. It does not change the phone, turn on grayscale or turn off a notification.
  - 2. The text makes claims such as "color is the hook". They are advice from the design notes and are not shown to be proven, and this spec does not repeat them as facts.
  - 3. The state is one row for the app (`getSettingsRow` takes the first row and creates `default` if none exists), so two people on one install share one wizard.
  - 4. The wizard is shown on the focus page only. The onboarding flow elsewhere does not link to it (the onboarding files were not read in this pass).
  - 5. The first read creates the settings row as a side effect of a GET.
  - 6. No step has a due date or a reminder.
  - 7. The route's unknown step answer is 400 with the step name in the text.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the panel.
- **Repo placement:** `apps/web/src/server/handlers/onboarding/detox/route.ts`.
- **Dependencies:** AMB-40603.
- **Acceptance:**
  - [ ] No step claims a change on the phone.
  - [ ] Advice is marked as advice.
  - [ ] One row is stated as a single user setting.
  - [ ] A GET write is stated.
  - [ ] An unknown step gives 400.
- **Test plan:** integration (a GET on an empty database, a post with an unknown step).
- **Sources:** `apps/web/src/server/handlers/onboarding/detox/route.ts`, `apps/web/app/focus/page.tsx`.
- **Baseline:** `[x]` the single row lookup with creation on first read, the 400 for an unknown id and the absence of reminders as read; `[ ]` a check of the onboarding flow for a link.
- **Arabic and RTL:** No new direction rule.
