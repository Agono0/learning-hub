# 13.170 Multi-step wizard behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: STP-001, STP-002, STP-003, STP-004, STP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the STP block: multi-step flows (import wizard, workspace setup, rollover) and their shared behavior contract: progress, back-navigation, resume. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### STP-001 Wizard progress contract

- **Parent / sub-features:** Parent surface: documented in Settings -> Help -> Flows.
- **What it does:** every multi-step wizard shows its step count and current position with named steps, never bare dots only.
- **Rules and edge cases:**
  1. The progress indicator lists step names with the current step marked; completed steps show their completion.
  2. Steps state their required versus optional inputs before the learner starts the step, documented.
  3. The contract is invariant across wizards, tested per wizard.
  4. The indicator announces step changes to screen readers (ACC-002).
  5. Long wizards (over five steps) offer a summary-first view, documented.
- **Data:** Wizard state.
- **API and events:** Flow state.
- **UI:** Progress indicator.
- **Repo placement:** All wizard surfaces.
- **Dependencies:** ACC-002, OVL-001.
- **Acceptance:**
  - [ ] Per-wizard contract tests (UI test set).
  - [ ] Step announcements (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Step names localize; indicator direction flips per ARE-033.

### STP-002 Back-navigation and data retention

- **Parent / sub-features:** Parent surface: documented in Settings -> Help -> Flows.
- **What it does:** moving back in a wizard keeps entered data; the contract states what persists per wizard and what validates again.
- **Rules and edge cases:**
  1. Back-navigation never discards entered values within the session, enforced.
  2. Steps re-validate on return when earlier choices changed their inputs; the re-validation states why.
  3. The final review step lists all choices before commit (DLG pattern).
  4. Cancel asks whether to save a draft where the wizard supports drafts (FRM-005), documented per wizard.
  5. The contract documents per wizard in help.
- **Data:** Wizard state.
- **API and events:** Flow state.
- **UI:** Navigation chrome.
- **Repo placement:** All wizard surfaces.
- **Dependencies:** DLG-002, FRM-005, STP-001.
- **Acceptance:**
  - [ ] No data loss (UI tests).
  - [ ] Review-before-commit (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STP-003 Wizard resume

- **Parent / sub-features:** Parent surface: documented in Settings -> Help -> Flows.
- **What it does:** wizards that support drafts resume where they left; the resume offer states the draft age and the step it resumes to.
- **Rules and edge cases:**
  1. Resume offers on re-entry with the draft age (FRM-005 retention).
  2. Resuming re-validates external state (for example, a window that closed), with changes listed.
  3. Expired drafts state their expiry plainly and offer restart.
  4. The resume behavior documents per wizard.
  5. Drafts never resume into a changed flow silently; version mismatch offers restart, stated.
- **Data:** Draft rows.
- **API and events:** Flow state; local persistence.
- **UI:** Resume offers.
- **Repo placement:** All wizard surfaces.
- **Dependencies:** FRM-005, JRN-001, STP-002.
- **Acceptance:**
  - [ ] Re-validation on resume (unit test).
  - [ ] Version-mismatch handling (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STP-004 Wizard error recovery

- **Parent / sub-features:** Parent surface: documented in Settings -> Help -> Flows.
- **What it does:** step errors (failed writes, validation) recover in place: the step re-renders with the error and the data intact.
- **Rules and edge cases:**
  1. Errors render per ERR guidance: what failed, what to do, one retry action.
  2. Retry never duplicates committed side effects; idempotency is a documented requirement per wizard.
  3. Unrecoverable errors offer save-draft-and-exit where drafts are supported, otherwise a plain explanation.
  4. Errors log to diagnostics without content (DGN rules).
  5. The recovery behavior tests per wizard.
- **Data:** Diagnostics entries.
- **API and events:** Flow state.
- **UI:** Error states.
- **Repo placement:** All wizard surfaces.
- **Dependencies:** DGN-001, STP-002, STP-003.
- **Acceptance:**
  - [ ] In-place recovery (UI test).
  - [ ] Idempotent retry (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Error copy ships in both locales.

### STP-005 Wizard completion and receipts

- **Parent / sub-features:** Parent surface: documented in Settings -> Help -> Flows.
- **What it does:** on completion the wizard shows a receipt: what was created or changed, with links to the results and the undo path where one exists.
- **Rules and edge cases:**
  1. The receipt lists created items by name with their destinations.
  2. Undo paths state their scope and window (DTA rules) where they exist; irreversible commits say so plainly.
  3. The receipt persists in the relevant history surface (imports history, rollover record).
  4. The receipt offers the natural next action, one only, documented.
  5. Completion haptics and sounds follow HTS and SND settings.
- **Data:** Receipt rows.
- **API and events:** Flow state.
- **UI:** Completion surface.
- **Repo placement:** All wizard surfaces.
- **Dependencies:** DTA-003, HTS-002, STP-001.
- **Acceptance:**
  - [ ] Receipt accuracy (UI test).
  - [ ] Undo scope statement (copy check).
- **Test plan:** UI; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
