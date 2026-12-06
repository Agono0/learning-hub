# 27.131 Tags and folders on a vault item

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/vault/export.ts` exists and the import graph reaches it; `packages/db/tests/tags.test.ts` imports it; not driven in a browser.

Tags help find items and can leak what an item is about. These entries say how tags are kept.

### ENC-1244 Tags are encrypted

- **Parent / sub-features:** children ENC-1245, ENC-1246, ENC-1247, ENC-1251
- **What it does:** A tag on a vault item is stored inside the encrypted item, and the device builds its own tag index when unlocked.
- **Rules and edge cases:**
  - 1. The server stores no tag text.
  - 2. The device index is built at unlock and cleared at lock.
  - 3. A test asserts that no tag appears in server data.
  - 4. A tag list is shown after unlock only.
  - 5. A tag is limited to 40 characters, our number.
  - 6. A tag count per item is capped at 20.
  - 7. The limits say that a device index holds tags in memory while open.
- **Data:** encrypted tags.
- **API and events:** tag added event with no text.
- **UI:** The tag field.
- **Repo placement:** `packages/core/src/vault/tags.ts` (new).
- **Dependencies:** ENC-560, ENC-1245, ENC-1246, ENC-1247, ENC-1251
- **Acceptance:**
  - [ ] Tags are inside the item.
  - [ ] The index is local.
  - [ ] The server test exists.
  - [ ] Lists need unlock.
  - [ ] The tag cap is 40.
  - [ ] The count cap is 20.
  - [ ] The memory limit is stated.
- **Test plan:** a server test, an index test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` tags exist for other targets and in the clear: `tagLinks` (`packages/db/src/schema.ts:7730`) keys `(tagId, targetKind, targetId)` over cards, quotes, ideas, quick captures and page blocks, with `packages/db/src/repos/tags.ts` and `packages/db/src/repos/note-tag-index.ts` behind it. A vault item is not a target kind and no tag is encrypted.
- **Arabic and RTL:** Tags follow text direction.

### ENC-1245 Folders

- **Parent / sub-features:** parent ENC-1244
- **What it does:** A folder structure is encrypted and its names are not visible to the server.
- **Rules and edge cases:**
  - 1. A folder tree is one encrypted blob.
  - 2. A move of an item changes the blob and not the item.
  - 3. A test asserts that a folder name is not in server data.
  - 4. A deep tree is capped at 6 levels, our number.
  - 5. A shared folder has its own key.
  - 6. The limits say that the server sees the blob size.
- **Data:** a folder blob.
- **API and events:** folder changed event.
- **UI:** The folder tree.
- **Repo placement:** `packages/core/src/vault/tags.ts` (new).
- **Dependencies:** ENC-1244
- **Acceptance:**
  - [ ] The tree is encrypted.
  - [ ] A move changes the blob.
  - [ ] The test exists.
  - [ ] The depth cap is 6.
  - [ ] Shared folders have a key.
  - [ ] The size limit is stated.
- **Test plan:** a tree test, a move test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/tags.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no folder structure for vault items. `packages/core/src/vault/paths.ts:85` builds page paths, not folders.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1246 Shared tags

- **Parent / sub-features:** parent ENC-1244
- **What it does:** A tag in a shared vault is visible to members and is part of the shared state.
- **Rules and edge cases:**
  - 1. A shared tag is encrypted with the vault key.
  - 2. A private tag is kept in the personal part.
  - 3. A test asserts that a private tag is not shared.
  - 4. A tag with the same text can exist in both.
  - 5. A person is told which kind they add.
  - 6. The limits say that a shared tag can reveal topics to members.
- **Data:** two tag sets.
- **API and events:** shared tag event.
- **UI:** The tag chooser.
- **Repo placement:** `packages/core/src/vault/tags.ts` (new).
- **Dependencies:** ENC-1244, ENC-1188
- **Acceptance:**
  - [ ] Shared tags use the vault key.
  - [ ] Private tags stay personal.
  - [ ] The test exists.
  - [ ] Both can exist.
  - [ ] The kind is told.
  - [ ] The topic limit is stated.
- **Test plan:** a tag test, a kind test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/tags.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no shared vault, so no shared tag.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1247 Search by tag

