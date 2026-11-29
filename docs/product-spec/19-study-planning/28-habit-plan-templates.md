# 19.28 If-then plan templates

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/implementation-intentions/content.ts` (397 lines): `PlanTemplate` at line 17 (id, domain, habitName, triggerKind, triggerFrame with [bracket] slots, actionFrame, commonObstacle, obstacleResponseFrame, complexity factor), `CANONICAL_PLAN_TEMPLATES` at line 34, `ObstacleEntry` and `OBSTACLE_LIBRARY` at lines 288 and 295, `AUTOMATICITY_CURVE_DEFAULTS` at line 359 (asymptote 100, reference median 66 days, range 18 to 254 days), the validating schema with `complexityFactor` between 0.25 and 3 and trigger kinds time, place, event, internal_state, `getPlanTemplateById` line 390, `listTemplateDomains` line 395. The templates are English frames. Arabic templates do not exist, a finding.

### PLN-344 A template fills slots the learner chooses

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A template is a frame with [bracket] slots, and the plan is created only when every slot is filled by the learner.
- **Rules and edge cases:**
  - 1. 1. `triggerFrame` marks open slots with square brackets.
  - 2. 2. A plan with an unfilled slot cannot be saved.
  - 3. 3. The refusal names the slot.
  - 4. 4. The learner may edit the whole sentence after the slots are filled.
  - 5. 5. The learner's own words are stored, not the frame.
  - 6. 6. A template id is stored with the plan so the source is known.
  - 7. 7. A template never fills a slot on its own.
  - 8. 8. A test saves a plan with one slot open and asserts a named refusal.
- **Data:** a plan row with `template_id` (`new`) `[unverified]` whether one exists.
- **API and events:** none. Events: `plan.created` (`new`).
- **UI:** a slot-filling form.
- **Repo placement:** `packages/core/src/implementation-intentions/content.ts`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] Open slots block saving.
  - [ ] The learner's words are stored.
- **Test plan:** an open-slot test; a stored-words test; a template-id test.
- **Sources:** `packages/core/src/implementation-intentions/content.ts:17`.
- **Baseline:** `[~]` templates exist, saving rules `[unverified]`.
- **Arabic and RTL:** Slots sit inside sentences, so each slot keeps its own direction.

### PLN-345 The template bank is validated at import

- **Parent / sub-features:** PLN-344.
- **What it does:** A malformed template stops the build, not the learner.
- **Rules and edge cases:**
  - 1. 1. `VALIDATED_PLAN_TEMPLATES` parses every template with a schema at import.
  - 2. 2. A template with an empty field fails.
  - 3. 3. A complexity factor outside 0.25 to 3 fails.
  - 4. 4. A trigger kind outside time, place, event, internal_state fails.
  - 5. 5. The failure is at load, so the app fails fast in tests, not mid use.
  - 6. 6. Template ids are unique, `[unverified]` whether checked.
  - 7. 7. A test mutates one template field and asserts the parse fails.
  - 8. 8. A test asserts all ids are unique.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/implementation-intentions/content.ts:385`.
- **Dependencies:** PLN-344.
- **Acceptance:**
  - [ ] A bad field fails.
  - [ ] Ids are unique.
- **Test plan:** an empty-field test; a range test; a unique-id test.
- **Sources:** `packages/core/src/implementation-intentions/content.ts:385`.
- **Baseline:** `[x]` the schema exists, the unique-id check is `[unverified]`.
- **Arabic and RTL:** Not applicable.

### PLN-346 Finding templates by domain

- **Parent / sub-features:** PLN-344.
- **What it does:** A learner browses templates by domain and opens one by id.
- **Rules and edge cases:**
  - 1. 1. `listTemplateDomains` returns each domain once, sorted.
  - 2. 2. `getPlanTemplateById` returns the template or undefined.
  - 3. 3. An unknown id shows a plain not found message, not a crash.
  - 4. 4. A domain with no templates is not listed.
  - 5. 5. The list never reorders by popularity or any learner data.
  - 6. 6. Domain names are shown as written, with Arabic names a `proposal`.
  - 7. 7. A test lists domains and asserts sorted and unique.
  - 8. 8. A test looks up an unknown id and asserts undefined and a message.
