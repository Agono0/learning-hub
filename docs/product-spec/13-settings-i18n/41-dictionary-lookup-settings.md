# 13.41 Dictionary and lookup settings (detailed entries)

**Status:** reachable - `packages/core/src/language.ts` exists and the import graph reaches it; `packages/core/tests/language.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DIC-001, DIC-002, DIC-003, DIC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DIC-001 Tap-to-define sources

- **Parent / sub-features:** LNG-001.
- **What it does:** the user orders the dictionary sources tap-to-define tries: bundled offline glossary first (default), then any installed dictionaries.
- **Rules and edge cases:**
  1. Sources are local files only in v1; no network lookups (SYN-004 and privacy).
  2. The source list reorders by drag with keyboard alternatives (ACC-025).
  3. Each source shows its size and language pair.
  4. Missing sources show install guidance, not errors.
- **Data:** Source order per profile; source registry rows.
- **API and events:** Local store.
- **UI:** Source list editor.
- **Repo placement:** Reading surfaces; settings.
- **Dependencies:** ACC-025, LNG-001, SYN-004.
- **Acceptance:**
  - [ ] Lookup tries sources in the set order (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Research credit: arabic-dictionaries-inventory-08.md (raw).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic lookup normalizes diacritics per SRC-001.

### DIC-002 Dictionary install and removal

- **Parent / sub-features:** DIC-001.
- **What it does:** the user installs dictionary files (documented format) and removes them, with sizes shown against the storage screen (BAK-005).
- **Rules and edge cases:**
  1. Install validates the file format and reports entry counts before writing.
  2. Removal deletes the file and its index; lookups skip it immediately.
  3. Dictionary files follow the ARC-001 bounded archive rules where packed.
  4. Sizes count in the storage indicator's media category.
- **Data:** Dictionary registry rows; files.
- **API and events:** Local store; import path.
- **UI:** Install flow; removal.
- **Repo placement:** Settings; storage area.
- **Dependencies:** ARC-001, BAK-005, DIC-001.
- **Acceptance:**
  - [ ] A removed dictionary stops serving lookups (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Research credit: arabic-dictionaries-inventory-08.md (raw).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic dictionaries list with their native names.

### DIC-003 Lookup result actions

- **Parent / sub-features:** DIC-001.
- **What it does:** from a lookup result, one tap mines the word (LNG-004 defaults) or copies the definition.
- **Rules and edge cases:**
  1. The mine action pre-fills the card with the looked-up word, its sentence and the definition.
  2. The copy action copies plain text (EDT-002 rules).
  3. Both actions log nothing beyond the optional mined card.
  4. The result view renders bidi-safe with mixed Arabic and definition languages (ARB-003).
- **Data:** None new.
- **API and events:** Mining routes (existing concept).
- **UI:** Lookup result sheet.
- **Repo placement:** Reading surfaces; mining flow.
- **Dependencies:** ARB-003, DIC-001, EDT-002, LNG-004.
- **Acceptance:**
  - [ ] The mined card carries word, sentence and definition (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mixed-direction rendering is the Arabic-specific rule.

### DIC-004 Lookup history

- **Parent / sub-features:** DIC-001.
- **What it does:** looked-up words keep a local history with re-lookup and bulk-mine actions.
- **Rules and edge cases:**
  1. History holds 200 entries (`proposal`) per device, off-switchable like SRC-003.
  2. Bulk-mine creates draft cards for selected words through LNG-004 defaults.
  3. Entries show the source sentence when the lookup came from reading.
  4. History exports as text (BAK family).
- **Data:** Lookup history rows per device.
- **API and events:** Local store.
- **UI:** History list; bulk actions.
- **Repo placement:** Reading surfaces; settings.
- **Dependencies:** BAK-001, DIC-003, LNG-004, SRC-003.
- **Acceptance:**
  - [ ] Off mode records nothing (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Entries render bidi-safe.
