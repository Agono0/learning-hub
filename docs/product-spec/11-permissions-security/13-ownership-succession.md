# 11.13 Ownership succession and workspace transfer

Workspaces outlive the people who run them. These entries cover handing one over, taking one back, and what happens when nobody is left.

### PRM-170 The succession rule

- **Parent / sub-features:** children PRM-171 (transfer), PRM-172 (forced), PRM-173 (no successor)
- **What it does:** Every workspace has at least one owner, and the rules here guarantee that state after any operation, including deletion of the last owner's account.
- **Rules and edge cases:**
  - 1. The invariant is one owner at all times, checked by a database constraint on the membership table.
  - 2. An operation that would leave zero owners is refused before it runs, with a sentence naming the invariant.
  - 3. A workspace with one owner cannot have that owner removed, demoted or deleted until a successor exists or the workspace is deleted whole.
  - 4. The check runs inside the same transaction as the change, not before it, so two concurrent removals cannot both pass.
  - 5. A workspace in the trash keeps its owner rows, so restoring it restores the invariant.
  - 6. The constraint is tested by attempting each destructive operation on a one-owner workspace.
- **Data:** `memberships` (existing), unique partial index enforcing at least one `owner`.
- **API and events:** all membership mutations go through one handler that checks the invariant.
- **UI:** The remove and demote actions are disabled with a sentence when the person is the last owner.
- **Repo placement:** `packages/core/src/workspaces/succession.ts` (new), `apps/web/src/app/(admin)/members/`.
- **Dependencies:** PRM-001, PRM-105, PRM-002.
- **Acceptance:**
  - [ ] The invariant is enforced in the database and the handler.
  - [ ] Refusals name the invariant.
  - [ ] The check is transactional.
  - [ ] Trash keeps owners.
  - [ ] Every destructive operation is tested.
- **Test plan:** integration tests per operation, a concurrency test with two removals.
- **Sources:** our design; `packages/core/src/permissions/index.ts` defines the role set this invariant constrains.
- **Baseline:** `[ ]` last-owner protection exists in the handler only (PRM-105), with no database constraint.
- **Arabic and RTL:** The disabled-action sentence is one Arabic line naming the invariant in plain words.

### PRM-171 Transferring ownership needs both sides

- **Parent / sub-features:** children PRM-171.1 (offer), PRM-171.2 (accept), PRM-171.3 (expiry)
- **What it does:** An owner hands the workspace to another member by an offer the recipient accepts, so nobody is made responsible for a workspace without agreeing.
- **Rules and edge cases:**
  - 1. The offer names the workspace, the current owner and the role the current owner keeps after transfer, which can be admin, member or none.
  - 2. The recipient must accept within 7 days (`proposal`), and the offer expires silently after that with one line on the admin page.
  - 3. Accepting moves the owner role in one transaction and writes both audit events.
  - 4. The recipient must be an active member; an offer to a guest is refused.
  - 5. Only an owner can make the offer, and a second owner can accept on the recipient's behalf only if they are the same person.
  - 6. Declining is final for that offer and the owner can send a new one after 24 hours.
- **Data:** `ownership_offers` (new): `id`, `workspace_id`, `from_person`, `to_person`, `kept_role`, `expires_at`, `accepted_at`, `declined_at`.
- **API and events:** `POST /api/workspaces/:id/ownership/offer`, `POST /api/ownership/:id/accept`, `POST /api/ownership/:id/decline`; audit `ownership.offered`, `ownership.accepted`.
- **UI:** An offer card in the recipient's notifications and a status row on the admin page.
- **Repo placement:** `apps/web/src/app/(admin)/members/`, `packages/core/src/workspaces/succession.ts`.
- **Dependencies:** PRM-170, PRM-012, PRM-102.
- **Acceptance:**
  - [ ] The offer names the kept role.
  - [ ] Expiry is 7 days.
  - [ ] Acceptance is one transaction with two audit events.
  - [ ] Guests cannot receive an offer.
  - [ ] Decline is final and re-offer waits 24 hours.
