# 13.95 Card browser settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BRW-001, BRW-002, BRW-003, BRW-004, BRW-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BRW-001 Browser column configuration

- **Parent / sub-features:** DEK-004.
- **What it does:** the card browser's columns (front preview, state, due, ease, tags) configure per learner: order, visibility and sort.
- **Rules and edge cases:**
  1. Column choices persist per device, stated in the screen.
  2. Front previews render with media per FMT-005 rules and strip HTML.
  3. Custom fields from decks appear as optional columns.
  4. The configuration exports and imports (RWS-004 pattern).
  5. Defaults reset with one action.
- **Data:** Browser config on device.
- **API and events:** Cards module; settings store.
- **UI:** Column settings.
- **Repo placement:** Settings; cards; browser.
- **Dependencies:** DEK-004, FMT-005, RWS-004, THB-005.
- **Acceptance:**
  - [ ] Config persists (UI test).
  - [ ] Import/export round trip (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Column headers localize.

### BRW-002 Browser filter presets

- **Parent / sub-features:** BRW-001.
- **What it does:** saved filter presets (suspended, due this week, Arabic cards missing audio) with edit, rename and share-as-text.
- **Rules and edge cases:**
  1. Presets store as human-readable query text, editable in place.
  2. Invalid query parts highlight with explanations (TYP-004 conventions).
  3. Shared presets import through the import flow with preview.
  4. Presets sync per account.
  5. Built-in presets never delete; learner copies edit freely.
- **Data:** Preset rows.
- **API and events:** Cards module; search module.
- **UI:** Preset manager.
- **Repo placement:** Settings; cards; browser.
- **Dependencies:** BRW-001, SRH-001, TYP-004.
- **Acceptance:**
  - [ ] Preset round trip via text (unit test).
  - [ ] Invalid parts flagged (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Query keywords localize per SRH-005.

### BRW-003 Browser bulk operation rules

- **Parent / sub-features:** BRW-001.
- **What it does:** bulk retag, reschedule, suspend and move operate on selections with dry-run counts and undo via EDT-001.
- **Rules and edge cases:**
  1. Dry-run reports affected counts per operation before commit.
  2. Bulk reschedule states the exact shift applied to due dates.
  3. Operations report per-item failures with reasons.
  4. Selection limits (5000 cards, `proposal`) state in the UI with a reason (memory).
  5. Operations respect read-only shared decks (FED-001 rules).
- **Data:** Operation log rows.
- **API and events:** Cards module.
- **UI:** Bulk bar; dry-run dialog.
- **Repo placement:** Browser.
- **Dependencies:** BRW-001, EDT-001, FED-001, TRS-005.
- **Acceptance:**
  - [ ] Dry-run counts accurate (unit test).
  - [ ] Failures reported (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BRW-004 Browser performance settings

- **Parent / sub-features:** BRW-001.
- **What it does:** large libraries paginate; page size and preview quality (image thumbnails off) configure for low-memory devices.
- **Rules and edge cases:**
  1. The screen estimates memory per page size honestly as an approximation.
  2. Thumbnail-off keeps text previews full.
  3. Settings apply immediately without a reload.
  4. Low-memory devices (OFF-001 constraints) default to conservative values, stated.
  5. The settings live beside DSH-001 performance mode with a link, not duplication.
- **Data:** Browser perf config on device.
- **API and events:** Cards module.
- **UI:** Perf settings.
- **Repo placement:** Settings; cards; browser.
- **Dependencies:** BRW-001, DSH-001, OFF-001, THB-005.
- **Acceptance:**
  - [ ] Page-size change applies live (UI test).
  - [ ] Thumbnails toggle (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (cards verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BRW-005 Browser accessibility

- **Parent / sub-features:** BRW-001.
- **What it does:** the browser operates fully by keyboard (KBD block) with screen-reader labels per row and column.
- **Rules and edge cases:**
  1. Row actions have stable keyboard shortcuts listed in KBD-004.
  2. Screen readers announce card identity, state and due date per row.
  3. Focus survives sort and filter changes, landing on the previously focused card.
  4. Selection by keyboard supports range select, documented.
  5. Reduced motion disables selection animations.
- **Data:** None.
- **API and events:** Cards module.
- **UI:** Browser ARIA map.
- **Repo placement:** Browser.
- **Dependencies:** ACC-001, ACC-002, ACC-004, BRW-001, KBD-004.
- **Acceptance:**
  - [ ] Keyboard-only operation (manual scripted pass).
  - [ ] Labels announced (manual pass).
- **Test plan:** Manual.
- **Sources:** Our design; WCAG 2.2 AA knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic announcements use the locale's accessibility strings.
