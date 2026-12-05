# 20.35 Objective alignment and Bloom levels

**Status:** reachable - `packages/core/src/curriculum/authoring/alignment.ts` exists and the import graph reaches it; `packages/core/tests/curriculum-hand-overrides.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/alignment.ts` (338 lines, header read) and `bloom.ts` (136 lines, header read): for each lesson objective and each course outcome the tool asks whether any exercise shares the objective's skill link or content terms, and the header says the answer is a lexical overlap score and not a judgment of fit, so a course that teaches by analogy or synonym scores low even when fine; `ALIGN_MATCH_THRESHOLD` 0.34 and `OUTCOME_MATCH_THRESHOLD` 0.4; match basis skill, terms, skill+terms or none; `alignCourse`, `ALIGNMENT_RULES`, `alignmentFindings`, `levelGrid`; `BLOOM_LEVELS` remember, understand, apply, analyze, evaluate, create; `bloomRank` 1 to 6; `readObjective` reads an objective's verb; `FORMAT_CEILING` and `RESPONSE_KIND` (recognition or production) per exercise type; `formatCanReach(type, level)`; `ceilingHistogram`. The bloom header says both mappings are conventions, not measurements.

### LMS-295 A score that is not a verdict

- **Parent / sub-features:** LMS-253 area 20.
- **What it does:** Alignment is shown as an overlap number with its limits stated.
- **Rules and edge cases:**
  - 1. The score is lexical overlap between an objective and the exercises.
  - 2. The help says a course that uses analogy or synonyms can score low and be fine.
  - 3. The score is never shown to learners.
  - 4. A low score is a question for the author, worded as such.
  - 5. The author can mark an objective as covered by hand, with a note.
  - 6. A hand mark is shown beside the score and does not hide it.
  - 7. Scores are rounded to two places.
  - 8. A test builds an objective with a matching exercise and one without and asserts different scores and the help text.
- **Data:** hand marks `[unverified]`.
- **API and events:** none.
- **UI:** an alignment table.
- **Repo placement:** `packages/core/src/curriculum/authoring/alignment.ts:82`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] Learners never see scores.
- **Test plan:** a two-score test; a help test; a hand-mark test.
- **Sources:** `packages/core/src/curriculum/authoring/alignment.ts:1` to `:8`.
- **Baseline:** `[x]` exists. `[x]` hand marks on an exercise match: `packages/core/src/curriculum/authoring/hand-overrides.ts` (`applyHandOverrides`), page `/course-authoring/hand-marks`, tests `packages/core/tests/curriculum-hand-overrides.test.ts`.
- **Arabic and RTL:** Term overlap on Arabic text depends on the term step, `[unverified]`.

### LMS-296 Match thresholds and basis

- **Parent / sub-features:** LMS-295.
- **What it does:** A match is called at two bars and its basis is shown.
- **Rules and edge cases:**
  - 1. A lesson's own exercises match an objective at 0.34 or more.
  - 2. A course outcome matches a lesson at 0.4 or more, since objectives are short.
  - 3. The basis is skill, terms, both or none.
  - 4. A skill link is a stronger basis than shared terms, `[unverified]`.
  - 5. The matrix shows each cell's basis.
  - 6. The thresholds are constants and tests import them.
  - 7. An author can see the shared terms that caused a match.
  - 8. A test with a skill link and no shared terms asserts the basis skill.
- **Data:** none.
- **API and events:** none.
- **UI:** a cell detail.
- **Repo placement:** `packages/core/src/curriculum/authoring/alignment.ts:18` and `:22`.
- **Dependencies:** LMS-295.
- **Acceptance:**
  - [ ] Both bars are exact.
  - [ ] The basis is shown.
- **Test plan:** a threshold test; a basis test; a shared-terms test.
- **Sources:** `packages/core/src/curriculum/authoring/alignment.ts:17` to `:22`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The matrix mirrors.

### LMS-297 Six Bloom levels, as a convention

- **Parent / sub-features:** LMS-295.
- **What it does:** An objective's verb is read to a level, and the help says it is a convention.
- **Rules and edge cases:**
  - 1. Levels are remember, understand, apply, analyze, evaluate and create, ranked 1 to 6.
  - 2. `readObjective` reads the verb of an objective and returns a level when it can.
  - 3. A verb with no mapping gives no level, and `unmappedBloomVerbs` lists such verbs, which is used in tests.
  - 4. The level is what the author claims the learner will do, not how hard it is.
  - 5. A reading is shown with the verb it used.
  - 6. An author can set a level by hand.
  - 7. Learners never see a Bloom level as a label on themselves.
  - 8. A test reads three objectives of three verbs and asserts their levels.
