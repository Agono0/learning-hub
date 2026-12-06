# 13.34 Language learning settings (detailed entries)

**Status:** reachable - `packages/core/src/language.ts` exists and the import graph reaches it; `packages/core/tests/language.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LNG-001, LNG-002, LNG-003, LNG-004, LNG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LNG-001 Target language profile

- **Parent / sub-features:** LAN-001.
- **What it does:** the user declares the language they are learning, separate from the UI language; decks and mining tools read it.
- **Rules and edge cases:**
  1. The target language is explicit per deck group or profile; it never copies the UI language silently.
  2. Arabic as a target enables the diacritics and keyboard features (ARB block) in learning surfaces.
  3. Changing the target language affects future suggestions only; existing cards keep their content.
  4. The profile lists what features the target language activates.
- **Data:** Target language field per profile.
- **API and events:** Settings sync.
- **UI:** Target language picker.
- **Repo placement:** Language settings; decks area.
- **Dependencies:** ARB-001, LAN-001.
- **Acceptance:**
  - [ ] Switching target language leaves card content untouched (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (language module verified).
- **Baseline:** [~] language module exists; [ ] profile surface.
- **Arabic and RTL:** Arabic target activates the ARB feature set.

### LNG-002 Known-words list management

- **Parent / sub-features:** LNG-001.
- **What it does:** the one-thing check (verified `checkOneT`) needs a known-words list; the user imports, edits and prunes it here.
- **Rules and edge cases:**
  1. Import accepts word lists as text or CSV (UTF-8, BOM tolerated per I18N-001 convention).
  2. The list dedupes on normalized form (SRC-001 normalization for Arabic).
  3. Words can be marked known by source (imported, learned-in-app) with filters per source.
  4. Export produces the same text format for backup (BAK-001 family).
- **Data:** Known-words rows. New migration, number assigned at implementation.
- **API and events:** Language routes.
- **UI:** List manager.
- **Repo placement:** `language.ts` (existing); settings.
- **Dependencies:** BAK-001, I18N-001, LNG-001, SRC-001.
- **Acceptance:**
  - [ ] Diacritized and bare Arabic forms dedupe to one entry (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (`checkOneT` verified).
- **Baseline:** [x] check exists; [ ] list manager.
- **Arabic and RTL:** Normalization dedupe is the Arabic-specific rule.

### LNG-003 One-thing threshold display

- **Parent / sub-features:** LNG-002.
- **What it does:** sentence surfaces show how many unknown words a sentence has, colored by the one-thing rule, with the counts from the verified `OneTResult`.
- **Rules and edge cases:**
  1. The display names unknown words on tap, never hiding which word is unknown.
  2. Color coding always pairs with the count text (ACC-003).
  3. The threshold display follows the verified result fields; no re-computation in the UI.
  4. Arabic sentences tokenize for this check with diacritics ignored per the SRC-001 setting.
- **Data:** Check results (computed).
- **API and events:** Language routes.
- **UI:** Sentence annotation.
- **Repo placement:** `language.ts` (existing); reading and mining surfaces.
- **Dependencies:** ACC-003, LNG-002, SRC-001.
- **Acceptance:**
  - [ ] Counts match the module output for fixture sentences (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] check exists; [ ] display rules.
- **Arabic and RTL:** Arabic tokenization rule is the Arabic-specific part.

### LNG-004 Sentence mining defaults

- **Parent / sub-features:** LNG-001.
- **What it does:** the mining flow (verified module exists) gets defaults: target deck, card template, and whether audio attaches when available.
- **Rules and edge cases:**
  1. Defaults apply per target language profile; per-mine overrides stay one tap away.
  2. Audio attach defaults to off on metered policy (DGN-003).
  3. Mined cards carry provenance (ARE-186 fields) with the source sentence.
  4. The defaults screen shows a preview card built from a sample sentence.
- **Data:** Mining default rows per profile.
- **API and events:** Mining routes (existing module).
- **UI:** Mining defaults; preview.
- **Repo placement:** `sentence-mining.ts` (existing); settings.
- **Dependencies:** ARE-186, DGN-003, LNG-001.
- **Acceptance:**
  - [ ] A mined card carries the provenance fields (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [~] mining exists; [ ] defaults surface.
- **Arabic and RTL:** Sample sentences for Arabic preview include diacritics.

### LNG-005 Grammar card generation settings

- **Parent / sub-features:** LNG-001.
- **What it does:** the grammar card builder (verified `buildGrammarCard`) gets user defaults: which fields generate and the example count.
- **Rules and edge cases:**
  1. The user picks which of the builder's fields fill automatically; everything stays editable before save.
  2. Example count bounds at 1 to 5 (`proposal`).
  3. Generated cards are drafts until saved; nothing auto-saves.
  4. Arabic grammar examples keep their diacritics as entered (ARB-001).
- **Data:** Builder preferences.
- **API and events:** Language routes.
- **UI:** Builder defaults.
- **Repo placement:** `language.ts` (existing); settings.
- **Dependencies:** ARB-001, LNG-001.
- **Acceptance:**
  - [ ] Defaults produce a draft, never a saved card (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified builder).
- **Baseline:** [x] builder exists; [ ] defaults surface.
- **Arabic and RTL:** Diacritics preservation is the Arabic-specific rule.
