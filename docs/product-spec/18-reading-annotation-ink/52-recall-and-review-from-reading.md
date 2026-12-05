# 18.52 Recall from reading

**Status:** reachable - `packages/core/src/reading.ts` exists and the import graph reaches it; `packages/core/tests/reading-extractor.test.ts` imports it; not driven in a browser.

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
- **What it does:** Tests pin the highlight review rules that already exist in code: which highlights resurface, how strength changes and how decay works, so the spec rules cannot drift.
- **Rules and edge cases:**
  1. Discarded highlights (`triaged === 2`) never resurface.
  2. A never reviewed highlight gets decay factor 0.5 plus a flat 0.5 bonus, so it sorts to the top; weight is clamped to 0 to 1.
  3. A reviewed highlight's weight is `strength * exp(-days * ln2 / 14) * triageFactor`, half life 14 days (`RESURFACE_HALF_LIFE_DAYS`).
  4. A kept highlight has triage factor 1.25; a new one has 1.
  5. Ties sort by lower id first.
  6. `triageUpdate` keep: strength + 0.15 capped at 1, triaged 1. Discard: strength * 0.25, triaged 2. `resurfaceSeen`: strength + 0.05 capped at 1, triage unchanged.
  7. The default limit is 10.
- **Data:** `HighlightRow {id, sourceId, text, strength 0..1, lastReviewedAt, triaged 0|1|2}` (verified type).
- **API and events:** `resurfaceHighlights(highlights, today, limit)`, `triageUpdate(h, action, today)`, `resurfaceSeen(h, today)` (verified).
- **UI:** none, tests.
- **Repo placement:** `resurfaceHighlights`, `resurfaceSeen` and `RESURFACE_HALF_LIFE_DAYS` in `packages/core/src/reading.ts`, with `packages/db/src/repos/reading.ts`.
- **Dependencies:** RCV-001
- **Acceptance:**
  - [ ] With strength 0.8 reviewed 14 days ago and triaged 0, weight is about 0.4.
  - [ ] The same highlight kept (triaged 1) has weight about 0.5.
  - [ ] Strength 0.9 kept again goes to 1.0, not 1.05.
  - [ ] Strength 0.4 discarded becomes 0.1.
  - [ ] Two equal weights return the lower id first.
- **Test plan:** Existing tests: 'excludes discarded highlights', 'prioritizes unreviewed highlights', 'applies 1.25x triage boost to kept highlights', 'increases strength and marks triaged=1 on keep', 'collapses strength and marks triaged=2 on discard', 'applies passive bump on resurfaceSeen...' (verified in `packages/core/tests/reading.test.ts`). New: `half_life_14_days_halves_weight`, `strength_cap_at_1_on_keep`, `tie_breaks_by_id`, `limit_default_10`, `future_lastReviewedAt_treated_as_zero_days`.
- **Sources:** our design
- **Baseline:** `[x]` the functions and six tests exist (`packages/core/src/reading.ts`, `packages/core/tests/reading.test.ts`, verified). The four new cases are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
