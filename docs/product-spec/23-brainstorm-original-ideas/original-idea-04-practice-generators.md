> ORIGINAL IDEAS (proposals, separate count). Replacement copy, no duplicate credit. Dialect default removed. MSA is only a proposed product default, not the owner's stated preference.

# Original idea lane, chunk 4: practice generators for Arabic grammar and orthography

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Grammar claims are cited with a full URL or marked UNCERTAIN.
- Register baseline: MSA is the neutral default for content and grading. Dialect is a per-learner setting, never a built-in default, and dialect claims are UNCERTAIN unless sourced.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-P1 (original idea) Generate conjugation drills from a form-by-weakness matrix

**Problem.** Arabic verb practice usually comes as a list of verbs to conjugate, which is either too easy (sound verbs, one pattern) or overwhelming (a defective verb where the stem changes and the learner cannot see why). The two axes that actually organize the system, the derived form (I to X) and the root weakness (sound, hollow, defective, doubled), are rarely made visible as a grid, so learners memorize cells without seeing the structure.

**Proposed behavior.**

- A drill presents a small grid: derived forms on one axis, weakness classes on the other, with only the cells the curriculum has introduced filled in.
- Each cell generates items from a tagged lexicon: a root, a form, a weakness class, and a person/number/tense target. The learner fills the cell; the app checks the generated form against the lexicon's paradigm rather than against a string list.
- Form I is handled differently from the rest, because Form I stems vary by verb while the other forms have one stem shape per root. The drill says so on screen and does not pretend the pattern is uniform.
- Errors are attributed to the axis: wrong form (the learner produced the Form II stem for a Form I verb), wrong weakness handling (a hollow verb conjugated as sound), or wrong person/number ending.
- A "why" panel shows the root letters slotted into the pattern template for the cell.

**Data.**

- `verb_lexicon(verb_id, root, form, weakness, transitivity, gloss, source)`.
- `paradigm(verb_id, tense, person, number, gender, surface, generated_by, verified_by)` with a flag for machine-generated forms that no human has checked.
- `drill_cell(deck_id, form, weakness, introduced_at)`.

**UI.**

- Grid view with locked cells greyed out, and a per-cell accuracy ring.
- Cell detail view with the template, the root letters, and the generated forms.

**API.**

- `GET /verbs/grid?deck_id=` returns cells with coverage and accuracy.
- `POST /verbs/generate` with `{root, form, features}` returns forms plus a `verified` flag.
- `POST /drills/conjugation/grade` returns the form, the expected form, and an axis attribution.

**Risks and unresolved choices.**

- Generated paradigms are only as good as the lexicon. Hollow and defective verbs have irregular forms that a naive generator gets wrong, so machine-generated cells must stay unverified until checked, and the app must not grade against an unverified form.
- Coverage: a curriculum needs enough verbs per cell to drill, and rare cells (Form IX, Form X with a doubled root) may have very few. Unresolved: allow "no drill here, here is one example" cells.
- Transitivity and verbal noun behavior are part of knowing a derived form, but they are separate from conjugation. Open: a second drill type, or a note on the card.
- Dialects differ from MSA in the verb system, though the extent of the difference is not established here (UNCERTAIN). This drill is MSA-only and should be labeled that way.

**Grounding.**

- The two axes (form and weakness), Form I stem variability, and the third person masculine singular past as citation form: https://en.wikipedia.org/wiki/Arabic_verbs
- Root and pattern features from an analyzer, usable to seed the lexicon: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html

---

## OI-P2 (original idea) Grade the ending and the reason separately

**Problem.** Case-ending drills usually mark a single answer right or wrong. But a learner can produce the right ending for the wrong reason, or the wrong ending with a correct analysis, and both are informative. A single verdict throws that away and makes the drill feel arbitrary, especially because case endings are written in fully vocalized text but are not pronounced in pausa and are absent from spoken dialects.

**Proposed behavior.**

- An item has two graded parts: the ending (or its absence) and the justification (the governor and the case name, chosen from a small controlled vocabulary).
- Four outcomes: both right, ending right and reason wrong, ending wrong and reason right, both wrong. The scheduler tracks them as separate signals, because "knows the case but not the reason" is a different gap from "guesses".
- The app never grades a bare sentence for case unless the sentence is fully vocalized or the item supplies the endings of the other words. Otherwise the task is unfair, because case is not visible in standard orthography.
- A pausa flag lets the deck ask for the written ending, the spoken form in context, or both, and the feedback explains the difference when it applies.
- Items are generated from sentence templates with controlled governors, so the app knows the intended analysis and can detect a defensible alternative reading instead of marking it wrong.

