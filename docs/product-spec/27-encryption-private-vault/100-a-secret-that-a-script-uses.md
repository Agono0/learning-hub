# 27.100 A secret that a script uses

Some secrets belong to automation. These entries say how the vault holds them without pretending a script is a person.

### ENC-990 A script secret is an item a person owns

- **Parent / sub-features:** children ENC-991 (item), ENC-995 (use), ENC-999 (limits)
- **What it does:** A script's secret is an ordinary item owned by a person, and the product offers no key that a script can use on its own.
- **Rules and edge cases:**
  - 1. The item holds the secret and a note saying which script uses it.
  - 2. The product offers no machine credential for the vault, so a script cannot unlock a vault by itself.
  - 3. A test asserts that no vault action accepts a service credential.
  - 4. A person unlocks the vault and hands the secret to the script by their own action, per the copy rule (ENC-890).
  - 5. The item's note names the host or the job, so a rotation can find the consumer.
  - 6. The item carries a rotation age like a group secret (ENC-944).
  - 7. The limits say that a script secret in a vault is a secret with a person in the loop, and the product does not remove that person.
- **Data:** the consumer note.
- **API and events:** none.
- **UI:** The item's note field.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-560, ENC-890, ENC-944.
- **Acceptance:**
  - [ ] The item holds a consumer note.
  - [ ] No machine credential exists.
  - [ ] The absent credential test exists.
  - [ ] A person hands the secret over.
  - [ ] The note names the consumer.
  - [ ] The rotation age applies.
  - [ ] The person in the loop limit is stated.
- **Test plan:** an action scan test, a note test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` script credentials exist and are not vault items: `generateKey` (`packages/core/src/publicapi/keys.ts:47`), `parseKey` (56), `checkKey` (74), `KeyRefusal = 'malformed' | 'unknown' | 'revoked' | 'expired' | 'principal_removed'` (26), `publicView` (92) and `SCOPE_CATALOG` (`packages/core/src/publicapi/scopes.ts:27`).
- **Arabic and RTL:** The note is Arabic.

### ENC-991 A script secret that several jobs share

- **Parent / sub-features:** parent ENC-990
- **What it does:** A secret shared by several jobs is a group secret, and each job's host is named in the consumer note.
- **Rules and edge cases:**
  - 1. The item's member list holds the people who run the jobs and not the jobs (ENC-940).
  - 2. The note lists each job's name and host, so a rotation can reach every consumer.
  - 3. A test asserts that the note lists every consumer.
  - 4. A rotation in the vault does not change the secret at the service, per the group secret rule (ENC-949).
  - 5. Removing a person from the member list rotates the vault copy and leaves the service secret unchanged, which the item says.
  - 6. The item shows the last rotation and the consumer count.
  - 7. The limits say that a shared script secret is a shared blast radius, and the note is what a rotation needs.
- **Data:** none new.
- **API and events:** none.
- **UI:** The consumer list.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, ENC-940, ENC-949.
- **Acceptance:**
  - [ ] People hold the members.
  - [ ] Every consumer is named.
  - [ ] The consumer test exists.
  - [ ] The service is unchanged by a rotation.
  - [ ] A removal rotates the copy.
  - [ ] The last rotation is shown.
  - [ ] The blast radius limit is stated.
- **Test plan:** a consumer test, a rotation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` shared use is bounded by scopes: `authorizeScopes` (`packages/core/src/publicapi/scopes.ts:88`) with `isWidening` (102) and `ADMIN_ONLY_RESOURCES` (40), and rate limits `API_LIMITS` (`packages/core/src/publicapi/limits.ts:10`) with `ApiLimiter` (55).
- **Arabic and RTL:** The list is Arabic.

### ENC-992 A script secret that a person pastes into a config file

- **Parent / sub-features:** parent ENC-990
- **What it does:** The item says that a secret pasted into a config file is a plain copy on a disk, and it names the alternative where the platform has one.
- **Rules and edge cases:**
  - 1. The help names a config file, a container image, and a build log as places a secret is copied to.
  - 2. The alternative is the host's own secret store, where the host has one.
  - 3. A test asserts that the help names all three places.
  - 4. The product does not write a config file itself, since it has no access to the host.
  - 5. The copy event is recorded, per the copy rule (ENC-890).
  - 6. The help says that a container image can be pushed to a registry, which is a copy the vault cannot reach.
  - 7. The limits say that a script's environment is outside the vault, and the help is the whole answer.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help section.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, ENC-890, ENC-892.
- **Acceptance:**
  - [ ] Three places are named.
  - [ ] The host store is named.
  - [ ] The help test exists.
  - [ ] No config write exists.
  - [ ] The copy event is recorded.
  - [ ] The registry case is named.
  - [ ] The environment limit is stated.
- **Test plan:** a help test, a copy review, an action scan test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no paste of a script secret into a config file. The nearest piece is `SecretClipboard` (`packages/core/src/private-vault/clipboard.ts:37`).
- **Arabic and RTL:** The section is Arabic.

### ENC-993 A script secret whose rotation fails

