# 13.92 Trash and recovery settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TRS-001, TRS-002, TRS-003, TRS-004, TRS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TRS-001 Unified trash

- **Parent / sub-features:** SET-001.
- **What it does:** deleted cards, decks, notes, exams and media land in one trash with 30-day retention (`proposal`) and per-type filters.
- **Rules and edge cases:**
  1. Each trash row shows type, title, deletion date and days until purge.
  2. Restore returns the item with its relations intact (deck cards, note links, exam questions).
  3. Purge is automatic at 30 days and the trash screen states the policy.
  4. Media follows its own 7-day trash (MMC-004) and lists here read-only with a link.
  5. Trash contents sync so restore works on any device.
- **Data:** Trash rows with expiry.
- **API and events:** Trash routes.
- **UI:** Trash screen.
- **Repo placement:** Settings; data.
- **Dependencies:** DEK-003, MMC-004, SET-001.
- **Acceptance:**
  - [ ] Restore intact (handler test).
  - [ ] Purge at 30 days (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TRS-002 Delete confirmation levels

- **Parent / sub-features:** TRS-001.
- **What it does:** delete confirms scale by impact: single card confirms inline, deck or exam confirms with a typed count.
- **Rules and edge cases:**
  1. Typed confirmations show the exact count to type (24 cards) localized.
  2. Bulk deletes (DEK-005) summarize per type before confirming.
  3. The flow always mentions trash recoverability (TRS-001).
  4. No confirmation is skippable by a setting; speed comes from inline patterns, not removal.
  5. Confirmations render in both locales.
- **Data:** None.
- **API and events:** Trash routes.
- **UI:** Delete flows.
- **Repo placement:** Global.
- **Dependencies:** DEK-005, TRS-001.
- **Acceptance:**
  - [ ] Typed count required for containers (UI test).
  - [ ] Trash mention present (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Count strings localize with plurals (LPK-004).

### TRS-003 Purge and storage reconciliation

- **Parent / sub-features:** TRS-001.
- **What it does:** purging frees storage immediately; the storage screen (STG-001) reflects purges in its next measurement.
- **Rules and edge cases:**
  1. The trash screen shows total size and per-type sizes.
  2. Purge-now per type exists alongside automatic expiry.
  3. Purged items state they are unrecoverable except from backups (BKS block), linked.
  4. Sync propagates purges so other devices free space too.
  5. The purge writes to the audit trail pattern (ARE-170) where sync is on.
- **Data:** Purge event rows.
- **API and events:** Trash routes; sync engine.
- **UI:** Purge actions.
- **Repo placement:** Settings; data; storage.
- **Dependencies:** ARE-170, BKS-001, STG-001, TRS-001.
- **Acceptance:**
  - [ ] Sizes update post-purge (unit test).
  - [ ] Purge syncs (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (backup verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TRS-004 Accidental-delete education

- **Parent / sub-features:** TRS-001.
- **What it does:** the first delete of each type shows a one-time note that trash exists and where it lives.
- **Rules and edge cases:**
  1. The note is per type, once per device, dismissible.
  2. The note never blocks the delete; it attaches to the confirmation.
  3. The note links the trash screen directly.
  4. The notes exist in both locales.
  5. No note repeats after dismissal, even across updates.
- **Data:** Shown flags on device.
- **API and events:** Local.
- **UI:** Education notes.
- **Repo placement:** Global.
- **Dependencies:** BDG-005, TRS-001.
- **Acceptance:**
  - [ ] Once per type (UI test).
  - [ ] Link opens trash (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### TRS-005 Trash search and bulk actions

- **Parent / sub-features:** TRS-001.
- **What it does:** the trash searches by title with the SRH normalizers and supports bulk restore and bulk purge with previews.
- **Rules and edge cases:**
  1. Search covers all types with type filters.
  2. Bulk restore lists items whose parents no longer exist (deleted deck) and creates them in a restored state.
  3. Bulk purge confirms with the permanent-deletion statement (TRS-003).
  4. Selection survives filtering within the screen.
  5. All actions report per-item outcomes.
- **Data:** As trash rows.
- **API and events:** Trash routes; search module.
- **UI:** Trash search; bulk bars.
- **Repo placement:** Settings; data.
- **Dependencies:** SRH-001, SRH-002, TRS-001, TRS-003.
- **Acceptance:**
  - [ ] Orphan restore creates parents (handler test).
  - [ ] Bulk outcomes reported (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic search normalized.