- **Test plan:** integration tests per transition, manual script (offer, decline, re-offer).
- **Sources:** our design.
- **Baseline:** `[ ]` no ownership offers.
- **Arabic and RTL:** The offer card is Arabic and names the kept role with the standard role words.

### PRM-172 Forced transfer by the organization

- **Parent / sub-features:** children PRM-172.1 (who), PRM-172.2 (notice), PRM-172.3 (record)
- **What it does:** An organization owner can move a workspace's ownership to another member when the current owner is unavailable, with a notice to everyone affected.
- **Rules and edge cases:**
  - 1. The actor must be an owner of the parent organization and cannot be the recipient, so a single person cannot take a workspace alone.
  - 2. The action requires a written reason of at least 20 characters, stored with the record.
  - 3. Both the previous and the new owner receive a notice naming the actor and the reason.
  - 4. The previous owner keeps admin rights unless the actor also changes their role in the same request, which is a separate audited action.
  - 5. A workspace not attached to an organization has no forced transfer path, and the only route is PRM-171.
  - 6. The record is readable by owners of the workspace and of the organization for as long as the workspace exists.
- **Data:** `ownership_transfers` (new): `id`, `workspace_id`, `from_person`, `to_person`, `actor`, `reason`, `created_at`.
- **API and events:** `POST /api/orgs/:id/workspaces/:wid/force-owner`; audit `ownership.forced`.
- **UI:** A form on the organization workspace list with a reason field.
- **Repo placement:** `apps/web/src/app/(org)/workspaces/` (new), `packages/core/src/workspaces/succession.ts`.
- **Dependencies:** PRM-170, PRM-171, PRM-121.
- **Acceptance:**
  - [ ] The actor must be an org owner and not the recipient.
  - [ ] A reason is required.
  - [ ] Both people are notified.
  - [ ] The previous owner keeps admin by default.
  - [ ] Standalone workspaces have no forced path.
- **Test plan:** integration test with a non-owner actor and with the recipient as actor, manual script (force a transfer and read both notices).
- **Sources:** our design.
- **Baseline:** `[ ]` no organization workspace list.
- **Arabic and RTL:** The notice is Arabic and quotes the reason verbatim, which may be in either language.

### PRM-173 When the last owner's account is deleted

- **Parent / sub-features:** children PRM-173.1 (block), PRM-173.2 (choice), PRM-173.3 (orphan)
- **What it does:** A last owner cannot delete their account while owning a workspace; they choose a successor or delete the workspace, and a workspace whose owner vanished is marked orphaned rather than silently owned by nobody.
- **Rules and edge cases:**
  - 1. Account deletion checks owned workspaces and lists them with two actions per workspace: transfer or delete.
  - 2. The deletion cannot complete until every listed workspace has one of the two actions applied.
  - 3. If the process is interrupted, the account stays active and the list is shown again on the next attempt.
  - 4. A workspace whose owner row disappeared through a data fault is marked `orphaned` by a nightly check, which blocks all writes except owner recovery and alerts the organization owner when there is one.
  - 5. An orphaned workspace can be recovered by an organization owner or by a support role with the record from PRM-172.
  - 6. The nightly check runs once per day and its result is written to the audit log of each affected workspace.
- **Data:** `workspaces.state` gains `orphaned`; `deletion_requests` from PRM-145.
- **API and events:** the deletion handler returns the blocking list; audit `workspace.orphaned`, `workspace.recovered`.
- **UI:** A blocking list on the delete-account screen with two actions per row.
- **Repo placement:** `apps/web/src/app/(settings)/account/delete/`, `packages/core/src/workspaces/succession.ts`.
- **Dependencies:** PRM-170, PRM-054, PRM-172.
- **Acceptance:**
  - [ ] Deletion lists owned workspaces and blocks.
  - [ ] Both actions are available per workspace.
  - [ ] Interruption resumes the list.
  - [ ] The nightly check marks orphans and blocks writes.
  - [ ] Recovery is possible and audited.