- **Parent / sub-features:** parent ENC-990
- **What it does:** A rotation that the service rejects leaves the item with the old value and a stated failure, and the item is marked as needing attention.
- **Rules and edge cases:**
  - 1. The person changes the secret at the service first, and the vault's rotation follows.
  - 2. A service rejection is reported in one line naming the service and no error text from it.
  - 3. A test asserts that a failed rotation keeps the old value.
  - 4. The item carries a needs attention mark until a rotation succeeds, and the mark shows in the item list.
  - 5. The mark is cleared by a successful rotation and not by a dismissal.
  - 6. The item's note names the consumers who need the new value, so a person knows who to update.
  - 7. The limits say that the product cannot verify that every consumer was updated, and the note is the checklist.
- **Data:** the attention mark.
- **API and events:** the rotation failed event.
- **UI:** The mark.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, ENC-944, ENC-996.
- **Acceptance:**
  - [ ] The service change comes first.
  - [ ] The failure names the service.
  - [ ] The keep old value test exists.
  - [ ] The mark shows in the list.
  - [ ] Only a success clears it.
  - [ ] The consumers are named.
  - [ ] The cannot verify limit is stated.
- **Test plan:** a failure test, a mark test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` rotation exists as revocation plus reissue: `revoke` (`packages/core/src/publicapi/keys.ts:112`) sets `revokedAt` and `checkKey` refuses with `'revoked'` (84). Nothing reports a failed rotation.
- **Arabic and RTL:** The mark is Arabic.

### ENC-994 A script secret that a person shares with a contractor

- **Parent / sub-features:** parent ENC-990
- **What it does:** A contractor gets the item through a grant with an end date, per the partner rule (PRM-1060).
- **Rules and edge cases:**
  - 1. The grant names the contractor's guest row and carries an end date.
  - 2. The end date stops the grant, and the item's value is rotated at that time, since a contractor who had it is gone (ENC-943).
  - 3. A test asserts that an ended contractor grant triggers a rotation.
  - 4. The rotation happens on the next open by a member with the manage grant, and the item says a rotation is due.
  - 5. The contractor's copy at the service is out of reach, per the group secret rule (ENC-949).
  - 6. The item's note lists the contractor as a consumer until the rotation.
  - 7. The limits say that an ended grant does not unlearn a secret, and the rotation at the service is the real remedy.
- **Data:** none new.
- **API and events:** the rotation due event.
- **UI:** The due line.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, PRM-1060, ENC-943.
- **Acceptance:**
  - [ ] The grant has an end date.
  - [ ] The end triggers a rotation.
  - [ ] The rotation test exists.
  - [ ] The rotation waits for a member.
  - [ ] The service copy is out of reach.
  - [ ] The contractor is listed.
  - [ ] The unlearn limit is stated.
- **Test plan:** a rotation test, a due line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no contractor share. The nearest piece is `KEYS_PER_WORKSPACE = 50` (`packages/core/src/publicapi/keys.ts:39`).
- **Arabic and RTL:** The line is Arabic.

### ENC-995 A script secret that the product can check

- **Parent / sub-features:** parent ENC-990
- **What it does:** The item can carry a shape rule, and the product checks a typed value against it before saving, which catches a truncated paste.
- **Rules and edge cases:**
  - 1. The shape rule is a length range and a character set, chosen from a short list and not written freely.
  - 2. The check runs on the client before the value is encrypted, per the field rule (ENC-530).
  - 3. A test asserts that a short value is refused with the rule named.
  - 4. The rule is shown on the field, so a person sees what is expected.
  - 5. The rule does not check the value against the service, since that needs a network call the product does not make.
  - 6. A rule that a service changes is the person's to update, and a stale rule can refuse a valid value, which the field says.
  - 7. The limits say that a shape check catches a bad paste and cannot catch a wrong secret that is the right shape.
- **Data:** the shape rule.
- **API and events:** none.
- **UI:** The field and its rule.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, ENC-530, ENC-994.
- **Acceptance:**
  - [ ] The rule is chosen from a list.
  - [ ] The check is client side.
  - [ ] The refusal test exists.
  - [ ] The rule is shown.
  - [ ] No service check exists.
  - [ ] A stale rule is explained.
  - [ ] The right shape limit is stated.
- **Test plan:** a check test, a copy review, an action scan test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no check that a script secret is still valid beyond `checkKey` (`packages/core/src/publicapi/keys.ts:74`), which answers for a key and not for a secret.
- **Arabic and RTL:** The field is Arabic.

### ENC-996 A script secret in a workspace that a person leaves

- **Parent / sub-features:** parent ENC-990; children PRM-993
- **What it does:** A person who leaves the workspace loses their wrap, and the item marks a rotation as due for the consumers.
- **Rules and edge cases:**
  - 1. The removal deletes the person's wrap, per the membership rule (PRM-993).
  - 2. The item marks a rotation due, since the leaver had the value.
  - 3. A test asserts that a leaver sets the due mark.
  - 4. The due mark names the consumers from the note, so the next holder knows what to update.
  - 5. The rotation runs at the service first, per the rotation rule (ENC-993).
  - 6. The item's activity shows one line for the removal and one for the rotation.
  - 7. The limits say that a leaver may have copied the value, and the rotation at the service is the remedy.
- **Data:** none new.
- **API and events:** none.
- **UI:** The due line.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, PRM-993, ENC-993.
- **Acceptance:**
  - [ ] The wrap is deleted.
  - [ ] The due mark is set.
  - [ ] The leaver test exists.
  - [ ] Consumers are named.
  - [ ] The service comes first.
  - [ ] Two activity lines appear.
  - [ ] The copied value limit is stated.
- **Test plan:** a leaver test, a due test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a departing person is a refusal reason: `'principal_removed'` (`packages/core/src/publicapi/keys.ts:26`, 87). Nothing rotates anything on the way out.
- **Arabic and RTL:** The line is Arabic.

### ENC-997 A script secret that a person cannot open

- **Parent / sub-features:** parent ENC-990
- **What it does:** A person with the item grant but no vault unlock can see the item's note and cannot read the value, which is the ordinary vault rule (ENC-900).
- **Rules and edge cases:**
  - 1. The note is readable without an unlock, since it names a consumer and holds no secret.
  - 2. The value needs the vault key, per the unlock rule (ENC-900).
  - 3. A test asserts that the note is readable while the value is not.
  - 4. The item's list shows the note's first line, so a person can find the consumer without opening the item.
  - 5. A person with no vault unlock sees a stated line offering the unlock.
  - 6. The note is encrypted like the rest of the item, and the list's first line is the one field the list may show, per the list rule (PRM-520).
  - 7. The limits say that a note is metadata and is as protected as the item, and the list line is the only exposure.
- **Data:** none new.
- **API and events:** none.
- **UI:** The list line.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, ENC-900, PRM-520.
- **Acceptance:**
  - [ ] The note needs no unlock.
  - [ ] The value needs the key.
  - [ ] The note test exists.
  - [ ] The list shows one line.
  - [ ] An unlock offer appears.
  - [ ] The note is encrypted.
  - [ ] The metadata limit is stated.
- **Test plan:** a note test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no case of a person unable to open their own script secret. The nearest piece is `publicView` (`packages/core/src/publicapi/keys.ts:92`), which never exposes the hash.
- **Arabic and RTL:** The line is Arabic.

### ENC-998 A script secret that a person exports

- **Parent / sub-features:** parent ENC-990
- **What it does:** The product offers no export of a vault's items for a script, and the copy path is the only handoff (ENC-890).
- **Rules and edge cases:**
  - 1. There is no export of a whole vault, since an export is a plain file of every secret.
  - 2. A person can copy one value at a time, per the copy rule (ENC-890).
  - 3. A test asserts that no bulk export action exists.
  - 4. The help says why: a bulk file is every secret in one unprotected place.
  - 5. An item's text copy is allowed for one item, per the item copy rule (ENC-897).
  - 6. The refusal names the one value path, so a person has a next step.
  - 7. The limits say that a person who needs many secrets in a script needs a different tool, and the product says so instead of exporting.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help section.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, ENC-890, ENC-897.
- **Acceptance:**
  - [ ] No bulk export exists.
  - [ ] One value copy works.
  - [ ] The absent action test exists.
  - [ ] The help gives the reason.
  - [ ] An item copy is allowed.
  - [ ] The refusal is actionable.
  - [ ] The different tool limit is stated.
- **Test plan:** an action scan test, a help test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no export of a script secret. The nearest piece is `auditSubject` (`packages/core/src/publicapi/keys.ts:98`), which names a subject for an audit line.
- **Arabic and RTL:** The section is Arabic.

### ENC-999 What a script secret cannot promise

- **Parent / sub-features:** parent ENC-990
- **What it does:** The limits are stated, because a vault that holds a script's secret feels like a secret store for machines.
- **Rules and edge cases:**
  - 1. It cannot give a script its own access, and a person is always in the loop.
  - 2. It cannot reach a secret pasted into a config file, an image, or a log.
  - 3. It cannot check a value against the service.
  - 4. It cannot verify that every consumer was updated after a rotation.
  - 5. It cannot rotate the secret at the service, and the vault's rotation is half the work.
  - 6. It cannot export a vault for a script, by design.
  - 7. Nothing here weakens a permission check, and a conflict between automation convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the script secret help.
- **Repo placement:** `packages/core/src/vault/script-secret.ts` (new).
- **Dependencies:** ENC-990, ENC-992, ENC-998.
- **Acceptance:**
  - [ ] The person in the loop limit is stated.
  - [ ] The config file limit is stated.
  - [ ] The service check limit is stated.
  - [ ] The consumer update limit is stated.
  - [ ] The service rotation limit is stated.
  - [ ] The no export limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for a script secret. The nearest bounds are `API_LIMITS` (`packages/core/src/publicapi/limits.ts:10`) and `KEYS_PER_WORKSPACE = 50` (`packages/core/src/publicapi/keys.ts:39`).
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
