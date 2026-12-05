# 15.9 Admin reporting and workspace health

**Status:** reachable - `packages/core/src/reporting/health.ts` exists and the import graph reaches it; `packages/core/tests/reporting-health.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `7968fc48` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what an owner or admin is told about their own workspace: the health summary, the weekly digest, the error and refusal report, and the invite and onboarding state. It reads the same meters and audit records as the other 15 files and adds no new counting.

Read in the tree before writing:

- `packages/core/src/notification-center/` is the existing delivery path, and `notification_log` records what was sent.
- `packages/db/src/schema.ts` has no report, digest or health table. Every report here is computed on read or as a job, not stored as a separate truth.
- `packages/core/src/usage/` (USE-001) and `packages/core/src/retention/` (RET-001) are the sources this file reads; nothing here recomputes a meter.
- `../research/gap9c-limits-admin-export.md` covers vendor admin dashboards as comparisons only.

### RPT-001 A workspace health summary that reads, and never invents, the numbers

- **Parent / sub-features:** root of 15.9. Children RPT-002 (digest), RPT-003 (refusals).
- **What it does:** The admin home shows one page of health: plan and trial state, meters near or over their limit, failing integrations, seats in use, the last backup and the last retention run, each linked to the screen that fixes it.
- **Rules and edge cases:**
  - 1. Every number is read from its owning source (ENT-002, USE-001, RET-001, WHK-004), so the summary cannot disagree with the detail screen.
  - 2. Each row links to the screen that resolves it, because a health page that only reports is a page nobody uses.
  - 3. A source that cannot be read shows "unavailable" for that row and does not fail the page.
  - 4. The summary is computed on read, not stored, so it cannot be stale in a way the user cannot see; the page states when it was computed.
  - 5. An empty state is a positive statement ("nothing needs attention"), not a blank panel.
  - 6. Only an admin sees the workspace-level rows; a member sees only their own meters (USE-004 rule 6).
  - 7. A failing webhook shows the failure count and the last failure time, and links to the delivery log (WHK-004).
  - 8. The last backup row names the backup's age and its location, because an old backup is a risk the owner should see.
  - 9. A row that is healthy by a stated threshold is shown as healthy rather than omitted, so the page has a stable shape.
  - 10. A test seeds each unhealthy condition and asserts the row, the link target and the unavailable case.
- **Data:** none new; reads the owning sources.
- **API and events:** `GET /api/admin/health` (`new`). Events none.
- **UI:** the admin home.
- **Repo placement:** core `packages/core/src/reporting/health.ts` (`new`), page (`new`), tests (`new`).
- **Dependencies:** ENT-002, USE-001, RET-001, WHK-004, ADM-003.
- **Acceptance:**
  - [ ] Every number matches its detail screen.
  - [ ] Every row links to a fixing screen.
  - [ ] An unreadable source shows unavailable without failing the page.
  - [ ] The computed time is shown.
  - [ ] A member sees no workspace-level rows.
  - [ ] Each unhealthy condition is seeded in a test.
- **Test plan:** a number-parity test per row; a source-outage test; a role-visibility test; a link-target test.
- **Sources:** our design; the sources are named per row so nothing is recomputed here.
- **Baseline:** `[ ]` no admin home exists.
- **Arabic and RTL:** The page mirrors; the numbers use the reader's locale.

### RPT-002 A weekly digest that can be turned off and never duplicates

- **Parent / sub-features:** RPT-001. Children RPT-002.1 (content), RPT-002.2 (delivery).
- **What it does:** An admin can receive a weekly digest of the same health facts plus what changed in the last week, it is off until turned on, and a failed delivery is retried once rather than sent twice.
- **Rules and edge cases:**
  - 1. The digest is off by default and turned on per admin, not per workspace, so one admin cannot opt another in.
  - 2. The content is the health rows plus a short change list: members joined or left, plan or trial change, meters that crossed a threshold, failed webhook count.
  - 3. The digest is delivered through the existing notification path and recorded in `notification_log`, so a duplicate would be visible.
  - 4. A retry uses an idempotency key per period, so a retried send does not produce a second digest.
  - 5. A week with nothing to report still sends a short digest, because silence is ambiguous between "nothing happened" and "the job broke"; the settings offer "only when something changed" as a stated alternative.
  - 6. The digest contains no page content, no member's private data and no payment detail beyond the plan state.
  - 7. A digest that fails to build is logged and skipped, and the next week's digest is unaffected.
  - 8. The period is the workspace's week, using the workspace week start (ADX-005), not the server's.
  - 9. A test generates a digest from a fixed week and asserts the content, the idempotency key and the no-duplicate retry.
  - 10. Turning it off stops the next send and does not cancel one already queued, and the settings say so.
- **Data:** a per-admin setting row (`[~]` existing settings), `notification_log` (`[~]` exists).
- **API and events:** `GET/PATCH /api/admin/digest` (`new`). Events `digest.sent`, `digest.failed`.
- **UI:** the digest setting with the two modes.
- **Repo placement:** core `packages/core/src/reporting/digest.ts` (`new`), a worker job (`new`), tests (`new`).
- **Dependencies:** RPT-001, NTF-001, ADX-005.
- **Acceptance:**
  - [ ] The digest is off by default and per admin.
  - [ ] A retry does not send twice, proven by the idempotency key.
  - [ ] The period uses the workspace week start.
  - [ ] No content or payment detail appears.
  - [ ] Turning it off does not cancel a queued send and says so.
- **Test plan:** a fixed-week content test; a duplicate-retry test; a week-start test; a content-absence test.
- **Sources:** our design; `notification_log` is the existing record.
- **Baseline:** `[ ]` no digest exists.
- **Arabic and RTL:** The digest renders in the reader's language and direction; the week start follows the workspace setting.

### RPT-003 A refusal report an admin can act on

- **Parent / sub-features:** RPT-001. Children RPT-003.1 (kinds), RPT-003.2 (privacy).
- **What it does:** An admin sees which limits and permissions refused work in the last period, grouped by code, with counts and the screens affected, so a plan decision is made on evidence.
- **Rules and edge cases:**
  - 1. The report groups by the error code from the shared list (PAPI-005), not by a message string, so wording changes do not split a group.
  - 2. Each group shows the count, the first and last time, and the affected screens, and links to the limit or capability that refused.
  - 3. A refusal by a hosted limit is separated from a refusal by a permission, because the fixes differ.
  - 4. The report names no member and no content; a per-member breakdown is available only for per-member limits and only to an admin (USE-004).
  - 5. The report is computed from the audit records, so a refusal that was not audited does not appear, and the report says which codes are audited.
  - 6. A period with no refusals says so, rather than showing an empty table.
  - 7. A refusal caused by a client bug (a malformed request) is grouped separately from one caused by a limit, because it is not a plan signal.
  - 8. The report is capped in groups shown and states the cap, so a noisy code does not hide the rest.
  - 9. A test seeds refusals of each kind and asserts the grouping, the separation and the absence of member names.
  - 10. The report can be exported with the workspace export (XAR-001) and is listed in the manifest.
- **Data:** reads audit records (`[~]` PRM-040).
- **API and events:** `GET /api/admin/refusals` (`new`). Events none.
- **UI:** the refusals tab in the admin home.
- **Repo placement:** core `packages/core/src/reporting/refusals.ts` (`new`), tests (`new`).
- **Dependencies:** RPT-001, PAPI-005, ENT-003, PRM-040.
- **Acceptance:**
  - [ ] Grouping is by code, not message.
  - [ ] Limit refusals and permission refusals are separated.
  - [ ] No member name or content appears.
  - [ ] The audited-codes caveat is stated.
  - [ ] The group cap is stated.
- **Test plan:** a seeded grouping test; a separation test; a privacy test; an export test.
- **Sources:** our design; the code list is PAPI-005.
- **Baseline:** `[ ]` no refusal report exists.
- **Arabic and RTL:** The table mirrors; codes stay ASCII and the surrounding labels are translated.

### RPT-004 Invite and onboarding state is visible, not guessed

- **Parent / sub-features:** RPT-001. Children RPT-004.1 (invites), RPT-004.2 (onboarding).
- **What it does:** An admin sees which invites are pending, expired or accepted, and which invited members have not finished their first step, so a stalled rollout is visible without asking anyone.
- **Rules and edge cases:**
  - 1. An invite has a state: pending, accepted, expired, revoked, and the state is derived from its dates and the member record, not set by hand.
  - 2. A pending invite older than a stated age is shown as stale with a resend action, and resending does not create a second invite row.
  - 3. An accepted invite that produced a member who has not opened the workspace shows as "not started", and the distinction from "not invited" is visible.
  - 4. The first step is one stated action, not a funnel, so the number is honest about what it measures.
  - 5. The view shows counts per state and a list, and the two agree.
  - 6. A member's email or handle is shown to an admin, and nothing else about them.
  - 7. An expired invite frees its seat (ENT-004 rule 4) and the view says so.
  - 8. A revoked invite is kept in the list with its date, so the history is not erased.
  - 9. A test drives invites through all four states and asserts the counts, the seat effect and the stale flag.
  - 10. The onboarding step is measured from the member's first successful sign-in, not from the invite acceptance, and the view says which.
- **Data:** `workspace_invites` (`new`, from ADX-001), member first-sign-in time (`new`).
- **API and events:** `GET /api/admin/invites` (`new`). Events `invite.resent`.
- **UI:** the invites tab.
- **Repo placement:** core `packages/core/src/reporting/invites.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001, ENT-004, RPT-001.
- **Acceptance:**
  - [ ] The four states are derived, not set by hand.
  - [ ] Resending does not create a second invite.
  - [ ] "Not started" is distinct from "not invited".
  - [ ] An expired invite frees its seat.
  - [ ] Counts and list agree.
  - [ ] The onboarding measure is stated precisely.
- **Test plan:** a four-state test; a resend test; a seat-effect test; a count-versus-list test.
- **Sources:** our design; ADX-001 owns the invite record.
- **Baseline:** `[ ]` no invite view exists.
- **Arabic and RTL:** The list mirrors; handles stay Latin and the surrounding labels are translated.
