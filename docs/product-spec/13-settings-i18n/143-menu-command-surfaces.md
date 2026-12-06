# 13.143 Menu and command surfaces (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MNU-001, MNU-002, MNU-003, MNU-004, MNU-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MNU block: the app menu, overflow menus and command palette surfaces, their contents and behavior preferences. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MNU-001 App menu structure

- **Parent / sub-features:** Parent surface: Settings -> General -> Menus.
- **What it does:** the app menu's section structure is fixed and documented; the learner chooses only the ordering of favorite destinations at the top.
- **Rules and edge cases:**
  1. The menu keeps fixed sections (navigate, create, tools, help); favorites sit above them.
  2. Favorites hold up to five destinations, set by pinning from any surface.
  3. Pinning is per device; a sync opt-in exists under Sync settings.
  4. The menu states its keyboard shortcut (KBD-004) on its own header.
  5. The docs state the fixed sections never hide; only favorites personalize.
- **Data:** Per-device favorites list.
- **API and events:** Local persistence.
- **UI:** Favorites pinning.
- **Repo placement:** Settings -> General -> Menus; app menu.
- **Dependencies:** KBD-004, SBR-002, SYN-001.
- **Acceptance:**
  - [ ] Favorites cap (unit test).
  - [ ] Fixed sections always present (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Menu labels localize; order flips per ARE-033.

### MNU-002 Overflow menu density

- **Parent / sub-features:** Parent surface: Settings -> General -> Menus.
- **What it does:** overflow (three-dot) menus offer density choices: comfortable with descriptions or compact with labels only.
- **Rules and edge cases:**
  1. The default is comfortable; compact is per device.
  2. Descriptions come from the action catalog (HLP block); compact hides them, never removes the action.
  3. Dangerous actions keep their confirmation copy regardless of density, per DLG rules.
  4. The choice takes effect immediately across surfaces.
  5. The docs state density never changes what an action does.
- **Data:** Per-device density flag.
- **API and events:** Reads the action catalog.
- **UI:** Density chooser.
- **Repo placement:** Settings -> General -> Menus.
- **Dependencies:** DLG-002, HLP-003, MDE-003.
- **Acceptance:**
  - [ ] Confirmation preserved in compact (UI test).
  - [ ] Catalog-sourced descriptions (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Descriptions localize.

### MNU-003 Command palette behavior

- **Parent / sub-features:** Parent surface: Settings -> General -> Menus.
- **What it does:** the command palette searches actions, records and help; the learner chooses which scopes participate and the result ordering.
- **Rules and edge cases:**
  1. Scopes toggle individually: actions, records, help articles; default all on.
  2. Ordering choices are by-relevance or actions-first; default relevance.
  3. Record results respect locked-record privacy (LCK rules), showing type only.
  4. The palette's recent-commands list is local-only and clearable.
  5. The palette shortcut lists in KBD-004 and on the palette's empty state.
- **Data:** Per-device scope flags; local recent list.
- **API and events:** Searches local indexes and the help catalog.
- **UI:** Palette scope chooser.
- **Repo placement:** Settings -> General -> Menus; command palette.
- **Dependencies:** KBD-004, LCK-001, SRH-001.
- **Acceptance:**
  - [ ] Scope toggling (unit test).
  - [ ] Locked-record masking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Palette search covers Arabic action labels (SRH block).

### MNU-004 Menu accelerators and hints

- **Parent / sub-features:** Parent surface: Settings -> General -> Menus.
- **What it does:** the learner chooses whether menus show keyboard shortcut hints inline, and whether underlined accelerator keys are active on desktop platforms.
- **Rules and edge cases:**
  1. Hint display toggles per device, default on.
  2. Accelerators follow platform convention and disable where the platform does not support them, documented.
  3. Hints render from the same shortcut registry as KBD-004, so they never drift, enforced by a shared source.
  4. Custom shortcuts (KBD block) reflect in hints immediately.
  5. The docs state hints are display-only; the registry is the source of truth.
- **Data:** Per-device hint flags.
- **API and events:** Reads the shortcut registry.
- **UI:** Hint toggles.
- **Repo placement:** Settings -> General -> Menus; Settings -> Keyboard.
- **Dependencies:** KBD-001, KBD-004, MNU-003.
- **Acceptance:**
  - [ ] Registry-sourced hints (code review check).
  - [ ] Custom shortcut reflection (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hints localize; key names follow platform conventions.

### MNU-005 Destructive action placement

- **Parent / sub-features:** Parent surface: Settings -> General -> Menus.
- **What it does:** destructive actions (delete, reset, void) always group at the bottom of menus with separation; the rule is fixed and documented, not a preference.
- **Rules and edge cases:**
  1. The grouping is invariant across density and mode choices, tested.
  2. Destructive labels render in the danger color from the design tokens (contrast-verified), never red text on red backgrounds.
  3. Every destructive action carries its consequence summary in the menu itself, one line, before the confirmation dialog.
  4. The docs state this placement cannot be overridden by any other preference.
  5. Audit: a UI test asserts grouping across a documented surface matrix.
- **Data:** None.
- **API and events:** Reads the action catalog.
- **UI:** Menu rendering rules.
- **Repo placement:** All menu surfaces.
- **Dependencies:** DLG-002, DTA-004, MNU-002.
- **Acceptance:**
  - [ ] Grouping matrix test (UI test set).
  - [ ] Contrast on danger color (unit test via design-tokens).
- **Test plan:** UI; unit.
- **Sources:** WCAG knowledge; design-tokens.ts anchors.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic labels keep the same placement rules per ARE-033.
