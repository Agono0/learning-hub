# 13.154 Starter kit catalog preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KIT-001, KIT-002, KIT-003, KIT-004, KIT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KIT block: the starter-content catalog (starter-catalog.ts) surfaced in settings: regional packs, subject packs, their updates and removal. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KIT-001 Catalog browsing and filters

- **Parent / sub-features:** Parent surface: Settings -> Library -> Starter kits.
- **What it does:** the starter catalog browses by subject, level and region; the learner sets filter defaults (region, language) to shorten lists.
- **Rules and edge cases:**
  1. Filter defaults preselect on open; the full catalog stays one tap away, stated.
  2. Region filters are learner-chosen, never inferred from device or IP (lane rule).
  3. Each pack lists its contents summary, size and language before install.
  4. Regional packs mark their review status (reviewed or community `[unverified]`) on the tile.
  5. The choice persists per device.
- **Data:** Per-device filter defaults.
- **API and events:** Reads starter-catalog data.
- **UI:** Catalog filters.
- **Repo placement:** Settings -> Library -> Starter kits.
- **Dependencies:** ARB-001, SET-002.
- **Acceptance:**
  - [ ] Chosen-not-inferred region (code review check).
  - [ ] Status marking (UI test).
- **Test plan:** Code review; UI.
- **Sources:** starter-catalog.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Pack titles render in their content language with localized chrome.

### KIT-002 Install and storage behavior

- **Parent / sub-features:** Parent surface: Settings -> Library -> Starter kits.
- **What it does:** packs install as regular library records the learner owns; the install reports size and the records it will add.
- **Rules and edge cases:**
  1. The pre-install summary lists record counts by type and total size.
  2. Installed pack records are ordinary records: editable, deletable, included in export per DTA rules.
  3. Install never overwrites existing records; name collisions suffix with the pack name, documented.
  4. Install works offline once the pack data is downloaded; download state shows separately.
  5. The docs state packs install under the learner's library limits (archive-limits anchors).
- **Data:** Install state rows.
- **API and events:** Reads starter-catalog data; writes library records.
- **UI:** Install flow.
- **Repo placement:** Settings -> Library -> Starter kits; library.
- **Dependencies:** DTA-001, KIT-001, OFF-001.
- **Acceptance:**
  - [ ] No overwrite (unit test).
  - [ ] Summary accuracy (unit test).
- **Test plan:** Unit.
- **Sources:** starter-catalog.ts and archive-limits.ts anchors.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### KIT-003 Pack updates

- **Parent / sub-features:** Parent surface: Settings -> Library -> Starter kits.
- **What it does:** when a pack publishes an update, installed copies offer an update review: added, changed and removed records listed before applying.
- **Rules and edge cases:**
  1. Updates never auto-apply; the review lists changes per record type.
  2. Records the learner edited mark as locally-modified; updating them requires an explicit choice per record (keep mine, take new, keep both).
  3. Update availability shows as a badge on the pack row, per SBR-003 badge rules.
  4. Removed-in-update records are never deleted locally; they delist from the pack grouping, stated.
  5. The update review renders in the learner's locale.
- **Data:** Pack version rows; local-modified flags.
- **API and events:** Reads starter-catalog data.
- **UI:** Update review flow.
- **Repo placement:** Settings -> Library -> Starter kits.
- **Dependencies:** DLG-002, KIT-002, SBR-003.
- **Acceptance:**
  - [ ] No auto-apply (handler test).
  - [ ] Local-modified handling (unit test).
- **Test plan:** Handler; unit.
- **Sources:** starter-catalog.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### KIT-004 Pack removal

- **Parent / sub-features:** Parent surface: Settings -> Library -> Starter kits.
- **What it does:** removing a pack offers scoped choices: remove only untouched records, or remove all pack records including edited ones, with counts.
- **Rules and edge cases:**
  1. The removal sheet lists counts: untouched, edited, in-use (referenced by other records).
  2. In-use records list their references before any removal choice, per DLG rules.
  3. The default choice removes untouched only; removing edited records requires an explicit extra check.
  4. Removal never affects records the learner copied out of the pack (they are ordinary records).
  5. The action logs in diagnostics with counts, no content.
- **Data:** Pack membership refs.
- **API and events:** Reads library records.
- **UI:** Removal flow.
- **Repo placement:** Settings -> Library -> Starter kits.
- **Dependencies:** DLG-002, DGN-001, KIT-002.
- **Acceptance:**
  - [ ] Scoped removal (handler tests).
  - [ ] Reference listing (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### KIT-005 Regional pack provenance

- **Parent / sub-features:** Parent surface: Settings -> Library -> Starter kits.
- **What it does:** regional packs (exam-aligned sets) carry provenance rows: who authored, what curriculum reference they used, review date; unverified packs say so.
- **Rules and edge cases:**
  1. The provenance row renders on the pack tile and detail, always visible before install.
  2. Curriculum references cite as free text authored by the pack author; the app does not verify curriculum alignment, stated plainly.
  3. Community packs carry the `[unverified]` marker and the review-step notice (ARE-610 pattern).
  4. Provenance exports with the pack list.
  5. The docs state regional pack content is a starting point, not an official syllabus.
- **Data:** Pack provenance rows.
- **API and events:** Reads starter-catalog data.
- **UI:** Provenance displays.
- **Repo placement:** Settings -> Library -> Starter kits.
- **Dependencies:** ARE-610, KIT-001, LGL-001.
- **Acceptance:**
  - [ ] Pre-install visibility (UI test).
  - [ ] Unverified marking (UI test).
- **Test plan:** UI.
- **Sources:** Our design; no external curriculum data used.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Provenance renders in the pack's language with localized chrome.
