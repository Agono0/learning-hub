# 15.18 Break-glass access to tenant data

**Status:** reachable - `packages/core/src/operator/grants.ts` exists and the import graph reaches it; `packages/core/tests/operator-grants.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `25f13365` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the one path by which someone operating the hosted service can read a workspace's data when nothing else works: who may open it, what it takes, what it records and who is told. Support's normal view is `13-support-actions-catalogue.md` (SUP-001); the incident path is `11-operator-runbooks-and-incidents.md` (OPS-002, OPS-003); the member's own view of what is held is `17-member-data-requests.md`.

Read in the tree before writing:

- `apps/worker/src/signed-request.ts` already fails closed on a missing or wrong `HEADER_KEY`, `HEADER_TS`, `HEADER_SIG` or `EXPECTED_HOST`, which is the precedent for an operator path that refuses rather than degrades.
- `packages/db/src/schema.ts` has no operator, access-grant or access-log table, so every row here is `[ ]` new with a migration placeholder.
- `13-support-actions-catalogue.md` SUP-001 states that support sees state and never content and that every look is recorded; this file is the exception that has to be argued for, and it never becomes a second way to browse.
- Nothing here grants anything to a customer, an admin or a member: it is an internal capability of the hosted service, and it is written down so that it is bounded rather than implied.

### BGL-001 Access is opened for one workspace, one reason and one window

- **Parent / sub-features:** root of 15.18. Children BGL-002 (approval and record), BGL-003 (what the owner is told).
- **What it does:** An operator can open read access to one workspace's data for a stated reason and a short window, and the grant ends by itself.
- **Rules and edge cases:**
  - 1. A grant names one workspace, one operator, one reason from a closed list, and an expiry measured in hours with a stated maximum; there is no open-ended grant.
  - 2. The reason list is closed: a data-integrity fault the customer reported, a restore the customer asked for, a security investigation, or a legal obligation. A grant without one of those reasons is refused.
  - 3. A grant is read-only. No operator path writes to a workspace's content, because a write is a different risk and has no place in a break-glass path.
  - 4. The grant expires by itself and a request after expiry is refused; extending is a new grant with a new reason, and the extension is visible in the record.
  - 5. The grant is scoped to the workspace's own data and never reaches another workspace, even through a relation (SIT-003's rule applies to operators as well).
  - 6. Secrets are out of reach entirely: no card, credential, token or payment instrument is readable through this path, whatever the reason.
  - 7. An operator whose own account is under investigation cannot open a grant, and the refusal is recorded.
  - 8. A test opens a grant, reads after expiry and asserts the refusal.
  - 9. A test asserts a write attempt through the path is refused.
  - 10. A test asserts a grant for workspace A cannot reach workspace B through a relation.
  - 11. A test asserts a secret is not readable even with a valid grant.
- **Data:** `operator_grants(id, workspace_id, operator_id, reason, opened_at, expires_at, closed_at)` (`new`), migration number placeholder.
- **API and events:** internal only; no customer-facing endpoint. Events `operator.grant.opened`, `operator.grant.expired`.
- **UI:** an internal grant screen; no customer-facing screen.
- **Repo placement:** core `packages/core/src/operator/grants.ts` (`new`), tests (`new`).
- **Dependencies:** SUP-001, OPS-002, SIT-003.
- **Acceptance:**
  - [ ] A grant names workspace, operator, reason and expiry.
  - [ ] The reason comes from a closed list.
  - [ ] The path is read-only.
  - [ ] A grant expires by itself and an extension is a new grant.
  - [ ] Secrets are unreachable through it.
- **Test plan:** an expiry test; a write-refusal test; a cross-workspace test; a secret-unreachable test; an under-investigation test.
- **Sources:** our design; the fail-closed precedent is `apps/worker/src/signed-request.ts`.
- **Baseline:** `[ ]` no operator path exists.
- **Arabic and RTL:** Internal screens are English-only, which is stated; no customer text is involved.

### BGL-002 Two people open it, and everything read is recorded

- **Parent / sub-features:** BGL-001. Children BGL-002.1 (approval), BGL-002.2 (record).
- **What it does:** A grant needs a second operator's approval before it works, and every read through it is recorded with what was read and when.
- **Rules and edge cases:**
  - 1. The approver is a different person from the requester, and the app refuses a self-approval.
  - 2. The approval states the same workspace, reason and window, and an approval for a different window does not open the grant.
  - 3. Every read is recorded with the record kind and count, not with the content, so the log is useful without becoming a copy of the customer's data.
  - 4. The log is append-only and is itself outside the grant: an operator cannot edit or delete their own record.
  - 5. A grant with no reads is recorded as opened and unused, because an unused grant is also a fact worth knowing.
  - 6. A read attempt outside the grant's window is refused and recorded as an attempt.
  - 7. A test asserts self-approval is refused.
  - 8. A test asserts a read outside the window is refused and recorded.
  - 9. A test asserts the log cannot be edited through the operator path.
- **Data:** `operator_grant_approvals`, `operator_access_log` (`new`).
- **API and events:** internal only. Events `operator.grant.approved`, `operator.access.read`.
- **UI:** the internal approval queue and the access log.
- **Repo placement:** core `packages/core/src/operator/grants.ts` (`new`), tests (`new`).
- **Dependencies:** BGL-001, PRM-040.
- **Acceptance:**
  - [ ] Approval comes from a different person.
  - [ ] The approval must match workspace, reason and window.
  - [ ] Reads are recorded by kind and count, never by content.
  - [ ] The log is append-only and outside the grant.
  - [ ] An unused grant is recorded as unused.
- **Test plan:** a self-approval test; a mismatched-approval test; a window-refusal test; a log-immutability test.
- **Sources:** our design.
- **Baseline:** `[ ]` no approval or access log exists.
- **Arabic and RTL:** Internal screens are English-only, which is stated.

### BGL-003 The owner is told a grant happened, and the record is retained

- **Parent / sub-features:** BGL-001. Children BGL-003.1 (notice), BGL-003.2 (retention).
- **What it does:** The workspace's owner is told that access was opened, by whom and for which reason, after the fact, and the grant record is kept for a stated period.
- **Rules and edge cases:**
  - 1. The notice goes to the owner and the billing contact, states the window and the reason category, and does not describe what was read.
  - 2. The notice is sent when the grant closes or expires, not when it opens, so an investigation is not compromised by a live notification, and the delay is stated in the policy.
  - 3. Where a legal obligation forbids the notice, the grant record carries a marker that the notice was withheld and the reason category, and the marker is reviewed.
  - 4. The record is retained for a stated period longer than the workspace's own retention (RET-001), because an access record that expires with the data it describes is useless.
  - 5. The owner can ask for the record of grants against their workspace, and receives it as part of a data request (MDR-001).
  - 6. The notice is not repeated and not batched into a marketing message; it is its own message with its own subject.
  - 7. A test closes a grant and asserts the notice names the window and the reason category and not the content.
  - 8. A test asserts a withheld notice is marked on the record.
  - 9. A test requests the workspace's record and asserts the grants appear.
- **Data:** the grant record's notice state and retention period (`new`).
- **API and events:** part of MDR-001's answer. Events `operator.grant.notice_sent`, `operator.grant.notice_withheld`.
- **UI:** the notice, and the grant section of the data-request answer.
- **Repo placement:** core `packages/core/src/operator/grants.ts` (`new`), tests (`new`).
- **Dependencies:** BGL-001, BGL-002, MDR-001, RET-001, NTF-001.
- **Acceptance:**
  - [ ] The notice goes to the owner and billing contact after the grant closes.
  - [ ] The notice states window and reason category, not content.
  - [ ] A withheld notice is marked with its reason category.
  - [ ] The record outlives the workspace's own retention.
  - [ ] The record is part of a data request.
- **Test plan:** a notice-content test; a withheld-notice test; a retention-period test; a data-request-inclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing to notify about yet.
- **Arabic and RTL:** The notice is translated and right-aligned; the reason category is a translated phrase.
