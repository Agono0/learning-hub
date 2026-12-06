# 13.54 Data management settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DTA-001, DTA-002, DTA-003, DTA-004, DTA-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DTA-001 Import history and undo

- **Parent / sub-features:** SET-001.
- **What it does:** every import is recorded with source, counts and date, and any import can be undone as one operation.
- **Rules and edge cases:**
  1. Undo removes exactly the rows the import created, verified by import batch ids.
  2. Reviews done on imported cards block a plain undo; the screen offers keep-reviews or full undo with counts.
  3. The history lists failed imports with their parse errors (verified parseAnkiTxt error paths).
  4. History entries persist until the learner clears them.
- **Data:** Import batch rows.
- **API and events:** Import routes.
- **UI:** History list; undo flow.
- **Repo placement:** Settings; data.
- **Dependencies:** SET-001.
- **Acceptance:**
  - [ ] Undo removes exactly the batch rows (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (anki verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DTA-002 Export format matrix

- **Parent / sub-features:** DTA-001.
- **What it does:** one screen lists every export format with what it includes: Anki txt, hub deck JSON (verified parseHubDeckJson), ICS (verified `ics.ts`), CSV stats, full backup.
- **Rules and edge cases:**
  1. Each row states what the format loses (for example Anki txt loses scheduling), in plain copy.
  2. Rows link their export actions directly.
  3. The matrix is generated from the export registry so new formats appear automatically.
  4. Size estimates show before large exports using archive-limit accounting (verified `archive-limits.ts`).
- **Data:** Export registry in code.
- **API and events:** Export routes.
- **UI:** Format matrix.
- **Repo placement:** Settings; data.
- **Dependencies:** ARE-252, DTA-001.
- **Acceptance:**
  - [ ] Registry and matrix match (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (anki-export, ics, archive-limits verified).
- **Baseline:** [~] formats exist; [ ] matrix screen.
- **Arabic and RTL:** Row copy is catalog entries.

### DTA-003 Duplicate detection on import

- **Parent / sub-features:** DTA-001.
- **What it does:** imports flag cards whose front text exactly matches an existing card, with per-duplicate skip, import-anyway or merge choices.
- **Rules and edge cases:**
  1. Matching normalizes whitespace and Arabic presentation forms (ARB block rules) before comparing.
  2. Merge keeps the existing card's scheduling and adds new tags only.
  3. The import summary reports duplicates by outcome.
  4. Detection runs before any rows are written.
- **Data:** Duplicate rows per import batch.
- **API and events:** Import routes.
- **UI:** Duplicate review screen.
- **Repo placement:** Import flow.
- **Dependencies:** ARB-001, DTA-001.
- **Acceptance:**
  - [ ] A normalized duplicate is detected (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (anki verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic normalization applies per ARB rules.

### DTA-004 Account data export (full)

- **Parent / sub-features:** DTA-001.
- **What it does:** a full account export produces one archive with every table, media included or excluded by choice, resumable on failure.
- **Rules and edge cases:**
  1. The archive includes a manifest with counts per table and app version.
  2. Media-excluded exports state that media files are absent and reference them by id.
  3. The export verifies its own checksums and reports corrupt parts.
  4. The action is available offline for local data.
- **Data:** Archive files.
- **API and events:** Export route; backup module.
- **UI:** Full export flow.
- **Repo placement:** Settings; data.
- **Dependencies:** DTA-001, DTA-002.
- **Acceptance:**
  - [ ] Manifest counts equal table counts (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (backup, archive limits verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Manifest is machine-readable English; UI copy localizes.

### DTA-005 Delete all local data

- **Parent / sub-features:** DTA-001.
- **What it does:** a last-resort action wipes local data after typed confirmation, with cloud data handling stated separately.
- **Rules and edge cases:**
  1. The confirmation requires typing a shown phrase, locale-correct.
  2. The screen states exactly what survives: cloud copy if sync was on, nothing if not.
  3. An export offer (DTA-004) appears in the flow, not as a nag, once.
  4. After wipe the app lands on first-run (FRO block), not a broken shell.
- **Data:** None after wipe.
- **API and events:** Local stores; sync engine.
- **UI:** Wipe flow.
- **Repo placement:** Settings; data; advanced.
- **Dependencies:** DTA-004, FRO-001, SYN-001.
- **Acceptance:**
  - [ ] Post-wipe first-run renders (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Confirmation phrase localizes and matches exactly.
