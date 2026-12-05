# 19.21 When the app thinks you study best, and why it will not act on a guess

**Status:** reachable - `packages/core/src/circadian/alertness.ts` exists and the import graph reaches it; `packages/core/tests/circadian-alertness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-240..247 (goals and motivation) and PLN-270..277 (time zones). Grounded in `packages/core/src/circadian/alertness.ts` (the `Chronotype` union of `morning_lark`, `intermediate` and `night_owl`, `HourlyAlertnessPoint`, `CognitiveWindows`, `CircadianSimulationResult`, `CaffeineDose`, `simulateCircadianAlertness` and `simulateCaffeineDecay`) and `packages/core/src/circadian/index.ts` (the TMR earcon generator and `calculateAudioRecallPauseMs`). The model is a simulation from stated inputs, not a measurement of a person, and this file keeps that distinction in every entry. Nothing here gives medical advice, and no entry reads or asks for a health condition.

### PLN-294 A chronotype a person picks, not one the app infers

- **Parent / sub-features:** PLN-240, area 19. Children PLN-295 (the curve), PLN-299 (what it will not do).
- **What it does:** A person says whether they are a morning person, an evening person or neither, and the app uses that answer rather than guessing from when they happen to open it.
- **Rules and edge cases:**
  - 1. The setting offers three values, matching the `Chronotype` union, and the default is `intermediate`.
  - 2. The app never infers a chronotype from usage times, and no code path sets it from observed activity.
  - 3. The setting states in one sentence that it only shifts a suggested window and changes nothing else.
  - 4. Changing it re-computes the suggested windows and does not move an existing plan block, per PLN-299.
  - 5. The setting is separate from the reminder times, and changing one does not change the other.
  - 6. A person who never opens the setting keeps `intermediate` and is never told they have a type.
  - 7. The words used are the person's own kind of words ("I am sharpest in the morning"), not a clinical label.
  - 8. A test sets each of the three values and asserts the default for an untouched account is `intermediate`, and a test asserts no usage-derived write exists.
- **Data:** a chronotype setting on the existing settings row (`proposal`), following the shape of the notification settings.
- **API and events:** `POST /api/settings/chronotype`. Events: none.
- **UI:** the setting with the three choices.
- **Repo placement:** `packages/core/src/circadian/alertness.ts` (exists).
- **Dependencies:** PLN-240.
- **Acceptance:**
  - [ ] Three values, default `intermediate`.
  - [ ] Never inferred from usage.
  - [ ] Changing it moves no plan block.
  - [ ] The wording is plain, not clinical.
- **Test plan:** a default test; a no-inference test; a plan-unchanged test.
- **Sources:** `packages/core/src/circadian/alertness.ts:11` (`Chronotype`).
- **Baseline:** `[~]` the union exists in core; there is no setting and no screen.
- **Arabic and RTL:** The three choices read as sentences and mirror; no clock time is shown in the setting itself.

### PLN-295 The alertness curve is a simulation, and the file says so

- **Parent / sub-features:** PLN-294. Children PLN-296 (windows), PLN-297 (caffeine).
- **What it does:** The app can draw an hour-by-hour alertness curve for a day, and every place it appears it is labelled as a model rather than as the person's state.
- **Rules and edge cases:**
  - 1. The curve comes from `simulateCircadianAlertness` over stated inputs, and the inputs are named on the screen that shows it.
  - 2. The label reads as a model ("a typical day for someone with this pattern"), never as a measurement of the person.
  - 3. The curve is not stored as a fact about the person and does not feed a score, a streak or a comparison.
  - 4. The output shape is `CircadianSimulationResult` with `HourlyAlertnessPoint` values, and a consumer reads those points rather than re-deriving them.
  - 5. A day with a stated wake time and sleep time produces the curve, and a missing wake time produces no curve rather than a default of 7am.
  - 6. The curve is never shown during onboarding as a promise about the person, and no copy implies the app knows when they are tired.
  - 7. No health condition, medication or diagnosis is asked for or stored anywhere in this feature.
  - 8. A test asserts the curve is absent when the wake time is missing, and a test asserts no write path stores a curve as a person attribute.
- **Data:** none stored.
- **API and events:** a pure function call; no route.
- **UI:** the curve on the planning screen, behind a detail view.
- **Repo placement:** `packages/core/src/circadian/alertness.ts:55` (exists).
- **Dependencies:** PLN-294.
- **Acceptance:**
  - [ ] Inputs are named wherever the curve appears.
  - [ ] The label is a model, never a measurement.
  - [ ] No wake time means no curve.
  - [ ] Nothing about health is collected.
- **Test plan:** the missing-wake-time test; a no-store test; a copy review.
- **Sources:** `packages/core/src/circadian/alertness.ts:28` (`CircadianSimulationResult`), `:55`.
- **Baseline:** `[~]` the simulation exists; no screen and no label rule.
- **Arabic and RTL:** The chart's time axis reads in one direction in both languages, per PLN-284, and the label sits above the chart.

### PLN-296 A suggested window, and the plan that does not move on its own

- **Parent / sub-features:** PLN-295. Children PLN-298.
- **What it does:** The app can suggest a window for focused work from the curve, and a suggestion is a suggestion until the person accepts it.
- **Rules and edge cases:**
  - 1. A window is a `CognitiveWindows` value with a start and an end, and it is offered, never applied.
  - 2. Accepting a window moves one block the person chose, and declining changes nothing.
  - 3. The suggestion states the hours it covers and how it was derived, in one line, with the chronotype named.
  - 4. A window that collides with an existing block or a fixed event is offered with the collision named, per PLN-110.
  - 5. A window shorter than the block's stated length is not offered, and the app says the day has no window long enough rather than shrinking the block.
  - 6. The suggestion appears at most once per week per plan, and a declined suggestion is not repeated for a stated period (`proposal`: 30 days).
  - 7. A plan with no chronotype set gets the `intermediate` windows and the screen says which pattern was assumed.
  - 8. A test accepts a window and asserts exactly one block moved, and a test declines and asserts the plan is byte-identical afterwards.
- **Data:** none beyond the existing plan blocks.
- **API and events:** the existing plan write path. Events: none.
- **UI:** the suggestion card.
- **Repo placement:** `packages/core/src/circadian/alertness.ts:20` (`CognitiveWindows`, exists) plus the plan write path.
- **Dependencies:** PLN-295, PLN-110.
- **Acceptance:**
  - [ ] A window is offered, never applied.
  - [ ] Accepting moves one block and declining changes nothing.
  - [ ] A collision is named before accepting.
  - [ ] A declined suggestion is not repeated for the stated period.
- **Test plan:** the one-block-moved test; the decline-unchanged test; a repeat-suppression test with a fake clock.
- **Sources:** `packages/core/src/circadian/alertness.ts:20`.
- **Baseline:** `[ ]` no suggestion path.
- **Arabic and RTL:** The card mirrors and the hours use the user's clock format with the zone named.

### PLN-297 Caffeine is a model, and the app does not coach it

- **Parent / sub-features:** PLN-295. Children PLN-298.
- **What it does:** A caffeine decay simulation exists in the codebase, and the product either states what it is used for or leaves it unused; it never tells a person what to drink.
- **Rules and edge cases:**
  - 1. `simulateCaffeineDecay` takes a `CaffeineDose` and returns a curve, and the file states that this is a model with a half-life input rather than a personal measurement.
  - 2. The app gives no intake advice, no dose recommendation and no warning about a health effect.
  - 3. If the simulation is surfaced at all, it is a chart of what a stated dose would do, labelled as a model, with the half-life shown as the assumption.
  - 4. No caffeine log is required to use any other feature, and no feature is gated behind logging intake.
  - 5. Nothing about caffeine is stored as a health record, and no entry asks for a medical condition.
  - 6. The chart is off by default and has no notification attached to it.
  - 7. A person's intake is never compared with anyone else's, and no summary ranks it.
  - 8. A test asserts no notification kind is emitted from the caffeine path, and a test asserts the half-life appears in the chart's assumption line.
- **Data:** none stored.
- **API and events:** a pure function call; no route.
- **UI:** the chart, if shown, behind a detail view.
- **Repo placement:** `packages/core/src/circadian/alertness.ts:170` (exists).
- **Dependencies:** PLN-296.
- **Acceptance:**
  - [ ] No intake advice or dose recommendation exists.
  - [ ] The half-life is shown as the assumption.
  - [ ] No feature is gated behind logging intake.
  - [ ] No notification comes from this path.
- **Test plan:** a no-notification test; an assumption-line test; a copy review for advice language.
- **Sources:** `packages/core/src/circadian/alertness.ts:36` (`CaffeineDose`), `:41`, `:170`.
- **Baseline:** `[~]` the simulation exists; nothing surfaces it.
- **Arabic and RTL:** The chart and its assumption line mirror; no unit is written in a script the reader cannot read.

### PLN-298 A plan that ignores the model entirely, and stays usable

- **Parent / sub-features:** PLN-296, PLN-297.
- **What it does:** A person who ignores every suggestion gets the same planner, and nothing about the app degrades or nags.
- **Rules and edge cases:**
  - 1. Every planning feature works with no chronotype set, no window accepted and no caffeine chart seen.
  - 2. No badge, streak or completion figure depends on accepting a suggestion.
  - 3. The suggestion card disappears for the stated period after a decline, per PLN-296, and does not return as a smaller card or a toast.
  - 4. No notification mentions the model, and the notification kinds in `packages/core/src/reminders/index.ts` gain nothing from it.
  - 5. A person who never sets a chronotype sees no question about it after onboarding is done.
  - 6. The settings screen states that the model is optional in one line, without a prompt to enable it.
  - 7. A test runs a full planning flow with the feature off and asserts no suggestion element is rendered and no notification is scheduled.
  - 8. A test asserts that accepting a suggestion is not recorded as an engagement metric that ranks a person.
- **Data:** none.
- **API and events:** none.
- **UI:** none; the absence is the feature.
- **Repo placement:** `packages/core/src/circadian/` (exists).
- **Dependencies:** PLN-296, PLN-297.
- **Acceptance:**
  - [ ] Every planning feature works with the model off.
  - [ ] No streak or badge depends on it.
  - [ ] A declined card does not return in another form.
  - [ ] No notification mentions it.
- **Test plan:** the full-flow-off test; a no-notification test; an engagement-metric test.
- **Sources:** `packages/core/src/reminders/index.ts` (`REMINDER_KINDS`), `packages/core/src/circadian/`.
- **Baseline:** `[~]` the code paths are separable; no test proves the off case.
- **Arabic and RTL:** The optional line is written in both languages and mirrors.

### PLN-299 Why the app will not move your plan for you

- **Parent / sub-features:** PLN-294, PLN-298.
- **What it does:** The file states the rule that the model never reschedules a person's work without their action, and why that rule exists.
- **Rules and edge cases:**
  - 1. No background job, sync or boot path moves a plan block because of the model, and the rule is stated in the file rather than implied by the code.
  - 2. The reason given is that a plan holds a person's own decisions and an unexplained move is worse than a missed suggestion.
  - 3. A person can move a block themselves at any time, and that move is recorded as theirs, per PLN-255.
  - 4. A model change, including a chronotype change, leaves every block where it is.
  - 5. The only automatic plan change in the product is the slippage recovery in PLN-180..189, which is a different feature with its own stated rules, and the two are not merged.
  - 6. A test changes the chronotype and asserts every block's start time is unchanged, and a test runs the boot path and asserts no plan write.
  - 7. A test asserts the slippage feature and the model share no code path that writes a block.
  - 8. The file states that this rule can be revisited only by the person's own choice, not by a product decision recorded elsewhere.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/circadian/` (exists).
