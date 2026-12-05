# 11.96 Handing a workspace to a new owner

An owner leaves. These entries say how the workspace changes hands without a gap.

### PRM-1000 An owner transfer is one action with two confirmations

- **Parent / sub-features:** children PRM-1001 (transfer), PRM-1006 (record), PRM-1009 (limits)
- **What it does:** The current owner names a new owner, and the transfer needs the current owner's confirmation and the new owner's acceptance.
- **Rules and edge cases:**
  - 1. The current owner picks one member with the admin grant, and the transfer screen shows what the new owner will hold.
  - 2. The transfer applies only after the new owner accepts, so no one is made an owner without agreeing.
  - 3. A test asserts that the transfer does not apply before acceptance.
  - 4. A workspace has exactly one owner at a time, so the transfer moves the role rather than adding it.
  - 5. The current owner keeps their admin role after the transfer, since a former owner is still a member unless they leave.
  - 6. A transfer offer expires after seven days, which is our number, and the current owner can withdraw it before acceptance.
  - 7. The limits say that a transfer cannot be undone by the former owner, and the new owner can transfer it back.
- **Data:** the transfer offer record.
- **API and events:** the owner transfer offered event.
- **UI:** The transfer screen.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1001.
- **Acceptance:**
  - [ ] One admin is picked.
  - [ ] Acceptance is required.
  - [ ] The pre acceptance test exists.
  - [ ] One owner at a time.
  - [ ] The former owner keeps admin.
  - [ ] Seven day expiry and withdrawal work.
  - [ ] The no undo limit is stated.
- **Test plan:** an acceptance test, an expiry test, a role test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no owner transfer path.
- **Arabic and RTL:** The transfer screen is Arabic.

### PRM-1001 What the new owner sees before accepting

- **Parent / sub-features:** parent PRM-1000
- **What it does:** The acceptance screen lists the duties and the irreversibles, so the person knows what they are taking on.
- **Rules and edge cases:**
  - 1. The screen names the member count, the guest count, the storage used, and the plan's state.
  - 2. It says that the owner is the only role that can transfer the workspace and delete it (PRM-1005).
  - 3. It says that the owner is the last resort for a billing question and a recovery request.
  - 4. A test asserts that the screen names the deletion power.
  - 5. The screen is one page and does not repeat the workspace's settings.
  - 6. A person can decline, and a decline ends the offer and tells the current owner.
  - 7. The limits say that a duty on this screen is a description and not an enforcement, and the grants enforce.
- **Data:** none new.
- **API and events:** none.
- **UI:** The acceptance screen.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-410, PRM-1005.
- **Acceptance:**
  - [ ] Four facts are named.
  - [ ] The deletion power is named.
  - [ ] The last resort duty is named.
  - [ ] The deletion test exists.
  - [ ] The screen is one page.
  - [ ] Declining ends the offer.
  - [ ] The description limit is stated.
- **Test plan:** a screen test, a decline test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen is Arabic.

### PRM-1002 A transfer while the current owner is unreachable

- **Parent / sub-features:** parent PRM-1000
- **What it does:** An admin cannot take ownership without the owner, and the product has one stated path for a workspace whose owner is gone.
- **Rules and edge cases:**
  - 1. The product has no self service ownership claim, since a claim would be a takeover path (PRM-1005).
  - 2. The stated path is a support request that needs two admins to confirm and a stated waiting period of fourteen days.
  - 3. The waiting period gives the owner a notice and a chance to object, and an objection stops the path.
  - 4. A test asserts that an objection stops the ownership path.
  - 5. The support role runs the process and holds no grant in the workspace (PRM-480).
  - 6. The new owner is the admin who requested it, and the other admins are told.
  - 7. The limits say that the product cannot verify that an owner is gone, and the process is slow on purpose.
- **Data:** the claim request record.
- **API and events:** the ownership claim opened event.
- **UI:** The claim screen.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-480, PRM-1010.
- **Acceptance:**
  - [ ] No self service claim exists.
  - [ ] Two admins confirm.
  - [ ] Fourteen days apply.
  - [ ] The objection test exists.
  - [ ] Support holds no grant.
  - [ ] The other admins are told.
  - [ ] The slow on purpose limit is stated.
- **Test plan:** a claim test, an objection test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen is Arabic.

### PRM-1003 A transfer of a workspace that holds a paid plan

