# 13.15 Data, export and backup settings (detailed entries)

**Status:** reachable - `packages/core/src/anki-export.ts` exists and the import graph reaches it; `packages/core/tests/anki-export-math.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (BAK block). Anchors: `packages/core/src/anki-export.ts` (verified: `formatAnkiTxt` TSV with RFC-4180 quoting, skips mcq/typein/occlusion/proof_step/grammar/matching; `exportDeckToJSON` / `parseHubDeckJson` lossless for all formats), `packages/core/src/anki-import/`, `packages/core/src/anki.ts` (`parseAnkiTxt`, byte-exact round-trip), `packages/core/src/crypto-sync.ts` (verified: encrypted sync).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### BAK-001 Export format setting

- **Parent / sub-features:** 13/01 general data area.
- **What it does:** the user chooses the export format per export: Anki TSV (interoperable, lossy for rich formats) or Hub JSON (lossless, our schema).
- **Rules and edge cases:**
  1. The format choices are Anki plain text and Hub JSON only (`verified` from `anki-export.ts`); no third format ships.
  2. Choosing Anki TSV shows the skipped-format notice naming which card types will be dropped (verified: mcq, typein, occlusion, proof_step, grammar, matching).
  3. Hub JSON is the default for backup purposes; Anki TSV is offered for moving decks to Anki.
  4. The last used format is remembered per device, not synced.
- **Data:** Per-device last-format preference.
- **API and events:** Export handler (existing concept) with format parameter.
- **UI:** Format picker on the export sheet.
- **Repo placement:** `packages/core/src/anki-export.ts` (existing); export route (existing concept).
- **Dependencies:** SET-007.
- **Acceptance:**
  - [ ] A deck with occlusion cards shows the notice when TSV is picked (UI test).
- **Test plan:** Unit (formatters exist, verified round-trip); UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] at 68a0b66a `packages/core/src/anki-export.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Notice strings are catalog entries.

### BAK-002 Export scope setting

- **Parent / sub-features:** BAK-001.
- **What it does:** the user chooses what an export covers: one deck, a set of decks, or the whole collection including progress.
- **Rules and edge cases:**
  1. Scope choices: single deck, selected decks, whole collection.
  2. Whole-collection export includes scheduling state and settings snapshot only in Hub JSON; Anki TSV never carries state (verified: card content and tags only).
  3. The export summary shows counts (decks, cards, media files) before the file is produced.
  4. Exports never include other people's shared data; shared decks export the local copy only (ARE-008).
