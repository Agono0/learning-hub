# 15.11 Operator runbooks and incident response

Header: repo read at branch head `b35cf2ab` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what an operator does when something in the hosted surface breaks: the runbook for each background job, the incident states, the customer notice, and the post-incident record. It is internal-facing but it is part of the product spec because every promise in 15 depends on these jobs running.

Read in the tree before writing:

- `apps/worker/src/` holds the background work: `index.ts`, `telemetry.ts`, `league-room.ts`, `study-room.ts`, `boss-raid.ts`, `raid-validation.ts`, `signed-request.ts` (`HEADER_KEY`, `HEADER_TS`, `HEADER_SIG`, `EXPECTED_HOST` failing closed), `validation.ts` and `body.ts`.
- `packages/core/src/notification-center/` and `notification_log` are the delivery path and its record.
- The jobs this file covers are the ones introduced by this folder: retention (RET-001), export expiry (XAR-003), export deletion (RET-004), domain verification and certificates (SDO-001, SDO-002), digests (RPT-002) and the billing state walk (BIL-004).
- No runbook, incident or status table exists. Every entry here is `[ ]` new.

### OPS-001 Every background job has a runbook with a named owner action

- **Parent / sub-features:** root of 15.11. Children OPS-002 (incidents), OPS-003 (notice).
- **What it does:** Each job has a short runbook: what it does, how to tell it is running, how to run it by hand, what happens if it is late, and what to check first when it fails.
- **Rules and edge cases:**
  - 1. The runbook list is generated from the job registry, so a new job without a runbook fails the build.
  - 2. Each runbook states the job's schedule, its expected duration, and the age at which a missing run is a problem.
  - 3. "Run by hand" is a stated action with the same code path as the schedule, never a separate script that can drift.
  - 4. A late job's user-visible effect is stated in one sentence, because that sentence becomes the support answer.
  - 5. A failing job's first three checks are listed in order, with the log fields to look at.
  - 6. A job that must not run twice says so, and the runbook names its lock (RET-002 rule 2).
  - 7. The runbook states what a safe retry looks like and what to verify after it.
  - 8. A runbook is written before the job ships, and a test asserts every registered job has one.
  - 9. The runbook links to the health row that shows the job's state (RPT-001), so an operator starts from the same number a customer sees.
  - 10. A runbook is reviewed when the job's code changes, and the review is recorded on the change.
- **Data:** runbook documents in the repo, and a `job_registry` entry per job (`new`).
- **API and events:** none public.
- **UI:** none.
- **Repo placement:** `apps/worker/src/` (exists), `docs/runbooks/` (`new`), a build test (`new`).
- **Dependencies:** RET-001, XAR-003, SDO-001, RPT-002, BIL-004.
- **Acceptance:**
  - [ ] Every registered job has a runbook and the build fails without one.
  - [ ] Each runbook states schedule, duration and the age that counts as missing.
  - [ ] Manual run uses the same code path as the schedule.
  - [ ] The lock is named where a job must not run twice.
  - [ ] The runbook links to the health row.
- **Test plan:** a registry-versus-runbook build test; a manual-run parity test; a lock-naming check.
- **Sources:** our design; the worker's existing jobs are read in `apps/worker/src/`.
- **Baseline:** `[ ]` no runbook exists.
- **Arabic and RTL:** Runbooks are internal English; no product surface is affected.

### OPS-002 An incident has a state, a start time and one place to look

