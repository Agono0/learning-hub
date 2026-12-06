# 27.68 When a person pastes a key

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

Recovery sometimes means typing key material by hand. These entries say what the vault accepts, what it checks, and what it refuses to do with pasted text.

### ENC-670 A pasted recovery key is checked before it is used

- **Parent / sub-features:** children ENC-671 (format), ENC-673 (refusal), ENC-679 (limits)
- **What it does:** The vault accepts a pasted recovery key only after checking its format and its checksum, and it uses it in memory without storing the pasted text.
- **Rules and edge cases:**
  - 1. The paste field accepts the key with or without spaces and hyphens, and it strips whitespace before checking.
  - 2. The format check runs first: length and alphabet, and a bad format gives a format message without saying what the key should be.
  - 3. The checksum runs second, and a bad checksum gives a different message, so a typo is distinguishable from a wrong key.
  - 4. The pasted value lives in a local variable for the length of the operation, is not written to storage, and is cleared on success or failure.
  - 5. A test asserts that no pasted key appears in any stored record or log line.
  - 6. A third failure in a row on the same device delays the next attempt by 30 seconds, which is a local delay and not a lockout (ENC-556).
  - 7. The paste field is masked after the first few characters, so a shoulder does not read it.
- **Data:** no stored key material; the failure count per device.
- **API and events:** the key check event with the result only.
- **UI:** The paste field with masked input.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-556, ENC-671.
- **Acceptance:**
  - [ ] Spaces and hyphens are stripped.
  - [ ] The format message comes before the checksum message.
  - [ ] The two messages differ.
  - [ ] Nothing is written to storage.
  - [ ] The log test exists.
  - [ ] A third failure delays 30 seconds.
  - [ ] The field is masked.
- **Test plan:** a format test, a checksum test, a log scan test.
- **Sources:** our design.
- **Baseline:** `[~]` the format check and the normalization already exist in the recovery key module: `decodeCrockford` (`packages/core/src/private-vault/recovery-key.ts:46`) throws `bad_character`, with `normalizeRecoveryInput` (68), `groupRecoveryKey` (81) and `RecoveryKeyError` (20). Nothing stores a pasted text because no paste path exists; the entry adds the paste field and the in-memory use.
- **Arabic and RTL:** Both messages are Arabic, and the pasted key stays in Latin characters.

### ENC-671 The form of a recovery key

- **Parent / sub-features:** parent ENC-670
- **What it does:** A recovery key has one written form, so a person copying it by hand can tell when they have the right number of characters.
- **Rules and edge cases:**
  - 1. The key is shown in groups of four characters separated by hyphens, and the groups are for reading only.
  - 2. The alphabet excludes characters that look alike when written by hand, and the help says which are excluded and why.
  - 3. The key has a fixed length, and the help states the number of characters and the number of groups.
  - 4. A test asserts that the parser accepts the shown form and the same string with all separators removed.
  - 5. A key with a separator inside a group is accepted after stripping, since a person may copy it unevenly.
  - 6. The help shows an example key that is not a real key and cannot unlock anything.
  - 7. The limits say that a printed key can be photographed by anyone who sees the paper.
- **Data:** none.
- **API and events:** none.
- **UI:** The key display and the help page.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-670, ENC-672.
- **Acceptance:**
  - [ ] Groups of four with hyphens.
  - [ ] Look alike characters are excluded and explained.
  - [ ] The length is stated.
  - [ ] Both parse tests exist.
  - [ ] Uneven separators are accepted.
  - [ ] The example cannot unlock.
  - [ ] The paper limit is stated.
- **Test plan:** a parser test, a display test, an example check.
- **Sources:** our design.
- **Baseline:** `[~]` one written form already exists: `RECOVERY_GROUPS` and `RECOVERY_GROUP_SIZE` (`packages/core/src/private-vault/recovery-key.ts:13`, 14) with `groupRecoveryKey` (81) over the Crockford alphabet at 18. What is missing is the screen that shows it.
- **Arabic and RTL:** The key is Latin and the help is Arabic.

