# 13.73 Spaced repetition advanced settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SPC-001, SPC-002, SPC-003, SPC-004, SPC-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SPC-001 FSRS parameter visibility

- **Parent / sub-features:** SET-039.
- **What it does:** the advanced scheduling screen shows the current FSRS parameters, including decay (verified default 0.1542), with plain-language meaning per parameter.
- **Rules and edge cases:**
  1. Parameters are read-only unless the learner runs the optimizer or enters custom values (SPC-002).
  2. Each parameter links a help article written for non-experts (HLP block).
  3. The screen shows which decks use defaults versus custom parameters.
  4. Parameter changes log with timestamps so support can reconstruct history.
  5. The screen warns honestly that wrong parameters degrade scheduling.
- **Data:** Parameter rows per deck group.
- **API and events:** FSRS module.
- **UI:** Parameter view.
- **Repo placement:** Settings; study; advanced.
- **Dependencies:** HLP-001, SET-039.
- **Acceptance:**
  - [ ] Displayed decay equals stored value (unit test).
  - [ ] Change log records edits (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Parameter descriptions are catalog entries.

### SPC-002 Optimizer runs

- **Parent / sub-features:** SPC-001.
- **What it does:** the optimizer (verified `fsrs-optimizer.ts`) runs on demand over review history, with a minimum-history gate and a results diff before applying.
- **Rules and edge cases:**
  1. The gate requires 1000 reviews (`proposal`) and shows the current count.
  2. Results show old versus new parameters and predicted workload change, with apply or discard.
  3. Applying re-optimizes scheduling going forward; existing intervals never shift retroactively.
  4. Runs are per deck group; a global run covers groups using defaults.
  5. The optimizer runs fully offline.
- **Data:** Optimizer run rows.
- **API and events:** Optimizer module.
- **UI:** Run flow; results diff.
- **Repo placement:** Settings; study; advanced.
- **Dependencies:** SET-039, SPC-001.
- **Acceptance:**
  - [ ] Under-gate run refused with count (handler test).
  - [ ] Apply changes only future scheduling (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (optimizer verified).
- **Baseline:** [~] optimizer exists; [ ] run UI.
- **Arabic and RTL:** Diff numbers localize.

### SPC-003 Learning steps for new cards

- **Parent / sub-features:** SPC-001.
- **What it does:** new-card learning steps (for example 10 minutes, 1 day) are editable per deck group with validation.
- **Rules and edge cases:**
  1. Steps validate: ascending, at least one step, none longer than 30 days (`proposal`).
  2. Changing steps applies to cards entering learning after the change; in-learning cards keep their step list.
  3. The screen previews a sample schedule with the current steps using verified interval formatting.
  4. Reset restores the FSRS default flow.
  5. Steps sync per account.
- **Data:** Step lists per deck group.
- **API and events:** FSRS module; deck routes.
- **UI:** Step editor; preview.
- **Repo placement:** Settings; study.
- **Dependencies:** DEK-001, SET-039, SPC-001.
- **Acceptance:**
  - [ ] Invalid steps refuse with named error (unit test).
  - [ ] In-learning cards unaffected (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Interval strings localize via formatInterval.

### SPC-004 Maximum interval cap

- **Parent / sub-features:** SPC-001.
- **What it does:** a per-deck-group maximum interval caps how far apart reviews grow, defaulting to the FSRS natural maximum.
- **Rules and edge cases:**
  1. The cap validates between 30 days and 36500 days (`proposal`) with the reason range shown.
  2. Lowering the cap affects future scheduling only, stated before saving.
  3. Cards already beyond the cap schedule at the cap on their next review, listed as affected count.
  4. The forecast view (verified forecastNext30Days) reflects the cap immediately.
  5. The cap syncs per account.
- **Data:** Cap value per deck group.
- **API and events:** FSRS module.
- **UI:** Cap editor; affected count.
- **Repo placement:** Settings; study.
- **Dependencies:** RDS-005, SET-039, SPC-001.
- **Acceptance:**
  - [ ] Out-of-range cap refused (unit test).
  - [ ] Forecast reflects new cap (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SPC-005 Load balancing across days

- **Parent / sub-features:** SPC-001.
- **What it does:** an optional balancer nudges scheduled due dates within a small window to flatten daily load.
- **Rules and edge cases:**
  1. The nudge window is plus or minus 2 days (`proposal`) and shows on the toggle.
  2. The balancer never moves a card past its cap (SPC-004) or before its minimum interval.
  3. The forecast view shows balanced versus unbalanced curves before enabling.
  4. The balancer is off by default; enabling states that FSRS timing research favors exactness, honestly.
  5. Weekend rules (ARE-335) apply to balancing only when the learner enabled that planning option.
- **Data:** Balancer flag per account.
- **API and events:** FSRS module.
- **UI:** Balancer toggle; curve preview.
- **Repo placement:** Settings; study; advanced.
- **Dependencies:** ARE-335, RDS-005, SPC-004.
- **Acceptance:**
  - [ ] Nudges stay within the window (unit test).
  - [ ] Preview curves compute from fixtures (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
