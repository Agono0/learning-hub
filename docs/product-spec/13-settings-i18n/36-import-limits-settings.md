# 13.36 Import limits and archive safety settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ARC-001, ARC-002, ARC-003, ARC-004, ARC-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ARC-001 Bounded archive opening

- **Parent / sub-features:** BAK-003.
- **What it does:** all archive imports (apkg, epub, zips) open through the verified bounded reader; the limits surface to the user when hit.
- **Rules and edge cases:**
  1. The reader enforces the verified limits (APKG_LIMITS, EPUB_LIMITS, MAX_DEFLATE_RATIO) on every import path.
  2. A file exceeding a limit refuses with the specific limit named in plain words (too many files, too large, suspicious compression).
  3. The refusal never partially imports; nothing writes.
  4. The limits are not user-adjustable; the screen says why in one line.
- **Data:** None new.
- **API and events:** Import routes (existing).
- **UI:** Import refusal states.
- **Repo placement:** `archive-limits.ts` (existing); import routes.
- **Dependencies:** BAK-003.
- **Acceptance:**
  - [ ] A fixture over-limit archive refuses with zero writes (unit test, verified reader).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] reader exists; [ ] user-facing states.
- **Arabic and RTL:** Refusal strings are catalog entries.

### ARC-002 Import size policy display

- **Parent / sub-features:** ARC-001.
- **What it does:** the import screen states the size limits up front and checks the chosen file before starting work.
- **Rules and edge cases:**
  1. Pre-check reads the archive's manifest only; oversized files refuse before any extraction.
  2. The display uses the user's size formatting (FMT-005).
  3. Files under the limit but slow to parse show progress with a cancel that leaves nothing behind.
  4. Repeated refusals link the help article (HLP-001) on splitting large archives.
- **Data:** None new.
- **API and events:** Import routes.
- **UI:** Import screen policy text; progress.
- **Repo placement:** Import routes; help center.
- **Dependencies:** ARC-001, FMT-005, HLP-001.
- **Acceptance:**
  - [ ] Cancel mid-parse leaves no rows (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (verified limits).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARC-003 Media budget on import

- **Parent / sub-features:** ARC-001.
- **What it does:** imported media counts against the device's storage policy; imports state their media size before writing.
- **Rules and edge cases:**
  1. The summary line names media bytes separately from card data (BAK-005 split).
  2. Low-storage devices (DGN-005) offer media-light import: media references kept, bytes fetched later per DGN-003.
  3. Media-light imports mark items so they fetch on demand.
  4. The choice remembers per device.
- **Data:** Import batch media fields.
- **API and events:** Import routes; media pipeline.
- **UI:** Import summary; media-light choice.
- **Repo placement:** Import routes; media pipeline.
- **Dependencies:** ARC-001, BAK-005, DGN-003, DGN-005.
- **Acceptance:**
  - [ ] Media-light import writes references, not bytes (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sizes per FMT-005.

### ARC-004 Duplicate archive detection

- **Parent / sub-features:** ARC-001.
- **What it does:** importing the same archive twice is detected by content hash and offered as skip, update, or duplicate.
- **Rules and edge cases:**
  1. The hash computes before extraction through the verified crypto helpers (`sha256`, crypto-sync module).
  2. Update mode applies the BAK-003 duplicate rules per card.
  3. The history (BAK-003 summary) lists past imports with their hashes.
  4. Detection works across export tools, not only our own files.
- **Data:** Import history rows with hashes.
- **API and events:** Import routes.
- **UI:** Duplicate choice sheet.
- **Repo placement:** Import routes.
- **Dependencies:** ARC-001, BAK-003.
- **Acceptance:**
  - [ ] A re-imported fixture offers the three choices (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (verified crypto helpers).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Choice strings are catalog entries.

### ARC-005 Import rollback

- **Parent / sub-features:** ARC-001.
- **What it does:** every import batch can be undone as one action while the batch is the latest change to its decks.
- **Rules and edge cases:**
  1. Undo removes the batch's rows and restores pre-import states it replaced (BAK-003 update mode).
  2. Undo refuses with an explanation when later edits touched the imported items; partial undo is offered per item instead.
  3. The batch history lists undo state per batch.
  4. Undo writes its own audit note (ARE-170 pattern).
- **Data:** Batch rows with undo state.
- **API and events:** Import routes.
- **UI:** Undo action; refusal states.
- **Repo placement:** Import routes.
- **Dependencies:** ARE-170, ARC-004, BAK-003.
- **Acceptance:**
  - [ ] Undo restores the pre-import fixture state (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
