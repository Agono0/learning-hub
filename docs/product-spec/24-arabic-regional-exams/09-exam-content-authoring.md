# 24.9 Exam content authoring (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-127+). Authoring is how questions, passages and answer keys come to exist: from cards, written directly, or imported. All authoring validation funnels into the profile health check (ARE-017).

### ARE-127 Questions from cards

- **Parent / sub-features:** ARE-010.
- **What it does:** the default source of exam questions is the learner's own cards: the assembly maps card fields to question types.
- **Rules and edge cases:**
  1. The mapping is declared per card template: which field is the prompt, which is the answer, which fields become distractors.
  2. A card without a valid mapping never becomes a question; the health check (ARE-017) counts it.
  3. Distractors for choice questions come from sibling cards' answer fields, same deck, excluding duplicates and near-duplicates under ARB-001 folding.
  4. Card edits after assembly do not change a running or stored exam (ARE-006 snapshot rule).
- **Data:** Template mapping on the card template record (`unknown`: verify template schema in packages/db).
- **API and events:** Assembly (ARE-020) reads mappings.
- **UI:** Template editor mapping rows; health check counts.
- **Repo placement:** Assembly module; template editor (folder 10 owns cards).
- **Dependencies:** ARE-010, ARE-017, ARB-001.
- **Acceptance:**
  - [ ] A deck with mappings assembles questions with 3 distractors each (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (card-driven `ExamQuestion.cardId` verified).
- **Baseline:** [~] card linkage exists; mapping rules are new.
- **Arabic and RTL:** Distractor dedup uses the Arabic fold (ARB-001).

### ARE-128 Directly authored exam questions

- **Parent / sub-features:** ARE-010.
- **What it does:** teachers can write questions that live on the profile, not on any card, for exams that go beyond the card pool.
- **Rules and edge cases:**
  1. A profile question has: type, prompt (rich text with direction), options or key, level (remember, understand, apply, matching `ExamQuestion.bloomLevel`, verified), and explanation shown after grading.
  2. Profile questions version with the profile (ARE-006).
  3. A profile question can be 'also make this a card', which creates a linked card in a chosen deck.
  4. Validation: choice needs at least 2 options and one marked correct; typed needs at least one accepted answer (ARE-056).
- **Data:** New table `exam_questions` (profileId, type, payload JSON, level, explanation). New migration, number assigned at implementation.
- **API and events:** Question CRUD under profile handlers.
- **UI:** Question editor in the profile; list with type and level filters.
- **Repo placement:** New repo; profile handlers.
- **Dependencies:** ARE-006, ARE-010, ARE-056.
- **Acceptance:**
  - [ ] Each validation rule rejects with a named error (handler test).
  - [ ] Card creation from a question links both ways (test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (level enum verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Prompt direction is per content (LAN-003); explanation likewise.

### ARE-129 Passage authoring

- **Parent / sub-features:** ARE-015.
- **What it does:** passages are authored rich text with a declared language and direction, plus optional glossary footnotes.
- **Rules and edge cases:**
  1. The author declares the passage language; direction derives from it but can be overridden (LAN-003).
  2. Footnotes attach to a selected span and render as tappable markers; in print they become endnotes.
  3. Passage length shows a word count; the profile can declare a reading-time estimate per passage (words per minute as a profile number, `proposal`).
  4. A passage used by a running exam is locked for edits until the attempt closes (ARE-006 snapshot).
- **Data:** `exam_passages` (ARE-015) gains language, wpm estimate, footnotes JSON.
- **API and events:** Passage routes (ARE-015).
- **UI:** Passage editor with span-note tool.
- **Repo placement:** Passage repo; editor UI.
- **Dependencies:** ARE-015, LAN-003.
- **Acceptance:**
  - [ ] A footnote marker renders and opens (UI test).
  - [ ] Locked passage refuses edits with the reason (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Word counting for Arabic splits on spaces; vowelled text counts the same as unvowelled.

### ARE-130 Question import

- **Parent / sub-features:** ARE-128.
- **What it does:** teachers import questions in bulk from a documented CSV or JSON shape, with a dry-run report before anything writes.
- **Rules and edge cases:**
  1. The import validates every row against ARE-128 rules and reports row numbers with named errors.
  2. Dry run is the default; the commit step shows the counts that will be created.
  3. Duplicate detection folds text per ARB-001 and skips duplicates, listing them.
  4. Import never creates cards; card creation is the explicit per-question action (ARE-128).
- **Data:** Import job rows (new). New migration, number assigned at implementation.
- **API and events:** Import routes under profile handlers.
- **UI:** Import sheet with the dry-run report.
- **Repo placement:** Profile handlers; import parser `packages/core/src/exam-profiles/import.ts` (new).
- **Dependencies:** ARE-128, ARB-001.
- **Acceptance:**
  - [ ] A 100-row fixture with 5 bad rows imports 95 and lists 5 (handler test).
- **Test plan:** Unit parser; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** CSV headers stay English; content columns accept Arabic.

### ARE-131 Media in questions

- **Parent / sub-features:** ARE-128.
- **What it does:** questions and passages can include images and audio, stored as user content with the same rules as page attachments.
- **Rules and edge cases:**
  1. Media uploads go through the app's existing attachment path (`unknown`: verify) and inherit its size limits.
  2. Every image carries alt text; the health check flags missing alt (ARE-125 rule 3 for audio).
  3. Media in a shared profile shares only with the profile's audience (ARE-008).
  4. Offline packs include referenced media within the pack size budget, or mark the question online-only (ARE-086).
- **Data:** Media references in question payload JSON.
- **API and events:** Attachment routes (existing, verify).
- **UI:** Media picker in the question editor; alt text field required.
- **Repo placement:** Profile editor; attachment path (verify).
- **Dependencies:** ARE-086, ARE-125, ARE-128.
- **Acceptance:**
  - [ ] A question with an image renders in an offline pack (manual).
  - [ ] Missing alt fails the health check (test).
- **Test plan:** Handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alt text keeps its content language.

### ARE-132 Explanation and feedback authoring

- **Parent / sub-features:** ARE-128.
- **What it does:** each question can carry an explanation shown after grading, and wrong-option feedback for choice questions.
- **Rules and edge cases:**
  1. The explanation renders on the results review, not during the exam (ARE-029).
  2. Per-option feedback shows when the learner picked that option.
  3. Explanations support the same rich text and direction rules as prompts (ARE-128).
  4. A missing explanation never blocks assembly; the health check counts them as a quality hint, not an error.
- **Data:** Explanation and feedback fields in the question payload.
- **API and events:** Results payload carries them.
- **UI:** Review screen; editor fields.
- **Repo placement:** Profile editor; results UI.
- **Dependencies:** ARE-029, ARE-128.
- **Acceptance:**
  - [ ] Per-option feedback shows only for the picked option (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [~] `feedbackSummary` exists on results (verified); per-question feedback is new.
- **Arabic and RTL:** Direction per content.

### ARE-133 Authoring roles and review

- **Parent / sub-features:** ARE-008.
- **What it does:** in a shared workspace, question authoring can require review: a contributor writes, an owner approves, before questions enter shared exams.
- **Rules and edge cases:**
  1. Review state per question: draft, in review, approved; only approved questions assemble into shared exams.
  2. The owner's own questions start approved.
  3. Rejection carries a required note to the contributor.
  4. Solo workspaces skip the workflow entirely.
- **Data:** Review fields on exam_questions.
- **API and events:** Review routes under profile handlers with role checks (PRM-012).
- **UI:** Review queue; contributor state chips.
- **Repo placement:** Profile handlers.
- **Dependencies:** ARE-008, ARE-128, PRM-012.
- **Acceptance:**
  - [ ] An in-review question never assembles (handler test).
- **Test plan:** Handler; manual two-account.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State names are catalog entries.
