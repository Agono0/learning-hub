# 24.68 Oral rubric calibration depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-516+). Anchors: oral exams ARE-094, grading ARE-360, rubric library ARE-440, co-teachers ARE-367.

### ARE-516 Calibration session setup

- **Parent / sub-features:** ARE-094.
- **What it does:** co-teachers calibrate oral grading by scoring the same sample recordings against a rubric before live grading.
- **Rules and edge cases:**
  1. The workspace owner creates a calibration session with sample recordings and the rubric version pinned.
  2. Samples come from past attempts only with the learner's recorded consent where the workspace policy requires it, stated.
  3. Sessions define their participant set from workspace co-teachers (ARE-367).
  4. The session states its purpose (alignment, not evaluation of teachers) in its copy.
  5. Sessions run offline once samples sync (ARE-055 pack rules).
- **Data:** Calibration session rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Calibration setup.
- **Repo placement:** Workspaces; grading.
- **Dependencies:** ARE-094, ARE-360, ARE-367, ARE-440.
- **Acceptance:**
  - [ ] Rubric version pinned (unit test).
  - [ ] Offline run (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-517 Blind scoring round

- **Parent / sub-features:** ARE-516.
- **What it does:** participants score samples blind (no others' scores visible) and submit; the session locks scores per participant on submit.
- **Rules and edge cases:**
  1. Blind state is enforced: no score visibility until all submit or the owner closes the round.
  2. Score edits after submit are impossible; a new round covers changes, stated.
  3. Participants see their own in-progress scores only.
  4. The interface shows the rubric's descriptors beside the recording controls (ARE-444 player).
  5. Partial rounds close with a stated participant set.
- **Data:** Round rows with per-participant scores.
- **API and events:** Exam routes.
- **UI:** Blind scoring UI.
- **Repo placement:** Workspaces; grading.
- **Dependencies:** ARE-444, ARE-516.
- **Acceptance:**
  - [ ] Blindness enforced (handler test).
  - [ ] No post-submit edits (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-518 Variance review

- **Parent / sub-features:** ARE-517.
- **What it does:** after the round, the session shows per-sample score spreads and descriptor-level disagreement, driving discussion.
- **Rules and edge cases:**
  1. Spreads render per rubric descriptor with the exact scores listed per participant.
  2. The view highlights descriptors with the widest variance first.
  3. Discussion notes attach per sample in plain text (ARE-274 pattern).
  4. The view never ranks teachers; copy frames variance as calibration signal.
  5. The outcome (agreed descriptor interpretations) records as session notes.
- **Data:** Computed from round rows; note rows.
- **API and events:** Exam routes.
- **UI:** Variance view.
- **Repo placement:** Workspaces; grading.
- **Dependencies:** ARE-274, ARE-517.
- **Acceptance:**
  - [ ] Spread math correct (unit test).
  - [ ] No ranking framing (copy review).
- **Test plan:** Unit; copy review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-519 Rubric refinement from calibration

- **Parent / sub-features:** ARE-518.
- **What it does:** calibration outcomes feed rubric edits: descriptor clarifications fork the rubric version with the session referenced.
- **Rules and edge cases:**
  1. Rubric edits follow ARE-177 fork rules; in-use exams keep their pinned version.
  2. The edit screen links the calibration session's notes as context.
  3. Changes list what clarified, per descriptor, in the version note.
  4. The refined rubric offers re-calibration scheduling, not required.
  5. The rubric library (ARE-440) shows calibration references per version.
- **Data:** Rubric versions with session refs.
- **API and events:** Exam routes; workspace routes.
- **UI:** Rubric edit flow.
- **Repo placement:** Workspaces; grading.
- **Dependencies:** ARE-177, ARE-440, ARE-518.
- **Acceptance:**
  - [ ] Fork rules honored (unit test).
  - [ ] Session link present (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-520 Live-grading consistency aids

- **Parent / sub-features:** ARE-516.
- **What it does:** during live oral grading, calibrated anchors (agreed example scores per descriptor) show beside the grading controls.
- **Rules and edge cases:**
  1. Anchors come from calibration sessions; without one, the rubric descriptors alone show, stated.
  2. Anchors are reference, not constraints; graders score freely.
  3. The display states the calibration session and rubric version.
  4. Per-descriptor quick entry keeps grading within the session timer rules (ARE-450).
  5. The grader's own calibration variance never displays during live grading.
- **Data:** Anchor refs from session rows.
- **API and events:** Exam routes.
- **UI:** Grading aids.
- **Repo placement:** Grading; workspaces.
- **Dependencies:** ARE-360, ARE-450, ARE-516, ARE-518.
- **Acceptance:**
  - [ ] Anchors render (UI test).
  - [ ] No grader variance shown (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-521 Calibration records

- **Parent / sub-features:** ARE-516.
- **What it does:** sessions keep records: participants, samples, rounds, variances and outcomes, retained per workspace retention (ARE-479).
- **Rules and edge cases:**
  1. Records export with the workspace export (ARE-370).
  2. Sample recordings in records follow evidence retention rules (ARE-472).
  3. Records are teacher-scope (ARE-289); learners never see calibration data.
  4. The audit trail (ARE-170) logs session creation and completion.
  5. Records state they document process, not teacher evaluation.
- **Data:** Session record rows.
- **API and events:** Workspace routes.
- **UI:** Calibration records.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-289, ARE-370, ARE-472, ARE-516.
- **Acceptance:**
  - [ ] Export inclusion (unit test).
  - [ ] Scope enforced (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
