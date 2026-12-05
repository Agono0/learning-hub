# 24.15 Oral and practical exams (detailed entries)

**Status:** reachable - `apps/web/src/lib/speech-text.ts` exists and the import graph reaches it; `apps/web/tests/speech-text.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-174+). Anchors: `apps/web/src/lib/speech-text.ts` (verified: `detectSpeechLang` with fallback, `normalizeForMatch`, `spokenMatchPercent`), `apps/web/src/lib/speech.ts` (verified: `isSpeechAvailable`, `speak`, `stopSpeaking`), migration 012 audio-voice (verified: `audio_sessions` table for hands-free voice review).

### ARE-174 Oral exam mode

- **Parent / sub-features:** ARE-020.
- **What it does:** an exam section can run as an oral session: questions spoken or shown, answers recorded as voice, graded by rubric.
- **Rules and edge cases:**
  1. Questions can be spoken aloud via `speak` (verified) with the section's language, shown as text, or both; the learner picks per session.
  2. Answers record locally with an explicit start and stop; nothing records before the learner taps start.
  3. When speech is unavailable (`isSpeechAvailable`, verified), the session falls back to text answers and says so.
  4. Oral sections never auto-submit on silence; the learner ends each answer.
- **Data:** Oral answer rows with local media references. New migration, number assigned at implementation.
- **API and events:** Attempt routes; local media store.
- **UI:** Oral session screens.
- **Repo placement:** Exam-sim; `speech.ts` (existing).
- **Dependencies:** ARE-020, ARE-048.
- **Acceptance:**
  - [ ] Speech-unavailable devices get the text fallback path (UI test with a stub).
- **Test plan:** UI; manual.
- **Sources:** Repo code (verified modules).
- **Baseline:** [~] speech helpers exist; [ ] exam mode.
- **Arabic and RTL:** Spoken questions use the Arabic voice setting (TWF-007); RTL display rules apply to text fallbacks.

### ARE-175 Recitation practice with match scoring

- **Parent / sub-features:** ARE-174.
- **What it does:** a recitation section plays or shows a target passage and scores the learner's recording against it with `spokenMatchPercent` (verified).
- **Rules and edge cases:**
  1. The target passes through `normalizeForMatch` (verified) before comparison, so diacritics handling matches the profile's setting (ARE-060 block).
  2. The match percentage shows with the estimate label and a replay of both versions.
  3. A null result (verified possible) shows as could-not-score with the retry action, never as zero.
  4. Language detection (`detectSpeechLang`, verified) is a hint only; the section's language setting wins on conflict.
- **Data:** Recitation attempt rows. New migration, number assigned at implementation.
- **API and events:** Attempt routes; speech helpers (existing).
- **UI:** Recitation screen; result view.
- **Repo placement:** Exam-sim; `speech-text.ts` (existing).
- **Dependencies:** ARE-060, ARE-174.
- **Acceptance:**
  - [ ] Null transcript renders could-not-score (unit test, verified null path).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified functions).
- **Baseline:** [~] scoring helpers exist; [ ] exam integration.
- **Arabic and RTL:** Normalization must handle Arabic diacritics per the profile setting; covered by `normalizeForMatch`.

### ARE-176 Practical checklist exams

- **Parent / sub-features:** ARE-020.
- **What it does:** practical or lab exams run as ordered checklists: steps with pass or fail marks, photos as evidence, and an overall rubric.
- **Rules and edge cases:**
  1. Each step carries its own mark and optional evidence photo; the overall result computes per the exam's grading model (ARE-040).
  2. Steps can require the teacher's mark (self-assessment off) or allow self-assessment per the exam setup.
  3. Photos attach to the step, not the attempt header, and follow ARE-093 storage rules.
  4. Skipped steps grade as unmarked, never as failed, unless the rubric says otherwise.
- **Data:** Checklist step rows per attempt. New migration, number assigned at implementation.
- **API and events:** Attempt routes; media store.
- **UI:** Checklist runner; step evidence.
- **Repo placement:** Exam-sim; grading area.
- **Dependencies:** ARE-040, ARE-048, ARE-093.
- **Acceptance:**
  - [ ] A skipped step stays unmarked in the result (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Step text renders bidi-safe (ARB-003).

### ARE-177 Oral rubric grading

- **Parent / sub-features:** ARE-174.
- **What it does:** oral and practical attempts grade against a rubric of criteria with levels, built from the same model as written rubrics (ARE-045 block).
- **Rules and edge cases:**
  1. Criteria carry per-criterion marks; the total maps to the exam's grading model (ARE-040).
  2. Teachers grade against the recording; each criterion allows a voice note comment.
  3. Self-graded practice sessions mark themselves as practice and stay out of teacher aggregates (ARE-038).
  4. Rubric changes after grading do not regrade existing attempts without an explicit regrade (ARE-168).
- **Data:** Rubric grade rows. New migration, number assigned at implementation.
- **API and events:** Grading routes.
- **UI:** Rubric grading screen with audio playback.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-038, ARE-040, ARE-045, ARE-168, ARE-174.
- **Acceptance:**
  - [ ] Practice attempts are excluded from aggregates (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Criterion labels render bidi-safe.

### ARE-178 Recording retention and consent

- **Parent / sub-features:** ARE-174.
- **What it does:** voice recordings carry an explicit retention setting per exam: keep until deleted, auto-delete after a chosen period, or delete after grading.
- **Rules and edge cases:**
  1. The learner sets retention before the first recording; the choice shows on every recording screen.
  2. Auto-delete runs locally and reports what it removed; delete-after-grading fires when the grade publishes (ARE-048).
  3. Shared exam recordings follow the share's terms; the learner sees those terms before the first recording.
  4. Deleting a recording never deletes the grade or the audit trail (ARE-170).
- **Data:** Retention field per exam; deletion job rows.
- **API and events:** Attempt routes; local job.
- **UI:** Retention picker; deletion report.
- **Repo placement:** Exam setup; media store.
- **Dependencies:** ARE-048, ARE-093, ARE-170, ARE-174.
- **Acceptance:**
  - [ ] Delete-after-grading removes media and keeps the grade (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Retention strings are catalog entries.

### ARE-179 Viva scheduling with a teacher

- **Parent / sub-features:** ARE-174.
- **What it does:** a live oral exam (viva) schedules as an event with the teacher: time, duration, and a question pool the teacher draws from.
- **Rules and edge cases:**
  1. The viva event syncs to the calendar feed (ARE-164) with venue or call link as free text.
  2. The question pool comes from the profile (ARE-002); the teacher marks asked questions during the session.
  3. The result grades by rubric (ARE-177) right after the session from the marked questions.
  4. Rescheduling keeps the pool state; asked marks reset only on explicit restart.
- **Data:** Viva event rows; asked-state per question.
- **API and events:** Grading routes; ICS route (existing).
- **UI:** Viva setup; live session sheet.
- **Repo placement:** Exams area; grading area.
- **Dependencies:** ARE-002, ARE-164, ARE-177.
- **Acceptance:**
  - [ ] Reschedule keeps asked marks; restart clears them (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (ICS verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Event fields format per CAL-024 and FMT-004.

### ARE-180 Commute-mode oral review sessions

- **Parent / sub-features:** ARE-174.
- **What it does:** hands-free voice review (verified `audio_sessions` concept) can draw from an exam profile's pool as a spoken drill session.
- **Rules and edge cases:**
  1. The session pulls weakest-first (ARE-013) from the profile pool and logs to `audio_sessions` (verified table).
  2. Spoken answers match with `spokenMatchPercent` where the card has a text answer; others mark as self-rated.
  3. Sessions pause cleanly on interruption and resume; partial sessions still log.
  4. These sessions count as prep activity for the plan (ARE-138) and the streak (ARE-148).
- **Data:** audio_sessions rows (existing).
- **API and events:** Audio session routes (existing concept).
- **UI:** Session start from the exam page.
- **Repo placement:** Audio mode; exam-prep module.
- **Dependencies:** ARE-002, ARE-013, ARE-138, ARE-148, ARE-175.
- **Acceptance:**
  - [ ] A drill session touches only profile-pool cards (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified table).
- **Baseline:** [~] audio sessions exist; [ ] exam pool link.
- **Arabic and RTL:** Spoken prompts use the Arabic voice setting (TWF-007).

### ARE-181 Oral attempt review

- **Parent / sub-features:** ARE-174.
- **What it does:** after an oral or practical attempt, the review screen lines up each question, the recording, the rubric marks and comments.
- **Rules and edge cases:**
  1. Recordings play inline with speed control; text fallbacks show for missing or deleted media (ARE-178).
  2. Rubric marks show per criterion with the teacher's voice or text comments.
  3. The learner flags criteria for the dispute flow (ARE-167) directly from the review.
  4. The review exports with the statistics export (ARE-149) as a section listing criteria, marks and media presence.
- **Data:** Attempt and rubric rows; media references.
- **API and events:** Attempt routes.
- **UI:** Oral review screen.
- **Repo placement:** Grading area; stats page.
- **Dependencies:** ARE-149, ARE-167, ARE-177, ARE-178.
- **Acceptance:**
  - [ ] A deleted recording renders its fallback state (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Playback controls follow LAN-002 mirrored layout.