### ENC-672 A key pasted into the wrong field

- **Parent / sub-features:** parent ENC-670
- **What it does:** A value pasted into a field it does not belong to is refused without echoing it back.
- **Rules and edge cases:**
  - 1. A value that looks like a recovery key pasted into a search or comment field is refused by that field's validation, and the value is not shown back in the error.
  - 2. The vault's own paste field refuses anything that is not key shaped, with the format message.
  - 3. A test asserts that the error text contains no characters from the pasted value.
  - 4. The refusal does not log the value, and the local log keeps only the field name and the time.
  - 5. A pasted value that is longer than a key is truncated for checking, and the message says the value is too long.
  - 6. The limits say that the product cannot stop a person pasting a key into another website.
  - 7. Nothing here changes what the field accepts for a normal value.
- **Data:** none.
- **API and events:** none.
- **UI:** The error messages.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-670, ENC-673.
- **Acceptance:**
  - [ ] Key shaped values are refused elsewhere.
  - [ ] The error echoes nothing.
  - [ ] The no echo test exists.
  - [ ] The log keeps field and time only.
  - [ ] Long values get a too long message.
  - [ ] The other site limit is stated.
  - [ ] Normal values are unchanged.
- **Test plan:** a refusal test, an echo test, a log test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/pasted-key.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no paste field in the vault at all, so no wrong-field refusal and no function, caller or screen.
- **Arabic and RTL:** The errors are Arabic and the value never renders.

### ENC-673 Refusing to accept a key over an insecure page

- **Parent / sub-features:** parent ENC-670; children ENC-678
- **What it does:** The paste field refuses to run when the page is not served over a secure connection, and it says why in one sentence.
- **Rules and edge cases:**
  - 1. The check runs on submit and not only on page load, since a page can change origin.
  - 2. A page served over a plain connection shows a refusal and no paste field, and the message says the connection is not private.
  - 3. The refusal applies to the local app too, which is served over a loopback address the product treats as private.
  - 4. A test asserts that the refusal appears and no key is read from the field.
  - 5. The refusal is recorded in the local log with the page origin and the time, and not the key.
  - 6. The help says to reach the vault over the product's own address rather than a copied link.
  - 7. The limits say that the product cannot tell whether the device itself is compromised.
- **Data:** the local log row.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-670, ENC-340.
- **Acceptance:**
  - [ ] The check runs on submit.
  - [ ] A plain page shows the refusal and no field.
  - [ ] The loopback case is private.
  - [ ] The no read test exists.
  - [ ] The log has origin and time.
  - [ ] The help warns about copied links.
  - [ ] The device limit is stated.
- **Test plan:** a submit check test, an origin log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/pasted-key.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing checks whether the page is secure (a grep for isSecureContext and secureContext returns nothing).
- **Arabic and RTL:** The refusal is one Arabic sentence.

### ENC-674 A key pasted on a shared computer

- **Parent / sub-features:** parent ENC-670
- **What it does:** After a paste on a device the person marks as shared, the vault locks when the tab closes and leaves nothing to resume.
- **Rules and edge cases:**
  - 1. The device setting offers shared and personal, and a shared device locks on tab close (ENC-520).
  - 2. On a shared device the vault does not offer to remember the key, and the remember option is absent rather than disabled with a tooltip.
  - 3. The key derivation runs at the same cost on a shared device, since the cost is not a place to save time.
  - 4. A test asserts that a shared device shows no remember option.
  - 5. The setting is per device and is not synced, so a second device keeps its own choice.
  - 6. The person can change the setting later, and the change takes effect at the next unlock.
  - 7. The limits say that a shared device setting cannot protect against another program on that device.
