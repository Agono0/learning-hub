# 19.54 Deliberate practice engine

**Status:** reachable - `packages/core/src/deliberate/deliberate-practice-engine.ts` exists and the import graph reaches it; `packages/core/tests/deliberate-practice-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/deliberate/deliberate-practice-engine.ts` (929 lines): the types, severity table, the function section and the session class at lines 1 to 160 and 636 to 929 were read; the three suite content blocks at lines 159 to 634 were skimmed only for their first drill. Tests were not run and no caller was read. Findings: the session never uses its tier to pick drills; the deficit rep counts every answer because every drill has a deficit text; repaired status is global across all cards; the base stability argument is unused; a tie in error classes goes to the first class listed; the grade cut points are fixed numbers; the three suites are expert topics (lock free code, numerical stability, clinical reasoning) with no review by a subject expert noted.

### PLN-502 Bug classes and severity weights

- **Parent / sub-features:** PLN-223
- **What it does:** Every wrong option is tagged with one of four bug classes, each with a fixed weight.
- **Rules and edge cases:**
  - 1. The classes are misconception at weight 4, procedural lapse at 3, boundary oversight at 2 and attentional slip at 1.
  - 2. The weights live in one lookup table.
  - 3. A correct option has no class.
  - 4. A wrong option may have no class, and then it adds no error to the record, a finding.
  - 5. The class names are written in code as snake case and need display text.
  - 6. The weights feed the mean severity and the repair card multiplier.
  - 7. The classes come from a named theory in the file header, with no citation check done here.
  - 8. A test asserts the four weights and that an unclassed wrong option is not counted.
- **Data:** the severity table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:45` to `:57` and `:147` to `:153`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:45` to `:57` and `:147` to `:153`
- **Baseline:** `[x]` exists, unclassed wrong options `[~]`.
- **Arabic and RTL:** Class labels need Arabic display text.

### PLN-503 Practice suite shape

- **Parent / sub-features:** PLN-223
- **What it does:** A suite holds drills with options and checkpoints for impasses.
- **Rules and edge cases:**
  - 1. A suite has an id, title, domain, background text, a mastery goal, drills and impasse checkpoints.
  - 2. A drill has a prompt, a targeted deficit text, a tier, a key insight and options.
  - 3. An option has an id, text, a correct flag, optional class, feedback and optional repair text.
  - 4. A checkpoint has a scenario, trigger, class, wrong reasoning, repair, reframing text and reflection questions.
  - 5. Tiers are foundational, intermediate, advanced and frontier stretch.
  - 6. Three suites ship in code: lock free concurrency, numerical stability for deep learning and clinical diagnostic debiasing.
  - 7. Suites are code constants, so a new suite needs a release, a finding.
  - 8. A test asserts every drill has exactly one correct option and every class has a checkpoint, a check that is not shown to exist.
- **Data:** three suites in code.
- **API and events:** none.
- **UI:** A suite picker.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:59` to `:137` and `:159` to `:168`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:59` to `:137` and `:159` to `:168`
- **Baseline:** `[x]` shape exists, content checks `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-504 Rolling accuracy and the practice zone

- **Parent / sub-features:** PLN-223
- **What it does:** The last answers decide whether to stretch, hold or scaffold.
- **Rules and edge cases:**
  - 1. Accuracy is successes over attempts, rounded to two places.
  - 2. No attempts gives accuracy 1, the sweet spot and the baseline message.
  - 3. Above 0.85 with at least three attempts recommends expanding difficulty.
  - 4. Below 0.65 with at least three attempts recommends micro scaffolds.
  - 5. Otherwise the recommendation is to maintain.
  - 6. The optimal flag is true for accuracy from 0.65 to 0.85 inclusive, and does not check the attempt count, so two misses out of two give accuracy 0 and a false flag with the maintain advice, a finding.
  - 7. The session passes the last five answers.
  - 8. A test asserts 0.85 holds and 0.86 expands at ten attempts, and the two attempt case.
- **Data:** none.
- **API and events:** none.
- **UI:** A coaching line under the drill.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:640` to `:687`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:640` to `:687`
- **Baseline:** `[x]` exists, small sample flag `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-505 Error taxonomy breakdown

