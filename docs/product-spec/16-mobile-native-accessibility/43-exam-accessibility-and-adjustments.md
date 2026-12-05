# 16.43 Exam accessibility and adjustments

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover extra time, accessible exam players, breaks, alternative formats, privacy, offline exams, practice and results. The exam content itself belongs to the exams spec.

### EXA-001 Extra time and adjustments model

- **Parent / sub-features:** EXA-000 exam accessibility. Children EXA-002 to EXA-008.
- **What it does:** Exam sessions support per learner time extensions and adjustments set by the owner, shown to the learner as plain facts.
- **Rules and edge cases:**
  1. An adjustment has type, value and the person who set it.
  2. Types: extra time percent, rest breaks, larger text, screen reader allowed.
  3. The learner sees what applies before starting.
  4. Adjustments never show to other learners.
  5. Time extension changes the timer end, not the question set.
  6. Changes after start are logged with time and name.
- **Data:** `exam_adjustments`, migration `078` (placeholder).
- **API and events:** `PUT /api/exams/:id/adjustments/:learner`; event `exam.adjusted`.
- **UI:** an adjustments panel and a start summary.
- **Repo placement:** `packages/core/src/exams/adjustments.ts` (new), tests `packages/core/tests/adjustments.test.ts` (new)
- **Dependencies:** SWC-006, TMR-001
- **Acceptance:**
  - [ ] Four types exist.
  - [ ] Learner sees them before start.
  - [ ] Not visible to others.
  - [ ] Changes are logged.
- **Test plan:** unit and a manual run.
- **Sources:** exams spec not read in full (unverified); owner role names follow permissions code `packages/core/src/permissions/index.ts` (verified exists).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXA-002 Screen reader and keyboard exam mode

- **Parent / sub-features:** EXA-001.
- **What it does:** An exam player works with screen readers and keyboard only, with every question type reachable.
- **Rules and edge cases:**
  1. All question types have a keyboard path.
  2. Timer announces on a fixed schedule only (5 minute steps, proposal).
  3. Answers save on change with a polite announcement.
  4. Skip and flag are keyboard actions.
  5. Review list is a real list.
  6. Mode never changes the content of questions.
- **Data:** none.
- **API and events:** none.
- **UI:** an exam player.
- **Repo placement:** `packages/core/src/exams/a11y-player.ts` (new), tests `packages/core/tests/a11y-player.test.ts` (new)
- **Dependencies:** VCT-005, SWC-001
- **Acceptance:**
  - [ ] All types reachable.
  - [ ] Sparse timer announces.
  - [ ] Autosave announced.
  - [ ] Flag by keyboard.
- **Test plan:** manual with a screen reader (unverified until run).
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXA-003 Breaks and pauses

- **Parent / sub-features:** EXA-001.
- **What it does:** Approved rest breaks pause the timer and hide questions, with the pause logged.
- **Rules and edge cases:**
  1. Break count and length come from the adjustment.
  2. Questions are hidden during a break.
  3. Resume restores the question and answer state.
  4. Break use is logged.
  5. A break cannot be used to leave the exam rules unnoticed (the owner sees the log).
  6. Offline breaks sync later.
- **Data:** break rows.
- **API and events:** event `exam.break`.
- **UI:** a break button.
- **Repo placement:** `packages/core/src/exams/breaks.ts` (new), tests `packages/core/tests/breaks.test.ts` (new)
- **Dependencies:** EXA-001
- **Acceptance:**
  - [ ] Timer pauses.
  - [ ] Questions hidden.
  - [ ] State restored.
  - [ ] Logged.
- **Test plan:** unit with fake clock.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXA-004 Alternative formats for questions

- **Parent / sub-features:** EXA-001.
- **What it does:** Questions can have text alternatives for images and diagrams, and large print mode.
- **Rules and edge cases:**
  1. Alt text required for image questions at publish.
  2. Large print is a layout, not a different test.
  3. Math has spoken text (VCT-008).
  4. Audio items have transcripts where allowed by the owner.
  5. Missing alt blocks publish with a list.
  6. Changes after publish are versioned.
