# 13.191 Page transition motion settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TRX-001, TRX-002, TRX-003, TRX-004, TRX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TRX block: the motion style of transitions between surfaces, the choices the learner gets, and how transition motion interacts with accessibility and power settings. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TRX-001 Transition style choices

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Transitions.
- **What it does:** the learner picks the transition style for moving between surfaces: full, subtle or none; the choice applies app-wide.
- **Rules and edge cases:**
  1. Choices: full (platform default motion), subtle (short fades), none (instant); default full.
  2. The choice applies to navigation pushes, modal presentations and tab switches alike, tested on each.
  3. The choice persists per device and can sync with settings sync (SYN rules), documented.
  4. The picker previews each style inline so the choice is informed, tested.
  5. The docs state transitions are cosmetic and never carry information.
- **Data:** Per-device style flag.
- **API and events:** Local persistence; sync.
- **UI:** Style picker.
- **Repo placement:** Settings -> Appearance -> Transitions.
- **Dependencies:** STG-001, SYN-001.
- **Acceptance:**
  - [ ] Cross-surface application (UI tests).
  - [ ] Picker preview (UI test).
- **Test plan:** UI.
- **Sources:** Platform motion knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker labels localize; motion direction follows RTL navigation rules.

### TRX-002 Reduced motion interaction

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Transitions.
- **What it does:** the system reduced-motion setting always wins over the app's transition choice; the settings surface shows when this happens.
- **Rules and edge cases:**
  1. When the device requests reduced motion, transitions run as subtle or none regardless of the app choice, enforced (ACC rules).
  2. The settings picker notes when the device setting is overriding, tested.
  3. The learner's stored choice remains intact for when the device setting lifts, documented.
  4. Reduced motion also covers decorative loops on surfaces, per the ACC block, stated.
  5. Help explains the difference between the app choice and the device setting in one short article.
- **Data:** None beyond TRX-001.
- **API and events:** None.
- **UI:** Picker note.
- **Repo placement:** Settings -> Appearance -> Transitions.
- **Dependencies:** ACC-001, TRX-001.
- **Acceptance:**
  - [ ] Override behavior (UI test).
  - [ ] Note display (UI test).
- **Test plan:** UI.
- **Sources:** WCAG knowledge; platform guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note text localizes.

### TRX-003 Transition direction in RTL

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Transitions.
- **What it does:** navigation motion mirrors correctly in RTL: forward and backward movements follow the reading direction of the active locale.
- **Rules and edge cases:**
  1. Push transitions enter from the trailing side of the reading direction, mirrored between LTR and RTL locales, tested.
  2. Back navigation reverses the same motion, never a hardcoded direction, tested.
  3. Mixed-direction screens follow the app language, not the content language (RTL rules), documented.
  4. Motion mirroring applies to the subtle style too, tested.
  5. The behaviors list in the RTL engineering notes.
- **Data:** None.
- **API and events:** None.
- **UI:** Navigation motion.
- **Repo placement:** Global navigation.
- **Dependencies:** RTL-001, TRX-001.
- **Acceptance:**
  - [ ] Mirrored motion (UI tests, both locales).
  - [ ] Back reversal (UI test).
- **Test plan:** UI.
- **Sources:** Platform RTL guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion mirrors under Arabic locale; verified on device.

### TRX-004 Transition performance contract

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Transitions.
- **What it does:** transitions hold a frame budget on the reference device; heavy surfaces defer non-essential work until the transition completes.
- **Rules and edge cases:**
  1. The contract: no dropped frames during a standard navigation transition on the reference device, stated.
  2. Surfaces defer heavy rendering (large lists, media decode) until the transition finishes, documented.
  3. If a surface cannot meet the budget, it uses the subtle style automatically and logs for the team, documented.
  4. Low-power mode further simplifies transitions per the power-saver rules, stated.
  5. The budget is a release checklist item, not a runtime toggle, documented.
- **Data:** None.
- **API and events:** None.
- **UI:** Navigation motion.
- **Repo placement:** Global navigation.
- **Dependencies:** LMP-001, TRX-001.
- **Acceptance:**
  - [ ] Frame budget (manual benchmark).
  - [ ] Defer behavior (code review check).
- **Test plan:** Manual; code review.
- **Sources:** Platform performance knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.

### TRX-005 Transition state restoration

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Transitions.
- **What it does:** an interrupted transition never loses state: navigating away mid-transition or backgrounding the app restores a coherent surface.
- **Rules and edge cases:**
  1. Interrupting a transition with another navigation resolves to the latest destination, never a stacked mess, tested.
  2. Backgrounding mid-transition resumes to the final state of the surface, not a half-rendered one, tested.
  3. State restoration after process death lands on the fully rendered surface with no transition replay, documented.
  4. Deep links during a transition queue until the surface settles, tested.
  5. The restoration rules list in the navigation contract (NVG rules).
- **Data:** Navigation state.
- **API and events:** Local persistence.
- **UI:** Navigation stack.
- **Repo placement:** Global navigation.
- **Dependencies:** NVG-001, TRX-001.
- **Acceptance:**
  - [ ] Interruption handling (UI tests).
  - [ ] Restoration (UI test).
- **Test plan:** UI.
- **Sources:** Platform lifecycle knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.
