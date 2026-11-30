> ORIGINAL IDEAS (proposals, separate count). Revision that replaces the earlier copy, API sketches added only, no new ideas, no duplicate credit. Not assumed compatible with the repo's FSRS calibration.

# Original idea lane, chunk 9: scheduler adaptations for Arabic content shapes

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Empirical claims about learning outcomes are marked UNCERTAIN unless a source is cited. This file proposes mechanics, not proven effects.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-S1 (original idea) Items with dependencies, so a broken letter does not hide behind a passing word

**Problem.** Arabic content is nested: letters combine into words, words into phrases, phrases into sentences and verses. A single scheduler that treats every item as independent will happily keep a word at a long interval while the learner still cannot distinguish two of its letters, because the word is recognized as a whole shape. The failure stays hidden until a new word with the same letters appears.

**Proposed behavior.**

- Items can declare dependencies: a word item depends on its letter items, a phrase on its words, a verse on its phrases.
- A parent item's interval is capped while a dependency is weak. The cap is visible on the card ("held back: letter ب/ن not solid"), so the learner understands why.
- A failure on a parent item pushes a short review of the weakest dependency, not a full re-drill of everything below it.
- Dependencies are optional and can be added later; a deck without them behaves exactly as before.
- A cycle check prevents a dependency graph that cannot be scheduled.

**Data.**

- `item_dependency(parent_item_id, child_item_id, strength)`.
- `item_state(item_id, stability, difficulty, last_review, cap_reason)`.

**UI.**

- A small "held back by" chip on the card, tappable to review the dependency.
- A graph view for authors, to see where a deck's dependencies concentrate.

**API.**

- `POST /items/{id}/dependencies` and `GET /items/{id}/blockers`.
- `GET /schedule/next?learner_id=` honoring caps.

**Risks and unresolved choices.**

- Dependency graphs can explode in size and make the scheduler slow. Unresolved: limit depth to two levels and recompute caps nightly.
- Caps can starve a learner who is strong on the parent but weak on a dependency that the deck does not really need. The cap should be advisory unless the author marks it hard.
- The "strength" of a dependency is a modeling choice with no evidence behind it here (UNCERTAIN).

**Grounding.**

- Joining behavior and letter-level distinctions are data-driven properties, which is what makes letter items a sensible dependency unit: https://www.unicode.org/Public/UCD/latest/ucd/ArabicShaping.txt

---

## OI-S2 (original idea) Partial credit as a first-class grade

**Problem.** Most schedulers have right and wrong. Arabic answers are often partly right: the right root with the wrong pattern, the right word with a missing mark, three of five family members produced, a verse recalled with one word substituted. Treating these as wrong over-reviews the item; treating them as right over-estimates knowledge. The learner also gets no signal about what part was weak.

**Proposed behavior.**

- A grade is a vector over the item's parts (segments, words, marks, branches), not a single boolean. The scheduler consumes the vector: full credit advances, partial credit advances less, zero holds or drops.
- The parts are defined by the item type: word-level for sentences, mark-level for vocalized text, branch-level for family items.
- The learner sees which parts were credited, so "mostly right" is informative rather than vague.
- A partial-credit history lets the app detect a pattern, for example always losing the final word of a verse, and target it.
- Decks can opt out and use a simple boolean, so the feature is not forced on content that does not need it.

**Data.**

- `item_parts(item_id, parts[])`.
- `grade_vector(attempt_id, part_id, credit)`.
- `scheduler_input(attempt_id, aggregate_credit, method)`.

**UI.**

- A results view with per-part ticks and a single aggregate shown as "3 of 5".
- A trend line per part for long items.

**API.**

- `POST /grade/partial` with `{item_id, parts[]}` returning the aggregate and the scheduler effect.
- `GET /items/{id}/part-trends?learner_id=`.

**Risks and unresolved choices.**

- Aggregating a vector into one scheduler input is a modeling choice. Averaging parts treats a missing mark like a missing word, which is wrong for most decks. Unresolved: weighted parts, authored per item type.
- Partial credit can reward guessing on long items. A cap on how much credit a single part can contribute is needed.
- Learners may find part-level feedback noisy on short cards. The UI should collapse it when there is only one part.

**Grounding.**

- Mark-level and word-level parts map to real text structure (base plus combining marks), which is why the vector can be defined rather than invented: https://www.unicode.org/reports/tr15/

---

## OI-S3 (original idea) Deliberate interleaving of confusable items, with a cap

**Problem.** Spaced repetition naturally separates items in time, which is good for retention of each item and bad for discrimination between similar ones. Two confusable words reviewed a week apart both pass, and the learner still mixes them. The pair only gets tested when they happen to appear together, which is rare.

**Proposed behavior.**

- The scheduler can place a confusable pair adjacent in the same session, on purpose, at a controlled rate (for example at most two such pairs per ten items).
- Adjacency is used only when both items are due soon; the app does not pull an item forward far outside its interval.
- The pair review is a discrimination item (which one is this, given a context), not two independent recalls.
- A learner who gets both right twice in a row stops getting the adjacency, so the intervention is temporary.
- The similarity source is the index from chunk 5 for text, and a confusable table for letters and words.

