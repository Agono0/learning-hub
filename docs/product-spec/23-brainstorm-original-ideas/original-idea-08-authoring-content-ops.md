> ORIGINAL IDEAS (proposals, separate count). Revision that replaces the earlier copy, API sketches added only, no new ideas, no duplicate credit.

# Original idea lane, chunk 8: authoring tools and content operations

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Claims are cited with a full URL or marked UNCERTAIN. Licensing statements here are questions to check, not conclusions.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-A1 (original idea) A vocalization editor built around marks, not text runs

**Problem.** Teachers authoring Arabic content edit text in a field that behaves like a plain text box. Adding a mark means placing a cursor between characters, and a wrong placement is invisible until the card renders. Copying a vocalized word into another card often carries inconsistent marks. Reviewers cannot see what changed in a revision, because a diff of a vocalized string is unreadable at character level.

**Proposed behavior.**

- The editor renders each word as a base skeleton with mark slots above and below. A teacher clicks a slot to add or remove a mark, and illegal combinations are blocked with a reason.
- Every mark records who added it: the teacher, an import, or a machine suggestion. The card view can then show only teacher marks in a strict mode.
- Diffs between revisions show mark-level changes: "fatha added on the second letter of word 3", not a character diff.
- A consistency checker flags a word that appears with different mark sets in the same deck, and offers to adopt one.
- A keyboard mode for experienced teachers types marks inline, but the editor still normalizes and reports placement errors.

**Data.**

- `word_mark_state(word_id, base, marks[{slot, char, source, author, ts}])`.
- `revision_diff(card_id, from_rev, to_rev, changes[])` with change kinds: add_mark, remove_mark, move_mark, change_letter.

**UI.**

- A word-level editing surface with slots, plus a plain-text toggle for pasting.
- A consistency panel listing words with divergent mark sets.

**API.**

- `PATCH /cards/{id}/words/{word_id}/marks` with a mark operation list.
- `GET /cards/{id}/revisions/{rev}/diff`.

**Risks and unresolved choices.**

- Slot-based editing assumes a mark-to-letter model that fits Arabic but not every script a deck may contain. Mixed-script cards need a fallback to the plain editor.
- Teachers have strong habits. A slot UI may be slower than typing for an experienced user, so both modes must stay available and produce identical data.
- Machine-suggested marks must never look identical to teacher marks, or the provenance distinction erodes in practice.
- Storing per-mark provenance increases data size and complexity. Unresolved: provenance at word level with a teacher-confirmed flag may be enough.

**Grounding.**

- Combining marks attach to a base character in memory, and their canonical order matters, which is why slot-based editing must normalize: https://www.unicode.org/reports/tr15/

---

## OI-A2 (original idea) An example-sentence bank with license and difficulty metadata

**Problem.** Cards are better with example sentences, and teachers write the same examples repeatedly or invent awkward ones. A shared sentence bank helps, but only if each sentence carries where it came from, what license it is under, and how hard it is. Without that, a deck built from the bank has unclear provenance and unpredictable difficulty.

**Proposed behavior.**

- The bank stores sentences with source, license, attribution text, register, and a difficulty estimate from vocabulary and structure.
- A card can link to a sentence rather than copy it, so a correction to the sentence propagates, and a license change can be handled in one place.
- The authoring UI shows sentences that use the card's target word in its exact inflected form, with the form highlighted, and ranks them by length and by how many other unknown words they contain for the deck's level.
- A duplicate check collapses near-identical sentences and points to the existing entry instead of adding another.
- A "provenance visible" rule puts the attribution in the deck's about page automatically, generated from the sentences actually used.

**Data.**

- `sentence(id, text, source, license, attribution, register, difficulty, added_by)`.
- `sentence_link(card_id, sentence_id, target_span)`.
- `deck_attribution(deck_id, generated_from_links, generated_at)`.

**UI.**

- A search panel inside the card editor, filtered by the target word and the deck level.
- A provenance summary on the deck page.

**API.**

- `GET /sentences?word=&level=` returning ranked candidates with source, license and difficulty fields.
- `POST /sentences/{id}/link` with `{card_id, target_span}` and `DELETE` for unlinking.

**Risks and unresolved choices.**

- Licensing is the blocker. Many convenient corpora are not redistributable, and a bank that mixes licenses is a legal mess. Every entry needs a license field and a check before it is shareable (UNCERTAIN which sources qualify; this file does not evaluate any).
- Difficulty estimation from vocabulary needs a frequency list with its own license. Unresolved: build from the deck's own vocabulary first.
- Sentences go stale or contain errors. A reporting path and a correction history are needed, or the bank degrades.
- Linking rather than copying means a deck can break when a sentence is removed. The link needs a tombstone, not a deletion.

**Grounding.**

- Morphological analysis, to find sentences using a specific inflected form: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html

---

## OI-A3 (original idea) Deck versions with a defined effect on learners

**Problem.** A published deck gets fixed: a wrong translation, a bad example, a typo in a vocalized word. If the fix changes the answer, every learner who already studied the card has a review history tied to an answer that no longer exists. If the fix is cosmetic, resetting progress is destructive and unnecessary. Most systems do neither well: they either overwrite silently or fork the deck.

**Proposed behavior.**

