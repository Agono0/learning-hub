# 17.55 Capture digests

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover digest views of recent captures without any cloud summarizer. Core capture is 17.1 to 17.16.

### DGS-001 Daily capture digest

- **Parent / sub-features:** DGS-000 digests. Children DGS-002 to DGS-008.
- **What it does:** A list of today's captures grouped by course with counts.
- **Rules and edge cases:**
  1. Local only.
  2. Group and sort.
  3. Open item.
  4. Quiet if empty.
  5. Optional notification.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/digest/daily.ts` (new), tests `packages/core/tests/daily.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Groups correct.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DGS-002 Weekly digest

- **Parent / sub-features:** DGS-001.
- **What it does:** A weekly view with totals by type and course.
- **Rules and edge cases:**
  1. Week boundary by locale.
  2. Counts.
  3. Top tags.
  4. Export text.
  5. No streaks.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/digest/weekly.ts` (new), tests `packages/core/tests/weekly.test.ts` (new)
- **Dependencies:** DGS-001
- **Acceptance:**
  - [ ] Week boundary follows locale.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DGS-003 Digest of unread and unfiled

- **Parent / sub-features:** DGS-001.
- **What it does:** Shows items never opened or filed.
- **Rules and edge cases:**
  1. Filters.
  2. Open all.
  3. Mark seen.
  4. Count.
  5. Sort.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/digest/unread.ts` (new), tests `packages/core/tests/unread.test.ts` (new)
- **Dependencies:** DGS-001
- **Acceptance:**
  - [ ] Filter works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DGS-004 Digest by source

- **Parent / sub-features:** DGS-001.
- **What it does:** Group by source: extension, share, composer, voice.
- **Rules and edge cases:**
  1. Counts per source.
  2. Source icons with text.
  3. Filter.
  4. Compare weeks.
  5. Empty states.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/digest/source.ts` (new), tests `packages/core/tests/source.test.ts` (new)
- **Dependencies:** DGS-001
- **Acceptance:**
  - [ ] Counts per source.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DGS-005 Digest email or file export

- **Parent / sub-features:** DGS-001.
- **What it does:** A digest can be exported as a text file, not emailed by the app.
- **Rules and edge cases:**
  1. Markdown file.
  2. No send.
  3. Share sheet.
  4. Contents list.
  5. Arabic.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/digest/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** DGS-001
- **Acceptance:**
  - [ ] File has contents.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DGS-006 Digest settings

- **Parent / sub-features:** DGS-001.
- **What it does:** Choose digest time, scope and quiet rules.
- **Rules and edge cases:**
  1. Time.
  2. Scope.
  3. Quiet hours.
  4. Per device.
  5. Reset.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/digest/settings.ts` (new), tests `packages/core/tests/settings.test.ts` (new)
- **Dependencies:** DGS-001
- **Acceptance:**
  - [ ] Settings saved.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DGS-007 Digest accessibility

- **Parent / sub-features:** DGS-001.
- **What it does:** Digest uses headings and lists readable by screen readers.
- **Rules and edge cases:**
  1. Heading per group.
  2. List counts.
  3. Links labeled.
  4. No tables for layout.
  5. Focus start.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/digest/a11y.ts` (new), tests `packages/core/tests/a11y.test.ts` (new)
- **Dependencies:** TRF-002
- **Acceptance:**
  - [ ] Headings present.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DGS-008 Search inside digest

- **Parent / sub-features:** DGS-001.
- **What it does:** Search within a digest period.
- **Rules and edge cases:**
  1. Text filter.
  2. Tag filter.
  3. Arabic normalization.
  4. Highlight matches.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/digest/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** DGS-001
- **Acceptance:**
  - [ ] Filter works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