- **Parent / sub-features:** parent PRM-1000
- **What it does:** A transfer does not move the payment method, and the acceptance screen says that billing stays with the current payer until it is changed.
- **Rules and edge cases:**
  - 1. The transfer changes roles and nothing about billing.
  - 2. The screen names the current payer's role, which is the owner at the time, and says that the new owner becomes the payer's role holder.
  - 3. The new owner sees the plan's renewal date before accepting.
  - 4. A test asserts that the transfer does not charge anything.
  - 5. The product does not move a card between accounts, and a new payment method is entered by the new owner (PRM-1005).
  - 6. An unpaid balance stays with the workspace and not with the person, and the new owner sees it.
  - 7. The limits say that a transfer can hand someone a bill, and the screen says so before acceptance.
- **Data:** none new.
- **API and events:** none.
- **UI:** The plan section of the acceptance screen.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-1001, PRM-1010.
- **Acceptance:**
  - [ ] Billing is unchanged by the transfer.
  - [ ] The payer role is named.
  - [ ] The renewal date is shown.
  - [ ] The no charge test exists.
  - [ ] No card is moved.
  - [ ] The balance is shown.
  - [ ] The bill limit is stated.
- **Test plan:** a billing test, a charge scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The section is Arabic.

### PRM-1004 A transfer while an owner is suspended

- **Parent / sub-features:** parent PRM-1000; children PRM-795
- **What it does:** A suspended owner cannot transfer or accept a transfer, and the workspace waits or uses the owner gone path.
- **Rules and edge cases:**
  - 1. The transfer action needs an active owner, so a suspended owner sees it disabled with a stated reason.
  - 2. A suspended person cannot accept an offer, since acceptance is an action in the workspace.
  - 3. A test asserts that a suspended owner cannot transfer.
  - 4. The owner gone path is available and needs two admins (PRM-1002).
  - 5. An offer made before a suspension stays open and expires on its own.
  - 6. The suspension record names who suspended the owner, so the admins can see why (PRM-795).
  - 7. The limits say that suspending the only owner leaves the workspace on the slow path, and the help says so before a suspension.
- **Data:** none new.
- **API and events:** none.
- **UI:** The disabled action with its reason.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-795, PRM-1002.
- **Acceptance:**
  - [ ] A suspended owner cannot transfer.
  - [ ] A suspended person cannot accept.
  - [ ] The disabled test exists.
  - [ ] The slow path is available.
  - [ ] An open offer expires.
  - [ ] The suspension record names the actor.
  - [ ] The slow path limit is stated.
- **Test plan:** a suspension test, an offer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason is Arabic.

### PRM-1005 The owner's exclusive powers

- **Parent / sub-features:** parent PRM-1000
- **What it does:** Two powers belong to the owner alone, which are transferring the workspace and deleting it, and everything else can be granted to an admin.
- **Rules and edge cases:**
  - 1. The transfer power and the workspace delete power are held only by the owner.
  - 2. Every other power can be granted to an admin role, so a workspace can run day to day without the owner.
  - 3. A test asserts that an admin without the owner role cannot delete the workspace.
  - 4. The owner can delete the workspace only after typing its name and its member count, per the delete rule (PRM-790).
  - 5. A workspace delete needs the owner's unlock of their vault where the workspace holds vault items (ENC-926).
  - 6. The owner's powers are listed on the roles screen so a member knows what an owner holds.
  - 7. The limits say that two exclusive powers is a deliberate bottleneck, and the owner gone path is the escape.
- **Data:** none new.
- **API and events:** none.
- **UI:** The roles screen.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-790, ENC-926.
- **Acceptance:**
  - [ ] Two powers are exclusive.
  - [ ] Everything else is grantable.
  - [ ] The admin delete test exists.
  - [ ] The typed confirmation applies.
  - [ ] The unlock is required where vault items exist.
  - [ ] The powers are listed.
  - [ ] The bottleneck limit is stated.
- **Test plan:** an exclusive power test, a delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The roles screen is Arabic.

### PRM-1006 The record of a transfer

- **Parent / sub-features:** parent PRM-1000
- **What it does:** The record keeps the old owner, the new owner, the time, and the acceptance, and every admin can read it.
- **Rules and edge cases:**
  - 1. The record has the old owner, the new owner, the offer time, and the acceptance time.
  - 2. Every admin reads the record, and every member sees one activity line saying the workspace changed hands.
  - 3. A declined or expired offer is recorded with its outcome and no new owner.
  - 4. A test asserts that a declined offer is recorded as declined.
  - 5. The audit log gets one line for the offer and one for the acceptance (PRM-460).
  - 6. The record is kept while the workspace exists, since ownership history is what a dispute needs.
  - 7. The limits say that the record names people and times and not reasons, since a reason is the owners' own.
