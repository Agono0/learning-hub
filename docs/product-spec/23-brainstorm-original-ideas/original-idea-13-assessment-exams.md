> ORIGINAL IDEAS (proposals, separate count). Revision that replaces the earlier copy, API sketches added only, no new ideas, no duplicate credit.

# Original idea lane, chunk 13: assessment and exam preparation

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Assessment claims are cited with a full URL or marked UNCERTAIN. No claim is made that any of this improves scores.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-Y1 (original idea) A mock exam that adapts inside the learner's own deck

**Problem.** Review tells a learner what they know item by item. It does not tell them what a timed exam will feel like, and a fixed mock exam either wastes time on items that are far too easy or demoralizes with items that are far too hard. Adaptive testing solves this in principle, but the usual implementations need a calibrated item bank with psychometric parameters that a personal deck does not have.

**Proposed behavior.**

- A mock exam draws items from the learner's own decks, selecting each next item near the current ability estimate: correct answers raise the target difficulty, wrong answers lower it.
- Difficulty comes from observed data (the calibration record in chunk 8) where available, and from authored difficulty otherwise, with a visible "estimate quality" note when the data is thin.
- The exam has a fixed length and a fixed time, so the learner experiences both constraints, and it produces one score plus a confidence range, not a fake precise number.
- The exam never shows the answer during the run. Review happens after, as a separate step with the error forensics report.
- Items already seen in the last few days are excluded from selection, so the score reflects recall rather than short-term memory.

**Data.**

- `exam(id, deck_ids[], item_count, time_limit, policy_json)`.
- `exam_item(exam_id, position, card_id, difficulty_estimate, selected_by)`.
- `exam_result(exam_id, score, confidence_range, ability_estimate, duration)`.

**UI.**

- A pre-exam screen with the rules in one line each: length, time, no feedback until the end.
- A running timer that can be hidden (see chunk 12), and a progress count without a difficulty indicator.

**API.**

- `POST /exams` to start, `POST /exams/{id}/answers`, `POST /exams/{id}/finish`.
- `GET /exams/{id}/result` returning the score with its range and the ability estimate.

**Risks and unresolved choices.**

