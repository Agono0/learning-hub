# 11.15 Suspension and investigation

Removal is permanent and public. Suspension is the reversible state a workspace needs while it works out what happened, and these entries define it.

### PRM-190 What suspension is

- **Parent / sub-features:** children PRM-191 (what it blocks), PRM-193 (restore), PRM-196 (limits)
- **What it does:** Suspension stops a member from acting in one workspace while keeping their account, their content and their history intact.
- **Rules and edge cases:**
  - 1. Suspension is per workspace and does not touch the person's other workspaces or their account.
  - 2. The state is stored on the membership row as `suspended`, with the actor, the time and a reason of at least 10 characters.
  - 3. Content authorship, comments and audit events are untouched, so the record still reads correctly.
  - 4. The person stays in the member list with a chip and the reason visible to owners and admins only.
  - 5. A suspended person is counted against the seat limit unless the workspace turns that off, and the dialog says which it is.
  - 6. Suspension is refused on the last owner, since it would leave the workspace without an acting owner (PRM-170).
- **Data:** `memberships.state` gains `suspended`; `memberships.suspended_at`, `suspended_by`, `suspend_reason`.
- **API and events:** `POST /api/workspaces/:id/members/:id/suspend`; audit `member.suspended`.
- **UI:** The member list chip and the suspend dialog with the reason field.
- **Repo placement:** `apps/web/src/app/(admin)/members/`, `packages/core/src/workspaces/membership.ts` (new).
- **Dependencies:** PRM-104, PRM-170, PRM-108.
- **Acceptance:**
  - [ ] Suspension is per workspace.
  - [ ] Actor, time and reason are stored.
  - [ ] Content and audit history are untouched.
  - [ ] The chip and reason are visible to owners and admins only.
  - [ ] The seat rule is stated in the dialog.
  - [ ] The last owner cannot be suspended.
- **Test plan:** integration test per rule, manual script (suspend and restore a member).
- **Sources:** our design.
- **Baseline:** `[ ]` no suspended state on memberships.
- **Arabic and RTL:** The chip is one Arabic word and the reason is a sentence below the name.

### PRM-191 What a suspended person can and cannot do

- **Parent / sub-features:** children PRM-191.1 (blocked), PRM-191.2 (allowed), PRM-191.3 (tokens)
- **What it does:** A suspended person can read what they already had access to only if the workspace allows it, and cannot write, share, comment, invite or use tokens.
- **Rules and edge cases:**
  - 1. Blocked: writes, comments, shares, invites, exports, token use, API keys, webhooks they own, and any bulk action.
  - 2. Allowed by default: read access to items they could already read, so they can see what they are accused of and respond.
  - 3. A workspace can set suspension to block reads too, and the dialog offers that as a checkbox with the trade-off in one line.
  - 4. Existing sessions stay signed in but every request is refused with the no-permission sentence (PRM-167), so the app does not look broken.
  - 5. Personal access tokens they created are disabled, not deleted, so restoring the member restores the tokens with their original scopes.
  - 6. A webhook they own keeps delivering, because other systems depend on it, and the admin page shows the owner is suspended.
- **Data:** `memberships.state`; `tokens.disabled_reason`.
- **API and events:** the resolver checks the state before capabilities; audit `token.disabled` with reason `owner_suspended`.
- **UI:** A read-only banner for the suspended person, with the reason when the workspace shares it.
- **Repo placement:** `packages/core/src/permissions/index.ts`, `apps/web/src/app/(app)/`.
- **Dependencies:** PRM-190, PRM-125, PRM-167.
- **Acceptance:**
  - [ ] Seven actions are blocked.
  - [ ] Read is allowed by default and can be turned off.
  - [ ] Sessions stay but requests are refused with the standard sentence.
  - [ ] Tokens are disabled not deleted.
  - [ ] Webhooks keep delivering and the owner state is shown.
- **Test plan:** integration test per blocked action, manual script (use a token while suspended).
- **Sources:** our design; `PERMISSION_IDS` in `packages/core/src/permissions/index.ts` is the capability list the check walks.
- **Baseline:** `[ ]` no state check in the resolver.
- **Arabic and RTL:** The banner is one Arabic sentence plus the reason when shown.

### PRM-192 Preserving evidence during an investigation

