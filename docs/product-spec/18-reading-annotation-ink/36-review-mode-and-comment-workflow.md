# 18.36 Review mode and comment workflow

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover review mode, pins, reviewers, statuses, summaries, version comparison and due dates. Annotation review is 18.22.

### CMT-001 Review mode for PDFs

- **Parent / sub-features:** CMT-000 review mode. Children CMT-002 to CMT-008.
- **What it does:** A review mode limits tools to comments, highlights and stamps so a document can be marked without editing.
- **Rules and edge cases:**
  1. Mode shows in the toolbar by name.
  2. Allowed: comment, highlight, stamp, ink.
  3. No text edit is offered.
  4. Original is never changed.
  5. Comments list per ARV-001.
  6. Mode is per document.
- **Data:** mode flag.
- **API and events:** none.
- **UI:** a mode toggle.
- **Repo placement:** `packages/core/src/reading/review-mode.ts` (new), tests `packages/core/tests/review-mode.test.ts` (new)
- **Dependencies:** ARV-001, TRK-005
- **Acceptance:**
  - [ ] Limited tools.
  - [ ] Original unchanged.
  - [ ] List works.
  - [ ] Per document.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMT-002 Comment pins on pages

- **Parent / sub-features:** CMT-001.
- **What it does:** A comment pin anchors a note at a point or region on a page.
- **Rules and edge cases:**
  1. Pin has a number.
  2. Number appears in the list.
  3. Pins move by keyboard.
  4. Pin hides by layer.
  5. Region comments for areas.
  6. Export shows numbered pins.
- **Data:** anchor.
- **API and events:** event `reading.comment_pin`.
- **UI:** a pin tool.
- **Repo placement:** `packages/core/src/reading/pins.ts` (new), tests `packages/core/tests/pins.test.ts` (new)
- **Dependencies:** ANN-001, LYR-005
- **Acceptance:**
  - [ ] Numbered.
  - [ ] Keyboard move.
  - [ ] Layer hide.
  - [ ] Export numbers.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMT-003 Reviewer identity and colors

- **Parent / sub-features:** CMT-001.
- **What it does:** Each reviewer in a shared review has a name and a text label with a color.
- **Rules and edge cases:**
  1. Name from account display name.
  2. Color has a name label.
  3. Unnamed guests are not allowed.
  4. Changing a name updates future marks only.
  5. Export keeps names.
  6. Private reviews skip names.
- **Data:** reviewer field.
- **API and events:** none.
- **UI:** a reviewer chip.
- **Repo placement:** `packages/core/src/reading/reviewers.ts` (new), tests `packages/core/tests/reviewers.test.ts` (new)
- **Dependencies:** ARV-005
- **Acceptance:**
  - [ ] Names shown.
  - [ ] Color labeled.
  - [ ] No guests.
  - [ ] Export names.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMT-004 Review status per comment

- **Parent / sub-features:** CMT-001.
- **What it does:** Comments have a status: open, accepted, rejected, done.
- **Rules and edge cases:**
  1. Four statuses.
  2. Filter by status.
  3. Status change is logged with name and time.
  4. Reopen allowed.
  5. Counts per status.
  6. Export keeps status.
- **Data:** status.
- **API and events:** none.
- **UI:** a status menu.
- **Repo placement:** `packages/core/src/reading/review-status.ts` (new), tests `packages/core/tests/review-status.test.ts` (new)
- **Dependencies:** ARV-006, ARV-002
- **Acceptance:**
  - [ ] Four statuses.
  - [ ] Log.
  - [ ] Counts.
  - [ ] Export.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMT-005 Summary of comments

- **Parent / sub-features:** CMT-001.
- **What it does:** A summary page lists all comments by page with status, for sending or printing.
- **Rules and edge cases:**
  1. Grouped by page.
  2. Filters apply.
  3. Printable.
  4. Markdown and PDF output.
  5. Names included if shared.
  6. Large lists in the background.
- **Data:** none.
- **API and events:** none.
- **UI:** a summary page.
- **Repo placement:** `packages/core/src/reading/review-summary.ts` (new), tests `packages/core/tests/review-summary.test.ts` (new)
- **Dependencies:** ARV-008, SYS-007
- **Acceptance:**
  - [ ] Grouped.
  - [ ] Printable.
  - [ ] Two outputs.
  - [ ] Names if shared.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMT-006 Compare review versions

- **Parent / sub-features:** CMT-001.
- **What it does:** Two versions of a document can show which comments carried over.
- **Rules and edge cases:**
  1. Matching by quote.
  2. Lost comments are listed.
  3. Carried comments marked.
  4. Report exportable.
  5. Original files kept 30 days.
  6. Works offline.
- **Data:** report.
- **API and events:** none.
- **UI:** a compare view.
- **Repo placement:** `packages/core/src/reading/review-compare.ts` (new), tests `packages/core/tests/review-compare.test.ts` (new)
- **Dependencies:** DCT-005
- **Acceptance:**
  - [ ] Matching.
  - [ ] Lost listed.
  - [ ] Report.
  - [ ] Offline.
- **Test plan:** fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMT-007 Review deadlines

- **Parent / sub-features:** CMT-001.
- **What it does:** A review can have a due date with reminders to named reviewers who opt in.
- **Rules and edge cases:**
  1. Date and zone per TZN-001.
  2. Opt in per reviewer.
  3. Reminders follow quiet hours.
  4. No reminders to non members.
  5. Done marks stop reminders.
  6. Owner sees status.
- **Data:** `review_due`, migration `077` (placeholder).
- **API and events:** event `reading.review_due`.
- **UI:** a due field.
- **Repo placement:** `packages/core/src/reading/review-due.ts` (new), tests `packages/core/tests/review-due.test.ts` (new)
- **Dependencies:** TZN-001, NFH-001
- **Acceptance:**
  - [ ] Zone handled.
  - [ ] Opt in.
  - [ ] Quiet hours.
  - [ ] Done stops.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMT-008 Review evidence table

- **Parent / sub-features:** CMT-001.
- **What it does:** A table lists review features with state and tests.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Tests named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/review-evidence.ts` (new), tests `packages/core/tests/review-evidence.test.ts` (new)
- **Dependencies:** CMT-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Tests.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
