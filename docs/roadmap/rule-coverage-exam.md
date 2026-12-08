# Rule coverage, exam block (spec 24): what is genuinely unanswered

**Why this file exists.** The board's exam rows (C2 to C10) each say "N of M rules have no code", and N and M were counted by searching the tree for rule ids. That search cannot be repeated: `docs/product-spec` was deleted at `97ddee95b`. So the row's number is a claim nobody can check, and the surface it says is missing now exists. What is left is the only question worth asking about these rows: **which individual rules does nothing answer, and which does something answer in a way that differs from the rule?**

**Method.** For each spec page: `git show 97ddee95b^:docs/product-spec/24-arabic-regional-exams/<file>`, read every rule under every id, then read the module that would answer it and the surface that would show it. Nothing is run. Each entry below is one rule (or one tight group) that is not answered, with the file that would answer it and what is missing. A rule whose code exists but behaves differently is marked **different**, because that is the kind that reads as done and is not; a rule nothing touches is marked **absent**.

---

## 24/11 exam statistics (`11-exam-statistics.md`)

The page exists and works for what it covers: `apps/web/src/server/handlers/exam-attempts/statistics/route.ts:40` builds the payload, `apps/web/app/exam-sim/statistics/page.tsx:4` renders it, the topic table is a real table (`ExamStatisticsStudio.tsx:141`), and the trend is `buildAttemptTrend` from `packages/core/src/exam-profiles/trend.ts` with its single-attempt state at `:187`. **Answered and not to be re-checked:** ARE-142 rules 1 to 3, ARE-143 rules 1 to 3, ARE-146 rules 1 to 4.

| rule | verdict | where it belongs | what is missing |
| --- | --- | --- | --- |
| ARE-142 rule 4: "The page is reachable from the exam row and from the attempt history list." | absent | `apps/web/app/exam-sim/history/`, the profile row | nothing links to `/exam-sim/statistics`; the studio links out to profiles and sittings, and no nav entry names it. The page is reachable only by typing it. |
| ARE-143 rule 4: "Tapping a section opens its card list filtered to weak cards." | absent | `ExamStatisticsStudio.tsx` topic rows | the studio renders `weakestTopicId` as a sentence (`:118-128`); no row is a link and no filtered card list exists to open. |
| ARE-144 rules 1 to 4: confusion pairs inside an exam, scoped to the pool, both cards shown, single occurrences suppressed, capped at 20 with a count line. | **different** | `detectConfusionPairs` in `packages/core/src/weakness.ts` | the module is wired, but only account-wide: `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts:118` calls it over all revlog rows. Nothing scopes it to an exam pool, and the exam page shows no pairs. `REPEATED_MISS_CAP = 20` in `statistics.ts:40` caps repeated misses, which is a different feature. |
| ARE-145 rules 1 to 4: time per section and per question type, rushed under 20 percent of the budget, stalled over 180, the panel hidden for untimed attempts, averages only from the third attempt. | absent | `packages/core/src/exam-profiles/statistics.ts`, `StatisticsSittingInput` | no threshold constant exists anywhere and the payload carries no per-section time, so there is nothing to flag. |
| ARE-147 rules 1 to 4: retention forecast per exam section, the exam date as the target day, a staleness mark past 30 days, never shown as a predicted score. | **different** | `calculateTopicRetentionForecast` in `packages/core/src/weakness.ts` | called at `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts:121` for the account's topics. Nothing passes an exam's date or scopes the forecast to its sections, and the exam page does not show one. |
| ARE-148 rule 1: "A simulation counts once on completion." | **different** | `recordActivity` in `packages/core/src/streaks.ts` | the only caller is the review path (`packages/db/src/review-service.ts:185`). A completed sitting records nothing for the streak, so exam work never counts as activity. |
| ARE-149 rules 1 to 4: export as CSV with a UTF-8 BOM and as PDF using the table twins, header naming exam, profile version and generation time, own data only. | absent | a route beside `handlers/exam-attempts/statistics/` | no export exists: no CSV writer, no document, no route. |

---

## 24/14 grading disputes (`14-grading-disputes.md`)

More of this block is built than the row said. `packages/core/src/exam-profiles/dispute.ts` carries the flag kinds (`FLAG_KINDS` at `:25`), the dispute states (`open`, `in_review`, `decided`, `withdrawn`, `escalated`), append-only decisions, the refusal codes, the appeal window (`DEFAULT_APPEAL_WINDOW_DAYS = 14` at `:131`, `appealWindowState`, `extendAppealWindow`), and the rule that a second review is a different person (ARE-554). The route is `apps/web/src/server/handlers/exam-attempts/disputes/` with `[id]/route.ts`, and the surfaces are `ExamDisputeSection.tsx` (mounted in `ExamReviewPanel.tsx:249`) and `ExamDisputeQueue.tsx`. **Answered:** ARE-167 rules 1 to 4, ARE-169 rules 1 to 3.

