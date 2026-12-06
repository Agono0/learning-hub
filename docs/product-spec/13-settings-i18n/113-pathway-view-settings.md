# 13.113 Pathway view settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PTH-001, PTH-002, PTH-003, PTH-004, PTH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PTH-001 Pathway definition display

- **Parent / sub-features:** WSH-001.
- **What it does:** a pathway is an ordered set of decks and exams toward a goal; the settings define how pathways display and order.
- **Rules and edge cases:**
  1. Pathways render as checkable sequences with per-step state (done, current, locked-why).
  2. Locked steps always state their unlock condition.
  3. The learner reorders custom pathways; curated ones state their fixed order with the reason.
  4. Pathway progress shows on the dashboard row the learner pins (DSH block).
  5. Pathways sync per account.
- **Data:** Pathway rows with step state.
- **API and events:** Local; exam routes.
- **UI:** Pathway views.
- **Repo placement:** Study; settings.
- **Dependencies:** DEK-001, DSH-001, GAM-001, WSH-001.
- **Acceptance:**
  - [ ] Step states correct (unit test).
  - [ ] Unlock conditions shown (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (exam-prep verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PTH-002 Exam-prep pathways

- **Parent / sub-features:** PTH-001.
- **What it does:** exam-prep plans (verified exam-prep module) render as pathways: plan phases as steps with their targets.
- **Rules and edge cases:**
  1. The pathway mirrors the plan's own math (PREP_DEFAULTS) without recomputing it.
  2. Plan changes update the pathway at the next view; the pathway never edits the plan.
  3. The pathway shows the plan's horizon and daily targets per step.
  4. Completing the plan marks the pathway done with the actual outcome line.
  5. The view links the plan's own screen for edits.
- **Data:** Computed from plan rows.
- **API and events:** Exam-prep module.
- **UI:** Prep pathway view.
- **Repo placement:** Study; exams.
- **Dependencies:** ARE-071, PTH-001.
- **Acceptance:**
  - [ ] Mirror matches plan (unit test).
  - [ ] No plan mutation from pathway (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Repo code (exam-prep verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PTH-003 Custom pathway builder

- **Parent / sub-features:** PTH-001.
- **What it does:** learners build their own pathways from decks, exams and milestones with drag ordering and per-step notes.
- **Rules and edge cases:**
  1. Steps reference existing content only; the builder never creates content.
  2. Removing referenced content marks the step broken with a fix action, never silently drops it.
  3. Notes render in both locales with bidi rules (RTL-004).
  4. The builder previews the pathway as it will display.
  5. Custom pathways export as text (RWS-004 pattern) and import with validation.
- **Data:** Custom pathway rows.
- **API and events:** Local content modules.
- **UI:** Pathway builder.
- **Repo placement:** Study; settings.
- **Dependencies:** PTH-001, RTL-004, RWS-004.
- **Acceptance:**
  - [ ] Broken-step handling (unit test).
  - [ ] Import validation (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes render bidi-safe.

### PTH-004 Pathway progress honesty

- **Parent / sub-features:** PTH-001.
- **What it does:** pathway progress reflects real completion states; skipping steps is allowed and shown, never hidden.
- **Rules and edge cases:**
  1. Skipped steps mark distinctly from completed ones.
  2. Progress percentages compute from step states, with the formula in the info text.
  3. Resetting a step states what state returns (content progress is untouched, only the checkmark).
  4. No confetti or reward framing gates on pathway completion; GAM rules apply.
  5. Stats screens show pathway lines as context, never as grades.
- **Data:** Step state rows.
- **API and events:** Local.
- **UI:** Progress displays.
- **Repo placement:** Study; stats.
- **Dependencies:** GAM-001, PTH-001, VCB-005.
- **Acceptance:**
  - [ ] Skip marking (UI test).
  - [ ] Reset scope (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PTH-005 Shared pathways in workspaces

- **Parent / sub-features:** PTH-001.
- **What it does:** teachers publish pathways to workspaces; members get a read-copy that tracks their own progress.
- **Rules and edge cases:**
  1. Published pathways version like blueprints (ARE-462 rules); member copies never mutate the source.
  2. Members see their own progress only; teachers see aggregate completion counts (ARE-308 privacy rules).
  3. Unpublishing keeps member copies with a source-removed marker.
  4. Pathway shares follow the channel rules (ARE-340) where shared beyond a workspace.
  5. Copy states pathways are guidance, not requirements, unless the workspace marks them required, which then displays.
- **Data:** Pathway share rows.
- **API and events:** Workspace routes; share routes.
- **UI:** Pathway library.
- **Repo placement:** Workspaces; study.
- **Dependencies:** ARE-308, ARE-340, ARE-462, PTH-001.
- **Acceptance:**
  - [ ] Copy independence (unit test).
  - [ ] Aggregate-only teacher view (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
