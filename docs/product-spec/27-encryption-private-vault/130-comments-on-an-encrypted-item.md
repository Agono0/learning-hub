# 27.130 Comments on an encrypted item

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/pages/[id]/comments/route.ts` exists and the import graph reaches it; `packages/core/tests/notifications.test.ts` imports it; not driven in a browser.

A comment on an encrypted item must be encrypted too. These entries say how comments are kept and shown.

### ENC-1236 A comment uses the item's key

- **Parent / sub-features:** children ENC-1237, ENC-1238, ENC-1239, ENC-1243
- **What it does:** A comment on a shared encrypted item is encrypted with the item key, so those who can read the item can read the comment.
- **Rules and edge cases:**
  - 1. Each comment has its own nonce and a signature of its author.
  - 2. The comment text and its time are inside the ciphertext.
  - 3. A test asserts that the server cannot read any comment text.
  - 4. The server sees a comment count and sizes.
  - 5. A removed member's key no longer opens new comments after rotation.
  - 6. A comment cannot be added by someone who has only read access to ciphertext without the key.
  - 7. The limits say that the server can see when comments happen.
- **Data:** an encrypted comment blob.
- **API and events:** comment added event with no text.
- **UI:** The comment box.
- **Repo placement:** `packages/core/src/vault/comments.ts` (new).
- **Dependencies:** ENC-560, ENC-1237, ENC-1238, ENC-1239, ENC-1243
- **Acceptance:**
  - [ ] Comments use the item key.
  - [ ] They carry signatures.
  - [ ] The server test exists.
  - [ ] Counts and sizes show.
  - [ ] Rotation applies.
  - [ ] Keyless people cannot add.
  - [ ] The timing limit is stated.
- **Test plan:** a comment test, a rotation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` comment threads already exist for pages and are stored in the clear: `packages/db/src/repos/comments.ts` (`createCommentThread` 75, `listCommentThreads` 110, `addThreadComment` 229), routed at `apps/web/src/server/handlers/pages/[id]/threads/route.ts:40` and `apps/web/src/server/handlers/pages/[id]/comments/route.ts:117`. What the entry adds is a comment under an item key.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1237 Notifications about a comment

- **Parent / sub-features:** parent ENC-1236
- **What it does:** A notice about a comment has fixed text and no author, item name, or body.
- **Rules and edge cases:**
  - 1. The notice reads a fixed line.
  - 2. The app opens to the lock state.
  - 3. A test asserts that no field in the notice holds comment text.
  - 4. A person can mute comments on an item.
  - 5. A digest holds counts only.
  - 6. The limits say that a notice shows that someone commented.
- **Data:** a mute flag.
- **API and events:** comment notice event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/comments.ts` (new).
- **Dependencies:** ENC-1236, ENC-1028
- **Acceptance:**
  - [ ] The text is fixed.
  - [ ] The app opens locked.
  - [ ] The test exists.
  - [ ] Muting works.
  - [ ] Digests hold counts.
  - [ ] The commented limit is stated.
- **Test plan:** a notice test, a mute test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/comments.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no comment notice with fixed text. The notice system that exists is generic (`packages/core/src/notifications.ts:114`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1238 Mentions

- **Parent / sub-features:** parent ENC-1236
- **What it does:** A mention in a comment names a member and is delivered as a wrapped message the member can read.
- **Rules and edge cases:**
  - 1. The mention carries the member id inside the ciphertext.
  - 2. The server routes by a hash of the member id.
  - 3. A test asserts that the server cannot read the mentioned name.
  - 4. A person who cannot read the item gets no mention.
  - 5. A mention of a removed member is dropped.
  - 6. The limits say that routing shows that a person was mentioned.
- **Data:** a routing hash.
- **API and events:** mention routed event.
- **UI:** The mention chip.
- **Repo placement:** `packages/core/src/vault/comments.ts` (new).
- **Dependencies:** ENC-1236
- **Acceptance:**
  - [ ] The id is in the ciphertext.
  - [ ] Routing uses a hash.
  - [ ] The test exists.
  - [ ] Non readers get nothing.
  - [ ] Removed members are dropped.
  - [ ] The routing limit is stated.
- **Test plan:** a mention test, a routing test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/comments.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wrapped mention.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1239 Editing and deleting a comment

- **Parent / sub-features:** parent ENC-1236
- **What it does:** An author can edit or delete their comment, and the earlier text is kept encrypted for the item's owner for 30 days.
- **Rules and edge cases:**
  - 1. An edit replaces the text with a new ciphertext.
  - 2. The earlier text is a version.
  - 3. A test asserts that a deleted comment is unreadable after 30 days.
  - 4. An owner can read earlier text during the period.
  - 5. Readers see an edited mark.
  - 6. The limits say that a reader may have read the earlier text.
- **Data:** a version row.
- **API and events:** comment edited event.
- **UI:** The edited mark.
- **Repo placement:** `packages/core/src/vault/comments.ts` (new).
- **Dependencies:** ENC-1236
- **Acceptance:**
  - [ ] Edits make new ciphertext.
  - [ ] Earlier text is a version.
  - [ ] The test exists.
  - [ ] Owners can read for 30 days.
  - [ ] An edited mark shows.
  - [ ] The read limit is stated.
- **Test plan:** an edit test, an expiry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` thread resolve and orphan marking exist (`packages/db/src/repos/comments.ts:155`, 184); an author's edit with the earlier text kept encrypted does not.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1240 Reactions on comments

