> ORIGINAL IDEAS (proposals, not sourced research). Counted separately in 23-brainstorm-original-ideas. Unicode references constrain design only, not novelty or correctness. Text-security and moderation implications need review.

# Original idea lane, chunk 1: Arabic-first text rendering and card structure

- Lane: original ideas (brainstorming), kept separate from sourced product research.
- Status: reviewable proposals only. Nothing here is a sourced product feature, a verified implementation, or authority to build.
- Every entry below is labeled **original idea**. None is attributed to a shipped product.
- Arabic linguistic claims are cited with a full URL or marked UNCERTAIN. Design opinions are marked as hypotheses.
- Raw length of this file is reported separately with `wc -l` at delivery. It is a raw line count of a proposal file, not a feature count.

## Entry format

Each entry has: the user problem and why it matters, the proposed behavior, a sketch of data / UI / API needs, risks and unresolved choices, and grounding notes.

---

## OI-T1 (original idea) Vocalization density as a render state, not a deck setting

**Problem.** Arabic study text is usually stored either fully vocalized (with harakat) or bare. Beginners need the marks to read at all; intermediate learners find full marks noisy and start reading the marks instead of the word shape; advanced readers want marks only where ambiguity is real. Today the usual answer is two copies of the card, or a deck-wide toggle. Both lose the link between "what the learner saw" and "what the learner recalled", so review history mixes incomparable attempts.

**Proposed behavior.**

- Store one canonical card text plus a per-character vocalization overlay. The overlay is a separate layer with provenance per mark: authored, imported, or machine-suggested.
- The learner has a density level that is a property of the learner-card pair, not the deck: full, core (only marks that change the reading), or none. The scheduler records the density used for each attempt.
- "Core" marks are the ones the app can justify as disambiguating: minimal pairs in the card's own sentence, or a mark set the author tagged. Everything else is dropped for display only.
- On reveal, marks fade in over the base text, so the learner sees the same glyph skeleton they were recalling.
- Promotion rule: a card only advances to a sparser density after two clean recalls at the current density, and density regressions are allowed without resetting the interval.

**Data.**

- `card_text(card_id, base_text, overlay_json, overlay_source, overlay_version)` where `overlay_json` maps character offsets to mark sequences.
- `attempt(card_id, learner_id, density, answer_raw, answer_normalized, correct, latency_ms, ts)`.
- `density_state(learner_id, card_id, current_density, clean_streak)`.

**UI.**

- Three-state control on the card face, plus a per-card "why is this mark here" tooltip that shows the minimal pair (e.g. كتب / كَتَبَ / كُتُب).
- A review-history strip that shows which density each attempt used, so a drop in accuracy can be read against the density change.

**API.**

- `POST /render` with `{text_id, density, context_sentence_id}` returns spans `[{start, end, marks, reason}]` rather than a plain string, so the client can animate marks and show reasons without re-parsing.
- `GET /cards/{id}/vocalization` returns the overlay with provenance, and `PATCH` accepts author edits that are stored as `authored`, never silently overwriting `machine`.

**Risks and unresolved choices.**