- **Test plan:** integration test for the blocking list, a seeded orphan case, manual script (attempt deletion while owning a workspace).
- **Sources:** our design.
- **Baseline:** `[ ]` account deletion does not check workspace ownership.
- **Arabic and RTL:** The blocking list shows the workspace name as authored and the two actions as Arabic verbs.

### PRM-174 Merging two workspaces

- **Parent / sub-features:** children PRM-174.1 (preconditions), PRM-174.2 (result), PRM-174.3 (undo)
- **What it does:** Two workspaces in the same organization can be merged into one, and the merge states what happens to members, guests, grants and audit logs before anyone confirms.
- **Rules and edge cases:**
  - 1. Preconditions: both are in the same organization, the actor is an owner of both, and neither is orphaned or under legal hold.
  - 2. Members are unioned with the higher role winning, and the result is listed per person before the merge.
  - 3. Guests are unioned by person and the stricter state wins, so a suspended guest stays suspended.
  - 4. Grants are unioned, and a grant that becomes broader than the source workspace's policy allowed is listed for review rather than applied silently.
  - 5. Audit logs are concatenated in time order and keep their original workspace label, since rewriting history would break PRM-043.
  - 6. The merge is a copy followed by a soft delete of the source, and undo is possible until the purge window ends.
- **Data:** `workspace_merges` (new): `id`, `source_id`, `target_id`, `actor`, `counts`, `created_at`, `purged_at`.
- **API and events:** `POST /api/orgs/:id/workspaces/:wid/merge` with a preview step; audit `workspace.merged`.
- **UI:** A preview page listing members, guests, grants and item counts, then a confirm.
- **Repo placement:** `apps/web/src/app/(org)/workspaces/`, `packages/core/src/workspaces/merge.ts` (new).
- **Dependencies:** PRM-172, PRM-043, PRM-017.
- **Acceptance:**
  - [ ] Four preconditions.
  - [ ] Roles union with the higher winning.
  - [ ] Guests union with the stricter state.
  - [ ] Broadened grants are listed, not applied.
  - [ ] Audit logs keep their labels.
  - [ ] Undo works before purge.
