# 13.169 Tab bar behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TLB-001, TLB-002, TLB-003, TLB-004, TLB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TLB block: the bottom tab bar on mobile layouts, its destinations, badges and labels. Related: sidebar (SBR block) on wide layouts. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TLB-001 Tab destinations

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Tab bar.
- **What it does:** the tab bar holds the learner's chosen destinations (home, library, review, stats, more) within documented limits.
- **Rules and edge cases:**
  1. The bar holds three to five destinations; the catalog lists eligible destinations per platform.
  2. The more tab is fixed last and holds the rest, documented.
  3. Choices persist per device with a sync opt-in.
  4. Every destination keeps its full label; icon-only tabs are not offered on the bar, stated (accessibility).
  5. The current tab marks with more than color (icon weight plus label emphasis), per ACC rules.
- **Data:** Per-device tab rows.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Tab editor.
- **Repo placement:** Settings -> Appearance -> Tab bar.
- **Dependencies:** ACC-002, SBR-002, SYN-001.
- **Acceptance:**
  - [ ] Limit enforcement (unit test).
  - [ ] Non-color marking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform conventions; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab labels localize; bar order flips per ARE-033.

### TLB-002 Tab badges

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Tab bar.
- **What it does:** tabs show badges (due counts, unread workspace items) per the learner's choices, following the SBR-003 badge rules.
- **Rules and edge cases:**
  1. Badges toggle per tab; counts follow SBR-003 style and cap rules.
  2. The review tab badge reads the due queue (fsrs selector), documented.
  3. Badges never combine into a total on the more tab unless the learner enables it.
  4. The choice persists per device.
  5. Badge counts compute locally; nothing leaves the device (SBR-003 rule).
- **Data:** Per-device badge flags.
- **API and events:** Local counts.
- **UI:** Badge toggles.
- **Repo placement:** Settings -> Appearance -> Tab bar.
- **Dependencies:** RDR-005, SBR-003, TLB-001.
- **Acceptance:**
  - [ ] Cap rendering (UI test).
  - [ ] Local computation (code review check).
- **Test plan:** UI; code review.
- **Sources:** fsrs.ts anchor for the due queue.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numerals follow SET-013.

### TLB-003 Tab bar visibility on scroll

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Tab bar.
- **What it does:** the tab bar can hide on scroll down and return on scroll up; the learner chooses per platform.
- **Rules and edge cases:**
  1. Choices: always visible or auto-hide; default always visible.
  2. Auto-hide never activates during text entry or while a sheet is open, documented.
  3. The bar returns on scroll up, tap near the edge, or focus navigation, per ACC rules.
  4. The choice persists per device.
  5. Hiding never blocks navigation; the menu route always exists (MNU-001).
- **Data:** Per-device visibility flag.
- **API and events:** Local persistence.
- **UI:** Visibility chooser.
- **Repo placement:** Settings -> Appearance -> Tab bar.
- **Dependencies:** ACC-002, MNU-001, TLB-001.
- **Acceptance:**
  - [ ] Entry-time stability (UI test).
  - [ ] Return paths (UI tests).
- **Test plan:** UI.
- **Sources:** Platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TLB-004 Tab state restoration

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Tab bar.
- **What it does:** each tab keeps its own navigation stack; the learner chooses whether tabs restore their stack or reset to the tab root on switch.
- **Rules and edge cases:**
  1. Choices: restore stacks or reset on switch; default restore, documented.
  2. Reset-on-switch applies to forward navigation; the active record keeps its unsaved-state protection (JRN rules) either way.
  3. Double-tap on the active tab pops to its root, per platform convention, documented.
  4. The choice persists per device.
  5. The docs state restoration is convenience, never a data guarantee.
- **Data:** Per-device restoration flag.
- **API and events:** Local navigation state.
- **UI:** Restoration chooser.
- **Repo placement:** Settings -> Appearance -> Tab bar.
- **Dependencies:** JRN-001, TLB-001, WND-002.
- **Acceptance:**
  - [ ] Unsaved-state protection (unit test).
  - [ ] Double-tap behavior (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TLB-005 Landscape and foldable behavior

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Tab bar.
- **What it does:** on wide states (landscape tablets, foldables) the tab bar converts to a rail or the sidebar per layout rules; the learner chooses the conversion.
- **Rules and edge cases:**
  1. Choices: rail (icons with labels) or full sidebar (SBR block); default rail, documented.
  2. The conversion follows layout width (TBL rules), not device model lists.
  3. The choice persists per device.
  4. Badges and labels carry over per the chosen surface's rules.
  5. The docs state the conversion is presentation; destinations stay identical.
- **Data:** Per-device conversion flag.
- **API and events:** Local persistence.
- **UI:** Conversion chooser.
- **Repo placement:** Settings -> Appearance -> Tab bar.
- **Dependencies:** SBR-001, TBL-001, TLB-001.
- **Acceptance:**
  - [ ] Width-based conversion (UI test).
  - [ ] Destination parity (UI test).
- **Test plan:** UI.
- **Sources:** Platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rail docks on the trailing edge per ARE-033.
