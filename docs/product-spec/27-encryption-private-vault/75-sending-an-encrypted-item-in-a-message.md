# 27.75 Sending an encrypted item in a message

Putting a vault item into a message is the moment it can leave the vault. These entries say what a recipient gets and what the sender gives up.

### ENC-740 A sent item is a link, not a copy

- **Parent / sub-features:** children ENC-741 (recipient), ENC-745 (revoke), ENC-749 (limits)
- **What it does:** Attaching a vault item to a message inserts a link to the item, and the recipient reads it through the vault's own check.
- **Rules and edge cases:**
  - 1. The link carries the item id and a share token, and no key material.
  - 2. The recipient must be a person with a share, or the link must be a link share with its own expiry (PRM-761).
  - 3. The item stays in the vault, so a change to it is seen by the recipient on their next read.
  - 4. A test asserts that the message body contains no ciphertext and no key.
  - 5. A recipient who already has access gets no new share, and the message just points at the item.
  - 6. The sender sees one line in the message composer saying the recipient reads the current version.
  - 7. The limits say that a link is only as private as the message it travels in, and a forwarded message forwards the link.
- **Data:** the link record with its share token.
- **API and events:** the item attached event.
- **UI:** The composer line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, PRM-040, ENC-741.
- **Acceptance:**
  - [ ] The link carries no key material.
  - [ ] Access needs a share.
  - [ ] The item stays in the vault.
  - [ ] The no ciphertext test exists.
  - [ ] An existing recipient gets no new share.
  - [ ] The composer line appears.
  - [ ] The forwarding limit is stated.
- **Test plan:** a link test, a body scan test, a share test.
- **Sources:** our design.
- **Baseline:** `[~]` the link form exists for decks and courses, not for vault items: `buildShareLink` (`packages/core/src/share-channels/links.ts:67`) with `SHARE_LINK_PATH = '/shared/join'` (16) and `SHARE_LINK_VERSION = '2'` (19), and the `lh-share/v1` envelope in `packages/core/src/share/index.ts:13`, whose `type` is `'deck' | 'course'` (16). No envelope carries a vault item or its key, so "a link, not a copy" has nothing to apply to yet.
- **Arabic and RTL:** The composer line is Arabic.

### ENC-741 What the recipient sees

- **Parent / sub-features:** parent ENC-740
- **What it does:** The recipient sees the item's name and a prompt to open it, and the message itself never holds the decrypted content.
- **Rules and edge cases:**
  - 1. The message shows the item name as the sender wrote it and no preview of the body.
  - 2. Opening runs the vault's access check on the recipient's device, so a recipient without a key sees the access message.
  - 3. The message record keeps the item id, so a later revoke can be reflected in the message.
  - 4. A test asserts that the message record contains no item body.
  - 5. A recipient on a device without the vault sees a page that asks them to sign in, and not the content.
  - 6. The item's open is recorded against the item's own first open time (PRM-741).
  - 7. The limits say that the recipient's device decrypts the item, so the message is not a second protection.
- **Data:** the item id on the message.
- **API and events:** none.
- **UI:** The item name and the open prompt.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, PRM-040, PRM-741.
- **Acceptance:**
  - [ ] Only the name is shown.
  - [ ] Opening checks access.
  - [ ] The item id is on the message.
  - [ ] The no body test exists.
  - [ ] A device without the vault sees a sign in page.
  - [ ] The open is recorded on the item.
  - [ ] The device decryption limit is stated.