- **Data:** the transfer record.
- **API and events:** the owner changed event.
- **UI:** The admin record view and the member activity line.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-460, PRM-520.
- **Acceptance:**
  - [ ] Four fields are recorded.
  - [ ] Two audiences can read it.
  - [ ] A decline is recorded.
  - [ ] The decline test exists.
  - [ ] Two audit lines appear.
  - [ ] The record outlives ownership changes.
  - [ ] The no reason limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The views are Arabic.

### PRM-1007 A transfer to a guest

- **Parent / sub-features:** parent PRM-1000; children PRM-800
- **What it does:** A guest cannot be made an owner, and the picker offers only members with the admin grant.
- **Rules and edge cases:**
  - 1. The picker lists members with the admin grant and no one else.
  - 2. A guest is not a member, so a guest is not in the list (PRM-800).
  - 3. A test asserts that a guest is not offered.
  - 4. A person must be made a member and then an admin before a transfer, and the screen says so when the list is short.
  - 5. The guest's own items stay theirs and are not part of the workspace.
  - 6. A direct call naming a guest is refused with a stated line.
  - 7. The limits say that ownership needs a member, since an owner holds workspace wide powers a guest cannot hold.
- **Data:** none new.
- **API and events:** none.
- **UI:** The picker and its empty state.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-800, PRM-410.
- **Acceptance:**
  - [ ] Only admins are offered.
  - [ ] Guests are excluded.
  - [ ] The guest test exists.
  - [ ] The path is explained.
  - [ ] Guest items are unaffected.
  - [ ] A direct call is refused.
  - [ ] The member requirement limit is stated.
- **Test plan:** a picker test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The picker is Arabic.

### PRM-1008 A transfer in an archived workspace

- **Parent / sub-features:** parent PRM-1000; children PRM-850
- **What it does:** An archived workspace cannot be transferred until it is unarchived, since a transfer is a write to the workspace's roles.
- **Rules and edge cases:**
  - 1. The transfer action is disabled while archived, with a stated reason.
  - 2. The owner can unarchive and then transfer, and unarchiving needs the owner's own action (PRM-851).
  - 3. A test asserts that a transfer is refused while archived.
  - 4. An open offer made before the archive stays open and expires on its own.
  - 5. The owner gone path also waits for an unarchive, and the help says so.
  - 6. The archived workspace's records stay readable, so the ownership history is not lost.
  - 7. The limits say that an archived workspace with an unreachable owner waits, and unarchiving needs the owner.
- **Data:** none new.
- **API and events:** none.
- **UI:** The disabled action.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-850, PRM-851.
- **Acceptance:**
  - [ ] The action is disabled while archived.
  - [ ] Unarchive comes first.
  - [ ] The refusal test exists.
  - [ ] An open offer expires.
  - [ ] The slow path waits too.
  - [ ] Records stay readable.
  - [ ] The wait limit is stated.
- **Test plan:** an archive test, an offer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason is Arabic.

### PRM-1009 What an owner transfer cannot promise

- **Parent / sub-features:** parent PRM-1000
- **What it does:** The limits are stated, because a transfer feels like handing over a set of keys.
- **Rules and edge cases:**
  - 1. It cannot move a payment method or settle a balance.
  - 2. It cannot be undone by the former owner, and the new owner must transfer it back.
  - 3. It cannot happen without the new owner's acceptance.
  - 4. It cannot make a guest an owner.
  - 5. It cannot run while the workspace is archived or the owner is suspended.
  - 6. It cannot verify that the new owner is the right person beyond their account and their admin role.
  - 7. Nothing here weakens a permission check, and a conflict between a quick handover and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the transfer help.
- **Repo placement:** `packages/core/src/permissions/owner.ts` (new).
- **Dependencies:** PRM-1000, PRM-1003, PRM-1008.
- **Acceptance:**
  - [ ] The billing limit is stated.
  - [ ] The no undo limit is stated.
  - [ ] The acceptance limit is stated.
  - [ ] The guest limit is stated.
  - [ ] The blocked states limit is stated.
  - [ ] The identity limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
