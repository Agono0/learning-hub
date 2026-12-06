# 13.198 Paste-as menu display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PLM-001, PLM-002, PLM-003, PLM-004, PLM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PLM block: the paste-options menu in editors (paste rich, paste plain text, paste as link), its defaults and its handling of clipboard content types. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PLM-001 Paste options contract

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Paste options.
- **What it does:** editors offer paste as rich content and paste as plain text; the default and the menu contents document per editor.
- **Rules and edge cases:**
  1. Every rich editor offers: paste (rich), paste as plain text; the menu shows both with a documented default, tested.
  2. The default is paste rich; the learner can flip the default in settings, tested.
  3. Plain-text paste strips all formatting, including links, keeping link text only, documented.
  4. The menu respects the clipboard's actual content; text-only clipboards show one option, tested.
  5. Keyboard users reach both options through documented shortcuts (KBD rules).
- **Data:** Per-device default flag.
- **API and events:** Local persistence.
- **UI:** Paste menu.
- **Repo placement:** All rich editors.
- **Dependencies:** EDT-001, KBD-001, STG-001.
- **Acceptance:**
  - [ ] Menu contents (UI tests).
  - [ ] Default flip (UI test).
- **Test plan:** UI.
- **Sources:** Platform clipboard knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Menu labels localize.

### PLM-002 Paste as link behavior

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Paste options.
- **What it does:** pasting a URL over selected text offers paste-as-link; pasting an internal record reference offers a chip insert per the link-chip rules.
- **Rules and edge cases:**
  1. A URL pasted over selected text offers to link the selection instead of replacing it, tested.
  2. Internal record references paste as link chips (KLN rules) where the editor supports chips, tested.
  3. Plain-text paste of a URL inserts the URL text as-is, tested.
  4. The menu never fetches link titles from the network at paste time; titles resolve per the remote-content rules (RMU), enforced.
  5. The behaviors list in the editor help article.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Paste menu.
- **Repo placement:** All rich editors.
- **Dependencies:** KLN-001, PLM-001, RMU-001.
- **Acceptance:**
  - [ ] Link-over-selection (UI test).
  - [ ] No paste-time fetch (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** URL text stays LTR inside RTL paragraphs (bidi rules).

### PLM-003 Clipboard privacy display

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Paste options.
- **What it does:** the app reads the clipboard only on explicit paste actions; where the platform shows paste notifications, the docs explain them.
- **Rules and edge cases:**
  1. The app never reads the clipboard in the background or on editor focus, enforced.
  2. Platform paste notifications (where the OS shows them) are expected and explained in help, documented per platform.
  3. The app never sends clipboard content anywhere; paste is a local operation, enforced.
  4. A clear-clipboard suggestion never appears; clipboard management belongs to the OS, stated.
  5. The privacy stance lists in the privacy help article.
- **Data:** None.
- **API and events:** Platform clipboard.
- **UI:** Help article.
- **Repo placement:** Editors; help.
- **Dependencies:** PLM-001.
- **Acceptance:**
  - [ ] Paste-only reads (code review check).
  - [ ] Help accuracy (copy review).
- **Test plan:** Code review; release process.
- **Sources:** Platform clipboard knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### PLM-004 Pasting structured content

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Paste options.
- **What it does:** pasted tables, lists and media convert into the editor's native blocks with documented fidelity limits.
- **Rules and edge cases:**
  1. Tables paste as native tables where the editor supports them, else as a simplified row list with a note, tested.
  2. Lists keep their nesting up to the editor's documented depth limit; deeper nesting flattens with a notice.
  3. Pasted images store as local media copies (MED rules), never hotlinks, enforced.
  4. Content the editor cannot represent drops with a paste-report note saying what was dropped, tested.
  5. The fidelity limits list in help per content type.
- **Data:** Pasted content becomes native rows.
- **API and events:** Local persistence.
- **UI:** Paste report.
- **Repo placement:** All rich editors.
- **Dependencies:** MED-001, PLM-001, TBL-001.
- **Acceptance:**
  - [ ] Conversion behavior (unit tests).
  - [ ] Drop reporting (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notices localize; RTL table conversion correct.

### PLM-005 Paste in locked and shared contexts

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Paste options.
- **What it does:** paste behaves identically in locked sections and shared records; content pasted into a locked record inherits its protection immediately.
- **Rules and edge cases:**
  1. Content pasted into a locked record is protected by the lock the moment it lands (LCK rules), enforced.
  2. Pasting into a shared record follows the share's edit rights (SHS rules), enforced.
  3. The paste menu shows no special variants for these contexts; protection is automatic, documented.
  4. Pasting content copied from a locked record into an unlocked one warns once per session that content is leaving the lock, tested.
  5. The behaviors list in the locked-section help article.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Paste menu; warning.
- **Repo placement:** Editors; locked section; shared records.
- **Dependencies:** LCK-001, PLM-001, SHS-001.
- **Acceptance:**
  - [ ] Immediate protection (unit test).
  - [ ] Leaving-lock warning (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Warning text localizes.
