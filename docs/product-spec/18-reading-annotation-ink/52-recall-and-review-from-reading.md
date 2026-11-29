# 18.52 Recall from reading

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover turning highlights into review items with plain, original tools. Core reading is 18.4.

### RCV-001 Highlight to review item
- **Parent / sub-features:** RCV-000 recall. Children RCV-002 to RCV-008.
- **What it does:** A highlight can become a question and answer card in a local deck.
- **Rules and edge cases:**
  1. Manual edit step.
  2. Anchor kept.
  3. Deck choice.
  4. Own scheduling rules, no third party product features.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/recall/card.ts` (new), tests `packages/core/tests/card.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Card links to anchor.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RCV-002 Cloze from selection
- **Parent / sub-features:** RCV-001.
- **What it does:** A selection can become a fill in the blank card.
- **Rules and edge cases:**
  1. Pick words.
  2. Preview.
  3. Multiple blanks.
  4. Both scripts.
  5. Edit later.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/recall/cloze.ts` (new), tests `packages/core/tests/cloze.test.ts` (new)
- **Dependencies:** RCV-001
- **Acceptance:**
  - [ ] Preview shows blanks.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RCV-003 Review scheduling rule
- **Parent / sub-features:** RCV-001.
- **What it does:** A simple spaced rule schedules reviews, documented in the spec.
- **Rules and edge cases:**
  1. Intervals 1, 3, 7, 21 days (proposal).
  2. Fail resets one step.
  3. Daily cap.
  4. Editable.
  5. Local only.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/recall/schedule.ts` (new), tests `packages/core/tests/schedule.test.ts` (new)
- **Dependencies:** RCV-001
- **Acceptance:**
  - [ ] Intervals follow rule.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RCV-004 Review session screen
- **Parent / sub-features:** RCV-001.
- **What it does:** A calm session shows one card, reveal, and grade buttons.
- **Rules and edge cases:**
  1. Keyboard keys.
  2. Reveal then grade.
  3. Progress text.
  4. Undo last.
  5. Stop anytime.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/recall/session.ts` (new), tests `packages/core/tests/session.test.ts` (new)
- **Dependencies:** RCV-003
- **Acceptance:**
  - [ ] Keys grade.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RCV-005 Review from the document
- **Parent / sub-features:** RCV-001.
- **What it does:** From a card, jump to the source passage.
- **Rules and edge cases:**
  1. Link to anchor.
  2. Back to review.
  3. Moved anchor message.
  4. Highlight shown.
  5. Offline.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/recall/source.ts` (new), tests `packages/core/tests/source.test.ts` (new)
- **Dependencies:** RCV-001
- **Acceptance:**
  - [ ] Jump works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RCV-006 Review stats
- **Parent / sub-features:** RCV-001.
- **What it does:** Plain stats on reviews done and due.
- **Rules and edge cases:**
  1. Counts.
  2. No streak.
  3. Local.
  4. Export.
  5. Hide option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/recall/stats.ts` (new), tests `packages/core/tests/stats.test.ts` (new)
- **Dependencies:** RCV-003
- **Acceptance:**
  - [ ] Counts correct.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RCV-007 Deck export and import
- **Parent / sub-features:** RCV-001.
- **What it does:** Decks export as csv and import from csv.
- **Rules and edge cases:**
  1. Fields mapped.
  2. Media references.
  3. Round trip.
  4. Errors listed.
  5. Open format only.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/recall/deck.ts` (new), tests `packages/core/tests/deck.test.ts` (new)
- **Dependencies:** SPT-003
- **Acceptance:**
  - [ ] Round trip works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RCV-008 Recall tests
- **Parent / sub-features:** RCV-001.
- **What it does:** Tests for scheduling and card links.
- **Rules and edge cases:**
  1. Schedule cases.
  2. Anchor cases.
  3. Import cases.
  4. A11y.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/recall/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** RCV-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
