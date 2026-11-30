> ORIGINAL IDEAS (proposals, separate count). Replacement copy, replaces the earlier file, no duplicate credit. Folding and normalization are language and task scoped.

# Original idea lane, chunk 2: answer matching, grading and error diagnosis

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Arabic claims are cited with a URL, computed against the Unicode database, or marked UNCERTAIN.
- Register baseline: MSA is the neutral default for content and grading. Dialect is a per-learner setting, never a built-in default, and dialect claims are UNCERTAIN unless sourced.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-M1 (original idea) A visible normalization ladder instead of one fuzzy match

**Problem.** Arabic answers have several legitimate spellings of the same word. A learner may type a bare alef where the reference has a hamza, a ta marbuta where the reference has a ha, or an alef maqsura where the reference has a ya. A single fuzzy matcher hides all of these under one "correct" verdict, so neither the learner nor the scheduler learns anything about which distinction the learner actually has. A strict matcher marks real answers wrong, which trains the learner to distrust the app.

**Proposed behavior.**

- Matching runs as an ordered ladder. Each rung is a named, inspectable transformation, and the verdict records which rung produced the match.
  - R0 exact, after NFC.
  - R1 tashkeel-insensitive (marks removed for comparison only).
  - R2 tatweel and repeated-mark noise removed.
  - R3 hamza and alef variant folding (أ إ آ ٱ to ا).
  - R4 ta marbuta and ha folded, alef maqsura and ya folded.
  - R5 Arabic-Indic and European digits unified, Arabic thousands/decimal separators unified.
  - R6 one-key adjacency tolerance, from a keyboard layout table.
- R0 to R2 count as correct with no note. R3 to R5 count as correct with an orthography note attached to the attempt ("you wrote ة where the reference has ه"), which feeds a targeted review of that distinction. R6 counts as a typo, logged separately, and never changes the knowledge estimate.
- The learner sees the rung on the answer card, in plain words, and can tap it to see exactly what was folded.

**Data.**

- `grade_policy(deck_id, max_rung, note_rungs[])` so an orthography-focused deck can stop at R1 and a vocabulary deck can allow R4.
- `attempt(..., matched_rung, folded_chars[])` so later analysis can tell which distinctions a learner keeps missing.
- A versioned `fold_table` with one row per transformation and the Unicode version it was checked against.

**UI.**

- Verdict line: "correct, hamza folded" with the two forms side by side and the differing character highlighted.
- A per-learner "orthography profile" that counts folded distinctions over time.

**API.**

- `POST /grade/match` with `{reference, answer, policy}` returns `{rung, verdict, folded[], note, key}`.
- `GET /grade/policies` and `PUT /grade/policies/{deck}`.

**Risks and unresolved choices.**

