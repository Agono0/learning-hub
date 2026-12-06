# 13.33 Editor and card settings (detailed entries)

**Status:** reachable - `packages/core/src/cards.ts` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: EDT-001, EDT-002, EDT-003, EDT-004, EDT-005, EDT-006. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### EDT-001 Default card type

- **Parent / sub-features:** SET-001 area.
- **What it does:** the user picks which card type the new-card form opens with: basic, cloze, or last-used (default).
- **Rules and edge cases:**
  1. Last-used remembers per device; picking a fixed type overrides it.
  2. The choice never changes existing cards.
  3. Exam question authoring (ARE-127) keeps its own defaults per question type.
  4. The picker lists types with one-line descriptions from the catalog.
- **Data:** Preference value.
- **API and events:** Local store.
- **UI:** Default type picker.
- **Repo placement:** Card editor; settings.
- **Dependencies:** ARE-127, SET-007.
- **Acceptance:**
  - [ ] A fixed choice opens that type on a fresh form (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (card validation verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Type descriptions are catalog entries.

### EDT-002 Paste cleanup rules

- **Parent / sub-features:** EDT-001.
- **What it does:** pasting into card fields strips or keeps formatting per the user's choice: plain text (default), keep basic formatting, or ask each time.
- **Rules and edge cases:**
  1. Plain-text mode strips all markup and normalizes whitespace; bidi control characters survive intact (ARB-003).
  2. Keep-formatting mode passes content through the sanitizer (verified `html-scan.ts` concept).
  3. Ask-each-time shows a small chooser on formatted pastes only.
  4. The rule applies to all card fields and exam question fields.
- **Data:** Paste preference.
- **API and events:** Editor layer.
- **UI:** Paste mode picker.
- **Repo placement:** Card editor; settings.
- **Dependencies:** ARE-127, ARB-003, EDT-001.
- **Acceptance:**
  - [ ] Plain mode strips tags but keeps bidi marks (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (sanitizer verified to exist).
- **Baseline:** [ ] not built as a setting.
- **Arabic and RTL:** Preserving bidi controls is the Arabic-specific rule.

### EDT-003 Cloze authoring helpers

- **Parent / sub-features:** EDT-001.
- **What it does:** the editor offers cloze helpers: wrap selection as the next cloze index, same-index wrap, and a live preview.
- **Rules and edge cases:**
  1. Helpers insert the verified `{{cN::}}` syntax; numbering auto-increments from existing markers.
  2. The preview renders all clozes with their active state.
  3. Invalid nesting flags inline before save (ARE-188 checks share the rule).
  4. Helpers work fully with Arabic text selections, diacritics included (ARB-001).
- **Data:** None beyond card content.
- **API and events:** Editor layer.
- **UI:** Cloze toolbar; preview.
- **Repo placement:** Card editor.
- **Dependencies:** ARB-001, ARE-188, EDT-001.
- **Acceptance:**
  - [ ] Auto-numbering continues from existing markers (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (cloze syntax verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic selection handling is the Arabic-specific rule.

### EDT-004 Math input mode

- **Parent / sub-features:** EDT-001.
- **What it does:** the user picks the math input mode: plain text with delimiters (default) or a visual editor where available.
- **Rules and edge cases:**
  1. Both modes store the same delimiter format; switching modes never rewrites content.
  2. Formulas render LTR inside RTL text (ARB-004) in both modes.
  3. The visual editor is optional and degrades to plain text on old devices.
  4. Exam question fields use the same mode (ARE-270 solutions included).
- **Data:** Mode preference.
- **API and events:** Editor layer.
- **UI:** Mode picker.
- **Repo placement:** Card editor; settings.
- **Dependencies:** ARB-004, ARE-270, EDT-001.
- **Acceptance:**
  - [ ] Content survives a mode switch unchanged (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built as a setting.
- **Arabic and RTL:** LTR formula embedding is the Arabic-specific rule.

### EDT-005 Media embed defaults

- **Parent / sub-features:** DGN-003.
- **What it does:** the user sets default media behavior in cards: images inline (default), audio as a player, and autoplay off always.
- **Rules and edge cases:**
  1. Autoplay is off in every surface and not configurable, for accessibility and data reasons (DGN-003).
  2. Image sizing defaults to fit-width; full-size opens on tap.
  3. Audio players show duration and speed control (ARE-181 player conventions).
  4. The defaults apply to card fields, exam questions and feedback alike.
- **Data:** Embed preferences.
- **API and events:** Media pipeline.
- **UI:** Embed defaults section.
- **Repo placement:** Card editor; media pipeline; settings.
- **Dependencies:** ARE-093, ARE-181, DGN-003, EDT-001.
- **Acceptance:**
  - [ ] No surface autoplays audio (manual check).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Player layout mirrors in RTL (LAN-002).

### EDT-006 Editor keyboard-first mode

- **Parent / sub-features:** KBD-001.
- **What it does:** a mode where every editor action has a shortcut and fields navigate by keyboard only, aligned with ACC-025.
- **Rules and edge cases:**
  1. Field-to-field movement, cloze wrap (EDT-003) and save all bind in the KBD-001 registry.
  2. The mode shows the shortcut hints inline next to actions.
  3. RTL editing follows the platform's caret behavior; the app never overrides it (ARB-001).
  4. The mode is per device.
- **Data:** Mode flag.
- **API and events:** Local store.
- **UI:** Keyboard-first toggle; inline hints.
- **Repo placement:** Card editor; settings.
- **Dependencies:** ACC-025, ARB-001, EDT-003, KBD-001.
- **Acceptance:**
  - [ ] Every editor action lists a binding in the registry (CI check).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Caret behavior rule is the Arabic-specific note.