- **Data:** a hand level `[unverified]`.
- **API and events:** none.
- **UI:** a level chip with its verb.
- **Repo placement:** `packages/core/src/curriculum/authoring/bloom.ts:73`.
- **Dependencies:** LMS-295.
- **Acceptance:**
  - [ ] The convention is stated.
  - [ ] The verb is shown.
- **Test plan:** a three-verb test; an unmapped test; a hand-level test.
- **Sources:** `packages/core/src/curriculum/authoring/bloom.ts:1` to `:30`.
- **Baseline:** `[x]` exists. `[x]` hand level: `hand-overrides.ts` (`HandLevel`, `applyHandOverrides`), kept beside the verb reading; same page and tests.
- **Arabic and RTL:** Verbs are English, Arabic verbs are a gap and need a mapping.

### LMS-298 What an exercise format can reach

- **Parent / sub-features:** LMS-295.
- **What it does:** Each exercise type has a ceiling level and a response kind.
- **Rules and edge cases:**
  - 1. `FORMAT_CEILING` gives the highest level a type can reach.
  - 2. `RESPONSE_KIND` says recognition or production.
  - 3. `formatCanReach(type, level)` says whether a type can reach a level.
  - 4. A multiple choice type has a lower ceiling than a free production type, `[unverified]`.
  - 5. A finding fires when an objective's level is above every exercise ceiling in its lesson.
  - 6. The finding is a question and not an error.
  - 7. `ceilingHistogram` counts exercises per ceiling level.
  - 8. A test asserts every exercise type appears in both maps.
- **Data:** none.
- **API and events:** none.
- **UI:** a level histogram.
- **Repo placement:** `packages/core/src/curriculum/authoring/bloom.ts:93` and `:127`.
- **Dependencies:** LMS-295.
- **Acceptance:**
  - [ ] Every type has both values.
  - [ ] An unreachable level is flagged.
- **Test plan:** a coverage test; a reach test; a histogram test.
- **Sources:** `packages/core/src/curriculum/authoring/bloom.ts:93` to `:136`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The histogram mirrors.

### LMS-299 The level grid

- **Parent / sub-features:** LMS-295.
- **What it does:** A grid shows how many objectives sit at each level.
- **Rules and edge cases:**
  - 1. `levelGrid` returns the six levels and counts for each.
  - 2. The grid has a text version.
  - 3. A course with all objectives at remember is shown with a neutral note and not a warning.
  - 4. The grid is for authors only.
  - 5. Counts are exact.
  - 6. Missing readings are counted apart.
  - 7. The grid is on the device.
  - 8. A test builds objectives at three levels and asserts counts and a missing count.
- **Data:** none.
- **API and events:** none.
- **UI:** a grid and a table.
- **Repo placement:** `packages/core/src/curriculum/authoring/alignment.ts:333`.
- **Dependencies:** LMS-295.
- **Acceptance:**
  - [ ] Counts are exact.
  - [ ] A text version exists.
- **Test plan:** a count test; a missing-count test; a text test.
- **Sources:** `packages/core/src/curriculum/authoring/alignment.ts:333`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The grid mirrors and keeps level order.

### LMS-300 Outcome to lesson coverage

- **Parent / sub-features:** LMS-295.
- **What it does:** Each course outcome is matched to lessons and an unmatched outcome is shown.
- **Rules and edge cases:**
  - 1. An outcome matches a lesson when its overlap is at or above 0.4.
  - 2. An outcome with no match is listed as unmatched.
  - 3. An outcome matched to many lessons shows the best three.
  - 4. The list is in outcome order.
  - 5. An unmatched outcome is a question, not an error.
  - 6. The author can link an outcome to a lesson by hand.
  - 7. A link is stored with the course.
  - 8. A test builds two outcomes, one matched and one not, and asserts the lists.
- **Data:** an outcome link `[unverified]`.
- **API and events:** none.
- **UI:** an outcome list.
- **Repo placement:** `packages/core/src/curriculum/authoring/alignment.ts:48`.
- **Dependencies:** LMS-295.
- **Acceptance:**
  - [ ] Unmatched outcomes are listed.
  - [ ] A hand link is kept.
- **Test plan:** a two-outcome test; a top-three test; a link test.
- **Sources:** `packages/core/src/curriculum/authoring/alignment.ts:48` and `:20`.
- **Baseline:** `[x]` the row type exists. `[x]` hand links: `hand-overrides.ts` (`HandOutcomeLinks`, keyed by the outcome text); same page and tests.
- **Arabic and RTL:** The list mirrors.
