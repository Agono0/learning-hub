# 13.104 Autocorrect and input assistance settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ACR-001, ACR-002, ACR-003, ACR-004, ACR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ACR-001 Per-language autocorrect

- **Parent / sub-features:** KBD-002.
- **What it does:** autocorrect, autocomplete and spellcheck toggle per language, following OS input settings where the platform delegates them.
- **Rules and edge cases:**
  1. Each language row shows the three toggles with their platform-delegated state where applicable.
  2. Arabic fields default spellcheck off for vocalized text where the platform's checker mishandles diacritics, stated with the reason.
  3. The toggles never affect exam answer grading (ARE-076 rules grade on defined normalization, not OS spellcheck).
  4. Settings apply to app fields immediately.
  5. Per-language choices sync per account.
- **Data:** Input prefs per language.
- **API and events:** OS input APIs; language module.
- **UI:** Input settings per language.
- **Repo placement:** Settings; language.
- **Dependencies:** ARE-076, KBD-002, LNG-001, RTL-004.
- **Acceptance:**
  - [ ] Per-language state applies (UI test).
  - [ ] Grading unaffected (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (language verified); research diacritics-keyboard-inventory-09.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic defaults documented with reasons.

### ACR-002 Diacritic-aware suggestions

- **Parent / sub-features:** ACR-001.
- **What it does:** Arabic input suggestions tolerate missing diacritics: typing skeleton letters surfaces vocalized candidates from the learner's decks.
- **Rules and edge cases:**
  1. Suggestions rank learner-deck vocabulary above generic lexicon entries.
  2. Suggestions never auto-apply; every suggestion is a tap.
  3. The feature states it draws on deck content, with a privacy note that nothing leaves the device.
  4. The suggestion bar disables per field where the learner sets it (password-like fields never suggest).
  5. Performance on large decks is bounded by an indexed lookup (verified language module chunking).
- **Data:** Suggestion index from deck content.
- **API and events:** Language module.
- **UI:** Suggestion bar.
- **Repo placement:** Input fields; study.
- **Dependencies:** ACR-001, LNG-001, RTL-004.
- **Acceptance:**
  - [ ] Deck vocabulary ranked first (unit test).
  - [ ] No auto-apply (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (language verified); research diacritics-keyboard-inventory-09.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### ACR-003 Character-level input aids

- **Parent / sub-features:** ACR-001.
- **What it does:** long-press and toolbar affordances for Arabic-specific characters (tanwin, shadda, dagger alif) list with their Unicode names.
- **Rules and edge cases:**
  1. The toolbar set is customizable; the default set is documented per research.
  2. Each aid shows the character's name in the current locale.
  3. Aids work in every app text field, including exam answers.
  4. The character picker records recent characters per device, not synced, stated.
  5. Aids never inject hidden formatting characters.
- **Data:** Toolbar config; recents on device.
- **API and events:** Language module.
- **UI:** Character toolbar.
- **Repo placement:** Input fields; settings; language.
- **Dependencies:** ACR-001, KBD-001.
- **Acceptance:**
  - [ ] Aids in all fields (UI test).
  - [ ] No hidden characters (unit test).
- **Test plan:** UI; unit.
- **Sources:** Research diacritics-keyboard-inventory-09.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### ACR-004 Input assistance in exams

- **Parent / sub-features:** ACR-001.
- **What it does:** exams define which input aids are available per question; the player shows only allowed aids, stated pre-start.
- **Rules and edge cases:**
  1. The exam's aid policy lists on the pre-start screen (ARE-248).
  2. Disabling suggestions for a spelling section is a per-section exam setting.
  3. The policy never blocks OS-level keyboard basics (clipboard, navigation).
  4. Aid usage is not tracked or reported; no integrity flags attach to typing aids.
  5. Self-exams always allow all aids (ARE-231 rules).
- **Data:** Aid policy per exam.
- **API and events:** Exam routes; language module.
- **UI:** Aid policy displays.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ACR-001, ARE-231, ARE-248.
- **Acceptance:**
  - [ ] Policy enforced per section (UI test).
  - [ ] No aid tracking (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ACR-005 Learning-from-corrections option

- **Parent / sub-features:** ACR-001.
- **What it does:** an opt-in list keeps words the learner repeatedly corrects, offering them as dictionary additions.
- **Rules and edge cases:**
  1. The list is opt-in, off by default, local-only, stated in the toggle copy.
  2. Entries offer add-to-dictionary and dismiss; nothing auto-adds.
  3. The list caps at 200 entries, oldest dropping, stated.
  4. Clearing the list is one action in the same screen.
  5. The list never syncs and never appears in exports.
- **Data:** Correction list on device.
- **API and events:** Language module.
- **UI:** Corrections list.
- **Repo placement:** Settings; language.
- **Dependencies:** ACR-001, DIC-001.
- **Acceptance:**
  - [ ] Opt-in default off (UI test).
  - [ ] Cap behavior (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
