# 17.43 Import from other apps

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover importing notes and bookmarks from open or exported formats, never from quarantined products. Core capture is 17.1 to 17.16.

### SPT-001 Import from plain files
- **Parent / sub-features:** SPT-000 import. Children SPT-002 to SPT-008.
- **What it does:** Import markdown, text and html files as captures with folders as tags.
- **Rules and edge cases:**
  1. Folder path to tags.
  2. Front matter read as metadata.
  3. Dry run first.
  4. Report of created and skipped.
  5. Original files untouched.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/files.ts` (new), tests `packages/core/tests/files.test.ts` (new)
- **Dependencies:** CHR-001
- **Acceptance:**
  - [ ] Dry run lists counts.
  - [ ] Originals unchanged.
- **Test plan:** Fixture import of 50 files.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-002 Import browser bookmarks
- **Parent / sub-features:** SPT-001.
- **What it does:** Bookmark exports in the standard html format become link captures.
- **Rules and edge cases:**
  1. Folders to tags.
  2. Dupes skipped by canonical URL.
  3. Dates kept.
  4. Progress shown.
  5. Fetch of pages is optional.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/bookmarks.ts` (new), tests `packages/core/tests/bookmarks.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] Dupes skipped.
  - [ ] Dates kept.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-003 Import from CSV
- **Parent / sub-features:** SPT-001.
- **What it does:** CSV with a column mapping creates captures or tasks.
- **Rules and edge cases:**
  1. Mapping screen.
  2. Preview of 20 rows.
  3. Encoding detect.
  4. Errors listed with row numbers.
  5. Arabic UTF 8 tested.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/csv.ts` (new), tests `packages/core/tests/csv.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] Preview works.
  - [ ] Errors have row numbers.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-004 Import calendar files
- **Parent / sub-features:** SPT-001.
- **What it does:** Standard calendar files create dated items.
- **Rules and edge cases:**
  1. Events to deadlines option.
  2. Time zones kept.
  3. Recurrence kept as rule.
  4. Unsupported fields listed.
  5. No account link.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/ics.ts` (exists, parser and writer), tests `packages/core/tests/ics-parse.test.ts` (exists); mapping to captures is new (see ICL-003)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] Zone preserved.
  - [ ] Unsupported listed.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[~]` a calendar parser with 16 tests and a bounded feed fetch exist (`packages/core/src/ics.ts`, `apps/web/src/server/handlers/calendar/import/route.ts`, verified); it ignores TZID and does not expand RRULE (see ICL-001); file import and the capture mapping are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-005 Import large archives safely
- **Parent / sub-features:** SPT-001.
- **What it does:** Archives are unpacked in a temp area with size and count limits.
- **Rules and edge cases:**
  1. Max 2 GB and 20000 files (proposal).
  2. Path traversal blocked.
  3. Nested archives refused.
  4. Progress and cancel.
  5. Temp cleared after.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/archive.ts` (new), tests `packages/core/tests/archive.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] Traversal test fails safely.
  - [ ] Temp cleared.
- **Test plan:** Security test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-006 Import undo
- **Parent / sub-features:** SPT-001.
- **What it does:** A whole import can be undone within 7 days.
- **Rules and edge cases:**
  1. Batch id on each item.
  2. Undo removes unedited items only.
  3. Edited items kept and listed.
  4. Confirm with counts.
  5. Log kept.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/undo.ts` (new), tests `packages/core/tests/undo.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] Edited items kept.
  - [ ] Counts match.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-007 Import mapping presets
- **Parent / sub-features:** SPT-001.
- **What it does:** Saved mappings can be reused.
- **Rules and edge cases:**
  1. Name and save.
  2. Edit and delete.
  3. Export with settings.
  4. Version of mapping format.
  5. Local only.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/presets.ts` (new), tests `packages/core/tests/presets.test.ts` (new)
- **Dependencies:** SPT-003
- **Acceptance:**
  - [ ] Preset reapplies.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-008 Import quarantine rule
- **Parent / sub-features:** SPT-001.
- **What it does:** Spec states that importers for quarantined products are not built here.
- **Rules and edge cases:**
  1. List from QUARANTINE.md.
  2. Generic formats only.
  3. Doc says so in help.
  4. Review item in each release.
  5. Users may use generic exports.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/quarantine.ts` (new), tests `packages/core/tests/quarantine.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] No importer for listed products.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
