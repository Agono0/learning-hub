# 11.108 A message arriving by email into an item

A workspace can take email into an item. These entries say who may send, and what an outsider can cause.

### PRM-1114 An item address is not a permission

- **Parent / sub-features:** children PRM-1115, PRM-1116, PRM-1117, PRM-1121
- **What it does:** An item can have an address that takes email, and a message to it becomes a comment or an attachment with the sender recorded as an outside sender.
- **Rules and edge cases:**
  - 1. The address is random, at least 96 bits, and revocable.
  - 2. A message from an outside sender creates a pending entry, not a visible comment.
  - 3. The sender is recorded as unverified, since a from line can be forged.
  - 4. A test asserts that an outside message never gains a role.
  - 5. A message cannot change the item's audience, its fields, or its owner.
  - 6. The owner can turn the address off and on.
  - 7. The limits say that any person holding the address can send to it.
- **Data:** an inbound address row with a token hash.
- **API and events:** inbound received event.
- **UI:** The item address panel.
- **Repo placement:** `packages/core/src/permissions/inbound.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1115, PRM-1116, PRM-1117, PRM-1121
- **Acceptance:**
  - [ ] The address has 96 bits.
  - [ ] Outside mail is pending.
  - [ ] The sender is unverified.
  - [ ] The role test exists.
  - [ ] Mail changes no setting.
  - [ ] The owner can switch it.
  - [ ] The holder limit is stated.
- **Test plan:** a pending test, a forged sender test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no inbound module exists.
- **Arabic and RTL:** The panel is Arabic.

### PRM-1115 Sender checks

- **Parent / sub-features:** parent PRM-1114
- **What it does:** The service records the result of the sender's checks and shows it without trusting it.
- **Rules and edge cases:**
  - 1. The result of the sender's authentication is stored as passed, failed, or unknown.
  - 2. A failed result is shown with a warning and is not dropped.
  - 3. A test asserts that no result raises the sender's trust above unverified.
  - 4. A sender matching a workspace member's address is still unverified.
  - 5. Display names are shown beside the address and never alone.
  - 6. The limits say that the checks tell little about intent.
- **Data:** the check result on the entry.
- **API and events:** none.
- **UI:** The sender line.
- **Repo placement:** `packages/core/src/permissions/inbound.ts` (new).
- **Dependencies:** PRM-1114
- **Acceptance:**
  - [ ] Results have three values.
  - [ ] Failures are shown.
  - [ ] The test exists.
  - [ ] Member addresses are not trusted.
  - [ ] Names show the address.
  - [ ] The intent limit is stated.
- **Test plan:** a result test, a name test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Sender names in Arabic show beside a left to right address.

### PRM-1116 Approving or dropping a pending message

- **Parent / sub-features:** parent PRM-1114
- **What it does:** A person with the right to comment on the item approves or drops each pending message.
- **Rules and edge cases:**
  - 1. Approval turns a pending entry into a comment attributed to the outside sender.
  - 2. Dropping deletes the entry after seven days, our number.
  - 3. A test asserts that a viewer cannot approve.
  - 4. Approval does not add the sender to the workspace.
  - 5. An approved message keeps the unverified mark visible.
  - 6. The approver is recorded.
  - 7. The limits say that approval is a person's judgment and may be wrong.
- **Data:** a state on the entry.
- **API and events:** inbound approved and dropped events.
- **UI:** The pending list.
- **Repo placement:** `packages/core/src/permissions/inbound.ts` (new).
- **Dependencies:** PRM-1114, PRM-410
- **Acceptance:**
  - [ ] Approval makes a comment.
  - [ ] Drops expire at seven days.
  - [ ] The test exists.
  - [ ] No membership results.
  - [ ] The mark stays.
  - [ ] The approver is recorded.
  - [ ] The judgment limit is stated.
- **Test plan:** an approval test, a viewer test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1117 Attachments from outside

- **Parent / sub-features:** parent PRM-1114
- **What it does:** Attachments on inbound mail are held until scanned and are never opened by the service.
- **Rules and edge cases:**
  - 1. An attachment is stored as an opaque file and is not rendered by the service.
  - 2. An attachment waits for the scan result before a member can open it (PRM-1030 is not involved, the scan rules live in the held file entries).
  - 3. A test asserts that an unscanned attachment cannot be opened.
  - 4. An attachment over 25 MB, our number, is refused with a stated reason.
  - 5. An executable type is shown with a warning and a download only.
  - 6. The limits say that a clean scan is not proof of safety.
- **Data:** the scan state on the file.
- **API and events:** attachment held event.
- **UI:** The attachment chip.
- **Repo placement:** `packages/core/src/permissions/inbound.ts` (new).
- **Dependencies:** PRM-1114, PRM-1030
- **Acceptance:**
  - [ ] Files are opaque.
  - [ ] Unscanned files stay shut.
  - [ ] The test exists.
  - [ ] The cap is 25 MB.
  - [ ] Executables carry a warning.
  - [ ] The scan limit is stated.
- **Test plan:** a scan test, a size test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic.

### PRM-1118 Replies leave the workspace

- **Parent / sub-features:** parent PRM-1114
- **What it does:** A reply to an outside sender is a message sent as the person who wrote it, never as the workspace.
- **Rules and edge cases:**
  - 1. A reply shows the person's name and address in the composer before sending.
  - 2. A reply never includes other comments on the item.
  - 3. A test asserts that a reply carries no other comment text.
  - 4. A reply to an unverified sender needs the person to confirm the address.
  - 5. The workspace never replies on its own.
  - 6. The limits say that the outside sender may forward a reply.
- **Data:** none new.
- **API and events:** reply sent event.
- **UI:** The composer.
- **Repo placement:** `packages/core/src/permissions/inbound.ts` (new).
- **Dependencies:** PRM-1114
- **Acceptance:**
  - [ ] The sender is shown.
  - [ ] No other comments leak.
  - [ ] The test exists.
  - [ ] The address is confirmed.
  - [ ] No automatic replies.
  - [ ] The forward limit is stated.
- **Test plan:** a reply test, a leak test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The composer follows text direction.

### PRM-1119 Loops and floods

- **Parent / sub-features:** parent PRM-1114
- **What it does:** The address defends against mail loops and floods.
- **Rules and edge cases:**
  - 1. An address accepts 30 messages per hour, our number, and later ones are refused with a stated answer.
  - 2. A message with an automatic reply mark is not answered and not approved by default.
  - 3. A test asserts that the 31st message in an hour is refused.
  - 4. A sender sending more than ten pending messages an hour is blocked for a day.
  - 5. The owner sees blocked senders and can unblock.
  - 6. The limits say that the numbers are ours and spam can still fill a pending list.
- **Data:** counters per address.
- **API and events:** inbound throttled event.
- **UI:** The blocked list.
- **Repo placement:** `packages/core/src/permissions/inbound.ts` (new).
- **Dependencies:** PRM-1114
- **Acceptance:**
  - [ ] The rate is 30 per hour.
  - [ ] Auto replies are held.
  - [ ] The test exists.
  - [ ] Blocks last one day.
  - [ ] Unblocking works.
  - [ ] The spam limit is stated.
- **Test plan:** a rate test, a block test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The blocked list is Arabic.

### PRM-1120 Turning the address off

- **Parent / sub-features:** parent PRM-1114
- **What it does:** When the owner turns the address off or the item is archived, mail is refused and nothing is lost.
- **Rules and edge cases:**
  - 1. A refused message gets a stated permanent answer.
  - 2. Pending entries stay until the owner handles them.
  - 3. A test asserts that no mail is accepted after off.
  - 4. Archiving the workspace turns every address off.
  - 5. Turning back on gives the same address unless it was rotated.
  - 6. The limits say that senders may not read the refusal.
- **Data:** the off flag.
- **API and events:** address turned off event.
- **UI:** The switch.
- **Repo placement:** `packages/core/src/permissions/inbound.ts` (new).
- **Dependencies:** PRM-1114
- **Acceptance:**
  - [ ] Refusal is stated.
  - [ ] Pending entries stay.
  - [ ] The test exists.
  - [ ] Archive turns addresses off.
  - [ ] The address is kept.
  - [ ] The reader limit is stated.
- **Test plan:** an off test, an archive test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The switch labels are Arabic.

### PRM-1121 What an item address cannot promise

- **Parent / sub-features:** parent PRM-1114
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. An item address cannot prove who sent a message.
  - 2. An item address cannot stop a holder from sending.
  - 3. An item address cannot make an attachment safe.
  - 4. An item address cannot recall a reply.
  - 5. An item address cannot hide that the item exists from a holder.
  - 6. An item address cannot filter all spam.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/inbound.ts` (new).
- **Dependencies:** PRM-1114
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
