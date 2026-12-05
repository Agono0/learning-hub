# 15.23 Feature flags and rollouts

**Status:** reachable - `packages/core/src/flags/evaluate.ts` exists and the import graph reaches it; `packages/core/tests/flags-evaluate.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the feature-flag surface: how a new capability is gated, rolled out to a share of workspaces, and turned off safely, plus what the operator sees while a rollout runs. Operator surfaces are `18-operator-dashboard.md` (OPS-001 to OPS-003); the kill switch for a misbehaving integration is OPS-003; audit is `19-audit-log.md` (PRM-040).

Read in the tree before writing:

- No flag table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- `18-operator-dashboard.md` OPS-003 owns disabling a misbehaving integration instance; a flag kill here is platform-wide and code-level, a different action, and this file states the difference instead of re-owning that one.
- Flags must be cheap to check: the check runs on request paths, so the design states a cached, in-process evaluation with a stated staleness bound.

### FFL-001 A flag gates a capability, and the check is a cached in-process read

- **Parent / sub-features:** root of 15.23. Children FFL-002 (rollouts), FFL-003 (kill and cleanup).
- **What it does:** A named flag decides whether a capability is on for a workspace, and the decision is read from a cached snapshot with a stated staleness bound, never a per-request query.
- **Rules and edge cases:**
  - 1. A flag has a name, a description of what it gates, an owner and a created date, and every flag is listed in one place, so an unnamed or ownerless flag cannot exist.
  - 2. The evaluation reads a cached snapshot refreshed on a stated interval, so a flag check adds no database read to a request; the staleness bound is stated, and a flag change takes effect within it.
  - 3. A flag defaults to off, and a capability behind a flag must behave exactly as if the capability did not exist when the flag is off: no UI affordance, no route, no event, per the same hidden-not-error rule as a plan gate (ENT-001).
  - 4. A flag check that cannot reach the cache uses the last snapshot, and a missing flag in the snapshot is off, so a store outage fails closed, never open.
  - 5. Both the server and the client read the same snapshot, so a flagged feature cannot render a button the server would refuse.
  - 6. A flag states which surfaces it gates, and a flag with no surface left is flagged for cleanup (FFL-003).
  - 7. A test asserts an off flag hides the route, the UI and the event for the gated capability.
  - 8. A test stops the store and asserts evaluation falls back to the last snapshot and a missing flag reads as off.
  - 9. A test asserts a flag change takes effect within the stated interval.
- **Data:** `feature_flags(id, name, description, owner, created_at, state JSON)` (`new`), migration number placeholder.
- **API and events:** `GET /api/flags` (operator), evaluation is internal (`new`). Events `flag.changed`.
- **UI:** the operator flag list.
- **Repo placement:** core `packages/core/src/flags/evaluate.ts` (`new`), web route (`new`), tests (`new`).
- **Dependencies:** OPS-001, ENT-001.
- **Acceptance:**
  - [ ] Every flag has a name, description, owner and date.
  - [ ] Evaluation is a cached read with a stated staleness bound.
  - [ ] Off means the capability does not exist on any surface.
  - [ ] A store outage fails closed.
  - [ ] Server and client read the same snapshot.
- **Test plan:** a hidden-when-off test across route, UI and event; an outage test; a propagation-time test.
- **Sources:** our design.
- **Baseline:** `[ ]` no flag row exists.
- **Arabic and RTL:** The operator list is English-only by design; flag names stay Latin.

### FFL-002 A rollout turns a flag on for a stated share, workspace by workspace

- **Parent / sub-features:** FFL-001. Children FFL-002.1 (the share), FFL-002.2 (specific workspaces).
- **What it does:** A flag can roll out to a stated percentage of workspaces, to a named list, or to everyone, and the operator sees exactly which workspaces have it before each step.
- **Rules and edge cases:**
  - 1. A percentage rollout assigns each workspace deterministically from the workspace id, so the same workspace keeps the same answer as the percentage rises, and rising from 10 to 25 percent never takes the flag away from a workspace that had it.
  - 2. The rollout screen shows the count of workspaces that would gain the flag at the next step before the step is taken, so a jump from 10 to 100 percent is a visible, chosen leap.
  - 3. A named list can include or exclude specific workspaces, and an explicit inclusion or exclusion wins over the percentage, so a beta customer or a known-bad case is handled by name.
  - 4. Every change to the share or the list writes an audit row with the operator, the before and after values and the reason (PRM-040).
  - 5. A rollout step that coincides with an incident is visible: the flag list shows the change history next to the current share, so an operator correlating a regression sees what changed when.
  - 6. A test assigns workspaces at 10 percent, raises to 25, and asserts no workspace lost the flag.
  - 7. A test asserts the screen's predicted count matches the actual assignment.
  - 8. A test asserts an inclusion and an exclusion each beat the percentage.
- **Data:** the flag row's state field (FFL-001).
- **API and events:** `POST /api/flags/:id/rollout` (`new`). Events `flag.rollout.changed`.
- **UI:** the rollout screen with its predicted count and change history.
- **Repo placement:** core `packages/core/src/flags/rollout.ts` (`new`), tests (`new`).
- **Dependencies:** FFL-001, PRM-040, OPS-001.
- **Acceptance:**
  - [ ] Assignment is deterministic and monotone in the percentage.
  - [ ] The predicted count is shown before each step.
  - [ ] Named inclusions and exclusions beat the percentage.
  - [ ] Every change is audited with a reason.
  - [ ] The change history sits next to the current share.
- **Test plan:** a monotonicity test; a prediction test; an override test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no rollout state exists.
- **Arabic and RTL:** The operator screen is English-only by design.

### FFL-003 A flag can be killed in one step, and a dead flag is removed on a stated clock

- **Parent / sub-features:** FFL-001. Children FFL-003.1 (the kill), FFL-003.2 (cleanup).
- **What it does:** Any flag can be set to off for everyone in one action with immediate effect inside the staleness bound, and a flag that has been fully on or fully off for a stated period is listed for removal from the code.
- **Rules and edge cases:**
  - 1. The kill action sets the flag off for every workspace, overrides every inclusion and percentage, and states that it is the action to take during an incident; it writes an audit row with the reason.
  - 2. A kill is reversible, and re-enabling returns to the exact share and list from before the kill, which the audit trail preserves, so an incident response does not destroy the rollout plan.
  - 3. The kill action is one step and needs no typed confirmation, because it only turns things off; the screen says why it is the one flag action without a confirmation.
  - 4. A flag fully on or fully off for a stated period appears on a cleanup list with its age, and removing it from the code is a stated part of finishing the feature, so flags do not pile up.
  - 5. A flag removed from the code while still present in the snapshot reads as off on old clients and is harmless, per the fail-closed rule (FFL-001).
  - 6. A test kills a flag and asserts every workspace reads off within the staleness bound.
  - 7. A test re-enables and asserts the prior share and list return.
  - 8. A test asserts the cleanup list shows a stale fully-on flag with its age.
- **Data:** the flag row's state and audit fields (FFL-001).
- **API and events:** `POST /api/flags/:id/kill` (`new`). Events `flag.killed`, `flag.unkilled`.
- **UI:** the kill action and the cleanup list.
- **Repo placement:** core `packages/core/src/flags/rollout.ts` (`new`), tests (`new`).
- **Dependencies:** FFL-001, FFL-002, PRM-040.
- **Acceptance:**
  - [ ] Kill is one step, immediate within the staleness bound, and audited.
  - [ ] Re-enabling restores the prior share and list.
  - [ ] The no-confirmation choice is stated on the screen.
  - [ ] Stale flags appear on a cleanup list with their age.
  - [ ] A removed flag fails closed on old clients.
- **Test plan:** a kill test; a restore test; a cleanup-list test; a removed-flag test.
- **Sources:** our design.
- **Baseline:** `[ ]` no kill or cleanup state exists.
- **Arabic and RTL:** The operator screens are English-only by design.
