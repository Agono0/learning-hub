> EVIDENCE: Brilliant, official docs only, 20 unexecuted checks. A docs gap is not proof: do not claim mock tests are unavailable or that no topic reset exists.

# A4 - Brilliant: assessment ladder, XP, leagues, streaks and progress reset

Product: Brilliant (brilliant.org). Family (a), LMS assessment and release - the consumer-learning end of the family. Format: implementation-detail per the peer's spec of 29 Nov 2026.
License: observed, not inferred. `https://brilliant.org/terms-of-use/` states that all content "are protected by copyrights, trademarks, service marks, patents, trade secrets or other proprietary rights and laws" and that the user agrees not to "sell, license, rent, modify, distribute, copy, reproduce, transmit, publicly display, publicly perform, publish, adapt, edit or create derivative works from such materials or content". That is a proprietary, no-reuse terms page: **ideas only**, docs only, no content or code copied.
Also read: `https://brilliant.org/privacy/` (effective August 18, 2026).
Retrieved: 29 Nov 2026, 01:28-01:29 EET.

Sources (all brilliant.org, official):

- `https://brilliant.org/assessments/`
- `https://brilliant.org/help/features/what-is-xp/`
- `https://brilliant.org/help/features/what-are-leagues-and-leaderboards/`
- `https://brilliant.org/help/features/what-is-a-streak/`
- `https://brilliant.org/help/features/what-is-a-streak-charge/`
- `https://brilliant.org/help/features/what-are-learning-paths/`
- `https://brilliant.org/help/features/how-do-i-use-interactives-on-brilliant/`
- `https://brilliant.org/help/features/can-i-reset-course-progress/`
- `https://brilliant.org/privacy/`, `https://brilliant.org/terms-of-use/`

## Evidence status (read this first)

- **I tested nothing.** No Brilliant account, no subscription, no app install. Nothing here is an observation of a live session.
- Brilliant publishes no API reference and no schema. The evidence is its own product and help pages, each with a "Last updated" date where the page carries one (the help articles read here say October 7, 2026). This is marketing-plus-help documentation, which is weaker than an API contract: it describes intent and user-facing rules, not enforced constraints.
- [V] = stated on the cited page. [S] = dated or not-yet-live claim. [U] = not established. [INF] = my inference or design proposal, never feature credit.
- Dedup limits: first Brilliant chunk. Nothing to compare against, so no "new" or "distinct" claim.

## 1. The assessment ladder

Source: `https://brilliant.org/assessments/` (retrieved 29 Nov 2026).

### Behaviour as stated

Brilliant documents four assessment layers with different jobs [V]:

- **Skill checks**, at the end of every lesson: "a chance to solve problems on your own after learning a concept. They assess whether the idea has clicked, and whether you can recognize when and how to use what you learned." Low-stakes, continuous.
- **Personalized practice**: "uses your learning history to generate problems focused on areas that need more attention. Instead of repeating everything, you spend more time where practice can make the biggest difference."
- **Unit checks**: topics are divided into units (groups of lessons), and a unit check "test[s] everything in a unit, plus the earlier material it builds on. They use interleaving, mixing in problems from prerequisite topics alongside problems from the current unit."
- **Mock tests**: [S] "Coming Nov 2026" / "will start rolling out in November 2026", aimed at retention over a longer horizon (midterm, final, standardized test), covering "the widest range of skills and problem difficulties", explicitly so that "you can't simply guess the approach to solving a problem based on the units you've recently completed."

Failure is diagnosed, not just scored [V]: "Missing a problem might mean you need more practice on that type of problem. Or the true obstacle might be an earlier idea that never fully clicked. If so, lessons that let you review that idea would get added to your learning plan."

Reviews are a first-class step [V]: they "focus on the assessment problems you missed, and also ask you to explain problems you answered correctly to check for true understanding." Reviews exist for every assessment type, and a review that exposes a prerequisite gap can add prerequisite skills to the plan, "based on the pattern of your answers across current and prerequisite skills".

The underlying model is a skill graph [V]: "Every skill on Brilliant is connected to the ideas it depends on. Those relationships form a map of how understanding builds from foundational concepts to more advanced ones."

### Parameters and limits

