> ORIGINAL IDEAS (proposals, separate count).

# Original idea lane, chunk 15: reading and writing practice

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Claims are cited with a full URL or marked UNCERTAIN. No claim is made about learning gains.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-W1 (original idea) Adaptive vocalization: marks only where the reader needs them

**Problem.** A learner reading a real Arabic text faces an all-or-nothing choice. Fully vocalized text is slow and tiring for anyone past the beginner stage, and unvocalized text is unreadable for anyone before it. Published material is usually one or the other, so the learner either stays in children's books too long or hits a wall.

**Proposed behavior.**

- The app renders a text with marks shown only for words above the reader's current level, and hidden for words the reader has demonstrated. The threshold is per reader, from their own review history.
- A tap on any word reveals its marks and, on a second tap, its analysis. Revealed marks are recorded, because a word that needs revealing is a word to review.
- The reader can adjust density per session (none, level-based, full), and the choice is remembered per text, not globally.
- Words the reader marks as "I know this" stop being vocalized, which gives the reader direct control over the clutter.
- The app keeps the full vocalized text intact in storage; the display is a projection, so a change of level never rewrites the source.

**Data.**

- `text(id, source, license_note, full_vocalized, segments[])`.
- `reader_word_state(reader_id, word_key, known, revealed_count, last_revealed)`.
- `session_density(session_id, mode, overrides[])`.

**UI.**

- A density slider in the reading view with a live preview, and a per-word long-press menu.
- A subtle underline on words that were revealed in a previous session.

**API.**

- `GET /texts/{id}/render?reader=&density=` returning spans with mark visibility and reasons.
- `POST /reader/words/{key}/known` and `POST /reader/words/{key}/reveal`.

**Risks and unresolved choices.**

- The word-level threshold depends on knowing which words a reader knows, which is approximate. A wrong threshold hides marks the reader needs, which is worse than showing too many. The default should be generous.
- Projecting marks per word means the app must align the vocalized text to the bare text reliably; a mismatch shifts marks onto the wrong word.
- Reading on a phone with partial vocalization can look inconsistent. The design needs a visual cue that a word is deliberately unmarked, not broken.
- Copyright: adapting a published text's display may be restricted even when reading is allowed. Every text needs a license note.

**Grounding.**

- Marks are separate combining characters, so hiding them is a display projection that leaves the stored text intact: https://www.unicode.org/reports/tr15/

---

## OI-W2 (original idea) Tap to analyze, then add to the deck with the sentence attached

**Problem.** A learner reading Arabic meets an unknown word and leaves the app to look it up. The dictionary gives a lemma, the text has an inflected form with clitics, and the learner cannot connect the two. When they add the word to a deck, the sentence that made it meaningful is lost, so the card is a bare translation.

**Proposed behavior.**

- Tapping a word shows its surface form, its likely analyses (lemma, root, pattern, clitics separated), and the dictionary sense that fits the sentence, with the alternatives visible.
- "Add to deck" creates a card whose prompt is the sentence with the word highlighted and whose answer is the sense plus the lemma, so the card carries context from the start.
- The card records which analysis was chosen, so later grading can accept the right inflected forms and reject the wrong sense.
- A quick-add path exists for users who do not want the full panel: long-press adds with the top analysis and lets them edit later.
- The app keeps a link back to the source text and position, so the learner can return to the passage.

**Data.**

- `lookup_event(reader_id, text_id, position, surface, chosen_analysis, ts)`.
- `card_source(card_id, text_id, position, sentence_id)`.

**UI.**

- A bottom sheet with the word, the split into clitics and stem, and the ranked senses.
- A one-tap add with an editable preview.

**API.**

- `POST /lookup` with `{text_id, position}` returning analyses and senses.
- `POST /cards/from-lookup` with the chosen analysis.

**Risks and unresolved choices.**

- Sense selection needs a dictionary with senses mapped to analyses, which is a data problem, not a UI one. Without it, the panel shows morphology without meaning.
- Splitting clitics correctly is exactly where analyzers disagree. A wrong split teaches a wrong word boundary.
- Auto-adding on long-press can flood a deck with words the learner did not really want. A daily cap and an undo are needed.

**Grounding.**

- Proclitic and enclitic features, lemma, root and pattern from an analyzer: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html

---

## OI-W3 (original idea) Sentence-aligned parallel text with a direction-aware toggle

**Problem.** Bilingual readers usually show a translation beside the original, aligned by paragraph or by page. In Arabic and English, paragraph alignment is often wrong because paragraphs break differently, and the two columns have opposite direction, so the eye jumps to the wrong place. The learner then reads the translation instead of the text.

**Proposed behavior.**

- Alignment is at sentence level, authored or reviewed, with a confidence value and a visible link line between paired sentences.
- The translation is hidden by default and revealed per sentence, not per page, so the learner commits to a reading before checking.
- Each column keeps its own direction and typography, and the link line is drawn in a neutral space between them, so neither column inherits the other's direction.
- Clicking a sentence highlights its pair in both columns, and the highlight follows logical text order, not visual order.
- A "read without translation" mode removes the second column entirely but keeps the alignment for later.