- Adaptive selection needs a difficulty estimate per item. Without calibration data, the exam is adaptive in name only. The app should say so rather than pretend.
- Comparing scores across learners requires item response theory, which needs a calibrated bank (https://en.wikipedia.org/wiki/Computerized_adaptive_testing). A personal deck cannot support that, so scores should be presented as personal progress, not as a ranking.
- Adaptive exams make item exposure a problem: learners at the same level see the same items. In a shared class, that is a leakage risk (same source).
- Reviewing items after an adaptive exam can leak information about which answers were wrong. The product must decide when review is allowed.

**Grounding.**

- Adaptive item selection, ability estimation, IRT for cross-test comparability, exposure and review concerns: https://en.wikipedia.org/wiki/Computerized_adaptive_testing

---

## OI-Y2 (original idea) Error forensics after a mock exam

**Problem.** A mock exam returns a score, and the learner learns almost nothing from it. Was the failure a missing word, a misread mark, a misread question, or running out of time? Those have different fixes, and a score cannot distinguish them. Without the distinction, the learner's response is usually "study more", which is the least efficient response available.

**Proposed behavior.**

- Every wrong answer in a mock exam is classified using the evidence the app already has: the answer's relation to the target (unknown word, wrong inflection, mark error, near-miss), the time spent on the item, and whether the item was answered at the end of the exam.
- The report groups errors by cause and links each group to a specific drill: orthography drills for mark errors, morphology drills for inflection errors, vocabulary for unknown words, pacing practice for time errors.
- The learner can override a classification with one tap, and the override is used to improve the classifier for that learner.
- The report shows what the same learner's error mix looked like in the previous mock, so a shift is visible.
- Items the learner got right but slowly are listed separately, because they are the fragile ones.

**Data.**

- `exam_error(exam_id, card_id, cause, evidence_json, learner_override)`.
- `error_mix(user_id, exam_id, counts_by_cause)`.

**UI.**

- A stacked bar of causes, tappable to the list of items in each cause.
- A "slow but right" list with the median time per item.

**API.**

- `GET /exams/{id}/forensics` returning causes, counts, and linked drill ids.
- `POST /exams/{id}/forensics/{card_id}/override`.

**Risks and unresolved choices.**

- Classification from timing and answer shape is a heuristic and will be wrong sometimes. Presenting it as a diagnosis overstates it; it should read as a hypothesis the learner can correct.
- Cause categories will differ by subject. A math deck's causes are not a language deck's causes, so the taxonomy must be per deck type.
- Linking to drills assumes the drills exist. Without them, the report is advice the app cannot act on.

**Grounding.**

- Near-miss and mark-error classification reuse the matching ladder and parse comparison in chunk 2: https://www.unicode.org/reports/tr15/

---

## OI-Y3 (original idea) Pacing practice that separates speed from knowledge

**Problem.** Timed exams fail learners who know the material but read slowly, especially in a second script or with vocalized text. Review apps train accuracy at leisure and then the learner meets a clock for the first time in the exam. The result is panic, not measurement.

**Proposed behavior.**

- A pacing mode that gives each item a target time band, shows a gentle indicator (not a countdown), and records whether the answer was right within, over, or under the band.
- The mode builds a personal time profile per item type: reading a vocalized word, answering a grammar item, writing a sentence. It reports "your comfortable time" and "your exam target", and shows the gap.
- Speed drills are separate from knowledge review. A learner who is fast and wrong gets knowledge work, not speed work.
- A "no-clock" option exists, because some learners need accuracy first and speed later.
- The pacing data feeds the exam planner, so a mock exam's time limit is realistic for that learner rather than generic.

**Data.**

- `time_profile(user_id, item_type, median_ms, p90_ms, samples)`.
- `pacing_attempt(card_id, target_band, actual_ms, correct)`.

**UI.**

- A subtle time bar that changes color at the band edge, never a red flashing clock.
- A personal pacing report with the comfortable and target lines.

**API.**

- `GET /pacing/profile?item_type=` and `POST /pacing/attempts` for time-band outcomes.
- `GET /exams/{id}/time-plan` to derive a realistic limit from the learner's own profile.

**Risks and unresolved choices.**

- Time pressure can harm learning and increase anxiety. The mode must be opt-in and easy to leave.
- Median times are noisy with few samples and vary by device and input method. The profile needs to record both.
- Setting an exam target time is a judgment. The app should derive it from the learner's own goals, not from a generic standard.

**Grounding.**

- None needed for the mechanic. The effect of pacing practice on exam performance is not established here (UNCERTAIN).

---

## OI-Y4 (original idea) Blueprint coverage: map a deck against an exam's published weights

**Problem.** Exam preparation is a coverage problem before it is a memory problem. A learner can spend months on the topics they enjoy and discover two weeks before the exam that a whole section is untouched. Published syllabi and exam blueprints state topic weights, but a deck rarely reflects them.

**Proposed behavior.**

- A deck can be mapped to a blueprint: a list of topics with weights and, where published, item counts.
- The app computes coverage per topic: how many cards exist, how many are introduced, and how well the learner performs, and compares the effort share to the blueprint weight.
- A coverage gap view ranks topics by weight times weakness, which is where the next hour is best spent.
- The blueprint is data with a source field, so a school's own weighting and a published syllabus are distinguishable, and a stale blueprint can be updated.
- The app never claims a topic is "covered" from card count alone; it shows card count and performance separately.

**Data.**

- `blueprint(id, exam_name, source, year, topics[{topic, weight, item_count}])`.
- `deck_topic_map(deck_id, card_id, topic, confidence)`.
- `coverage_report(deck_id, blueprint_id, per_topic{cards, introduced, accuracy})`.

**UI.**

- A grid with topics as rows, weight and effort share as paired bars, and a weakness color.
- A drill-down per topic listing the cards and their states.

**API.**

- `GET /coverage?deck=&blueprint=` and `POST /blueprints`.

**Risks and unresolved choices.**

- Mapping cards to topics is manual or model-assisted, and both are error-prone. The confidence field matters, and low-confidence mappings should be shown as approximate.
- Blueprints change yearly, and a stale one is worse than none. Each blueprint needs a source URL and a date.
- Optimizing for weights can produce shallow coverage. The app should warn when a topic has cards but no depth.

**Grounding.**

- None needed for the mechanic. Blueprint data is external and must be sourced per exam (UNCERTAIN for any specific exam).

---

## OI-Y5 (original idea) Item exposure and answer leakage controls for shared exams

**Problem.** Once a mock exam exists in a shared class, its items circulate. Learners share screenshots, answers get posted, and the second sitting is worthless. Most study apps have no concept of item exposure, because they treat decks as personal.

**Proposed behavior.**

- A shared exam can draw from a larger pool with variants, so two learners at the same level do not see identical sets, and a leaked item is one of many.
- Each item records how often it has been served and to which cohort, and the pool reports items that are over-exposed.
- Answer keys are not shipped with shared decks; they are checked server-side or revealed only after a session closes, depending on the deployment.
- A report of a leaked item flags it for retirement and records the evidence, without deleting the card from personal decks.
- The app tells teachers plainly what it can and cannot prevent, because screenshots defeat most controls.

**Data.**

- `exposure_stat(card_id, served_count, cohort_ids[], last_served)`.
- `variant_group(group_id, card_ids[])`.
- `leak_report(card_id, reporter, evidence_ref, status)`.

**UI.**

- A teacher view of exposure per item, sorted, with a retire action.
- A short honest note in the exam setup about what exposure control does not stop.

**API.**

- `GET /exams/{id}/exposure` and `POST /items/{id}/retire`.

**Risks and unresolved choices.**

- Variants require authored equivalent items, which is real content work. Automatic variant generation for Arabic text is not reliable.
- Server-side answer checking conflicts with offline-first operation, which the app otherwise wants. The deployment model must choose, or support both with a clear tradeoff.
- Retiring items reduces the pool and can make exams repetitive over time.

**Grounding.**

- Item exposure and the security tension between randomization and efficiency: https://en.wikipedia.org/wiki/Computerized_adaptive_testing