- **Parent / sub-features:** parent ENC-1244
- **What it does:** Search by tag uses the local index and returns items the person can open.
- **Rules and edge cases:**
  - 1. Results show titles only after unlock.
  - 2. A locked vault shows no results.
  - 3. A test asserts that a locked search returns nothing.
  - 4. A search does not log the tag.
  - 5. A result count is shown after unlock.
  - 6. The limits say that a local index grows with the vault.
- **Data:** none.
- **API and events:** none.
- **UI:** The search box.
- **Repo placement:** `packages/core/src/vault/tags.ts` (new).
- **Dependencies:** ENC-1244
- **Acceptance:**
  - [ ] Results need unlock.
  - [ ] Locked shows none.
  - [ ] The test exists.
  - [ ] The tag is not logged.
  - [ ] A count shows.
  - [ ] The growth limit is stated.
- **Test plan:** a search test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` tag search exists for notes (`packages/db/src/repos/note-tag-index.ts`); it runs over stored rows, not over a device index.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1248 Renaming and merging tags

- **Parent / sub-features:** parent ENC-1244
- **What it does:** Renaming a tag rewrites it in every item in one encrypted step per item.
- **Rules and edge cases:**
  - 1. A rename shows the number of items.
  - 2. A merge keeps the older tag text unless chosen.
  - 3. A test asserts that no item keeps the old tag after a rename.
  - 4. A change is a version of each item.
  - 5. A failure on one item is retried.
  - 6. The limits say that a large rename takes time.
- **Data:** item versions.
- **API and events:** tag renamed event.
- **UI:** The rename dialog.
- **Repo placement:** `packages/core/src/vault/tags.ts` (new).
- **Dependencies:** ENC-1244, ENC-1247
- **Acceptance:**
  - [ ] The count is shown.
  - [ ] Merges keep a name.
  - [ ] The test exists.
  - [ ] Changes are versions.
  - [ ] Failures retry.
  - [ ] The time limit is stated.
- **Test plan:** a rename test, a retry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/tags.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no rename or merge of tags across items.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1249 Auto tags

- **Parent / sub-features:** parent ENC-1244
- **What it does:** The vault does not tag items by content on its own.
- **Rules and edge cases:**
  - 1. No model reads item text to make tags.
  - 2. A person can add tags by hand.
  - 3. A test asserts that no tag is added without an action.
  - 4. A template can add a fixed tag.
  - 5. A workspace cannot turn on content tagging for the vault.
  - 6. The limits say that a template tag can reveal the item kind.
- **Data:** none.
- **API and events:** none.
- **UI:** The template editor.
- **Repo placement:** `packages/core/src/vault/tags.ts` (new).
- **Dependencies:** ENC-1244
- **Acceptance:**
  - [ ] No content tagging exists.
  - [ ] Tags are manual.
  - [ ] The test exists.
  - [ ] Templates add fixed tags.
  - [ ] Workspaces cannot enable it.
  - [ ] The kind limit is stated.
- **Test plan:** a model test, a template test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/tags.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no automatic tagging.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1250 Exporting with tags

- **Parent / sub-features:** parent ENC-1244
- **What it does:** An export holds tags as plain text only after the export confirm.
- **Rules and edge cases:**
  - 1. The confirm lists tag use.
  - 2. A plain export shows tags.
  - 3. A test asserts that no export is made without the confirm.
  - 4. An encrypted export keeps tags inside.
  - 5. A tag in a plain export is a copy.
  - 6. The limits say that tags can describe secrets.
- **Data:** none.
- **API and events:** export with tags event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/vault/tags.ts` (new).
- **Dependencies:** ENC-1244
- **Acceptance:**
  - [ ] A confirm lists tags.
  - [ ] Plain exports show them.
  - [ ] The test exists.
  - [ ] Encrypted exports keep them inside.
  - [ ] Plain tags are copies.
  - [ ] The describe limit is stated.
- **Test plan:** an export test, a confirm test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` export exists (`packages/core/src/vault/export.ts:130`) and carries no tags, because vault items have none.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1251 What this cannot promise

- **Parent / sub-features:** parent ENC-1244
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A tag cannot hide its topic from a shared vault member.
  - 2. A tag cannot be in the index without memory use.
  - 3. A tag cannot hide the blob size of a folder.
  - 4. A tag cannot be private in a plain export.
  - 5. A tag cannot be right when chosen by hand wrongly.
  - 6. A tag cannot be removed from a screenshot.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/tags.ts` (new).
- **Dependencies:** ENC-1244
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
