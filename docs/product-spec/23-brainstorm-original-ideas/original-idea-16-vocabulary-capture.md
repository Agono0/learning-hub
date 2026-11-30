> ORIGINAL IDEAS (proposals, separate count).

# Original idea lane, chunk 16: vocabulary capture and a personal lexicon

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Claims are cited with a full URL or marked UNCERTAIN.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-V1 (original idea) Capture that keeps the sentence, not just the word

**Problem.** Learners meet words in reading, in class, in a message, in a video subtitle. Capture usually means typing the word into an app later, by which time the sentence is gone and the word has become a bare translation. The sentence is what makes the word retrievable, and it is also the only evidence of the sense that was meant.

**Proposed behavior.**

- A share target and a paste action accept text, an image, or a file, and the app extracts candidate words with their surrounding sentence.
- The capture flow asks one question: which word. Everything else is optional, and the sentence is kept by default with the word highlighted.
- Captures land in an inbox, not directly in a deck, so the learner can triage later with context intact.
- A screenshot capture runs OCR, shows the recognized text for confirmation, and refuses to guess when confidence is low.
- Each capture records where it came from (app, file, image) so a later cleanup can find a bad batch.

**Data.**

- `capture(id, learner_id, source_kind, source_ref, sentence, word_span, created_at, status)`.
- `capture_ocr(capture_id, recognized_text, confidence, confirmed)`.

**UI.**

- A share-sheet flow with the sentence shown and the word highlighted, and a single "save" action.
- An inbox list grouped by day, with quick actions: make card, merge with existing, discard.

**API.**

- `POST /captures` with `{text, span, source}` and `POST /captures/ocr`.
- `GET /captures?status=inbox`.

**Risks and unresolved choices.**

- OCR on Arabic screenshots is the weak link, especially with small text and marks. A wrong transcription must be visible before it becomes a card.
- Capture without triage produces an inbox that becomes a graveyard. The app needs a decay rule (see OI-V5).
- Privacy: a captured sentence may contain a person's name or a private message. Captures should stay local unless the learner shares them.

**Grounding.**

- Marks and letters are separate code points, so OCR output must be compared deliberately rather than by eye: https://www.unicode.org/reports/tr15/

---

## OI-V2 (original idea) Cloze cards that respect word boundaries

**Problem.** Automatic cloze generation blanks a span of characters. In Arabic, the span may cut through a clitic: the preposition بـ, the conjunction و, the definite article ال, or a possessive suffix. The learner then sees a fragment that is not a word, and the answer is a fragment too. The card teaches a boundary that does not exist.

**Proposed behavior.**

- Cloze generation uses morphological segmentation to place blanks on whole words or on whole stems, never inside a clitic.
- The card can blank the stem while leaving a clitic visible, which is often the right exercise ("و___" for a verb after a conjunction).
- The author can choose the blank type: whole word, stem only, or ending only, and the preview shows the exact prompt.
- The answer accepts the inflected forms consistent with the visible clitics, using the parse comparison from chunk 2.
- A hint shows the word's pattern template without revealing the letters.

**Data.**

- `cloze_card(card_id, sentence_id, blank_span, blank_type, visible_clitics[], accepted_analyses[])`.
- `cloze_attempt(card_id, answer, matched_analysis, correct)`.

**UI.**

- A sentence editor with clickable word boundaries and a blank-type selector.
- A preview that shows the prompt exactly as the learner will see it.

**API.**

- `POST /cloze/generate` with `{sentence, target}` returning candidate blanks with segmentation.
- `POST /cloze/grade` with the answer and the accepted analyses.

**Risks and unresolved choices.**

- Segmentation errors will produce blanks that cut a clitic anyway. The generator should show its segmentation to the author rather than silently applying it.
- Some clitics are ambiguous with word-initial letters (a word may begin with a letter that looks like a preposition). A wrong split changes the exercise.
- Ending-only blanks are only fair when the ending is written, which is rare outside vocalized text (see chunk 4).

**Grounding.**

- Proclitic and enclitic features as analyzer outputs, which is what a boundary-aware blank needs: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html

---

## OI-V3 (original idea) The words you keep looking up, promoted on evidence

**Problem.** A learner looks up the same word five times across a month and never adds it to a deck, because adding is work and the lookup felt sufficient. The app has the evidence of the gap and does nothing with it.

**Proposed behavior.**

- Lookups are counted per lemma, not per surface form, so different inflections of the same word accumulate together.
- A word looked up more than a threshold within a window appears in a "you keep looking this up" list with the sentences where it happened.
- Promotion to a card is one tap, with the best sentence pre-selected, and the count resets with a note that the word is now being studied.
- The list respects the learner's dismissals: "I know this, stop asking" suppresses the word for a long period.
- The feature is local by default and never turns lookups into a public signal.

