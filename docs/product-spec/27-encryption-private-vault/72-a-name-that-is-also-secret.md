# 27.72 A name that is also secret

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/sync-crypto.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

A file's name leaks as much as its contents. These entries say what the vault encrypts about a name, what it keeps readable, and why.

### ENC-710 The name is encrypted and an index is not

- **Parent / sub-features:** children ENC-711 (index), ENC-715 (search), ENC-719 (limits)
- **What it does:** The vault encrypts an item's name with the item key and keeps a separate, coarse index value readable so a list can be sorted and searched.
- **Rules and edge cases:**
  - 1. The name is stored encrypted, and the plain name never reaches the store.
  - 2. The index value is a truncated hash of the folded name with the item's key, so it supports equality and not prefix matching.
  - 3. The index value is per vault, so the same name in two vaults gives two different values.
  - 4. A test asserts that the stored record contains no plain name.
  - 5. The list shows names by decrypting them on the client, and a client without the key shows a placeholder.
  - 6. A rename rewrites both the encrypted name and the index value, and the old index value is removed.
  - 7. The limits say that an index value confirms a guessed name, so a person who guesses correctly can check the guess.
- **Data:** the encrypted name and the index value.
- **API and events:** none.
- **UI:** The placeholder for a client without the key.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-020, ENC-711.
- **Acceptance:**
  - [ ] The name is encrypted.
  - [ ] The index supports equality only.
  - [ ] The index is per vault.
  - [ ] The no plain name test exists.
  - [ ] Names decrypt on the client.
  - [ ] A rename updates both and removes the old index.
  - [ ] The guess limit is stated.
- **Test plan:** a storage scan test, an index test, a rename test.
- **Sources:** our design.
- **Baseline:** `[~]` the opposite is built: `encryptSyncPayload` (`packages/core/src/sync-crypto.ts`) encrypts a whole payload with no per-item key, and the workspace vault export writes real titles into plaintext frontmatter (`pageFrontmatter` at `packages/core/src/vault/export.ts:77`, keys listed at `packages/core/src/vault/types.ts:29`). No name index exists anywhere.
- **Arabic and RTL:** Names keep their own direction and the placeholder is Arabic.

### ENC-711 What the index reveals

- **Parent / sub-features:** parent ENC-710
- **What it does:** The index reveals which items share a name and how many items a vault holds, and the help says so plainly.
- **Rules and edge cases:**
  - 1. Two items with the same name in one vault share an index value, so a store can see a duplicate.
  - 2. The count of index values equals the item count, so a store learns the size of a vault.
  - 3. The index value is truncated to 16 bytes, which bounds a false match to a negligible rate for a vault of normal size.
  - 4. A test asserts that a duplicate name produces one index value and two items.
  - 5. The index value is not ordered, so a store cannot sort by name and the client sorts after decrypting.
  - 6. The index is rebuilt from the items when it is missing, and a rebuild produces the same values.
  - 7. The limits say that the index lets a store count and group, and the product accepts that to keep lists usable.
- **Data:** the index value per item.
- **API and events:** none.
- **UI:** The help text.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, ENC-020, ENC-715.
- **Acceptance:**
  - [ ] Duplicates share a value.
  - [ ] Counts are visible to a store.
  - [ ] The value is 16 bytes.
  - [ ] The duplicate test exists.
  - [ ] The index is unordered.
  - [ ] A rebuild is deterministic.
  - [ ] The counting limit is stated.
- **Test plan:** an index test, a rebuild test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-name.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: there is no index value and no help copy about what an index would reveal.
- **Arabic and RTL:** The help text is Arabic.

### ENC-712 A name with a person in it

- **Parent / sub-features:** parent ENC-710
- **What it does:** The product warns when a name looks like it holds a person's name or an identity number, since that leaks through the index.
- **Rules and edge cases:**
  - 1. The warning triggers on a name that matches a pattern for an identity number, and on a name that matches a workspace member's display name.
  - 2. The warning appears once per item and does not block the save.
  - 3. The warning offers a rename with a suggested generic name, which the person can edit.
  - 4. A test asserts that a name with an identity number pattern shows the warning.
  - 5. The check runs on the client before encryption, so the name is never sent to be checked.
  - 6. The warning is not shown for a name inside a vault that the workspace admin cannot see, since the leak is the same and the warning would be noise; the help says the index leaks regardless.
  - 7. The limits say that the check is a pattern and misses names without a number.
- **Data:** none.
- **API and events:** none.
- **UI:** The warning and the suggested name.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, ENC-711, ENC-556.
- **Acceptance:**
  - [ ] The pattern and member name checks exist.
  - [ ] One warning per item.
  - [ ] A suggestion is offered.
  - [ ] The pattern test exists.
  - [ ] The check runs on the client.
  - [ ] The help states the index leak.
  - [ ] The pattern limit is stated.
- **Test plan:** a pattern test, a client check test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-name.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: nothing inspects a name for a person's name or an identity number.
- **Arabic and RTL:** The warning is Arabic and the suggested name is Arabic.

### ENC-713 A rename that hides what it was

