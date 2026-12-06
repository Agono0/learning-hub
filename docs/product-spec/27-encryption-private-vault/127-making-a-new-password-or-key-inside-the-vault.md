# 27.127 Making a new password or key inside the vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A generator makes secrets. These entries say where randomness comes from and what is shown.

### ENC-1212 Randomness comes from the platform

- **Parent / sub-features:** children ENC-1213, ENC-1214, ENC-1215, ENC-1219
- **What it does:** Every generated value uses the platform's secure random source, and the vault never makes its own generator.
- **Rules and edge cases:**
  - 1. The source is the platform call for cryptographic random bytes.
  - 2. A call that fails stops the generator and shows an error and no value.
  - 3. A test asserts that no generator path uses a general purpose random call.
  - 4. Values are made by rejection sampling so that no character is more likely than another.
  - 5. The generated value is shown once on screen and masked after 15 seconds.
  - 6. The value is never logged.
  - 7. The limits say that the platform source is trusted.
- **Data:** none stored until saved.
- **API and events:** value generated event with no value.
- **UI:** The generator sheet.
- **Repo placement:** `packages/core/src/vault/generator.ts` (new).
- **Dependencies:** ENC-560, ENC-1213, ENC-1214, ENC-1215, ENC-1219
- **Acceptance:**
  - [ ] The secure source is used.
  - [ ] Failures show an error.
  - [ ] The source test exists.
  - [ ] Sampling is unbiased.
  - [ ] The value shows once.
  - [ ] Nothing is logged.
  - [ ] The trust limit is stated.
