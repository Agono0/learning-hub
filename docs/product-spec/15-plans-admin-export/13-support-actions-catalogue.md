# 15.13 Support actions catalogue

**Status:** reachable - `packages/core/src/permissions/index.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `ed1b22bd` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the list of actions a support operator can take on a workspace, each with its preconditions, its audit entry and its undo. `07-billing-hygiene-and-support.md` (SUP-001) says support can see state and not content; this file says what support may change, because "no content access" is not the same as "no powers".

Read in the tree before writing:

- `packages/core/src/permissions/index.ts` is the capability model, and a support action is a separate capability set that no workspace member holds.
- `packages/db/src/backup.ts` is the only path that restores data, so a support action that claims to restore must use it rather than a bespoke script.
- The audit table behind PRM-040 is the record every action here writes to.
- No support action, capability or runbook entry exists in the schema or the code. Every action below is `[ ]` new.

### SUP-003 Every support action is named, preconditioned and audited

- **Parent / sub-features:** root of 15.13. Children SUP-004 (grants), SUP-005 (refusals).
- **What it does:** The support surface offers a fixed list of actions, each with a stated precondition, a stated effect, an audit entry and an undo where one exists, and there is no free-form database access.
- **Rules and edge cases:**
  - 1. The list is a code-level registry, so an action cannot be performed unless it is on the list, and the console renders the list rather than offering a query box.
  - 2. Each action declares its precondition as a check the console runs before enabling the button, and the server re-runs the same check, because a console is not a security boundary.
  - 3. The initial list is: extend a trial, grant a support credit in days, reset a stuck job lock, re-run one retention kind, re-send a verification check for a domain, clear a stale export archive, and reassign workspace ownership when the last owner's account is gone (ADX-004 rule 5).
  - 4. Every action writes an audit entry with the operator identity, the workspace, the action name, the parameters and the reason typed by the operator.
  - 5. An action that can be undone says so on the button, and the undo is itself an audited action.
  - 6. An action that cannot be undone requires a second confirmation naming the effect, and the console states that it is permanent.
  - 7. No action reads or writes page, card, form-response or attachment content, which SUP-001 already forbids; this entry makes the rule testable by asserting the registry has no content action.
  - 8. A bulk action over many workspaces is not available in the first release, because a mistake at that scale is not recoverable by an undo.
  - 9. A test asserts every registered action has a precondition, an audit entry and a declared undo state, and that the content-action set is empty.
  - 10. The registry is the source for the support console's list and for the docs page an operator reads before their first shift, so the two cannot drift.
- **Data:** `support_actions(id, workspace_id, action, params JSON, reason, actor, created_at, undone_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/support/actions` (`new`). Events `support.action.performed`.
- **UI:** the support console's action list.
- **Repo placement:** core `packages/core/src/support/actions.ts` (`new`), tests (`new`).
- **Dependencies:** SUP-001, ADX-004, RET-002, PRM-040.
- **Acceptance:**
  - [ ] The list is a registry and the console has no free-form query.
  - [ ] Preconditions are checked on the server as well as the console.
  - [ ] Every action is audited with a typed reason.
  - [ ] Undo state is declared per action.
  - [ ] The content-action set is empty, asserted by a test.
- **Test plan:** a registry-completeness test; a server-side precondition test; a content-action absence test; an audit-field test.
- **Sources:** our design; SUP-001 states the no-content rule this entry makes testable.
- **Baseline:** `[ ]` no support action exists.
- **Arabic and RTL:** The console is left to right with Latin identifiers; the typed reason may be in any language and is stored as typed.

### SUP-004 A support grant is time-boxed and visible to the owner

- **Parent / sub-features:** SUP-003. Children SUP-004.1 (grant), SUP-004.2 (visibility).
- **What it does:** When support needs more than the read-only view, it takes a time-boxed grant that the owner can see, and the grant expires on its own.
- **Rules and edge cases:**
  - 1. A grant names the action set it unlocks, the workspace and an end time, and it cannot exceed a stated maximum duration.
  - 2. The owner sees the grant with its reason and its end time, in the same "who looked" list SUP-001 already defines.
  - 3. A grant does not unlock content access under any circumstances; the content-action set stays empty (SUP-003 rule 7).
  - 4. The grant expires automatically and an expired grant is refused on the next request, not on the next session.
  - 5. The owner can revoke a grant early, and the revocation is recorded.
  - 6. A grant is per operator, never per team, so the audit trail names a person.
  - 7. A grant used for an action that needs an undo keeps the grant alive until the undo window closes, and the console says so.
  - 8. A test takes a grant, performs an action, advances the clock past the end, and asserts the next action is refused.
  - 9. A test asserts an owner revocation takes effect on the next request.
  - 10. A grant and its actions are exported with the workspace audit export, so a customer can audit support activity (XAR-001).
- **Data:** `support_grants(id, workspace_id, actor, action_set JSON, reason, ends_at, revoked_at)` (`new`).
- **API and events:** `POST /api/support/grants` (`new`). Events `support.grant.created`, `support.grant.revoked`.
- **UI:** the owner's support activity list and the operator's grant banner.
- **Repo placement:** core `packages/core/src/support/grants.ts` (`new`), tests (`new`).
- **Dependencies:** SUP-003, SUP-001, XAR-001.
- **Acceptance:**
  - [ ] A grant has a maximum duration and an end time.
  - [ ] The owner sees it with its reason.
  - [ ] It never unlocks content.
  - [ ] It expires on the next request.
  - [ ] The owner can revoke it early.
- **Test plan:** a clock-expiry test; an owner-revocation test; a content-absence test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no support grant exists.
- **Arabic and RTL:** The owner list mirrors; reasons are shown as typed.

### SUP-005 A refused support action explains itself and is recorded

- **Parent / sub-features:** SUP-003. Children SUP-005.1 (refusal), SUP-005.2 (escalation).
- **What it does:** When a support action is refused, the console says which precondition failed, records the attempt, and offers the escalation path instead of leaving the operator to improvise.
- **Rules and edge cases:**
  - 1. A refusal names the failed precondition in words an operator can act on ("the workspace still has an owner, so ownership cannot be reassigned").
  - 2. The attempt is recorded even though nothing changed, because a pattern of attempts is a signal about the product.
  - 3. The refusal never reveals content or another workspace's data; it names only the condition.
  - 4. Each action declares its escalation path, which is either a second action or a named engineering contact, and the console shows it on refusal.
  - 5. An operator cannot override a refusal from the console; an override is a code change, which keeps the decision reviewable.
  - 6. A refusal caused by a bug (an action that should have been allowed) is reported with the request id, so the bug is findable.
  - 7. Repeated refusals for one workspace raise a flag in the operator's list rather than being buried in a log.
  - 8. A test drives each action to its refusal path and asserts the message, the recorded attempt and the escalation shown.
  - 9. The refusal wording lives next to the action in the registry, so it cannot drift from the precondition.
  - 10. A refusal is exported with the workspace audit export on the same terms as an action (SUP-004 rule 10).
- **Data:** refusals recorded in `support_actions` with a null effect (`new`).
- **API and events:** part of the action route. Events `support.action.refused`.
- **UI:** the refusal panel with the escalation path.
- **Repo placement:** core `packages/core/src/support/refusal.ts` (`new`), tests (`new`).
- **Dependencies:** SUP-003, SUP-004, PAPI-005.
- **Acceptance:**
  - [ ] A refusal names the failed precondition.
  - [ ] The attempt is recorded.
  - [ ] The escalation path is declared per action and shown.
  - [ ] An operator cannot override from the console.
  - [ ] Repeated refusals raise a flag.
- **Test plan:** a per-action refusal test; a recording test; an escalation-display test; a repeated-refusal flag test.
- **Sources:** our design; the error shape is PAPI-005's.
- **Baseline:** `[ ]` no refusal path exists.
- **Arabic and RTL:** Refusal text is translated for the operator's locale; identifiers stay Latin.
