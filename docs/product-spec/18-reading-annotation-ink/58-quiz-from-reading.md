# 18.58 Practice questions from reading

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover writing and taking practice questions linked to passages, with no outside question banks. Core reading is 18.4.

### QZP-001 Write a question on a passage

- **Parent / sub-features:** QZP-000 practice questions. Children QZP-002 to QZP-008.
- **What it does:** Users write a question linked to a passage anchor.
- **Rules and edge cases:**
  1. Types: short answer, choice, true or false.
  2. Anchor.
  3. Answer and explanation.
  4. Edit.
  5. Tags.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/practice/write.ts` (new), tests `packages/core/tests/write.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Question stores anchor.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QZP-002 Practice session

- **Parent / sub-features:** QZP-001.
- **What it does:** A session draws questions by course, tag or document.
- **Rules and edge cases:**
  1. Count limit.
  2. Order random or fixed.
  3. Reveal answer.
  4. Score local.
  5. Stop anytime.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/practice/session.ts` (new), tests `packages/core/tests/session.test.ts` (new)
- **Dependencies:** QZP-001
- **Acceptance:**
  - [ ] Score computed.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QZP-003 Multiple choice editing

- **Parent / sub-features:** QZP-001.
- **What it does:** Choices are added and shuffled with one correct answer.
- **Rules and edge cases:**
  1. Min 2 choices.
  2. Shuffle.
  3. Keyboard edit.
  4. Validation.
  5. Arabic RTL choices.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/practice/mcq.ts` (new), tests `packages/core/tests/mcq.test.ts` (new)
- **Dependencies:** QZP-001
- **Acceptance:**
  - [ ] Validation blocks no answer.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QZP-004 Link back to the passage after answer

- **Parent / sub-features:** QZP-001.
- **What it does:** After an answer the passage is shown with context.
- **Rules and edge cases:**
  1. Jump button.
  2. Highlight.
  3. Return.
  4. Moved anchor message.
  5. Offline.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/practice/context.ts` (new), tests `packages/core/tests/context.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Jump works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QZP-005 Timed practice option

- **Parent / sub-features:** QZP-001.
- **What it does:** Optional timer with extended time setting.
- **Rules and edge cases:**
  1. Multiplier from TMP.
  2. Pause in practice.
  3. Not default.
  4. Shown in text.
  5. Result.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/practice/timed.ts` (new), tests `packages/core/tests/timed.test.ts` (new)
- **Dependencies:** TMP-006
- **Acceptance:**
  - [ ] Multiplier applied.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QZP-006 Question sets import and export

- **Parent / sub-features:** QZP-001.
- **What it does:** Sets move as csv or markdown.
- **Rules and edge cases:**
  1. Format spec.
  2. Validation.
  3. Errors.
  4. Round trip.
  5. No paid bank.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/practice/io.ts` (new), tests `packages/core/tests/io.test.ts` (new)
- **Dependencies:** SPT-003
- **Acceptance:**
  - [ ] Round trip.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QZP-007 Practice history

- **Parent / sub-features:** QZP-001.
- **What it does:** History of attempts per question with plain stats.
- **Rules and edge cases:**
  1. Local.
  2. Delete.
  3. Per set.
  4. No ranking.
  5. Export.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/practice/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** QZP-002
- **Acceptance:**
  - [ ] Stats correct.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QZP-008 Link to recall decks

- **Parent / sub-features:** QZP-001.
- **What it does:** A question can also become a review card.
- **Rules and edge cases:**
  1. Use RCV rules.
  2. Avoid duplicates.
  3. Link both ways.
  4. Undo.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/practice/recall.ts` (new), tests `packages/core/tests/recall.test.ts` (new)
- **Dependencies:** RCV-001
- **Acceptance:**
  - [ ] No duplicate cards.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
