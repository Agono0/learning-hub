# 27.86 A key held in a hardware token

A hardware token can hold key material that never leaves it. These entries say how the vault uses one and what happens when it is lost.

### ENC-850 The vault key is wrapped to the token

- **Parent / sub-features:** children ENC-851 (operations), ENC-855 (loss), ENC-859 (limits)
- **What it does:** The token holds a wrapping key it never exports, and the vault key is wrapped to it, so an unlock needs the token present.
- **Rules and edge cases:**
  - 1. The token generates its own key pair and the private key is not exportable.
  - 2. The vault key is wrapped to the token's public key and stored as a record.
  - 3. The unlock asks the token to unwrap, and the vault key exists only in memory on the device.
  - 4. A test asserts that the wrapped record cannot be opened without the token.
  - 5. The token's public key is recorded with the device, so a device knows which token to ask for.
  - 6. A device can hold wraps for two tokens, so a person with a primary and a backup has two paths.
  - 7. The limits say that a token that is destroyed takes its wrap with it, and the other wrap or the recovery key is the way back.
- **Data:** the wrap record per token.
- **API and events:** the token enrolled event.
- **UI:** The token list with two slots.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-556, ENC-851.
- **Acceptance:**
  - [ ] The token key is not exportable.
  - [ ] The vault key is wrapped to it.
  - [ ] Unwrapping needs the token present.
  - [ ] The no token test exists.
  - [ ] The public key is recorded per device.
  - [ ] Two token wraps are allowed.
  - [ ] The destroyed token limit is stated.
- **Test plan:** an enroll test, an unlock test, a two token test.
- **Sources:** our design.
- **Baseline:** `[~]` the tree has token policy and no wrap. `securityKeyEnrollmentAllowed` at `packages/core/src/platform-passkeys/index.ts:65`, `SECURITY_KEY_MAX_ATTEMPTS` 3 at `:56`, `securityKeyFailure` at `:60` and `keyRevocationNeedsSecondFactor` at `:70` decide when a security key may be enrolled and what a failure does. No credential is created, nothing is wrapped to a token, and `KeyMethod` at `packages/core/src/private-vault/key-ring.ts:19` has no token method, so an unlock cannot require the token present.
- **Arabic and RTL:** The token list is Arabic.

### ENC-851 What the token is asked to do

- **Parent / sub-features:** parent ENC-850
- **What it does:** The token is asked for one operation, unwrapping the vault key, and the vault never asks it to sign anything else.
- **Rules and edge cases:**
  - 1. The single operation is an unwrap with a stated algorithm, and any other request is refused by the vault's client.
  - 2. The token requires a user gesture, which is a touch or a PIN, and the vault does not bypass it.
  - 3. The gesture requirement is recorded on the token's row, so a person knows what their token needs.
  - 4. A test asserts that the client sends only the unwrap request.
  - 5. The token's own PIN is entered on the token or in the platform dialog and never in the vault's fields.
  - 6. The vault does not store the token's PIN and does not offer to.
  - 7. The limits say that a token with a gesture is only as good as the person holding it, and a token left in a machine is a weak factor.
- **Data:** the gesture requirement on the row.
- **API and events:** none.
- **UI:** The token row with its requirement.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, ENC-556, ENC-010.
- **Acceptance:**
  - [ ] Only the unwrap operation is sent.
  - [ ] A gesture is required.
  - [ ] The requirement is recorded.
  - [ ] The single request test exists.
  - [ ] The PIN is entered on the platform.
  - [ ] No PIN is stored.
  - [ ] The left in machine limit is stated.
- **Test plan:** a request test, a gesture test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no operation is asked of a token. The ceremony handling that exists (`ceremonyInterrupted` at `packages/core/src/platform-passkeys/index.ts:81`, `ceremonyResumeAllowed` at `:85`, which returns false) is about a sign in ceremony and resumes nothing.
- **Arabic and RTL:** The row is Arabic.

### ENC-852 A token that a second device uses