- A deck has versions, and each card revision is classified by the author as cosmetic (rendering, example, note), meaning-preserving (clarified wording), or answer-changing.
- Cosmetic and meaning-preserving revisions propagate to learners without touching scheduling. Answer-changing revisions put the card back into a short relearning step and mark the old attempts as "pre-revision" in history.
- Learners on an old version see a one-line notice with the number of cards affected and a link to the changelog, not a modal.
- A fork keeps the lineage, so a learner can see that their copy is behind and what changed.

**Data.**

- `deck_version(deck_id, version, published_at, changelog)`.
- `card_revision(card_id, version, change_class, diff_ref)`.
- `learner_deck_state(learner_id, deck_id, version, behind_by)`.

**UI.**

- A changelog page with per-class counts.
- A learner banner that appears once per version.

**API.**

- `POST /decks/{id}/versions` with the changelog and change classes.
- `GET /learners/{id}/decks/{deck_id}/updates`.

**Risks and unresolved choices.**

- Authors will misclassify revisions, especially "meaning-preserving" ones that actually change the answer. The relearning path should be forgiving and cheap to trigger.
- Answer-changing revisions in a large deck can produce a review spike. Unresolved: spread the relearning over a week.
- Some learners deliberately want the old version. The product must allow staying behind without nagging.
- Versioning interacts with import (chunk 7) and with sync (chunk 7). Three systems touching the same card is a design risk.

**Grounding.**

- Canonical equivalence, which determines whether two revisions are actually different text: https://www.unicode.org/reports/tr15/

---

## OI-A4 (original idea) Calibrate card difficulty against real attempts, and flag the mis-calibrated

**Problem.** Teachers set difficulty by feel. Some cards look easy and fail constantly (a false friend, an ambiguous prompt, two valid answers), and some look hard and are trivial. Those cards waste review time and, worse, teach the learner that the app is unfair. Aggregate accuracy hides them, because a deck average says nothing about a single card.

**Proposed behavior.**

- Every card accumulates a calibration record: attempts, first-attempt accuracy, median latency, and the rate of answers that were "almost right" (matched a nearby form).
- Cards whose observed difficulty diverges from their authored difficulty are flagged to the author with the evidence, not automatically changed.
- The flag distinguishes causes: ambiguous prompt (many distinct wrong answers), two valid answers (many answers that are correct but unmatched), bad translation (answers cluster on one alternative), and genuinely hard content (answers are scattered).
- Authors can act with one click: accept the alternative as valid, reword the prompt, split the card, or mark it as hard.
- A deck health summary shows how many cards are flagged, so a course owner can see whether the content needs work.

**Data.**

- `card_stats(card_id, attempts, first_try_correct, median_latency, near_miss_rate)`.
- `calibration_flag(card_id, cause, evidence_refs[], status)`.
- `author_action(flag_id, action, ts, author)`.

**UI.**

- A flagged-cards queue with the top wrong answers listed, which is often enough to see the problem.
- A deck health tile on the author dashboard.

**API.**

- `GET /decks/{id}/calibration` and `POST /calibration/flags/{id}/action`.

**Risks and unresolved choices.**

- Small samples produce noise. A card with five attempts should not be flagged. Unresolved: a minimum attempt count and a shrinkage estimate.
- Learner population matters: a deck used by beginners and advanced learners at once will look bimodal. The flag needs a per-cohort view or it will mislead.
- Privacy: listing top wrong answers can expose individual learner input. Answers should be aggregated and stripped of identity.
- Automatically accepting alternatives is dangerous. The action must be human.

**Grounding.**

- Near-miss detection depends on the matching ladder in chunk 2, which must record what it folded: https://www.unicode.org/reports/tr15/

---

## OI-A5 (original idea) A review workflow with explicit unverified labels

**Problem.** Shared decks are often a mix of checked and unchecked content, and the learner cannot tell which is which. A wrong vocalization or a mistranslated word in a shared deck spreads to everyone who studies it, and by the time someone reports it, it has been reviewed dozens of times.

**Proposed behavior.**

- Every card carries a verification state: authored, reviewed by a second person, or unverified. Shared decks display it in the deck page and optionally on the card.
- A review queue assigns cards to reviewers with a checklist per content type: vocalization correct, translation correct, example natural, no duplicate, no copyrighted text.
- Reviewers can approve, request changes with a note, or mark as uncertain, and the state and reviewer are recorded.
- Unverified cards can be studied, but a deck with a high unverified share is labeled as such, and the label is computed, not self-declared.
- A reported error opens a task tied to the card revision, so a fix can be tracked to a version.

**Data.**

- `card_verification(card_id, revision, state, reviewer, checklist_results[], ts)`.
- `review_assignment(deck_id, reviewer, card_ids[], due)`.
- `error_report(card_id, reporter, description, status)`.

**UI.**

- A deck badge with the verified share and a link to the unverified list.
- A review mode that shows one card at a time with the checklist as toggles.

**API.**

- `POST /verification/{card_id}` and `GET /decks/{id}/verification-summary`.
- `POST /error-reports`.

**Risks and unresolved choices.**

- Verification is only as good as the reviewers, and a second pair of eyes is not proof. The label should say "reviewed", not "correct".
- Requiring review slows publication. Unresolved: allow unverified publication with a visible label, and gate only decks that claim to be curricula.
- Who reviews is a governance question. A deck shared to a room needs an owner, and this file does not define one.
- Reviewer identity is personal data. Displaying names needs consent; displaying "reviewed by a teacher" may be enough.

**Grounding.**

- Marks and letters are separate code points, so a checklist item "vocalization correct" must be checked against a defined reference, not against a render: https://www.unicode.org/reports/tr15/
