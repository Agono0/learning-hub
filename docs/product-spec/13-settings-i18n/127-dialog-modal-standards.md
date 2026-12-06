# 13.127 Dialog and modal behavior standards (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DLG-001, DLG-002, DLG-003, DLG-004, DLG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DLG-001 Modal use policy

- **Parent / sub-features:** NVG-001.
- **What it does:** modals open only for decisions that block progress; everything else uses inline surfaces; the policy lists per surface type.
- **Rules and edge cases:**
  1. The policy table lists which flows may modal (destructive confirms, required choices) and which never may (tips, upsells, which do not exist anyway).
  2. Every modal dismisses by an explicit control; backdrop dismissal follows per-modal registry flags.
  3. Nested modals never exceed one level, tested.
  4. The policy renders in the docs with the registry.
  5. Violations fail UI review checklist, stated in the contributing docs.
- **Data:** Modal registry.
- **API and events:** Layout system.
- **UI:** Modals.
- **Repo placement:** Global.
- **Dependencies:** EDT-004, NVG-001.
- **Acceptance:**
  - [ ] Registry complete (CI test).
  - [ ] Nesting limit (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DLG-002 Dialog accessibility contract

- **Parent / sub-features:** DLG-001.
- **What it does:** every dialog traps focus, labels itself, returns focus on close, and announces to screen readers.
- **Rules and edge cases:**
  1. Focus trap and return test per dialog in the registry.
  2. Dialogs label with their title; confirmation dialogs state the action in the label.
  3. Escape closes where the registry allows, announced to readers.
  4. Contrast and motion rules (ACC block) apply to dialogs and their backdrops.
  5. The contract documents in the design system docs (TDS block).
- **Data:** None.
- **API and events:** Layout system.
- **UI:** Dialogs.
- **Repo placement:** Global.
- **Dependencies:** ACC-002, ACC-004, DLG-001, TDS-001.
- **Acceptance:**
  - [ ] Focus trap (UI test set).
  - [ ] Announcements (manual pass).
- **Test plan:** UI; manual.
- **Sources:** WCAG knowledge; repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic announcements localize.

### DLG-003 Confirm dialog standards

- **Parent / sub-features:** DLG-001.
- **What it does:** confirm dialogs name the action and its target, put the destructive verb on the button, and never use bare yes/no.
- **Rules and edge cases:**
  1. Button labels carry the verb (Delete deck, Discard changes); the standard lists per action type.
  2. Destructive confirms follow TRS-002 levels.
  3. The target names in the dialog body with counts where applicable.
  4. The default focus sits on the safe action for destructive dialogs.
  5. Standards render in both locales' docs.
- **Data:** None.
- **API and events:** Layout system.
- **UI:** Confirm dialogs.
- **Repo placement:** Global.
- **Dependencies:** DLG-001, DLG-002, TRS-002.
- **Acceptance:**
  - [ ] Verb labeling (UI test sweep).
  - [ ] Safe default focus (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic verb forms reviewed.

### DLG-004 Blocking and progress dialogs

- **Parent / sub-features:** DLG-001.
- **What it does:** long operations show progress dialogs with cancel where safe; indeterminate states say so and never fake progress.
- **Rules and edge cases:**
  1. Determinate operations show real percentages from actual counts.
  2. Indeterminate operations show elapsed time and a plain busy statement.
  3. Cancel appears only where cancellation is safe; otherwise the dialog says why it cannot cancel.
  4. Dialogs surviving beyond a threshold (30 seconds `proposal`) add a details line with what is happening.
  5. Progress dialogs never appear for background tasks (SLP-001 surfaces them instead).
- **Data:** None.
- **API and events:** Layout system.
- **UI:** Progress dialogs.
- **Repo placement:** Global.
- **Dependencies:** DLG-001, SLP-001.
- **Acceptance:**
  - [ ] No fake progress (unit test).
  - [ ] Cancel safety (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DLG-005 Dialog stacking with interruptions

- **Parent / sub-features:** DLG-001.
- **What it does:** interruptions (calls, app switch) with a dialog open preserve dialog state on return; exam dialogs follow exam rules first.
- **Rules and edge cases:**
  1. State preservation is tested per registered dialog.
  2. Exam timer dialogs (ARE-454 warnings) follow the exam's own policies over generic rules, stated.
  3. On return, the dialog re-renders fresh state rather than stale snapshots.
  4. If the underlying item changed (sync), the dialog updates or closes with a notice, per registry behavior.
  5. The behavior documents per dialog class.
- **Data:** None.
- **API and events:** Layout system; OS lifecycle.
- **UI:** Dialog behavior.
- **Repo placement:** Global.
- **Dependencies:** ARE-454, DLG-001, SLP-003, SYN-001.
- **Acceptance:**
  - [ ] State preservation (UI test).
  - [ ] Fresh re-render (unit test).
- **Test plan:** UI; unit.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
