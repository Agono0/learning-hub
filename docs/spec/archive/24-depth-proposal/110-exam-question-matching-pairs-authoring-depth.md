# 24.110 Exam question matching-pairs authoring depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-768+). Anchors: question types ARE-247, editor ARE-419, grading ARE-360, review ARE-744.

### ARE-768 Matching-pairs definition model

- **Parent / sub-features:** ARE-247.
- **What it does:** matching-pairs questions define two columns of items and the correct links between them; the model supports one-to-one links only and says so.
- **Rules and edge cases:**
  1. The author enters left items, right items and the correct links; the editor renders the pair grid in reading order (RTL-aware).
  2. One-to-one only: each left item links exactly one right item; the docs state many-to-one belongs in multiple questions.
  3. Right-column count may exceed left-column count (distractors); unused right items mark as distractors explicitly.
  4. The model versions with the question (ARE-378); attempts in flight keep their pairs.
  5. Item text follows the rich-text subset of other question types (ARE-419), including media thumbnails per ARE-664.
- **Data:** Pair configs per question version.
- **API and events:** Exam routes.
- **UI:** Matching editor.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-247, ARE-378, ARE-419, ARE-664.
- **Acceptance:**
  - [ ] Model validation (unit tests).
  - [ ] RTL grid rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns order right-to-left in Arabic; drag direction natural.

### ARE-769 Learner matching interaction

- **Parent / sub-features:** ARE-768.
- **What it does:** the learner links pairs by drag or tap-tap selection; both gestures work identically and the interaction states for keyboard users.
- **Rules and edge cases:**
  1. Drag between columns or tap one item then its match; both produce the same link, tested.
  2. A set link can be changed until the question submits; changing replaces the old link, never stacks.
  3. Keyboard interaction: focus an item, activate, focus the target, activate to link (KBD rules).
  4. The interaction announces link state changes to assistive tech, tested.
  5. On narrow screens the columns stack vertically with the same linking logic, documented.
- **Data:** Attempt answers.
- **API and events:** Exam routes.
- **UI:** Matching player control.
- **Repo placement:** Exam player.
- **Dependencies:** ACC-002, ARE-768, KBD-001.
- **Acceptance:**
  - [ ] Gesture parity (UI test).
  - [ ] Keyboard path (UI test).
- **Test plan:** UI.
- **Sources:** Our design; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL drag path verified; announcements localize.

### ARE-770 Matching scoring and partial credit

- **Parent / sub-features:** ARE-768.
- **What it does:** matching questions score per correct link with a published rule; all-or-nothing is an author choice, shown before the exam.
- **Rules and edge cases:**
  1. Scoring choice: per-link partial credit (equal shares) or all-or-nothing; default per-link.
  2. Distractors carry no penalty; wrong links score zero, never negative, stated.
  3. The scoring line publishes on the exam info screen and in review (ARE-744).
  4. The scoring choice versions with the question (ARE-378).
  5. Score computation has unit tests including distractor cases.
- **Data:** Scoring config per question version.
- **API and events:** Exam routes.
- **UI:** Editor scoring panel; info screen.
- **Repo placement:** Exam editor; exam info; review.
- **Dependencies:** ARE-360, ARE-378, ARE-744, ARE-768.
- **Acceptance:**
  - [ ] Scoring computation (unit tests).
  - [ ] Published line (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scoring statements localize; numbers follow locale formats.

### ARE-771 Authoring validation and preview

- **Parent / sub-features:** ARE-419.
- **What it does:** the editor validates matching questions before save and previews the exact learner interaction.
- **Rules and edge cases:**
  1. Validation blocks save when any left item lacks a link, when duplicate item texts would confuse, or when fewer than two pairs exist.
  2. Validation warns when distractors duplicate a correct right item's text.
  3. The preview runs the real player interaction (ARE-769) with the real scoring (ARE-770).
  4. Preview answers never persist; stated in the preview bar.
  5. Validation messages localize and name the offending items.
- **Data:** None (editor-time).
- **API and events:** Exam routes.
- **UI:** Editor validation; preview pane.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-419, ARE-768, ARE-769, ARE-770.
- **Acceptance:**
  - [ ] Block-save cases (unit tests).
  - [ ] Preview parity (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Validation messages ship in both locales.

### ARE-772 Shuffle and fairness

- **Parent / sub-features:** ARE-768.
- **What it does:** the right column shuffles per attempt by default so memorized positions do not help; the shuffle rule publishes.
- **Rules and edge cases:**
  1. Default: right column order shuffles per attempt; the author can fix the order, stated on the question.
  2. The left column keeps authored order unless the author chooses to shuffle both, documented.
  3. Shuffle uses the attempt's seed so review shows the same arrangement the learner saw (ARE-744).
  4. The shuffle setting shows on the exam info screen under the question-policy line.
  5. The setting versions with the question (ARE-378).
- **Data:** Shuffle config; attempt seed.
- **API and events:** Exam routes.
- **UI:** Player; info screen.
- **Repo placement:** Exam editor; exam player; review.
- **Dependencies:** ARE-378, ARE-744, ARE-768.
- **Acceptance:**
  - [ ] Seed-stable review (unit test).
  - [ ] Shuffle behavior (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shuffle is direction-neutral; order display follows RTL.

### ARE-773 Matching results in review and stats

- **Parent / sub-features:** ARE-744.
- **What it does:** review shows each left item with the learner's link and the correct link; per-link stats aggregate for teachers.
- **Rules and edge cases:**
  1. Review renders the pair grid as the learner saw it, with per-link correctness and correct links where the exam allows showing them.
  2. Teacher stats show per-link success rates across the class (ARE-585); individual rows stay on the learner's own result.
  3. Review never reveals correct links when the exam hides answers, enforced.
  4. Per-link stats compute from existing attempt rows; no new aggregate tables, documented.
  5. Family-shared results (ARE-694) show the same review subject to the share's scope.
- **Data:** Existing attempt and stats rows.
- **API and events:** Exam routes.
- **UI:** Review surface; teacher stats.
- **Repo placement:** Review; teacher board.
- **Dependencies:** ARE-585, ARE-694, ARE-744, ARE-768.
- **Acceptance:**
  - [ ] Hidden-answer enforcement (unit test).
  - [ ] Per-link aggregation (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Review grid renders RTL-correct; stats labels localize.
