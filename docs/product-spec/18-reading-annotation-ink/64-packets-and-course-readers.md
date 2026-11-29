# 18.64 Course packets

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover course packets: sets of documents read together with shared structure. Core reading is 18.4.

### PKT-001 Packet as a set
- **Parent / sub-features:** PKT-000 packets. Children PKT-002 to PKT-008.
- **What it does:** A packet groups documents with an order, title and course.
- **Rules and edge cases:**
  1. Add and remove.
  2. Order.
  3. Course link.
  4. Cover note.
  5. Local.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/packets/set.ts` (new), tests `packages/core/tests/set.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Order kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PKT-002 Packet table of contents
- **Parent / sub-features:** PKT-001.
- **What it does:** A combined contents view across documents.
- **Rules and edge cases:**
  1. Document then headings.
  2. Collapsible.
  3. Jump.
  4. Progress.
  5. Keyboard tree.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/packets/toc.ts` (new), tests `packages/core/tests/toc.test.ts` (new)
- **Dependencies:** OTL-002
- **Acceptance:**
  - [ ] Jump works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PKT-003 Packet search
- **Parent / sub-features:** PKT-001.
- **What it does:** Search across all documents of a packet.
- **Rules and edge cases:**
  1. Scope selector.
  2. Results grouped.
  3. Highlights.
  4. Arabic.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/packets/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** PKT-001
- **Acceptance:**
  - [ ] Results grouped.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PKT-004 Packet annotations view
- **Parent / sub-features:** PKT-001.
- **What it does:** All annotations across the packet in order.
- **Rules and edge cases:**
  1. Group by document.
  2. Filter.
  3. Export.
  4. Jump.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/packets/annotations.ts` (new), tests `packages/core/tests/annotations.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Grouped.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PKT-005 Packet export
- **Parent / sub-features:** PKT-001.
- **What it does:** Export packet as a folder or combined PDF.
- **Rules and edge cases:**
  1. Order.
  2. Bookmarks.
  3. Annotations option.
  4. Size warning.
  5. Progress.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/packets/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** PKT-001
- **Acceptance:**
  - [ ] Bookmarks present.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PKT-006 Packet updates
- **Parent / sub-features:** PKT-001.
- **What it does:** Replace a document in a packet and keep anchors where possible.
- **Rules and edge cases:**
  1. Re anchor report.
  2. Orphans.
  3. Undo.
  4. Keep old copy.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/packets/update.ts` (new), tests `packages/core/tests/update.test.ts` (new)
- **Dependencies:** STB-003
- **Acceptance:**
  - [ ] Report shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PKT-007 Packet progress
- **Parent / sub-features:** PKT-001.
- **What it does:** Progress over the whole packet in text and bar.
- **Rules and edge cases:**
  1. By pages.
  2. Time estimate.
  3. Hide.
  4. Reset.
  5. Sync.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/packets/progress.ts` (new), tests `packages/core/tests/progress.test.ts` (new)
- **Dependencies:** PRG-001
- **Acceptance:**
  - [ ] Pages sum right.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PKT-008 Packet tests
- **Parent / sub-features:** PKT-001.
- **What it does:** Tests for ordering, search and update.
- **Rules and edge cases:**
  1. Order.
  2. Search scope.
  3. Update.
  4. Export.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/packets/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** PKT-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
