# 13.139 Overlay and help-layer preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: OVL-001, OVL-002, OVL-003, OVL-004, OVL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the OVL block: behavior of overlay layers (coach marks, contextual help bubbles, onboarding hints) across surfaces. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### OVL-001 Coach mark visibility

- **Parent / sub-features:** Parent surface: Settings -> Help -> Overlays.
- **What it does:** the learner chooses whether coach marks appear for newly surfaced features, per device.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to on for new installs and off after the learner dismisses the first three, documented.
  2. Dismissed marks never reappear for the same feature version.
  3. A reset action replays all marks, listed per feature.
  4. Marks never cover primary actions; placement rules are documented.
  5. The choice takes effect immediately.
- **Data:** Per-device dismissal records.
- **API and events:** Local persistence.
- **UI:** Coach mark toggle; reset action.
- **Repo placement:** Settings -> Help -> Overlays.
- **Dependencies:** HLP-002, XPL-001.
- **Acceptance:**
  - [ ] No reappearance (unit test).
  - [ ] Placement rules (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks position per RTL (ARE-033).

### OVL-002 Contextual help bubbles

- **Parent / sub-features:** Parent surface: Settings -> Help -> Overlays.
- **What it does:** the learner chooses whether inline help bubbles appear next to complex controls, per surface group.
- **Rules and edge cases:**
  1. Groups are: study surfaces, management surfaces, settings surfaces; each toggles separately.
  2. Bubbles render on demand (tap the hint affordance) when the group is off.
  3. The affordance meets touch target rules (ACC-005).
  4. Bubble content lives in the help catalog (HLP block).
  5. The choice persists per device.
- **Data:** Per-device group flags.
- **API and events:** Reads the help catalog.
- **UI:** Bubble toggles per group.
- **Repo placement:** Settings -> Help -> Overlays.
- **Dependencies:** ACC-005, HLP-003, OVL-001.
- **Acceptance:**
  - [ ] Per-group independence (unit test).
  - [ ] On-demand fallback (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bubble text localizes.

### OVL-003 Onboarding hint replays

- **Parent / sub-features:** Parent surface: Settings -> Help -> Overlays.
- **What it does:** the learner can replay onboarding hint sequences per flow (first deck, first review, first import), with replay state tracked.
- **Rules and edge cases:**
  1. Replays list per flow with a completion indicator from the original run.
  2. Replaying never writes duplicate state (no new decks, no sample content).
  3. Replays run in the current locale.
  4. The replay list exists in Settings -> Help, not only on first-run surfaces.
  5. Replay availability is documented per flow.
- **Data:** Replay state records.
- **API and events:** Local persistence; onboarding flows.
- **UI:** Replay list.
- **Repo placement:** Settings -> Help -> Overlays.
- **Dependencies:** GST-001, OVL-001.
- **Acceptance:**
  - [ ] No duplicate state (unit test).
  - [ ] Locale matching (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic replays use the Arabic sequences.

### OVL-004 Overlay motion preferences

- **Parent / sub-features:** Parent surface: Settings -> Help -> Overlays.
- **What it does:** overlay animations (mark entrance, bubble pop) follow the reduce-motion setting with an overlay-specific override.
- **Rules and edge cases:**
  1. Reduce-motion (ACC-003) defaults overlays to instant appearance.
  2. The override allows instant overlays while other motion persists, per device.
  3. Focus moves to overlays per the dialog rules (DLG-002) regardless of motion.
  4. The override is documented as an accessibility accommodation.
  5. The choice takes effect immediately.
- **Data:** Per-device motion override flag.
- **API and events:** Local persistence.
- **UI:** Motion override toggle.
- **Repo placement:** Settings -> Help -> Overlays; Settings -> Accessibility.
- **Dependencies:** ACC-003, DLG-002, OVL-001.
- **Acceptance:**
  - [ ] Default follows ACC-003 (unit test).
  - [ ] Focus behavior unchanged (manual scripted pass).
- **Test plan:** Unit; manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### OVL-005 Overlay analytics exclusion

- **Parent / sub-features:** Parent surface: Settings -> Help -> Overlays.
- **What it does:** overlay interactions (dismissals, replays) never feed product analytics; the docs state this and the code enforces it.
- **Rules and edge cases:**
  1. Dismissal and replay records stay local; no event pipeline carries them.
  2. The privacy copy states overlays are not tracked.
  3. Aggregate counts for help content improvements come from the help catalog's own feedback, not overlays, documented.
  4. The exclusion covers crash-free diagnostics too (no overlay identifiers in diagnostic bundles).
  5. A code review check verifies no analytics calls from overlay modules.
- **Data:** None beyond local flags.
- **API and events:** Local persistence only.
- **UI:** Privacy copy in settings.
- **Repo placement:** Settings -> Help -> Overlays; Settings -> Privacy (copy only).
- **Dependencies:** OVL-001, OVL-003.
- **Acceptance:**
  - [ ] No analytics calls (code review check).
  - [ ] No identifiers in diagnostics (code review check).
- **Test plan:** Code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
