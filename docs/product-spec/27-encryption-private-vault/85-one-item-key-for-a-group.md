# 27.85 One item key for a group of people

A group share needs the item key to reach many people. These entries say how that is done without one key per person holding everything.

### ENC-840 A group share wraps the key once per member

- **Parent / sub-features:** children ENC-841 (adding), ENC-845 (removing), ENC-849 (limits)
- **What it does:** A group share keeps one wrap per member for the item key, so adding and removing a member is one wrap or one deletion.
- **Rules and edge cases:**
  - 1. Each member has one wrap of the item key, made by a client that holds it.
  - 2. The wrap list is the audience, so the share and the wraps stay in step.
  - 3. A member with no wrap yet sees the item as waiting, per the invite rule (ENC-800).
  - 4. A test asserts that a group of five has five wraps for one item.
  - 5. The wraps are made in batches by any online key holder, so one device does not have to do them all.
  - 6. A member's wrap is removed when their share is revoked, and the item key is not rotated.
  - 7. The limits say that one wrap per member grows with the group, and the product does not use a single shared group key.
- **Data:** the wrap per member.
- **API and events:** the wrap added event.
- **UI:** The audience count on the item.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-800, ENC-841.
- **Acceptance:**
  - [ ] One wrap per member.
  - [ ] Wraps and share stay in step.
  - [ ] A member without a wrap waits.
  - [ ] The five wrap test exists.
  - [ ] Wraps are batched.
  - [ ] Revocation removes the wrap only.
  - [ ] The growth limit is stated.
- **Test plan:** a wrap count test, a batch test, a revoke test.
- **Sources:** our design.
- **Baseline:** `[~]` no wrap is made for a member. `KeyRing` at `packages/core/src/private-vault/key-ring.ts:37` holds exactly two slots for one vault, `passphrase` and `recovery` (`KeyMethod` at `:19`), and sharing is a server side permission: `LINK_ROLES` at `packages/core/src/access/share-link.ts:13`, `resolveLink` at `:75`, `checkGrantCeiling` at `packages/core/src/access/ceiling.ts:27`. A member reads by grant, and the item is not wrapped to anyone.
- **Arabic and RTL:** The count uses Arabic digits.

### ENC-841 Adding a member to a group share

- **Parent / sub-features:** parent ENC-840
- **What it does:** Adding a member queues one wrap, and the member reads the item once any key holder's client runs the queue.
- **Rules and edge cases:**
  - 1. The queue entry is created by the group change and not by a person.
  - 2. Any online key holder runs the queue, which needs the item key in memory.
  - 3. A member added while no key holder is online waits, and the item shows the waiting state (ENC-801).
  - 4. A test asserts that a new member reads the item after one queue pass.
  - 5. The queue entry records the group and the member, so a later removal can find it.
  - 6. The wrap is made once and a second pass does not duplicate it.
  - 7. The limits say that a group with no online key holder cannot onboard anyone, and the product has no server side key.
- **Data:** the queue entry.
- **API and events:** the wrap queued event.
- **UI:** The waiting state.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, ENC-800, ENC-801.
- **Acceptance:**
  - [ ] The group change creates the entry.
  - [ ] Any key holder can run it.
  - [ ] A member waits when none is online.
  - [ ] The one pass test exists.
  - [ ] The entry names group and member.
  - [ ] No duplicate wrap.
  - [ ] The no server key limit is stated.
- **Test plan:** a queue test, a waiting test, a duplicate test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: adding a member is a grant change (`checkGrantCeiling` at `packages/core/src/access/ceiling.ts:27`), and nothing queues a wrap. There is no queue to run, so no key holder's client has anything to drain.
- **Arabic and RTL:** The state is Arabic.

### ENC-842 Removing a member from a group share