- **Parent / sub-features:** children PRM-192.1 (snapshot), PRM-192.2 (scope), PRM-192.3 (retention)
- **What it does:** An investigation can freeze the audit slice and the item versions that matter, so a later review does not depend on content that might be edited or deleted.
- **Rules and edge cases:**
  - 1. A snapshot captures audit events in a date range plus the current versions of named items, as references rather than copies where the version store keeps them (ENC-050 style versioning is not required; the page version history in 03 is used).
  - 2. The snapshot is immutable once taken, and its hash is recorded in the audit log.
  - 3. Only owners and the investigator role (PRM-123) can create one, and only owners can read it.
  - 4. A snapshot survives deletion of the items it references, because it holds the version ids and the version store is not purged until the snapshot expires.
  - 5. The snapshot expires after the workspace retention period or when the investigation closes, whichever is later.
  - 6. Taking a snapshot does not notify the subject, which the admin page states before the confirm.
- **Data:** `investigation_snapshots` (new): `id`, `workspace_id`, `created_by`, `audit_range`, `item_version_ids`, `hash`, `expires_at`.
- **API and events:** `POST /api/workspaces/:id/investigations`; audit `investigation.snapshot`.
- **UI:** A form for the date range and item selection, then a read-only viewer.
- **Repo placement:** `apps/web/src/app/(admin)/investigations/` (new), `packages/core/src/audit/snapshot.ts` (new).
- **Dependencies:** PRM-040, PRM-043, PRM-123, PRM-116.
- **Acceptance:**
  - [ ] The snapshot holds audit range and version ids.
  - [ ] It is immutable with a recorded hash.
  - [ ] Creation and reading are role limited.
  - [ ] It survives item deletion until expiry.
  - [ ] Expiry follows the later of the two dates.
  - [ ] No notification to the subject.
- **Test plan:** integration test with a deleted item, manual script (create and read a snapshot).
- **Sources:** our design.
- **Baseline:** `[ ]` no snapshot mechanism.
- **Arabic and RTL:** The viewer shows item titles as authored with Arabic labels.

### PRM-193 Restoring a suspended member

- **Parent / sub-features:** children PRM-193.1 (restore), PRM-193.2 (what returns), PRM-193.3 (notice)
- **What it does:** Restoring returns the member to their previous role and re-enables their tokens, and anything that changed during the suspension stays changed.
- **Rules and edge cases:**
  - 1. Restore sets the state back to `active` and keeps the stored role from before the suspension, which is held in `memberships.role` and never cleared by suspension.
  - 2. Disabled tokens are re-enabled with their original scopes and expiry, and a token that expired during the suspension stays expired.
  - 3. Grants removed during the suspension are not restored, because removing a grant is a separate deliberate act.
  - 4. The person gets one notice naming the workspace and saying access is restored.
  - 5. Restore is refused if the workspace is at its seat limit and the suspension did not count the person against it, with a sentence naming the limit.
  - 6. Both suspension and restore appear in the audit log in time order with the same actor if it is the same person.
- **Data:** `memberships`, `tokens`.
- **API and events:** `POST /api/workspaces/:id/members/:id/restore`; audit `member.restored`, `token.enabled`.
- **UI:** A restore action on the member row.
- **Repo placement:** `apps/web/src/app/(admin)/members/`, `packages/core/src/workspaces/membership.ts`.
- **Dependencies:** PRM-190, PRM-191, PRM-106.
- **Acceptance:**
  - [ ] The role is preserved.
  - [ ] Tokens return unless expired.
  - [ ] Removed grants stay removed.
  - [ ] One notice is sent.
  - [ ] The seat check runs.
  - [ ] Both events are audited in order.
- **Test plan:** integration test per rule, manual script (suspend, change grants, restore).
- **Sources:** our design.
- **Baseline:** `[ ]` no restore path.
- **Arabic and RTL:** The restore notice is one Arabic sentence naming the workspace.

### PRM-194 Suspension versus removal

- **Parent / sub-features:** children PRM-194.1 (difference), PRM-194.2 (choice), PRM-194.3 (records)
- **What it does:** The admin page explains the difference between the two at the point of choice, because they have different consequences for content and for the audit trail.
- **Rules and edge cases:**
  - 1. Removal reassigns content per PRM-103 and ends access; suspension keeps both and only stops action.
  - 2. The dialog offers both with one line each, and the removal line names the reassignment target requirement.
  - 3. Removal cannot be undone; restoring requires a new invitation and a fresh acceptance.
  - 4. Suspension is recommended by the interface when the workspace has an open investigation snapshot covering that person.
  - 5. Both actions are audited, and the record names which was used.
  - 6. A removed member's old suspension records stay readable in the audit log.
- **Data:** no new table.
- **API and events:** both handlers; audit `member.removed`, `member.suspended`.
- **UI:** A two-option dialog with one line per option.
- **Repo placement:** `apps/web/src/app/(admin)/members/`.
- **Dependencies:** PRM-190, PRM-104, PRM-103.
- **Acceptance:**
  - [ ] Both options are explained at the point of choice.
  - [ ] Removal names the reassignment requirement.
  - [ ] Removal is stated as irreversible.
  - [ ] Suspension is suggested when a snapshot covers the person.
  - [ ] Both are audited with the action named.
