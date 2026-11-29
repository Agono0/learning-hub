# 15.85 Transferring ownership of a workspace

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns handing a workspace to another person: the owner role moves, billing follows, and nobody loses access mid-handoff. Roles are ADM-002's sketch family's; billing contact is BCT-003's family; the audit log is PRM-040's family.

Read in the tree before writing:

- Roles exist per workspace; nothing moves the owner role between people. This is a rare, high-stakes act, so the design is ceremony on purpose: both parties confirm, everything is audited.

### TOW-001 Ownership transfers to another member through a two-step confirmation: the owner offers, the recipient accepts

- **Parent / sub-features:** root of 15.85. Children TOW-002 (what moves with the role), TOW-003 (the audit trail and the edge cases).
- **What it does:** The owner offers the transfer to an existing member; the recipient accepts from their own account; until acceptance the offer sits pending and can be withdrawn.
- **Rules and edge cases:**
  - 1. The recipient must already be a member, because transferring to an email address is transferring into the void: membership proves the person is in the workspace and has an account we can hand the keys to.
  - 2. The offer names the recipient, states what transfers (the role, the billing responsibility, the irreversibility by the giver), and expires after a stated window (days), because an open-ended offer is a loaded door left unlocked.
  - 3. The recipient accepts from their own signed-in account, never from a link alone, because email possession is not identity and this act is the keys to everything.
  - 4. The owner can withdraw a pending offer; the recipient can decline; both end the offer with the other party told, per the mail discipline (MLG-001's family).
  - 5. Only the owner can offer, and an owner cannot transfer to themselves, because both are nonsense states the UI and the server each refuse.
  - 6. A test runs offer-accept and offer-withdraw paths and asserts the role states at each step.
- **Data:** `ownership_transfers` (`new` table: workspace, from_user, to_user, state, expires_at, timestamps; migration placeholder 059).
- **API and events:** `ownership_offer`, `ownership_accept`, `ownership_withdraw`, `ownership_decline`. Event `workspace.ownership_transferred` on completion.
- **UI:** the offer flow in workspace settings, the pending state for both parties.
- **Repo placement:** the workspace service (`new`), tests (`new`).
- **Dependencies:** ADM-002, BCT-003, PRM-040.
- **Acceptance:**
  - [ ] Members only, two-step, expiring.
  - [ ] Acceptance from a signed-in account.
  - [ ] Withdraw and decline both told.
- **Test plan:** a full-flow test; a withdraw test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ownership transfer exists.
- **Arabic and RTL:** The flow is translated and mirrors.

### TOW-002 The role moves, the old owner becomes an admin, and billing responsibility moves with the keys

- **Parent / sub-features:** TOW-001. Children TOW-002.1 (the roles after), TOW-002.2 (billing after).
- **What it does:** On acceptance the recipient becomes owner; the old owner drops to admin (never removed); the billing contact and plan responsibility move to the new owner.
- **Rules and edge cases:**
  - 1. The old owner becomes an admin, not a stranger: the transfer never locks anyone out, because a transfer that evicts the previous owner is a hostile-takeover primitive, not a handoff.
  - 2. Exactly one owner exists at every instant: the swap is one transaction, because a workspace with two owners or zero owners is a support incident with a timer.
  - 3. Billing responsibility and the billing contact move to the new owner, with the payment method's fate stated: the stored payment arrangement stays attached to the workspace until the new owner changes it, and the acceptance screen says so plainly, because silently charging the old owner's card after the handoff is a lawsuit-shaped bug.
  - 4. Pending invites, scheduled exports and automations keep running under the workspace, because they belong to the workspace, not the person.
  - 5. A test transfers and asserts roles, billing contact and the continuing schedules.
- **Data:** the role rows and billing contact update in the same transaction as the transfer record's completion.
- **API and events:** inside `ownership_accept`. Event `workspace.ownership_transferred` carries both user ids.
- **UI:** the post-transfer states for both parties, the acceptance screen's billing note.
- **Repo placement:** the workspace service (`new`), tests (`new`).
- **Dependencies:** TOW-001, BCT-003, SCX-001.
- **Acceptance:**
  - [ ] Old owner becomes admin.
  - [ ] Atomic single-owner swap.
  - [ ] Billing moves, stated on acceptance.
- **Test plan:** a post-transfer state test.
- **Sources:** our design.
- **Baseline:** `[ ]` no post-transfer rules exist.
- **Arabic and RTL:** The billing note is translated.

### TOW-003 Every step is audited, both parties are mailed at completion, and a transfer in progress blocks deletion

- **Parent / sub-features:** TOW-001. Children TOW-003.1 (audit and mail), TOW-003.2 (interactions with destructive acts).
- **What it does:** Offer, withdraw, decline, expiry and completion each write an audit row (PRM-040's rules); both parties get one mail at completion; a workspace with a pending transfer cannot be deleted.
- **Rules and edge cases:**
  - 1. The audit rows carry both user ids and the state change, never the offer's prose, per the audit family's data-minimization rule.
  - 2. The completion mail goes to both parties naming the new owner and the date, one paragraph each, because the old owner deserves written proof they gave the keys away and the new one deserves proof they hold them.
  - 3. A pending transfer blocks workspace deletion (the deletion family's rules) with the reason shown, because deleting a workspace mid-handoff is a race whose winner is nobody.
  - 4. An expired offer closes itself and tells the owner once, because a stale pending state that sits forever reads as a bug to both parties.
  - 5. A test attempts deletion during a pending transfer and asserts the refusal and the reason.
- **Data:** audit rows and the transfer record's states.
- **API and events:** the lifecycle events on the transfer record.
- **UI:** the pending banner and the deletion refusal reason.
- **Repo placement:** the workspace service (`new`), tests (`new`).
- **Dependencies:** TOW-001, PRM-040, MLG-001, ENT-001.
- **Acceptance:**
  - [ ] Every step audited.
  - [ ] Both parties mailed once.
  - [ ] Deletion blocked while pending.
- **Test plan:** a deletion-block test; an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no transfer audit or interaction rules exist.
- **Arabic and RTL:** The mails and banner are translated.