- **Parent / sub-features:** parent ENC-840
- **What it does:** Removing a member deletes their wrap, and the item key is rotated only when the person asks for it.
- **Rules and edge cases:**
  - 1. The removal deletes the member's wrap row and their share.
  - 2. The item key stays, so the removed member's cached copy still opens (ENC-772).
  - 3. The removal screen offers rotation with one line about the cost, and rotation re-wraps for the remaining members.
  - 4. A test asserts that a removal leaves the item key unchanged.
  - 5. A rotation after a removal is recorded with the member count before and after.
  - 6. A rotation during an open editing session is deferred until the session ends, so nobody loses text (PRM-680).
  - 7. The limits say that a removal without rotation is a permission change, and the help says it in the same sentence.
- **Data:** the removal record.
- **API and events:** the wrap removed event.
- **UI:** The rotation offer.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, ENC-772, PRM-680.
- **Acceptance:**
  - [ ] The wrap and share are deleted.
  - [ ] The item key is unchanged.
  - [ ] Rotation is offered with a cost line.
  - [ ] The unchanged key test exists.
  - [ ] Rotation records both counts.
  - [ ] Rotation defers during an edit.
  - [ ] The permission change limit is stated.
- **Test plan:** a removal test, a rotation test, a defer test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: removal is a grant change and the key is never rotated for it. The only rotations in the tree are `changePassphrase` at `packages/core/src/private-vault/key-ring.ts:260` and `rotateRecoveryKey` at `:324`, both of which rewrite this vault's own slots and know nothing about members.
- **Arabic and RTL:** The line is Arabic.

### ENC-843 A group with a hundred members

- **Parent / sub-features:** parent ENC-840
- **What it does:** A large group share shows its wrap progress, and the item stays readable for members whose wrap exists while the rest wait.
- **Rules and edge cases:**
  - 1. The item shows the wrapped count against the member count, in one line.
  - 2. A member whose wrap exists reads the item, and the others see the waiting state.
  - 3. The queue processes at most 200 wraps per pass, so a large group takes several passes.
  - 4. A test asserts that a partial wrap leaves earlier members reading.
  - 5. The count line is visible to members and not only to admins, since it explains a waiting state.
  - 6. A group that loses and regains members repeatedly does not create duplicate queue entries.
  - 7. The limits say that a very large group takes time to become fully readable, and the count is the only progress shown.
- **Data:** the wrapped count.
- **API and events:** none.
- **UI:** The count line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, ENC-841, ENC-807.
- **Acceptance:**
  - [ ] The count line is shown.
  - [ ] Wrapped members read at once.
  - [ ] A pass caps at 200.
  - [ ] The partial test exists.
  - [ ] Members see the count.
  - [ ] No duplicate entries.
  - [ ] The time limit is stated.
- **Test plan:** a count test, a partial test, a duplicate test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: there is no wrap progress to show, since no wrap is made. The only counted queues are the scan queue (`queueHealth` at `packages/core/src/security/quarantine.ts:141`) and link expiry choices (`LINK_EXPIRY_CHOICES` at `packages/core/src/access/share-link.ts:16`), neither of which counts members.
- **Arabic and RTL:** The count uses Arabic digits.

### ENC-844 A group share on an item under a hold

- **Parent / sub-features:** parent ENC-840; children PRM-790
- **What it does:** A held item's group wraps can be added and removed, and the hold adds a note to the record rather than blocking the change.
- **Rules and edge cases:**
  - 1. Adding and removing a wrap is allowed on a held item, since a hold freezes deletion and not the audience.
  - 2. The record notes the hold, so a reviewer sees the audience changed while the item was held.
  - 3. A rotation on a held item is deferred, since rotation rewrites the item and the hold keeps the old version (ENC-755).
  - 4. A test asserts that a rotation is deferred on a held item.
  - 5. The hold's placer is told once when a wrap is added, since the audience of a preserved item changed.
  - 6. A removal does not notify the placer.
  - 7. The limits say that a hold cannot freeze a group's membership, so the audience can change without any wrap change.
