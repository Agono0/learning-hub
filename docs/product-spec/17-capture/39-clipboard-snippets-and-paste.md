# 17.39 Clipboard, snippets and paste

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover local clipboard history, paste capture, snippets, paste rules, copy as citation, drag in and clipboard tests. Core capture is 17.1 to 17.16.

### CBH-001 Local clipboard history for capture

- **Parent / sub-features:** CBH-000 clipboard history. Children CBH-002 to CBH-008.
- **What it does:** An opt in history keeps the last 20 items the user copied inside the app, never reading the system clipboard in the background.
- **Rules and edge cases:**
  1. Off by default.
  2. Only copies made inside the app are kept.
  3. 20 items, text only.
  4. Items expire after 60 minutes (proposal).
  5. Clear all is one action.
  6. Items are never synced.
- **Data:** memory only.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/capture/clip-history.ts` (new), tests `packages/core/tests/clip-history.test.ts` (new)
- **Dependencies:** LKS-006
- **Acceptance:**
  - [ ] Off default.
  - [ ] In app copies only.
  - [ ] Expiry.
  - [ ] Never synced.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-002 Paste as capture

- **Parent / sub-features:** CBH-001.
- **What it does:** A paste action can turn clipboard text into a capture with a preview.
- **Rules and edge cases:**
  1. User action required.
  2. Preview shows text length.
  3. Links offer a link capture.
  4. Large text asks.
  5. Sensitive pattern warning (CLN-003).
  6. Cancel is easy.
- **Data:** none.
- **API and events:** none.
- **UI:** a paste action.
- **Repo placement:** `packages/core/src/capture/paste-capture.ts` (new), tests `packages/core/tests/paste-capture.test.ts` (new)
- **Dependencies:** CLN-003
- **Acceptance:**
  - [ ] User action.
  - [ ] Preview.
  - [ ] Warning.
  - [ ] Cancel.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-003 Snippets

- **Parent / sub-features:** CBH-001.
- **What it does:** Reusable text snippets insert by name or shortcut.
- **Rules and edge cases:**
  1. Names up to 40 characters.
  2. Insert by command palette.
  3. Placeholders for date and course.
  4. Snippets sync.
  5. Edit and delete.
  6. Arabic and Latin supported.
- **Data:** `snippets`, migration `079` (placeholder).
- **API and events:** none.
- **UI:** a snippet list.
- **Repo placement:** `packages/core/src/capture/snippets-text.ts` (new), tests `packages/core/tests/snippets-text.test.ts` (new)
- **Dependencies:** PAL-001
- **Acceptance:**
  - [ ] Insert by palette.
  - [ ] Placeholders.
  - [ ] Sync.
  - [ ] Both scripts.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-004 Paste formatting rules by field

- **Parent / sub-features:** CBH-001.
- **What it does:** Each field type defines what paste keeps: plain, basic rich or none.
- **Rules and edge cases:**
  1. Table of fields and paste modes.
  2. Title fields strip newlines.
  3. Tags split on commas and newlines.
  4. URLs trimmed.
  5. Notes keep basic rich.
  6. Test per field.
- **Data:** table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/paste-rules.ts` (new), tests `packages/core/tests/paste-rules.test.ts` (new)
- **Dependencies:** KYB-005
- **Acceptance:**
  - [ ] Table.
  - [ ] Titles strip.
  - [ ] Tags split.
  - [ ] Tests.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-005 Copy as citation

- **Parent / sub-features:** CBH-001.
- **What it does:** Copying from the reader can append a citation line by setting.
- **Rules and edge cases:**
  1. Setting off by default.
  2. Format from CIT-001.
  3. Adds page label.
  4. Plain copy shortcut remains.
  5. Not applied to code blocks.
  6. Works in PDF and EPUB.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a setting.
- **Repo placement:** `packages/core/src/capture/copy-citation.ts` (new), tests `packages/core/tests/copy-citation.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Off default.
  - [ ] Page label.
  - [ ] Plain copy.
  - [ ] Code excluded.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-006 Drag text into the inbox

- **Parent / sub-features:** CBH-001.
- **What it does:** Text dragged into the composer or inbox creates a capture with its source if known.
- **Rules and edge cases:**
  1. Source app or page from the drag data when present.
  2. Confirm for large text.
  3. No source guessed.
  4. Works on desktop and tablets.
  5. Keyboard alternative: paste.
  6. Undo toast.
- **Data:** none.
- **API and events:** none.
- **UI:** a drop target.
- **Repo placement:** `packages/core/src/capture/drag-in.ts` (new), tests `packages/core/tests/drag-in.test.ts` (new)
- **Dependencies:** KYB-006, QKA-006
- **Acceptance:**
  - [ ] Source when present.
  - [ ] No guess.
  - [ ] Alternative.
  - [ ] Undo.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-007 Clipboard privacy statement

- **Parent / sub-features:** CBH-001.
- **What it does:** Help states exactly when the clipboard is read or written.
- **Rules and edge cases:**
  1. Lists actions that read.
  2. Lists actions that write.
  3. States no background reads.
  4. Notes OS paste notices.
  5. Updated per release.
  6. Both languages.
- **Data:** static.
- **API and events:** none.
- **UI:** a help page.
- **Repo placement:** `packages/core/src/capture/clip-statement.ts` (new), tests `packages/core/tests/clip-statement.test.ts` (new)
- **Dependencies:** LKS-006
- **Acceptance:**
  - [ ] Lists reads and writes.
  - [ ] No background reads.
  - [ ] Updated.
  - [ ] Both languages.
- **Test plan:** content review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-008 Clipboard tests

- **Parent / sub-features:** CBH-001.
- **What it does:** Tests assert the app never reads the clipboard without a user action.
- **Rules and edge cases:**
  1. Mock clipboard API counts reads.
  2. Flows: launch, background, focus change.
  3. Zero reads expected.
  4. Failures block merge.
  5. Explicit actions read once.
  6. Runs in CI.
- **Data:** tests.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/clip-tests.ts` (new), tests `packages/core/tests/clip-tests.test.ts` (new)
- **Dependencies:** CBH-001
- **Acceptance:**
  - [ ] Mock counts.
  - [ ] Zero reads.
  - [ ] Blocks merge.
  - [ ] Explicit once.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
