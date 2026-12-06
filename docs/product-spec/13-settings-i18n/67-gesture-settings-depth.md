# 13.67 Gesture settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GST-001, GST-002, GST-003, GST-004, GST-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GST-001 Review swipe action mapping

- **Parent / sub-features:** QCK-003.
- **What it does:** the four review swipes map to the four ratings, with left-right assignment following QCK-003 RTL mirroring and an explicit inversion toggle.
- **Rules and edge cases:**
  1. The mapping screen shows a live animation per direction in the current locale.
  2. Inversion swaps horizontal assignments only; vertical swipes stay fixed.
  3. The mapping applies instantly to open sessions without losing state.
  4. Screen reader users get the same mapping as rotor actions (ACC block), announced.
  5. The mapping syncs per account.
- **Data:** Gesture map in settings store.
- **API and events:** Review module.
- **UI:** Mapping editor.
- **Repo placement:** Settings; review.
- **Dependencies:** ACC-001, QCK-003.
- **Acceptance:**
  - [ ] Inversion swaps horizontals only (unit test).
  - [ ] Rotor actions match mapping (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (review verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring follows QCK-003 automatically.

### GST-002 Swipe sensitivity and dead zones

- **Parent / sub-features:** GST-001.
- **What it does:** swipe recognition has a sensitivity slider and edge dead zones so case grips do not trigger actions.
- **Rules and edge cases:**
  1. Sensitivity has 5 steps (`proposal`) with a practice area showing recognized swipes live.
  2. Edge dead zones are on by default at 16 points (`proposal`) and adjustable to zero.
  3. Settings apply globally to review, lists and decks; no per-screen overrides.
  4. The practice area works offline and shows the recognized gesture by name.
  5. The settings sync per account.
- **Data:** Sensitivity values in settings store.
- **API and events:** Local.
- **UI:** Sensitivity slider; practice area.
- **Repo placement:** Settings.
- **Dependencies:** GST-001.
- **Acceptance:**
  - [ ] Dead-zone swipes do not trigger (UI test).
  - [ ] Practice area names gestures correctly (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Practice area mirrors in RTL.

### GST-003 List swipe actions

- **Parent / sub-features:** GST-001.
- **What it does:** deck and note lists support swipe actions (archive, tag, delete) chosen per list from a fixed action set.
- **Rules and edge cases:**
  1. Delete requires the full swipe; partial swipes show actions without committing.
  2. Destructive swipes confirm inline with an undo snackbar (EDT block).
  3. The chosen actions show in a legend row on each list until dismissed.
  4. The mapping respects RTL mirroring (QCK-003).
  5. Choices sync per account.
- **Data:** List action map in settings store.
- **API and events:** Local.
- **UI:** Action pickers.
- **Repo placement:** Settings; lists.
- **Dependencies:** EDT-001, GST-001, QCK-003.
- **Acceptance:**
  - [ ] Partial swipe never deletes (UI test).
  - [ ] Undo restores the row (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring automatic.

### GST-004 Gesture conflicts with system gestures

- **Parent / sub-features:** GST-001.
- **What it does:** screens that conflict with system back gestures use edge dead zones (GST-002) and show a one-time hint.
- **Rules and edge cases:**
  1. The hint shows once per device, dismissible, with a settings link.
  2. Exam screens (ARE block) always prioritize the exam's own navigation over custom gestures.
  3. The conflict map (which screens use which edges) lists in help (HLP block).
  4. No screen disables the system back gesture itself, ever.
  5. Hint state never syncs; it is per device.
- **Data:** Hint state on device.
- **API and events:** Local.
- **UI:** Hint; help list.
- **Repo placement:** Global; help.
- **Dependencies:** GST-002, HLP-001.
- **Acceptance:**
  - [ ] System back always works (manual check).
  - [ ] Hint shows once (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint copy is a catalog entry.

### GST-005 Haptic feedback settings

- **Parent / sub-features:** GST-001.
- **What it does:** haptics for ratings, session end and errors are adjustable: full, subtle, or off, per category.
- **Rules and edge cases:**
  1. Off respects the OS-level haptic switch; the app never overrides it.
  2. Subtle mode reduces intensity where the platform supports it, otherwise reduces frequency, stated honestly.
  3. Error haptics stay distinguishable from success haptics in every mode except off.
  4. The setting syncs per account.
  5. A try-it row per category plays the pattern.
- **Data:** Haptic map in settings store.
- **API and events:** Platform haptics.
- **UI:** Haptic pickers; try rows.
- **Repo placement:** Settings.
- **Dependencies:** GST-001.
- **Acceptance:**
  - [ ] OS switch wins (manual check).
  - [ ] Try rows fire correct patterns (manual check).
- **Test plan:** Manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Category names are catalog entries.