| Element                  | Stated value / rule                                       | Notes                                         |
| ------------------------ | --------------------------------------------------------- | --------------------------------------------- |
| Assessment types         | skill check, personalized practice, unit check, mock test | four layers, distinct purposes                |
| Skill check placement    | end of every lesson                                       | per-concept gate, low stakes                  |
| Unit check coverage      | current unit + prerequisite material                      | interleaved by design                         |
| Mock test availability   | [S] rolling out November 2026                             | not live at retrieval                         |
| Review availability      | "for every type of assessment"                            | includes explaining correct answers           |
| Prerequisite remediation | added to the learning plan on a pattern match             | rule described qualitatively, not numerically |

### Edge cases

- [V] A unit check can fail a learner on prerequisite material, not only on the current unit - so a "unit" score is not a measure of that unit alone.
- [V] A review asks the learner to justify correct answers, so a lucky correct answer is not treated as proof of understanding.
- [V] Remediation is triggered by "the pattern of your answers", but no threshold is published. [U] How many misses, over what window, trigger a prerequisite addition is not stated.
- [S] Mock tests are announced, not live. Anything about their scoring or cadence is unknown.
- [U] Whether any of these assessments is timed, and whether retakes are capped, is not stated on the pages read.

## 2. Learning paths

Source: `https://brilliant.org/help/features/what-are-learning-paths/` (retrieved 29 Nov 2026).

### Behaviour as stated

A Learning Path is "a guided sequence of topics" in a subject area, organising related topics "in a logical order so you can learn progressively". Each path contains [V]: a recommended topic order; "interactive concepts that mix explanations with hands-on practice problems"; and "regular assessments - a skill check at the end of each concept, and unit checks that mix a unit's problems with the earlier material it builds on".

Thirteen paths are listed with levels [V], from Math Foundations (Grades 4-7) through Algebra Fundamentals, Intermediate Algebra, Advanced Algebra, Advanced Math, Programming & CS, Python, Data Analysis, Science, Logical Reasoning, Everyday Math, Technology, to Mind-Bending Math.

### Parameters and limits

| Field       | Values                                | Notes                                                                                                                                                                                                            |
| ----------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Path        | 13 named paths                        | Math Foundations, Algebra Fundamentals, Intermediate Algebra, Advanced Algebra, Advanced Math, Programming & CS, Python, Data Analysis, Science, Logical Reasoning, Everyday Math, Technology, Mind-Bending Math |
| Level label | grade band or qualitative             | e.g. "Grades 4-7", "Foundational", "Intermediate", "Advanced"                                                                                                                                                    |
| Contents    | ordered topics, concepts, assessments | order is a recommendation, pace is the learner's                                                                                                                                                                 |

### Edge cases

- [V] The level is a label, not a prerequisite check: nothing states that a learner is blocked from a path above their level.
- [V] Pace is self-directed ("at your own pace"), so there is no cohort or deadline in the model.
- [U] Whether a path can be reordered or a topic skipped without losing progress is not stated.
- [U] How a path relates to the skill graph's dependency edges is not stated; the two are described separately.

## 3. XP: an economy with an anti-farm rule

Source: `https://brilliant.org/help/features/what-is-xp/` (retrieved 29 Nov 2026; page says last updated October 7, 2026).

### Behaviour as stated

XP "measures your learning activity", earned "by completing concepts and solving problems" [V], and "The amount of XP you earn corresponds to the time and effort required" [V] - so it is weighted, not one point per action.

The anti-farm rule is explicit [V]: "Redoing a concept on a later day can earn XP again. Repeating the same concept on the same day does not earn additional XP."

XP is weekly [V]: "Each week, your weekly XP resets to zero. You join a new league group when you first earn XP that week, not automatically at the reset." Weekly XP is visible in the Leagues section of the home page [V].

### Parameters and limits

| Rule                | Stated behaviour                                                   |
| ------------------- | ------------------------------------------------------------------ |
| Earning             | completing concepts, solving problems, engaging with topic content |
| Weighting           | proportional to time and effort                                    |
| Same-day repeat     | no additional XP                                                   |
| Later-day repeat    | XP can be earned again                                             |
| Reset cadence       | weekly, to zero                                                    |
| League join trigger | first XP earned that week, not the reset moment                    |