- **Test plan:** integration test on a fixture pair, manual script (merge and undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no merge path.
- **Arabic and RTL:** The preview table headers are Arabic and the workspace names render as authored.

### PRM-175 Splitting a workspace

- **Parent / sub-features:** children PRM-175.1 (selection), PRM-175.2 (people), PRM-175.3 (audit)
- **What it does:** A subset of a workspace can move into a new workspace, with people carried over only where they had access to the moved items.
- **Rules and edge cases:**
  - 1. The actor selects top-level items; the split moves each selected item with its sub-pages.
  - 2. Members who had no access to any moved item are not carried over, and the preview lists who stays behind.
  - 3. Guests are carried over only when they had a grant on a moved item, and their grant is recreated on the new workspace.
  - 4. The new workspace starts with the actor as its only owner and inherits no policies, so the admin must set them before sharing.
  - 5. Both audit logs record the split with the source and target ids and the item count.
  - 6. Links to moved items resolve to the new workspace for people who have access there and return not-found for the rest.
- **Data:** `workspace_splits` (new): `id`, `source_id`, `target_id`, `actor`, `item_ids`, `created_at`.
- **API and events:** `POST /api/workspaces/:id/split` with a preview; audit `workspace.split`.
- **UI:** An item picker with a preview of people and counts.
- **Repo placement:** `apps/web/src/app/(admin)/workspaces/`, `packages/core/src/workspaces/split.ts` (new).
- **Dependencies:** PRM-174, PRM-015, PRM-151.
- **Acceptance:**
  - [ ] Only selected items move with their sub-pages.
  - [ ] The preview lists who stays.
  - [ ] Guests move only with a grant on a moved item.
  - [ ] The new workspace inherits no policies.
  - [ ] Both logs record the split.
  - [ ] Old links resolve per access.
- **Test plan:** integration test on a fixture workspace, manual script (split and open an old link as an insider and an outsider).
- **Sources:** our design.
- **Baseline:** `[ ]` no split path.
- **Arabic and RTL:** The preview lists names as authored with Arabic section headings.

### PRM-176 Organization takeover of a verified-domain workspace

- **Parent / sub-features:** children PRM-176.1 (claim), PRM-176.2 (notice), PRM-176.3 (refusal)
- **What it does:** An organization that verifies a domain can claim an existing workspace created with addresses on that domain, with a notice period before the claim takes effect.
- **Rules and edge cases:**
  - 1. The claim requires a verified domain (PRM-110) and at least one owner whose address is on it.
  - 2. The claim starts a 14 day notice (`proposal`) to every owner and admin of the target workspace, with the reason and the requesting organization.
  - 3. During the notice the target can contest, which pauses the claim and routes it to a manual review path with the record kept.
  - 4. When the notice ends without a contest, the requesting organization becomes the parent and its locked policies apply from that moment.
  - 5. A workspace already in another organization cannot be claimed.
  - 6. The claim never changes the owner set; it changes the parent only, so PRM-170 is untouched.
- **Data:** `domain_claims` (new): `id`, `domain`, `org_id`, `workspace_id`, `notice_ends_at`, `contested_at`, `resolved_at`.
- **API and events:** `POST /api/orgs/:id/claims`, `POST /api/claims/:id/contest`; audit `claim.started`, `claim.contested`, `claim.completed`.
- **UI:** A claim status page for both sides.
- **Repo placement:** `apps/web/src/app/(org)/claims/` (new), `packages/core/src/policies/domains.ts`.
- **Dependencies:** PRM-143, PRM-142, PRM-121.
- **Acceptance:**
  - [ ] Verification and an owner on the domain are required.
  - [ ] The notice is 14 days.
  - [ ] Contest pauses and routes to review.
  - [ ] Completion applies locked policies.
  - [ ] Owners are unchanged.
- **Test plan:** integration test with a contested claim, manual script (run a claim to completion on a fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no claim mechanism.
- **Arabic and RTL:** The notice is Arabic and names the domain in Latin script.

### PRM-177 When the organization is deleted

- **Parent / sub-features:** children PRM-177.1 (children), PRM-177.2 (choice), PRM-177.3 (record)
- **What it does:** Deleting an organization detaches its workspaces rather than deleting them, and each workspace owner is told what happened and what still applies.
- **Rules and edge cases:**
  - 1. Workspaces are detached and keep their own policies, owners and content.
  - 2. Organization-level locked policies stop applying at detachment, and the change is listed in the notice per workspace.
  - 3. Domain claims held by the organization are released, and the verified domain rows are deleted.
  - 4. Each workspace owner receives one notice naming the organization and the policies that no longer apply.
  - 5. A workspace can be deleted with the organization only when its owner explicitly chooses that per workspace, in the same flow.
  - 6. The record of the deletion names every detached workspace and is kept for the audit retention period of each workspace.
- **Data:** `organizations` (existing), `workspaces.org_id` nullable.
- **API and events:** `DELETE /api/orgs/:id` with a per-workspace choice; audit `org.deleted`, `workspace.detached`.
- **UI:** A confirmation screen listing workspaces with a keep or delete choice each.
- **Repo placement:** `apps/web/src/app/(org)/settings/`, `packages/core/src/policies/resolve.ts`.
- **Dependencies:** PRM-142, PRM-176, PRM-116.
- **Acceptance:**
  - [ ] Detachment is the default.
  - [ ] Locked policies stop applying and the change is listed.
  - [ ] Claims are released.
  - [ ] One notice per owner.
  - [ ] Per-workspace deletion is explicit.
- **Test plan:** integration test on a fixture organization, manual script (delete an org with two workspaces).
- **Sources:** our design.
- **Baseline:** `[ ]` organizations have no delete flow.
- **Arabic and RTL:** The confirmation screen lists workspace names as authored with Arabic action labels.

### PRM-178 The succession record

- **Parent / sub-features:** children PRM-178.1 (fields), PRM-178.2 (readers), PRM-178.3 (retention)
- **What it does:** Every ownership change writes one record with the same fields, so a dispute can be answered from a single place rather than from three event types.
- **Rules and edge cases:**
  - 1. Fields: workspace id, previous owners, new owners, actor, method (`offer`, `forced`, `claim`, `recovery`), reason when one was required, time.
  - 2. The record is written in the same transaction as the role change.
  - 3. Readers are workspace owners, organization owners and the two people involved.
  - 4. The record is retained for the life of the workspace plus the audit retention period (PRM-116).
  - 5. A record is never edited; a correction is a new record with a reference to the old one.
  - 6. The admin page shows the last five records with a link to the full list.
- **Data:** `ownership_transfers` extended with `method` and `reason`.
- **API and events:** `GET /api/workspaces/:id/ownership/history`.
- **UI:** A history table on the admin members page.
- **Repo placement:** `apps/web/src/app/(admin)/members/`, `packages/core/src/workspaces/succession.ts`.
- **Dependencies:** PRM-171, PRM-172, PRM-176, PRM-043.
- **Acceptance:**
  - [ ] Six fields on every record.
  - [ ] Written in the same transaction.
  - [ ] Four reader groups.
  - [ ] Records are never edited.
  - [ ] The last five are shown.
- **Test plan:** unit test on the writer, manual script (make a transfer and read the history).
- **Sources:** our design.
- **Baseline:** `[ ]` no ownership history.
- **Arabic and RTL:** Method names are shown as Arabic labels, not as the internal enum values.

### PRM-179 A disputed claim

- **Parent / sub-features:** children PRM-179.1 (freeze), PRM-179.2 (evidence), PRM-179.3 (outcome)
- **What it does:** When two parties both claim ownership, the workspace goes into a frozen state that allows reads by existing members and nothing else until a decision is recorded.
- **Rules and edge cases:**
  - 1. A dispute is opened by an owner or an organization owner, with a written statement of at least 100 characters.
  - 2. Frozen means: existing members read, nobody writes, no new members, no sharing, no export except by the disputing parties for their own statements.
  - 3. Both parties can attach evidence, which is stored with the record and readable only by the two parties and the reviewer role.
  - 4. The outcome is one of three: claim upheld, claim rejected, workspace deleted, each with a written decision.
  - 5. Unfreezing happens only through a recorded decision, never by a timeout, because a silent unfreeze would let one side act while the other waits.
  - 6. Every step writes an audit event and both parties are notified at open and at decision.
- **Data:** `disputes` (new): `id`, `workspace_id`, `opened_by`, `statement`, `state`, `decision`, `decided_by`, `decided_at`.
- **API and events:** `POST /api/workspaces/:id/disputes`, `POST /api/disputes/:id/evidence`, `POST /api/disputes/:id/decide`; audit `dispute.opened`, `dispute.decided`.
- **UI:** A dispute panel on the admin page while frozen, with the statement and evidence list.
- **Repo placement:** `apps/web/src/app/(admin)/disputes/` (new), `packages/core/src/workspaces/disputes.ts` (new).
- **Dependencies:** PRM-178, PRM-123, PRM-086.
- **Acceptance:**
  - [ ] Opening needs a statement.
  - [ ] Frozen blocks every write and share path.
  - [ ] Evidence is limited to the parties and the reviewer.
  - [ ] Three outcomes, each with a decision text.
  - [ ] Only a decision unfreezes.
- **Test plan:** integration test that attempts writes while frozen, manual script (open a dispute and read as a third member).
- **Sources:** our design.
- **Baseline:** `[ ]` no dispute state.
- **Arabic and RTL:** The dispute panel is Arabic and shows the statements as authored, with their own direction preserved per paragraph.
