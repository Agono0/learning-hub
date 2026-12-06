# 13.42 Notes and journal settings (detailed entries)

**Status:** reachable - `packages/core/src/notes.ts` exists and the import graph reaches it; `packages/core/tests/notes.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NTE-001, NTE-002, NTE-003, NTE-004, NTE-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NTE-001 Default note location

- **Parent / sub-features:** SET-001 area.
- **What it does:** the user sets where quick notes land: inbox (default), a chosen notebook, or ask each time.
- **Rules and edge cases:**
  1. Ask-each-time shows the picker on save; inbox keeps a single list with a badge count.
  2. The setting never moves existing notes.
  3. Exam journal notes (ARE-284) keep their attachment regardless of this default.
  4. The choice syncs per account.
- **Data:** Location preference.
- **API and events:** Notes routes (existing module).
- **UI:** Default location picker.
- **Repo placement:** Notes area; settings.
- **Dependencies:** ARE-284, SET-007.
- **Acceptance:**
  - [ ] A quick note lands in the configured location (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [ ] settings surface not built.
- **Arabic and RTL:** Location names render bidi-safe.

### NTE-002 Journal prompts

- **Parent / sub-features:** NTE-001.
- **What it does:** the journal (verified module exists) can offer a daily prompt at a chosen time; prompts are optional and local.
- **Rules and edge cases:**
  1. The prompt time follows the user's zone and quiet hours (NTF-057).
  2. Prompt text comes from the catalog and translates through TWF; the user writes their own prompts too.
  3. Skipping a prompt never stacks; the next day shows the next one.
  4. The feature is off by default.
- **Data:** Prompt settings; custom prompt rows.
- **API and events:** Journal routes (existing).
- **UI:** Prompt settings; prompt card.
- **Repo placement:** `journal/` (existing); settings.
- **Dependencies:** NTE-001, NTF-057, TWF-001.
- **Acceptance:**
  - [ ] Quiet hours suppress the prompt notification (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [~] journal exists; [ ] prompt surface.
- **Arabic and RTL:** Prompt strings are catalog entries.

### NTE-003 Note-to-card conversion

- **Parent / sub-features:** NTE-001.
- **What it does:** any note converts to cards through a guided step: pick sentences, choose card type (EDT-001), review drafts.
- **Rules and edge cases:**
  1. Conversion always produces drafts (LNG-005 rule); nothing auto-saves.
  2. The source note links from each card's provenance (ARE-186).
  3. Deleting the note afterwards keeps the cards; the provenance line stays with a deleted-source mark.
  4. Cloze suggestions use the EDT-003 helpers.
- **Data:** Provenance links.
- **API and events:** Notes routes; card routes.
- **UI:** Conversion flow.
- **Repo placement:** Notes area; card editor.
- **Dependencies:** ARE-186, EDT-001, EDT-003, NTE-001.
- **Acceptance:**
  - [ ] Cards survive source-note deletion with the mark (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (modules verified to exist).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sentence picking works with Arabic text (ARB-001).

### NTE-004 Note link behavior

- **Parent / sub-features:** NTE-001.
- **What it does:** the user sets how note links to cards and exams behave: preview on tap (default) or direct jump.
- **Rules and edge cases:**
  1. Preview shows the linked card's front or the exam's header (ARE-209 data) with an open action.
  2. Direct jump skips the preview.
  3. Links to deleted targets show the explained dead-link state (ARE-205).
  4. The choice is per device.
- **Data:** Link behavior preference.
- **API and events:** Local store.
- **UI:** Link behavior picker.
- **Repo placement:** Notes area; settings.
- **Dependencies:** ARE-205, ARE-209, NTE-001.
- **Acceptance:**
  - [ ] A dead link renders the explained state (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview cards render bidi-safe.

### NTE-005 Journal lock

- **Parent / sub-features:** PER-005.
- **What it does:** the journal can require the device unlock separately from the app lock.
- **Rules and edge cases:**
  1. The journal lock composes with PER-005: either lock suffices to gate the journal.
  2. Locked journals hide from search (SRC-001) and exports (BAK-002) until unlocked.
  3. The setting is per device.
  4. The locked state shows a plain locked screen, never fake content.
- **Data:** Lock flag per device.
- **API and events:** Local store; OS primitive.
- **UI:** Journal lock toggle.
- **Repo placement:** Journal area; settings.
- **Dependencies:** BAK-002, NTE-001, PER-005, SRC-001.
- **Acceptance:**
  - [ ] Locked journal entries are absent from search results (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Locked-screen strings are catalog entries.