- **Parent / sub-features:** parent ENC-710
- **What it does:** A rename replaces the name and the index value and leaves no readable trace of the old name, and the item's history does not keep old names.
- **Rules and edge cases:**
  - 1. The old encrypted name is overwritten rather than kept as a version, since a name history would keep the leak.
  - 2. The old index value is removed, so a store that kept the old value cannot match the new one.
  - 3. The item's activity records that a rename happened, with the time and the actor, and not the old or new name.
  - 4. A test asserts that no stored record contains the old name after a rename.
  - 5. A store that kept the old index value still holds it, and the limits say the product cannot reach that copy.
  - 6. A rename by a person without the update permission is refused with the confirming denial rule (PRM-616).
  - 7. The limits say that a rename cannot hide the item's size, which may identify it as well as a name.
- **Data:** none new.
- **API and events:** the rename event without names.
- **UI:** The activity line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, PRM-616, ENC-640.
- **Acceptance:**
  - [ ] The old name is overwritten.
  - [ ] The old index value is removed.
  - [ ] The activity line has no names.
  - [ ] The old name scan test exists.
  - [ ] The store copy limit is stated.
  - [ ] Permission is checked.
  - [ ] The size limit is stated.
- **Test plan:** a rename scan test, an activity test, a permission test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-name.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: there is no item history in the tree and no rename path, so there is nothing that could keep an old name.
- **Arabic and RTL:** The activity line is Arabic.

### ENC-714 Two items with the same name

- **Parent / sub-features:** parent ENC-710
- **What it does:** Two items may share a name, and the product tells them apart by an encrypted id and a version, not by a suffix in the name.
- **Rules and edge cases:**
  - 1. The name is not unique and the id is, so a duplicate name is allowed without a warning beyond one line.
  - 2. The list shows both with the same name and their dates, and a person can open either.
  - 3. The product does not add a copy suffix to the name, since a suffix would change the index and confuse a duplicate with a new item.
  - 4. A test asserts that two items with one name keep two ids and one index value.
  - 5. A duplicate created by a copy action is recorded as a copy, with a link to the source id.
  - 6. Deleting one of two items with the same name leaves the index value in place for the other.
  - 7. The limits say that a person looking at a list cannot tell two same named items apart without opening them.
- **Data:** the copy link on the item.
- **API and events:** none.
- **UI:** The list with dates.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, ENC-711, ENC-713.
- **Acceptance:**
  - [ ] Duplicate names are allowed.
  - [ ] Both show with dates.
  - [ ] No copy suffix is added.
  - [ ] The two ids test exists.
  - [ ] A copy is recorded with its source.
  - [ ] Delete leaves the index for the other.
  - [ ] The list limit is stated.
- **Test plan:** a duplicate test, a copy test, a delete test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-name.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: `packages/core/src/vault/types.ts` carries plain page ids, and nothing distinguishes two items with the same name by an encrypted id and a version.
- **Arabic and RTL:** The list is Arabic and names keep their direction.

### ENC-715 Searching names without decrypting everything

- **Parent / sub-features:** parent ENC-710
- **What it does:** A name search uses the index for exact matches and decrypts a bounded page for partial matches, and it says which one it did.
- **Rules and edge cases:**
  - 1. An exact search maps the typed name to an index value and finds items without decrypting names.
  - 2. A partial search decrypts names for the current page of the list, at most 200 items, and stops there.
  - 3. The result line says whether the search was exact or partial, since the two have different reach.
  - 4. A test asserts that a partial search decrypts no more than 200 names.
  - 5. A partial search that finds nothing offers to search further, which decrypts the next page on request.
  - 6. The search does not send the typed name to the server, so the server sees an index value or a page request.
  - 7. The limits say that a partial search over a large vault can miss an item outside the pages the person asked for.
- **Data:** none.
- **API and events:** none.
- **UI:** The result line with the mode.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, ENC-711, ENC-556.
- **Acceptance:**
  - [ ] Exact search uses the index.
  - [ ] Partial search caps at 200.
  - [ ] The mode is shown.
  - [ ] The decrypt count test exists.
  - [ ] Searching further is offered.
  - [ ] The typed name is not sent.
  - [ ] The page limit is stated.
- **Test plan:** an exact test, a partial test, a no send test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-name.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: there is no search module in `packages/core/src/vault` (no `search.ts`), so neither the exact-match index path nor the bounded decrypt page exists.
- **Arabic and RTL:** The result line is Arabic.

### ENC-716 A name in an attachment

- **Parent / sub-features:** parent ENC-710
- **What it does:** An attachment's file name is encrypted with the item, and the item's own name is what the index covers.
- **Rules and edge cases:**
  - 1. Attachment names live inside the encrypted item payload, so they are not indexed and not searchable.
  - 2. The list shows the item name and an attachment count, and not the attachment names.
  - 3. Opening the item decrypts the attachment names along with the payload.
  - 4. A test asserts that no attachment name appears in the store record.
  - 5. A person can search for an attachment name only after opening the item, and the help says so.
  - 6. An attachment name that is itself sensitive is covered by the payload encryption and not by a separate rule.
  - 7. The limits say that the attachment count is readable, and a count can hint at the content.