- **Test plan:** manual script (open both dialogs and read the copy), integration test on the recommendation rule.
- **Sources:** our design.
- **Baseline:** `[ ]` only removal exists.
- **Arabic and RTL:** Each option line is one Arabic sentence kept under 90 characters.

### PRM-195 The suspended person's view

- **Parent / sub-features:** children PRM-195.1 (message), PRM-195.2 (no detail), PRM-195.3 (appeal)
- **What it does:** The suspended person sees that their access is suspended, who to contact, and nothing about the investigation.
- **Rules and edge cases:**
  - 1. The banner says the workspace suspended their access and names the workspace.
  - 2. It names the contact route the workspace configured, which defaults to the owner list, and never names the person who suspended them unless that person is an owner.
  - 3. It never names the reason, the investigation or the evidence, because those belong to the workspace's process and not to the app.
  - 4. It offers one action, contact the owner, which opens a message draft inside the app.
  - 5. The draft is addressed to owners only and cannot be redirected to another member.
  - 6. A suspended person cannot open a share link to the same workspace, since the state check runs before link resolution.
- **Data:** no new table.
- **API and events:** the banner reads the membership state; the draft uses the existing message path.
- **UI:** The banner with one action.
- **Repo placement:** `apps/web/src/app/(app)/`, `apps/web/src/app/(admin)/members/`.
- **Dependencies:** PRM-190, PRM-167, PRM-085.
- **Acceptance:**
  - [ ] The banner names the workspace and the state.
  - [ ] It names the contact route.
  - [ ] It never names the reason or the investigation.
  - [ ] One action opens a draft to owners.
  - [ ] Share links are refused too.
- **Test plan:** manual script (view as a suspended member), integration test on the share link path.
- **Sources:** our design.
- **Baseline:** `[ ]` no suspended view.
- **Arabic and RTL:** The banner is two short Arabic sentences and the action is a two-word label.

### PRM-196 Suspension duration and review

- **Parent / sub-features:** children PRM-196.1 (expiry), PRM-196.2 (review), PRM-196.3 (no auto-restore)
- **What it does:** A suspension carries an expiry date and is reviewed before it lapses, and it never lifts on its own.
- **Rules and edge cases:**
  - 1. The default expiry is 14 days (`proposal`) and the dialog allows 1 to 90 days.
  - 2. On the day before expiry the workspace owners get one reminder listing every suspension expiring in the next 24 hours.
  - 3. At expiry the suspension does not lift; it is marked `expired` and listed for a decision, and access stays blocked.
  - 4. A decision is either restore or remove, and the reason field is required for removal.
  - 5. A suspension can be extended by an owner with a new reason, and each extension is audited.
  - 6. The list of expiring and expired suspensions appears on the admin members page with a count.
- **Data:** `memberships.suspend_expires_at`, `suspend_state` of `active`, `expired`, `lifted`.
- **API and events:** a daily job marks expired rows and sends the reminder; audit `member.suspend_expired`.
- **UI:** A section listing expiring and expired suspensions with two actions each.
- **Repo placement:** `apps/web/src/app/(admin)/members/`, `packages/core/src/workspaces/membership.ts`.
- **Dependencies:** PRM-190, PRM-193, PRM-194.
- **Acceptance:**
  - [ ] Expiry defaults to 14 days and is capped at 90.
  - [ ] A reminder goes out 24 hours ahead.
  - [ ] Expiry does not restore access.
  - [ ] A decision is required.
  - [ ] Extensions are audited.
- **Test plan:** integration test with a short expiry, manual script (let a suspension expire).
- **Sources:** our design.
- **Baseline:** `[ ]` no expiry.
- **Arabic and RTL:** The reminder email is Arabic and lists names as authored.

### PRM-197 Suspending an owner

- **Parent / sub-features:** children PRM-197.1 (rule), PRM-197.2 (who), PRM-197.3 (record)
- **What it does:** An owner can be suspended only when another owner exists and agrees, and the suspension is visible on the workspace's own admin page as well as in the log.
- **Rules and edge cases:**
  - 1. The actor must be an owner and cannot suspend themselves.
  - 2. A second owner must confirm in the same request, named explicitly, so one owner cannot neutralize another alone.
  - 3. The suspended owner keeps the owner role but cannot act, so the invariant in PRM-170 still holds through the remaining owner.
  - 4. An organization owner can suspend a workspace owner with the same two-party rule, naming themselves as the second party only when they are also a workspace owner.
  - 5. The record names both confirming parties and the reason.
  - 6. A workspace with a single owner has no path to suspend that owner, and the dialog says so.
