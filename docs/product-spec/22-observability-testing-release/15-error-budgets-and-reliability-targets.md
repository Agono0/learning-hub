# 22.15 Error budgets and reliability targets

**Status:** reachable - `packages/core/src/reliability/nightly.ts` exists and the import graph reaches it; `packages/core/tests/reliability-nightly.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-201..208 and REL-401..408. Grounded in `.github/workflows/ci.yml` (jobs `static`, `unit`, `e2e`, `ui`, `prod` and `gate`, with timeouts of 20, 30, 30, 40 and 45 minutes, read-only permissions, and a `gate` job that runs `if: always()`), `.github/workflows/nightly.yml` (cron `30 2 * * *`), and the pinning finding REL-402: `ci.yml` uses action tags while the other workflows pin commit SHAs. There is no reliability target, no budget and no on-call rota in the repo today; this file defines them and marks the numbers `proposal`. Nothing here promises a guaranteed uptime.

### REL-1701 One reliability target per surface, stated as a budget

- **Parent / sub-features:** REL-201, area 22. Children REL-1702 (outage), REL-1705 (breach).
- **What it does:** Each user-facing surface has one target and one budget, and the budget is what the team spends when it ships, not a promise made to users.
- **Rules and edge cases:**
  - 1. Surfaces are named once (`proposal`: web app, API, sync, notifications) and each carries one target for availability and one for latency.
  - 2. A target is expressed as allowed failure time per 30 days, so the budget is a number the team can spend.
  - 3. The target is an internal working number and the app never publishes it as a guarantee to users.
  - 4. A surface with no measurement yet is listed as unmeasured rather than given a target it cannot check.
  - 5. The target and the measurement source are stored together, so a target without a source cannot be added.
  - 6. Changing a target is recorded with the reason and the date, and a loosened target is flagged in the next review.
  - 7. The budget is per surface and is not pooled across surfaces, so a quiet week on notifications does not buy risk on the API.
  - 8. A test asserts that every surface in the list has both a target and a source.
- **Data:** `reliability_targets` (`new`): id, surface, kind (`'availability'` or `'latency'`), target_json, source, set_at, changed_reason.
- **API and events:** internal read only. Events: `reliability.target.set`, `reliability.target.changed` (`new`).
- **UI:** none in the learner app; an internal table.
- **Repo placement:** `packages/core/src/reliability/targets.ts` (`new`).
- **Dependencies:** REL-201, REL-101.
- **Acceptance:**
  - [ ] Every surface has one target and one measurement source.
  - [ ] A target without a source is refused.
  - [ ] A loosened target is flagged in the next review.
  - [ ] No target is published to users as a guarantee.
- **Test plan:** a completeness test over the surface list; a target-without-source refusal test; a change-record test.
- **Sources:** our design; the surfaces come from the app structure and the measurement from REL-101..108.
- **Baseline:** `[x]` `RELIABILITY_TARGETS` in `packages/core/src/reliability`: one target, window and measure per surface; `budgetState` turns it into an allowance and a spend share.
- **Arabic and RTL:** Not applicable to the learner app; the internal table uses Western numerals.

### REL-1702 What counts as an outage, and what does not

- **Parent / sub-features:** REL-1701, REL-502.
- **What it does:** An outage is defined before it happens, so a budget is not argued about during an incident.
- **Rules and edge cases:**
  - 1. An outage is a period where a named surface fails for a stated share of requests, or where a stated core action cannot complete at all.
  - 2. The core actions are listed (`proposal`: sign in, load the planner, start a session, submit a review) and anything not on the list is not an outage even when it is broken.
  - 3. Planned maintenance inside a stated window is excluded only when it was announced at least 24 hours ahead, and the exclusion is recorded.
  - 4. A single user's failure is not an outage; a fault affecting a stated share of requests is.
  - 5. A partial failure that degrades a feature but leaves the core actions working is recorded as a degradation, counted separately and not against the availability budget.
  - 6. An outage ends when the surface meets the target for a stated period (`proposal`: 15 minutes), not when someone declares it over.
  - 7. Each outage gets a start, an end, the surface, the share affected and a link to the incident record from REL-501.
  - 8. A test asserts that a single failed request does not open an outage.
- **Data:** `outages` (`new`): id, surface, started_at, ended_at, affected_share, kind (`'outage'` or `'degradation'`), incident_ref.
- **API and events:** internal. Events: `outage.opened`, `outage.closed` (`new`).
- **UI:** internal incident view only.
- **Repo placement:** `packages/core/src/reliability/outages.ts` (`new`).
- **Dependencies:** REL-1701, REL-501.
- **Acceptance:**
  - [ ] The core action list is fixed and stated.
  - [ ] A single user's failure is not an outage.
  - [ ] An outage ends by measurement, not by declaration.
  - [ ] A degradation is counted separately.
- **Test plan:** a single-failure negative test; an end-by-measurement test with a fake clock; a maintenance exclusion test.
- **Sources:** our design; the incident process is REL-501..508.
- **Baseline:** `[x]` `OUTAGE_DEFINITIONS` and `isOutage`: enough failures, a minimum share and a minimum duration, so a single failure is not an outage.
- **Arabic and RTL:** Not applicable to the learner app.

### REL-1703 The gate job is the only thing that may block a merge

- **Parent / sub-features:** REL-401, REL-402.
- **What it does:** The workflow's `gate` job decides whether a change may merge, and it is the only check with that power.
- **Rules and edge cases:**
  - 1. The blocking check is the `gate` job in `.github/workflows/ci.yml`, which runs with `if: always()` so it reports even when an earlier job failed.
  - 2. The `gate` job reads the results of `static`, `unit`, `e2e`, `ui` and `prod` and fails if any of them failed, so a skipped job cannot pass silently.
  - 3. The five upstream jobs have timeouts of 20, 30, 30, 40 and 45 minutes as they do today, and a job that times out is a failure for the gate.
  - 4. The workflow permissions stay read-only, and a job that needs more is called out in the change that adds it.
  - 5. A branch protection rule names the gate as required, and the rule is described in this entry so a change to it is visible in review.
  - 6. The gate never retries a failed job by itself; a re-run is a person's action and is recorded by the workflow.
  - 7. The gate result is linked from the pull request, so a reviewer does not have to open the workflow to see why a change is blocked.
  - 8. The pinning gap in REL-402 is repeated here: `ci.yml` uses action tags while the other workflows pin commit SHAs, so the gate's own actions are not pinned the same way.
- **Data:** no new table; the workflow files are the record.
- **API and events:** none.
- **UI:** pull request check list.
- **Repo placement:** `.github/workflows/ci.yml` (existing, unchanged by this entry).
- **Dependencies:** REL-401, REL-402.
- **Acceptance:**
  - [ ] The gate fails when any upstream job failed or timed out.
  - [ ] A skipped job cannot pass the gate.
  - [ ] The gate is the only required check named in branch protection.
  - [ ] The pinning gap is restated, not hidden.
- **Test plan:** a workflow test with a skipped job; a timeout case test; a review of the branch protection rule against this entry.
- **Sources:** the job names, timeouts, `if: always()` and read-only permissions are read from `.github/workflows/ci.yml`; the pinning gap is REL-402.
- **Baseline:** `[x]` the gate job and the five upstream jobs exist. `[ ]` no stated rule that the gate is the only blocking check.
- **Arabic and RTL:** Not applicable; the surface is the repository.

### REL-1704 The nightly run is the budget's sensor

- **Parent / sub-features:** REL-403, REL-1701.
- **What it does:** The nightly workflow measures the things a merge gate cannot, and a red nightly is treated as spending budget rather than as background noise.
- **Rules and edge cases:**
  - 1. The nightly runs on the cron `30 2 * * *` as it does today, in UTC, and its start time is stated in the on-call calendar in the team's own zone.
  - 2. It covers what the merge gate cannot: the full end-to-end suite, the production build and the checks that need a clean environment.
  - 3. A nightly failure is recorded against the surface it covers and counts as a degradation until it is fixed, per REL-1702.
  - 4. A nightly that has been red for three consecutive runs is escalated in the next review, with the run links.
  - 5. A flaky test that fails the nightly is handled under the quarantine rules in REL-1401..1408, not by ignoring the run.
  - 6. The nightly's actions are pinned to commit SHAs, and a change to the pin is a reviewable diff.
  - 7. The nightly result is kept for a stated window (`proposal`: 90 days) and the trend is read from the stored results rather than from memory.
  - 8. A nightly that did not run at all is recorded as missing, not as passing.
- **Data:** `nightly_runs` (`new`): id, ran_at, state (`'passed'`, `'failed'`, `'missing'`), surface, run_url.
- **API and events:** internal. Events: `nightly.failed`, `nightly.missing` (`new`).
- **UI:** internal dashboard row only.
- **Repo placement:** `.github/workflows/nightly.yml` (existing) plus `packages/core/src/reliability/nightly.ts` (`new`) for the record.
- **Dependencies:** REL-403, REL-1702, REL-1401.
- **Acceptance:**
  - [ ] A missing nightly is recorded as missing.
  - [ ] Three consecutive failures escalate in the next review.
  - [ ] A flaky failure routes to quarantine rather than being ignored.
  - [ ] The nightly's actions are pinned to SHAs.
- **Test plan:** a missing-run test; a three-failure escalation test; a pin review against the workflow file.
- **Sources:** the cron expression and the pinning are read from `.github/workflows/nightly.yml`; the quarantine rules are REL-1401..1408.
- **Baseline:** `[x]` the nightly workflow exists and is pinned. `[ ]` no run record and no escalation rule.
- **Arabic and RTL:** Not applicable to the learner app.

### REL-1705 What happens when a budget is spent

- **Parent / sub-features:** REL-1701, REL-1702.
- **What it does:** When a surface has spent its budget, the team stops adding risk to that surface until the measurement recovers, and the pause is visible.
- **Rules and edge cases:**
  - 1. Spending the budget means the surface has used its allowed failure time for the 30 day window, measured from stored outages.
  - 2. The response is stated in advance: no new feature work on that surface, fixes and tests only, until the next window opens or the cause is fixed.
  - 3. The pause is recorded with its start, the surface and the outages that caused it, and it is visible in the internal dashboard.
  - 4. A pause does not stop a security fix or a fix for the outage itself, and the exception is named in the record.
  - 5. A pause never blocks a change to another surface, and the gate from REL-1703 still runs on every change.
  - 6. A person can override a pause with a stated reason, and the override is recorded with the actor and the reason.
  - 7. The pause ends when the next 30 day window opens, even if nothing was fixed, and the fact that it ended by the calendar rather than by a fix is stated.
  - 8. A surface that spends its budget in two consecutive windows is escalated in the review with both windows' outages.
- **Data:** `budget_pauses` (`new`): id, surface, started_at, ended_at, cause_refs, override_actor, override_reason.
- **API and events:** internal. Events: `budget.exhausted`, `budget.pause.overridden` (`new`).
- **UI:** internal dashboard banner.
- **Repo placement:** `packages/core/src/reliability/budget.ts` (`new`).
- **Dependencies:** REL-1701, REL-1702, REL-1703.
- **Acceptance:**
  - [ ] The pause rule is stated before it is needed.
  - [ ] A security or outage fix is allowed inside a pause and the exception is recorded.
  - [ ] An override records actor and reason.
  - [ ] A pause ending by calendar is stated as such.
- **Test plan:** a budget-exhaustion test from fixture outages; an override test; a two-window escalation test.
- **Sources:** our design; the gate is REL-1703 and the outage record is REL-1702.
- **Baseline:** `[x]` `budgetAction`: ship, ship with caution at half spent, pause features when spent, fix first at 1.5x.
- **Arabic and RTL:** Not applicable to the learner app.

### REL-1706 Reporting a budget to people who are not engineers

- **Parent / sub-features:** REL-1705, REL-1706 relates to REL-506.
- **What it does:** The budget is reported in plain words with the numbers beside them, and a reader cannot mistake an internal budget for a promise to users.
- **Rules and edge cases:**
  - 1. The report states, per surface: the target, the time used, the time left, and the outages that used it, in that order.
  - 2. It uses "allowed failure time" and never "uptime guarantee", and a test asserts the banned phrase is absent.
  - 3. It states the measurement window with its exact dates, not "this month".
  - 4. It names the measurement source for each surface, so a reader can tell a measured number from an assumed one.
  - 5. It lists unmeasured surfaces separately and does not average them into the measured ones.
  - 6. It is produced from stored records, not typed by hand, and the generation time is printed on it.
  - 7. It is internal, and no version of it is published to users or partners in this release.
  - 8. A surface with no outages in the window shows zero used and says the window was clean, rather than being omitted.
- **Data:** no new table; the report is generated from `outages`, `reliability_targets` and `nightly_runs`.
- **API and events:** internal generation only. Events: `budget.report.generated` (`new`).
- **UI:** internal report page.
- **Repo placement:** `packages/core/src/reliability/report.ts` (`new`).
- **Dependencies:** REL-1701, REL-1705, REL-506.
- **Acceptance:**
  - [ ] The four figures appear in the stated order per surface.
  - [ ] The banned phrase is absent.
  - [ ] The window dates are exact.
  - [ ] Unmeasured surfaces are listed separately.
- **Test plan:** a report snapshot test; a banned-phrase test; a clean-window test.
- **Sources:** our design; the status communication rules are REL-502 and REL-506.
- **Baseline:** `[x]` `buildBudgetReport` uses words (healthy, half used, spent) next to the numbers and puts the worst surface first.
- **Arabic and RTL:** The internal report is English only, per the documentation rule for this spec; no learner surface is involved.

### REL-1707 A release decision that names the budget it relies on

- **Parent / sub-features:** REL-1705, REL-1707 relates to REL-401.
- **What it does:** A release records which surface budgets it relies on and what it would take to roll it back, so the decision is auditable after the fact.
- **Rules and edge cases:**
  - 1. The release record names the surfaces the change touches and their budget state at the time, taken from the report rather than from memory.
  - 2. It states the rollback path and who may trigger it, and a release with no rollback path is refused unless the release owner records why none exists.
  - 3. It links the gate run from REL-1703 and the last nightly from REL-1704.
  - 4. A release that ships while a surface is paused under REL-1705 requires the same override record as the pause.
  - 5. The record is written before the release, not after, and a missing record blocks the release step.
  - 6. It carries no user data and no personal identifiers.
  - 7. It is kept for the audit window (`proposal`: 13 months) and is readable by the same group as the access review in REL-1504.
  - 8. The release process in `docs/updates.md` (ask-first apply, boot-confirm rollback, re-sign on promotion) is referenced rather than restated, and a change to it must update this entry.
- **Data:** `release_decisions` (`new`): id, version, surfaces_json, budget_state_json, rollback_path, override_ref, created_at, actor_id.
- **API and events:** internal. Events: `release.decision.recorded` (`new`).
- **UI:** internal release form.
- **Repo placement:** `packages/core/src/reliability/release-decision.ts` (`new`).
- **Dependencies:** REL-1703, REL-1704, REL-1705.
- **Acceptance:**
  - [ ] The record is written before the release and blocks it when missing.
  - [ ] A release with no rollback path needs a recorded reason.
  - [ ] A release during a pause needs the override record.
  - [ ] The update process is referenced, not restated.
- **Test plan:** a missing-record block test; a no-rollback-path test; a pause-override test.
- **Sources:** the update and rollback behaviour is read from `docs/updates.md`; the gate and nightly are REL-1703 and REL-1704.
- **Baseline:** `[x]` `recordReleaseDecision` records the budget the decision relied on; a decision cannot be built without one.
- **Arabic and RTL:** Not applicable; the record is internal and English.

### REL-1708 What the app cannot promise, written next to the budget

- **Parent / sub-features:** REL-1701, REL-1706.
- **What it does:** The limits of the reliability work are stated in the same place as the numbers, so a target is not read as a guarantee.
- **Rules and edge cases:**
  - 1. The statement lists what is not measured: offline behaviour on devices the team does not own, notification delivery once a message leaves the app, and third-party provider outages.
  - 2. It states that a delivered notification is not proof of reading, matching REL-1604.
  - 3. It states that a budget covers the surfaces named and not the whole product.
  - 4. It states that the numbers come from the team's own measurement and are not audited by a third party.
  - 5. Each limit is paired with what the team does instead, so the list is not only disclaimers.
  - 6. The statement sits on the same internal page as the report from REL-1706.
  - 7. It is reviewed when a surface is added or a target changes, and the review is a checklist item.
  - 8. A test asserts every limit line has its paired line.
- **Data:** none.
- **API and events:** none.
- **UI:** the limits block on the internal report page.
- **Repo placement:** `packages/core/src/reliability/limits.ts` (`new`).
- **Dependencies:** REL-1706, REL-1604.
- **Acceptance:**
  - [ ] The four limits are stated.
  - [ ] Every limit has a paired line saying what is done instead.
  - [ ] The block sits on the report page.
  - [ ] A test enforces the pairing.
- **Test plan:** a pairing test over the text keys; a presence test on the report page.
- **Sources:** our design; the notification limit matches REL-1604 and the measurement stance matches REL-1306, where reproducibility is measured rather than claimed.
- **Baseline:** `[x]` `RELIABILITY_LIMITS` states what the app cannot promise, next to the targets.
- **Arabic and RTL:** Not applicable; the internal page is English only.
