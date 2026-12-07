# Numeric thresholds, and why some of them look like duplicates

The next audit's question is not "which numbers are equal" but "which of these two numbers am I
looking at". Several thresholds in this codebase sit one integer or one decimal apart and answer
different questions; merging them would change behaviour on a learner's screen. This file groups
them by variable and states the question each one answers, so a later cleanup has something to
check against instead of a diff to guess at.

Rule for anyone adding a comparison: if it belongs to a rule already in this file, call the owner
(`isCorrectGrade` in `packages/core/src/grades.ts`, `resolveFsrsConfig` in
`packages/db/src/repos/fsrs-config.ts`). If it is a new question, add it here with its question in
the same commit, and add it to the allowlist in
`apps/web/tests/rating-thresholds-documented.test.ts` if it compares `rating`.

## `rating` (1-4): three rules, three questions

| Rule | Means | Where it lives | Question it answers |
| --- | --- | --- | --- |
| `rating > 1` | recalled; only Again is a miss | `analytics.ts` (x4), `weekly.ts` (x2), `fsrs-optimizer.ts`, the `v_daily_reviews` / `v_true_retention` views in `packages/db/src/client.ts` and migration 004, `repos/insights.ts`, `repos/stats.ts` | Did the learner retrieve this at all? Hard counts, because a hard recall is a recall. This is the right rule for retention, calibration and "was it correct today". |
| `rating >= 3` | Good or better | `CORRECT_GRADE` / `isCorrectGrade`, `packages/core/src/grades.ts` | Was the answer good enough that the card should be treated as known? Hard does not count, because Hard is a recall with effort. |
| `rating >= 2` | passed | `retention-planner/timing.ts:74` | Did the review pass at all, for the purposes of estimating how long a card will hold? Hard counts here; Again does not. |

Exact-grade comparisons (`rating === 1`, `rating === 3`, `!== 2`) are grade identities, not
thresholds: they name one grade rather than draw a line. They are not in this table and the ratchet
does not police them.

### Which word each surface uses (the trace)

Two of the three rules reach a learner under the same noun, on different screens. That is why the
rules must not be merged, and why one of the two sets of copy was changed.

| Surface | What the learner reads | Rule behind it | Source |
| --- | --- | --- | --- |
| Analytics, best hours | "Your best hours - recall accuracy by local hour", with "% correct" in the summary lines | `> 1` | `hourOfDayAccuracy`, `analytics.ts:375` |
| Analytics, today | "% correct today" | `> 1` | `v_daily_reviews.correct`, `packages/db/src/client.ts:237` |
| Analytics, retention | true retention | `> 1` | `v_true_retention`, `packages/db/src/client.ts:230-231` |
| Metacognition, calibration chart | "Y: actual recall accuracy" | `> 1` | `calibrationCurve`'s `actual`, `analytics.ts:102` |
| Schedule, next-session card | "Accuracy falls by about N points after roughly M reviews" (a follow-up copy change renames this to name the measure) | `>= 3` | `placeReviews`' success flag, `session-fatigue/sessions.ts` |
| Review route, adaptive new-card dose | nothing; not rendered | `>= 3` | `recentAccuracy`, `apps/web/src/server/handlers/review/route.ts:335` |

The schedule line is the one place where the noun accuracy sits on a `>= 3` measure, while every
other accuracy on screen is a `> 1` measure. A separate copy change renames that headline so it
names the measure; the rule underneath it does not change, and must not.

## `confidence`: two units, one name

| Unit | Where | Question |
| --- | --- | --- |
| 1-4, the stored self-report | `cognitive-load/index.ts:146`, `feedback-studio/feedback-engine.ts:567` (both `>= 4`), `analytics.ts:223` / `review.ts:24` / the analytics route (`=== 1`) | How confident did the learner say they were, on the four-point scale they were shown? |
| 0-1, a probability | `metacognition/correction-crucible.ts:39,81-83`, `pretesting/index.ts:371`, and the `0..1` range check at `pretesting/index.ts:474` | What is the chance this was recalled, as a number the calibration maths can use? |

The two are not interchangeable and a swapped comparison does not throw: `>= 0.7` against a 1-4
value is always true, `>= 4` against a 0-1 value is never true. Any code that moves between the two
must convert, not compare.

## `score`: 0-1 in some trees, marks in others

| Unit | Where | Question |
| --- | --- | --- |
| 0-1 | `courses/exam-attempts.ts:22` (validates the range), `curriculum/authoring/duplicates.ts:199` (`>= 0.75`), `apprenticeship/cognitive-apprenticeship-engine.ts:236,248` (`>= 0.8`) | How much of this was right, as a fraction? |
| Raw marks | `courses/item-analysis.ts:57` and `courses/placement.ts:139` (`>= 1` = right), `reading.ts:500` (`>= 2`) | Did this item earn at least one mark? |

`>= 1` is "correct" in the second group and "the whole thing" in the first, which is the trap.

## `accuracy`: fraction versus percent

Fraction: `games.ts:183` (`>= 0.8`), `arena/nemesis.ts:112-114` (`0.9 / 0.75 / 0.5`),
`flow/index.ts:81-93`. Percent: `practice/cat-engine.schema.ts:481` (`< 60`). A threshold written
for one unit silently means the opposite in the other.

## `state`: two questions on one variable

`state === 2` asks "is this card in review". `state >= 2` (insights) asks "is it past new and
learning, i.e. mature". Same column, different question, and the second is not a superset the first
can be derived from.

## `retention`: policy numbers that all look alike

`FSRS_DEFAULT_RETENTION = 0.9` (the global default), `PREP_DEFAULTS.targetRecall = 0.85` (exam prep
aims lower because the exam date is fixed), and the per-deck bounds enforced by
`resolveFsrsConfig`. Each is a different question about the same decimal; the deck value is user
policy, the default is a fallback, and the exam target is a planning assumption.
