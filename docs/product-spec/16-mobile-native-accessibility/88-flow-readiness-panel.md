# 16.88 Flow readiness panel

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the flow readiness card, built for the focus page and currently off it, read from `FlowStatePanel.tsx`, the flow engine in core, the flow route, the focus page and `flow.test.ts`. Claims about research in code comments are repo text and were not verified.

### FLR-001 Flow zone rules

- **Parent / sub-features:** FLR-000 flow readiness. Children FLR-002, FLR-003.
- **What it does:** The exact rules that decide the zone, score and advice, so the screen and tests can use real numbers.
- **Rules and edge cases:**
  1. Verified inputs `SessionTelemetry`: accuracy 0 to 1 (required), average latency ms (optional, positive when given), expected latency ms (default 3000, floor 500 in the ratio), cards answered (optional, and nothing in the engine reads it), elapsed focus minutes, optional strain 1 to 5 (default 3).
  2. Verified zone order, first match wins: fatigue when elapsed is at least 85 minutes, or at least 60 minutes with accuracy under 0.65; anxiety when accuracy is under 0.70, or under 0.75 with a latency ratio over 1.4; boredom when accuracy is over 0.94 and the ratio is under 0.8; otherwise flow.
  3. Verified ultradian phase: under 45 minutes is peak focus, 45 to under 80 is sustained effort, 80 or more is restorative break due with 0 minutes left; the block length is 90 minutes (`ULTRADIAN_BLOCK_MINUTES`).
  4. Verified score: flow gives 85 + (1 - |accuracy - 0.85| / 0.15) * 15 (so 100 at accuracy 0.85); boredom gives 50 + accuracy * 20; anxiety gives max(10, accuracy * 60); fatigue gives max(5, 40 - (elapsed - 80)); then clamped 0 to 100.
  5. Verified defect: because the fatigue score depends on minutes past 80, a fatigue zone reached at 60 minutes with accuracy 0.60 scores 60 (40 - (60 - 80)), higher than an anxiety zone at the same accuracy (36). A fatigued learner gets a better score than an anxious one. Fix (proposal): cap the fatigue score at 40, so it is never above an anxiety score.
  6. Verified quirk: between 80 and 84 minutes the phase says 'restorative break due' while the zone can still be flow with 'continue'; the advice and the phase disagree. Fix (proposal): from 80 minutes the suggested action is take_rest.
  7. Verified: the challenge to skill ratio is rounded to 2 decimals and floored at 0.1; it is shown but does not decide the zone (the zone uses accuracy and latency ratio directly). Without a latency the ratio is 1 by construction and the evaluation says `latencyKnown: false`, so a surface can leave it out instead of showing a number nobody measured.
  8. Rule: the text states the rule used ('Accuracy under 70 percent') so the advice is explainable; no medical claim is made (the code comments cite 1982 and 1990 sources; they are repo claims, not verified here).
- **Data:** No stored data; `FlowStateEvaluation {zone, flowScore, challengeSkillRatio, latencyKnown, ultradianPhase, remainingFocusMinutes, recommendation, suggestedAction}`.
- **API and events:** `evaluateFlowState(telemetry)` (exists); `GET` and `POST /api/cognitive/flow-state` (exist).
- **UI:** Shown by FLR-002.
- **Repo placement:** packages/core/src/flow/index.ts (exists)
- **Dependencies:** FLR-002
- **Acceptance:**
  - [ ] Accuracy 0.85 at 20 minutes gives zone flow and score 100.
  - [ ] Accuracy 0.60 at 60 minutes gives fatigue and, after the fix, a score of 40 or less.
  - [ ] 84 minutes with good accuracy suggests take_rest after the fix.
  - [ ] Accuracy 0.96 with ratio 0.7 gives boredom.
  - [ ] Accuracy 0.69 gives anxiety.
- **Test plan:** Existing tests in `flow.test.ts` (4): 'identifies flow zone when accuracy and pacing are balanced', 'detects anxiety zone when accuracy drops or latency spikes', 'detects boredom zone when mastery is high and latency is very rapid', 'triggers restorative break when 90-minute ultradian limit is reached'. New: `flow_score_100_at_accuracy_0_85`, `fatigue_at_60min_accuracy_0_60_score_le_40` (expected fail today: 60), `fatigue_at_85min`, `anxiety_boundary_0_70_is_flow_or_anxiety` (0.70 is not anxiety, 0.699 is), `anxiety_via_latency_0_74_ratio_1_5`, `boredom_boundary_0_94`, `phase_boundaries_45_80`, `minute_82_suggests_rest_after_fix`, `strain_default_3`, `ratio_floor_0_1`.
- **Sources:** `apps/web/src/components/FlowStatePanel.tsx`, `packages/core/src/flow/index.ts`, `apps/web/src/server/handlers/cognitive/flow-state/route.ts`, `apps/web/app/focus/page.tsx` (line 716) and `packages/core/tests/flow.test.ts` (read).
- **Baseline:** `[x]` the engine and 4 tests exist (verified); the fatigue score cap and the 80 minute rest rule are `[ ]`.
- **Arabic and RTL:** Advice text exists in Arabic; the rule line shows percentages with the chosen digits.