- **Data:** the device setting row.
- **API and events:** none.
- **UI:** The device setting and the absent remember option.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-520, ENC-670, ENC-556.
- **Acceptance:**
  - [ ] Shared and personal are offered.
  - [ ] A shared device locks on tab close.
  - [ ] The remember option is absent.
  - [ ] The absent option test exists.
  - [ ] The setting is per device.
  - [ ] A change applies at the next unlock.
  - [ ] The other program limit is stated.
- **Test plan:** a setting test, an absent option test, a lock test.
- **Sources:** our design.
- **Baseline:** `[~]` the shared-device idea exists only as a wipe scope (`device_wipe`, `packages/core/src/private-vault/shred.ts:13`, which only the test references) and as the lock rules (`apps/web/src/lib/private-vault-controller.ts:259`). Nothing marks a device as shared at paste time.
- **Arabic and RTL:** The setting labels are Arabic.

### ENC-675 A key pasted into the wrong account

- **Parent / sub-features:** parent ENC-670
- **What it does:** A key that belongs to another account is refused with a message that does not reveal which account it belongs to.
- **Rules and edge cases:**
  - 1. The check unwraps the key's account tag and compares it with the signed-in account before any item is decrypted.
  - 2. A mismatch gives one message that says the key does not belong to this account.
  - 3. The message does not name the other account, and it does not confirm that the key is valid elsewhere.
  - 4. A test asserts that the mismatch message contains no account identifier.
  - 5. The mismatch is counted per device like any failure (ENC-670), since guessing an account is the same risk.
  - 6. The person can switch account and paste again, and the field is cleared on switch.
  - 7. The limits say that the message cannot help someone who does not know which account the key is for.
- **Data:** the device failure count.
- **API and events:** none.
- **UI:** The mismatch message.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-670, ENC-672, ENC-610.
- **Acceptance:**
  - [ ] The tag is compared before decryption.
  - [ ] One mismatch message exists.
  - [ ] It names no account.
  - [ ] The no identifier test exists.
  - [ ] The mismatch counts as a failure.
  - [ ] The field clears on switch.
  - [ ] The unknown account limit is stated.
- **Test plan:** a mismatch test, a message test, a switch test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`, `packages/core/src/private-vault/pasted-key.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no key is bound to an account, so nothing can refuse another account's key.
- **Arabic and RTL:** The message is Arabic and names nothing.

### ENC-676 A key pasted with an invisible character

- **Parent / sub-features:** parent ENC-670
- **What it does:** Invisible and look alike characters from a copy are removed before checking, and the person is told when one was found.
- **Rules and edge cases:**
  - 1. The parser removes zero width and direction marks, and it folds look alike Latin characters that copy from a document can introduce.
  - 2. When it removes something, the field shows one line saying a character was cleaned up, without naming it.
  - 3. The fold is limited to characters the key alphabet can produce, so the parser does not invent a valid key from arbitrary text.
  - 4. A test asserts that a key with a zero width space pasted in the middle unlocks.
  - 5. A test asserts that a key with an ambiguous character outside the fold is refused with the format message.
  - 6. The cleanup happens on the copy in memory and never rewrites what the person typed in the field.
  - 7. The limits say that a key that was mangled beyond recognition has to be reissued.
- **Data:** none.
- **API and events:** none.
- **UI:** The cleanup line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-670, ENC-671, ENC-679.
- **Acceptance:**
  - [ ] Invisible marks are removed.
  - [ ] Look alikes are folded within the alphabet.
  - [ ] One cleanup line appears.
  - [ ] The zero width test exists.
  - [ ] The out of fold test exists.
  - [ ] The typed text is not rewritten.
  - [ ] The mangled key limit is stated.
- **Test plan:** a zero width test, a fold test, a refusal test.
- **Sources:** our design.
- **Baseline:** `[~]` look-alike letters are already handled by the alphabet: Crockford omits I, L, O and U (`packages/core/src/private-vault/recovery-key.ts:3`, 17) so a mistyped letter is caught. Stripping invisible characters from a paste does not exist.
- **Arabic and RTL:** The cleanup line is Arabic.