### Edge cases

- [V] The dedupe key is (concept, day), not (concept). A learner can farm a concept across days but not within one.
- [V] Weekly reset to zero plus join-on-first-XP means a learner who never earns XP in a week never enters a league group; there is no "zero score" cohort.
- [U] How "time and effort" is measured (wall clock, problem count, difficulty tier) is not stated.
- [U] Whether XP is awarded for a failed attempt, a hint-assisted solve, or a review is not stated.

## 4. Leagues and leaderboards

Source: `https://brilliant.org/help/features/what-are-leagues-and-leaderboards/` (retrieved 29 Nov 2026).

### Behaviour as stated

"Brilliant's Leagues are weekly competitions where you compete against other learners for the most XP in a given week" [V], and "Each League is comprised of 30 learners" [V].

The week boundary is stated with a daylight-saving caveat [V]: "Leagues begin and end every Monday at 3 AM UTC (Sunday at 8 PM PDT/11 PM EDT during daylight saving time, or 7 PM PST/10 PM EST during standard time)."

Movement is promotion, relegation or stay, "based on their ranking" [V]. There are "10 league levels", named [V]: Hydrogen, Lithium, Carbon, Neon, Titanium, Xenon, Barium, Neodymium, Tungsten, Einsteinium.

### Parameters and limits

| Field       | Value                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------- |
| Cohort size | 30 learners                                                                                    |
| Period      | one week, boundary Monday 03:00 UTC                                                            |
| Movement    | advance / stay / move down by ranking                                                          |
| Levels      | 10: Hydrogen, Lithium, Carbon, Neon, Titanium, Xenon, Barium, Neodymium, Tungsten, Einsteinium |
| Score       | weekly XP                                                                                      |

### Edge cases

- [V] The boundary is a fixed UTC instant, so a learner's local "week" starts at a different local time; the page states the US-Pacific equivalents rather than a per-user local boundary.
- [V] Cohorts are formed on first XP of the week, so cohort membership is not stable across weeks even at the same level.
- [U] How ties at a promotion boundary are broken is not stated.
- [U] What happens if fewer than 30 learners earn XP in a level that week is not stated.

## 5. Streaks and streak charges

Sources: `https://brilliant.org/help/features/what-is-a-streak/`, `https://brilliant.org/help/features/what-is-a-streak-charge/` (retrieved 29 Nov 2026).

### Behaviour as stated

The streak qualification rule is concrete [V]: "To extend your streak, you must complete either 3 problems or a full concept in a single day. Each qualifying day of activity increases your streak count by one."

Protection is a consumable [V]: completing a concept or practice "can earn a Streak Charge when you are eligible and have room for another charge. Not every completion earns one, and you can hold a maximum of two Streak Charges at a time." Charges "never expire", and on a missed day one "will be automatically applied to preserve your streak".

Crucially, a charge preserves without extending [V]: "Using a Streak Charge keeps your streak intact but does not count as a day of activity, so your streak won't be extended - it'll stay where it is when the charge is applied."

There is a second protection path [V]: "Eligible long streaks may also receive a free automatic save. If no protection applies, your streak resets to 0."

### Parameters and limits

| Rule                | Value                                                             |
| ------------------- | ----------------------------------------------------------------- |
| Daily qualification | 3 problems, or one full concept, in a single day                  |
| Charge cap          | 2 held at a time                                                  |
| Charge expiry       | none stated ("never expire")                                      |
| Charge application  | automatic on a missed day                                         |
| Charge effect       | streak preserved, not incremented                                 |
| Free save           | for "eligible long streaks", automatic; eligibility not published |
| Failure             | reset to 0                                                        |

### Edge cases

- [V] A protected day is not a counted day: two charges can hold a streak for two days while the count stays flat, so streak count is not elapsed time.
- [V] Charge earning is probabilistic ("Not every completion earns one") and capped, so the mechanic is a limited resource, not a guaranteed safety net.
- [V] A second, undocumented-threshold protection ("eligible long streaks") sits above charges. [U] What makes a streak "eligible" is not stated.
- [U] The day boundary for a streak (local vs UTC) is not stated on these pages, which matters because the league week boundary is explicitly UTC.
- [U] Whether a charge is consumed by a day where the learner did nothing at all, versus a partial day, is not stated.

