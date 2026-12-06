# 13.70 Editor preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: EDP-001, EDP-002, EDP-003, EDP-004, EDP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### EDP-001 Plain text versus rich editing default

- **Parent / sub-features:** SET-001.
- **What it does:** card and note editors default to plain text with optional rich mode per field; the default is a setting.
- **Rules and edge cases:**
  1. Plain mode stores exactly what is typed; rich mode sanitizes through the verified scan pipeline (html-scan).
  2. Switching a field from rich to plain offers strip-formatting or keep-source with a preview of both.
  3. The default applies to new fields; existing fields keep their mode.
  4. The setting syncs per account.
  5. Pasted content always passes the sanitizer regardless of mode.
- **Data:** Mode enum in settings store; mode per field.
- **API and events:** Editor module.
- **UI:** Mode toggle; default picker.
- **Repo placement:** Settings; editors.
- **Dependencies:** SET-001.
- **Acceptance:**
  - [ ] Sanitizer runs on paste in both modes (unit test).
  - [ ] Mode switch preview accurate (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (html-scan, cards verified).
- **Baseline:** [~] editors exist; [ ] mode default.
- **Arabic and RTL:** Both modes fully bidi-safe.

### EDP-002 Autocomplete and suggestions in editors

- **Parent / sub-features:** EDP-001.
- **What it does:** editors suggest existing tags, wiki-style note links and recent deck names as the learner types trigger characters.
- **Rules and edge cases:**
  1. Suggestions compute locally from indexed content (ANL-001 rules); no keystrokes leave the device.
  2. Each suggestion kind toggles separately.
  3. The suggestion list is keyboard and screen reader operable (ACC block).
  4. Suggestions never auto-insert without an explicit pick.
  5. Trigger characters are fixed (#, [[, @) and documented in help.
- **Data:** Per-kind toggles in settings store.
- **API and events:** Local index.
- **UI:** Suggestion list.
- **Repo placement:** Editors.
- **Dependencies:** ACC-001, ANL-001, EDP-001, HLP-001.
- **Acceptance:**
  - [ ] No network during suggestions (manual check).
  - [ ] Explicit pick required (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Trigger handling works in RTL text.

### EDP-003 Spellcheck and language tagging

- **Parent / sub-features:** EDP-001.
- **What it does:** fields tag with a language so platform spellcheck works per field; the tag defaults from content language settings (LPK-002).
- **Rules and edge cases:**
  1. The field language picker lists the learner's content languages first.
  2. Mixed-language fields use a multi tag that disables spellcheck squiggles, stated in help.
  3. The tag renders lang and dir attributes so assistive tech reads correctly.
  4. Auto-detection suggests a tag with an accept or keep choice; it never changes the tag silently.
  5. Tags export with content.
- **Data:** Language tag per field.
- **API and events:** Editor module.
- **UI:** Language picker.
- **Repo placement:** Editors.
- **Dependencies:** EDP-001, LPK-002.
- **Acceptance:**
  - [ ] lang attribute set per tag (unit test).
  - [ ] Auto-detect never silent (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Research (cldr).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic fields get lang ar with dir auto.

### EDP-004 Editor toolbar customization

- **Parent / sub-features:** EDP-001.
- **What it does:** the rich toolbar reorders and hides buttons; hidden functions stay reachable by keyboard (KBD block).
- **Rules and edge cases:**
  1. The toolbar keeps at least the formatting audit button (EDT block) always visible.
  2. Customization previews live above the editor.
  3. Reset restores the default layout in one action.
  4. Hidden-button state syncs per account.
  5. The toolbar wraps on narrow screens instead of overflowing.
- **Data:** Toolbar layout in settings store.
- **API and events:** Local.
- **UI:** Toolbar editor.
- **Repo placement:** Settings; editors.
- **Dependencies:** EDP-001, EDT-001, KBD-001.
- **Acceptance:**
  - [ ] Audit button cannot be hidden (UI test).
  - [ ] Wrap without overflow on fixtures (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Toolbar order mirrors in RTL.

### EDP-005 Auto-save and recovery in editors

- **Parent / sub-features:** EDP-001.
- **What it does:** editor drafts autosave every 2 seconds of idle (`proposal`) and survive crashes with a recovery prompt.
- **Rules and edge cases:**
  1. Recovered drafts show their age and a diff option against the last saved version.
  2. Drafts never sync; they are per device, stated in the recovery prompt.
  3. Discarding a draft confirms once and is final.
  4. Autosave pauses while the device storage is under pressure (STG-001 signals) and resumes after.
  5. The recovery prompt offers open, diff, discard; never auto-restores.
- **Data:** Draft rows on device.
- **API and events:** Local stores.
- **UI:** Recovery prompt.
- **Repo placement:** Editors.
- **Dependencies:** EDP-001, STG-001.
- **Acceptance:**
  - [ ] Draft survives forced kill (storage test).
  - [ ] Discard is final (handler test).
- **Test plan:** Storage; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