- **Test plan:** a source test, a bias test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the platform random source is the one already used, and there is a working precedent end to end: `getRandomValues` at `packages/core/src/focus-lock/pin.ts:95` behind `createPinVault` (149), mounted at `apps/web/src/components/MaxFocusExitGate.tsx:195`, and again at `packages/core/src/vault/ids.ts:38`. That covers randomness and one generated value stored by the app; the entry adds password and passphrase generation with its own rules. `packages/core/src/vault/generator.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1213 Length and character sets

- **Parent / sub-features:** parent ENC-1212
- **What it does:** A password has a length from 8 to 128 and sets of characters the person chooses, and the default is 20 characters of mixed kinds.
- **Rules and edge cases:**
  - 1. The default length is 20, our number.
  - 2. A person can exclude look alike characters.
  - 3. A test asserts that the result has at least one character of each chosen set.
  - 4. A site that limits symbols can be matched by a custom set.
  - 5. The set is remembered per item and not as a global habit.
  - 6. The limits say that a site's rules can be odd.
- **Data:** a settings value.
- **API and events:** none.
- **UI:** The length slider.
- **Repo placement:** `packages/core/src/vault/generator.ts` (new).
- **Dependencies:** ENC-1212
- **Acceptance:**
  - [ ] The default is 20.
  - [ ] Look alikes can be excluded.
  - [ ] The set test exists.
  - [ ] Custom sets exist.
  - [ ] Sets are per item.
  - [ ] The odd rule limit is stated.
- **Test plan:** a set test, a custom test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/generator.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no password generator, so no length or character-set rules, no function, caller or screen.
- **Arabic and RTL:** Generated values use Latin characters and the screen is Arabic.

### ENC-1214 Word based passphrases

- **Parent / sub-features:** parent ENC-1212
- **What it does:** A passphrase is made from a word list of at least 7,776 words and shows the strength in bits.
- **Rules and edge cases:**
  - 1. Each word is chosen with the secure source.
  - 2. The list is bundled and not fetched.
  - 3. A test asserts that a six word phrase shows about 77 bits.
  - 4. A person can add a separator and a capital.
  - 5. A word list in another language is a separate list.
  - 6. The limits say that a phrase chosen by hand is weaker.
- **Data:** a bundled list.
- **API and events:** none.
- **UI:** The phrase option.
- **Repo placement:** `packages/core/src/vault/generator.ts` (new).
- **Dependencies:** ENC-1212
- **Acceptance:**
  - [ ] Words use the secure source.
  - [ ] The list is bundled.
  - [ ] The bits test exists.
  - [ ] Separators are possible.
  - [ ] Other languages have lists.
  - [ ] The hand limit is stated.
- **Test plan:** a bits test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/generator.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no word list in the tree (a grep for wordlist and WORDLIST returns nothing).
- **Arabic and RTL:** An Arabic word list is a separate list and shows right to left.

### ENC-1215 Checking a made value

- **Parent / sub-features:** parent ENC-1212
- **What it does:** The vault checks a new value against the list of common values on the device and never sends it away.
- **Rules and edge cases:**
  - 1. The list is on the device.
  - 2. A match makes the generator draw again.
  - 3. A test asserts that no network call carries the value.
  - 4. A value typed by the person is checked the same way.
  - 5. A check result shows weak, ok, or strong and no reason that reveals the value.
  - 6. The limits say that a list cannot hold every weak value.
- **Data:** a bundled list.
- **API and events:** none.
- **UI:** The strength line.
- **Repo placement:** `packages/core/src/vault/generator.ts` (new).
- **Dependencies:** ENC-1212
- **Acceptance:**
  - [ ] The list is local.
  - [ ] A match redraws.
  - [ ] The network test exists.
  - [ ] Typed values are checked.
  - [ ] Results have three levels.
  - [ ] The list limit is stated.
- **Test plan:** a list test, a network test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/generator.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no common-value check. `looksSecretShaped` (`packages/core/src/platform-security/secrets.ts:48`) and `redactSecrets` (52) classify text, they do not judge a new value.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1216 Saving to an item

- **Parent / sub-features:** parent ENC-1212
- **What it does:** A generated value is saved into a field in one step, and an unsaved value is cleared at close.
- **Rules and edge cases:**
  - 1. A save writes the value into the field and encrypts it.
  - 2. A close clears the value from memory.
  - 3. A test asserts that an unsaved value is gone after close.
  - 4. A replaced value keeps the old one in history.
  - 5. The history keeps the last 5 values, our number.
  - 6. The limits say that a site may not have been updated yet.
- **Data:** a field value.
- **API and events:** value saved event.
- **UI:** The save button.
- **Repo placement:** `packages/core/src/vault/generator.ts` (new).
- **Dependencies:** ENC-1212
- **Acceptance:**
  - [ ] Save is one step.
  - [ ] Close clears memory.
  - [ ] The test exists.
  - [ ] Old values are kept.
  - [ ] The history holds 5.
  - [ ] The site limit is stated.
- **Test plan:** a save test, a history test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/generator.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no generated value saved into a field in one step.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1217 Old values and a changed site

- **Parent / sub-features:** parent ENC-1212
- **What it does:** When a person changes a password on a site, the old value stays in the item until the person marks the change done.
- **Rules and edge cases:**
  - 1. A pending change shows both values with the new one masked.
  - 2. A done mark removes the pending state.
  - 3. A test asserts that a pending change keeps the old value.
  - 4. A pending change older than 7 days shows a reminder.
  - 5. A reminder shows a fixed text.
  - 6. The limits say that a site may reject the new value.
- **Data:** a pending flag.
- **API and events:** change marked done event.
- **UI:** The pending badge.
- **Repo placement:** `packages/core/src/vault/generator.ts` (new).
- **Dependencies:** ENC-1212, ENC-1216
- **Acceptance:**
  - [ ] Both values show masked.
  - [ ] A done mark clears the state.
  - [ ] The test exists.
  - [ ] A reminder shows at 7 days.
  - [ ] The text is fixed.
  - [ ] The reject limit is stated.
- **Test plan:** a pending test, a reminder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/generator.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no old-value record on a change.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1218 Keys for other uses

- **Parent / sub-features:** parent ENC-1212
- **What it does:** The generator can make a key for a file or a device and labels it as such.
- **Rules and edge cases:**
  - 1. A key is made with the secure source at a chosen length.
  - 2. A key is shown in a coded form and masked.
  - 3. A test asserts that a key is not kept after close unless saved.
  - 4. A key has a label and a use note.
  - 5. A key is exported only with a confirm.
  - 6. The limits say that the vault cannot check where the key is used.
- **Data:** a key field.
- **API and events:** key generated event.
- **UI:** The key option.
- **Repo placement:** `packages/core/src/vault/generator.ts` (new).
- **Dependencies:** ENC-1212
- **Acceptance:**
  - [ ] Keys use the secure source.
  - [ ] Keys are masked.
  - [ ] The test exists.
  - [ ] Keys have labels.
  - [ ] Exports need a confirm.
  - [ ] The use limit is stated.
- **Test plan:** a key test, an export test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/generator.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no key generation for a file or a device.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1219 What this cannot promise

- **Parent / sub-features:** parent ENC-1212
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A generator cannot be better than the platform's randomness.
  - 2. A generator cannot guess a site's rules.
  - 3. A generator cannot hold every weak value.
  - 4. A generator cannot make a hand chosen phrase strong.
  - 5. A generator cannot update a site.
  - 6. A generator cannot check where a key is used.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/generator.ts` (new).
- **Dependencies:** ENC-1212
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
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
