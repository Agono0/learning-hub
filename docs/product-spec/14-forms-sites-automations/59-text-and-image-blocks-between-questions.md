# 14.59 Text and image blocks between questions

Header: repo read at branch head `420ecfe8` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the content that is not a question: an instruction paragraph, an image, a divider, placed between questions. The builder and its fields are FFM-002's family in `02-form-builder-and-fields.md`; sections are FFM-004; accessibility is FFM-007; printing is PBF-001's family.

Read in the tree before writing:

- A block is not a field: it has no answer, no validation, no id in the response payload, and this file keeps that boundary load-bearing.
- Images in blocks follow the same asset rules as image-choice options (IMC-002's family): bounded, validated, served as published assets when the form is public.
- PBF-001's print and RPP-001's response sheet include blocks, because paper that skips the instructions misreads the answers.

### IBL-001 The builder can place text, image and divider blocks between questions, and blocks are never fields

- **Parent / sub-features:** root of 14.59. Children IBL-002 (the text block's rules), IBL-003 (the image block's rules).
- **What it does:** The builder inserts three block kinds between questions: a text block (a heading and a paragraph), an image block (one image with its required alt text), and a divider; blocks carry no answer and appear in the form's flow where placed.
- **Rules and edge cases:**
  - 1. A block is never a field: it has no answer, no validation, no place in the response payload, no column in exports, because content that asks nothing must store nothing, and a response schema with ghost columns is a schema that lies about its shape (FFM-001's write path).
  - 2. Blocks sit in the form's flow between questions and sections (FFM-004's family), movable like anything else, and deleting one asks no more than a block delete, because a block holds no data and its deletion loses nothing.
  - 3. Blocks never join conditional logic (FFM-005's family) as conditions or as numbered questions: a block cannot be "question 7" (QNUM-001's family skips blocks entirely), because content is not countable as a question without breaking every counting the form makes.
  - 4. A block can be shown or hidden by conditional logic as a target, stated, because an instruction that appears with its question is the point of putting it there.
  - 5. Blocks print on the blank sheet and the response sheet (PBF-001, RPP-001's families) exactly where they sit in the flow, because instructions that vanish on paper produce answers to questions the reader cannot see.
  - 6. A test places each block kind and asserts no field is created and the flow renders.
  - 7. A test numbers the form and asserts blocks are skipped.
  - 8. A test prints and asserts blocks appear in place.
- **Data:** blocks ride the form's content schema as typed non-field nodes (`new` node kinds), migration number placeholder.
- **API and events:** the form content write path. No new events.
- **UI:** the builder's block inserter with its three kinds.
- **Repo placement:** core `packages/core/src/forms/blocks.ts` (`new`), `apps/flutter` builder (`existing`), tests (`new`).
- **Dependencies:** FFM-001, FFM-002, FFM-004, QNUM-001.
- **Acceptance:**
  - [ ] Blocks are never fields, never stored as answers.
  - [ ] Movable in the flow, cheap to delete.
  - [ ] Never numbered, never conditions.
  - [ ] They print where they sit.
- **Test plan:** a placement test; a numbering test; a print test.
- **Sources:** our design.
- **Baseline:** `[ ]` no content blocks exist; FFM-004's sections are the only structure.
- **Arabic and RTL:** Blocks render in the form's language and mirror.

### IBL-002 The text block is a heading and a paragraph, escaped, with the form's own styling

- **Parent / sub-features:** IBL-001. Children IBL-002.1 (the shape), IBL-002.2 (the escaping).
- **What it does:** The text block carries a heading and a paragraph in the form's own typography; the owner writes plain text, and the form renders it escaped, with the locale's direction.
- **Rules and edge cases:**
  - 1. The block's shape is a heading and a paragraph, both optional within the block but at least one required, because an empty block is a gap that looks like a bug.
  - 2. The text is plain, escaped on render, with no owner markup, per the same escaping discipline as PPI-001's piped text, because owner-authored markup on a published form is a script path with a login.
  - 3. The text uses the form's language and direction (23's file), and a form in more than one language carries the block's text per language like any question's, because an untranslated instruction in a translated form is a wall in the middle of a bridge.
  - 4. The block renders in the form's own typography (SIT-004's family's form styling), never with its own fonts or sizes, because a form whose paragraphs dress themselves stops looking like one form.
  - 5. A test renders the block and asserts the escaping and the typography.
  - 6. A test builds a two-language form and asserts per-language block text.
- **Data:** the text rides the block node, per language (`new` keys).
- **API and events:** none.
- **UI:** the block's editor with its two text areas per language.
- **Repo placement:** `apps/flutter` builder and submitter views (`existing`), tests (`new`).
- **Dependencies:** IBL-001, PPI-001, SIT-004.
- **Acceptance:**
  - [ ] Heading and paragraph, at least one.
  - [ ] Plain escaped text, no markup.
  - [ ] Per-language text on multi-language forms.
  - [ ] The form's own typography.
- **Test plan:** an escaping test; a language test.
- **Sources:** our design.
- **Baseline:** `[ ]` no text block exists.
- **Arabic and RTL:** The block mirrors and translates per the form's rules.

### IBL-003 The image block is one image with a required alt text, bounded and validated like any form asset

- **Parent / sub-features:** IBL-001. Children IBL-003.1 (the asset rules), IBL-003.2 (the rendering rules).
- **What it does:** The image block shows one owner-uploaded image with a required alt text; the asset follows the same bounds, validation and serving rules as image-choice options (IMC-002's family).
- **Rules and edge cases:**
  - 1. The alt text is required, per IMC-001's rule, because a decorative image that cannot speak its name is decoration that excludes.
  - 2. The image follows the form's asset rules (IMC-002's family): stated formats and size bounds, validation with reasons, draft-visible only until the form publishes, because one asset path is easier to trust than two.
  - 3. The image renders within the form's width at its natural ratio, never stretched to a stated size, because a stretched image lies about its content and a natural one fits every screen the form meets.
  - 4. The block states a caption field, optional and plain, rendered under the image in the form's typography, because a caption is where the image's credit or context lives, and alt text is not a caption.
  - 5. Removing the image from a published form follows the draft-publish path (DRX-001's family): the published form keeps the old image until the next publish, because a live form that changes under its respondents is a moving target.
  - 6. A test uploads and asserts the bounds, the alt requirement and the natural-ratio render.
  - 7. A test removes the image and asserts the published form holds until republish.
- **Data:** the image rides the form's asset registry (IMC-002's table).
- **API and events:** none.
- **UI:** the block's image picker with its alt and caption fields.
- **Repo placement:** `apps/flutter` builder and submitter views (`existing`), tests (`new`).
- **Dependencies:** IBL-001, IMC-001, IMC-002, DRX-001.
- **Acceptance:**
  - [ ] Alt text required.
  - [ ] The shared asset rules apply.
  - [ ] Natural ratio, form width.
  - [ ] Published forms hold until republish.
- **Test plan:** an upload test; a republish test.
- **Sources:** our design.
- **Baseline:** `[ ]` no image block exists.
- **Arabic and RTL:** The caption and alt fields accept any script.