- **Dependencies:** PLN-294, PLN-298, PLN-255.
- **Acceptance:**
  - [ ] Nothing moves a block automatically because of the model.
  - [ ] A chronotype change leaves blocks in place.
  - [ ] The slippage feature is separate and named.
  - [ ] The reason is written down.
- **Test plan:** the chronotype-change test; a boot-path-no-write test; a shared-code-path test.
- **Sources:** `packages/core/src/circadian/alertness.ts`, PLN-180..189 (slippage).
- **Baseline:** `[ ]` the rule is not stated.
- **Arabic and RTL:** Not applicable to the rule; any copy that states it mirrors.

### PLN-300 What the model does not know about you

- **Parent / sub-features:** PLN-299.
- **What it does:** The file lists what the simulation cannot see, so a person does not read a smooth curve as knowledge about their body.
- **Rules and edge cases:**
  - 1. It does not know sleep, illness, medication, shift work, a newborn at home, or a Ramadan or exam-week schedule unless the person states a wake time.
  - 2. It does not learn from a person's performance and does not adjust to them over time.
  - 3. It does not know the difference between tired and unmotivated, and the app does not pretend to, per PLN-254.
  - 4. It does not account for a time zone change beyond the local clock the person set, per PLN-270.
  - 5. It is not validated against any measurement of this app's users, and the file says so rather than citing a general result.
  - 6. The statement appears wherever the curve appears, in one sentence, not in a policy page.
  - 7. No wording in the app suggests the model is personalised, trained on the person, or improving.
  - 8. A test asserts the sentence is rendered with the chart and that the words "personalised", "learned" and "trained" do not appear in the feature's copy.