### FLR-002 Flow panel for the focus page

- **Parent / sub-features:** FLR-001.
- **What it does:** What the card shows and what it really sends.
- **Rules and edge cases:**
  1. Verified in the change that wires it back (#5083): the card is mounted on the focus page, inside the standard tab's "more" block at the place 7848cb30b removed it, and it is handed the timer's own minutes (`plannedMinutes` minus `remaining`, 0 when no block runs). 7848cb30b had taken it off because its only caller passed no props, so it printed a default accuracy of 85 percent and one flow minute with nothing measured; the file was kept on disk for whoever wired a real source into it, which is what this entry now records (#2258, #5083).
  2. Verified controls: a minutes slider 1 to 90 (step 1) and an accuracy slider 30 to 100 (step 5), both labeled, starting at the timer's minutes (floor 1) and at the accuracy prop or 85 percent; the GET asks `/api/cognitive/flow-state?elapsedMinutes=&accuracy=` on every slider change (no debounce) and sends no card count.
  3. Verified: the 'Grade strain 1/5, 3/5, 5/5' buttons POST `{accuracy, elapsedFocusMinutes, subjectiveStrain}` and nothing else, so the grade is built from the sliders and the strain only. No latency and no card count are sent, because nothing on this page measures them.
  4. Verified: results show the zone badge (flow, boredom, anxiety, fatigue), recommendation, ultradian phase and minutes left, a score bar and number, and the suggested action; the challenge to skill ratio is appended only when the answer says its latency was real (`latencyKnown`), because without one the ratio is the neutral 1. Loading shows a pulse block; failure shows 'Flow assessment failed to load - check the connection and retry.' with no retry button.
  5. Verified gaps: the score bar has no progressbar role; `aria-pressed={false}` is set on action buttons that are not toggles; the zone is shown by text and color; the badge text uses the zone name from the server.
  6. Verified: the card says 'Based on the values in these sliders, not on measured review data.' in one line under the sliders, and takes its elapsed minutes from the focus timer. Accuracy is still the slider's value, because the focus page has no accuracy source; rule 10 records that.
  7. Rule: slider changes are debounced 300 ms before the GET.
  8. Rule: the strain buttons are a radio group of 5 values (1 to 5), not 3 fixed buttons, with one Grade button (proposal).
  9. Rule: failure has a Retry button; success announces the zone in a polite live region.
  10. Verified in the same change: the invented telemetry is gone from both handlers. `GET /api/cognitive/flow-state` passes `{accuracy, elapsedFocusMinutes}` only and requires `accuracy` with no default, in the web handler and in the parity handler at `apps/server/src/routes/cognitive.ts`; `averageLatencyMs` and `cardsAnswered` are optional in `sessionTelemetrySchema` and the engine reads no card count. What is still missing is a real accuracy source for the last review stretch (the focus page has none) and real latencies reaching `/focus` (`PracticeStudio`, `GenerationPracticeModal` and the memory palace record them on their own screens). When those exist the hand-set line comes off.
- **Data:** Component state `minutes`, `lastAccuracy`; no stored data.
- **API and events:** `GET /api/cognitive/flow-state?elapsedMinutes&accuracy` (accuracy required, no default) and `POST` with telemetry in which latency and card counts are optional.
- **UI:** Card with 2 sliders, zone badge, advice, phase line, score bar, suggested action, strain buttons.
- **Repo placement:** apps/web/src/components/FlowStatePanel.tsx (exists)
- **Dependencies:** FLR-001
- **Acceptance:**
  - [x] The card reads the real focus minutes when mounted on the focus page.
  - [ ] Dragging a slider causes one request after 300 ms of rest.
  - [ ] Strain is chosen from 1 to 5.
  - [ ] A failed load shows Retry.
  - [ ] The score bar has progressbar semantics.
  - [x] The card says when values are set by hand.
- **Test plan:** `apps/web/tests/flow-state-no-fabricated-numbers.test.ts` (rewritten: the page mounts the card with the timer minutes, the panel source carries no latency or card count and does carry the hand-set line, and neither handler carries invented telemetry) and `apps/web/tests/cognitive-dual-coding-flow-api.test.ts` (`GET` reports `latencyKnown: false`, and a `GET` without accuracy is refused with 400). Still to write: `slider_debounce_300ms_one_request`, `strain_radio_1_to_5`, `failure_shows_retry`, `score_bar_progressbar_role`, `aria_pressed_not_on_plain_buttons`.
- **Sources:** `apps/web/src/components/FlowStatePanel.tsx`, `packages/core/src/flow/index.ts`, `apps/web/src/server/handlers/cognitive/flow-state/route.ts`, `apps/server/src/routes/cognitive.ts` (parity handler), `apps/web/app/focus/page.tsx` and `packages/core/tests/flow.test.ts` (read).
- **Baseline:** `[x]` the card, both sliders and the API calls exist (verified), the card is mounted with the timer's minutes (verified), and the invented telemetry is gone from both handlers (verified); a real accuracy source, real latencies reaching `/focus`, debounce, retry and the remaining semantics are `[ ]`.
- **Arabic and RTL:** Sliders and labels mirror in right to left; numbers use the chosen digits; `font-mono` numbers stay left to right.

### FLR-003 Honest use of the advice

- **Parent / sub-features:** FLR-001, FLR-002.
- **What it does:** Limits the screen must state, because the advice is a simple rule and not a measurement of the brain.
- **Rules and edge cases:**
  1. Verified: the engine is a fixed set of thresholds on accuracy, latency and elapsed minutes; no learned or personal data is used; the block length of 90 minutes is fixed for everyone.
  2. Rule: the card shows 'A simple rule of thumb, not a measurement' under the advice (proposal).
  3. Rule: the 90 minute block, the 45 and 80 minute boundaries and the accuracy limits are shown in the info sheet exactly as in FLR-001; no claim of scientific certainty is added; the cited sources in code comments are repo claims, unverified here.
  4. Rule: the user may set the block length to 25, 45, 60 or 90 minutes (default 90, proposal); the phase boundaries scale at 50 percent and 89 percent of it; the fatigue rule at 94 percent.
  5. Rule: the advice never blocks anything and never changes the schedule by itself; 'take rest' offers a 15 minute timer (existing in the engine text) the user may start.
  6. Rule: nothing from the card is stored or sent anywhere except to the local server for this request.
  7. Rule: a person who ignores the advice is not asked again for 30 minutes in the same session (proposal).
- **Data:** Proposed setting `flow.blockMinutes` in {25, 45, 60, 90}, default 90 (placeholder migration).
- **API and events:** Proposed `blockMinutes` parameter on the evaluate function with default `ULTRADIAN_BLOCK_MINUTES` 90.
- **UI:** Info sheet with the thresholds, a block length picker, a 'Start 15 minute rest' button when the action is take_rest.
- **Repo placement:** packages/core/src/flow/index.ts (exists)
- **Dependencies:** FLR-001, FLR-002
- **Acceptance:**
  - [ ] The note about a rule of thumb is visible under the advice.
  - [ ] A 45 minute block moves the phase boundaries to 22.5 and 40 minutes.
  - [ ] Take rest offers a 15 minute timer and nothing starts by itself.
  - [ ] Declining the advice silences it for 30 minutes.
  - [ ] The info sheet lists the same numbers as the code.
- **Test plan:** Tests (new): `note_visible_under_advice`, `block_45_scales_boundaries` (boundaries 22.5 and 40.05, fatigue at 42.3), `block_default_90_unchanged`, `take_rest_timer_not_auto_started`, `decline_silences_30_min` (fake clock), `info_numbers_match_constants` (reads the engine constants), `nothing_sent_besides_local_request`.
- **Sources:** `apps/web/src/components/FlowStatePanel.tsx`, `packages/core/src/flow/index.ts`, `apps/web/src/server/handlers/cognitive/flow-state/route.ts`, `apps/web/app/focus/page.tsx` (line 716) and `packages/core/tests/flow.test.ts` (read) and our design.
- **Baseline:** `[~]` fixed thresholds and the 90 minute constant exist (verified); the note, block length setting, info sheet, rest timer and silence rule are `[ ]`.
- **Arabic and RTL:** Texts exist in Arabic; the sources note is shown in English only.
