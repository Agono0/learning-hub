# 13.196 Haptic feedback levels (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HTL-001, HTL-002, HTL-003, HTL-004, HTL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HTL block: haptic feedback strength and which actions give tactile confirmation, per platform capability. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HTL-001 Haptic level choices

- **Parent / sub-features:** Parent surface: Settings -> Sound and haptics -> Haptics.
- **What it does:** the learner chooses haptic feedback strength: full, light or off; the choice applies app-wide where the device supports haptics.
- **Rules and edge cases:**
  1. Choices: full, light, off; default full on devices with haptic support.
  2. On devices without haptics the setting explains that and stays inert, tested.
  3. The choice persists per device; haptics never sync (a per-device comfort choice), documented.
  4. The setting lives beside sound settings but controls haptics only (SND rules stay separate).
  5. Changes apply immediately without restart, tested.
- **Data:** Per-device haptic level.
- **API and events:** Local persistence.
- **UI:** Level picker.
- **Repo placement:** Settings -> Sound and haptics.
- **Dependencies:** SND-001, STG-001.
- **Acceptance:**
  - [ ] Level application (manual device pass).
  - [ ] Unsupported-device display (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform haptics knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker labels localize.

### HTL-002 Haptic action set

- **Parent / sub-features:** Parent surface: Settings -> Sound and haptics -> Haptics.
- **What it does:** a fixed set of actions gives haptic confirmation: completing a task, reaching a goal, destructive-action warnings; the set documents per action.
- **Rules and edge cases:**
  1. The set: check-off completion, goal milestones, destructive-action warning pulses and timer end; the list documents in help.
  2. Destructive warnings use a distinct pattern from success confirmations, tested.
  3. No haptics fire for passive events (new content arriving, sync completing), enforced.
  4. The set never grows silently; additions require a spec change, documented.
  5. Patterns use the platform's standard haptic vocabulary, never custom long patterns, documented.
- **Data:** None.
- **API and events:** Platform haptics.
- **UI:** Haptic feedback.
- **Repo placement:** Global.
- **Dependencies:** HTL-001.
- **Acceptance:**
  - [ ] Action set (manual device pass).
  - [ ] Pattern distinction (manual device pass).
- **Test plan:** Manual.
- **Sources:** Platform haptics guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help list localizes.

### HTL-003 Haptics and system settings

- **Parent / sub-features:** Parent surface: Settings -> Sound and haptics -> Haptics.
- **What it does:** the device's own haptic and accessibility settings always win; the app never vibrates when the system says not to.
- **Rules and edge cases:**
  1. System-level haptic disable overrides every app setting, enforced at the platform layer.
  2. The settings surface notes when the system setting is overriding, tested.
  3. Silent mode interaction follows the platform contract, documented per platform.
  4. Reduced-motion settings do not affect haptics; the docs explain they are separate channels (ACC rules).
  5. Help lists the per-platform override behavior in one article.
- **Data:** None.
- **API and events:** Platform haptics.
- **UI:** Settings note.
- **Repo placement:** Settings -> Sound and haptics.
- **Dependencies:** ACC-001, HTL-001.
- **Acceptance:**
  - [ ] Override behavior (manual device pass).
  - [ ] Note display (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform haptics knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note text localizes.

### HTL-004 Haptics during exams and focus

- **Parent / sub-features:** Parent surface: Settings -> Sound and haptics -> Haptics.
- **What it does:** timed and focus contexts quiet haptics to essential warnings only, so tactile noise never distracts mid-session.
- **Rules and edge cases:**
  1. During timed sessions and focus mode, only destructive warnings and timer-end haptics fire; success haptics hold, tested.
  2. Held haptics do not replay after the session; they simply do not fire, documented.
  3. The learner can allow full haptics in focus mode through the focus mode settings (FCS rules), documented.
  4. Exam contexts follow their own rules where an exam forbids feedback; the stricter wins, stated.
  5. The behaviors list in the haptics help article.
- **Data:** None.
- **API and events:** Platform haptics.
- **UI:** Haptic feedback.
- **Repo placement:** Focus mode; timed sessions.
- **Dependencies:** FCS-001, HTL-001, HTL-002.
- **Acceptance:**
  - [ ] Quieting behavior (manual device pass).
  - [ ] No replay (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Our design; platform knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### HTL-005 Haptic honesty in help

- **Parent / sub-features:** Parent surface: Settings -> Sound and haptics -> Haptics.
- **What it does:** the docs describe exactly which actions vibrate and why; no haptic ever carries information that has no visual equivalent.
- **Rules and edge cases:**
  1. Every haptic action has a visual or audible equivalent state, enforced (ACC rules).
  2. The help article lists the haptic set with one line each on purpose, kept in sync with HTL-002 by copy review.
  3. Haptics never encode hidden meanings (patterns as secret signals), stated.
  4. The docs note haptics may increase battery use slightly, marked as an estimate [unverified] where quantified.
  5. Feedback about haptics routes to the standard feedback channel, documented.
- **Data:** None.
- **API and events:** None.
- **UI:** Help article.
- **Repo placement:** Help.
- **Dependencies:** ACC-001, HTL-002.
- **Acceptance:**
  - [ ] List accuracy (copy review).
  - [ ] Equivalent states (code review check).
- **Test plan:** Release process; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help article ships in both locales.
