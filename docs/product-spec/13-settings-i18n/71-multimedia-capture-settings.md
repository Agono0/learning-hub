# 13.71 Multimedia capture settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MMC-001, MMC-002, MMC-003, MMC-004, MMC-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MMC-001 Image capture compression

- **Parent / sub-features:** MED-001.
- **What it does:** captured images compress to a quality target before storing; the learner picks smaller, balanced or original.
- **Rules and edge cases:**
  1. The picker shows expected file sizes per option in real units.
  2. Original keeps the file untouched; the storage screen (STG-001) reflects the choice honestly.
  3. Compression never touches existing media, only new captures.
  4. Downscaling caps the long edge at 2000px (`proposal`) in balanced mode, stated on the picker.
  5. The setting syncs per account.
- **Data:** Compression enum in settings store.
- **API and events:** Media module.
- **UI:** Compression picker.
- **Repo placement:** Settings; media.
- **Dependencies:** MED-001, STG-001.
- **Acceptance:**
  - [ ] Original mode stores bytes identical (unit test).
  - [ ] Balanced caps dimensions (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MMC-002 Audio recording quality

- **Parent / sub-features:** SND-001.
- **What it does:** card audio records at a default quality with a high option; the picker states approximate sizes per minute.
- **Rules and edge cases:**
  1. Recordings always store in an open format; no proprietary lock-in.
  2. The waveform preview and trim run before saving, offline.
  3. A recording attaches to exactly one card field; re-record replaces with confirm.
  4. Quality changes apply to new recordings only.
  5. Playback settings (SND block) are independent of recording quality.
- **Data:** Quality enum in settings store.
- **API and events:** Audio module.
- **UI:** Quality picker; trim UI.
- **Repo placement:** Settings; media; cards.
- **Dependencies:** MMC-001, SND-001.
- **Acceptance:**
  - [ ] Trim edits the saved file (unit test).
  - [ ] Re-record confirms (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MMC-003 Capture source attribution

- **Parent / sub-features:** MMC-001.
- **What it does:** imported or captured media keeps a source note (camera, file, url) visible in the media manager.
- **Rules and edge cases:**
  1. URL imports store the source URL with the fetch date.
  2. The note displays in media details and exports with the media manifest (DTA-004).
  3. The learner edits or clears the note per item.
  4. No metadata beyond the source note is kept; EXIF strips on import, stated on screen.
  5. The media manager filters by source type.
- **Data:** Source rows on media items.
- **API and events:** Media module.
- **UI:** Media details.
- **Repo placement:** Media manager; settings.
- **Dependencies:** DTA-004, MED-001, MMC-001.
- **Acceptance:**
  - [ ] EXIF absent post-import (unit test).
  - [ ] Note exports in manifest (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MMC-004 Media unused-file cleanup

- **Parent / sub-features:** STG-002.
- **What it does:** the media manager lists files no card references, with preview and bulk delete.
- **Rules and edge cases:**
  1. A file counts as unused only when no card, note or exam references it; the check runs live at list time.
  2. Bulk delete previews total size and count before confirming.
  3. Deleted files leave a 7-day trash (`proposal`) recoverable from the same screen.
  4. The list respects the STG-002 eviction protection for due-soon cards.
  5. Unused files never delete automatically; the learner acts.
- **Data:** Trash rows with expiry.
- **API and events:** Media module.
- **UI:** Unused list.
- **Repo placement:** Media manager; storage.
- **Dependencies:** MED-001, MMC-003, STG-002.
- **Acceptance:**
  - [ ] Live reference check correct on fixtures (unit test).
  - [ ] Trash restore works (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MMC-005 Camera and microphone permission states

- **Parent / sub-features:** MMC-001.
- **What it does:** capture screens show permission states plainly and degrade to file import when denied.
- **Rules and edge cases:**
  1. Denied permission shows once per session with a settings link; subsequent captures default to import.
  2. The screens never loop permission prompts.
  3. The privacy dashboard (PER-006) lists these permissions with their current state.
  4. Permission changes apply without restart.
  5. All capture features work via import when hardware access is denied.
- **Data:** Permission states from platform.
- **API and events:** Platform bridge.
- **UI:** State rows; import fallback.
- **Repo placement:** Capture flows; privacy dashboard.
- **Dependencies:** MMC-001, MMC-002, PER-006.
- **Acceptance:**
  - [ ] Denied path reaches import (manual check).
  - [ ] No prompt loops (manual check).
- **Test plan:** Manual.
- **Sources:** Repo code (permissions verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
