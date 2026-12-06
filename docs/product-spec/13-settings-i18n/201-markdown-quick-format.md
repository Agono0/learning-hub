# 13.201 Markdown quick format display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MRT-001, MRT-002, MRT-003, MRT-004, MRT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MRT block: typing markdown-style shortcuts (like a hash for a heading or a dash for a list) that convert inline while typing, their scope, undo and display rules. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MRT-001 Quick format trigger set

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Quick format.
- **What it does:** a fixed set of markdown-style triggers converts to formatting while typing; the set documents per editor and never grows silently.
- **Rules and edge cases:**
  1. The set: heading levels, bullet and numbered lists, quote, divider, code line; the list documents in help.
  2. Triggers fire only at line start followed by a space, so literal text mid-line never converts, tested.
  3. The set is identical across note and card editors, tested on each.
  4. New triggers require a spec change, documented.
  5. The feature toggles in settings; default on.
- **Data:** Per-device feature flag.
- **API and events:** Local persistence.
- **UI:** Inline conversion.
- **Repo placement:** Note editor; card editor.
- **Dependencies:** EDT-001, STG-001.
- **Acceptance:**
  - [ ] Trigger set (unit tests).
  - [ ] Line-start-only (unit test).
- **Test plan:** Unit.
- **Sources:** Common markdown conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Triggers are symbol-based and direction-neutral; conversion correct in RTL paragraphs.

### MRT-002 Conversion display and undo

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Quick format.
- **What it does:** a conversion shows its result immediately and one undo returns the literal typed characters.
- **Rules and edge cases:**
  1. The conversion animates subtly per motion settings (TRX rules), never a hard cut, tested.
  2. One undo restores exactly the typed characters, including the trigger, tested.
  3. Continued typing after a conversion accepts it; no confirmation step exists, documented.
  4. The converted block behaves like any manually formatted block afterward, tested.
  5. The docs state conversions are display-level; the stored text is the formatted block, not the trigger characters.
- **Data:** Formatted blocks.
- **API and events:** Local persistence.
- **UI:** Inline conversion.
- **Repo placement:** Note editor; card editor.
- **Dependencies:** MRT-001, TRX-001.
- **Acceptance:**
  - [ ] Undo fidelity (unit test).
  - [ ] Post-conversion behavior (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Undo restores trigger characters in RTL context correctly.

### MRT-003 Pasted and imported text exemption

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Quick format.
- **What it does:** triggers fire only for live typing; pasted, imported and synced text never re-triggers conversions.
- **Rules and edge cases:**
  1. Pasted text renders per the paste rules (PLM) without quick-format conversion, enforced.
  2. Imported documents convert by the import rules, not by live triggers, documented.
  3. Synced content from other devices never re-triggers on render, enforced.
  4. Dictation input follows the same rules as typing for trigger purposes, documented.
  5. The exemptions list in the editor help article.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Editors.
- **Repo placement:** All editors.
- **Dependencies:** MRT-001, PLM-001.
- **Acceptance:**
  - [ ] Paste exemption (unit test).
  - [ ] Sync exemption (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### MRT-004 Literal trigger escape

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Quick format.
- **What it does:** learners can keep trigger characters literally: undo after conversion, or a documented escape before the space.
- **Rules and edge cases:**
  1. Undo after conversion keeps the literal characters permanently for that line, tested.
  2. A documented escape (backslash before the trigger) prevents conversion, tested.
  3. Code-formatted lines never convert triggers inside them, enforced.
  4. The escape and undo paths list in help with examples.
  5. The feature-off setting (MRT-001) disables all triggers globally, tested.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Editors.
- **Repo placement:** All editors.
- **Dependencies:** MRT-001, MRT-002.
- **Acceptance:**
  - [ ] Escape behavior (unit test).
  - [ ] Code-line exemption (unit test).
- **Test plan:** Unit.
- **Sources:** Common markdown conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Escape works identically in RTL text.

### MRT-005 Quick format discoverability

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Quick format.
- **What it does:** the trigger set is discoverable: a first-conversion hint explains what happened, and the full list lives in help.
- **Rules and edge cases:**
  1. The first conversion shows a one-line hint naming the trigger and how to undo, with a do-not-show-again choice, tested.
  2. The hint never repeats for the same trigger once dismissed, tested.
  3. The formatting toolbar offers the same formats as buttons for discoverability (TLB rules), documented.
  4. Help lists every trigger with a before-and-after example per locale.
  5. No trigger requires memorization to use the editor; all formats exist in menus, stated.
- **Data:** Hint dismissal flags.
- **API and events:** Local persistence.
- **UI:** Hints; toolbar.
- **Repo placement:** All editors; help.
- **Dependencies:** MRT-001, TLB-001.
- **Acceptance:**
  - [ ] Hint behavior (UI test).
  - [ ] Menu parity (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint and examples localize in both locales.