**Data.**

- `irab_item(id, sentence, target_word, governor, case_name, ending, pausa_form, alternatives[])`.
- `irab_attempt(item_id, ending_correct, reason_correct, chosen_governor, chosen_case, latency)`.

**UI.**

- The sentence with the target word highlighted, an ending picker, and a reason picker with a searchable list of governors.
- A reveal view that draws the dependency (governor to governed) rather than only naming it.

**API.**

- `POST /irab/grade` with `{item_id, ending, governor, case}` returns `{ending_correct, reason_correct, accepted_alternatives[]}`.
- `GET /irab/items?deck_id=&governor=` for authoring and browsing.

**Risks and unresolved choices.**

- The "correct" analysis of a sentence can be contested, especially with ellipsis and coordination. The item model needs an explicit alternatives list, and the authoring UI must make adding one easy.
- Teaching order for governors is a curriculum decision. This file does not propose one (UNCERTAIN).
- Because endings are invisible in unvocalized text, an app that generates items from real text will produce unfair items unless it vocalizes them. That vocalization must be authored or reviewed, not machine-only.
- Whether to teach i'rab at all is contested in Arabic teaching for non-natives. The feature should be a deck-level choice, off by default for conversation-focused decks.

**Grounding.**

- Case endings, their absence from dialects, non-pronunciation in pausa, and the fact that many textbooks for foreigners skip i'rab: https://en.wikipedia.org/wiki/I%27rab

---

## OI-P3 (original idea) Dictation mode with an orthographic error taxonomy

**Problem.** Dictation ("imla'") is one of the few exercises that trains the link between sound and written form, which is exactly where Arabic orthography is hardest: hamzat wasl versus qat', the spelling of hamza in different positions, ta marbuta versus ha, and the alif that appears only in certain accusative forms. Most apps have audio and typing, but grade the result as one string, so the learner never learns which rule they missed.

**Proposed behavior.**

- The app reads a word or short sentence, the learner types it, and the result is graded on two layers: did the learner hear the right word (the normalized skeleton matches), and did the learner spell it by the rules (the orthographic layer matches).
- Every mismatch is classified into a named orthographic category from a versioned table, and the feedback shows the rule with a one-line explanation and two contrasting examples.
- A learner who hears correctly but misspells gets an orthography drill, not a vocabulary review. A learner who misspells because they heard a different word gets a listening item instead.
- Speed and repetition controls: replay at slower rate, replay a segment, and a "type what you heard, then check" flow that hides the reference until submit.

**Data.**

- `dictation_item(id, audio_ref, text, word_boundaries, difficulty, orthography_tags[])`.
- `orthography_rule(rule_id, name, explanation, examples[], source_citation)`.
- `dictation_attempt(item_id, typed, heard_word_correct, orthography_errors[])`.

**UI.**

- Audio player with segment replay, a typing box with RTL direction locked, and a results view that colors orthography errors by category.
- A rule library the learner can browse, populated from the categories they actually miss.

**API.**

- `POST /dictation/grade` with `{item_id, typed}` returns `{skeleton_match, orthography_errors[], rule_links[]}`.
- `GET /orthography/rules` and `GET /learners/{id}/orthography-profile`.

**Risks and unresolved choices.**

- The rule table is the hard part. Every rule needs a cited orthography reference, and this file does not supply one (UNCERTAIN). Rules without a citation should ship as "house guidance", clearly labeled.
- Audio quality and voice variety matter more than in most features, because the learner is transcribing. A single synthetic voice teaches one accent. Unresolved: how many voices, and whether to include regional pronunciations.
- Homophones and context-dependent spelling mean some items have more than one defensible answer. The item model needs accepted variants.
- Grading the "heard the right word" layer needs a phonetic comparison, which is a different problem from orthography. A cheap version compares normalized skeletons; a better one needs a pronunciation model.

**Grounding.**

- Marks and letters are separate code points, so an orthography check must operate on code points and their order: https://www.unicode.org/reports/tr15/

---

## OI-P4 (original idea) Word-family trees with per-branch scheduling

