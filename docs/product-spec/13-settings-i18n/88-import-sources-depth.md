# 13.88 Import sources depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: IMS-001, IMS-002, IMS-003, IMS-004, IMS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### IMS-001 APKG import pipeline

- **Parent / sub-features:** DTA-001.
- **What it does:** APKG files import through the bounded reader (verified openBoundedZip) with per-entry size and ratio limits enforced.
- **Rules and edge cases:**
  1. The importer enforces APKG_LIMITS and MAX_DEFLATE_RATIO (verified constants); violations refuse with the specific limit named.
  2. Media maps to the media module (verified media.ts) with duplicate detection by content hash.
  3. Scheduling data imports as review history where present; the mapping states what converts.
  4. The import preview shows deck structure, card counts and media sizes before writing.
  5. The flow works offline for local files.
- **Data:** Import batch rows; card rows.
- **API and events:** Import routes; media module.
- **UI:** Import flow.
- **Repo placement:** Import; settings.
- **Dependencies:** DTA-001, DTA-003, MMC-003.
- **Acceptance:**
  - [ ] Oversize entry refused with named limit (unit test).
  - [ ] Media dedupes by hash (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (archive limits, media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic card content imports bidi-safe.

### IMS-002 EPUB import for sentence mining

- **Parent / sub-features:** IMS-001.
- **What it does:** EPUB files import as mining sources (SMN block) through the bounded reader with EPUB_LIMITS enforced.
- **Rules and edge cases:**
  1. Chapter structure maps to source sections; the learner selects sections to mine.
  2. The importer strips markup to plain text and reports what it dropped (images, tables) with counts.
  3. Language detection per section feeds the SMN-001 language tagging.
  4. Large books import in chunks (verified INFLATE_PUSH_CHUNK pattern) with progress.
  5. The import states DRM-protected files are unsupported, plainly.
- **Data:** Source rows (SMN).
- **API and events:** Import routes; mining module.
- **UI:** Import flow; section picker.
- **Repo placement:** Import; mining.
- **Dependencies:** IMS-001, SMN-001.
- **Acceptance:**
  - [ ] Limits enforced (unit test).
  - [ ] Dropped-content counts reported (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (archive limits verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic EPUB text extraction verified on fixtures.

### IMS-003 CSV and TSV card import mapping

- **Parent / sub-features:** DTA-001.
- **What it does:** CSV and TSV imports map columns to fields with a visual mapper and delimiter auto-detection.
- **Rules and edge cases:**
  1. Auto-detection shows its guess (delimiter, quoting) with an override.
  2. The mapper previews 5 rows with the mapping applied.
  3. Encoding detects with the guess shown; Arabic files default-check UTF-8 first.
  4. Rows failing validation (verified validateCardContent) list with reasons and skip or fix choices.
  5. The mapping saves as a reusable preset per file shape.
- **Data:** Mapping presets.
- **API and events:** Import routes.
- **UI:** Column mapper.
- **Repo placement:** Import.
- **Dependencies:** DTA-001, DTA-003, IMS-001.
- **Acceptance:**
  - [ ] Preview matches import (unit test).
  - [ ] Invalid rows listed (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (cards validation verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic CSV handling verified.

### IMS-004 Import size honesty and chunking

- **Parent / sub-features:** IMS-001.
- **What it does:** large imports chunk with progress and honest expectations: estimated time range, resumability, and where the file parses.
- **Rules and edge cases:**
  1. Parsing runs locally; the flow states no file uploads anywhere.
  2. Interrupted imports resume from their checkpoint.
  3. The estimate derives from measured parse rates, marked `proposal` where rough.
  4. Memory pressure during import follows STR-003 rules and reports if it had to slow down.
  5. The final summary reports imported, skipped and failed counts per DTA-001.
- **Data:** Import checkpoint rows.
- **API and events:** Import routes.
- **UI:** Progress screen.
- **Repo placement:** Import.
- **Dependencies:** DTA-001, IMS-001, STR-003.
- **Acceptance:**
  - [ ] Resume completes after kill (storage test).
  - [ ] Summary counts match (unit test).
- **Test plan:** Storage; unit.
- **Sources:** Repo code (archive limits verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### IMS-005 Import provenance and licensing note

- **Parent / sub-features:** IMS-001.
- **What it does:** the import flow reminds the learner to import only content they have rights to, with a per-source provenance note field.
- **Rules and edge cases:**
  1. The note is one line at import start, dismissible per session, never preachy.
  2. The provenance field stores with the batch and shows in DTA-001 history.
  3. Shared decks (ARE-340) carry their provenance note to joiners.
  4. The note exists in both locales.
  5. No content phones home for checking; the screen states checking is the learner's job.
- **Data:** Provenance text on batch rows.
- **API and events:** Import routes.
- **UI:** Note line; field.
- **Repo placement:** Import; share.
- **Dependencies:** ARE-340, DTA-001, IMS-001.
- **Acceptance:**
  - [ ] Provenance stored and shown (handler test).
  - [ ] No network check (manual check).
- **Test plan:** Handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
