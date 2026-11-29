# 11.78 A person with two accounts

People sign in with a work address and a personal one. These entries say what the product keeps apart, and where the two can meet.

### PRM-820 Two accounts are two identities

- **Parent / sub-features:** children PRM-821 (switching), PRM-826 (merging), PRM-829 (limits)
- **What it does:** Two accounts are separate people to the product, and no share, group, or role crosses between them.
- **Rules and edge cases:**
  - 1. Each account has its own member row, its own id, and its own sessions.
  - 2. A share given to one account does not reach the other, even with the same person behind both.
  - 3. The product does not link accounts by device, by address domain, or by name.
  - 4. A test asserts that a share to account A is not readable by account B on the same device.
  - 5. The device keeps one active account at a time per vault, and a second account is a separate session.
  - 6. A person can see which account is active in the account switcher, which names the workspace and the address.
  - 7. The limits say that a person who shares an item from the wrong account has shared it as that account, and the record says so.
- **Data:** two member rows and two session sets.
- **API and events:** none.
- **UI:** The account switcher with workspace and address.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-821.
- **Acceptance:**
  - [ ] Two ids and two session sets.
  - [ ] No share crosses.
  - [ ] No linking by device or name.
  - [ ] The cross read test exists.
  - [ ] One active account per vault.
  - [ ] The switcher names both.
  - [ ] The wrong account limit is stated.