- **Parent / sub-features:** OPS-001. Children OPS-002.1 (states), OPS-002.2 (timeline).
- **What it does:** An incident is opened with a severity, a start time and the affected surface, it moves through stated states, and its timeline is the record a post-incident write-up is built from.
- **Rules and edge cases:**
  - 1. Severities are stated by user effect, not by internal alarm level: total outage, a hosted feature refusing writes, degraded performance, and a single workspace affected.
  - 2. States are open, mitigated, resolved, and the time of each transition is recorded automatically rather than typed later.
  - 3. The affected surface is one of the job names from the registry or a named route group, so an incident points at something an operator can act on.
  - 4. An incident links the health rows and the log query it was found from, so the next person starts where the first one did.
  - 5. A single-workspace incident records the workspace id and never its content.
  - 6. Resolution requires a stated check that the user-visible effect is gone, not only that an alarm cleared.
  - 7. An incident that touches billing or a payment run is escalated to a named role, because money mistakes need a second pair of eyes.
  - 8. An incident opened by mistake is closed as invalid with a reason, not deleted, so the record shows the noise rate.
  - 9. A test drives an incident through the three states and asserts the recorded times and the required resolution check.
  - 10. The incident record is exportable for a review, and it never contains user content.
- **Data:** `incidents(id, severity, surface, started_at, mitigated_at, resolved_at, summary, workspace_id)` (`new`).
- **API and events:** internal. Events `incident.opened`, `incident.resolved`.
- **UI:** an operator incident list.
- **Repo placement:** core `packages/core/src/ops/incidents.ts` (`new`), tests (`new`).
- **Dependencies:** OPS-001, RPT-001, BIL-004.
- **Acceptance:**
  - [ ] Severity is stated by user effect.
  - [ ] Transition times are recorded automatically.
  - [ ] The surface is a job name or route group.
  - [ ] Resolution requires the user-visible check.
  - [ ] No user content is stored.
- **Test plan:** a three-state test; a resolution-check test; a content-absence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no incident record exists.
- **Arabic and RTL:** The operator list is left to right; no product surface is affected.

### OPS-003 A customer notice during an incident is short, dated and not repeated

- **Parent / sub-features:** OPS-002. Children OPS-003.1 (content), OPS-003.2 (frequency).
- **What it does:** When an incident affects a hosted feature, affected workspaces get one short notice with what is not working and whether their data is safe, and a second notice only when it is resolved or the situation changes.
- **Rules and edge cases:**
  - 1. The notice states the affected feature, whether reading and local work still function, and that nothing has been deleted, in that order.
  - 2. It is sent only to workspaces that the health data shows as affected, using the same affected-set computation as LIM-003 rule 3.
  - 3. It is delivered through the notification path and recorded in `notification_log`, so a duplicate is detectable.
  - 4. It never states a cause before one is known, and it never states a resolution time as a promise; a target time is labeled as a target.
  - 5. The resolution notice is the second and last for the same incident unless the situation changes, in which case the change is the reason for a third.
  - 6. The wording is a reviewed template per severity, not written fresh under pressure.
  - 7. A notice is never used to ask a customer to do anything that the runbook does not also state, because a support answer and a notice disagreeing is worse than silence.
  - 8. A test seeds an affected and an unaffected workspace and asserts one notice, its content order and the single resolution follow-up.
  - 9. The notice links to a status page section if one exists, and to the feature itself otherwise, never to an internal dashboard.
  - 10. A notice is translated, and the Arabic wording is reviewed alongside the English rather than machine-produced at send time.
- **Data:** notice records per incident and workspace (`new`), `notification_log` (`[~]`).
- **API and events:** internal send action. Events `incident.notice.sent`.
- **UI:** the notice in the app.
- **Repo placement:** core `packages/core/src/ops/notice.ts` (`new`), tests (`new`).
- **Dependencies:** OPS-002, NTF-001, LIM-003, RPT-001.
- **Acceptance:**
  - [ ] The notice states the feature, the local-work status and the data safety, in that order.
  - [ ] Only affected workspaces receive it.
  - [ ] No cause is stated before it is known.
  - [ ] One resolution notice, and a third only for a change.
  - [ ] The Arabic wording is reviewed, not generated at send.
- **Test plan:** an affected-versus-unaffected test; a content-order test; a duplicate test; a template review checklist.
- **Sources:** our design.
- **Baseline:** `[ ]` no incident notice exists.
- **Arabic and RTL:** The notice is translated and mirrors; the feature name is a product name and stays as authored.
