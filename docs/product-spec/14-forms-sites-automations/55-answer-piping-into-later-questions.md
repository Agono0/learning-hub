# 14.55 Answer piping into later questions

Header: repo read at branch head `5d3fef7d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns repeating a respondent's earlier answer inside a later question's text: "You said you live in {{city}} - which neighborhood?" Conditional visibility between fields is FFM-005 in `02-form-builder-and-fields.md`; validation is FFM-003; prefill from links is `15-form-prefill-from-links.md`, a different source of inserted values.

Read in the tree before writing:

- FFM-005 owns logic that shows or hides questions by earlier answers; piping is text insertion, not logic, and the two never evaluate each other: a piped value is display-only.
- The piped value renders as the respondent's own words, escaped, never as markup, per the same escaping discipline as any user text on a page (SIT-001's family rules for published surfaces).
- Skipped questions (conditional logic hid them, or they were optional and empty) are the failure mode this file defines: a pipe with nothing to say says so honestly.

### PPI-001 A question's text can embed an earlier answer, rendered as the respondent's own words, escaped

- **Parent / sub-features:** root of 14.55. Children PPI-002 (the empty-answer rule), PPI-003 (what piping never does).
- **What it does:** The builder can place a marker in a question's text that names an earlier field; at submit time the marker renders as that field's answer, as plain text.
- **Rules and edge cases:**
  - 1. The marker names a field by its stable field id, chosen from a picker in the builder, never by typed position, because a marker keyed to "question 3" breaks the first time someone reorders the form (FFM-004's sections reorder freely).
  - 2. The piped value renders as plain text, escaped, with the respondent's words never interpreted as markup or links, per the published-surface escaping rules, because a respondent who types HTML is decorating, not hacking, until the form renders it.
  - 3. Only earlier fields can be piped: the builder's picker lists fields before the current one, because a pipe to a later answer is a promise the form cannot keep.
  - 4. Piped values are display-only: they never enter validation, scoring (QZK-001's family) or conditional logic (FFM-005), because a value that is both answer and question text is a value with two masters, and both would be right to change it.
  - 5. Choice and scale fields pipe as their option label; ranking answers (RNK-001's family) pipe as the first choice's label; uploads (FUL-001's family) and locations (LCF-001's family) cannot be piped, because a file and a coordinate are not sentence parts.
  - 6. A test builds a pipe, answers and asserts the rendered text and the escaping.
  - 7. A test reorders questions and asserts the pipe survives by field id.
  - 8. A test tries piping an upload and asserts the picker refuses.
- **Data:** the marker rides the question's text schema (`new` key `pipes` listing field ids), migration number placeholder.
- **API and events:** the form render path. No new events.
- **UI:** the builder's pipe picker beside the question text.
- **Repo placement:** core `packages/core/src/forms/piping.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-004, FFM-005, FFM-003.
- **Acceptance:**
  - [ ] Field-id markers from a picker.
  - [ ] Escaped plain-text rendering.
  - [ ] Earlier fields only.
  - [ ] Display-only, never logic or scoring.
- **Test plan:** a render test; a reorder test; a refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no piping exists.
- **Arabic and RTL:** The piped text keeps its own direction inside the question's.

### PPI-002 An empty or hidden source renders a stated placeholder, chosen by the owner per pipe

- **Parent / sub-features:** PPI-001. Children PPI-002.1 (the placeholder choices), PPI-002.2 (the build-time warning).
- **What it does:** When the source field is empty or was hidden by logic, the pipe renders a fallback the owner chose: a stated word, or the sentence's own safe phrasing; the builder warns when a pipe can hit this case.
- **Rules and edge cases:**
  - 1. The owner picks the fallback per pipe: a fixed word or phrase, because "you said you live in" followed by nothing is a broken sentence, and only the owner knows which word saves it.
  - 2. The builder warns when the piped field is optional or conditionally hidden, with the fallback shown, per FFM-005's logic visibility, because a pipe that can come up empty is a design fact the owner should face at build time.
  - 3. The fallback renders in the same plain-escaped way as a real answer, because a fallback that renders markup is an injection path the owner did not mean to open.
  - 4. The stored response never contains the rendered question text: pipes render at display time, per XAR-001's stated-contents discipline, because storing a rendering would freeze a sentence the respondent's later correction (RSP-002's family) could make false.
  - 5. A test empties and hides the source and asserts each fallback.
  - 6. A test corrects an answer and asserts later displays render the new value.
- **Data:** the pipe schema carries `fallback` (`new` key).
- **API and events:** none.
- **UI:** the fallback field in the pipe picker and the build-time warning.
- **Repo placement:** core `packages/core/src/forms/piping.ts` (`new`), tests (`new`).
- **Dependencies:** PPI-001, FFM-005, RSP-002.
- **Acceptance:**
  - [ ] Owner-chosen fallbacks per pipe.
  - [ ] Build-time warnings for empty-prone pipes.
  - [ ] Fallbacks render escaped.
  - [ ] Rendered text is never stored.
- **Test plan:** a fallback test; a correction test.
- **Sources:** our design.
- **Baseline:** `[ ]` no fallback behavior exists.
- **Arabic and RTL:** The fallback accepts any script.

### PPI-003 Piping never crosses submissions, never reaches public surfaces with someone else's words, and the builder says so

- **Parent / sub-features:** PPI-001. Children PPI-003.1 (the boundaries), PPI-003.2 (the build-time note).
- **What it does:** A pipe reads only the current submission's answers; piped text never appears on public aggregates or in another respondent's view; the builder states this boundary where pipes are made.
- **Rules and edge cases:**
  - 1. The pipe's source is the current submission only: no cross-response reading of any kind, per LRP-001's structural rule that responses never flow between people, because a pipe across submissions would be a data-sharing feature in a trench coat.
  - 2. A question whose text contains a pipe is excluded from public aggregate displays (LRP-002's shapes), because the rendered text now contains one respondent's words, and aggregates are for counts.
  - 3. The receipt email (28's file) and the respondent's own print show the rendered text as the respondent saw it, because their own words back to them is the entire safety case of piping.
  - 4. The builder's pipe picker carries a one-line note: pipes show a respondent their own answers, never anyone else's, per the build-time-teaching discipline of OTH-003, because the boundary is easiest to keep when it is learned at creation.
  - 5. A test asserts no cross-submission read is possible.
  - 6. A test publishes results and asserts piped questions are excluded with the reason.
- **Data:** none.
- **API and events:** none.
- **UI:** the picker's boundary note.
- **Repo placement:** core `packages/core/src/forms/piping.ts` (`new`), tests (`new`).
- **Dependencies:** PPI-001, LRP-001, LRP-002.
- **Acceptance:**
  - [ ] Current submission only.
  - [ ] Piped questions stay out of public aggregates.
  - [ ] The respondent's own copies show the rendering.
  - [ ] The boundary is taught at build time.
- **Test plan:** an isolation test; an aggregate test.
- **Sources:** our design.
- **Baseline:** `[ ]` no piping boundaries exist.
- **Arabic and RTL:** The note is translated.