**Problem.** Arabic vocabulary is organized by roots, but a learner who meets كاتب, مكتوب, كتاب, مكتبة, and كتابة usually meets them as unrelated cards. The root connection is the memory hook, and the pattern is the meaning cue, yet neither is visible in a normal deck. The result is five cards learned five times instead of one family learned once.

**Proposed behavior.**

- A card can belong to a family anchored on a root. The family view draws a tree: the root at the center, derived forms branching by pattern, each branch labeled with its meaning relation (doer, done-to, place, instrument, verbal noun).
- Reviews can be scheduled per branch, so a learner who knows the verb form but not the noun of place gets a targeted review rather than a full-family repeat.
- A "family recall" exercise asks the learner to produce as many family members as they can in a time box, then shows what they missed. Partial credit per branch.
- The tree is also a search surface: searching a root shows every card that belongs to it, including cards the learner has not seen.

**Data.**

- `root_family(family_id, root_letters, gloss)`.
- `family_member(family_id, card_id, pattern, relation, verified)`.
- `family_attempt(family_id, produced_card_ids[], missed_card_ids[])`.

**UI.**

- A radial or column tree with branches color-coded by relation, tappable to the card.
- A family progress ring per branch.

**API.**

- `GET /families?root=` and `GET /families/{id}` returning members with scheduling state.
- `POST /families/{id}/recall` with the produced set.

**Risks and unresolved choices.**

- Root assignment is not always obvious or unique. Some words are loans, some are denominative, and some analyzers disagree. Unresolved: allow a card in more than one family, and require verification before the family view is shown as authoritative.
- Pattern-to-meaning is a tendency, not a rule. The UI must not imply that every فاعل is a doer. That nuance needs author-written relation labels, not automatic inference.
- Family recall can overwhelm beginners. Open: gate family view until a threshold of members is introduced.
- Quadriliteral roots and words without a clean root need a fallback, or they will silently drop out of the tree.

**Grounding.**

- Root and pattern as first-class analyzer features: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html
- Derived-form meanings (causative, intensive, reciprocal, passive, reflexive) as described in the verb-form axis: https://en.wikipedia.org/wiki/Arabic_verbs

---

## OI-P5 (original idea) Register-switch drills between MSA and the learner's dialect

**Problem.** Many learners read MSA but speak a dialect at home. A deck that teaches only MSA produces a person who can read a newspaper and cannot hold a casual conversation, and a deck that teaches only dialect produces someone who cannot read the news. Worse, the two registers share words with different meanings, so a card that accepts either without marking which register it is teaching creates confusion.

**Proposed behavior.**

- Each card declares its register: MSA, a named dialect, or shared. The deck can be filtered by register, and mixed decks show a small register badge.
- A register-switch exercise shows a meaning and asks for both forms, or shows one form and asks "who would say this, and where", with a context tag (news, street, classroom, family).
- Grading accepts the target register's form and, for a wrong-register answer, explains the difference rather than marking it simply wrong ("correct meaning, Egyptian; this card is MSA").
- Shared items are highlighted, so the learner sees the overlap instead of assuming the registers are separate vocabularies.

**Data.**

- `lexeme(lexeme_id, register, gloss, orthography, audio_ref, source)`.
- `register_pair(pair_id, msa_lexeme, dialect_lexeme, relation: 'same_meaning'|'partial_overlap'|'false_friend')`.
- `register_attempt(attempt_id, target_register, produced_register, verdict)`.

**UI.**

- Two-column card for pairs, with audio for each, and a false-friend warning style for the overlap cases.
- A filter chip row for registers at the deck and session level.

**API.**

- `GET /lexemes?register=` and `GET /register-pairs/{id}`.
- `POST /drills/register/grade` returning the detected register and a relation note.

**Risks and unresolved choices.**

- Dialect data is the weak point. Egyptian Arabic lexical coverage varies by source, and this file does not establish any particular lexicon (UNCERTAIN). A thin dialect list would be worse than none.
- Register is not binary. Formal spoken Arabic sits between MSA and dialect, and news presenters mix. A three-value tag will mislabel some items.
- Register detection in a free-text answer needs a model. A cheap version matches against known dialect markers; a better one is out of scope here.
- Which dialect to support, and when, is a per-learner product setting with MSA as the neutral baseline. No dialect is a default, and the data model must not bake one in.

**Grounding.**

- Case endings and other MSA features do not survive in spoken dialects, which is one concrete marker of the register gap: https://en.wikipedia.org/wiki/I%27rab
