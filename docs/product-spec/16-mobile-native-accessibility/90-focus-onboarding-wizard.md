# 16.90 Focus onboarding wizard

**Status:** reachable - `apps/web/src/components/DetoxWizard.tsx` exists and the import graph reaches it; `apps/web/tests/detox-status.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the dopamine detox checklist on the settings page, read from `DetoxWizard.tsx` and the onboarding detox route. No test file was found by name. Claims about attention and behavior in code text are unverified.

### DTW-001 Detox steps and their route

- **Parent / sub-features:** DTW-000 focus onboarding wizard. Children DTW-002, DTW-003.
- **What it does:** The 10 fixed steps and the two calls that read and write them.
- **Rules and edge cases:**
  1. Verified: the 10 step ids in order are why, baseline, list, remove, phone_room, grayscale, notify, dopamine_menu, ifthen, first_session; each has an English label and a detail sentence, defined in the route file, not in core or in a translation file.
  2. Verified `GET /api/onboarding/detox`: returns `{steps, state, done}`; `state` is the saved JSON object (empty object when none); `done` is true only when all 10 ids are true.
  3. Verified `POST` body `{step, done?}`: an unknown step id gives 400 'Unknown step'; `done` defaults to true when omitted (any value other than false counts as true); the new state merges into the old one and `updatedAt` is set; the reply is `{ok, state, done}`.
  4. Verified: the settings row is the first row of `user_settings` and is created with id 'default' when missing, so a fresh install works; the wizard state is one JSON column, not 10 rows.
  5. Verified: steps can be completed in any order and unchecked again; no step is checked by the app itself, so every check is the learner's word (self report).
  6. Verified gap by reading, not run: state keys for step ids that were later removed stay in the JSON forever; they do not affect `done` because only the current 10 ids are counted.
  7. Verified gap: a body with a missing `step` gives the schema message 'step required' through `withRoute` (status unverified); a request with two writes at once can lose one, since the read and write are not one transaction (read then update, last one wins).
  8. Rule: the step list gains a `version` number in the reply (proposal) so a later added step does not silently turn a finished wizard back to unfinished without telling the learner.
- **Data:** `user_settings.detoxWizard` JSON `{[stepId]: boolean}`; reply `{steps: {id, label, detail}[10], state, done}`.
- **API and events:** `GET` and `POST /api/onboarding/detox` (exist).
- **UI:** Shown by DTW-002.
- **Repo placement:** apps/web/src/server/handlers/onboarding/detox/route.ts (exists)
- **Dependencies:** DTW-002
- **Acceptance:**
  - [ ] GET on a fresh install returns 10 steps, empty state and done false.
  - [ ] POST {step:'why'} gives state {why:true}.
  - [ ] POST {step:'why', done:false} gives state {why:false}.
  - [ ] POST {step:'nope'} gives 400.
  - [ ] done becomes true only after all 10 ids are true.
- **Test plan:** Tests (new, `apps/web/tests/onboarding-detox-api.test.ts`; none by that name found): `get_fresh_returns_10_steps_done_false`, `post_marks_step`, `post_done_false_unmarks`, `post_omitted_done_means_true`, `post_unknown_step_400`, `post_merges_keeps_other_steps`, `done_true_after_all_ten`, `removed_step_key_ignored_for_done`, `row_created_when_missing`, `ids_in_declared_order` (why first, first_session last).
- **Sources:** `apps/web/src/components/DetoxWizard.tsx` and `apps/web/src/server/handlers/onboarding/detox/route.ts` (read); the column `user_settings.detoxWizard` is named in `packages/db/src/schema.ts` (grep only).
- **Baseline:** `[x]` the 10 steps, the route and the merge exist (verified, not run); the version number, atomic write and tests are `[ ]`.
- **Arabic and RTL:** The labels and details are English in the route; they need Arabic versions chosen by the client from the step id.

### DTW-002 Wizard card on settings

- **Parent / sub-features:** DTW-001.
- **What it does:** How the collapsed card behaves and what it hides.
- **Rules and edge cases:**
  1. Verified: the card is collapsed by default (`open` false) and the header button has `aria-expanded`; the badge shows 'completed/total' and falls back to '/10' before data loads (shows 0/10).
  2. Verified: the badge turns green when `done` is true; the step buttons have `aria-pressed` and a check or circle icon; a finished step has strike-through text and a green tint.
  3. Verified: each toggle is one POST with `done` set to the opposite of the current state, and the whole list is re-fetched after success; all step buttons are disabled while any toggle is pending, so quick taps are dropped.
  4. Verified defect (before this slice): the mutation had no error handler, so a failed POST left the step unchanged with no message, and the load error line had no retry button. Built: the mutation records the step that failed and the card shows 'That step did not save.' with a 'Try again' that repeats it, while the load failure line carries its own retry.
  5. Verified: a finished step is shown only by icon, tint and strike-through, and the strike-through gives no text for a screen reader beyond `aria-pressed`; the number prefix is in the text ('3. Declare your distractions').
  6. Rule (built): a polite status line follows each toggle ('Step 3 done, 3 of 10.' or 'Step 2 reopened, 1 of 10.'), and an error line with Retry appears when the POST fails. The wording and the arithmetic live in `apps/web/src/lib/detox-status.ts` so they are testable without a DOM.
  7. Rule: a step button is not disabled while pending; the click is queued and the last tap wins (proposal), so a double tap on the same step does not do nothing silently.
  8. Rule (built): when all 10 are done the status line becomes one calm line, 'Done. You can reopen any step.', with no streak, badge or confetti; the card's own text already promises 'no streaks, no shame' and the finished line keeps that true.
  9. Rule: the card is placed under the haptics switch on the settings page, which is the only other focus setting found.
- **Data:** React Query key `['onboarding-detox']`; component state `open`.
- **API and events:** Calls from DTW-001.
- **UI:** Collapsed header with badge; expanded list of 10 toggle buttons; loading block (96 px), error line, status line, finished line.
- **Repo placement:** apps/web/src/components/DetoxWizard.tsx (exists)
- **Dependencies:** DTW-001
- **Acceptance:**
  - [ ] The card is collapsed on first render and `aria-expanded` is false.
  - [ ] The badge reads '0/10' before data and '3/10' after 3 steps.
  - [x] A failed POST shows an error line and Retry.
  - [ ] A tap on a pending step is not lost.
  - [x] A polite status line follows each toggle.
  - [x] The finished line has no streak or reward wording.
- **Test plan:** Tests (built, `apps/web/tests/detox-status.test.ts`, 14: progress counting, both status sentences, the finished and failure wording, the retry target, and the component wiring). Still open, planned in `apps/web/tests/detox-wizard.test.tsx`: `collapsed_by_default`, `badge_0_of_10_before_data`, `badge_3_of_10`, `toggle_posts_opposite_state` (done true on a pending step, false on a done step), `refetch_after_success`, `post_error_shows_message` (fails today), `double_tap_not_lost` (fails today), `aria_pressed_matches_state`, `status_line_after_toggle`, `finished_line_no_streak_words`.
- **Sources:** `apps/web/src/components/DetoxWizard.tsx` and `apps/web/src/server/handlers/onboarding/detox/route.ts` (read); the column `user_settings.detoxWizard` is named in `packages/db/src/schema.ts` (grep only).
- **Baseline:** `[~]` the collapsed card, badge, toggles, aria attributes and refetch exist (verified); the error line with retry, the status line and the finished line are built (verified by running `apps/web/tests/detox-status.test.ts`, 14 cases). The tap queue is still `[ ]`: the step buttons stay disabled while a toggle is pending, so a second tap is dropped rather than queued, and changing that needs a component test this checkout cannot run.
- **Arabic and RTL:** Header, hint and step texts need Arabic; the badge uses the chosen digits; the chevron flips for right to left; the check icon does not mirror.

### DTW-003 What the wizard can and cannot claim

- **Parent / sub-features:** DTW-001, DTW-002.
- **What it does:** Limits to state so the wizard does not promise more than a checklist does.
- **Rules and edge cases:**
  1. Verified: every step is a self report; the app cannot see the phone's grayscale, notification, screen time or where the phone is, so a done mark means 'I did it', not 'it is on'.
  2. Verified: step 3 ('list') says the apps are 'defended against', and step 10 says the session is 'friction protected'; whether those features exist is covered elsewhere and was not checked here (unverified); the extension friction code exists in `apps/extension/src/friction.ts` but is not part of this wizard.
  3. Verified: the hint text says 'no streaks, no shame'; the data has no dates per step, so nothing can nag later and there is no history of when a step was done.
  4. Claims in the step details, such as 'color is the hook' and 'values affirmation', are the repo's own claims about behavior and are unverified; the spec treats them as copy, not as evidence.
  5. Rule: add a one line note under the list: 'These steps are your own checklist; the app does not check them.'
  6. Rule: store a done date per step (proposal `{done, at}`), shown as 'done 3 days ago', never as a deadline or a streak.
  7. Rule: steps 'remove', 'phone_room', 'grayscale' and 'notify' show 'Does not apply on this device' as a choice, so a learner without those options is not stuck at 9 of 10.
  8. Rule: the 'ifthen' text and the 'why' sentence are stored only if the learner enters them in a field (proposal); today the step is a bare check, so the sentence lives nowhere and the next focus session cannot show it.
- **Data:** Proposed state shape `{[stepId]: {done: boolean, at?: iso, na?: boolean}}` (placeholder migration 087 keeps the old boolean readable); proposed `detoxNotes {why, ifthen}` text, 280 characters max each.
- **API and events:** Extend POST with `na` and `note` (proposal).
- **UI:** Note line under the list; 'Does not apply' choice per step; optional text field for why and ifthen steps.
- **Repo placement:** apps/web/src/server/handlers/onboarding/detox/route.ts (exists)
- **Dependencies:** DTW-001, DTW-002
- **Acceptance:**
  - [ ] The note about self report is visible when the list is open.
  - [ ] A step can be marked 'does not apply' and counts toward done.
  - [ ] The done date shows as relative text and is never a deadline.
  - [ ] The why text of 280 characters is saved; 281 is refused.
  - [ ] Old boolean state still loads.
- **Test plan:** Tests (new): `self_report_note_visible`, `na_counts_toward_done`, `old_boolean_state_loads`, `done_date_saved_on_check`, `note_280_ok_281_refused`, `no_streak_fields_in_state`, `ifthen_text_shown_in_session_start_documented` (open question), `unverified_claims_not_shown_as_facts` (copy review).
- **Sources:** `apps/web/src/components/DetoxWizard.tsx` and `apps/web/src/server/handlers/onboarding/detox/route.ts` (read); the column `user_settings.detoxWizard` is named in `packages/db/src/schema.ts` (grep only) and our design.
- **Baseline:** `[~]` the self report nature and the no streaks wording exist (verified); notes, dates, 'does not apply' and the note line are `[ ]`; the claims about friction and distraction lists are unverified.
- **Arabic and RTL:** The note and the choice need Arabic text; the stored sentences keep their own direction (use automatic direction on the field).