- **Data:** question fields.
- **API and events:** none.
- **UI:** a publish check.
- **Repo placement:** `packages/core/src/exams/alt-formats.ts` (new), tests `packages/core/tests/alt-formats.test.ts` (new)
- **Dependencies:** VCT-008, MAG-002
- **Acceptance:**
  - [ ] Alt required.
  - [ ] Large print layout.
  - [ ] Publish check.
  - [ ] Versioned.
- **Test plan:** unit.
- **Sources:** exams spec publish flow not read (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXA-005 Privacy of adjustment data

- **Parent / sub-features:** EXA-001.
- **What it does:** Adjustment data is limited to need to know, kept out of exports by default and deleted with the learner record.
- **Rules and edge cases:**
  1. Only owners and the learner see it.
  2. Exports exclude adjustments by default.
  3. Logs store ids, not reasons.
  4. Reasons are never stored.
  5. Delete with the learner record.
  6. A test checks other learners and reports.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/exams/adjust-privacy.ts` (new), tests `packages/core/tests/adjust-privacy.test.ts` (new)
- **Dependencies:** CLN-006
- **Acceptance:**
  - [ ] Need to know.
  - [ ] Export excludes.
  - [ ] No reasons stored.
  - [ ] Leak test.
- **Test plan:** unit.
- **Sources:** legal wording not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXA-006 Offline exams and connectivity loss

- **Parent / sub-features:** EXA-001.
- **What it does:** A started exam survives connection loss with local answers and a clear status.
- **Rules and edge cases:**
  1. Questions needed are cached at start.
  2. Answers save locally first.
  3. Status shows offline in text.
  4. Submit waits and retries.
  5. Time is kept by the device clock with server check at sync (rule stated).
  6. Owner sees late sync marks.
- **Data:** local state.
- **API and events:** event `exam.offline`.
- **UI:** a status chip.
- **Repo placement:** `packages/core/src/exams/offline.ts` (new), tests `packages/core/tests/offline.test.ts` (new)
- **Dependencies:** ONM-001, ONM-006
- **Acceptance:**
  - [ ] Cached.
  - [ ] Local first.
  - [ ] Retry.
  - [ ] Late marks.
- **Test plan:** offline test.
- **Sources:** device clock rule needs owner policy (open).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXA-007 Practice mode for adjustments

- **Parent / sub-features:** EXA-001.
- **What it does:** Learners can try the exam player with their adjustments on a sample before the real exam.
- **Rules and edge cases:**
  1. Sample has three questions of different types.
  2. Adjustments apply as in the real exam.
  3. Nothing is recorded as a result.
  4. Available any time before the exam.
  5. Learner can exit at will.
  6. Both languages.
- **Data:** sample content.
- **API and events:** none.
- **UI:** a practice link.
- **Repo placement:** `packages/core/src/exams/practice.ts` (new), tests `packages/core/tests/practice.test.ts` (new)
- **Dependencies:** EXA-001
- **Acceptance:**
  - [ ] Sample types.
  - [ ] Adjustments apply.
  - [ ] No result recorded.
  - [ ] Both languages.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** sample content exists in Arabic.

### EXA-008 Accessible results and feedback

- **Parent / sub-features:** EXA-001.
- **What it does:** Results pages are accessible and do not use color alone for pass or fail.
- **Rules and edge cases:**
  1. Text states the outcome.
  2. Charts have table views.
  3. Feedback text is plain.
  4. Print and export keep structure.
  5. No countdown pressure language.
  6. Review of answers is keyboard friendly.
- **Data:** none.
- **API and events:** none.
- **UI:** a results page.
- **Repo placement:** `packages/core/src/exams/results-a11y.ts` (new), tests `packages/core/tests/results-a11y.test.ts` (new)
- **Dependencies:** VCT-008, LBL-005
- **Acceptance:**
  - [ ] Text outcome.
  - [ ] Table views.
  - [ ] Plain feedback.
  - [ ] Keyboard review.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