## 6. Interactives and answer entry

Source: `https://brilliant.org/help/features/how-do-i-use-interactives-on-brilliant/` (retrieved 29 Nov 2026).

### Behaviour as stated

"Most problems on Brilliant are interactive - instead of just picking a multiple-choice answer, you'll type expressions, drag pieces around, and manipulate things directly on screen" [V].

Answer entry uses a math keyboard that "shows up in problems across many topics whenever you need to enter a number or an expression as your answer - it isn't tied to any one subject" [V]. Its documented keys [V]: digits 0-9 and `+`, `−`, `×`; a fraction key where existing input becomes the numerator; a square-root key with an empty box; arrow keys that move the cursor into and out of denominators and roots; and a delete key. A "Start over" button beneath a problem resets it to a blank slate [V].

### Parameters and limits

| Element             | Behaviour                                                      |
| ------------------- | -------------------------------------------------------------- |
| Answer modes        | multiple choice, typed expression, drag, direct manipulation   |
| Math keyboard scope | cross-topic, appears wherever a number or expression is needed |
| Structural keys     | fraction, square root, cursor in/out, delete                   |
| Reset control       | "Start over" beneath the problem                               |

### Edge cases

- [V] Cursor state matters: "whatever you type stays inside [a fraction or root] until you press ► to step back out" - the documented failure mode is a learner typing into the wrong nesting level.
- [V] "Start over" is per problem, so a wrong entry is recoverable without leaving the item.
- [U] How a typed expression is graded (symbolic equivalence vs string match) is not stated, and it is the single most load-bearing unknown in this section.
- [U] Whether drag interactions have an accessible keyboard equivalent is not stated.

## 7. Progress reset

Source: `https://brilliant.org/help/features/can-i-reset-course-progress/` (retrieved 29 Nov 2026).

### Behaviour as stated

There is no whole-topic reset [V]: "Brilliant does not offer a feature to reset an entire topic at once, but you can reset your progress from a specific point onward."

Per concept [V]: from the topic page, use the Redo icon or Review button, then "Reset concept", then confirm. Per unit, on web [V]: tap a unit and choose "Reset progress to here", which "erases your progress in that unit and every unit after it in the topic - it can't be undone".

The page also records a naming migration [V]: "courses are now topics, levels are units, and lessons are concepts. Your progress and content stay the same."

### Parameters and limits

| Action                 | Scope                                      | Reversible                   |
| ---------------------- | ------------------------------------------ | ---------------------------- |
| Reset concept          | one concept                                | not stated                   |
| Reset progress to here | that unit and all later units in the topic | explicitly "can't be undone" |
| Reset whole topic      | not offered                                | -                            |

### Edge cases

- [V] "Reset to here" is a forward truncation, so resetting an early unit wipes everything after it - a destructive action whose blast radius is larger than the unit the learner tapped.
- [V] The destructive action is available on web only, per the page.
- [V] The renaming (courses to topics, levels to units, lessons to concepts) is a user-visible vocabulary migration with progress preserved. Worth noting as a precedent: names changed, data did not.
- [U] Whether a reset also clears XP already earned, or the streak, is not stated - and since XP is earned per completion, this matters.

## 8. Proposed place in our app (design only)

[INF] Design proposal. Not source fact, not authority to implement.

Screens:

- **Concept end card** with a skill check that is visibly low-stakes (no timer, retry allowed) and a one-tap path to the review of anything missed.
- **Unit check intro** that says out loud it includes prerequisite material, with the specific prerequisite skills listed, so a failure is interpretable rather than mysterious.
- **Review screen** that asks for a short justification on correct answers as well as wrong ones, and offers "add prerequisite skill to plan" when the pattern suggests it.
- **Home** with three separate counters: streak (with charges shown as discrete slots), weekly XP, league position. Not one combined "progress" number; the source keeps them independent and each has a different reset rule.
- **League card** showing the cohort of 30, the boundary in the learner's local time converted from a fixed UTC instant, and the promotion/relegation line drawn on the list.
- **Reset dialog** that states the blast radius in the learner's own words ("this erases Unit 4 and every unit after it"), requires typing the unit name, and says whether XP and streak are affected.

