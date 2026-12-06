# 13.108 Indexing status display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: IND-001, IND-002, IND-003, IND-004, IND-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### IND-001 Index status screen

- **Parent / sub-features:** SRH-001.
- **What it does:** a settings screen shows search index state: indexed item counts per type, last build time, and rebuild actions.
- **Rules and edge cases:**
  1. Counts group by type (cards, notes, exams, media metadata).
  2. The screen states that search quality depends on index freshness, with the freshness timestamp.
  3. Rebuild runs in the background with progress, cancellable.
  4. Rebuild never blocks study; search degrades to offline-safe fallback during rebuild, stated.
  5. The screen renders offline (local state only).
- **Data:** Index metadata rows.
- **API and events:** Search module.
- **UI:** Index status screen.
- **Repo placement:** Settings; advanced.
- **Dependencies:** SRH-001, SRH-002, STG-001.
- **Acceptance:**
  - [ ] Counts accurate (unit test).
  - [ ] Cancellable rebuild (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Repo code (language verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### IND-002 Incremental indexing rules

- **Parent / sub-features:** IND-001.
- **What it does:** edits index incrementally; the screen explains what indexes when, including bulk-import behavior.
- **Rules and edge cases:**
  1. Bulk imports (ARE-373, MMC block) queue indexing with a visible pending count.
  2. The pending count drains live on the status screen.
  3. Indexing pauses during exams and focus sessions, stated.
  4. Failed items list with retry actions and error classes.
  5. The rules text exists in both locales.
- **Data:** Indexing queue rows.
- **API and events:** Search module.
- **UI:** Queue display.
- **Repo placement:** Settings; advanced.
- **Dependencies:** ARE-373, IND-001, MMC-001.
- **Acceptance:**
  - [ ] Pending count live (UI test).
  - [ ] Pause during exam (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### IND-003 Arabic normalization pipeline display

- **Parent / sub-features:** IND-001.
- **What it does:** the screen documents which normalizers run on Arabic text (diacritic folding, alef forms, tatweel) with test-string previews.
- **Rules and edge cases:**
  1. The preview lets the learner type a string and see its indexed form.
  2. Normalizer order is documented and fixed; changes note in release notes (UPG-003).
  3. The display states that normalization affects search matching, never stored content.
  4. Per-language normalizer sets list for every study language configured.
  5. The pipeline matches the search module's implementation; drift fails CI.
- **Data:** Normalizer registry.
- **API and events:** Search module; language module.
- **UI:** Normalizer preview.
- **Repo placement:** Settings; advanced; language.
- **Dependencies:** IND-001, SRH-002, UPG-003.
- **Acceptance:**
  - [ ] Preview matches pipeline (unit test).
  - [ ] CI drift check (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Repo code (language verified); research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### IND-004 Index storage accounting

- **Parent / sub-features:** IND-001.
- **What it does:** index size reports in the storage screen (STG-001) with per-type breakdown and a compact action.
- **Rules and edge cases:**
  1. Sizes report actual on-disk figures, labeled as such.
  2. Compact reclaims space and reports freed bytes after running.
  3. The breakdown identifies the largest per-type contributors by count.
  4. Index data never backs up (it rebuilds); the backup docs (BKS block) state this.
  5. Corruption recovery is rebuild-from-content, stated with expected duration class.
- **Data:** Index size rows.
- **API and events:** Search module; storage routes.
- **UI:** Index storage rows.
- **Repo placement:** Settings; storage; advanced.
- **Dependencies:** BKS-001, IND-001, STG-001.
- **Acceptance:**
  - [ ] Size math (unit test).
  - [ ] Compact reports freed (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### IND-005 Search fallback honesty

- **Parent / sub-features:** IND-001.
- **What it does:** when the index is unavailable (rebuilding, corrupted), search runs a slower fallback and the UI says so with expected impact.
- **Rules and edge cases:**
  1. The fallback banner states reduced ranking quality and no filtering extras.
  2. The banner links the index status screen.
  3. Fallback never returns wrong-type results, only less refined ones.
  4. Recovery from corruption triggers automatically with a notice, not silent failure.
  5. The states and their copy list in the entry as a table.
- **Data:** Index health state.
- **API and events:** Search module.
- **UI:** Fallback banner.
- **Repo placement:** Search surfaces.
- **Dependencies:** IND-001, SRH-001.
- **Acceptance:**
  - [ ] Banner on rebuild (UI test).
  - [ ] Auto-recovery notice (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
