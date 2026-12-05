> PROPOSED-ONLY decomposition sample from bro: zero sourced facts, no credit until reviewed.

# Decomposition lane, file 1: text engine (PROPOSED side), format sample

- Basis: held files only, no retrieval. This file decomposes ideas from /downloads/learning-hub-original-ideas/01-text-engine.md, which is my own proposal file. No sourced research file was read, fetched or searched for this file.
- Class of every line here: PROPOSED. Sourced lines: 0. There is no product behavior or URL to cite, because no source was consulted.
- Unit: raw detailed spec lines. A spec line is one concrete, checkable requirement about a field, a setting or a state. Headings, prose, and repeated generic controls are not spec lines.
- Excluded from counts: formatting, the same control repeated for a second field, and combinations that are merely speculative joins of existing options. Where I excluded something, it appears in the audit section with the reason.
- Format: fields are data requirements, settings are configurable behaviors with a scope, states are observable conditions the UI or the scheduler must handle.

## D-T1 (from OI-T1) Vocalization density as a render state

**Fields**

- F1 `card_text.base_text`: string, stored as NFC, never mutated by a density change.
- F2 `card_text.overlay[]`: ordered entries of `{grapheme_index, marks[], provenance, author_id, created_at}`.
- F3 `overlay.provenance`: enum `authored | imported | machine_suggested`, immutable after write.
- F4 `density_state`: per learner-card pair, enum `full | core | none`, default `full`.
- F5 `attempt.density`: required on every attempt row; attempts without it are rejected.
- F6 `attempt.clean_streak`: integer, incremented only when the answer is correct at the current density.

**Settings**

- S1 `deck.default_density`: applies only to new learner-card pairs, never rewrites existing density state.
- S2 `author.require_machine_mark_review`: when true, machine-suggested marks cannot be used for grading until an author confirms them.
- S3 `learner.mark_reveal_animation`: on or off, independent of density level.

**States**

- ST1 Density `core` renders only marks tagged as disambiguating for the card's own sentence.
- ST2 Machine-suggested marks render in a provisional style until confirmed.
- ST3 Density promotion is blocked while the overlay contains unconfirmed machine marks.
- ST4 Card is locked for editing when overlay offsets no longer match the base text after an edit.
- ST5 A density regression does not reset the review interval.
- ST6 Reveal animates marks over the unchanged glyph skeleton.

## D-T2 (from OI-T2) Directed segments and isolates

**Fields**

- F1 `field_segment[]`: ordered `{position, text, script, dir, source}` with `source` in `author | auto | imported`.
- F2 `field_raw`: the imported string kept verbatim for round-trip export.
- F3 `lint_finding`: `{rule_id, severity, span, created_at}` attached to the card.
- F4 `controls_added`: list of direction controls the renderer inserted, separate from author text.

**Settings**

- S1 `render.isolate_policy`: `isolate | embed | off`, with `isolate` default where the capability probe reports support.
- S2 `export.strip_app_controls`: on by default; author-inserted controls survive.

**States**

- ST1 A Latin or math segment inside Arabic prose renders wrapped in a first-strong isolate.
- ST2 Save-time lint reports unterminated embeddings or overrides before the card can publish.
- ST3 Save-time lint reports unbalanced brackets across a direction boundary.
- ST4 Export mode strips app-inserted controls and records what was stripped.
- ST5 A card that relies on a manual control character is flagged in the lint panel.

## D-T3 (from OI-T3) Joining-type drills

**Fields**

- F1 `letter_property[]`: `{code_point, name, joining_type, joining_group, unicode_version}`.
- F2 `word_connection[]`: `{word_id, letter_positions[], connection_flags[]}` derived from F1.
- F3 `drill_result`: `{learner_id, drill_id, error_type, ts}` with `error_type` in `wrong_connection | presentation_form_input | isolated_form_used`.

**Settings**

- S1 `drill.connection_hint`: show or hide the connector overlay during an attempt; hidden by default.
- S2 `drill.handwriting_min_sample_rate`: minimum stroke sampling before connectivity is judged.

**States**

- ST1 Alef item shows a backward connection and no forward connection.
- ST2 A dual-joining letter item shows both connections.
- ST3 Presentation-form code points in a submission produce a warning before grading.
- ST4 Handwriting connectivity is only judged when sampling meets the threshold, otherwise the item falls back to multiple choice.
- ST5 The connector overlay is shown only after the attempt is submitted.

## D-T4 (from OI-T4) Canonical-order-safe tashkeel entry

**Fields**

- F1 `attempt_answer`: `{raw_text, nfc_text, nfd_text, mark_spans[], verdict, verdict_reason}`.
- F2 `mark_error[]`: `{kind, base_index, expected_mark, found_mark}` with kinds `wrong_base | two_vowels | illegal_mark | noncanonical_order`.
- F3 `rule_table`: versioned rows of illegal mark combinations with the Unicode version they were checked against.

**Settings**

- S1 `grading.marks_mode`: `marks_exact | marks_consistent | bare`, set per deck.
- S2 `input.repair_on_commit`: accept a mark typed before its base and repair at commit.

**States**

- ST1 Two mark orders that are canonically equivalent grade as equal.
- ST2 A mark on the wrong base letter grades as an error with the letter highlighted.
- ST3 A visually correct but noncanonical sequence is accepted with a note.
- ST4 A mark typed before its base is repaired on commit and the raw form is kept.
- ST5 Dictation mode requires exact placement; reading mode requires only consistency with the intended reading.

## D-T5 (from OI-T5) Paste and clipboard hygiene

**Fields**

- F1 `sanitize_event`: `{card_id, findings[], action, original_hash, ts}`.
- F2 `finding`: `{kind, span, count}` with kinds `bidi_control | presentation_form | tatweel_run | digit_mix`.
- F3 `confusable_pair[]`: language-scoped pairs with the scripts they cross.

**Settings**

- S1 `paste.policy`: `strip | keep | keep_with_badge`, with `strip` as the default for shared content.
- S2 `copyout.plain_text_only`: on by default; optional boundary marks for external apps.

**States**

- ST1 Paste shows a banner listing findings before anything is stored.
- ST2 Shared cards carrying bidi controls enter a review queue with the span highlighted.
- ST3 Copy-out removes app-inserted controls and leaves author text intact.
- ST4 "Show invisible characters" renders controls as labeled boxes.
- ST5 A private card may keep controls when the learner chooses keep.

---

## Counts for this file

- Spec lines by idea: D-T1 15, D-T2 11, D-T3 10, D-T4 10, D-T5 10.
- Total spec lines: 56, counted mechanically as bullets matching a field, setting or state identifier. This is the only count I use.
- Class counts: PROPOSED 56, SOURCED 0, DUPLICATE 0, AUDIT 0.
- Excluded items: 4, listed in the audit section, not counted.
- Raw file length: 120 lines by `wc -l`, which includes headings, prose and the audit section.

## Audit: what was excluded and why

- A second density toggle for the deck and for the session: repeated generic control, not a distinct requirement.
- A per-mark tooltip in both the card and the review history: same control in two places, counted once under ST2 and F2.
- Combining isolate rendering with a font fallback chain: speculative combination of two existing options, not counted.
- Any claim about isolate support by platform: that belongs to D-D4 (chunk 7) and is not repeated here.