- **Data:** the hold note on the record.
- **API and events:** none.
- **UI:** The note in the item's details.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, PRM-790, ENC-755.
- **Acceptance:**
  - [ ] Wraps can change on a held item.
  - [ ] The record notes the hold.
  - [ ] Rotation is deferred.
  - [ ] The defer test exists.
  - [ ] The placer is told once on an add.
  - [ ] Removal sends nothing.
  - [ ] The membership limit is stated.
- **Test plan:** a hold test, a defer test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no hold and no share meet, because no group wrap exists. The scan hold (`canServe` at `packages/core/src/security/quarantine.ts:41`) is per file and has no notion of a member, so there is no record for it to annotate.
- **Arabic and RTL:** The note is Arabic.

### ENC-845 A wrap made for a member who then leaves the group

- **Parent / sub-features:** parent ENC-840
- **What it does:** A wrap stays until it is removed, and leaving a group removes it through the group change rather than by a person.
- **Rules and edge cases:**
  - 1. Leaving the group creates a removal for every item the group had, and the removals run as a queue.
  - 2. A removal that has not run yet leaves the wrap in place, and the item shows the member as leaving.
  - 3. The queue entry records the reason as a group departure, so a later review can see why.
  - 4. A test asserts that a leaving member's wrap is removed after one pass.
  - 5. The person is not notified of the removals, per the group rules.
  - 6. A member who rejoins needs new wraps, since the old ones were removed.
  - 7. The limits say that a departure queue that never runs leaves access in place, and the queue needs an online key holder.
- **Data:** the removal queue entries.
- **API and events:** the wrap removed event.
- **UI:** The leaving mark.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, ENC-842, PRM-580.
- **Acceptance:**
  - [ ] Leaving queues removals.
  - [ ] A pending removal leaves the wrap and shows the mark.
  - [ ] The reason is recorded.
  - [ ] The one pass test exists.
  - [ ] No notice is sent.
  - [ ] Rejoining needs new wraps.
  - [ ] The queue limit is stated.
- **Test plan:** a departure test, a queue test, a rejoin test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no wrap outlives a member because none is made. Membership is a grant, and removing it leaves no key material behind to delete.
- **Arabic and RTL:** The mark is Arabic.

### ENC-846 A group key that someone asks for

- **Parent / sub-features:** parent ENC-840
- **What it does:** A member asks for a single group key, and the product explains that a group share is a wrap per member and not one shared key.
- **Rules and edge cases:**
  - 1. The help answers the question in one sentence, with the reason: one shared key would need its own distribution problem.
  - 2. The product does not expose any group level key material, since there is none.
  - 3. A test asserts that no group key exists in the wrap model.
  - 4. The member's own wrap is described in the item's details as one of the audience.
  - 5. An admin cannot export a group key, and the export path exports items and not keys (PRM-871).
  - 6. The answer appears where the question is likely, which is the group share screen.
  - 7. The limits say that a wrap per member costs more storage on large groups, and the product accepts it to avoid a group key.
- **Data:** none.
- **API and events:** none.
- **UI:** The one sentence on the group share screen.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, PRM-580, PRM-871.
- **Acceptance:**
  - [ ] The sentence answers the question.
  - [ ] No group key is exposed.
  - [ ] The no group key test exists.
  - [ ] The details line exists.
  - [ ] No key export exists.
  - [ ] The answer sits on the share screen.
  - [ ] The storage limit is stated.
- **Test plan:** a scan test, a copy review, a details test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: nothing explains a group key, and there is no group key to ask for. `KeyMethod` at `packages/core/src/private-vault/key-ring.ts:19` has two values, both of them about one vault's own key.
- **Arabic and RTL:** The sentence is Arabic.

### ENC-847 A group share and a member with no device