- **Data:** Export request (scope, format).
- **API and events:** Export handler with scope.
- **UI:** Scope picker; summary line.
- **Repo placement:** Export route; `anki-export.ts`.
- **Dependencies:** BAK-001, ARE-008.
- **Acceptance:**
  - [ ] Whole-collection TSV omits state fields (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (verified formatters).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Counts use FMT-001 formatting.

### BAK-003 Import behavior setting

- **Parent / sub-features:** BAK-001.
- **What it does:** on import the user chooses how to treat duplicates: skip, update existing, or import as new cards.
- **Rules and edge cases:**
  1. Duplicate detection keys on the content hash used by `parseAnkiTxt` round-trip semantics (verified byte-exact for supported formats).
  2. The import summary shows added, updated, skipped counts before confirming.
  3. Skipped formats in a TSV import are listed by line number with the reason.
  4. Imports never overwrite scheduling state unless the user picks update.
- **Data:** Import request (mode).
- **API and events:** Import handler (`parseAnkiTxt`, `parseHubDeckJson` existing).
- **UI:** Import summary sheet.
- **Repo placement:** `packages/core/src/anki.ts`, `anki-import/` (existing); import route.
- **Dependencies:** BAK-001.
- **Acceptance:**
  - [ ] Each mode has a fixture-based handler test.
- **Test plan:** Handler; unit (parsers verified).
- **Sources:** Repo code (verified parsers).
- **Baseline:** [x] at 68a0b66a `packages/core/src/anki.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Summary strings are catalog entries.

### BAK-004 Automatic local backup

- **Parent / sub-features:** BAK-001.
- **What it does:** the app offers scheduled local backups of the database to a user-chosen folder, off by default.
- **Rules and edge cases:**
  1. Cadence choices: off (default), daily, weekly; the backup is a full Hub JSON snapshot.
  2. Backups keep the last 5 (`proposal`) and delete older ones, saying so in the setting.
  3. A backup that fails for 3 runs in a row surfaces a banner with the reason.
  4. Backups exclude the encrypted sync key material; restoring still requires the sync account.
- **Data:** Backup schedule and history rows. New migration, number assigned at implementation.
- **API and events:** Local backup job; status endpoint.
- **UI:** Backup settings section; failure banner.
- **Repo placement:** App shell job; crypto-sync boundary (existing `crypto-sync.ts`).
- **Dependencies:** BAK-002.
- **Acceptance:**
  - [ ] Retention keeps exactly 5 files (unit test with a fake clock).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Banner strings are catalog entries.

### BAK-005 Storage usage indicator

- **Parent / sub-features:** 13/01 general data area.
- **What it does:** settings show how much space the app data uses, split into cards, media, attachments and logs.
- **Rules and edge cases:**
  1. Each category shows a size and a plain description of what it holds.
  2. The media category links to the attachment cleanup action (ARE-093 relationship: media lives per deck).
  3. Sizes recompute on open, never cached across sessions.
  4. On devices under 100 MB free (`proposal`), a warning banner appears with the cleanup link.
- **Data:** Local storage statistics only; no schema change.
- **API and events:** Local stats endpoint.
- **UI:** Storage section in settings.
- **Repo placement:** App shell; existing storage layers.
- **Dependencies:** ARE-093, FMT-005.
- **Acceptance:**
  - [ ] Sizes match the platform-reported usage within 5 percent (manual check).
- **Test plan:** Manual; unit formatting.
- **Sources:** Repo code (storage layers).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Size formatting per FMT-005 (Arabic units).

### BAK-006 Data deletion controls

- **Parent / sub-features:** BAK-001.
- **What it does:** the user can delete categories of data (a deck, all media, all history, the whole account) with typed confirmation.
- **Rules and edge cases:**
  1. Whole-account deletion requires typing the account email (`proposal`) and warns that deletion is irreversible and unsynced devices will be rejected on next sync.
  2. Deck deletion follows the existing archive-then-delete pattern and notes shared-deck effects (ARE-008).
  3. History deletion (review log) warns that statistics and FSRS state reset consequences follow.
  4. Every deletion states whether it syncs to other devices.
- **Data:** Existing tables; deletion flows.
- **API and events:** Deletion routes per category.
- **UI:** Danger zone section with per-category actions.
- **Repo placement:** Settings; existing handlers.
- **Dependencies:** ARE-008, BAK-001.
- **Acceptance:**
  - [ ] Each deletion flow has a handler test including the confirmation gate.
- **Test plan:** Handler; manual.
- **Sources:** Repo code (archive patterns).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Confirmation strings are catalog entries; the typed value is the email, never a translated word.

### BAK-007 Diagnostics sharing

- **Parent / sub-features:** 13/01 general data area.
- **What it does:** the user chooses whether the app sends anonymous crash logs and performance diagnostics, off by default.
- **Rules and edge cases:**
  1. The toggle is off by default and changeable anytime; it never gates features.
  2. The description lists exactly what is collected (stack traces, timings, device class) and what is never collected (card contents, deck names, personal identifiers).
  3. When on, a copy of the last diagnostic payload can be viewed and exported before it is sent (`proposal`).
  4. The setting is per account and syncs.
- **Data:** Setting value; local payload preview.
- **API and events:** Settings sync (existing).
- **UI:** Diagnostics toggle; payload preview.
- **Repo placement:** App shell; telemetry layer (proposal).
- **Dependencies:** SET-007.
- **Acceptance:**
  - [ ] With the toggle off, no diagnostic request leaves the app (test with a network spy).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (telemetry layer proposal).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Description strings are catalog entries.

### BAK-008 Export of user data on account closure

- **Parent / sub-features:** BAK-006.
- **What it does:** before account deletion completes, the app offers a final whole-collection export.
- **Rules and edge cases:**
  1. The deletion flow pauses with the export offer; choosing export runs BAK-002 whole-collection Hub JSON.
  2. Skipping the export requires a separate confirm naming the consequence.
  3. After deletion, the export offer is gone; the flow states this before the final step.
  4. The exported file follows BAK-001 format rules.
- **Data:** None new.
- **API and events:** Deletion route; export route.
- **UI:** Deletion flow step.
- **Repo placement:** Settings danger zone.
- **Dependencies:** BAK-002, BAK-006.
- **Acceptance:**
  - [ ] The flow cannot complete without an explicit export-or-skip choice (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries.