- Unicode normalization does not equate these letters. For example, أ is a composed character whose canonical decomposition is ا plus U+0654, and NFC recomposes it, so folding أ to ا is an app policy, not canonical equivalence (checked with Python's unicodedata against the Unicode data in this environment; normalization rules in https://www.unicode.org/reports/tr15/). The app must present folding as a study policy, never as "these are the same letter".
- Ta marbuta versus ha is a real orthographic distinction in some words and a spelling variation in others. A blanket R4 will accept wrong answers in a spelling deck. Open: per-deck policy plus a word-level exception list.
- R6 adjacency tolerance depends on keyboard layout. A learner may use a national Arabic layout, a phone keyboard, or a custom layout. Unresolved: store the layout per device, and treat unknown layouts as no tolerance.
- Folding digits (R5) can hide a real error in a math card. Math and science decks should cap the ladder at R2.

**Grounding.**

- Canonical versus compatibility equivalence: https://www.unicode.org/reports/tr15/
- Arabic-Indic versus European digits as distinct bidi classes: https://www.unicode.org/reports/tr9/

---

## OI-M2 (original idea) Grade by morphological parse, explain the parse

**Problem.** A vocabulary card usually accepts one surface form. Arabic is heavily inflected, so a learner who knows the word may produce a correct plural, a possessive form, or a different person of the verb and be marked wrong. The opposite failure also exists: a learner produces a form that shares the root but is a different word, and a loose matcher accepts it. Neither verdict teaches the distinction between "same word, different inflection" and "same root, different word".

**Proposed behavior.**

- Each card can carry a lemma, a part of speech, a root, and a pattern, either authored or produced by a morphological analyzer at import time and marked as suggested.
- Grading compares parses, not strings: normalize the answer, analyze it, and compare lemma and POS with the card's target. If the lemma matches and the POS matches, the answer is accepted with an inflection note ("you wrote the plural; the card asks for the singular").
- If the root matches but the lemma or pattern differs, the card is wrong but the feedback names the relation ("same root ك-ت-ب, different pattern, this is the noun of place").
- If the analyzer returns several analyses, the app prefers the analysis consistent with the card's sentence context, and otherwise shows the ambiguity instead of picking silently.
- A "paradigm" view on the card lists the forms the app will accept, so the learner is never surprised.

**Data.**

- `card_morphology(card_id, lemma, pos, root, pattern, source, confidence)` with `source` in (author, analyzer, imported).
- `attempt_parse(answer_id, analysis_id, features_json, chosen_by)`.
- A cache of analyzer output keyed by normalized surface form plus analyzer version.

**UI.**

- Card back shows root letters and pattern as two rows, with the pattern rendered as a template (ف ع ل placeholders) and the card's own letters slotted in.
- On a wrong answer, a small tree: root, then the pattern branch the learner produced, then the branch the card wanted.

**API.**

- `POST /morph/analyze` with `{text, variety: 'msa'|<dialect-id>|'auto'}` returns ranked analyses with features (lemma, pos, root, pattern, proclitics, enclitics).
- `POST /grade/morph` with `{card_id, answer}` returns `{verdict, matched_analysis, relation: 'same_lemma'|'same_root'|'other', note}`.

**Risks and unresolved choices.**

- Analyzer coverage and ambiguity. Published tooling exposes root, pattern, lemma and clitic features (https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html), but coverage for dialect forms is a separate question this file does not establish (UNCERTAIN). A dialect-heavy deck needs a fallback to the string ladder.
- Analyzer output is not ground truth. A wrong suggested root on a card will produce confident nonsense. Unresolved: require author confirmation for root and pattern before the card can use morph grading.
- Performance: analyzing every keystroke is wasteful. Grade on submit, and precompute analyses for the card's accepted forms.
- A card whose target is a full sentence cannot use this. Open: sentence-level grading needs a different design (token-level alignment), not covered here.

**Grounding.**

- Morphological feature inventory including `root` ("traditional Arabic root consonants"), `pattern` ("templatic pattern"), `lex`, proclitic and enclitic features: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html
- Scale and OOV claims of a large open MSA analyzer: https://aclanthology.org/2024.lrec-main.240/

---

## OI-M3 (original idea) Ambiguity-aware diacritic grading from minimal pairs

**Problem.** Requiring every mark on every answer is punishing and often pointless: many marks are predictable from context, and a learner who omits them still read the word correctly. Requiring none lets a learner pass a reading card without knowing the reading. What is actually being tested is whether the learner can pick the right reading among the plausible ones.

**Proposed behavior.**

- A card can declare a minimal-pair set: the two or three readings that a bare skeleton admits (كتب as كَتَبَ, كُتُب, كِتَابٌ is a classic example, and the set is authored per card, not generated blindly).
- The learner's answer is graded on which reading it selects, not on mark completeness. Marks that distinguish the readings are required; marks that do not are optional and shown as "not needed here".
- If the learner's marks are incomplete but consistent with exactly one reading, the card is correct with a note. If the marks are consistent with a different reading, the feedback shows both readings with their meanings.
- A separate "full vocalization" mode exists for recitation and poetry decks, where every mark is required and graded by the canonical-order-safe checker from chunk 1.

**Data.**

- `card_reading(card_id, reading_id, vocalized_form, gloss, is_target)`.
- `attempt_reading(attempt_id, selected_reading_id, required_marks_present[], missing_required[])`.

**UI.**

- After the answer, the skeleton is shown once with the learner's marks, and beneath it each candidate reading with its gloss, the target marked.
- A "marks that matter" highlight on the reference answer.

**API.**

- `POST /grade/reading` with `{card_id, answer}` returns `{selected_reading, target_reading, verdict, required_missing[], optional_missing[]}`.
- `GET /cards/{id}/readings` for the authoring UI.

**Risks and unresolved choices.**

- Building the minimal-pair set automatically needs a diacritization model plus a lexicon, and errors there become grading errors. Unresolved: author-only at first, with an analyzer-suggested set as a draft.
- Some cards have more than three plausible readings, and some have readings that differ only in case endings the curriculum does not teach yet. The set must be curriculum-scoped.
- Poetry and Quranic text carry reading traditions where a "wrong" mark can be a different valid recitation. This design has no answer for that and should not be applied to those decks without a separate review (UNCERTAIN).

**Grounding.**

- Combining marks and their canonical ordering, which the "required marks" comparison must respect: https://www.unicode.org/reports/tr15/

---

## OI-M4 (original idea) A learner-specific typo model that separates slips from gaps

**Problem.** Arabic letter shapes differ by dots: ب ت ث ن, ج ح خ, د ذ, ر ز, س ش, ص ض, ط ظ, ع غ, ف ق. On a phone keyboard these are adjacent or share a long-press. A learner who knows the word still makes these slips, and a learner who does not know the word can produce the same wrong string. Treating both as a wrong answer inflates the review load; treating both as a typo hides a real gap.

**Proposed behavior.**

- Every wrong answer is classified against a per-learner confusion model: same word with one dot-level substitution, one adjacent-key substitution, one transposition, or one missing letter. A single such edit within a tolerance window is a slip: the card is re-asked later in the same session and the knowledge estimate is unchanged.
- Repeated slips of the same pair (for example ب/ن three times in a week) stop counting as slips and start counting as a letter-level gap, which creates a targeted letter drill.
- The model is per learner and per input method, since a phone long-press error pattern is not a desktop pattern.
- The card back shows the slip classification in one line, so the learner can see the app's reasoning and disagree with it.

**Data.**

- `confusion_stat(learner_id, expected_char, produced_char, input_method, count, last_seen)`.
- `attempt_class(attempt_id, class, edit_ops[], slip_verdict)`.
- A dot-relation table derived from letter names or authored, and a keyboard adjacency table per layout.

**UI.**

- In review, a small "slip, not a gap" badge with an "count it as wrong" override.
- A letter-pair heat map in the learner profile.

**API.**

- `POST /grade/classify` with `{expected, answer, input_method, learner_id}` returns `{class, edits[], confidence, slip}`.
- `GET /learners/{id}/confusions` for the profile view.

**Risks and unresolved choices.**

- The boundary between slip and gap is a policy with no universal answer. Open: a fixed rule (one edit and only one) is defensible and explainable; a learned threshold is better but harder to explain.
- A learner can game it by producing near-misses. Unresolved: cap slips per card per session, and never let a slip advance the interval.
- Dot-relation data is not in the Unicode character database as a property the app can rely on; it would be authored. That is a data-quality risk, not a technical one.
- Handwriting input has a different error space (shape confusion, not key confusion) and needs its own table.

**Grounding.**

- The Arabic block's letter inventory and names, as the basis for any authored dot table: https://www.unicode.org/charts/ (block charts; the app should pin a Unicode version).

---

## OI-M5 (original idea) Grade ink recognition by normalized text, never by confidence

**Problem.** Handwriting and OCR input produce a recognized string plus a confidence score. It is tempting to grade the confidence, or to accept low-confidence recognition as "probably right". Both corrupt the review history: the scheduler records a knowledge signal that came from a recognizer, not from the learner.

**Proposed behavior.**

- Recognition output is treated as an answer string. Grading runs the same ladder and parse comparison as typed input. Confidence is used only to decide whether to ask the learner to confirm the transcription before grading.
- If confidence is below a threshold, the app shows its transcription and asks "is this what you wrote?" with edit and retry options. A confirmed transcription is graded; an unconfirmed one is discarded, not guessed.
- The attempt record marks the input channel (typed, ink, OCR from an imported page) so later analysis can separate channel effects from knowledge effects.
- Ink is kept as an artifact alongside the recognized text, so a disputed grade can be reviewed by a human.

**Data.**

- `answer_channel(attempt_id, channel, recognizer_version, confidence, confirmed)`.
- `ink_artifact(attempt_id, strokes_or_image_ref, page_ref)`.

**UI.**

- A confirmation strip above the grade, with the recognized text editable in place.
- On a wrong grade from ink, a "see what I wrote" toggle.

**API.**

- `POST /ink/recognize` returns `{text, confidence, alternatives[]}` and never a verdict.
- `POST /grade/answer` takes the confirmed text plus channel metadata.

**Risks and unresolved choices.**

- Arabic handwriting recognition quality varies with handwriting style and with the amount of tashkeel. A recognizer that drops marks will make a fully vocalized answer look bare. Unresolved: detect mark loss and fall back to the vocalization-free grading mode with a note.
- Asking for confirmation on every low-confidence answer adds friction. Open: batch confirmations at the end of a session.
- The app should not store ink indefinitely by default. Retention policy is a product decision, not a technical one.

**Grounding.**

- Marks are separate combining characters attached to a base, so a recognizer can legitimately return the base without them: https://www.unicode.org/reports/tr15/
