# 20.26 A readable changelog for a course

**Status:** reachable - `packages/core/src/courses/release-note.ts` exists and the import graph reaches it; `packages/core/tests/courses-release-note.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/diff.ts` `describeChange` (line 434) and `diffToMarkdown` (line 454): one line per change (Added, Removed, Moved with detail, Reordered, Changed with before and after clipped to 60 characters and an arrow), then a markdown document with a title, a counts line, and sections by entity in a fixed order (course, skill, module, lesson, exercise, project, stage, exam). An identical diff produces a No changes document. The text is English only in the code as read, a finding.

### LMS-241 One line per change

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** Each change reads as one plain line.
- **Rules and edge cases:**
  - 1. An added entity reads Added followed by the entity and its quoted label.
  - 2. A removed entity reads Removed, the same way.
  - 3. A moved entity adds its detail in brackets.
  - 4. A reordered change names the plural entity and the parent label.
  - 5. A changed field shows the field, then the old and new value with an arrow.
  - 6. An unset value shows as unset.
  - 7. Values are clipped to 60 characters and never contain line breaks, `[unverified]`.
  - 8. A test describes one change of each kind and asserts the exact lines.
- **Data:** none.
- **API and events:** none.
- **UI:** a change list.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts:434`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] Each kind has a stable line shape.
  - [ ] Values are clipped.
- **Test plan:** an exact-lines test; a clip test; an unset test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:434`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The lines are English in the code, Arabic lines are a gap and need a message catalogue.

### LMS-242 The changelog document

- **Parent / sub-features:** LMS-241.
- **What it does:** A diff becomes a markdown document the author can keep.
- **Rules and edge cases:**
  - 1. The title defaults to Course changes and can be set.
  - 2. An identical diff gives the title and No changes.
  - 3. Otherwise a counts line follows: added, removed, changed, moved, reordered.
  - 4. Sections follow the fixed entity order and only entities with changes appear.
  - 5. Each change is a bullet.
  - 6. The document ends with a blank line.
  - 7. The output has no raw HTML.
  - 8. A test builds a diff with changes in three entities and asserts the section order.
- **Data:** none.
- **API and events:** none.
- **UI:** a copy and a save action.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts:454`.
- **Dependencies:** LMS-241.
- **Acceptance:**
  - [ ] Section order is fixed.
  - [ ] No changes is handled.
- **Test plan:** an order test; a no-changes test; a no-HTML test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:454`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Markdown headings stay in English in code, Arabic headings are a gap.

### LMS-243 Labels come from the author, so they are data

- **Parent / sub-features:** LMS-241.
- **What it does:** A label in a changelog is shown as text and never run.
- **Rules and edge cases:**
  - 1. Labels are inserted as text.
  - 2. A label that contains markdown characters is escaped when shown as html.
  - 3. A label with a link is not turned into a live link inside the app view.
  - 4. A saved file keeps the label as written.
  - 5. A label over 200 characters is clipped in the view, `proposal`.
  - 6. A label that looks like an instruction is still only text.
  - 7. The view uses the same rules for imported courses.
  - 8. A test uses a label with a script tag and asserts it is inert.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts`.
- **Dependencies:** LMS-241.
- **Acceptance:**
  - [ ] A script label is inert.
  - [ ] A link label is not live.
- **Test plan:** a script test; a link test; a clip test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:434`.
- **Baseline:** `[ ]` the escaping is a view rule, `[unverified]`.
- **Arabic and RTL:** Mixed direction labels are isolated inside bullets.

### LMS-244 Telling learners what changed

- **Parent / sub-features:** LMS-241.
- **What it does:** A learner gets a short summary of a course update, once.
- **Rules and edge cases:**
  - 1. The summary is the counts line and the top five changes.
  - 2. Changes are chosen by entity order and then document order.
  - 3. The learner sees it when the update lands and can open the full list.
  - 4. It is shown once per edition change.
  - 5. It names nothing about other learners.
  - 6. It can be switched off in the course channel.
  - 7. It is written plainly, without marketing.
  - 8. A test builds a 12 change diff and asserts five shown and a full list link.
- **Data:** a seen edition on the enrolment `[unverified]`.
- **API and events:** none. Events: `course.update.shown` (`new`).
- **UI:** an update card.
- **Repo placement:** `apps/web/src/features/courses/update-card.tsx` (`new`).
- **Dependencies:** LMS-241.
- **Acceptance:**
  - [ ] Five changes are shown.
  - [ ] It is shown once.
- **Test plan:** a five-shown test; a once test; a switch-off test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:410`.
- **Baseline:** `[ ]` no card found.
- **Arabic and RTL:** The card mirrors.

### LMS-245 An author's release note

- **Parent / sub-features:** LMS-241.
- **What it does:** An author may add a note to a changelog and the note is kept with it.
- **Rules and edge cases:**
  - 1. A note is plain text up to 500 characters, matching the share channel changelog bound `[unverified]`.
  - 2. The note is stored with the diff counts and the date.
  - 3. Learners see the note above the changes.
  - 4. A note can be edited for 10 minutes after release, `proposal`.
  - 5. Later edits keep the earlier text in history.
  - 6. A note never promises features.
  - 7. A note is shown in the author's language.
  - 8. A test saves a 501 character note and asserts refusal.
- **Data:** `release_note` (`new`).
- **API and events:** `POST /api/courses/:id/release-note` (`new`).
- **UI:** a note field.
- **Repo placement:** `packages/core/src/courses/release-note.ts` (`new`).
- **Dependencies:** LMS-241.
- **Acceptance:**
  - [ ] Long notes are refused.
  - [ ] History is kept.
- **Test plan:** a length test; an edit-window test; a history test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:454`.
- **Baseline:** `[ ]` none found.
- **Arabic and RTL:** The field accepts Arabic and sets direction by content.

### LMS-246 Changelog export is local

- **Parent / sub-features:** LMS-241.
- **What it does:** The changelog file is written on the device and holds course text only.
- **Rules and edge cases:**
  - 1. The file is made on the device.
  - 2. It holds no learner data.
  - 3. It holds no private notes of the author.
  - 4. The file name is the course slug and date.
  - 5. A failed save is reported with the reason.
  - 6. Nothing is uploaded.
  - 7. The file is UTF-8.
  - 8. A test exports and asserts only course text appears.
- **Data:** none.
- **API and events:** none.
- **UI:** a save action.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts:454`.
- **Dependencies:** LMS-241.
- **Acceptance:**
  - [ ] No learner data in the file.
  - [ ] UTF-8 is kept.
- **Test plan:** a content test; a name test; a failed-save test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:454`.
- **Baseline:** `[ ]` no save action found.
- **Arabic and RTL:** The file keeps Arabic text intact.