- **Data:** none.
- **API and events:** none.
- **UI:** the sentence beside the chart.
- **Repo placement:** `packages/core/src/circadian/` (exists).
- **Dependencies:** PLN-299.
- **Acceptance:**
  - [ ] The blind spots are named.
  - [ ] No learning or personalisation is claimed.
  - [ ] The sentence sits with the chart.
  - [ ] The forbidden words do not appear.
- **Test plan:** the sentence-present test; a forbidden-wording test; a copy review.
- **Sources:** `packages/core/src/circadian/alertness.ts` (the inputs the simulation takes).
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is written in both languages and sits above the chart in both.

### PLN-301 The earcon and the pause length, which are not a health feature

- **Parent / sub-features:** PLN-300, PLN-245.
- **What it does:** The repo has an audio cue generator and a pause-length function tied to a card's stability, and this entry states what they do and what they are not.
- **Rules and edge cases:**
  - 1. `generateTmrEarcon` produces a deterministic cue from a card id, and `calculateAudioRecallPauseMs` returns a pause from a stability value, and both are presentation aids.
  - 2. The earcon is off unless the person enables audio, and it respects the sound setting separately from motion and haptics, per PLN-282.
  - 3. The pause length is derived from the card's stability, not from the person's chronotype, and the two models are not combined.
  - 4. Neither function claims to improve recall, and no copy states an effect size.
  - 5. The earcon is short, has no spoken content, and carries no personal data.
  - 6. A person can turn audio off during a session, and turning it off does not end the session.
  - 7. A test asserts the earcon for one card id is identical across two calls, and a test asserts a higher stability never produces a shorter pause than a lower one within the stated range.
  - 8. A test asserts the pause length is unchanged by the chronotype setting.
- **Data:** none.
- **API and events:** none.
- **UI:** the audio setting.
- **Repo placement:** `packages/core/src/circadian/index.ts` (exists).
- **Dependencies:** PLN-300, PLN-282.
- **Acceptance:**
  - [ ] The earcon is deterministic and off by default.
  - [ ] The pause comes from stability only.
  - [ ] No effect is claimed.
  - [ ] Audio can be turned off mid-session.
- **Test plan:** the determinism test; a monotonic-pause test; a chronotype-independence test.
- **Sources:** `packages/core/src/circadian/index.ts:25` (`calculateAudioRecallPauseMs`), `:57` (`generateTmrEarcon`).
- **Baseline:** `[x]` both functions exist; the "not a health feature" statement does not.
- **Arabic and RTL:** The audio setting mirrors; the earcon carries no text.