**Data.**

- `confusable_pair(a_item_id, b_item_id, score, source)`.
- `interleave_policy(deck_id, max_pairs_per_session, cooldown_days)`.
- `pair_result(pair_id, attempt_id, discriminated)`.

**UI.**

- A session view that marks when an item is being shown as a contrast, so the learner knows why two similar cards appear together.
- A "stop showing these together" control.

**API.**

- `GET /schedule/pairs?session_id=` returning contrast pairs that fit the session policy.
- `POST /pairs/{id}/result` with the discrimination outcome, recorded separately from item reviews.

**Risks and unresolved choices.**

- Interleaving has costs: it can feel harder and can slow down a session. Whether it improves discrimination for this content is plausible but not established here (UNCERTAIN).
- Pulling items together distorts their individual intervals. The model must record that the item appeared as a contrast, not as a scheduled review.
- Too much interleaving turns review into a quiz game. The cap is the safeguard, and it needs a default that a teacher can change.

**Grounding.**

- Similarity for text can be computed from shared n-grams over normalized text, which requires a defined normalization policy: https://www.unicode.org/reports/tr15/

---

## OI-S4 (original idea) A leech workflow that repairs the card instead of punishing the learner

**Problem.** A card that fails repeatedly is usually a bad card: two valid answers, an ambiguous prompt, a translation that does not match how the learner thinks, or a fact that needs a mnemonic. Most systems respond by suspending it or by lowering its ease, which treats a content defect as a memory defect.

**Proposed behavior.**

- After a threshold of failures, the card leaves the normal queue and enters a repair queue with a short diagnosis form: what answer did you expect, was the prompt clear, is there a second correct answer, does the card need a hint.
- The learner can propose an edit or flag the card for the author. A proposed edit is stored as a suggestion, never applied silently.
- Until repaired, the card appears in a separate low-pressure set, so the learner keeps exposure without the failure loop.
- The author sees leech reports grouped by card, with the learner-proposed answers, which is often exactly the fix.
- A repaired card returns with a reset interval and a note that it changed.

**Data.**

- `leech_state(card_id, learner_id, failure_count, entered_at, diagnosis_json)`.
- `card_suggestion(card_id, learner_id, proposed_change, status)`.
- `repair_event(card_id, revision, resolved_by, ts)`.

**UI.**

- A repair card with four quick questions and an optional free-text note.
- An author inbox of leech reports with a one-click "accept suggestion" that opens the editor.

**API.**

- `GET /leeches?learner=` and `POST /leeches/{card_id}/diagnosis` with the short form.
- `POST /cards/{id}/suggestions` for learner-proposed edits, always pending until an author acts.

**Risks and unresolved choices.**

- Learners may not know why a card fails, and their diagnosis may be wrong. The form should offer "I do not know", and the author decides.
- Threshold choice affects how many cards enter repair. Too low floods authors; too high leaves learners suffering.
- Suggested edits are user content and may be wrong or malicious. They must never auto-apply, and the author must see the diff.
- In a shared deck with many learners, one learner's leech is another's easy card. Repair should be per card, not per learner, once a pattern appears.

**Grounding.**

- None needed for the mechanic. The card-level evidence is the learner's own attempts, which the app already stores.

---

## OI-S5 (original idea) A time budget with a minimum viable review

**Problem.** Daily quotas assume the learner has time. On a busy day they skip entirely, the backlog grows, and the next session is so long that they skip again. A scheduler that cannot shrink produces abandonment, which is the worst retention outcome.

**Proposed behavior.**

- The learner sets a daily time budget, and the scheduler fits the due load into it, prioritizing by urgency and by item fragility.
- When the budget cannot cover everything, the app offers a "minimum viable review": the smallest set that keeps the weakest items from decaying, with a clear statement of what is being deferred and when it will return.
- Deferred items are not marked as failures. They are rescheduled with a recorded reason, so the model can distinguish "forgot" from "did not see".
- A weekly view shows whether the learner is consistently over budget, and suggests reducing new items rather than compressing reviews.
- The budget can be a range (10 to 20 minutes) rather than a point, so the scheduler has room.

**Data.**

- `time_budget(learner_id, weekday_profile, min_minutes, max_minutes)`.
- `session_plan(session_id, planned_items[], estimated_minutes, deferred_items[], reason)`.
- `deferral(item_id, reason, returned_at)`.

**UI.**

- A session header showing the plan and the estimated time, with a "short version" button.
- A weekly adherence view.

**API.**

- `GET /schedule/plan?budget_minutes=` returning planned items, estimated minutes and deferrals.
- `POST /sessions/{id}/shorten` to switch a running session to the minimum viable set.

**Risks and unresolved choices.**

- Time estimates per item are rough and vary by content type. Unresolved: estimate from the learner's own median latency per item type after enough attempts.
- A minimum viable review can become the default and erode progress. The app should report how often the short version is used.
- Budgets interact with goals (chunk 3) and load shaping (chunk 3). Three load controls can contradict each other, so one must take precedence and say so.

**Grounding.**

- None needed for the mechanic. The effect on retention is a product hypothesis (UNCERTAIN).