- **Test plan:** a message test, an access test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` the recipient side exists for channels: `parseShareTarget` (`packages/core/src/share-channels/links.ts:97`), `channelCardSourceKey` (`packages/core/src/share-channels/import.ts:39`) and the import route under `apps/web/src/server/handlers/share/import`. Nothing renders a vault item to a recipient, because no vault item can be sent.
- **Arabic and RTL:** The prompt is Arabic and the item name keeps its direction.

### ENC-742 An item sent to someone outside the workspace

- **Parent / sub-features:** parent ENC-740
- **What it does:** Sending to an outside address creates a link share with an expiry the sender chooses, and the composer says so before the message goes.
- **Rules and edge cases:**
  - 1. The composer requires an expiry for an outside recipient, with a maximum of 30 days.
  - 2. The link is bound to the address, so a forwarded message does not work for another person (PRM-768).
  - 3. The message states that the recipient will be asked for a code sent to their address.
  - 4. A test asserts that an outside attachment without an expiry is refused.
  - 5. The link share is created at send time and not at compose time, so a draft creates nothing.
  - 6. The sender gets one line when the recipient first opens the item.
  - 7. The limits say that the address binding depends on the mailbox, and a mailbox that forwards defeats it.
- **Data:** the link share with its expiry.
- **API and events:** the outside link created event.
- **UI:** The expiry choice in the composer.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, PRM-768, PRM-761.
- **Acceptance:**
  - [ ] An expiry is required, capped at 30 days.
  - [ ] The link is bound to the address.
  - [ ] The message explains the code.
  - [ ] The refusal test exists.
  - [ ] A draft creates nothing.
  - [ ] The sender gets one open line.
  - [ ] The forwarding mailbox limit is stated.
- **Test plan:** an expiry test, a binding test, a draft test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: an outside recipient is not modelled for a vault item. The link helpers carry a host base URL (`normalizeHostBaseUrl`, `packages/core/src/share-channels/links.ts:45`) and no recipient identity.
- **Arabic and RTL:** The composer text is Arabic and the address stays Latin.

### ENC-743 An item sent inside a thread that is later shared

- **Parent / sub-features:** parent ENC-740
- **What it does:** A message with a vault link cannot be shared onward in a way that gives the new reader access, and the product says so once.
- **Rules and edge cases:**
  - 1. Forwarding the message carries the link, and the link's own rules decide access, so a new reader without a share sees the access message.
  - 2. The product does not offer to convert a forwarded link into a share, since that would widen access silently.
  - 3. A person who receives a forwarded link can ask the sender for access, which sends one line.
  - 4. A test asserts that a forwarded link gives no access without a share.
  - 5. The message shows the original sender's name, so the new reader knows who to ask.
  - 6. The sender is told once when someone asks for access, and the notice names the item.
  - 7. The limits say that the product cannot tell how many times a message was forwarded.
- **Data:** none new.
- **API and events:** the access requested event.
- **UI:** The ask for access action.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, PRM-040, PRM-616.
- **Acceptance:**
  - [ ] A forwarded link gives no access.
  - [ ] No silent conversion exists.
  - [ ] Asking sends one line.
  - [ ] The forwarded link test exists.
  - [ ] The original sender is named.
  - [ ] The notice names the item.
  - [ ] The forward count limit is stated.
- **Test plan:** a forward test, an ask test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no thread travels with a link. `buildShareLink` (`packages/core/src/share-channels/links.ts:67`) builds from a channel and an item, and `ShareLinkParts` (21) names no thread or message.
- **Arabic and RTL:** The ask action is Arabic.

### ENC-744 An item deleted while a message points at it

- **Parent / sub-features:** parent ENC-740
- **What it does:** A link to a deleted item shows a plain ended message, and the message record keeps the item id so the end is explainable.
- **Rules and edge cases:**
  - 1. The link shows one line saying the item is no longer available, with no reason.
  - 2. The item's key is destroyed with the delete (ENC-580), so a stored copy of the ciphertext is unreadable.
  - 3. The message record keeps the item id and the delete time is not shown to the recipient.
  - 4. A test asserts that a deleted item's link shows the ended message and no title.
  - 5. The sender is not notified, since they may have deleted it themselves.
  - 6. A restored item from a hold makes the link work again, since the id is the same (PRM-793).
  - 7. The limits say that a recipient who opened the item before the delete keeps what they read.
- **Data:** none new.
- **API and events:** none.
- **UI:** The ended message.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, ENC-580, PRM-793.
- **Acceptance:**
  - [ ] The ended message is plain.
  - [ ] The key is destroyed.
  - [ ] No delete time is shown.
  - [ ] The ended test exists.
  - [ ] No notice to the sender.
  - [ ] A restore makes it work again.
  - [ ] The earlier read limit is stated.
- **Test plan:** a delete test, a restore test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` key destruction exists as an act of its own: `runShred` (`packages/core/src/private-vault/shred.ts:59`) with `assertKeysFirst` (51) and the confirm word (49). Nothing connects it to a message that still points at the item, which is what the entry adds.
- **Arabic and RTL:** The ended message is Arabic.

