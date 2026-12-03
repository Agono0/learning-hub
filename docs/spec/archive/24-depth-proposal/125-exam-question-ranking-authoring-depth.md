# 24.125 Exam question drag-order ranking authoring depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-858+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744, and the question type and grading rules.

### ARE-858 Ranking question model

- **Parent / sub-features:** The question type rules.
- **What it does:** ranking questions ask the learner to order a set of items; the model stores the items and the correct order, versioned with the question.
- **Rules and edge cases:**
  1. The author enters three to eight items and sets their correct order; the editor renders the order list in reading order (RTL-aware).
  2. The model supports one correct total order; partial-credit scoring handles near-correct arrangements (ARE-860).
  3. Item text follows the rich-text subset of other question types, including media thumbnails per the media rules.
  4. The model versions with the question (ARE-378); attempts keep their item set and order.
  5. The editor summary shows the item count and the correct order at a glance.
- **Data:** Ranking configs per question version.
- **API and events:** Exam routes.
- **UI:** Ranking editor.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Model validation (unit tests).
  - [ ] RTL rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order lists render RTL; item text handles Arabic per the input rules (FRM rules).

### ARE-859 Learner ranking interaction

- **Parent / sub-features:** ARE-858.
- **What it does:** the learner orders items by drag or by move controls; both paths produce the same arrangement and the interaction states for keyboard users.
- **Rules and edge cases:**
  1. Drag between positions or use move-up and move-down controls; both edit the same order, tested.
  2. Items render in a shuffled start order per attempt seed so the authored order never leaks (ARE-805 rules), tested.
  3. Keyboard path: focus an item, then move it with documented keys, tested.
  4. Position announcements name the new position (for example: position 2 of 6), tested.
  5. The interaction works identically on narrow screens, tested.
- **Data:** Attempt answers.
- **API and events:** Exam routes.
- **UI:** Ranking player control.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-805, ARE-858, KBD-001.
- **Acceptance:**
  - [ ] Path parity (UI tests).
  - [ ] Announcements (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Our design; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; drag direction natural in RTL.

### ARE-860 Ranking scoring rules

- **Parent / sub-features:** ARE-858.
- **What it does:** the author chooses scoring: all-or-nothing, or per-correct-position partial credit; the rule publishes on the info screen.
- **Rules and edge cases:**
  1. Choices: all-or-nothing, or one share per item in its correct position; default partial, documented.
  2. Partial scoring counts positions only, not pairwise order; the docs state the rule with an example.
  3. The scoring line publishes on the exam info screen and shows in review (ARE-744).
  4. The scoring choice versions with the question (ARE-378).
  5. Computation has unit tests including tie-free edge cases (duplicate text items are validated out at authoring).
- **Data:** Scoring config per question version.
- **API and events:** Exam routes.
- **UI:** Editor scoring panel.
- **Repo placement:** Exam editor; exam info; review.
- **Dependencies:** ARE-378, ARE-744, ARE-858.
- **Acceptance:**
  - [ ] Scoring computation (unit tests).
  - [ ] Published line (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scoring text localizes; numbers follow locale formats.

### ARE-861 Authoring validation and preview

- **Parent / sub-features:** ARE-858.
- **What it does:** the editor validates ranking questions before save and previews the exact learner interaction.
- **Rules and edge cases:**
  1. Validation blocks save on fewer than three items, duplicate item text or an unset correct order, tested.
  2. Validation warns when an item's text is long enough to harm the drag layout, tested.
  3. The preview runs the real player interaction (ARE-859) with the real scoring (ARE-860).
  4. Preview arrangements never persist, stated in the preview bar.
  5. Validation messages localize and name the offending items.
- **Data:** None (editor-time).
- **API and events:** Exam routes.
- **UI:** Editor validation; preview.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-419, ARE-858, ARE-859, ARE-860.
- **Acceptance:**
  - [ ] Block-save cases (unit tests).
  - [ ] Preview parity (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Validation messages ship in both locales.

### ARE-862 Ranking in review and stats

- **Parent / sub-features:** ARE-858.
- **What it does:** review shows the learner's order beside the correct order with per-position marks; teacher stats show per-position success rates.
- **Rules and edge cases:**
  1. Review renders both orders aligned so position errors read clearly, tested.
  2. Review never reveals the correct order when the exam hides answers, enforced.
  3. Teacher stats aggregate per-position success across the class with small-class honesty lines, documented.
  4. Stats compute from existing attempt rows; no new aggregate tables, documented.
  5. Family-shared results show the same review subject to the share's scope (ARE-694).
- **Data:** Existing attempt and stats rows.
- **API and events:** Exam routes.
- **UI:** Review; teacher stats.
- **Repo placement:** Review; teacher board.
- **Dependencies:** ARE-694, ARE-744, ARE-858.
- **Acceptance:**
  - [ ] Aligned rendering (UI test).
  - [ ] Hidden-answer enforcement (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Review renders RTL-correct; stats labels localize.

### ARE-863 Ranking import and exchange

- **Parent / sub-features:** ARE-858.
- **What it does:** the exchange format carries ranking items and their correct order; imports validate the item count and text uniqueness.
- **Rules and edge cases:**
  1. The exchange format records items, correct order and the scoring choice per question.
  2. Import validates item count bounds and duplicate text with clear messages, tested.
  3. Round-trip export then import preserves the question exactly, tested.
  4. Files without ranking data import nothing extra; no defaults are invented, tested.
  5. The format version notes the addition; migration number assigned at implementation.
- **Data:** Exchange format fields.
- **API and events:** Import/export routes.
- **UI:** Import report.
- **Repo placement:** Exam import; exam exchange.
- **Dependencies:** ARE-858, ARE-860.
- **Acceptance:**
  - [ ] Round-trip (unit test).
  - [ ] Validation (unit tests).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Import messages localize.
