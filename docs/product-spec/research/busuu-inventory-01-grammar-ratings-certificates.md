# Learning Hub research: Busuu chunk 1 — Grammar ratings, vocabulary review, CEFR certificates, Study Plan

Area: Busuu official help center (help.busuu.com). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary sources: official Busuu Help Center (help.busuu.com). No version pin available; retrieved 2026-11-29. Articles carry "Updated" stamps from 2023-11-08 to 2026-07-14. [V][D]
- No source was inaccessible.
- Measured fetch time (wall clock, `date`, EET = UTC+2, 2026-11-29): Busuu batch (5 pages): 01:07:39.683–01:07:40.334 (0.65 s). [V]

## 2. What Busuu documents

### 2.1 Grammar Review with a rating system

- Grammar Review collects every grammar topic learned in the course into one tab with two study modes: rule review (Tips) and practice exercises. Available only for the seven listed Complete courses (English, Spanish, Dutch, French, German, Italian, Japanese). [V — Grammar Review article]
- Documented model: each grammar topic carries a hidden rating representing the learner's personal skill in that topic; exercises carry their own ratings derived from the collective performance of all Busuu learners. Three inputs drive the system: the learner's performance, exercise difficulty, and time since last practice. Learners see only a mastery/strength level, not the underlying ratings. [V — same article, including its two footnotes]
- A personalized practice option picks the grammar topic the learner most needs to work on (based on their level) and suggests matching exercises. [V]

### 2.2 Vocabulary Review

- Words enter Vocabulary Review automatically when their Vocabulary lesson is completed successfully; manual additions or edits are not supported. [V — add-words article]
- Words are bucketed Weak / Medium / Strong; a review session quizzes a mix of all three. Review formats: self-graded flashcards with hidden translation (iOS only) or writing exercises (type what you hear, translate), the default elsewhere. [V — vocabulary review article]
- Placement-test interaction: a completed placement test marks vocabulary and grammar topics in lower levels as mastered, so placed learners may never see lower-level items in Review even if they completed those lessons. [V — add-words article]

### 2.3 Certificates (CEFR-aligned)

- Completing a course level (by passing a level completion test) yields a certificate showing: learner-chosen name (can differ from display name), the CEFR level reached, a grade, issue date, and a CEFR-aligned summary of demonstrated skills. [V — certificates article]
- Certificates are Premium-only and available only per listed course-level ranges (e.g. English/French/Spanish A1-C1; German/Italian/Portuguese A1-B2; Japanese A1-B1; Korean A1-A2; Chinese and Russian A1 only; Business Dutch/French B1). [V]

### 2.4 Study Plan

- Setup captures: motivation, target proficiency level, study days, time of day, reminder notifications, and daily minutes (5-30, with a documented recommendation of at least 10). Output: an estimated completion date. One plan per account (creating a new one deletes the old); Premium Plus only; completing the goal-level certificate finishes the plan. [V — Study Plan article]

## 3. Proposed Learning Hub design (proposal, not Busuu documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Skill ratings at two levels: per-topic learner ratings updated against per-exercise difficulty ratings estimated from population performance, with recency as a decay input; surface a coarse mastery level, keep raw ratings internal. [I — informed by 2.1]
- Automatic review-set membership: completing a content unit enrolls its items into review; no manual curation needed, at the cost of manual curation being impossible. [I — informed by 2.2]
- Placement tests as bulk-mastery writes: passing a placement marks all lower-level items mastered. [I — informed by 2.2]
- Certificates bound to an external standard (CEFR) with a skills summary, learner-chosen display name, and per-course availability matrix. [I — informed by 2.3]
- A commitment device (days, time, daily minutes, reminders) that outputs a single estimated completion date and retires itself on goal-certificate completion. [I — informed by 2.4]

## 4. Acceptance checks (proposed tests only)

- [ ] Answering grammar exercises updates the topic's mastery level; long inactivity lowers it without new answers. (Tests 2.1)
- [ ] Completing a vocabulary lesson adds its words to Review; no manual add path exists. (Tests 2.2)
- [ ] Passing a placement test into A2 marks A1 vocabulary and grammar as mastered. (Tests 2.2)
- [ ] A level certificate shows CEFR level, grade, issue date, and a CEFR-aligned skills summary. (Tests 2.3)
- [ ] A Study Plan with 10 minutes/day and 3 study days per week produces an estimated completion date; earning the goal-level certificate completes the plan. (Tests 2.4)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Certificates: Coursera/edX chunk owns the credential contract (verification URLs, identity tiers). Distinct Busuu semantics: external-standard alignment (CEFR), per-level certificates with skills summaries, and the placement-test bulk-mastery write.
- Mastery scoring: Khan chunk owns threshold/assessment-based mastery; Busuu's rating-based mastery (topic rating vs exercise-difficulty rating, recency input, hidden internals) is a distinct model.
- Study planning: Duolingo chunk 1 owns daily-goal/streak mechanics; Busuu's Study Plan adds target-level, schedule, and estimated-completion-date semantics.
- Vocabulary strength buckets (Weak/Medium/Strong) overlap Brainscape's confidence scale conceptually; Busuu's are system-computed without self-rating, which is the distinction.

Distinct content in this chunk: two-sided rating model (personal topic ratings vs population-calibrated exercise ratings) with recency decay and hidden internals, automatic review enrollment on lesson completion, placement-test bulk mastery, CEFR-bound certificates with availability matrix, Study Plan commitment contract.

## 6. Source ledger (exact URLs)

Official Busuu Help Center (no version pin available; retrieved 2026-11-29; per-article Updated stamps 2023-11-08 to 2026-07-14):

1. https://help.busuu.com/hc/en-us/articles/12575126438674-What-is-Grammar-Review
2. https://help.busuu.com/hc/en-us/articles/16941990776593-How-can-I-review-my-vocabulary
3. https://help.busuu.com/hc/en-us/articles/16559434818321-What-are-Certificates-and-how-can-I-get-them
4. https://help.busuu.com/hc/en-us/articles/16097312171153-What-s-a-Study-Plan-How-do-I-make-one
5. https://help.busuu.com/hc/en-gb/articles/16912162094865-How-do-I-add-words-to-my-Vocabulary-Review
