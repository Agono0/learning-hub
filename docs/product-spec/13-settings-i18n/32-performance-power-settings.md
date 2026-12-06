# 13.32 Performance and power settings (detailed entries)

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DGN-001, DGN-002, DGN-003, DGN-004, DGN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DGN-001 Battery saver mode

- **Parent / sub-features:** SYN-004.
- **What it does:** a battery saver reduces background activity: sync interval lengthens, animations reduce (ACC-026), prefetch pauses.
- **Rules and edge cases:**
  1. The mode offers: off, on, and automatic at 20 percent battery (`proposal`).
  2. The screen lists exactly what changes; nothing else degrades silently.
  3. Exam attempts never alter behavior under battery saver (ARE-121 rule).
  4. The state shows in the status area while active.
- **Data:** Mode setting per device.
- **API and events:** Local store.
- **UI:** Battery saver picker.
- **Repo placement:** App shell; settings.
- **Dependencies:** ACC-026, ARE-121, SYN-004.
- **Acceptance:**
  - [ ] Active mode lengthens the sync interval measurably (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DGN-002 Cache management

- **Parent / sub-features:** BAK-005.
- **What it does:** the user views and clears caches (images, audio, web assets) separately from data, with sizes from BAK-005.
- **Rules and edge cases:**
  1. Each cache shows its size and a clear action; clearing never touches cards, attempts or settings.
  2. A clear-all-caches action lists what will re-download on next use.
  3. Caches rebuild lazily; nothing breaks while a cache is empty.
  4. Theme assets follow THM-007 deferred rules after clearing.
- **Data:** Cache size computations.
- **API and events:** Local store.
- **UI:** Cache list; clear actions.
- **Repo placement:** App shell; settings.
- **Dependencies:** BAK-005, THM-007.
- **Acceptance:**
  - [ ] Clearing the image cache leaves all card data intact (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sizes per FMT-005.

### DGN-003 Media prefetch policy

- **Parent / sub-features:** ARE-094.
- **What it does:** the user sets how aggressively the app prefetches card and pack media: wifi only (default), always, or never.
- **Rules and edge cases:**
  1. Never mode loads media on demand with a placeholder that says it loads on tap.
  2. The policy composes with ARE-094's pack rules; the stricter wins and the UI says which.
  3. Prefetch progress shows on the storage screen (BAK-005).
  4. The setting syncs per account.
- **Data:** Policy value; prefetch state.
- **API and events:** Media pipeline; settings sync.
- **UI:** Policy picker.
- **Repo placement:** Media pipeline; settings.
- **Dependencies:** ARE-094, BAK-005.
- **Acceptance:**
  - [ ] Never mode renders placeholders until tapped (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placeholder strings are catalog entries.

### DGN-004 Log verbosity for troubleshooting

- **Parent / sub-features:** BAK-007.
- **What it does:** a local log verbosity control (errors only default, verbose for troubleshooting) that always resets itself.
- **Rules and edge cases:**
  1. Verbose mode shows a banner while active and auto-returns to errors-only after 24 hours (`proposal`).
  2. Logs stay local; sharing happens only through the ABT-006 composer with preview.
  3. Verbose logs redact content fields and keys by construction (AIF-003 rule).
  4. The current level shows in the diagnostics section.
- **Data:** Log level per device; local log rows.
- **API and events:** Local store.
- **UI:** Verbosity picker; banner.
- **Repo placement:** App shell; settings.
- **Dependencies:** ABT-006, AIF-003, BAK-007.
- **Acceptance:**
  - [ ] Verbose mode expires to errors-only after the window (unit test with fake clock).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner strings are catalog entries.

### DGN-005 Low-storage behavior

- **Parent / sub-features:** BAK-005.
- **What it does:** when the device runs low on storage, the app sheds caches first and tells the user before anything data-bearing is affected.
- **Rules and edge cases:**
  1. Order of shedding: web caches, then media caches, then deferred theme assets (THM-007); data never sheds.
  2. Crossing the BAK-005 warning threshold shows the banner with the cleanup link.
  3. Shedding events list in the storage screen with dates (CAL-024).
  4. Pack downloads refuse early with a size-based message when storage is short (ARE-215).
- **Data:** Shed events; storage state.
- **API and events:** Local store.
- **UI:** Storage screen events.
- **Repo placement:** App shell; settings.
- **Dependencies:** ARE-215, BAK-005, CAL-024, THM-007.
- **Acceptance:**
  - [ ] A simulated low-storage state sheds only caches (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