- **Data:** `memberships`, `suspension_confirmations` (new): `suspension_id`, `confirmer_id`, `confirmed_at`.
- **API and events:** `POST /api/workspaces/:id/members/:id/suspend` requires `confirm_with`.
- **UI:** The suspend dialog for an owner asks for a confirming owner.
- **Repo placement:** `apps/web/src/app/(admin)/members/`, `packages/core/src/workspaces/membership.ts`.
- **Dependencies:** PRM-170, PRM-190, PRM-172.
- **Acceptance:**
  - [ ] No self-suspension.
  - [ ] A second owner must confirm.
  - [ ] The role is kept.
  - [ ] The organization path follows the same rule.
  - [ ] Both parties are recorded.
  - [ ] Single-owner workspaces have no path.
- **Test plan:** integration test on each rule, manual script (try to suspend the only owner).
- **Sources:** our design.
- **Baseline:** `[ ]` no confirmation table.
- **Arabic and RTL:** The confirming-owner picker shows names as authored with an Arabic label.

### PRM-198 Suspension across a workspace tree

- **Parent / sub-features:** children PRM-198.1 (scope), PRM-198.2 (org wide), PRM-198.3 (report)
- **What it does:** An organization can suspend a person across every workspace it parents in one action, and the result is reported per workspace rather than as a single success.
- **Rules and edge cases:**
  - 1. The org action applies to every workspace where the person is a member and the actor is an owner.
  - 2. Workspaces where the actor is not an owner are skipped and listed in the result.
  - 3. A workspace whose only owner is the subject is skipped with a reason, since suspending there would break PRM-170.
  - 4. The result lists applied, skipped and already suspended counts.
  - 5. Each applied suspension is audited in its own workspace with the organization actor named.
  - 6. Restore follows the same shape and does not restore a suspension that was applied before the org action.
- **Data:** no new table.
- **API and events:** `POST /api/orgs/:id/members/:personId/suspend`; audit per workspace.
- **UI:** A result summary with three counts and a list of skipped workspaces.
- **Repo placement:** `apps/web/src/app/(org)/members/` (new), `packages/core/src/workspaces/membership.ts`.
- **Dependencies:** PRM-190, PRM-197, PRM-172.
- **Acceptance:**
  - [ ] Only workspaces where the actor is an owner are touched.
  - [ ] Last-owner workspaces are skipped with a reason.
  - [ ] Three counts are reported.
  - [ ] Each workspace gets its own audit event.
  - [ ] Restore does not lift earlier suspensions.
- **Test plan:** integration test on a fixture organization with mixed ownership, manual script (run the org suspend and read the summary).
- **Sources:** our design.
- **Baseline:** `[ ]` no organization member page.
- **Arabic and RTL:** The summary uses three labelled counts in Arabic, each with the correct plural form.

### PRM-199 Suspension does not hide the person's work

- **Parent / sub-features:** children PRM-199.1 (visibility), PRM-199.2 (attribution), PRM-199.3 (handover)
- **What it does:** Content authored by a suspended person stays visible and attributed, and the workspace is offered a handover path rather than being forced to reassign everything.
- **Rules and edge cases:**
  - 1. Item authorship is unchanged and the person's name is still shown, since suspension is not a finding.
  - 2. A suspended person's private drafts stay private to them unless the workspace policy says otherwise, and the admin page states which applies.
  - 3. The handover action transfers ownership of named items to another member without removing the author credit.
  - 4. Handover is audited per item with the previous and new owner.
  - 5. A handover does not change the person's grants, so restoring them returns their access to the items they can still read.
  - 6. An item with no owner after handover is refused, so every item always has one accountable person.
- **Data:** `items.owner_id` (existing or added), audit events.
- **API and events:** `POST /api/items/:id/handover`; audit `item.handover`.
- **UI:** A handover action in the item menu, available to owners and admins.
- **Repo placement:** `apps/web/src/app/(app)/items/[id]/`, `packages/core/src/workspaces/handover.ts` (new).
- **Dependencies:** PRM-190, PRM-103, PRM-044.
- **Acceptance:**
  - [ ] Authorship and attribution are unchanged.
  - [ ] Draft visibility follows the stated policy.
  - [ ] Handover keeps author credit.
  - [ ] Each handover is audited.
  - [ ] Grants are unchanged.
  - [ ] No item is left without an owner.
- **Test plan:** integration test on handover, manual script (suspend, hand over, restore).
- **Sources:** our design.
- **Baseline:** `[ ]` no handover action.
- **Arabic and RTL:** The handover confirm names the item and the new owner as authored, with Arabic labels.