**Data.**

- `parallel_text(id, source_lang, target_lang, license_note)`.
- `sentence_pair(text_id, source_sentence_id, target_sentence_id, confidence, reviewed_by)`.

**UI.**

- Two columns on wide screens, stacked on narrow ones, with per-sentence reveal.
- A link line drawn only for the active sentence, to avoid visual noise.

**API.**

- `GET /parallel/{id}/pairs?range=` and `POST /parallel/{id}/pairs` for corrections.

**Risks and unresolved choices.**

- Sentence alignment is hard when the translation merges or splits sentences. The model needs one-to-many pairs, or the UI must allow an unpaired sentence.
- Translation quality is the whole value and cannot be machine-generated without review for study use. Every pair needs a source and a reviewer.
- Reading in two directions on one screen is a real usability risk on phones; stacking may be the only honest option there.

**Grounding.**

- Paragraph direction is a property of the text, and each column must resolve its own: https://www.unicode.org/reports/tr9/

---

## OI-W4 (original idea) Writing practice with a rubric, not a grammar verdict

**Problem.** Automated grammar correction for Arabic is unreliable, especially with case endings, agreement, and orthography. Shipping it as a verdict teaches wrong rules confidently. But learners still need writing practice with feedback, and a teacher is not always available.

**Proposed behavior.**

- A writing task has a rubric written by the author: task completion, vocabulary range, structure, orthography, and a target structure (for example, using a particular verb form).
- The app highlights objective, checkable items only: words outside the target vocabulary list, repeated words, sentences over a length, missing punctuation, and orthography patterns from the rule table in chunk 4. It labels these as checks, not corrections.
- Subjective rubric items are self-assessed against anchored descriptions, or reviewed by a peer or teacher, with the reviewer's name recorded.
- The app never rewrites the learner's sentence. It may show a model sentence from the same task, clearly marked as a model.
- A revision loop stores both drafts, so progress is visible as a diff rather than a score.

**Data.**

- `writing_task(id, prompt, rubric_items[], target_structure, model_sentences[])`.
- `draft(task_id, learner_id, revision, text, checks[], self_scores{}, reviewer_scores{})`.

**UI.**

- A writing surface with a checks panel that updates on demand, not while typing.
- A revision comparison view with changes highlighted.

**API.**

- `POST /writing/checks` with the text and task, returning objective checks only.
- `POST /writing/drafts` and `GET /writing/tasks/{id}/drafts`.

**Risks and unresolved choices.**

- Objective checks can still be wrong (a rare word flagged as out of vocabulary). Each check needs a stated rule and an easy dismissal.
- Self-assessment is generous. Anchored descriptions help, but the app should not present self-scores as comparable across learners.
- Rubrics take work to author. A template library helps, but a generic rubric produces generic feedback.

**Grounding.**

- Orthography checks operate on code points and their order, so the rule table must be explicit about what it tests: https://www.unicode.org/reports/tr15/

---

## OI-W5 (original idea) Handwriting practice that grades shape, not stroke order

**Problem.** Arabic handwriting practice in apps often requires a specific stroke order and path, which is one convention among several and is not how most people actually write. Grading the path punishes a correct-looking letter written differently, and it teaches a method the learner's teacher may not use.

**Proposed behavior.**

- The app grades the resulting shape and its connections: does the letter look like the target, does it join where the script requires, is it distinguishable from its dot-neighbors.
- Stroke order and direction are shown as a hint, not as a requirement, and the hint can be turned off.
- Feedback highlights the specific part that differs (dot placement, bowl depth, connector gap) rather than giving a percentage.
- Practice items come from real words, not isolated letters, because letter shapes change with position and connection.
- A "trace, then copy, then write from memory" progression is available, with each stage optional.

**Data.**

- `ink_sample(learner_id, item_id, strokes[], canvas_size, ts)`.
- `shape_score(sample_id, score, difference_regions[], method_version)`.
- `hint_settings(learner_id, show_order, show_direction)`.

**UI.**

- A canvas with a faint guide that fades across attempts, and a difference overlay after submission.
- A settings row for hints, phrased as "show me how".

**API.**

- `POST /ink/grade` with strokes plus the target glyph context, returning score and difference regions.
- `GET /ink/items?word=&position=` for practice items.

**Risks and unresolved choices.**

- Shape comparison across handwriting styles is genuinely hard, and a low score on a good letter is demoralizing. A "looks different to me, is this right?" escape hatch is needed.
- Tablet and phone canvas resolution, palm rejection, and latency all affect the result. Grading must be tolerant of device differences.
- Handwriting conventions vary by region and by teacher. The app should not encode one as correct.

**Grounding.**

- Joining types determine where a connection is required, which is the objective part of the check: https://www.unicode.org/Public/UCD/latest/ucd/ArabicShaping.txt