**Data.**

- `lookup_count(learner_id, lemma, window_start, count, last_seen)`.
- `promotion_event(learner_id, lemma, card_id, ts)`.
- `suppression(learner_id, lemma, until)`.

**UI.**

- A small list on the home screen, capped at five items, with the sentence snippet.
- A one-tap dismiss with two options: know it, or not now.

**API.**

- `GET /lookups/frequent?window=30d` returning lemmas with counted surface forms.
- `POST /lookups/{lemma}/promote` with the chosen sentence, and `POST /lookups/{lemma}/suppress`.

**Risks and unresolved choices.**

- Counting by lemma requires the analyzer to be right; a wrong lemma merges two words or splits one. The list should show the surface forms it counted so the learner can see the merge.
- Thresholds are guesses. Too low and the list is noise; too high and it never appears.
- Some lookups are curiosity, not gaps. Dismissal must be easy and durable.

**Grounding.**

- Lemma and root as analyzer outputs, which make cross-inflection counting possible: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html

---

## OI-V4 (original idea) Collocation and synonym notes with a source, and a confidence

**Problem.** A dictionary gives a word's meaning. It does not say which preposition follows it, which verb it usually pairs with, or whether two synonyms are interchangeable in a given register. Learners guess, and a guessed collocation sounds wrong in a way that is hard to correct later. Notes written by a teacher fix this, but they are rare and unsourced.

**Proposed behavior.**

- A card can carry collocation notes (the usual preposition, the usual verb, a typical adjective) and synonym notes with a register tag, each with a source field: teacher, dictionary, corpus, or own observation.
- Notes are displayed as short examples rather than abstract rules ("بـ" with an example sentence), because examples are what the learner can use.
- Unsourced notes are shown with a subtle mark, and the app does not present them as rules.
- A learner can add their own note from a sentence they met, and it stays attached to that sentence.
- When two notes conflict (two prepositions, both attested), both are kept with their sources, and the card does not force a single answer unless the author marks one as required.

**Data.**

- `usage_note(card_id, kind: 'collocation'|'synonym', text, example, source_kind, source_ref, confidence)`.
- `note_conflict(card_id, note_ids[], resolved_by)`.

**UI.**

- A notes section under the card back, with source chips.
- A "both are used" display for unresolved conflicts.

**API.**

- `GET /cards/{id}/notes` and `POST /cards/{id}/notes` with `{kind, text, example, source_kind, source_ref}`.
- `POST /notes/{id}/conflict` to record a second attested form without overwriting the first.

**Risks and unresolved choices.**

- Corpus-derived collocations need a licensed corpus and frequency thresholds. Without a corpus, most notes will be teacher-authored, which limits coverage.
- Synonyms rarely map one to one; a note that implies they do is worse than no note. The register tag is a partial fix.
- Unsourced notes may be wrong but useful. Marking them is honest; hiding them loses value.

**Grounding.**

- None cited for collocation data. Any corpus source must be licensed and recorded per note (UNCERTAIN which sources qualify).

---

## OI-V5 (original idea) A vocabulary debt queue that decays instead of accumulating

**Problem.** Every capture system grows an inbox that never empties. The learner captures optimistically and triages never, and the backlog becomes evidence of failure. Most apps either hide it or nag about it.

**Proposed behavior.**

- Captures that stay untriaged past a period expire with a record, not silently. Expired items move to a "let go" list the learner can browse, so nothing feels lost.
- The triage screen shows a small daily batch, sized to the learner's stated capacity, with three actions: make a card, keep for later, let go.
- "Keep for later" has a limit, and when it is reached the app asks the learner to choose what to drop rather than adding more.
- The queue reports a single number (items waiting) and never a streak or a guilt message.
- Bulk actions exist for a bad batch: a whole capture session from one article can be dropped at once.

**Data.**

- `capture_status(capture_id, status, changed_at)`.
- `triage_batch(learner_id, date, capture_ids[], completed)`.
- `debt_policy(learner_id, max_waiting, daily_batch_size)`.

**UI.**

- A daily batch card with a progress count and three buttons.
- A "let go" archive with a search, so a dropped word can be recovered.

**API.**

- `GET /captures/triage?date=` returning the day's batch, and `POST /captures/triage` with per-item actions.
- `POST /captures/{id}/let-go` and `GET /captures/let-go?q=` for recovery.

**Risks and unresolved choices.**

- Expiry can feel like data loss even with an archive. The wording and the recovery path carry the whole feature.
- A daily batch competes with reviews for the learner's time. It should be optional and clearly separate.
- Capacity is self-reported and often wrong. The batch should adapt to observed completion, not only to the stated number.

**Grounding.**

- None needed for the mechanic.
