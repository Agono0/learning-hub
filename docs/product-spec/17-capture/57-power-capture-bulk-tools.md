# 17.57 Bulk capture tools

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover handling many captures at once with clear limits. Core capture is 17.1 to 17.16.

### PWR-001 Bulk add from a list of links

- **Parent / sub-features:** PWR-000 bulk. Children PWR-002 to PWR-008.
- **What it does:** Paste many links to create captures in one step.
- **Rules and edge cases:**
  1. One per line.
  2. Dedupe.
  3. Preview.
  4. Cap 200 (proposal).
  5. Progress.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/bulkcap/links.ts` (new), tests `packages/core/tests/links.test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] Dupes skipped.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWR-002 Bulk tag and move

- **Parent / sub-features:** PWR-001.
- **What it does:** Apply tags or course to many captures.
- **Rules and edge cases:**
  1. Selection model.
  2. Undo.
  3. Count.
  4. Keyboard.
  5. Progress.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/bulkcap/tag.ts` (new), tests `packages/core/tests/tag.test.ts` (new)
- **Dependencies:** TGS-004
- **Acceptance:**
  - [ ] Undo works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWR-003 Bulk rename and retitle

- **Parent / sub-features:** PWR-001.
- **What it does:** Rename with patterns and a preview.
- **Rules and edge cases:**
  1. Patterns with placeholders.
  2. Preview table.
  3. Undo.
  4. Conflict rules.
  5. Arabic safe.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/bulkcap/rename.ts` (new), tests `packages/core/tests/rename.test.ts` (new)
- **Dependencies:** PWR-002
- **Acceptance:**
  - [ ] Preview matches result.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWR-004 Folder watch import

- **Parent / sub-features:** PWR-001.
- **What it does:** A watched folder imports new files on desktop.
- **Rules and edge cases:**
  1. Opt in.
  2. Folder pick.
  3. Move or copy rule.
  4. Ignore list.
  5. Pause.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/bulkcap/watch.ts` (new), tests `packages/core/tests/watch.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] Pause works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWR-005 Email forward capture

- **Parent / sub-features:** PWR-001.
- **What it does:** Not built: capture by email is out of scope; the spec states why.
- **Rules and edge cases:**
  1. No mail server.
  2. Privacy reason.
  3. Alternative: share sheet.
  4. Revisit only with need.
  5. Doc note.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/bulkcap/email.ts` (new), tests `packages/core/tests/email.test.ts` (new)
- **Dependencies:** PWR-001
- **Acceptance:**
  - [ ] Scope statement present.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWR-006 Saved searches as bulk targets

- **Parent / sub-features:** PWR-001.
- **What it does:** Run an action over a saved search.
- **Rules and edge cases:**
  1. Dry run.
  2. Cap.
  3. Undo.
  4. Log.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/bulkcap/saved.ts` (new), tests `packages/core/tests/saved.test.ts` (new)
- **Dependencies:** QRY-001
- **Acceptance:**
  - [ ] Dry run first.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWR-007 Bulk export selection

- **Parent / sub-features:** PWR-001.
- **What it does:** Export the selected captures only.
- **Rules and edge cases:**
  1. Formats.
  2. Media.
  3. Manifest.
  4. Progress.
  5. Cancel.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/bulkcap/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Selection only.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWR-008 Bulk operation safety rules

- **Parent / sub-features:** PWR-001.
- **What it does:** All bulk ops show count, allow undo and cap size.
- **Rules and edge cases:**
  1. Caps table.
  2. Undo window.
  3. Audit entry.
  4. Progress and cancel.
  5. Tests.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/bulkcap/safety.ts` (new), tests `packages/core/tests/safety.test.ts` (new)
- **Dependencies:** CNF-003
- **Acceptance:**
  - [ ] Caps enforced.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