### ENC-745 Revoking the share behind a message

- **Parent / sub-features:** parent ENC-740
- **What it does:** Revoking the share ends the recipient's access, and the message stays with the ended link.
- **Rules and edge cases:**
  - 1. The revoke applies on the recipient's next request, per PRM-740, and the message is not edited.
  - 2. The recipient sees the access ended message from PRM-748, since they had access and lost it.
  - 3. The sender's message record notes the revoke time, so the sender can explain the end.
  - 4. A test asserts that the recipient's link shows the access ended message after a revoke.
  - 5. The revoke does not delete the message, and deleting a message is a separate act.
  - 6. A revoke of a link share invalidates the token at once, and a bound link ends with the share.
  - 7. The limits say that the product cannot recall the message, and a recipient keeps the text of it.
- **Data:** the revoke time on the message record.
- **API and events:** the share revoked event.
- **UI:** The access ended message.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, PRM-740, PRM-748.
- **Acceptance:**
  - [ ] The revoke applies on the next request.
  - [ ] The recipient sees the access ended message.
  - [ ] The revoke time is on the record.
  - [ ] The revoke test exists.
  - [ ] The message is not deleted.
  - [ ] A link token ends at once.
  - [ ] The no recall limit is stated.
- **Test plan:** a revoke test, a token test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` revocation without rotating the creator's secret already has a shape: invite tokens are stored as hashes so one invite can be revoked on its own (`packages/core/src/share-channels/invites.ts:6`-9), with `normalizeInviteToken` (15). Nothing revokes a vault-item share, because no vault item can be shared.
- **Arabic and RTL:** The message is Arabic.

### ENC-746 An item sent to a group

- **Parent / sub-features:** parent ENC-740
- **What it does:** Sending to a group shares with the group, so a member added later can read the item, and the composer says so.
- **Rules and edge cases:**
  - 1. The composer states that a group share covers current and future members (PRM-580).
  - 2. The message shows the group name and not a list of members.
  - 3. A member who joins later sees the item in the group's list and in the message, since the message is in the group's history.
  - 4. A test asserts that a later member can open an item shared to the group.
  - 5. Removing a member from the group ends their access at once, per the group rules.
  - 6. The sender cannot pick individual members out of a group share, and the composer offers a person instead.
  - 7. The limits say that a group share is wider than a message, since it reaches people who never saw the message.
- **Data:** none new.
- **API and events:** none.
- **UI:** The composer line about future members.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, PRM-580, PRM-745.
- **Acceptance:**
  - [ ] The future member line appears.
  - [ ] The group name is shown.
  - [ ] A later member can open it.
  - [ ] The later member test exists.
  - [ ] A removed member loses access.
  - [ ] No individual picking exists.
  - [ ] The wider reach limit is stated.
- **Test plan:** a group share test, a later member test, a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no group send. `deckCardsToChannelItems` (`packages/core/src/share-channels/publish.ts:35`) publishes to a channel, which is one audience rather than a group with its own membership.
- **Arabic and RTL:** The group name keeps its direction and the line is Arabic.

### ENC-747 An item sent with a note about its contents

- **Parent / sub-features:** parent ENC-740
- **What it does:** The message text is outside the vault, and the composer warns when the note names something the item holds.
- **Rules and edge cases:**
  - 1. The composer check compares the note with the item's name and its attachment names, on the client.
  - 2. A match shows one line saying the message text is not encrypted and names the matched word.
  - 3. The warning does not block, since a sender may intend to describe the item.
  - 4. A test asserts that a note with the item's name shows the warning once.
  - 5. The check does not read the item's body, since the body may be large and the note is short.
  - 6. The warning is shown once per message and not per word.
  - 7. The limits say that a note can reveal content without naming it, and the check cannot see that.
- **Data:** none.
- **API and events:** none.
- **UI:** The warning line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, ENC-741, ENC-556.
- **Acceptance:**
  - [ ] The check covers the name and attachment names.
  - [ ] The line names the matched word.
  - [ ] It does not block.
  - [ ] The once test exists.
  - [ ] The body is not read.
  - [ ] One line per message.
  - [ ] The indirect reveal limit is stated.
- **Test plan:** a check test, a once test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no note travels with a link. The envelope `metadata` carries title, item count, author and description (`packages/core/src/share/index.ts:18`-23), which is the envelope's own label, not a sender's note.
- **Arabic and RTL:** The warning is Arabic.

### ENC-748 An item sent from a vault the recipient cannot open

- **Parent / sub-features:** parent ENC-740
- **What it does:** An item in a vault the recipient has no key for is refused at compose time, rather than sent as a link that cannot work.
- **Rules and edge cases:**
  - 1. The composer checks whether the recipient can unwrap the item's key, using the vault's membership, and refuses with a stated error when they cannot.
  - 2. The error offers to move the item to a shared vault, which is a separate action with its own confirmation.
  - 3. A test asserts that an item in a private vault cannot be attached for an outside recipient.
  - 4. The check runs at compose time and again at send time, since a membership can change in between.
  - 5. A refusal names the vault and not the item, so a screenshot of the error reveals less.
  - 6. A send that fails the second check leaves the message unsent and the draft intact.
  - 7. The limits say that a recipient who had access at compose and lost it before reading sees the access message, and the product cannot prevent that.
- **Data:** none.
- **API and events:** the attach refused event.
- **UI:** The error and the move offer.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, ENC-020, PRM-040.
- **Acceptance:**
  - [ ] The check runs at compose and send.
  - [ ] A refusal offers the move.
  - [ ] The private vault test exists.
  - [ ] The double check exists.
  - [ ] The error names the vault only.
  - [ ] A failed send keeps the draft.
  - [ ] The lost access limit is stated.
- **Test plan:** a refusal test, a double check test, a draft test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: a recipient who cannot open the vault is not a case, since a vault item is never sent. The nearest piece is `computeEnvelopeChecksum` (`packages/core/src/share/index.ts:46`), which detects tampering and says nothing about keys.
- **Arabic and RTL:** The error is Arabic and the vault name keeps its direction.

### ENC-749 What sending an item cannot promise

- **Parent / sub-features:** parent ENC-740
- **What it does:** The limits are stated, because a vault link inside a message looks sealed.
- **Rules and edge cases:**
  - 1. It cannot keep the message text secret, which is outside the vault and visible to the mail system.
  - 2. It cannot keep a recipient from copying the item while they have access.
  - 3. It cannot stop a forwarded message from carrying the link, and only the share decides access.
  - 4. It cannot hide the item's name from the message, which shows it as the sender wrote it.
  - 5. It cannot undo a decryption on a device the recipient controls.
  - 6. It cannot verify that the recipient's mailbox belongs to the person named, per the address binding limit (ENC-742).
  - 7. Nothing here weakens a permission check, and a conflict between a smoother send and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the sending help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-740, ENC-742, ENC-747.
- **Acceptance:**
  - [ ] The message text limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The forward limit is stated.
  - [ ] The name limit is stated.
  - [ ] The device decryption limit is stated.
  - [ ] The mailbox limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for sending an item. The nearest pieces are `diffPublishableItems` (`packages/core/src/share-channels/publish.ts:115`) and the invite-token hashes, which bound publishing and invites rather than a message.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
