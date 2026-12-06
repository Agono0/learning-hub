# 27.62 One field that is more sensitive than the rest

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/private-vault/access-log.ts` exists and the import graph reaches it; `packages/core/tests/query-parser.test.ts` imports it; not driven in a browser.

A note can hold a password or an account number beside ordinary text. These entries say how a single field gets its own protection and what that protection is worth.

### ENC-610 A secret field inside an ordinary item

- **Parent / sub-features:** children ENC-611 (reveal), ENC-614 (search), ENC-619 (limits)
- **What it does:** A secret field is encrypted under its own key inside an item, so a reader of the item does not automatically see the field.
- **Rules and edge cases:**
  - 1. The item body is encrypted as usual, and the secret field is encrypted again under a field key.
  - 2. The field key is wrapped for each person who may reveal the field, and not for everyone who can read the item.
  - 3. The item shows the field as present and hidden, with its label and its length in a coarse band rather than exact characters.
  - 4. The field's value never appears in a preview, a snippet, or an export that does not include secrets.
  - 5. The field key is derived from the item key with a per field salt, so two fields in the same item have different keys.
  - 6. A test asserts that a reader without the field key cannot obtain the value through any read path.
  - 7. The field is one of a small set of typed fields: password, account number, and note, each with its own display rules.
- **Data:** the field key wrapping per person.
- **API and events:** none.
- **UI:** The hidden field with its label and band.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-110, ENC-611, ENC-614.
- **Acceptance:**
  - [ ] The field is encrypted under its own key.
  - [ ] The key is wrapped per person.
  - [ ] The hidden state shows a label and a coarse band.
  - [ ] No value in preview, snippet or export without secrets.
  - [ ] The salt is per field.
  - [ ] The no path test exists.
  - [ ] Three field types exist.
- **Test plan:** a read path test matrix, a band test, a salt test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-field.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no secret field type exists: `packages/core/src/vault/secret-field.ts` is absent and nothing in `packages/core/src/private-vault/` keys a field separately from its item.
- **Arabic and RTL:** The field label is Arabic and the value, when shown, keeps its own script.

### ENC-611 Revealing a field and the record it leaves

- **Parent / sub-features:** parent ENC-610
- **What it does:** Revealing is an explicit action that is recorded, and the record names the person and the field and never the value.
- **Rules and edge cases:**
  - 1. The reveal is a button with the field label, and the value appears for 30 seconds by default.
  - 2. The reveal is recorded with the person, the item, the field label, and the time.
  - 3. The record is visible to the item's owner as a count and to workspace admins with the names.
  - 4. A copy action during the reveal is a separate action and is recorded as a copy, not as a reveal.
  - 5. A test asserts that the reveal record contains no value and no hash of the value.
  - 6. A reveal that happens on a device without the field key is impossible, and the button is absent rather than failing.
  - 7. The hide timer is 30 seconds and cannot be turned off, so a value does not stay on screen indefinitely.
- **Data:** the reveal record.
- **API and events:** none.
- **UI:** The reveal button, the timer, and the copy action.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-610, PRM-040, ENC-619.
- **Acceptance:**
  - [ ] The reveal is explicit and timed.
  - [ ] The record has person, item, label and time.
  - [ ] Owners see counts and admins see names.
  - [ ] Copy is recorded separately.
  - [ ] The no value test exists.
  - [ ] The button is absent without the key.
  - [ ] The timer cannot be disabled.
- **Test plan:** a reveal test, a record shape test, a timer test.
- **Sources:** our design.
- **Baseline:** `[~]` reveal exists as a state machine and as a log action: `packages/core/src/private-vault/reveal.ts` (`RevealState` line 13, `canReveal` 19, `nextRevealState` 27, `revealOutcome` 39, `REVEAL_REFUSED_KEY` 47), and `'reveal'` is one of `ACCESS_LOG_ACTIONS` (`packages/core/src/private-vault/access-log.ts:22`) whose rows carry `itemId`, `action`, `actorId`, `at` and `resultCode` (`packages/core/src/vault/logs.ts:16`). What does not exist is a per-field record: there is no field to reveal.
- **Arabic and RTL:** The reveal label is a short Arabic word.

### ENC-612 Who may reveal a field

- **Parent / sub-features:** parent ENC-610
- **What it does:** The set of people who may reveal is chosen when the field is created and is separate from the item's readers.
- **Rules and edge cases:**
  - 1. The creator picks people from the item's readers, and the field key is wrapped for each of them.
  - 2. A person added to the item later can read the item and cannot reveal until they are added to the field.
  - 3. Adding a person to the field needs edit rights on the item, and the addition is recorded.
  - 4. Removing a person from the field does not remove their access to a value they already revealed, and the help says so once.
  - 5. A test asserts that a new reader cannot reveal without being added.
  - 6. The field's people list is shown on the field detail, so the creator can see who can reveal.
  - 7. The list is capped at 50 people, because each addition is a wrapping that must be maintained.
- **Data:** the field people list.
- **API and events:** none.
- **UI:** The field detail with the people list.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-610, PRM-010, ENC-619.
- **Acceptance:**
  - [ ] The creator picks from readers.
  - [ ] A new reader needs adding.
  - [ ] Adding needs edit rights and is recorded.
  - [ ] Removal does not unsee a value, stated once.
  - [ ] The new reader test exists.
  - [ ] The list is on the field detail.
  - [ ] The cap is 50.
- **Test plan:** a wrapping test, an addition test, a cap test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-field.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no set of people who may reveal a field.
- **Arabic and RTL:** The people list is Arabic and names keep their own script.

### ENC-613 A field in an item that is exported

- **Parent / sub-features:** parent ENC-610; children ENC-190
- **What it does:** An export leaves secret fields out by default, and including them is a separate choice with its own warning.
- **Rules and edge cases:**
  - 1. The default export replaces a secret field with its label and a placeholder.
  - 2. An export with secrets requires a second confirmation and states the count of fields included.
  - 3. The exported file with secrets is encrypted to the recipient (ENC-190) and never written in plaintext.
  - 4. A test asserts that the default export contains no value and no placeholder that looks like one.
  - 5. An export with secrets records who exported, how many fields, and the recipient.
  - 6. A person without the field key cannot choose to include it, and the option is absent.
  - 7. The warning states that the exported file leaves the product's protection, in one sentence.
- **Data:** the export record.
- **API and events:** none.
- **UI:** The export choice and the warning.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-190, ENC-610, ENC-612.
- **Acceptance:**
  - [ ] The default leaves fields out.
  - [ ] Including needs a second confirmation with a count.
  - [ ] The file is encrypted to the recipient.
  - [ ] The default test exists.
  - [ ] The record has exporter, count and recipient.
  - [ ] The option is absent without the key.
  - [ ] The warning is one sentence.
- **Test plan:** a default export test, a secrets export test, an option absence test.
- **Sources:** our design.
- **Baseline:** `[~]` export exists for items and is not field aware: `packages/core/src/vault/export.ts` and `packages/core/src/vault/export-body.ts`, with `export` one of the logged actions (`packages/core/src/private-vault/access-log.ts:19`). No export path excludes a secret field, because no secret field exists.
- **Arabic and RTL:** The warning is one Arabic sentence.

### ENC-614 A secret field and search

- **Parent / sub-features:** parent ENC-610
- **What it does:** A secret field is never indexed, and a search cannot find an item by its secret value.
- **Rules and edge cases:**
  - 1. The local search index excludes secret field values, and the exclusion is by field type rather than by a pattern.
  - 2. Searching for a secret value returns nothing, even for the person who created the field.
  - 3. The item can be found by its label, its title, and its ordinary body text.
  - 4. A test asserts that a search for a known value returns no item.
  - 5. A person can search for the field label and see the item with the field hidden.
  - 6. The exclusion is enforced when the index is built and when it is rebuilt, so a rebuild cannot reintroduce the value.
  - 7. The limits say that a person who needs to find an item by its secret must search by something else.
- **Data:** none new.
- **API and events:** none.
- **UI:** The search result with the field hidden.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-250, ENC-610, ENC-619.
- **Acceptance:**
  - [ ] Values are excluded by field type.
  - [ ] A value search returns nothing.
  - [ ] Label, title and body still match.
  - [ ] The value search test exists.
  - [ ] A label search shows the item hidden.
  - [ ] The exclusion survives a rebuild.
  - [ ] The limit is stated.
- **Test plan:** a value search test, a rebuild test, a label search test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-field.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no search index for vault content (`packages/core/src/search/` holds only `packages/core/src/search/query-parser.ts` and `packages/core/src/search/tag-chips.ts`), so nothing indexes a field.
- **Arabic and RTL:** The search field is Arabic.

### ENC-615 A field whose value changes

- **Parent / sub-features:** parent ENC-610; children ENC-380
- **What it does:** Changing a secret value creates a new version of the field, and the old value stays readable to those who had it.
- **Rules and edge cases:**
  - 1. A change writes a new field version with a new field key, and the old version keeps its key.
  - 2. The old value stays revealable by the people who were on the list at that version.
  - 3. The field detail shows the version count and the date of the last change, and not the old values.
  - 4. A person can delete an old version's key, which makes that version permanently unreadable (ENC-583).
  - 5. A test asserts that a changed value does not overwrite the previous version.
  - 6. The change is recorded with the actor, and the record carries no value.
  - 7. The version count is capped at 20, and beyond that the oldest version's key is destroyed with a notice.
- **Data:** field versions and their keys.
- **API and events:** none.
- **UI:** The version count and the last change date.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-380, ENC-583, ENC-610.
- **Acceptance:**
  - [ ] A change makes a new version and key.
  - [ ] The old value stays revealable to its list.
  - [ ] The detail shows count and date only.
  - [ ] An old key can be destroyed.
  - [ ] The no overwrite test exists.
  - [ ] The change record has no value.
  - [ ] The cap is 20 with a notice.
- **Test plan:** a version test, a destroy test, a cap test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-field.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no per-field versions.
- **Arabic and RTL:** The detail labels are Arabic.

### ENC-616 A secret field on a device with no key store

- **Parent / sub-features:** parent ENC-610; children ENC-550
- **What it does:** A secret field works on a weak device, and the field key is wrapped with the PIN route like the vault key.
- **Rules and edge cases:**
  - 1. The field key is wrapped for the device using the same route as the vault key (ENC-551).
  - 2. On a device with a key store the field key is wrapped there, and on a weak device with the PIN route.
  - 3. The field detail states the device's protection level for that field, in one line.
  - 4. A reveal on a weak device still hides after 30 seconds, and the value is not written to any cache.
  - 5. A test asserts that no field value appears in the store after a reveal.
  - 6. A device that gains a key store rewraps the field keys on the next unlock, like the vault key.
  - 7. The limits say that a weak device makes the field no stronger than the PIN.
- **Data:** the field key wrap route per device.
- **API and events:** none.
- **UI:** The protection line on the field detail.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-550, ENC-551, ENC-610.
- **Acceptance:**
  - [ ] The route matches the vault key route.
  - [ ] Both routes exist.
  - [ ] The protection line is shown.
  - [ ] The hide timer applies and nothing is cached.
  - [ ] The no value in store test exists.
  - [ ] Rewrap happens on gain.
  - [ ] The limit is stated.
- **Test plan:** a route test, a cache test, a rewrap test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-field.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no field key to wrap, and no PIN wrap at all (`packages/core/src/vault/pin-wrap.ts` is absent).
- **Arabic and RTL:** The protection line is one Arabic sentence.

### ENC-617 A field that is revealed during a support session

- **Parent / sub-features:** parent ENC-610; children ENC-150
- **What it does:** A support session cannot reveal a secret field, and the product says so before the session starts.
- **Rules and edge cases:**
  - 1. The consent screen for a support session states that secret fields are not visible to support.
  - 2. The field key is not wrapped for any support role, so there is no path to reveal it.
  - 3. A support person can see that a field exists and its label, so they can help with the flow.
  - 4. The person can reveal the field themselves and read the value to support, which is their choice.
  - 5. A test asserts that no support session token can fetch a field key.
  - 6. The consent screen is available in the help afterwards, so a person can check what was granted.
  - 7. The limits say that a person reading a value aloud is outside the product's control.
- **Data:** none new.
- **API and events:** none.
- **UI:** The consent line and the field presence.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-150, ENC-610, ENC-612.
- **Acceptance:**
  - [ ] The consent screen states it.
  - [ ] No support wrapping exists.
  - [ ] Presence and label are visible.
  - [ ] Self reveal is possible.
  - [ ] The no fetch test exists.
  - [ ] The consent is readable later.
  - [ ] The read aloud limit is stated.
- **Test plan:** a token test, a consent copy review, a presence test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-field.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no support-session path reaches vault content.
- **Arabic and RTL:** The consent line is one Arabic sentence.

### ENC-618 A field the person forgot

- **Parent / sub-features:** parent ENC-610
- **What it does:** A person who cannot reveal a field has no recovery, and the item owner can add them again without learning the value.
- **Rules and edge cases:**
  - 1. There is no recovery of a field value, because the product never holds it in a readable form.
  - 2. The item owner can add the person to the field again, which wraps the current field key for them.
  - 3. Adding again does not reveal the value to the owner, who must hold the field key to wrap it.
  - 4. An owner without the field key cannot add anyone, and the screen says so.
  - 5. A test asserts that adding a person fails when the actor lacks the field key.
  - 6. The person is told that the owner cannot see the value either, in one sentence.
  - 7. The limits state that a field whose key is lost on every device is unreadable forever.
- **Data:** none new.
- **API and events:** none.
- **UI:** The one sentence and the refusal.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-610, ENC-612, ENC-619.
- **Acceptance:**
  - [ ] No recovery exists.
  - [ ] Re-adding wraps the current key.
  - [ ] The owner needs the key to wrap.
  - [ ] The refusal exists without the key.
  - [ ] The refusal test exists.
  - [ ] The one sentence is shown.
  - [ ] The permanent loss limit is stated.
- **Test plan:** a re-add test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-field.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### ENC-619 What a secret field cannot promise

- **Parent / sub-features:** parent ENC-610
- **What it does:** The limits are stated, because a hidden field looks like a vault inside a note and is weaker in five ways.
- **Rules and edge cases:**
  - 1. It cannot protect a value that a person with the key reveals and then copies, and the copy outlives the field.
  - 2. It cannot stop a person with the field key from reading it on a compromised device.
  - 3. It cannot be recovered if every device holding the key is lost, and there is no reset.
  - 4. It cannot hide the field's existence or its label from anyone who can read the item.
  - 5. It cannot survive a weak device's PIN being guessed, since the field key rides on the same route.
  - 6. It cannot be searched, and a person must find the item another way.
  - 7. Nothing here weakens encryption, and a conflict between a convenient reveal and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the vault help.
- **Repo placement:** `packages/core/src/vault/secret-field.ts` (new).
- **Dependencies:** ENC-610, ENC-614, ENC-618.
- **Acceptance:**
  - [ ] The copy limit is stated.
  - [ ] The compromised device limit is stated.
  - [ ] The no reset limit is stated.
  - [ ] The existence limit is stated.
  - [ ] The weak device limit is stated.
  - [ ] The search limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