- Machine vocalization is genuinely ambiguous. A large MSA analyzer reports roughly 535M unique diacritizations over 100K+ lemmas (Camel Morph MSA, https://aclanthology.org/2024.lrec-main.240/). Suggested marks must be visibly provisional, and the app should never grade a learner against a mark nobody authored.
- "Core" is a judgment call per sentence. Open question: does the app compute it from the card's own minimal pairs, from a curated ambiguity list, or from a diacritization model's confidence? All three need a fallback for cards with no sentence context.
- Offset-based overlays break when the base text is edited. Unresolved: anchor marks to grapheme clusters with a stable id, or accept overlay invalidation on edit and re-suggest.
- Whether density should also gate the audio (a fully vocalized TTS reading gives away the marks) is open.

**Grounding.**

- Analyzer feature set including root, pattern, lemma, proclitics and enclitics: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html
- Scale of diacritization ambiguity: https://aclanthology.org/2024.lrec-main.240/

---

## OI-T2 (original idea) Cards as directed segments, with isolates instead of embeddings

**Problem.** Study cards mix Arabic prose with Latin terms, formulas, code, and numbers. The Unicode bidi algorithm resolves display order from character properties, so the same stored string can render acceptably in one context and badly in another. The common failure is a Latin phrase or a bracketed formula inside an Arabic sentence that appears to jump, or a parenthesis that pairs with the wrong neighbor. Authors then "fix" it with manual direction marks that leak into search, copy, and export.

**Proposed behavior.**

- A card field is not one string but an ordered list of segments, each with `script` (arabic, latin, math, code, digits) and `dir` (rtl, ltr, auto). The prompt editor shows segments as chips when direction is ambiguous.
- Rendering wraps every non-matching segment in a first-strong isolate (FSI ... PDI) rather than an embedding, so an inner Latin run cannot reorder the surrounding Arabic, and the isolate behaves like a neutral character to its neighbors.
- A save-time lint reports: unterminated embeddings or overrides, unbalanced brackets across a direction boundary, a Latin segment longer than N characters inside an Arabic sentence, and a card that relies on a manually inserted control character.
- An export mode strips app-inserted isolates and keeps only author-inserted controls, so copy-paste into Anki or a chat does not carry invisible characters.

**Data.**

- `field_segment(field_id, position, text, script, dir, source)` with `source` in (author, auto, imported).
- `lint_finding(card_id, rule_id, severity, span, created_at)`.
- Keep the original imported string in `field_raw` for round-trip export.

**UI.**

- Segment chips under the field, a direction badge per chip, and a "preview as" toggle for RTL-first and LTR-first readers.
- A lint panel that explains the rule in one line and offers "wrap in isolate" as a one-click fix.

**API.**

- `POST /cards/{id}/render` returns `{segments, html, controls_added}` so the client can show what the app inserted versus what the author wrote.
- `GET /cards/{id}/lint` returns findings; `POST /cards/{id}/normalize` applies the isolate wrapping idempotently.

**Risks and unresolved choices.**

- Isolate support depends on the platform text stack. Isolates were added in Unicode 6.3 precisely because embeddings over-influence their surroundings, and the annex notes they are recommended "once target platforms are known to support them" (https://www.unicode.org/reports/tr9/). A Tauri build inherits the OS WebView, so the app needs a per-platform rendering check before relying on isolates alone.
- Segmenting by script is easy; segmenting a formula that contains Arabic variable names is not. Open: treat math as opaque, or allow nested segments one level deep.
- Storing segments complicates full-text search. Unresolved: index the joined plain text plus a segment map, and accept that offsets shift on edit.
- Bidi controls are also a spoofing vector (see OI-T5). Any policy that keeps author controls must say which ones survive a copy.

**Grounding.**

- Logical order versus display order, bidi classes AL/AN/EN, isolates versus embeddings: https://www.unicode.org/reports/tr9/
- Security concerns connected with bidi text, referenced by the same annex: https://www.unicode.org/reports/tr36/

---

## OI-T3 (original idea) Joining-type drills: teach where the pen lifts

**Problem.** Arabic letters connect to the following letter only if their joining type allows it. Learners who come from Latin script often write or type a word with the wrong internal connections, and reading errors follow, because a letter that should join looks disconnected. Most apps teach the alphabet as isolated forms plus a table of initial/medial/final shapes, which does not explain why some letters never take a medial form.

**Proposed behavior.**

- Generate drills from the Unicode joining data rather than from a hand-made table. Each letter gets a card showing its joining type, which neighbors it connects to, and a real word where the behavior is visible.
- A "spot the break" exercise shows a word with one wrong connection and asks the learner to mark where the pen lifts.
- A handwriting mode compares stroke connectivity: the app asks the learner to trace a word and checks whether the strokes touch where the script requires a connection and lift where it does not.
- A typing mode flags the case where the learner typed a word using presentation-form characters instead of the base letters, since that looks right on screen but breaks search and grading.

**Data.**

- `letter_property(cp, name, joining_type, joining_group)` loaded from the Unicode data file, versioned.
- `word_connection(word_id, letter_positions, connection_flags[])` derived, plus authored example sentences.
- `drill_result(learner_id, drill_id, error_type, ts)` with error types: wrong_connection, presentation_form_input, isolated_form_used.

**UI.**

- Word view with connector segments drawn between letters; tapping a segment explains the rule with the letter name and its type.
- Handwriting canvas with a "connection" overlay that is only shown after the attempt, never during it.

**API.**

- `GET /letters/{cp}` returns joining properties and example words; `POST /drills/connection/grade` takes stroke polylines plus the expected word and returns per-gap connectivity judgments.
- `POST /text/check-presentation-forms` returns any code points in the Arabic Presentation Forms blocks found in a submission, so the client can warn before grading.

**Risks and unresolved choices.**

- Connectivity judgment from raw strokes is unreliable for fast handwriting and for stylus-less touch input. Open: require a minimum sampling rate, or fall back to a multiple-choice "which gap is wrong" drill.
- The Unicode joining data covers the script, not pedagogy. Which letters to teach together, and in what order, is a curriculum decision with no source behind it here (UNCERTAIN, design hypothesis).
- Presentation-form detection needs a policy for legitimate uses (some imported decks and PDFs carry them). Unresolved: warn and offer a one-click conversion to base letters.
- Diacritics are transparent to joining, so a mark between two letters must not break the visual connection. That is a rendering property, not a card property, but the drill must not imply the mark separates letters.

**Grounding.**

- Joining types D (dual), R (right), T (transparent), C (join-causing), and the property values per code point: https://www.unicode.org/Public/UCD/latest/ucd/ArabicShaping.txt
- The same file lists ALEF (U+0627) as right-joining, which is why alef connects to the preceding letter and not to the following one. That is a data fact, not an inference.

---

## OI-T4 (original idea) Canonical-order-safe tashkeel entry and checking

**Problem.** Two learners can type what looks like the same vocalized word and store different code point sequences, for example shadda and fatha in different orders, or a vowel typed before its base letter by an input method. Unicode normalization makes many of these sequences canonically equivalent, so a byte comparison is wrong, but a naive "strip the marks and compare" is also wrong because it throws away the thing being tested.

**Proposed behavior.**

- On input, keep the learner's raw sequence but compute and store the NFC form as the comparison key. Grade by comparing canonical forms, not raw bytes.
- A mark-placement checker runs before grading and reports: a mark attached to the wrong base letter, two vowels on one letter, a shadda placed on a letter that cannot take one, and a mark sequence that is visually correct but not in canonical order (accepted, with a note).
- The checker distinguishes "you typed the right marks in a legal but unusual order" (accepted, no penalty) from "you put the fatha on the wrong letter" (a real error, with the wrong letter highlighted).
- Dictation mode can require exact mark placement; reading mode can require only that the marks chosen are consistent with the intended reading.

**Data.**

- `attempt_answer(raw_text, nfc_text, nfd_text, mark_spans[], verdict, verdict_reason)`.
- A small rule table for illegal mark combinations, versioned, with the Unicode version it was built against.

**UI.**

- After a wrong answer, the card shows the learner's string and the reference string as two stacked lines with marks aligned by base letter, so the difference is visible rather than described.
- A "marks only" diff view that highlights moved marks in a different color from missing marks.

**API.**

- `POST /grade/text` takes `{reference, answer, mode: 'marks_exact'|'marks_consistent'|'bare'}` and returns `{verdict, nfc_equal, mark_errors[], note}`.
- `POST /text/normalize` returns NFC, NFD, and the base-letter skeleton with mark offsets preserved.

**Risks and unresolved choices.**

- Canonical equivalence covers reordering of combining marks, not the choice of letter variants. The app must not let normalization silently equate letters that Unicode keeps distinct; that belongs to the matching ladder in chunk 2, with its own explicit policy.
- Input methods differ. Some produce the mark before the base letter in composition events. Unresolved: intercept at composition end, or accept and repair on commit.
- Illegal-combination rules need a source per rule. The table must cite a grammar or orthography reference per row, or be marked as house policy. This is still open.
- Whether "marks_consistent" can be computed without a reading model is doubtful. A cheaper version checks only marks that the card author tagged as required.

**Grounding.**

- Normalization forms, canonical equivalence, combining mark ordering: https://www.unicode.org/reports/tr15/
- Combining characters attach to the preceding base character in memory, and only display order is affected: https://www.unicode.org/reports/tr9/

---

## OI-T5 (original idea) Clipboard and paste hygiene for bidirectional text

**Problem.** Learners paste text from PDFs, web pages, and chat into cards and answers. Those sources carry invisible bidi controls, presentation-form letters, tatweel, and mixed digit systems. The pasted content can display one way in the source app and another way inside the study app, and in shared decks it can be used to make a card read differently from what its author intended.

**Proposed behavior.**

- Every paste passes through a visible, reversible sanitizer: it lists what it found (bidi controls, presentation forms, tatweel runs, Arabic-Indic versus European digits), and the learner chooses to strip, keep, or keep with a badge.
- Stripped controls are recorded on the card as `sanitized_from` metadata so a reviewer can see the original.
- In shared decks and rooms, cards carrying bidi controls or mixed-script lookalikes get a review flag before publication, with the suspicious span highlighted.
- Copying out of the app produces plain text with app-inserted controls removed and optional LRM/RLM boundary marks, so the text does not flip in another application.

**Data.**

- `sanitize_event(card_id, findings[], action, original_hash, ts)`.
- A confusable-pair table for scripts used in the deck (Arabic versus Latin lookalikes), versioned.

**UI.**

- A paste banner with counts and a "show invisible characters" overlay that renders controls as labeled boxes.
- A review queue for flagged shared cards, with the flagged span and the reason.

**API.**

- `POST /text/sanitize` returns `{clean_text, findings[], removed[], kept[]}` without mutating the stored card unless the client confirms.
- `POST /text/confusables` returns pairs and spans for a candidate text.

**Risks and unresolved choices.**

- Some bidi controls are legitimate (a phone number or a Latin title inside Arabic). A strict strip policy will annoy authors; a permissive one leaves the spoofing path open. Unresolved: default strip in shared content, default keep in private cards.
- Confusable detection produces false positives across Arabic and Persian/Urdu letter variants that are genuinely different letters in those languages. The table must be language-scoped.
- This is a moderation feature as much as a text feature. Open question: who reviews flagged shared cards, and what the appeal path is.

**Grounding.**

- Bidi controls and their scope, plus the annex's pointer to bidi security guidance: https://www.unicode.org/reports/tr9/
- Unicode security considerations, including spoofing: https://www.unicode.org/reports/tr36/