Data model (proposal):

- `skill`, `skill_dependency` (edges for the graph), `concept` (belongs to unit, belongs to topic), `unit`, `path` (ordered topics).
- `assessment` (`kind` skill_check | practice | unit_check | mock, `scope_unit`, `interleaves_prerequisites` bool), `assessment_item` (links to `skill`), `attempt`, `response` (`item_id`, `answer_payload`, `correct`, `hint_used`), `review` (`attempt_id`, `explanation_text`, `prerequisite_flag`).
- `xp_ledger` (`learner`, `source_id`, `amount`, `awarded_at`, `day_key` unique with `source_id`) - the unique constraint is the anti-farm rule.
- `league_week` (fixed UTC boundary), `league_cohort` (30 slots, membership assigned on first XP), `league_level` (ordered 10).
- `streak` (`count`, `last_qualifying_day`, `charges_held` max 2, `charge_events`), with the day boundary stored explicitly because the source does not state it.
- `progress_reset` (learner, unit_id, `truncated_from`, `at`, `actor`) as an audit row, since the action is irreversible.

API needs (proposal):

- `POST /xp/awards` idempotent on (source, day) and returning the resulting weekly total.
- `POST /leagues/join` implicit on first award of the week, returning cohort id.
- `POST /streaks/qualify` idempotent per day; a separate `POST /streaks/consume-charge` that preserves without incrementing.
- `POST /progress/reset` requires `scope` plus an explicit `confirm_truncation` flag and returns the affected unit list.
- `GET /assessments/{id}/next` returning items drawn across prerequisite skills, with the drawn skill ids exposed so the interleaving is auditable.

## 9. Acceptance criteria (unexecuted - no test was run)

Grounded in the pages cited above. None were run.

Assessment

- [ ] A skill check appears at the end of every concept.
- [ ] A unit check draws items from the current unit and at least one prerequisite skill.
- [ ] A review exists for every assessment type and prompts an explanation on correct answers.
- [ ] A prerequisite gap detected in review can add prerequisite skills to the plan.
- [ ] Mock tests are absent until the announced rollout.

XP and leagues

- [ ] Repeating the same concept twice in one day awards XP once.
- [ ] Repeating it on a later day awards XP again.
- [ ] Weekly XP resets to zero at the stated boundary.
- [ ] A learner joins a cohort only after earning XP that week.
- [ ] A cohort holds 30 learners and moves them up, down or keeps them by rank.
- [ ] Ten league levels exist with the stated names and order.

Streaks

- [ ] Three problems in a day extends the streak by one.
- [ ] A full concept in a day extends the streak by one.
- [ ] At most two charges are held; earning is not guaranteed.
- [ ] A charge applies automatically on a missed day and does not increment the count.
- [ ] With no protection available, a missed day resets the streak to zero.

Interactives and reset

- [ ] A typed expression can be entered with fractions and roots, with the cursor stepping out of nesting.
- [ ] "Start over" clears the current problem only.
- [ ] "Reset progress to here" erases that unit and all later units and cannot be undone.
- [ ] No whole-topic reset exists.

## 10. Unknowns, limits, counts

- Arabic and RTL: [U] nothing here claims RTL or Arabic behaviour. All pages read are English and no interface was opened.
- [U] Product and help pages, not a contract. No API, no schema, no enforced-constraint documentation exists for Brilliant that I found.
- [U] The most load-bearing gaps: how typed answers are graded (symbolic vs string), how mastery is computed and whether a number is exposed, the streak day boundary, XP weighting, and whether a progress reset clears XP or streak.
- [S] Mock tests are announced for November 2026 and are not live at retrieval.
- [U] Not read this pass: the AI tutor's mechanics beyond the reviews description, parent dashboard, Brilliant for Educators, subscription tiers, offline app behaviour.
- Raw counts for this file: 11 top-level sections including the evidence-status header; 0 blockquoted lines; 7 parameter tables; 20 acceptance checkboxes, all unexecuted. Raw figures for this file only, not a distinct-content count against any other file.