- **Parent / sub-features:** parent ENC-850
- **What it does:** One token can serve several devices, and each device holds its own wrap of the vault key for that token.
- **Rules and edge cases:**
  - 1. Each device has its own wrap, so a device can be removed without affecting the others.
  - 2. The token's public key is the same for all of them, since the token has one key pair.
  - 3. A device removal deletes its wrap and leaves the token enrolled for the rest (ENC-735).
  - 4. A test asserts that removing one device leaves the other device able to unlock.
  - 5. The token list shows the devices that hold a wrap for it, with a count.
  - 6. A device cannot unwrap another device's wrap, since each wrap is bound to the device's own key as well.
  - 7. The limits say that a stolen token plus a stolen device is a real risk, and the two together are what an attacker needs.
- **Data:** the device on each wrap.
- **API and events:** none.
- **UI:** The device count on the token row.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, ENC-735, ENC-020.
- **Acceptance:**
  - [ ] Each device has its own wrap.
  - [ ] One token key serves all.
  - [ ] Removal is per device.
  - [ ] The removal test exists.
  - [ ] The count is shown.
  - [ ] No cross device unwrap.
  - [ ] The token plus device limit is stated.
- **Test plan:** a wrap per device test, a removal test, a count test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no token wrap exists, so nothing is per device. `WrappedSlot.deviceId` does not exist; the slot names its vault (`vaultId` at `packages/core/src/private-vault/key-ring.ts:33`) and not the device that made it.
- **Arabic and RTL:** The count uses Arabic digits.

### ENC-853 A token that requires a PIN

- **Parent / sub-features:** parent ENC-850
- **What it does:** A token with a PIN is asked for the PIN by the platform, and a wrong PIN counts toward the token's own lock and not the vault's failure count.
- **Rules and edge cases:**
  - 1. The PIN prompt comes from the platform dialog and the vault never sees the PIN.
  - 2. A wrong PIN is reported by the platform, and the vault shows one line saying the token refused.
  - 3. The vault does not count the failure, since the token's own lock is the limit.
  - 4. A test asserts that a wrong PIN does not change the vault's failure count.
  - 5. A token that locks after repeated wrong PINs shows as locked on its row, with the reason.
  - 6. The person is told to use the other token or the recovery key, per the recovery path.
  - 7. The limits say that the vault cannot tell a wrong PIN from an unplugged token in every platform, and the message covers both.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal line and the locked state.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, ENC-851, ENC-670.
- **Acceptance:**
  - [ ] The PIN is entered on the platform.
  - [ ] A wrong PIN shows one line.
  - [ ] The vault count is unchanged.
  - [ ] The count test exists.
  - [ ] A locked token shows the state.
  - [ ] Other paths are offered.
  - [ ] The platform difference limit is stated.
- **Test plan:** a PIN test, a count test, a locked state test.
- **Sources:** our design.
- **Baseline:** `[~]` the failure count exists on the product side and the token's own lock does not. `SECURITY_KEY_MAX_ATTEMPTS` 3 at `packages/core/src/platform-passkeys/index.ts:56` and `securityKeyFailure` at `:60` move from a named retry to an offered fallback. No PIN is ever asked for by this code, and nothing here knows about a token's own PIN counter, so the two counts are not separated because only one exists.
- **Arabic and RTL:** The line is Arabic.

### ENC-854 A token shared by two people

- **Parent / sub-features:** parent ENC-850
- **What it does:** The product refuses to enrol one token for two accounts, since the token would be a shared secret between them.
- **Rules and edge cases:**
  - 1. Enrolment checks the token's identifier against the accounts on the device and refuses a second account.
  - 2. The refusal names the other account by its workspace and not its address, so a shared machine leaks less.
  - 3. A test asserts that a second account cannot enrol the same token.
  - 4. A person with two accounts needs two tokens, and the help says so.
  - 5. The check runs on the device, since the token identifier is visible there.
  - 6. A token already enrolled for another account on another device is not detected, since the product does not keep a global token registry.
  - 7. The limits say that the check is per device, and the help says it plainly.
