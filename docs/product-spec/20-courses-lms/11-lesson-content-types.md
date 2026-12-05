# 20.11 Lesson content types

**Status:** reachable - `packages/core/src/content/blocks.ts` exists and the import graph reaches it; `packages/core/tests/lesson-content-blocks.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-020..117, LMS-072 and LMS-077. The lesson table is `lessons` (`packages/db/src/schema.ts`, about line 400) inside `units` (383) inside `courses` (355). No content type system exists in the repo beyond a lesson body; each entry states what is missing. The rule across this file is that every content type is plain text plus one optional asset, so a lesson still reads with styles off and with images missing.

### LMS-120 The content types a lesson may contain

- **Parent / sub-features:** LMS-020 course model. Children LMS-121 (text), LMS-122 (images).
- **What it does:** A lesson is a sequence of blocks of a fixed set of types, and the set is small and stated, so a lesson is portable and renders the same everywhere.
- **Rules and edge cases:**
  - 1. The types are: paragraph, heading, list, image, audio, callout, code, and question reference.
  - 2. Every block has a stable id within the lesson, so a question or a note can point at it.
  - 3. A block type not in the list is refused at save with the type named, and the list is data with a test.
  - 4. A lesson body is stored as an ordered array of blocks, not as free HTML, so no markup can be injected.
  - 5. Each block carries a direction field, defaulting to the lesson direction (LMS-076).
  - 6. The renderer has one component per type, and a test asserts every type in the list has a component.
  - 7. A lesson with no blocks cannot be published and the checklist in LMS-062 says which item failed.
  - 8. Adding a new type is a reviewed change that adds the type, the component and a render test in one change.
- **Data:** `lessons.body` as an array of blocks (`new` shape); the type list as data in code.
- **API and events:** none new beyond the lesson save.
- **UI:** the lesson renderer and the block editor.
- **Repo placement:** `packages/core/src/content/blocks.ts` (`new`) and `apps/web/src/components/blocks/` (`new`).
- **Dependencies:** LMS-020, LMS-076, LMS-062.
- **Acceptance:**
  - [ ] An unlisted block type is refused at save with the type named.
  - [ ] Every listed type has a render component, enforced by a test.
  - [ ] A body is stored as blocks, not HTML.
  - [ ] Every block carries a direction.
- **Test plan:** a save test with an unknown type; a component coverage test; a render test with styles off asserting the text is still readable.
- **Sources:** our design; the lesson table is read from `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` no block model exists.
- **Arabic and RTL:** Each block follows its own direction; a Latin block inside an Arabic lesson keeps its direction; the editor reads right to left.

### LMS-121 Paragraphs, headings and lists that keep their order

- **Parent / sub-features:** LMS-120. Children LMS-122.
- **What it does:** Text blocks support the small amount of formatting a lesson needs, and the numbering in a list is generated at render rather than typed, so it survives a copy and an edit.
- **Rules and edge cases:**
  - 1. Paragraph and heading blocks support bold, italic and inline code only, and nothing else.
  - 2. Headings have three levels, and a lesson cannot start at level three, and the renderer fixes a skipped level rather than failing.
  - 3. Lists are ordered or unordered, and the numbering is generated, never typed into the text.
  - 4. A list item cannot contain another list in the first version, and the editor says so rather than silently flattening.
  - 5. Text is stored with its formatting as a small inline structure, and the renderer escapes everything else.
  - 6. A block with more than 5000 characters (`proposal`) is refused with the limit named, because a lesson is not a book chapter.
  - 7. Copying text from another source keeps the words and drops unknown formatting, and the editor states that on paste.
  - 8. A test renders a lesson with each supported mark and asserts the output contains no raw markup characters.
- **Data:** part of `lessons.body`.
- **API and events:** none new.
- **UI:** the block editor.
- **Repo placement:** `packages/core/src/content/text-blocks.ts` (`new`).
- **Dependencies:** LMS-120, LMS-076, LMS-077.
- **Acceptance:**
  - [ ] List numbering is generated at render.
  - [ ] A block over 5000 characters is refused with the limit named.
  - [ ] Pasting drops unknown formatting.
  - [ ] No raw markup character reaches the rendered output.
- **Test plan:** render tests per mark; a paste test with a rich clipboard fixture; a test at the character limit.
- **Sources:** our design; the escaping rule follows the plain text rule in LMS-120.
- **Baseline:** `[ ]` no text block model exists.
- **Arabic and RTL:** Inline code inside Arabic text keeps its direction; list markers sit on the leading side in RTL; headings follow the block direction.

### LMS-122 Images with a text alternative that is required

- **Parent / sub-features:** LMS-121, LMS-072. Children LMS-123 (audio).
- **What it does:** An image block carries an alternative text and a caption, and the alternative text is required, not optional, so a lesson is readable without the image.
- **Rules and edge cases:**
  - 1. The alternative text is required and capped at 300 characters, and a save without it is refused with the block named.
  - 2. The caption is optional and follows the caption's own direction, matching LMS-076.
  - 3. The image file follows the media rules in LMS-072 and is referenced by id, never by a public URL.
  - 4. A missing file renders a placeholder with the alternative text visible, so the lesson still reads.
  - 5. An image is sized by a stated maximum width and never stretched beyond its own pixels.
  - 6. The alternative text is not repeated in the caption, and the editor warns once when they are identical.
  - 7. A decorative image is allowed with an explicit empty alternative and a checkbox saying it is decorative, which is the only way to leave the field empty.
  - 8. The accessibility check in REL-701 treats a missing alternative as a failure, so the same rule is enforced in the pipeline.
- **Data:** part of `lessons.body` plus `course_media` from LMS-072.
- **API and events:** none new.
- **UI:** image block editor and renderer.
- **Repo placement:** `packages/core/src/content/image-block.ts` (`new`).
- **Dependencies:** LMS-121, LMS-072, REL-701.
- **Acceptance:**
  - [ ] A save without alternative text is refused with the block named.
  - [ ] The only empty alternative path is the decorative checkbox.
  - [ ] A missing file shows a placeholder with the alternative text.
  - [ ] The pipeline check fails a missing alternative.
- **Test plan:** save tests for both paths; a render test with a missing file; a test that the pipeline rule matches the save rule.
- **Sources:** our design; the media rules restate LMS-072 and the check restates REL-701.
- **Baseline:** `[ ]` no image block exists.
- **Arabic and RTL:** Alternative text follows its own direction; the caption follows the caption's direction; the placeholder text is translated.

### LMS-123 Audio with a transcript or a stated absence

- **Parent / sub-features:** LMS-122. Children LMS-124 (callouts).
- **What it does:** An audio block either carries a transcript or states that it has none, and a lesson with untranscribed audio says so before the learner plays it.
- **Rules and edge cases:**
  - 1. The audio file follows the media rules in LMS-072, and the block carries a title.
  - 2. The block has a transcript field of up to 20000 characters (`proposal`), and either the field is filled or the no transcript box is ticked.
  - 3. A block with neither is refused at save with the block named.
  - 4. The player shows the transcript below it when present, and shows one line saying there is no transcript when the box is ticked.
  - 5. The player never autoplays, and the lesson does not play audio on open.
  - 6. A missing file renders a placeholder with the title and the transcript, so the lesson still reads.
  - 7. The accessibility check in REL-701 warns on untranscribed audio and does not fail the build, and the warning count is reported.
  - 8. A transcript is searchable within the course, matching the rule in LMS-102 for lesson text.
- **Data:** part of `lessons.body` plus `course_media`.
- **API and events:** none new.
- **UI:** audio block editor and renderer.
- **Repo placement:** `packages/core/src/content/audio-block.ts` (`new`).
- **Dependencies:** LMS-122, LMS-072, REL-701, LMS-102.
- **Acceptance:**
  - [ ] A block with neither a transcript nor the box ticked is refused.
  - [ ] The player never autoplays.
  - [ ] A missing file shows the title and the transcript.
  - [ ] The pipeline warns rather than fails on untranscribed audio.
- **Test plan:** save tests for the three states; a render test with a missing file; a test that the pipeline reports a warning count.
- **Sources:** our design; the media rules restate LMS-072 and the search rule restates LMS-102.
- **Baseline:** `[ ]` no audio block exists.
- **Arabic and RTL:** The transcript follows its own direction; the player controls mirror in RTL; the no transcript line is translated.

### LMS-124 Callouts and code blocks

- **Parent / sub-features:** LMS-123. Children LMS-125 (questions).
- **What it does:** A callout marks a note, a warning or a tip, and a code block keeps its own spacing and direction, so a technical lesson is readable.
- **Rules and edge cases:**
  - 1. A callout has one of three kinds: note, warning, tip, and the kind is shown as a word as well as a colour.
  - 2. A callout contains a single text block, and nesting a callout inside a callout is refused.
  - 3. A code block is always left to right regardless of the lesson direction, and the editor says so on the block.
  - 4. A code block keeps whitespace exactly, does not wrap by default, and offers a horizontal scroll instead.
  - 5. A code block has an optional language label used only for display; no highlighting engine is required in the first version and the file says so.
  - 6. Copying from a code block copies the raw text, and the copy action is present.
  - 7. A code block over 2000 characters (`proposal`) is refused with the limit named.
  - 8. Neither type carries an asset, so both render with styles off.
- **Data:** part of `lessons.body`.
- **API and events:** none new.
- **UI:** callout and code block editor and renderer.
- **Repo placement:** `packages/core/src/content/callout-block.ts` and `code-block.ts` (`new`).
- **Dependencies:** LMS-123, LMS-120, LMS-076.
- **Acceptance:**
  - [ ] A callout kind is shown as a word, not colour alone.
  - [ ] A nested callout is refused.
  - [ ] A code block is always left to right.
  - [ ] A code block over 2000 characters is refused with the limit named.
- **Test plan:** render tests for the three callout kinds; a test that a code block in an Arabic lesson stays left to right; a test at the character limit.
- **Sources:** our design; the direction rule restates LMS-076.
- **Baseline:** `[ ]` neither type exists.
- **Arabic and RTL:** Callout text follows the block direction with the kind label leading; the code block is explicitly left to right inside an Arabic lesson.

### LMS-125 A question reference inside a lesson

- **Parent / sub-features:** LMS-124, LMS-073. Children LMS-126 (block ordering).
- **What it does:** A lesson can include a question from the bank inline, and the learner answers it in place without leaving the lesson.
- **Rules and edge cases:**
  - 1. The block references a bank question (LMS-073) by id and copies it at publish time, so a later bank edit does not change a published lesson.
  - 2. An inline answer is recorded as a normal answer against the lesson, and it counts toward progress like any other item.
  - 3. The learner sees the result immediately unless the lesson sets the block to reveal later, and the block says which.
  - 4. An inline question is never graded for points and never enters a gradebook, matching the practice rule in PLN-221.
  - 5. A question that has been archived in the bank still renders in a published lesson from its copy.
  - 6. The block shows the question kind and the number of answers before the learner starts, so a multi part item is not a surprise.
  - 7. The answer is recorded with the block id, so a report can say which part of the lesson was answered.
  - 8. A lesson with inline questions cannot publish if any referenced question is missing its copy, and the checklist names the block.
- **Data:** part of `lessons.body` plus `lesson_question_copies` (`new`): lesson_id, block_id, bank_source_id, bank_version, snapshot.
- **API and events:** `POST /api/lessons/:id/blocks/:blockId/answer`. Events: `lesson.inline_answered` (`new`).
- **UI:** inline question block.
- **Repo placement:** `packages/core/src/content/question-block.ts` (`new`).
- **Dependencies:** LMS-124, LMS-073, LMS-062, PLN-221.
- **Acceptance:**
  - [ ] A published lesson uses the copied question, not the bank row.
  - [ ] An inline answer is recorded with the block id.
  - [ ] An inline question never enters a gradebook.
  - [ ] A missing copy blocks publishing and names the block.
- **Test plan:** a test that a bank edit after publish does not change the lesson; an answer test asserting the block id; a publish test with a missing copy.
- **Sources:** our design; the bank copy rule restates LMS-073 and the no gradebook rule restates PLN-221.
- **Baseline:** `[ ]` no inline question exists.
- **Arabic and RTL:** The question follows its own direction; the block reads right to left; the answer controls are labelled.

### LMS-126 Reordering and splitting blocks safely

- **Parent / sub-features:** LMS-125. Children LMS-127 (reading time).
- **What it does:** An author can move, split and merge blocks, and a published lesson is not disturbed until the change is published as a new revision.
- **Rules and edge cases:**
  - 1. Moving a block is drag or explicit up and down actions, and both exist so keyboard users can do it.
  - 2. Splitting a text block at the cursor creates two blocks with new ids, and references to the original block id point at the first part.
  - 3. Merging two blocks keeps the first id and drops the second, and a warning names any question that referenced the dropped id.
  - 4. Reordering never changes a block's id, so a note or a report that names a block keeps working.
  - 5. Every change is made on the draft revision, and a published revision is untouched until publish (LMS-061).
  - 6. An undo of the last block change is available for the session, and after that the revision history is the record.
  - 7. A merge that would drop a question block is refused, and the refusal says to move the question first.
  - 8. The block order is stored as an explicit position, not as array order alone, so a partial save cannot reorder a lesson by accident.
- **Data:** `lessons.body` with explicit positions.
- **API and events:** none new beyond the lesson save.
- **UI:** block list with move actions and a split action in the text editor.
- **Repo placement:** `packages/core/src/content/ordering.ts` (`new`).
- **Dependencies:** LMS-125, LMS-061, PLN-167.
- **Acceptance:**
  - [ ] Blocks can be moved with the keyboard, not drag only.
  - [ ] Splitting keeps the original id on the first part.
  - [ ] A merge that drops a question block is refused.
  - [ ] A published revision is untouched until publish.
- **Test plan:** keyboard tests for the move actions; split and merge tests checking ids; a test that a merge with a question is refused.
- **Sources:** our design; the revision rule restates LMS-061 and the keyboard rule restates PLN-167.
- **Baseline:** `[ ]` no block ordering exists.
- **Arabic and RTL:** Move actions follow the visual direction in RTL; the block list reads right to left; the split action sits in the text toolbar on the trailing side.

### LMS-127 Reading time and what it is based on

- **Parent / sub-features:** LMS-126, LMS-062. Children none.
- **What it does:** A lesson shows an estimated reading time computed from its blocks, and the estimate is labelled with what it is based on rather than presented as a fact.
- **Rules and edge cases:**
  - 1. The estimate is words divided by a stated words per minute figure, and the figure is one constant.
  - 2. Media blocks add a stated time: an image 10 seconds, audio its own duration, a question 30 seconds (`proposal`), and the additions are listed on the block editor.
  - 3. The estimate is shown to the author while editing and to the learner before starting, labelled as an estimate.
  - 4. A lesson over 240 minutes cannot publish, matching the duration rule in LMS-062, and the estimate is what the checklist reads.
  - 5. The estimate is computed at save and stored with the revision, so the same revision always shows the same figure.
  - 6. The figure never adjusts itself from how long learners actually took, because that would make it a different thing without saying so.
  - 7. A block added or removed changes the estimate on the next save and the editor shows the change.
  - 8. The learner's own pace is never inferred from the estimate, and no reminder is scheduled from it.
- **Data:** `lesson_revisions.estimated_seconds` (`new` column).
- **API and events:** none new.
- **UI:** estimate in the editor and on the lesson page.
- **Repo placement:** `packages/core/src/content/reading-time.ts` (`new`).
- **Dependencies:** LMS-126, LMS-062, LMS-061.
- **Acceptance:**
  - [ ] The estimate uses one words per minute constant.
  - [ ] Media additions are listed and applied.
  - [ ] The estimate is labelled as an estimate wherever shown.
  - [ ] The figure is stored with the revision and does not change on its own.
- **Test plan:** unit tests per block type; a test that the stored figure equals the computed one at save; a test that the checklist reads the same figure.
- **Sources:** our design; the duration rule restates LMS-062.
- **Baseline:** `[ ]` no reading time exists.
- **Arabic and RTL:** The estimate is shown in minutes with locale digits; the label is translated; the editor reads right to left.
