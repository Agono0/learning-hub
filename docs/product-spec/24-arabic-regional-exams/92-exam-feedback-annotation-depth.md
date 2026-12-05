# 24.92 Exam feedback annotation layer depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-660+). Anchors: feedback loops ARE-65-file, grading ARE-360, results ARE-174, localization ARE-485.

### ARE-660 Annotation model on graded work

- **Parent / sub-features:** ARE-360.
- **What it does:** graders attach annotations to graded answers: point comments, highlighted spans with notes, and summary remarks; annotations are versioned with the grade.
- **Rules and edge cases:**
  1. Annotation types are fixed: point comment, span note, summary remark; each documents its rendering.
  2. Annotations attach to the graded version; regrades (ARE-618) keep prior annotations with a version marker.
  3. Annotations are grader content with language tags (ARE-480).
  4. Annotations never alter scores; the docs state they are commentary.
  5. Deleting an annotation logs in the audit trail (ARE-170).
- **Data:** Annotation rows per graded answer.
- **API and events:** Exam routes.
- **UI:** Annotation editor and displays.
- **Repo placement:** Grading surfaces; results.
- **Dependencies:** ARE-170, ARE-360, ARE-480, ARE-618.
- **Acceptance:**
  - [ ] Version marking on regrade (unit test).
  - [ ] Deletion logging (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Annotations render RTL per ARE-033 with correct span highlight behavior.

### ARE-661 Learner view of annotations

- **Parent / sub-features:** ARE-660.
- **What it does:** learners see annotations on their graded work after feedback release (ARE-174), with a read state per annotation.
- **Rules and edge cases:**
  1. Release timing follows the exam's feedback rules; annotations never leak before release.
  2. Read state is private to the learner and local per device, never reported to graders.
  3. The learner view groups annotations by question with the summary remark first.
  4. Span notes render the highlighted span with the note alongside, accessible via screen reader with described positions.
  5. The view exports with the learner's own export (ARE-476).
- **Data:** Read-state flags, local only.
- **API and events:** Exam routes.
- **UI:** Learner annotation view.
- **Repo placement:** Results.
- **Dependencies:** ARE-174, ARE-476, ARE-660, ARE-242.
- **Acceptance:**
  - [ ] Release gating (handler test).
  - [ ] Read-state privacy (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic annotations render with correct bidi spans (ARE-033).

### ARE-662 Annotation reply channel

- **Parent / sub-features:** ARE-660.
- **What it does:** where the workspace enables it, learners reply once per annotation with a question; replies route to the grader with the annotation context.
- **Rules and edge cases:**
  1. The reply channel is a workspace setting, default off.
  2. One reply per annotation; further discussion routes to the workspace's stated channel, stated in the reply box.
  3. Replies carry the annotation context; graders see the annotation, the reply and the graded answer together.
  4. Replies are workspace records under conduct rules (ARE-634).
  5. Reply content never appears in analytics or exports beyond the learner's and workspace's own records.
- **Data:** Reply rows.
- **API and events:** Workspace routes; exam routes.
- **UI:** Reply composer.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-289, ARE-634, ARE-660, ARE-661.
- **Acceptance:**
  - [ ] One-reply enforcement (handler test).
  - [ ] Context bundling (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-663 Annotation tone and guidance

- **Parent / sub-features:** ARE-660.
- **What it does:** the grading surface offers annotation guidance: actionable, specific, kind; guidance is help content, never enforced filtering.
- **Rules and edge cases:**
  1. Guidance displays as a dismissible panel with examples in both locales.
  2. The app provides phrase starters per annotation type, workspace-editable.
  3. No content filtering runs on annotations; conduct issues route through reporting (ARE-634), stated.
  4. Guidance dismisses per grader per device.
  5. The guidance links from the annotation editor.
- **Data:** Dismissal flags, local.
- **API and events:** Exam routes.
- **UI:** Guidance panel.
- **Repo placement:** Grading surfaces.
- **Dependencies:** ARE-634, ARE-660, HLP-003.
- **Acceptance:**
  - [ ] No filtering (code review check).
  - [ ] Guidance rendering (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic guidance is native content.

### ARE-664 Annotation templates per rubric

- **Parent / sub-features:** ARE-660.
- **What it does:** rubrics (ARE-68-file) can carry annotation templates per criterion; graders insert and edit them freely.
- **Rules and edge cases:**
  1. Templates attach to rubric criteria; inserting a template never auto-applies the criterion score.
  2. Templates are workspace content, versioned with the rubric.
  3. Templates render in the annotation editor as insertable chips.
  4. Edited template text is grader content; the docs state templates are starting points.
  5. Template usage is not tracked per grader, stated (no surveillance of grading style).
- **Data:** Template rows on rubric criteria.
- **API and events:** Exam routes.
- **UI:** Template chips.
- **Repo placement:** Grading surfaces; exam editor.
- **Dependencies:** ARE-360, ARE-660, ARE-663.
- **Acceptance:**
  - [ ] No score coupling (unit test).
  - [ ] No usage tracking (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Templates localize per workspace locale.

### ARE-665 Annotation export and print

- **Parent / sub-features:** ARE-660.
- **What it does:** annotations include in result exports and print packages per the export's scope, with span notes rendering as referenced markers.
- **Rules and edge cases:**
  1. Print rendering uses numbered markers for span notes with a notes list, documented.
  2. Exports carry annotation language tags (ARE-480).
  3. Workspace exports include annotations only under the workspace's export policy (ARE-476 rules).
  4. The learner's own export always includes annotations on their work.
  5. Print layout follows the print package rules (69-file) in the workspace locale.
- **Data:** Export documents.
- **API and events:** Exam routes; export paths.
- **UI:** Export and print surfaces.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-476, ARE-480, ARE-660.
- **Acceptance:**
  - [ ] Marker rendering in print (visual check).
  - [ ] Policy scoping (unit test).
- **Test plan:** Visual; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic print layout follows ARE-037.