### ENC-677 Pasting a key from a password manager

- **Parent / sub-features:** parent ENC-670
- **What it does:** The paste field accepts a key from a password manager and does not try to save it back into one.
- **Rules and edge cases:**
  - 1. The field has autocomplete turned off for saving, and the product never asks the browser to store the key.
  - 2. A paste event is treated like typing, and the field does not read the clipboard on its own.
  - 3. The product offers a download of the key as a file instead, which is the recommended path (ENC-011).
  - 4. A test asserts that no form submission marks the key field as a credential to save.
  - 5. The help says that storing the key in a password manager is the person's choice and is outside the product's control.
  - 6. The product does not detect a password manager, and the paste works the same way from any source.
  - 7. The limits say that the product cannot tell whether a clipboard was read by another program before the paste.
- **Data:** none.
- **API and events:** none.
- **UI:** The download offer and the help line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-670, ENC-011, ENC-674.
- **Acceptance:**
  - [ ] Saving is turned off.
  - [ ] Paste is treated like typing.
  - [ ] The download offer exists.
  - [ ] The credential mark test exists.
  - [ ] The password manager help line exists.
  - [ ] No manager detection.
  - [ ] The clipboard limit is stated.
- **Test plan:** a form attribute test, a paste test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/pasted-key.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no paste path and nothing about a password manager.
- **Arabic and RTL:** The help line is Arabic.

### ENC-678 A key pasted into a page that is not the vault

- **Parent / sub-features:** parent ENC-670; children ENC-673
- **What it does:** The vault shows its own address in the paste screen, so a person can check that a lookalike page is not the vault.
- **Rules and edge cases:**
  - 1. The paste screen shows the origin it is served from, in full, next to the field.
  - 2. The origin line is read from the page itself and not from a stored string, so it cannot be spoofed by the product's own copy.
  - 3. A page that is not the product's origin shows the origin in a warning colour and refuses the paste (ENC-673).
  - 4. A test asserts that the shown origin equals the serving origin.
  - 5. The help explains that a key pasted into another page is out of the product's hands.
  - 6. The product publishes its own origin in the help, so a person can compare.
  - 7. The limits say that the product cannot stop a person who ignores the origin line.
- **Data:** none.
- **API and events:** none.
- **UI:** The origin line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-673, ENC-670, ENC-556.
- **Acceptance:**
  - [ ] The origin is shown in full.
  - [ ] It is read from the page.
  - [ ] A foreign origin warns and refuses.
  - [ ] The origin equality test exists.
  - [ ] The help explains the risk.
  - [ ] The product origin is published.
  - [ ] The ignored line limit is stated.
- **Test plan:** an origin test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/pasted-key.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no screen shows the vault's own address.
- **Arabic and RTL:** The origin stays in Latin characters and the warning is Arabic.

### ENC-679 What a pasted key cannot promise

- **Parent / sub-features:** parent ENC-670
- **What it does:** The limits are stated, because pasting a key feels like proving who the person is.
- **Rules and edge cases:**
  - 1. It proves possession of the key and nothing about the person holding it.
  - 2. It cannot protect a key typed on a device that is already recording keystrokes.
  - 3. It cannot recover a vault whose key was never issued, since the product has no way to derive it.
  - 4. It cannot tell a key typed by its owner from one read off a printed sheet by someone else.
  - 5. It cannot prevent a paste into another page, and the origin line is a check and not a guard.
  - 6. It cannot undo a decryption that already happened on a device the person no longer controls.
  - 7. Nothing here weakens a permission check, and a conflict between a friendlier paste and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the recovery help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-670, ENC-678, ENC-677.
- **Acceptance:**
  - [ ] The possession only limit is stated.
  - [ ] The keystroke limit is stated.
  - [ ] The no key limit is stated.
  - [ ] The printed sheet limit is stated.
  - [ ] The other page limit is stated.
  - [ ] The past decryption limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