- **Data:** none.
- **API and events:** none.
- **UI:** a domain list and a template list.
- **Repo placement:** `packages/core/src/implementation-intentions/content.ts:390`.
- **Dependencies:** PLN-344.
- **Acceptance:**
  - [ ] Domains are sorted and unique.
  - [ ] An unknown id is handled.
- **Test plan:** a sorted test; an unknown-id test; an empty-domain test.
- **Sources:** `packages/core/src/implementation-intentions/content.ts:395`.
- **Baseline:** `[x]` the functions exist.
- **Arabic and RTL:** A domain list in Arabic needs translated names, a gap.

### PLN-347 The obstacle library

- **Parent / sub-features:** PLN-344.
- **What it does:** A plan can name the obstacle it will most likely meet and a response for it.
- **Rules and edge cases:**
  - 1. 1. An obstacle has an id, a category, the obstacle text and a response pattern.
  - 2. 2. A template links to its common obstacle by text, `[unverified]` whether by id.
  - 3. 3. The learner may choose another obstacle or write one.
  - 4. 4. The response is an if-then sentence the learner can edit.
  - 5. 5. An obstacle is never shown as a failing of the learner.
  - 6. 6. The library is read only data.
  - 7. 7. A custom obstacle is stored on the plan, not added to the library.
  - 8. 8. A test lists obstacles and asserts each has all four fields.
- **Data:** a plan obstacle field.
- **API and events:** none.
- **UI:** an obstacle picker.
- **Repo placement:** `packages/core/src/implementation-intentions/content.ts:295`.
- **Dependencies:** PLN-344.
- **Acceptance:**
  - [ ] Every obstacle has four fields.
  - [ ] A custom obstacle stays on the plan.
- **Test plan:** a four-field test; a custom test; a read-only test.
- **Sources:** `packages/core/src/implementation-intentions/content.ts:288`.
- **Baseline:** `[x]` the library exists.
- **Arabic and RTL:** Obstacle texts are English only, a gap.

### PLN-348 How long a habit takes, stated honestly

- **Parent / sub-features:** PLN-344.
- **What it does:** The product shows the habit timing range and never promises a day.
- **Rules and edge cases:**
  - 1. 1. The defaults give a reference median of 66 days and a range of 18 to 254 days.
  - 2. 2. The screen shows the range, not only the median.
  - 3. 3. The screen says it is from one study of a group, `[unverified]` wording, and not a promise.
  - 4. 4. A template with a complexity factor above 1 shows a longer estimate and says why.
  - 5. 5. No end date is set from the estimate.
  - 6. 6. A missed day is not shown as a reset.
  - 7. 7. The estimate is local and never shared.
  - 8. 8. A test asserts the shown range equals 18 to 254 and no date is produced.
- **Data:** none.
- **API and events:** none.
- **UI:** an estimate line.
- **Repo placement:** `packages/core/src/implementation-intentions/content.ts:359`.
- **Dependencies:** PLN-344.
- **Acceptance:**
  - [ ] The range is shown.
  - [ ] No promise is made.
- **Test plan:** a range test; a complexity test; a no-date test.
- **Sources:** `packages/core/src/implementation-intentions/content.ts:359`.
- **Baseline:** `[x]` the defaults exist, the screen is `[unverified]`.
- **Arabic and RTL:** Numbers use the user's numerals.

### PLN-349 Plan templates stay free and local

- **Parent / sub-features:** PLN-344.
- **What it does:** Templates are bundled, cost nothing and need no account.
- **Rules and edge cases:**
  - 1. 1. The bank ships with the app.
  - 2. 2. No template is fetched from a service.
  - 3. 3. No template is behind a purchase.
  - 4. 4. A template can be copied and edited freely.
  - 5. 5. Template use is counted by id on device only.
  - 6. 6. Counts are never sent.
  - 7. 7. Removing a template from a later release does not remove learner plans made from it.
  - 8. 8. A test builds the app offline and asserts the bank loads.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/implementation-intentions/content.ts`.
- **Dependencies:** PLN-344.
- **Acceptance:**
  - [ ] The bank loads offline.
  - [ ] Plans outlive removed templates.
- **Test plan:** an offline test; a removed-template test; a no-send test.
- **Sources:** `packages/core/src/implementation-intentions/content.ts:34`.
- **Baseline:** `[x]` bundled by construction.
- **Arabic and RTL:** Not applicable.