- **Parent / sub-features:** parent ENC-1236
- **What it does:** A reaction on an encrypted comment is stored inside the item's encrypted state and shows names only to readers.
- **Rules and edge cases:**
  - 1. A reaction is a small encrypted record.
  - 2. The server sees a count of records only.
  - 3. A test asserts that the server sees no symbol.
  - 4. The names setting follows the item (PRM-1146 covers the display rule).
  - 5. A removed member's reactions leave the display.
  - 6. The limits say that counts show activity.
- **Data:** an encrypted reaction.
- **API and events:** reaction added event.
- **UI:** The reaction bar.
- **Repo placement:** `packages/core/src/vault/comments.ts` (new).
- **Dependencies:** ENC-1236, PRM-1146
- **Acceptance:**
  - [ ] Reactions are encrypted.
  - [ ] The server sees counts.
  - [ ] The symbol test exists.
  - [ ] Names follow the item.
  - [ ] Removed reactions leave.
  - [ ] The activity limit is stated.
- **Test plan:** a reaction test, a display test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/comments.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no reactions on comments.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1241 Attachments in a comment

- **Parent / sub-features:** parent ENC-1236
- **What it does:** An attachment in a comment is encrypted under the item key and follows the item's file rules.
- **Rules and edge cases:**
  - 1. An attachment has its own nonce.
  - 2. A size cap of 25 MB applies, our number.
  - 3. A test asserts that the server cannot read an attachment.
  - 4. A preview follows the preview rules (ENC-1068).
  - 5. A removal deletes the blob.
  - 6. The limits say that a file name is inside the ciphertext and a size is visible.
- **Data:** an encrypted blob.
- **API and events:** attachment added event.
- **UI:** The attachment chip.
- **Repo placement:** `packages/core/src/vault/comments.ts` (new).
- **Dependencies:** ENC-1236, ENC-1068
- **Acceptance:**
  - [ ] Attachments are encrypted.
  - [ ] The cap is 25 MB.
  - [ ] The test exists.
  - [ ] Previews follow rules.
  - [ ] Removal deletes.
  - [ ] The size limit is stated.
- **Test plan:** an attachment test, a preview test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/comments.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no attachments on comments.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1242 Comments after a key rotation

- **Parent / sub-features:** parent ENC-1236
- **What it does:** After a rotation, old comments are re encrypted under the new key and the count stays the same.
- **Rules and edge cases:**
  - 1. Re encryption runs in the background.
  - 2. The count is checked after.
  - 3. A test asserts that no comment is lost.
  - 4. A comment under the old key is readable by current members until done.
  - 5. A removed member cannot read comments made after rotation.
  - 6. The limits say that a removed member keeps what they read.
- **Data:** a rotation state.
- **API and events:** comments rotated event.
- **UI:** The status.
- **Repo placement:** `packages/core/src/vault/comments.ts` (new).
- **Dependencies:** ENC-1236, ENC-1237
- **Acceptance:**
  - [ ] Re encryption runs.
  - [ ] The count is checked.
  - [ ] The test exists.
  - [ ] Old comments stay readable meanwhile.
  - [ ] New comments are closed to removed members.
  - [ ] The read limit is stated.
- **Test plan:** a rotation test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/comments.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no re-encryption path for any content.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1243 What this cannot promise

- **Parent / sub-features:** parent ENC-1236
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A comment cannot hide that comments happen from the server.
  - 2. A comment cannot hide a mention routing from the server.
  - 3. A comment cannot take back what a member read.
  - 4. A comment cannot hide a file size.
  - 5. A comment cannot stop a screenshot.
  - 6. A comment cannot be both searchable by the server and private.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/comments.ts` (new).
- **Dependencies:** ENC-1236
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