- **Data:** none new.
- **API and events:** none.
- **UI:** The attachment count on the list row.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, ENC-690, ENC-020.
- **Acceptance:**
  - [ ] Attachment names are inside the payload.
  - [ ] The list shows a count only.
  - [ ] Opening decrypts the names.
  - [ ] The store scan test exists.
  - [ ] The help states the search limit.
  - [ ] Payload encryption covers a sensitive name.
  - [ ] The count hint limit is stated.
- **Test plan:** a scan test, an open test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` attachment names are plaintext wherever they are written: `markdownAttachmentLinks` at `packages/core/src/vault/export.ts:115` and `VAULT_ATTACHMENT_DIR` `attachments` at `packages/core/src/vault/types.ts:17`. No attachment is encrypted with an item.
- **Arabic and RTL:** The count uses Arabic digits.

### ENC-717 A name typed in a hurry

- **Parent / sub-features:** parent ENC-710
- **What it does:** The product warns when a name would be hard to tell apart from another item's name, since the index cannot help with that.
- **Rules and edge cases:**
  - 1. On save, the client compares the new name's index value with the vault's index values and shows one line when it matches an existing item.
  - 2. The line names the existing item's decrypted name, since the person can already read it.
  - 3. The check is on the client and sends nothing.
  - 4. A test asserts that a matching name shows the line once.
  - 5. The line offers to open the existing item instead of creating a new one.
  - 6. The check does not block the save, since a duplicate name is allowed (ENC-714).
  - 7. The limits say that a near match with one character changed does not trigger the line, since the index is exact.
- **Data:** none.
- **API and events:** none.
- **UI:** The line with the existing name.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, ENC-714, ENC-556.
- **Acceptance:**
  - [ ] The check uses index values on the client.
  - [ ] The existing name is shown.
  - [ ] Nothing is sent.
  - [ ] The once test exists.
  - [ ] Opening the existing item is offered.
  - [ ] It does not block.
  - [ ] The near match limit is stated.
- **Test plan:** a duplicate check test, a client test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-name.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: nothing compares a new name against existing ones, so a near-duplicate name produces no warning.
- **Arabic and RTL:** The line is Arabic.

### ENC-718 A name on an exported file

- **Parent / sub-features:** parent ENC-710; children ENC-650
- **What it does:** An export writes real names into a plain folder, and the export screen says that the names leave the vault's protection.
- **Rules and edge cases:**
  - 1. The export screen states that names and contents will be readable by anything that can read the folder.
  - 2. The export writes names as they are, since a renamed export would be unusable.
  - 3. A name that collides within the export gets a suffix, and the suffix is recorded in the export's list file.
  - 4. A test asserts that the export list file maps every written name to its item id.
  - 5. The export is written to a folder the person chooses, and the product does not pick a shared folder by default.
  - 6. The export does not include the index values.
  - 7. The limits say that a name written to a plain folder stays there after the vault is locked.
- **Data:** the export list file.
- **API and events:** none.
- **UI:** The export warning.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, ENC-650, ENC-713.
- **Acceptance:**
  - [ ] The warning is shown.
  - [ ] Names are written as they are.
  - [ ] Collisions get a recorded suffix.
  - [ ] The mapping test exists.
  - [ ] The person chooses the folder.
  - [ ] No index values are exported.
  - [ ] The plain folder limit is stated.
- **Test plan:** an export test, a collision test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the rule is true and built, and now said out loud: the export writes real names into a plain folder (`buildVaultArchive` at `packages/core/src/vault/export.ts:130`) and the export screen warns that the archive is not encrypted (`vault.export.plaintextWarning`, in the L5 lane catalog). Missing: the screen does not say specifically that names leave the vault's protection.
- **Arabic and RTL:** The warning is Arabic and file names keep their direction.

### ENC-719 What an encrypted name cannot promise

- **Parent / sub-features:** parent ENC-710
- **What it does:** The limits are stated, because an encrypted name sounds fully hidden.
- **Rules and edge cases:**
  - 1. It cannot hide that two items share a name, since they share an index value.
  - 2. It cannot hide how many items a vault holds, since each has an index value.
  - 3. It cannot stop a store that kept an old index value from matching a name it saw before.
  - 4. It cannot hide an attachment's count or an item's size, which can identify content on their own.
  - 5. It cannot make a partial name search complete, since it decrypts bounded pages.
  - 6. It cannot keep a name out of an export, a screenshot, or a file the person copies elsewhere.
  - 7. Nothing here weakens a permission check, and a conflict between a friendlier list and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the names help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-710, ENC-713, ENC-718.
- **Acceptance:**
  - [ ] The duplicate limit is stated.
  - [ ] The count limit is stated.
  - [ ] The old index value limit is stated.
  - [ ] The size and count limit is stated.
  - [ ] The partial search limit is stated.
  - [ ] The export limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the lane catalog has no limits sentence about an encrypted name.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