- **Parent / sub-features:** parent ENC-840
- **What it does:** A member with no device key has no wrap, and their access waits until they sign in and publish a key.
- **Rules and edge cases:**
  - 1. The group change queues nothing for a member with no published key, and the queue entry waits for the key.
  - 2. The member's row shows the waiting state, with the reason as no device key.
  - 3. The queue entry is created when the key appears, and it runs on the next pass.
  - 4. A test asserts that a member without a key has no wrap.
  - 5. The member reads plain items in the meantime, per the first sign in rule (ENC-801).
  - 6. A member who never signs in keeps a waiting entry for 90 days and then loses the queue entry, since the group share is still recorded.
  - 7. The limits say that the group share exists in the permission sense before the wrap exists, and the two can differ for a while.
- **Data:** the waiting entry.
- **API and events:** none.
- **UI:** The waiting state with the reason.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, ENC-801, ENC-841.
- **Acceptance:**
  - [ ] No wrap without a key.
  - [ ] The reason is shown.
  - [ ] The entry is created when the key appears.
  - [ ] The no wrap test exists.
  - [ ] Plain items stay readable.
  - [ ] A 90 day limit applies to the entry.
  - [ ] The permission versus wrap limit is stated.
- **Test plan:** a waiting test, a key test, an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: nothing publishes a device key, so there is no state in which a member waits for a wrap. `packages/core/src/identity-crypto.ts` can make a P-256 pair and sign a registration, and no workspace holds or awaits a published key.
- **Arabic and RTL:** The state is Arabic.

### ENC-848 A wrap that fails for one member

- **Parent / sub-features:** parent ENC-840
- **What it does:** A wrap that fails for one member is retried twice and then reported, and the other members are unaffected.
- **Rules and edge cases:**
  - 1. A failure on one member's wrap is recorded with the member id and an error code.
  - 2. Two retries follow, and a third failure reports to the person who ran the queue.
  - 3. Other members' wraps in the same pass are applied, per the partial rule (PRM-884).
  - 4. A test asserts that a failure for one member leaves the others wrapped.
  - 5. The member sees the waiting state and not an error, since the error is the product's.
  - 6. A repeated failure for one member shows a count, which points at a bad published key (ENC-803).
  - 7. The limits say that a member whose key is broken cannot be wrapped until they republish, and the product says that in the report.
- **Data:** the failure records.
- **API and events:** the wrap failed event.
- **UI:** The report to the queue runner.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, ENC-841, PRM-884.
- **Acceptance:**
  - [ ] Failures are recorded with id and code.
  - [ ] Two retries follow.
  - [ ] Other members are applied.
  - [ ] The partial test exists.
  - [ ] The member sees waiting.
  - [ ] Repeats show a count.
  - [ ] The republish limit is stated.
- **Test plan:** a failure test, a partial test, a report test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no wrap, no retry, no per member failure record. The only failure accounting near this area is the scan transition list (`applyScanResult` at `packages/core/src/security/quarantine.ts:78`), which is about files.
- **Arabic and RTL:** The report is Arabic.

### ENC-849 What a group share cannot promise

- **Parent / sub-features:** parent ENC-840
- **What it does:** The limits are stated, because a group share looks like one thing shared once.
- **Rules and edge cases:**
  - 1. It cannot hide the audience from the store, which sees one wrap per member and can count them.
  - 2. It cannot revoke access that a removed member already had without rotating the item key.
  - 3. It cannot onboard a member while no key holder is online.
  - 4. It cannot freeze the audience against group membership changes, which happen outside the item.
  - 5. It cannot avoid the storage cost of one wrap per member on a large group.
  - 6. It cannot provide a single group key, and the product does not have one.
  - 7. Nothing here weakens a permission check, and a conflict between a cheaper group model and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the group share help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-840, ENC-842, ENC-847.
- **Acceptance:**
  - [ ] The audience count limit is stated.
  - [ ] The revoke limit is stated.
  - [ ] The online holder limit is stated.
  - [ ] The membership limit is stated.
  - [ ] The storage limit is stated.
  - [ ] The no group key limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no limits text for a group share exists, and nothing in the vault lane's copy mentions a group.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
