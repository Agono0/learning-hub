# 15.10 Limit changes, grandfathering and notices

**Status:** reachable - `packages/core/src/plans/grandfather.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `5bf2fc4f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens when we change a limit, a plan's entitlement set or a seat rule: who keeps the old value, when the new one applies, and what the user is told. The limit table itself is `02-entitlements-and-plan-limits.md` (ENT-001), metering is `03-usage-metering.md`, and the digest that can carry the notice is `09-admin-reporting-and-health.md` (RPT-002).

Read in the tree before writing:

- `packages/core/src/plans/` does not exist; the limit table is `[ ]` new. There is no grandfathering, notice or limit-change record in the schema.
- `packages/core/src/notification-center/` and `notification_log` are the existing delivery path and record.
- `packages/db/src/backup.ts` shows the envelope version pattern (`BACKUP_VERSION`), which is the same idea applied to a limit table version.

### LIM-001 A limit change has a version, an effective date and a stated effect

- **Parent / sub-features:** root of 15.10. Children LIM-002 (grandfathering), LIM-003 (notice).
- **What it does:** Every change to a limit or an entitlement set is a versioned entry with an effective date, and the product can answer "what was the limit on this date" for any date.
- **Rules and edge cases:**
  - 1. A change is a row, not an edit: the old value stays with its end date and the new value starts on the effective date.
  - 2. The version is stored with every meter row and every audit entry that referenced the limit, so an old refusal can be explained with the value in force then.
  - 3. The effective date is a date, not "on deploy", so a change can be scheduled and a user can be told in advance.
  - 4. A change that lowers a limit and a change that raises one are both recorded; a raise is not silent either, because a user may plan around it.
  - 5. A change to a limit's unit is a new limit key, never a change to an existing one (ENT-001 rule 4).
  - 6. The product reads the value in force at the time of the request, not the newest value, so a scheduled change does not apply early because of a clock skew on one server.
  - 7. A change is applied by the resolver (ENT-002) and nowhere else, so there is one code path.
  - 8. A test asks for the limit on three dates around a change and asserts each answer.
  - 9. The change history is visible to an operator and, for limits that affect a user's workspace, to that workspace's owner in plain words.
  - 10. A change with no effective date is refused at write time, not defaulted to today.