- **Test plan:** a cross read test, a session test, a switcher test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` keys permissions by one identity per request.
- **Arabic and RTL:** The switcher is Arabic and addresses stay Latin.

### PRM-821 Switching between accounts on one device

- **Parent / sub-features:** parent PRM-820
- **What it does:** Switching ends the first account's session view and asks for the second account's sign in, so a switch is not a silent identity change.
- **Rules and edge cases:**
  - 1. The switch closes the first account's open item, unsaved text is offered for keeping as a draft, and the second account starts at its own home.
  - 2. The second account signs in, unless its session is still live, in which case the switch uses that session.
  - 3. The device's local vault stays with the first account and is not readable by the second, since the keys differ.
  - 4. A test asserts that the second account cannot open the first account's vault without its key.
  - 5. The switch is not recorded in either workspace's audit, since it is a device act.
  - 6. A shared device setting locks the vault on switch (ENC-674).
  - 7. The limits say that a person who leaves a device unlocked has left the active account open, and the switch is not a lock.
- **Data:** none.
- **API and events:** none.
- **UI:** The draft offer on switch.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, ENC-674, PRM-380.
- **Acceptance:**
  - [ ] A switch closes the open item.
  - [ ] Unsaved text is offered as a draft.
  - [ ] A live session is reused.
  - [ ] The vault separation test exists.
  - [ ] No audit record is made.
  - [ ] A shared device locks on switch.
  - [ ] The unlocked device limit is stated.
- **Test plan:** a switch test, a vault test, a shared device test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The draft offer is Arabic.

### PRM-822 A notification for the wrong account

- **Parent / sub-features:** parent PRM-820
- **What it does:** A notification names the workspace and the account, so a person with two accounts can tell which one is asking.
- **Rules and edge cases:**
  - 1. Every notification carries the workspace name and the account address in its body.
  - 2. The device shows the account name on the notification, and the product does not rely on the device to do it.
  - 3. Opening a notification switches to that account, which is a switch under PRM-821.
  - 4. A test asserts that a notification body contains the workspace name.
  - 5. A notification for a workspace the person has left is not delivered, and the queue drops it.
  - 6. The notification settings are per account and not per device, so muting one account does not mute the other.
  - 7. The limits say that two accounts in two workspaces with the same name still look alike, and the address is the tell.
- **Data:** none new.
- **API and events:** the notification event with the account.
- **UI:** The notification body.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, PRM-821, PRM-614.
- **Acceptance:**
  - [ ] The body names workspace and address.
  - [ ] The device label is a bonus.
  - [ ] Opening switches account.
  - [ ] The body test exists.
  - [ ] A left workspace drops its notifications.
  - [ ] Settings are per account.
  - [ ] The same name limit is stated.
- **Test plan:** a body test, a switch test, a settings test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notification is Arabic and the address stays Latin.

### PRM-823 An invitation to the wrong address

- **Parent / sub-features:** parent PRM-820
- **What it does:** An invitation to an address the person uses for another account is not accepted automatically, and the screen says which account will join.
- **Rules and edge cases:**
  - 1. The invite screen shows the address it was sent to and the account currently signed in, and it refuses when they differ.
  - 2. The refusal offers to sign in with the invited address, which starts a sign in and not a merge.
  - 3. A test asserts that an invite to another address cannot be accepted by the signed in account.
  - 4. The refusal names both addresses, since the person owns both and needs to see the difference.
  - 5. A person who accepts with the invited address joins as a new member of that workspace.
  - 6. The invite stays valid until its own expiry after a refusal, so a mistaken click costs nothing.
  - 7. The limits say that two addresses that forward to one mailbox still make two accounts, and the product cannot tell they are one person.
- **Data:** none.
- **API and events:** none.
- **UI:** The refusal with both addresses.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, PRM-742, PRM-821.
- **Acceptance:**
  - [ ] The addresses are compared.
  - [ ] A mismatch is refused.
  - [ ] Signing in with the invited address is offered.
  - [ ] The refusal test exists.
  - [ ] Both addresses are named.
  - [ ] The invite survives a refusal.
  - [ ] The forwarding limit is stated.
- **Test plan:** a mismatch test, a sign in test, an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic and addresses stay Latin.

### PRM-824 A person who is a guest in one workspace and a member in another

- **Parent / sub-features:** parent PRM-820
- **What it does:** The same account can be a guest in one workspace and a member in another, and each workspace's rules apply only to its own.
- **Rules and edge cases:**
  - 1. The guest scope in one workspace does not limit what the account can do in the other.
  - 2. A policy in the member workspace, such as a required second factor, does not apply in the guest workspace.
  - 3. The account switcher shows both with their kind, so the person knows which hat is on.
  - 4. A test asserts that a guest denial in one workspace does not deny a member action in the other.
  - 5. A share from the member workspace cannot be forwarded into the guest workspace by the product, since that would cross workspaces.
  - 6. The person can copy a link by hand, and the guest workspace's own share rules then apply.
  - 7. The limits say that a person's two hats can confuse a reader of a comment, and the comment shows the workspace name.
- **Data:** none.
- **API and events:** none.
- **UI:** The kind in the account switcher.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, PRM-800, PRM-100.
- **Acceptance:**
  - [ ] Guest scope stays in its workspace.
  - [ ] Policies stay in their workspace.
  - [ ] The switcher shows the kind.
  - [ ] The independence test exists.
  - [ ] No cross workspace forwarding exists.
  - [ ] A copied link follows the guest rules.
  - [ ] The confusion limit is stated.
- **Test plan:** a policy test, a denial test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The switcher is Arabic.

### PRM-825 A search that spans two accounts

- **Parent / sub-features:** parent PRM-820
- **What it does:** Search covers the active account only, and the product says so when a person searches for something that exists in the other account.
- **Rules and edge cases:**
  - 1. Search runs against the active account and never across accounts.
  - 2. An empty result shows one line saying the search covered this account only, with a switch action.
  - 3. The line appears only when the person has more than one account on the device.
  - 4. A test asserts that a result from the other account never appears.
  - 5. The switch action keeps the query, so the person does not retype it.
  - 6. Search history is per account and is not carried across a switch.
  - 7. The limits say that the product cannot tell whether a term exists in another account, so the line is a hint and not a claim.
- **Data:** none.
- **API and events:** none.
- **UI:** The one line and the switch action.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, PRM-821, PRM-010.
- **Acceptance:**
  - [ ] Search is account scoped.
  - [ ] The hint line appears on an empty result.
  - [ ] It appears only with two accounts.
  - [ ] The no cross result test exists.
  - [ ] The query is kept on switch.
  - [ ] History is per account.
  - [ ] The hint limit is stated.
- **Test plan:** a scope test, a hint test, a switch test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-826 Merging two accounts

- **Parent / sub-features:** parent PRM-820
- **What it does:** The product does not merge two accounts, and the help says what a person can do instead, so nobody waits for a feature that will not come.
- **Rules and edge cases:**
  - 1. There is no merge action anywhere in the product, and the help says so in one sentence.
  - 2. The help lists what a person can do: keep both, transfer items one by one, and ask an admin to invite the other address.
  - 3. A transfer between accounts follows the vault move rules (ENC-698) and keeps the item's history.
  - 4. A test asserts that no route in the product performs a merge.
  - 5. The support team cannot merge either, and the help says that, so a person does not ask.
  - 6. A person who owns both addresses can move their items and then leave one workspace, which is two recorded acts.
  - 7. The limits say that a merge would combine audit histories, and the product keeps them separate on purpose.
- **Data:** none.
- **API and events:** none.
- **UI:** The one sentence in the help.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, ENC-698, PRM-781.
- **Acceptance:**
  - [ ] No merge action exists.
  - [ ] The help names the alternatives.
  - [ ] A transfer keeps history.
  - [ ] The no merge test exists.
  - [ ] The help says support cannot merge.
  - [ ] Moving and leaving are two acts.
  - [ ] The audit separation reason is stated.
- **Test plan:** a route scan test, a transfer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The help sentence is Arabic.

### PRM-827 A device shared by two people with two accounts

- **Parent / sub-features:** parent PRM-820
- **What it does:** Two people on one device each keep their own account and their own vault, and neither can open the other's.
- **Rules and edge cases:**
  - 1. Each account has its own vault key and its own local vault, and the product does not share a vault between accounts.
  - 2. The switch requires the second person's own sign in, since a session is not shared.
  - 3. A shared device setting applies per account, so one person can set it without changing the other's.
  - 4. A test asserts that a second person's account cannot read the first person's vault file.
  - 5. The device's download folder is shared by the operating system, and the help says that an export lands where both can read it.
  - 6. Removing one account from the device does not remove the other's data.
  - 7. The limits say that a device with one operating system account is one trust boundary, and the product cannot change that.
- **Data:** none new.
- **API and events:** none.
- **UI:** The per account device setting.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, ENC-674, ENC-650.
- **Acceptance:**
  - [ ] Vaults are per account.
  - [ ] A switch needs the person's sign in.
  - [ ] The device setting is per account.
  - [ ] The vault file test exists.
  - [ ] The shared download folder is stated.
  - [ ] Removing one account leaves the other.
  - [ ] The trust boundary limit is stated.
- **Test plan:** a vault test, a switch test, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The help text is Arabic.

### PRM-828 An account that is closed while another stays open

- **Parent / sub-features:** parent PRM-820
- **What it does:** Closing one account leaves the other untouched, and the person is told what will happen to the closed one before they confirm.
- **Rules and edge cases:**
  - 1. The close screen names the account and states that the other account is not affected.
  - 2. Closing ends that account's sessions and removes it from the device's switcher.
  - 3. Items owned by the closed account follow the account deletion rule for a workspace (PRM-786 has the membership case; an account with workspaces needs its own confirmation).
  - 4. A test asserts that the other account still signs in after a close.
  - 5. The close is recorded in each workspace the account belonged to.
  - 6. The device's local vault for the closed account is removed, since its key is gone.
  - 7. The limits say that a person who closes the wrong account cannot undo it by signing in with the other.
- **Data:** the close record.
- **API and events:** the account closed event.
- **UI:** The close screen naming the account.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, PRM-781, ENC-640.
- **Acceptance:**
  - [ ] The screen names the account.
  - [ ] It says the other is unaffected.
  - [ ] Sessions end and the switcher drops it.
  - [ ] The other account test exists.
  - [ ] Each workspace records it.
  - [ ] The local vault is removed.
  - [ ] The wrong account limit is stated.
- **Test plan:** a close test, a session test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The close screen is Arabic.

### PRM-829 What two accounts cannot promise

- **Parent / sub-features:** parent PRM-820
- **What it does:** The limits are stated, because a person expects the product to know they are one person.
- **Rules and edge cases:**
  - 1. It cannot tell that two accounts belong to one person, and it does not try.
  - 2. It cannot combine two audit histories, so a reviewer sees half the picture from one account.
  - 3. It cannot keep a share from the wrong account out of the record, and the record names the account that made it.
  - 4. It cannot stop a person from signing in with the wrong account, and the switcher is the only guard.
  - 5. It cannot merge two accounts, and a transfer is one item at a time.
  - 6. It cannot keep two accounts' local vaults apart on a device that the operating system account shares, beyond the vault file itself.
  - 7. Nothing here weakens a permission check, and a conflict between a friendlier single identity and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the accounts help.
- **Repo placement:** `packages/core/src/permissions/account.ts` (new).
- **Dependencies:** PRM-820, PRM-826, PRM-827.
- **Acceptance:**
  - [ ] The identity limit is stated.
  - [ ] The audit limit is stated.
  - [ ] The wrong account record limit is stated.
  - [ ] The sign in limit is stated.
  - [ ] The no merge limit is stated.
  - [ ] The local vault limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