- **Data:** the token identifier per account on the device.
- **API and events:** the enrol refused event.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, PRM-820, ENC-851.
- **Acceptance:**
  - [ ] A second account is refused.
  - [ ] The other account is named by workspace.
  - [ ] The refusal test exists.
  - [ ] Two accounts need two tokens.
  - [ ] The check is on the device.
  - [ ] No global registry exists.
  - [ ] The per device limit is stated.
- **Test plan:** a refusal test, a two account test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: there is no enrol path to refuse. `securityKeyEnrollmentAllowed` at `packages/core/src/platform-passkeys/index.ts:65` answers whether a second factor is allowed at all, and takes no token identifier, so one token used by two accounts cannot be detected.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-855 A token that is lost

- **Parent / sub-features:** parent ENC-850
- **What it does:** A lost token is removed from the vault, and the removal deletes its wraps without changing the vault key.
- **Rules and edge cases:**
  - 1. The removal deletes every wrap for that token and is recorded with the actor and the time.
  - 2. The vault key stays, so the other token and the recovery key still work.
  - 3. The device that held the lost token's wrap keeps its own wrap only if another token exists for it.
  - 4. A test asserts that the other token still unlocks after a removal.
  - 5. The person is told once, with a line saying what remains available.
  - 6. The removal does not rotate the vault key, and the screen says why: the token cannot be used without a device wrap.
  - 7. The limits say that a lost token in someone else's hands is useless without a device that holds a wrap, and the help says so.
- **Data:** the removal record.
- **API and events:** the token removed event.
- **UI:** The one line to the person.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, ENC-852, ENC-851.
- **Acceptance:**
  - [ ] Wraps are deleted.
  - [ ] The vault key is unchanged.
  - [ ] The device keeps a wrap only for another token.
  - [ ] The other token test exists.
  - [ ] One line names what remains.
  - [ ] No rotation follows and the reason is shown.
  - [ ] The lost token limit is stated.
- **Test plan:** a removal test, a remaining path test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the fallback exists and the removal does not. `MissingPasskeyFallback` at `packages/core/src/platform-passkeys/index.ts:101` and `missingPasskeyFallbacks` at `:103` offer `security-key` or `recovery` when a method is gone, which is the answer a person needs. Nothing removes a token or deletes its wraps, because no wrap exists to delete and the vault key never changes for a loss.
- **Arabic and RTL:** The line is Arabic.

### ENC-856 A token with a backup

- **Parent / sub-features:** parent ENC-850
- **What it does:** A backup token is enrolled at the same time as the primary, so a loss is a swap and not a recovery.
- **Rules and edge cases:**
  - 1. The enrolment screen offers to add a second token in the same flow, with one line about why.
  - 2. The backup's wrap is created on the same device and is independent of the primary's.
  - 3. The token list marks one as primary and the other as backup, and either can unlock.
  - 4. A test asserts that the backup unlocks when the primary is absent.
  - 5. The person can swap the roles, which is a label change and not a wrap change.
  - 6. The backup token should be stored apart, and the help says so in one sentence.
  - 7. The limits say that two tokens in one bag are one factor, and the product cannot check where they are kept.
- **Data:** the role label on each token.
- **API and events:** none.
- **UI:** The second token offer.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, ENC-852, ENC-855.
- **Acceptance:**
  - [ ] The second token is offered in the same flow.
  - [ ] Its wrap is independent.
  - [ ] Roles are labelled.
  - [ ] The backup unlock test exists.
  - [ ] Swapping is a label change.
  - [ ] The storage advice appears.
  - [ ] The one bag limit is stated.
- **Test plan:** a backup test, a role test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no second token, no role label on a token. `keyRevocationNeedsSecondFactor` at `packages/core/src/platform-passkeys/index.ts:70` is the only place a second factor's role is stated, and it returns a constant.
- **Arabic and RTL:** The sentence is Arabic.

### ENC-857 A token on a device that cannot reach it

