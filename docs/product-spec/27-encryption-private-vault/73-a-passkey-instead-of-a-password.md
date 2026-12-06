# 27.73 A person who forgot the password but has a passkey

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/auth/step-up.ts` exists and the import graph reaches it; `packages/core/tests/auth-step-up.test.ts` imports it; not driven in a browser.

A passkey can open a vault that a password no longer can. These entries say how that path works and what it does not restore.

### ENC-720 A passkey opens the wrapped key without a password

- **Parent / sub-features:** children ENC-721 (wrapping), ENC-724 (fallback), ENC-729 (limits)
- **What it does:** A passkey holds a credential that wraps the vault key, so unlocking needs the authenticator and not a password typed from memory.
- **Rules and edge cases:**
  - 1. The passkey wraps the vault key with a secret held by the authenticator, and the vault keeps the wrapped copy.
  - 2. The unlock asks the authenticator for the credential and unwraps locally, and the server sees a signature and not the key.
  - 3. The credential is bound to the vault id, so a credential from another vault is refused.
  - 4. A test asserts that an unlock with a passkey needs no password field.
  - 5. The wrapped key is stored with the credential id, so a device with several passkeys knows which one to ask for.
  - 6. A passkey unlock runs the same session rules as a password unlock, including the shared device setting (ENC-706).
  - 7. The limits say that losing the authenticator loses this path, and the recovery key is the remaining route (ENC-670).
- **Data:** the wrapped key and credential id.
- **API and events:** the passkey used event.
- **UI:** The passkey prompt.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-556, ENC-721.
- **Acceptance:**
  - [ ] The passkey wraps the vault key.
  - [ ] The server sees no key.
  - [ ] The credential is bound to the vault.
  - [ ] The no password test exists.
  - [ ] The credential id is stored with the wrapped key.
  - [ ] Session rules match a password unlock.
  - [ ] The lost authenticator limit is stated.
- **Test plan:** an unlock test, a binding test, a session test.
- **Sources:** our design.
- **Baseline:** `[~]` no credential wraps the vault key: `KeyMethod` is `'passphrase' | 'recovery'` at `packages/core/src/private-vault/key-ring.ts:19` and the ring holds exactly those two slots. Passkey rules exist only at the platform level: `passkeySurface` at `packages/core/src/platform-passkeys/index.ts:16` and `unlockPasskeySyncs` at `:118`, which returns false.
- **Arabic and RTL:** The prompt is Arabic.

### ENC-721 How a passkey wraps the vault key

- **Parent / sub-features:** parent ENC-720
- **What it does:** The wrapping secret comes from the authenticator's large blob or from a key derived with the credential, and the vault records which one it used.
- **Rules and edge cases:**
  - 1. Where the platform supports a large blob, the vault stores the wrapped key in it and keeps nothing on the server.
  - 2. Where it does not, the vault derives a wrapping key from the credential's secret and stores the wrapped key on the server.
  - 3. The record names the method, so a reader knows whether the server holds a wrapped copy.
  - 4. A test asserts that the method is recorded and that the two methods produce different records.
  - 5. A change of method re-wraps the key and removes the old wrapped copy.
  - 6. The derivation cost on the second method matches the password path, so a passkey is not a cheaper attack.
  - 7. The limits say that the server held wrapped copy is only as strong as the credential secret, and the help says which method a vault uses.
- **Data:** the method and the wrapped key.
- **API and events:** the method changed event.
- **UI:** The method line in settings.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-010, ENC-700.
- **Acceptance:**
  - [ ] The blob method stores nothing on the server.
  - [ ] The derived method stores a wrapped copy.
  - [ ] The method is recorded.
  - [ ] The two record test exists.
  - [ ] A method change re-wraps and removes the old copy.
  - [ ] The cost matches the password path.
  - [ ] The method strength limit is stated.
- **Test plan:** a method test, a re-wrap test, a cost test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/passkey.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: nothing derives a wrapping secret from an authenticator and no record says which source a wrap used.
- **Arabic and RTL:** The method line is Arabic.

### ENC-722 A passkey on a device that is not the one that made it

- **Parent / sub-features:** parent ENC-720
- **What it does:** A synced passkey works on a second device and a device bound passkey does not, and the product says which kind a person has.
- **Rules and edge cases:**
  - 1. The passkey list shows whether each credential is synced across devices or bound to one device.
  - 2. A bound credential is offered only on the device that made it, and the prompt names the device.
  - 3. A synced credential works anywhere the platform syncs it, and the vault does not depend on which device.
  - 4. A test asserts that a bound credential is not offered on a second device.
  - 5. The list shows the last use time per credential to the hour.
  - 6. A person can remove a credential, and removing the last one leaves the password and recovery routes.
  - 7. The limits say that the product relies on the platform's claim about syncing, and it cannot verify where a credential lives.
- **Data:** the credential list.
- **API and events:** the credential removed event.
- **UI:** The list with kinds and last use.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-721, ENC-556.
- **Acceptance:**
  - [ ] Kinds are shown per credential.
  - [ ] A bound credential is device only.
  - [ ] A synced credential works anywhere.
  - [ ] The second device test exists.
  - [ ] Last use is shown to the hour.
  - [ ] Removing the last leaves other routes.
  - [ ] The platform claim limit is stated.
- **Test plan:** a kind test, a removal test, a list test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/passkey.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: `passkeySyncExpectation` at `packages/core/src/platform-passkeys/index.ts:46` states what to expect, but nothing binds a credential to a device for a vault key.
- **Arabic and RTL:** The list is Arabic.

### ENC-723 A passkey prompt that the person dismisses

- **Parent / sub-features:** parent ENC-720
- **What it does:** A dismissed or failed passkey prompt falls back to the password without counting as a failure.
- **Rules and edge cases:**
  - 1. A dismissal shows the password field and one line saying the passkey was not used.
  - 2. A dismissal does not increase the failure count (ENC-702), since nothing was attempted.
  - 3. A platform error, which is different from a dismissal, shows its own line and offers the password path.
  - 4. A test asserts that a dismissal leaves the failure count unchanged.
  - 5. A device with no authenticator hides the passkey button rather than showing a button that cannot work.
  - 6. The fallback order is passkey, then password, then recovery key, and the order is the same everywhere.
  - 7. The limits say that a device which reports a broken authenticator as a dismissal is indistinguishable to the vault.
- **Data:** none.
- **API and events:** none.
- **UI:** The fallback lines and the hidden button.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-702, ENC-670.
- **Acceptance:**
  - [ ] A dismissal shows the password field.
  - [ ] It does not count as a failure.
  - [ ] A platform error has its own line.
  - [ ] The count test exists.
  - [ ] No authenticator hides the button.
  - [ ] The fallback order is fixed.
  - [ ] The broken authenticator limit is stated.
- **Test plan:** a dismissal test, an error test, a hidden button test.
- **Sources:** our design.
- **Baseline:** `[~]` the fallback rule exists at the platform level: `passkeySignInFailure` returns `'fallback-existing-method'` (`packages/core/src/platform-passkeys/index.ts:41`) and `ceremonyInterrupted` returns `'fallback-previous-method'` at `:81`. Missing: the vault side, where a dismissed prompt must not count as a wrong passphrase, and nothing in `unlock-attempts.ts` distinguishes the two.
- **Arabic and RTL:** Both lines are Arabic.

### ENC-724 Adding a passkey to a vault that has one

- **Parent / sub-features:** parent ENC-720
- **What it does:** A second passkey can be added only from an unlocked vault, so a stolen session cannot add its own way in.
- **Rules and edge cases:**
  - 1. Adding a passkey needs an unlocked vault and a fresh confirmation, which is a re-entry of the password or an existing passkey.
  - 2. The new credential wraps the same vault key, so no re-encryption happens.
  - 3. The addition is recorded with the device name and the time, and the person gets one line.
  - 4. A test asserts that adding a passkey from a locked vault is refused.
  - 5. A workspace policy can require a passkey for every member, and then a member without one sees a prompt at sign in (PRM-100).
  - 6. Removing a passkey needs the same fresh confirmation, so a session alone cannot remove the owner's way in.
  - 7. The limits say that a person who adds a passkey to a shared device gives that device a way in until the credential is removed.
- **Data:** the credential row with device name.
- **API and events:** the passkey added event.
- **UI:** The fresh confirmation.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-722, PRM-100.
- **Acceptance:**
  - [ ] An unlocked vault and fresh confirmation are required.
  - [ ] No re-encryption happens.
  - [ ] The device name and time are recorded.
  - [ ] The locked refusal test exists.
  - [ ] A policy can require a passkey.
  - [ ] Removal needs a fresh confirmation.
  - [ ] The shared device limit is stated.
- **Test plan:** an add test, a locked test, a policy test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/passkey.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: `securityKeyEnrollmentAllowed` at `packages/core/src/platform-passkeys/index.ts:65` takes whether a sign-in method already exists, and nothing requires an unlocked vault before a second credential is added.
- **Arabic and RTL:** The one line is Arabic.

### ENC-725 A passkey on a lost device

- **Parent / sub-features:** parent ENC-720
- **What it does:** A person can remove a lost device's passkey from another device, and the wrapped key for it is deleted.
- **Rules and edge cases:**
  - 1. The credential list marks a credential unused for 90 days as stale, which helps identify a lost device.
  - 2. Removing a credential deletes its wrapped key and its row, and the server copy where the derived method was used.
  - 3. A removed credential is refused by the vault even if the authenticator still holds it, since the wrapped key is gone.
  - 4. A test asserts that a removed credential cannot unlock.
  - 5. The person gets one line confirming the removal and a note that the vault key itself did not change.
  - 6. A vault whose only passkey is removed keeps the password and recovery routes, so the removal does not lock anyone out.
  - 7. The limits say that a synced credential may still exist on the platform after removal, and the vault's refusal is what stops it.
- **Data:** the removed credential state.
- **API and events:** the credential removed event.
- **UI:** The stale mark and the confirmation line.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-722, ENC-580.
- **Acceptance:**
  - [ ] The 90 day stale mark exists.
  - [ ] Removal deletes the wrapped key and the row.
  - [ ] A removed credential is refused.
  - [ ] The refusal test exists.
  - [ ] One line confirms and states the key is unchanged.
  - [ ] Other routes remain.
  - [ ] The platform copy limit is stated.
- **Test plan:** a removal test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/passkey.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: `keyRevocationNeedsSecondFactor` at `packages/core/src/platform-passkeys/index.ts:70` requires a second factor for revocation, but there is no vault passkey to remove and no wrapped key to delete for one.
- **Arabic and RTL:** The confirmation line is Arabic.

### ENC-726 A passkey and a second factor at once

- **Parent / sub-features:** parent ENC-720
- **What it does:** A workspace that requires a second factor treats a passkey as the factor and does not ask for a code as well.
- **Rules and edge cases:**
  - 1. A passkey unlock satisfies the second factor requirement, since it proves possession and a local gesture.
  - 2. A password unlock with a passkey registered still asks for the factor, and the passkey is offered as one of the options.
  - 3. The policy record names which methods satisfy the requirement.
  - 4. A test asserts that a passkey unlock does not also ask for a code.
  - 5. A passkey that is bound to one device still satisfies the requirement, since the device is the possession.
  - 6. An admin can require a passkey specifically, and then a code does not satisfy the requirement.
  - 7. The limits say that the product relies on the authenticator's user verification flag, and a credential that reports no verification does not satisfy the requirement.
- **Data:** the policy's method list.
- **API and events:** none.
- **UI:** The options on the factor screen.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-707, PRM-100.
- **Acceptance:**
  - [ ] A passkey satisfies the requirement.
  - [ ] A password unlock still asks.
  - [ ] The method list is in the policy.
  - [ ] The no code test exists.
  - [ ] A bound passkey satisfies it.
  - [ ] A passkey only policy exists.
  - [ ] The verification flag limit is stated.
- **Test plan:** a satisfaction test, a policy test, a flag test.
- **Sources:** our design.
- **Baseline:** `[~]` partial: `packages/core/src/auth/step-up.ts:34` names `'passkey'` as a factor alongside password and second factor, and `keyRevocationNeedsSecondFactor` at `platform-passkeys/index.ts:70` treats revocation separately. No rule says a passkey satisfies a required second factor without also asking for a code.
- **Arabic and RTL:** The factor screen is Arabic.

### ENC-727 A passkey that the platform stops supporting

- **Parent / sub-features:** parent ENC-720
- **What it does:** A credential the platform no longer supports is marked and the person is offered a new one before it breaks the only route.
- **Rules and edge cases:**
  - 1. A credential whose platform call fails with an unsupported error is marked unsupported on the list.
  - 2. The person gets one line naming the credential and offering to add a new passkey.
  - 3. The vault keeps the wrapped key for the unsupported credential for 90 days and then removes it, so a platform fix can still be used.
  - 4. A test asserts that an unsupported credential is marked and the line appears once.
  - 5. The removal after 90 days follows the lost device rule (ENC-725), and the person is told before it happens.
  - 6. An unsupported credential does not block the password route.
  - 7. The limits say that the product cannot know whether a failure is the platform's or the device's, and the mark is a best guess.
- **Data:** the unsupported mark.
- **API and events:** the credential unsupported event.
- **UI:** The mark and the one line.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-725, ENC-723.
- **Acceptance:**
  - [ ] The unsupported mark exists.
  - [ ] One line offers a new passkey.
  - [ ] The wrapped key stays 90 days.
  - [ ] The mark test exists.
  - [ ] The removal follows ENC-725 with notice.
  - [ ] The password route still works.
  - [ ] The best guess limit is stated.
- **Test plan:** a mark test, a notice test, a removal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/passkey.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: nothing marks a credential the platform stopped supporting, and there is no offer of a replacement.
- **Arabic and RTL:** The line is Arabic.

### ENC-728 A passkey created for the wrong vault

- **Parent / sub-features:** parent ENC-720
- **What it does:** A credential made for one vault is refused by another, and the refusal says the credential belongs elsewhere without naming the other vault.
- **Rules and edge cases:**
  - 1. The credential id carries the vault id in the wrapping record, and a mismatch is refused before any unwrap.
  - 2. The refusal says the passkey does not belong to this vault and offers the password route.
  - 3. The refusal does not name the other vault, since that would tell a reader about a vault they may not know.
  - 4. A test asserts that the refusal text contains no vault name.
  - 5. A person with two vaults sees both in a picker before the prompt, so the wrong pick is avoidable.
  - 6. A refused credential is not counted as a failure, since the person chose the wrong entry.
  - 7. The limits say that the product cannot stop a person choosing the wrong vault from a platform picker.
- **Data:** none.
- **API and events:** none.
- **UI:** The refusal and the vault picker.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-723, ENC-675.
- **Acceptance:**
  - [ ] The mismatch is caught before unwrap.
  - [ ] The refusal offers the password route.
  - [ ] No other vault is named.
  - [ ] The no name test exists.
  - [ ] A two vault picker exists.
  - [ ] No failure is counted.
  - [ ] The picker limit is stated.
- **Test plan:** a mismatch test, a text test, a picker test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/passkey.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no credential is bound to a vault, so there is nothing to refuse as belonging elsewhere.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-729 What a passkey cannot promise

- **Parent / sub-features:** parent ENC-720
- **What it does:** The limits are stated, because a passkey sounds like it removes the need to remember anything.
- **Rules and edge cases:**
  - 1. It cannot recover a vault when the authenticator is gone and the recovery key is lost.
  - 2. It cannot prove that the person holding the device is the vault's owner, only that the device passed a gesture.
  - 3. It cannot keep a wrapped copy off the server when the platform lacks a large blob, and the help says which method applies.
  - 4. It cannot verify where a synced credential lives, since that is the platform's claim.
  - 5. It cannot satisfy a policy that requires a credential with user verification when the credential reports none.
  - 6. It cannot stop a person adding a passkey to a shared device, and the removal is the remedy.
  - 7. Nothing here weakens a permission check, and a conflict between a simpler unlock and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the passkey help.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-720, ENC-725, ENC-726.
- **Acceptance:**
  - [ ] The recovery limit is stated.
  - [ ] The gesture limit is stated.
  - [ ] The server copy limit is stated.
  - [ ] The sync claim limit is stated.
  - [ ] The verification limit is stated.
  - [ ] The shared device limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the lane catalog has no limits sentence about a passkey.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
