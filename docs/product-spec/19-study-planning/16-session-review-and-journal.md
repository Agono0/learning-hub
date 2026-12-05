# 19.16 Session review, reflection and journal

**Status:** reachable - `apps/web/src/server/handlers/journal/route.ts` exists and the import graph reaches it; `apps/web/tests/journal-route.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..247. Grounded in `packages/core/src/journal.ts` (`weeklyPrompts`, `aggregateWeek`, `moodEmoji`, `moodLabel`, `validateJournalEntry`), the session model in `packages/core/src/study-session/model.ts` (`maxCards` 100), the fatigue module in `packages/core/src/session-fatigue.ts`, and the session close-out entry PLN-134 in this folder. Reflection in this file is private to the person: it is never graded, never compared and never shown to a teacher or a group.

### PLN-250 A session close-out that states what happened

- **Parent / sub-features:** PLN-134, area 19. Children PLN-251 (weekly reflection), PLN-254 (fatigue).
- **What it does:** When a session ends, the app shows what was actually done, and the numbers come from the records the session wrote rather than from a summary computed separately.
- **Rules and edge cases:**
  - 1. The close-out shows cards reviewed, cards again, time spent and the session target it was measured against, all from the session's own records.
  - 2. A session stopped by the card cap (`maxCards` 100 in `packages/core/src/study-session/model.ts`) says it hit the cap rather than presenting the stop as the user's choice.
  - 3. A session ended early shows the time spent and states that it was ended early, with no encouragement or scolding copy.
  - 4. The close-out appears once per session and is reachable later from the session history.
  - 5. The numbers are read-only; a correction happens through PLN-255, not by editing the close-out.
  - 6. A session with zero reviews says so plainly and does not show a zero-filled chart.
  - 7. The close-out offers one optional question (PLN-252) and nothing else, so closing a session is at most two taps.
  - 8. The close-out never compares this session with another person's, and it does not show a percentile or a rank.
- **Data:** no new table; the close-out is derived from the session and review records.
- **API and events:** `GET /api/sessions/:id/summary`. Events: `session.closed` (`new`).
- **UI:** close-out sheet, plus the session history list.
- **Repo placement:** `packages/core/src/session-review/closeout.ts` (`new`).
- **Dependencies:** PLN-134, PLN-130.
- **Acceptance:**
  - [ ] The four figures come from the session records.
  - [ ] A cap stop is labelled as a cap stop.
  - [ ] An early end is stated without judgemental copy.
  - [ ] A zero-review session shows a sentence, not a chart.
- **Test plan:** a fixture session with a cap stop; a zero-review test; a test that the close-out is not editable.
- **Sources:** the card cap is read from `packages/core/src/study-session/model.ts`; the close-out rules are our design on top of PLN-134.
- **Baseline:** `[ ]` no close-out. `[x]` session records and the cap exist.
- **Arabic and RTL:** The close-out mirrors; the figures are labelled in the interface language and use the user's numerals.

### PLN-251 The weekly reflection, with prompts from the repo

- **Parent / sub-features:** PLN-250, PLN-150.
- **What it does:** Once a week the app offers a short reflection built from the week's own numbers and a small set of prompts, and the person can skip it.
- **Rules and edge cases:**
  - 1. The prompts come from `weeklyPrompts` in `packages/core/src/journal.ts`, so the wording is the repo's and not a second copy.
  - 2. The week's summary comes from `aggregateWeek` over the same week start date, and the date is the user's local week start from PLN-151.
  - 3. The reflection is offered once per week and can be dismissed; a dismissed reflection is not offered again that week.
  - 4. Answers are optional and each prompt can be skipped on its own.
  - 5. The reflection is private: it is not visible to a teacher, a group, a tutor or another learner.
  - 6. The summary shown beside the prompts is the same summary the weekly report shows, so the two cannot disagree.
  - 7. A week with no activity still produces the reflection with a sentence saying the week was quiet, rather than an empty form.
  - 8. Nothing in the reflection changes the plan, the targets or the review schedule automatically.
- **Data:** `reflections` (`new`): id, user_id, week_start, answers_json, created_at, dismissed_at.
- **API and events:** `GET /api/reflections/week`, `POST /api/reflections`. Events: `reflection.submitted`, `reflection.dismissed` (`new`).
- **UI:** reflection sheet reached from the weekly report.
- **Repo placement:** `weeklyPrompts` and `aggregateWeek` in `packages/core/src/journal.ts`, with the table in `packages/db/src/migrations/259-journal-reflections.ts`.
- **Dependencies:** PLN-150, PLN-151, PLN-250.
- **Acceptance:**
  - [ ] Prompts and the summary come from the repo functions.
  - [ ] A dismissal suppresses the offer for that week.
  - [ ] Answers are visible only to the person.
  - [ ] The reflection changes no plan field.
- **Test plan:** a week-start boundary test; a dismissal test; a test that no plan field changes.
- **Sources:** `weeklyPrompts` and `aggregateWeek` are read from `packages/core/src/journal.ts`; the week start rule is PLN-151.
- **Baseline:** `[x]` the prompt and summary functions exist. `[ ]` no reflection store or offer rule.
- **Arabic and RTL:** The prompts exist in both languages and are not machine-translated at display time; the sheet mirrors.

### PLN-252 Mood and effort in one tap, never scored

- **Parent / sub-features:** PLN-250, PLN-251.
- **What it does:** After a session a person can record how it felt and how hard it was in one tap each, and neither number is used to grade or rank them.
- **Rules and edge cases:**
  - 1. Mood uses the repo scale behind `moodEmoji` and `moodLabel` in `packages/core/src/journal.ts`, so the labels match the journal's labels.
  - 2. Effort uses a small fixed scale (`proposal`: easy, steady, hard) and no numeric score is shown to the person.
  - 3. Both are optional, and skipping leaves no row rather than a neutral default.
  - 4. The values are never used to change a grade, a certificate, a plan target or a review interval.
  - 5. A mood value is shown back to the person as a label, never as a number, and is aggregated only over the person's own weeks.
  - 6. A recorded mood is not shown to a teacher, a tutor or a group, and there is no setting to share it.
  - 7. A run of low mood values shows one gentle line pointing at the rest setting and nothing more, and it is not framed as a diagnosis.
  - 8. Deleting the values is possible per entry and in bulk, and the deletion is immediate.
- **Data:** `session_feedback` (`new`): id, session_id, user_id, mood, effort, created_at.
- **API and events:** `POST /api/sessions/:id/feedback`. Events: `session.feedback.recorded` (`new`).
- **UI:** two controls on the close-out sheet.
- **Repo placement:** `moodEmoji` and `moodLabel` in `packages/core/src/journal.ts`.
- **Dependencies:** PLN-250, PLN-251.
- **Acceptance:**
  - [ ] Labels come from `moodEmoji` and `moodLabel`.
  - [ ] Skipping stores no row and no default.
  - [ ] No grade, certificate, target or interval reads these values.
  - [ ] Bulk deletion is immediate.
- **Test plan:** a test that no scheduler input reads the feedback table; a skip test; a deletion test.
- **Sources:** the mood scale and labels are read from `packages/core/src/journal.ts`; the effort scale is a proposal.
- **Baseline:** `[x]` the mood scale exists for the journal. `[ ]` no session feedback store.
- **Arabic and RTL:** The controls mirror and the labels are translated words; the selected state is not signalled by colour alone.

### PLN-253 A journal entry: limits, privacy and what it is not

- **Parent / sub-features:** PLN-251, SOC-605.
- **What it does:** A person can keep a short journal entry, and the app states its limits, who can read it and what it will never be used for.
- **Rules and edge cases:**
  - 1. An entry is validated by `validateJournalEntry` in `packages/core/src/journal.ts`, and the limits it enforces are shown in the composer.
  - 2. An entry is readable only by its author; there is no share, no export to a group and no teacher view.
  - 3. The entry is not indexed for search across the app, and a search result never surfaces its text.
  - 4. The entry is not sent to any model or third party in this release, and the screen says so.
  - 5. An entry can be edited and deleted at any time, and deletion is immediate with no tombstone that keeps the text.
  - 6. An entry is included in the user's data export in a readable form.
  - 7. The journal never prompts on a fixed schedule and never counts entries, so it cannot become a streak obligation.
  - 8. A support request never includes journal text automatically, and attaching it would require the person to copy it themselves.
- **Data:** `journal_entries` (`new`): id, user_id, body, created_at, updated_at.
- **API and events:** `POST /api/journal`, `PATCH /api/journal/:id`, `DELETE /api/journal/:id`. Events: `journal.saved` (`new`).
- **UI:** journal page with the limits and privacy lines.
- **Repo placement:** `validateJournalEntry` and `REFLECTION_ANSWER_MAX` in `packages/core/src/journal.ts`, with `apps/web/src/server/handlers/journal/route.ts`.
- **Dependencies:** PLN-251, SOC-605, REL-604.
- **Acceptance:**
  - [ ] The validator's limits are shown in the composer.
  - [ ] No route exposes an entry to another person.
  - [ ] Deletion keeps no copy of the text.
  - [ ] No model or third party receives the text.
- **Test plan:** a validator limit test; an access test across roles; a deletion test that no text remains.
- **Sources:** `validateJournalEntry` is read from `packages/core/src/journal.ts`; privacy rules follow SOC-605 and retention REL-604.
- **Baseline:** `[x]` the journal validator exists. `[ ]` no store, no privacy statement and no export.
- **Arabic and RTL:** The composer mirrors and the limits line uses the user's numerals; the text area keeps its own direction per paragraph.

### PLN-254 Fatigue signals, and the honest limits of what the app can know

- **Parent / sub-features:** PLN-250, PLN-126.
- **What it does:** The app can notice a run of long sessions or many agains and suggest a break, and it says plainly that it cannot measure tiredness.
- **Rules and edge cases:**
  - 1. The signal is computed from session records (duration, cards again, late-hour starts) in `packages/core/src/session-fatigue.ts`, and the thresholds used are stated on the screen that shows the signal.
  - 2. The signal produces a suggestion, never a lockout, and the session can continue.
  - 3. The screen says the app infers from activity and cannot measure sleep, health or mood.
  - 4. A single long session does not trigger the signal; a run over several days does, and the run length is stated.
  - 5. The suggestion never mentions a diagnosis and never refers to a health condition.
  - 6. Turning the signal off is a single setting and does not change the session cap or the plan.
  - 7. The signal is computed locally from the person's own records and is not compared with anyone else.
  - 8. The signal never appears in a teacher, tutor or group surface.
- **Data:** no new table; the signal is derived from session records.
- **API and events:** `GET /api/sessions/fatigue`. Events: `session.fatigue.suggested` (`new`).
- **UI:** one line on the close-out and on the planner.
- **Repo placement:** `packages/core/src/session-review/fatigue.ts` (`new`) wrapping `packages/core/src/session-fatigue.ts`.
- **Dependencies:** PLN-250, PLN-126.
- **Acceptance:**
  - [ ] The thresholds are stated on the screen.
  - [ ] The signal never blocks a session.
  - [ ] The screen says the app cannot measure sleep or health.
  - [ ] The signal appears in no other person's surface.
- **Test plan:** a single-long-session negative test; a multi-day run positive test; a settings-off test.
- **Sources:** the fatigue module is `packages/core/src/session-fatigue.ts`; the session cap is PLN-126 and the card cap is read from `packages/core/src/study-session/model.ts`.
- **Baseline:** `[x]` a fatigue module exists. `[ ]` no stated thresholds and no honesty line.
- **Arabic and RTL:** The line mirrors and is written as a sentence in both languages; the threshold values use the user's numerals.

### PLN-255 Correcting a record after the fact

- **Parent / sub-features:** PLN-250, PLN-257.
- **What it does:** A person can correct a session or review record that is wrong, and the correction is recorded rather than silently overwriting the original.
- **Rules and edge cases:**
  - 1. The correctable fields are stated and small (`proposal`: session duration, whether a session counted as complete), and card review history is not user-editable.
  - 2. A correction writes a new row that references the original, and the original is kept with a superseded marker.
  - 3. The corrected value is what the planner and the weekly report use afterwards, and the report says a correction was applied.
  - 4. A correction cannot move a record into or out of an exam window or an event window without the window rules being re-evaluated.
  - 5. A correction older than a stated period (`proposal`: 30 days) is refused, and the refusal says the record is closed.
  - 6. A teacher cannot correct a learner's session record, and no such control exists.
  - 7. Every correction appears in the person's own activity history with its time and the field changed.
  - 8. A correction that would change a certificate decision is not applied silently; it routes to the completion audit in LMS-130.
- **Data:** `record_corrections` (`new`): id, record_kind, record_id, field, old_value, new_value, corrected_at, user_id.
- **API and events:** `POST /api/records/:kind/:id/corrections`. Events: `record.corrected` (`new`).
- **UI:** correction action in the session history with the field list.
- **Repo placement:** `packages/core/src/session-review/corrections.ts` (`new`).
- **Dependencies:** PLN-250, LMS-130.
- **Acceptance:**
  - [ ] The correctable field list is fixed and stated.
  - [ ] A correction keeps the original with a superseded marker.
  - [ ] A correction past the period is refused with the reason.
  - [ ] No teacher correction path exists.
- **Test plan:** a correction chain test; a window re-evaluation test; a closed-period test with a fake clock.
- **Sources:** our design; the certificate consequence follows the completion audit in LMS-130.
- **Baseline:** `[ ]` no correction path.
- **Arabic and RTL:** The correction history mirrors and the field names are translated; values keep their own direction when they are numbers or Latin text.

### PLN-256 Reflection that never becomes a grade, a streak or a comparison

- **Parent / sub-features:** PLN-251, PLN-252, PLN-244.
- **What it does:** Everything a person writes about their own study stays out of the scoring, ranking and reward systems, and the app says so where the person writes it.
- **Rules and edge cases:**
  - 1. Reflection answers, mood, effort and journal text are not read by the points system, the streak calculation or any badge condition.
  - 2. They are not read by the planner, the review scheduler or the completion audit.
  - 3. They are not visible to a teacher, a tutor, a group owner or another learner, in any surface.
  - 4. A test enumerates the modules that read each table and fails if a scoring module appears.
  - 5. The composer shows one line saying what the text is used for and what it is not.
  - 6. Export includes the text because it belongs to the person, and no export path shares it with anyone else.
  - 7. A product change that would read these fields requires a visible notice to the person before it ships, and the notice is a checklist item rather than a promise.
  - 8. Deletion of these records never affects points already earned, because points never depended on them.
- **Data:** no new table; this entry constrains reads of `reflections`, `session_feedback` and `journal_entries`.
- **API and events:** none new.
- **UI:** the one-line notice in each composer.
- **Repo placement:** the read allow-list is enforced in `packages/core/src/session-review/policy.ts` (`new`).
- **Dependencies:** PLN-251, PLN-252, PLN-253, PLN-244.
- **Acceptance:**
  - [ ] No scoring, streak, badge, planner or audit module reads these tables.
  - [ ] No other person's surface includes them.
  - [ ] Each composer carries the notice line.
  - [ ] Deleting them changes no points total.
- **Test plan:** a dependency test over the module list; an access test across roles; a points-unchanged test after deletion.
- **Sources:** our design; the no-ranking and no-currency rules follow SOC-704 and PLN-244.
- **Baseline:** `[ ]` no stated read policy.
- **Arabic and RTL:** The notice line is written in plain language in both languages and mirrors with the composer.

### PLN-257 Exporting and deleting what reflection kept

- **Parent / sub-features:** PLN-256, REL-604.
- **What it does:** A person can export or delete their reflection records in one action each, and the app states exactly what each one covers.
- **Rules and edge cases:**
  - 1. The export covers reflections, session feedback and journal entries, with the same fields the screens show.
  - 2. The export format is a readable text and JSON pair, and the text version is the one shown first.
  - 3. Deletion of all reflection records is one action with a line stating the counts that will be deleted.
  - 4. Deletion is immediate and leaves no copy in a cache, a log or an analytics table, because none of those receives the text.
  - 5. A partial deletion by date range is offered, and the range is stated in the user's time zone.
  - 6. Deleting reflection records does not delete session or review records, and the close-out figures stay available.
  - 7. Account deletion includes these records in the same action, before the account row is removed.
  - 8. The export and the deletion both appear in the account activity list with their times.
- **Data:** no new table; the export and deletion paths read `reflections`, `session_feedback` and `journal_entries`.
- **API and events:** `GET /api/export/reflection`, `DELETE /api/reflection`. Events: `reflection.exported`, `reflection.deleted` (`new`).
- **UI:** privacy section in settings.
- **Repo placement:** `packages/core/src/session-review/export.ts` (`new`).
- **Dependencies:** PLN-256, REL-604, REL-605.
- **Acceptance:**
  - [ ] The export covers all three record types with the screen fields.
  - [ ] Deletion states the counts before it runs.
  - [ ] Deletion leaves no copy anywhere.
  - [ ] Session and review records are untouched by reflection deletion.
- **Test plan:** an export field test; a deletion completeness test across tables; a date-range test with a fake clock.
- **Sources:** our design; export and deletion follow REL-604 and REL-605, and the account deletion order follows PLN-236.
- **Baseline:** `[ ]` no export or bulk deletion for reflection records.
- **Arabic and RTL:** The settings section mirrors; the counts use the user's numerals and the date range is shown in the user's format with the zone named.