- **Parent / sub-features:** parent ENC-850
- **What it does:** A device without the token's driver or port shows the token as unavailable and offers the other path rather than failing at the prompt.
- **Rules and edge cases:**
  - 1. The client checks for the platform's token interface before offering a token unlock.
  - 2. A missing interface shows one line and the other paths, and no prompt is opened.
  - 3. The check runs at unlock time, since a device may gain an interface after an update.
  - 4. A test asserts that a device without the interface shows no token prompt.
  - 5. The person can still unlock with a password or another token, per the fallback order (ENC-723).
  - 6. The unavailable state is recorded locally, so a support question can see it.
  - 7. The limits say that the product cannot tell a missing interface from a broken token in every platform, and the line says both are possible.
- **Data:** the local record.
- **API and events:** none.
- **UI:** The unavailable line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, ENC-723, ENC-556.
- **Acceptance:**
  - [ ] The interface is checked before offering.
  - [ ] A missing interface shows the other paths.
  - [ ] The check runs at unlock.
  - [ ] The no prompt test exists.
  - [ ] Other paths still work.
  - [ ] The state is recorded locally.
  - [ ] The ambiguity limit is stated.
- **Test plan:** an interface test, a fallback test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` the offer of another path is built as policy and the device check is not. `missingPasskeyFallbacks` at `packages/core/src/platform-passkeys/index.ts:103` and `ceremonyInterrupted` at `:81` return the fallback to show. Nothing inspects the device for a driver or a port, so an unavailable token has no state of its own and the failure surfaces at the prompt.
- **Arabic and RTL:** The line is Arabic.

### ENC-858 A token that is used by a script

- **Parent / sub-features:** parent ENC-850; children ENC-770
- **What it does:** A script can unlock through a token only with a gesture, so an unattended machine cannot use one.
- **Rules and edge cases:**
  - 1. The token requires a gesture, and a script cannot produce one without a person present.
  - 2. The product does not offer a gesture free mode, since that would make the token a file.
  - 3. A script that needs unattended access uses a service identity instead (ENC-770).
  - 4. A test asserts that no configuration disables the gesture.
  - 5. The help points a script author at the service identity path in one sentence.
  - 6. A token left plugged into a machine with a person at it is still a factor, since the gesture is the person.
  - 7. The limits say that a person can be asked to touch a token for a script once a day, and that is a choice they make outside the product.
- **Data:** none.
- **API and events:** none.
- **UI:** The help sentence.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, ENC-851, ENC-770.
- **Acceptance:**
  - [ ] A gesture is required.
  - [ ] No gesture free mode exists.
  - [ ] Service identities are the script path.
  - [ ] The config scan test exists.
  - [ ] The help points to the path.
  - [ ] A plugged in token is still a factor.
  - [ ] The daily touch limit is stated.
- **Test plan:** a gesture test, a config scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no gesture requirement is recorded. `unlockPasskeySyncs` at `packages/core/src/platform-passkeys/index.ts:118` returns false, which is about a passkey not syncing, not about a script being unable to unlock.
- **Arabic and RTL:** The sentence is Arabic.

### ENC-859 What a hardware token cannot promise

- **Parent / sub-features:** parent ENC-850
- **What it does:** The limits are stated, because a token sounds like the strongest factor available.
- **Rules and edge cases:**
  - 1. It cannot protect a person who leaves the token in a machine with a session open.
  - 2. It cannot help when both the token and every device wrap are gone.
  - 3. It cannot stop two people sharing one token if they ignore the enrolment check on another device.
  - 4. It cannot make an unattended script work, since the gesture is the point.
  - 5. It cannot verify where the token is kept, and two tokens in one place are one factor.
  - 6. It cannot tell a wrong PIN from a missing interface in every platform.
  - 7. Nothing here weakens a permission check, and a conflict between a smoother unlock and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the token help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-850, ENC-855, ENC-858.
- **Acceptance:**
  - [ ] The left in machine limit is stated.
  - [ ] The both gone limit is stated.
  - [ ] The sharing limit is stated.
  - [ ] The script limit is stated.
  - [ ] The storage limit is stated.
  - [ ] The platform ambiguity limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no limits text for a hardware token exists, and the vault lane's copy does not mention a token.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