| rule | verdict | where it belongs | what is missing |
| --- | --- | --- | --- |
| ARE-166 rule 1: three flag kinds, each one tap from the question screen during a sitting. | **different** | `apps/web/src/components/exam-profiles/ExamSittingStudio.tsx` | the sitting screen has **one boolean** mark, not three kinds: `const [flagged, setFlagged] = useState<Set<number>>(new Set())` at `:244`, set by the F key at `:807` and `:842`. The three kinds in `FLAG_KINDS` are known to the review screen (`ExamDisputeSection.tsx:95`), not to the screen where the rule puts them. |
| ARE-169 rule 4: the teacher extends the window per exam, and extensions are logged. | **different** | the disputes route and the exam's own settings | `extendAppealWindow` exists in core and nothing calls it: `handlers/exam-attempts/disputes/route.ts:72-74` passes `{ kind: 'days', days: DEFAULT_APPEAL_WINDOW_DAYS }` as a literal, so every exam has the default window and no extension is recorded. |
| ARE-171 rules 1 to 4: a second grader, blind by default, disagreements reconciled by the teacher, the pick written to the audit trail. | absent | a second-grader module beside `dispute.ts`, plus a queue surface | nothing: no second grade, no blind view, no reconciliation. |
| ARE-172 rules 1 to 4: a teacher's score adjustment with a mandatory reason, both scores visible, never touching per-answer grades. | absent | the attempt record and the statistics page | nothing: no adjustment, no reason field, no second score. |
| ARE-173 rules 1 to 4: anonymized grading with a per-attempt code, reveal as an explicit logged action, set before grading starts. | absent | the grading queue | nothing. |
| ARE-170 rules 1 to 4: a grading audit trail, append-only, visible to learner and teacher, exported with ARE-149. | not checked in this pass | `packages/core/src/exam-sim/audit-log.ts` | the module exists and this pass did not read it against the rule; rule 4 cannot be answered until ARE-149's export exists. |
| ARE-168 rules 1 to 4: correcting a key on the learner's own exam, with an explicit regrade choice, audit, and statistics marked. | not checked in this pass | `packages/core/src/exam-sim/grading-pipeline.ts`, `audit-log.ts` | both files mention a regrade; this pass did not read the flow end to end. |

---

## 24/15 oral and practical exams (`15-oral-practical-exams.md`)

The model half is built and the screens are not. `packages/core/src/exam-profiles/oral.ts` carries the three answer kinds (`OralAnswerKind` at `:24`), the transcript cap, retention (`OralRetention`, `DEFAULT_RETENTION`, `normalizeRetention`, `MAX_RETENTION_DAYS = 365`) and the surface state machine (`oralSurfaceState` at `:138`); `rubric.ts` carries the rubric model, weighted criteria, `checkOralRubric` and the mark rows. **Answered in core, unshown on a screen:** ARE-174 rules 1 to 4 (the answer kinds and the state machine exist), ARE-177 rules 1 and 2 (the rubric and its marks), ARE-178 rule 1 (retention is modelled and worded).

| rule | verdict | where it belongs | what is missing |
| --- | --- | --- | --- |
| ARE-175 rules 1 to 4: recitation scored against a target passage with `spokenMatchPercent`, the estimate label, a replay, and a could-not-score state instead of zero. | **different** | a recitation section in the sitting flow, over `spokenMatchPercent` | the matcher is named in `oral.ts` and no exam surface calls it: nothing plays a target, nothing compares, and there is no could-not-score state because there is no score. |
| ARE-176 rules 1 to 4: practical exams as ordered checklists with per-step marks, evidence photos and an overall rubric. | absent | a checklist model in `packages/core/src/exam-profiles/` and a sitting surface | nothing: the word appears nowhere in the exam code. |
| ARE-179 rules 1 to 4: a viva scheduled with the teacher, synced to the calendar feed, drawing a question pool, graded by rubric afterwards. | absent | the calendar feed and a viva surface | nothing: no viva, no pool marking, no reschedule keeping pool state. |
| ARE-180 rules 1 to 4: hands-free review drawing weakest-first from an exam profile's pool, logged to `audio_sessions`. | absent | the audio-session path in `packages/db/src/repos/audio.ts` | nothing links an exam profile to an audio session. |
| ARE-181 rules 1 to 3: an oral attempt review that lines up each question, the recording with speed control, the rubric marks and the comments, with a flag into the dispute flow. | absent | the review screen for oral attempts | nothing: `ExamSittingStudio` mentions oral answers; no review surface plays a recording or shows criterion marks beside it. |