- **Data:** `limit_versions(limit_key, value, unit, effective_from, effective_to, note)` (`new`), migration number placeholder.
- **API and events:** `GET /api/plans/limits/history` (`new`). Events `plan.limit.versioned`.
- **UI:** the operator's limit history and the owner's plain-word view.
- **Repo placement:** core `packages/core/src/plans/versions.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-001, ENT-002, USE-001.
- **Acceptance:**
  - [ ] A change is a row with an effective date, never an edit.
  - [ ] The version in force at request time is the one used.
  - [ ] A unit change requires a new key.
  - [ ] A change without an effective date is refused.
  - [ ] Three dates around a change resolve correctly.
- **Test plan:** a three-date resolution test; a no-effective-date test; a unit-change test; a skew test with two clock offsets.
- **Sources:** our design; the versioned-envelope idea is the same one `backup.ts` uses for `BACKUP_VERSION`.
- **Baseline:** `[ ]` no limit table or version exists.
- **Arabic and RTL:** The owner's view is translated; limit keys stay ASCII.

### LIM-002 An existing workspace keeps its old limit until a stated date

- **Parent / sub-features:** LIM-001. Children LIM-002.1 (scope), LIM-002.2 (end).
- **What it does:** When a limit is lowered, workspaces already over the new value keep the old value until a stated date, and nothing they stored is deleted at any point.
- **Rules and edge cases:**
  - 1. Grandfathering is a grant with an expiry (ENT-002 rule 6), so the resolver needs no special case.
  - 2. It applies only to workspaces already over the new limit on the effective date, computed once and recorded, so a workspace that grows later is not grandfathered retroactively.
  - 3. During the grandfather period, new writes beyond the old limit are refused; the workspace is held at its old ceiling, not given unlimited room.
  - 4. At the end date the new limit applies and the workspace becomes read-only for the affected kind if it is still over, with the message naming the date and the cleanup path (ENT-003).
  - 5. Nothing is deleted at the end date; the workspace can delete content to get under the limit and unblock itself.
  - 6. A grandfather grant is visible to the owner with its end date, so it is not a surprise.
  - 7. A workspace that upgrades to a plan with a higher limit keeps working without waiting for the grant to end.
  - 8. The grant is recorded with the computation that produced it, so a dispute can be traced.
  - 9. A test seeds three workspaces (under, over, over but growing) and asserts which are grandfathered and what happens at the end date.
  - 10. A limit raised rather than lowered grandfathers nobody, and the test asserts that too.
- **Data:** grants in `workspace_entitlements` (`new`, from ENT-002).
- **API and events:** none public beyond the plan panel. Events `plan.grandfather.granted`, `plan.grandfather.ended`.
- **UI:** the plan panel shows the grant and its end date.
- **Repo placement:** core `packages/core/src/plans/grandfather.ts` (`new`), tests (`new`).
- **Dependencies:** LIM-001, ENT-002, ENT-003, ENT-006.
- **Acceptance:**
  - [ ] Only workspaces over the new limit on the effective date are grandfathered.
  - [ ] A grandfathered workspace is held at its old ceiling.
  - [ ] At the end date it becomes read-only if still over, and nothing is deleted.
  - [ ] Deleting content unblocks it.
  - [ ] A raise grandfathers nobody.
- **Test plan:** a three-workspace seed test; an end-date clock test; an unblock-by-delete test; a raise test.
- **Sources:** our design; the grant mechanism is ENT-002's.
- **Baseline:** `[ ]` no grandfathering exists.
- **Arabic and RTL:** The plan panel mirrors; the end date uses the reader's locale.

### LIM-003 A notice names the change, the date and the action, once

- **Parent / sub-features:** LIM-001. Children LIM-003.1 (content), LIM-003.2 (frequency).
- **What it does:** An affected owner is told about a limit change before it takes effect, in plain words with the date and the action available, and is not told again on every visit.
- **Rules and edge cases:**
  - 1. The notice states what changes, from which value to which, on which date, and what the owner can do.
  - 2. It is sent through the workspace's notification channel and appears once in the app, with a dismissal that is remembered per admin.
  - 3. It is sent only to workspaces the change actually affects, computed from the meters and the grandfathering rule, not to every workspace.
  - 4. A change that affects nobody sends no notice, and the absence is recorded so a later question has an answer.
  - 5. A second notice is sent only if the date changes, and the change of date is itself the reason.
  - 6. The notice never contains a scare phrase, a countdown, or a claim about pricing that the billing system does not support.
  - 7. The wording is translated and is reviewed as product copy, not generated per send.
  - 8. The notice links to the affected meter on the usage screen, so the owner can see their own number.
  - 9. A test seeds an affected and an unaffected workspace and asserts one notice, its content and the dismissal persistence.
  - 10. A notice for a limit raise is optional and off by default, because a raise rarely needs an interruption.
- **Data:** a notice record per workspace and change (`new`), `notification_log` (`[~]`).
- **API and events:** none public. Events `plan.notice.sent`.
- **UI:** the in-app notice with dismissal.
- **Repo placement:** core `packages/core/src/plans/notice.ts` (`new`), tests (`new`).
- **Dependencies:** LIM-001, LIM-002, NTF-001, RPT-002.
- **Acceptance:**
  - [ ] The notice names the change, both values, the date and the action.
  - [ ] It reaches only affected workspaces.
  - [ ] Dismissal is remembered per admin.
  - [ ] A date change is the only reason for a second notice.
  - [ ] No scare language and no unsupported pricing claim.
- **Test plan:** an affected-versus-unaffected test; a dismissal test; a second-notice test; a copy review checklist.
- **Sources:** our design; the delivery path is the notification center.
- **Baseline:** `[ ]` no notice path exists for limit changes.
- **Arabic and RTL:** The notice is translated and mirrors; the date uses the reader's locale.
