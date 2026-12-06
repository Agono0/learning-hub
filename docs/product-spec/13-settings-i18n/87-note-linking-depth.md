# 13.87 Note linking depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NLK-001, NLK-002, NLK-003, NLK-004, NLK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NLK-001 Wiki-style links between notes

- **Parent / sub-features:** NTE-001.
- **What it does:** notes link with double-bracket syntax; links resolve by title and show a broken state when the target is missing.
- **Rules and edge cases:**
  1. Renaming a note offers to update inbound links with a count preview.
  2. Broken links list in one maintenance view with fix actions (retarget, unlink).
  3. Link suggestions while typing follow EDP-002 rules (local only).
  4. Links render distinctly in both plain and rich modes (EDP-001).
  5. The syntax is documented inline in the editor help.
- **Data:** Link rows between notes.
- **API and events:** Notes module.
- **UI:** Link rendering; maintenance view.
- **Repo placement:** Notes; editors.
- **Dependencies:** EDP-001, EDP-002, NTE-001.
- **Acceptance:**
  - [ ] Rename updates links (handler test).
  - [ ] Broken view lists all (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (notes verified).
- **Baseline:** [~] notes exist; [ ] wiki links.
- **Arabic and RTL:** Bracket syntax works in RTL text.

### NLK-002 Backlinks panel

- **Parent / sub-features:** NLK-001.
- **What it does:** every note shows a backlinks panel listing notes that link to it, with context snippets.
- **Rules and edge cases:**
  1. Snippets show the link's surrounding sentence, direction-safe truncated.
  2. The panel counts unlinked mentions separately, offered as link candidates.
  3. Backlinks update live as notes edit.
  4. The panel collapses by default on small screens.
  5. Unlinked-mention detection uses SRH-002 normalizers for Arabic.
- **Data:** Computed from link rows and index.
- **API and events:** Notes module; search module.
- **UI:** Backlinks panel.
- **Repo placement:** Notes.
- **Dependencies:** NLK-001, SRH-002.
- **Acceptance:**
  - [ ] Live update on edit (unit test).
  - [ ] Arabic mentions detected (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (notes verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Snippets render bidi-safe.

### NLK-003 Note-to-card conversion

- **Parent / sub-features:** NLK-001.
- **What it does:** a note section converts to cards with a mapping step: which lines become fronts and backs.
- **Rules and edge cases:**
  1. The mapping previews per card before creating.
  2. Converted cards link the note; note edits flag the cards stale (ARE-314 pattern).
  3. The conversion never deletes note content.
  4. Duplicate detection (DTA-003) runs on the fronts.
  5. Created cards respect DEK-001 limits on entry to the queue.
- **Data:** Card rows with note links.
- **API and events:** Notes module; card routes.
- **UI:** Conversion flow.
- **Repo placement:** Notes; cards.
- **Dependencies:** ARE-314, DEK-001, DTA-003, NLK-001.
- **Acceptance:**
  - [ ] Stale flags propagate (unit test).
  - [ ] Note content untouched (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (notes, cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Conversion preserves bidi structure.

### NLK-004 Link graph view

- **Parent / sub-features:** NLK-001.
- **What it does:** an optional graph view shows note links as a local network, pannable and zoomable, with a list alternative.
- **Rules and edge cases:**
  1. The graph caps rendered nodes at 200 (`proposal`) with filtering above that, stated on screen.
  2. Every graph function has an equivalent list view (ACC block requirement).
  3. Node labels truncate safely in both scripts.
  4. The graph computes locally; no layout service.
  5. The view respects reduced motion (no physics animation under ARE-323).
- **Data:** Computed from link rows.
- **API and events:** Local rendering.
- **UI:** Graph view; list view.
- **Repo placement:** Notes.
- **Dependencies:** ACC-001, ARE-323, NLK-001.
- **Acceptance:**
  - [ ] List parity for all actions (UI test).
  - [ ] Node cap enforced (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels handle Arabic titles.

### NLK-005 Link behavior on share and export

- **Parent / sub-features:** NLK-001.
- **What it does:** exported or shared notes convert internal links to plain text with the target title, since links cannot resolve outside the app.
- **Rules and edge cases:**
  1. The export preview shows how links render.
  2. Bundle exports (multiple notes) keep working relative links inside the bundle.
  3. The share text (SHS-003) notes that links were flattened.
  4. Hub JSON exports (verified format) store link metadata for re-import.
  5. Re-imported notes restore links by title match with a review step.
- **Data:** Link metadata in exports.
- **API and events:** Export routes.
- **UI:** Export preview.
- **Repo placement:** Notes; export.
- **Dependencies:** DTA-002, NLK-001, SHS-003.
- **Acceptance:**
  - [ ] Flattened links readable (unit test).
  - [ ] Re-import restores by title (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (export verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Titles stay original script.
