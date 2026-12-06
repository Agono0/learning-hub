# 13.151 Haptics and tactile feedback (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HTS-001, HTS-002, HTS-003, HTS-004, HTS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HTS block: haptic feedback on capable devices (review grading, timer events, confirmations), its levels and per-event choices. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HTS-001 Haptic level model

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Haptics.
- **What it does:** the learner chooses the haptic level: off, subtle, or standard; the level applies app-wide with per-event refinements.
- **Rules and edge cases:**
  1. The default follows the platform setting; the app choice overrides per device.
  2. Off disables all app haptics; it never changes platform-level haptics outside the app, stated.
  3. Subtle reduces intensity where the platform API supports intensity; otherwise it reduces event coverage, documented.
  4. The level persists per device and never syncs (hardware differs).
  5. The docs list which platforms support which level features.
- **Data:** Per-device level flag.
- **API and events:** Platform haptics APIs.
- **UI:** Level chooser.
- **Repo placement:** Settings -> Accessibility -> Haptics.
- **Dependencies:** ACC-001, SND-002.
- **Acceptance:**
  - [ ] Per-device only (code review check).
  - [ ] Off disables fully (manual device test).
- **Test plan:** Code review; manual.
- **Sources:** Platform haptics conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HTS-002 Per-event haptic choices

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Haptics.
- **What it does:** haptic events (answer graded, timer milestone, session complete, destructive confirm) toggle individually within the chosen level.
- **Rules and edge cases:**
  1. Each event lists with a one-line description of when it fires.
  2. Answer-graded haptics never differ between correct and incorrect in subtle mode; in standard mode the difference documents, with a note about discretion.
  3. Destructive-confirm haptics stay on at subtle level minimum unless haptics are fully off, documented as a safety choice.
  4. Event choices persist per device.
  5. The event list lives in settings; surfaces never add undocumented haptics (code review item).
- **Data:** Per-device event flags.
- **API and events:** Platform haptics APIs.
- **UI:** Event toggles.
- **Repo placement:** Settings -> Accessibility -> Haptics.
- **Dependencies:** DLG-002, HTS-001.
- **Acceptance:**
  - [ ] Event coverage documented (code review check).
  - [ ] Safety floor honored (manual device test).
- **Test plan:** Code review; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Event labels localize.

### HTS-003 Haptics during focus and exams

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Haptics.
- **What it does:** focus sessions and exam attempts follow their own haptic policy: minimal by default, configurable per context.
- **Rules and edge cases:**
  1. Focus context defaults to timer events only; exam context defaults to none except time warnings, documented.
  2. The learner configures each context independently.
  3. Proctored or live sessions (ARE-221) follow the exam's stated device policy; the app states when its settings yield to that policy.
  4. Context choices persist per device.
  5. The interaction documents in both Haptics and Focus settings.
- **Data:** Per-device context flags.
- **API and events:** Platform haptics APIs.
- **UI:** Context choosers.
- **Repo placement:** Settings -> Accessibility -> Haptics; Settings -> Focus.
- **Dependencies:** ARE-221, FCS-002, HTS-001.
- **Acceptance:**
  - [ ] Context defaults (unit test).
  - [ ] Policy-yield statement (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HTS-004 Haptic test surface

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Haptics.
- **What it does:** the settings surface offers a test area that plays each haptic event so the learner can feel choices before applying them.
- **Rules and edge cases:**
  1. The test area plays the real event patterns at the current level.
  2. Testing works only on haptic-capable devices; incapable devices show an explanatory state, not disabled mystery, documented.
  3. The test area requires no data and writes nothing.
  4. Events play in the documented order with labels.
  5. The surface links from each event toggle.
- **Data:** None.
- **API and events:** Platform haptics APIs.
- **UI:** Test area.
- **Repo placement:** Settings -> Accessibility -> Haptics.
- **Dependencies:** HTS-001, HTS-002.
- **Acceptance:**
  - [ ] Real pattern playback (manual device test).
  - [ ] Incapable-device explanation (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform haptics conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HTS-005 Haptics and reduce-sensory interaction

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Haptics.
- **What it does:** haptics interact with reduce-motion and sensory-reduction settings; a combined sensory profile documents the effective behavior.
- **Rules and edge cases:**
  1. Reduce-motion (ACC-003) does not change haptics; the settings copy states they are independent channels.
  2. A combined quiet profile (focus suppression plus haptics off plus sounds off) is one tap from the haptics surface, linking to scenes (SCN block).
  3. The effective-behavior summary lists what is on and off across channels, generated from actual settings.
  4. The docs state platform-level accessibility settings always win over app settings.
  5. The summary updates live as settings change.
- **Data:** None beyond settings flags.
- **API and events:** Platform APIs.
- **UI:** Sensory summary.
- **Repo placement:** Settings -> Accessibility -> Haptics; Settings -> Accessibility.
- **Dependencies:** ACC-003, SCN-001, SND-002.
- **Acceptance:**
  - [ ] Summary accuracy (UI test).
  - [ ] Platform precedence statement (copy check).
- **Test plan:** UI; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
