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
- **What it does:** Named tests for packet ordering, search scope, updates and export with fixed documents and expected orders.
- **Rules and edge cases:**
  1. Fixture: a packet of 4 documents D1 to D4 with order [D2, D1, D4, D3].
  2. Order: moving D3 to position 1 gives [D3, D2, D1, D4]; a move to position 9 clamps to the end; the order is stored as explicit positions 1 to 4 with no gaps.
  3. Search scope: searching 'entropy' inside the packet returns only hits from its 4 documents; a hit in a fifth document outside the packet is not returned.
  4. Update: replacing D1 with a new version keeps its position and its annotations by anchor; an annotation whose anchor text is gone is listed under 'Needs review' with a count.
  5. Remove: removing D4 renumbers to [D3, D2, D1] and leaves D4 on the shelf.
  6. Export: the packet exports a table of contents with 4 lines in packet order and page counts.
  7. Arabic: a packet title in Arabic sorts and exports unchanged.
- **Data:** Fixtures: 5 documents, 1 packet of 4, 6 annotations (2 with changed anchors).
- **API and events:** Functions under test: `reorderPacket`, `searchPacket`, `replaceDocument`, `removeFromPacket`, `exportToc`.
- **UI:** Render test: the packet list announces 'document 2 of 4' and Move up and Move down work by keyboard.
- **Repo placement:** `packages/core/src/packets/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** PKT-001
- **Acceptance:**
  - [ ] The order after each move equals the listed array.
  - [ ] Search hits only come from packet documents.
  - [ ] 2 annotations are listed under Needs review after the update.
  - [ ] Remove keeps D4 on the shelf.
  - [ ] The table of contents has 4 lines in order.
- **Test plan:** Vitest `packages/core/tests/packets.test.ts`: `move_d3_to_first`, `move_past_end_clamps`, `positions_have_no_gaps`, `search_limited_to_packet`, `replace_keeps_position_and_flags_2`, `remove_renumbers_keeps_on_shelf`, `toc_in_packet_order`, `arabic_title_unchanged`.
- **Sources:** our design
- **Baseline:** `[ ]` packet functions do not exist; anchoring model is in `packages/core/src/anchored` (directory present, partly read).
- **Arabic and RTL:** no direction-specific behavior.