- **Parent / sub-features:** PLN-223
- **What it does:** Recorded wrong answers are counted by class with a mean severity.
- **Rules and edge cases:**
  - 1. No errors gives zero counts, the class none and mean severity 0.
  - 2. Each error adds its weight to the sum.
  - 3. Counts are kept per class.
  - 4. The predominant class is the first class with the highest count in the order misconception, procedural lapse, boundary oversight, attentional slip.
  - 5. A tie therefore goes to the more severe class, a finding.
  - 6. Mean severity is rounded to two places.
  - 7. The breakdown is derived and not stored.
  - 8. A test asserts a two way tie returns the more severe class.
- **Data:** none.
- **API and events:** none.
- **UI:** A mistake summary after a session.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:689` to `:747`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:689` to `:747`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-506 Deliberate effort index and grade

- **Parent / sub-features:** PLN-223
- **What it does:** A number built from reps, deficit rate and repairs sets a grade label.
- **Rules and edge cases:**
  - 1. The index is reps times one plus 0.45 times the deficit rate times one plus 0.35 times the repair rate.
  - 2. Negative reps count as zero.
  - 3. Both rates are capped at 1 and are zero when reps are zero.
  - 4. The index is rounded to one place.
  - 5. Grades are Apprentice below 12, Proficient from 12, Frontier Specialist from 25 and Master Craftsman from 40.
  - 6. The cut points are fixed numbers with no source in this file, a finding.
  - 7. The grade is a label on effort and is not shown as a rank against other people.
  - 8. A test asserts 11.9 and 12, 24.9 and 25, and 39.9 and 40.
- **Data:** none.
- **API and events:** none.
- **UI:** A grade label with its inputs shown.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:749` to `:782`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:749` to `:782`
- **Baseline:** `[x]` exists, cut points need an owner decision `[ ]`.
- **Arabic and RTL:** Grade labels need Arabic text.

### PLN-507 Session submit and impasse trigger

- **Parent / sub-features:** PLN-223
- **What it does:** An answer is checked, logged and may open an impasse checkpoint.
- **Rules and edge cases:**
  - 1. Unknown suite ids, drill ids and option ids each throw an error.
  - 2. The answer is added to the history.
  - 3. The deficit rep counter rises for every drill with a deficit text, which is every drill, so the rate is always 1 in practice, a finding.
  - 4. A wrong option with a class adds to the error record.
  - 5. The first checkpoint with the same class is returned as the triggered impasse.
  - 6. The result carries the correct flag, class, feedback, the impasse id and the zone advice.
  - 7. The session keeps state in memory only, so a reload loses it, a finding.
  - 8. A test asserts a wrong classed answer returns the matching checkpoint and a bad id throws.
- **Data:** none.
- **API and events:** a submit call, not defined here.
- **UI:** Feedback text after each answer.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:796` to `:869`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:796` to `:869`
- **Baseline:** `[x]` exists, deficit rate `[~]` defect, saving `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-508 Impasse repair record

- **Parent / sub-features:** PLN-223
- **What it does:** A repair counts when its checkpoint id is real.
- **Rules and edge cases:**
  - 1. Recording a known checkpoint id adds it to a set.
  - 2. An unknown id returns false and records nothing.
  - 3. The set makes a repeat of one id count once.
  - 4. The repair count feeds the effort index.
  - 5. The record is not tied to the class or the user.
  - 6. A repair can be recorded with no matching error in the session, a finding.
  - 7. The counts reset with the session.
  - 8. A test asserts two records of one id give a count of one.
- **Data:** none.
- **API and events:** none.
- **UI:** A mark as repaired action.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:862` to `:869`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:862` to `:869`
- **Baseline:** `[x]` exists, link to errors `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-509 Repair card export

- **Parent / sub-features:** PLN-223
- **What it does:** Wrong options become review cards with a stability multiplier.
- **Rules and edge cases:**
  - 1. One card is made per wrong option that has a class, in every drill, whether or not the user chose it, a finding.
  - 2. The card id joins the suite, drill and option ids.
  - 3. With no repair recorded the multiplier is 0.8.
  - 4. With any repair recorded the multiplier is one plus 0.3 times the index over 25 minus 0.05 times the weight, rounded to two places.
  - 5. A multiplier is never below 0.6.
  - 6. The repaired flag is true if any repair exists, whatever the card, a finding.
  - 7. The base stability argument is ignored.
  - 8. A test asserts the cards for an untouched session all carry 0.8.
- **Data:** repair cards for review.
- **API and events:** none.
- **UI:** A add to deck prompt.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:891` to `:928`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:891` to `:928`
- **Baseline:** `[x]` exists, per user choice `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
