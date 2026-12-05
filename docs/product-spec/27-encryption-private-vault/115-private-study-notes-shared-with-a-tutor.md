# 27.115 Private study notes shared with a tutor

**Status:** reachable - `packages/core/src/private-vault/key-ring.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

A learner may keep private notes and show some to a tutor. These entries say how a note moves from private to shared.

### ENC-1116 A note starts private and is shared by copy of the key

- **Parent / sub-features:** children ENC-1117, ENC-1118, ENC-1119, ENC-1123
- **What it does:** A private note is encrypted with its own key, and sharing wraps that key to the tutor and nobody else.
- **Rules and edge cases:**
  - 1. Each note has its own key so one share does not open another note.
  - 2. The wrap is made on the learner's device.
  - 3. A test asserts that the server cannot read a shared note.
  - 4. The tutor sees the note as read only unless the learner allows edits.
  - 5. The learner sees who holds a wrap.
  - 6. Ending a share removes the tutor's wrap and rotates the key if the learner asks.
  - 7. The limits say that a tutor who read a note keeps what they read.
- **Data:** a wrap per recipient.
- **API and events:** note shared event with ids only.
- **UI:** The share button.
- **Repo placement:** `packages/core/src/vault/notes-share.ts` (new).
- **Dependencies:** ENC-560, ENC-1117, ENC-1118, ENC-1119, ENC-1123
- **Acceptance:**
  - [ ] Each note has a key.
  - [ ] Wraps are made on device.
  - [ ] The server test exists.
  - [ ] Shares are read only by default.
  - [ ] Holders are listed.
  - [ ] Ending removes the wrap.
  - [ ] The keep limit is stated.
- **Test plan:** a wrap test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` defines `DEFAULT_PBKDF2_ITERATIONS = 210_000` (line 19) and AES-256-GCM (lines 13, 27, 40), and nothing else here exists. No key-wrapping helper exists by name (a grep for wrapKey, wrappedKey and keyWrap returns nothing); the only wrapped-key type in the tree is `WrappedSlot` at `packages/core/src/private-vault/key-ring.ts:24`.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1117 Sharing part of a note

- **Parent / sub-features:** parent ENC-1116
- **What it does:** A learner can share one section and the rest stays under a different key.
- **Rules and edge cases:**
  - 1. A note with a shared section is stored as two encrypted parts.
  - 2. The shared part has its own key.
  - 3. A test asserts that the tutor's key does not open the private part.
  - 4. Moving text between parts re encrypts it under the new key.
  - 5. The screen marks which parts are shared.
  - 6. The limits say that a mark can be missed.
- **Data:** a part key per section.
- **API and events:** section shared event.
- **UI:** The section mark.
- **Repo placement:** `packages/core/src/vault/notes-share.ts` (new).
- **Dependencies:** ENC-1116
- **Acceptance:**
  - [ ] Parts have their own keys.
  - [ ] The tutor key opens one part.
  - [ ] The test exists.
  - [ ] Moves re encrypt.
  - [ ] Marks are shown.
  - [ ] The missed mark limit is stated.
- **Test plan:** a part test, a move test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no section-level key.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1118 A tutor who leaves

- **Parent / sub-features:** parent ENC-1116
- **What it does:** When a tutor leaves, their wraps are removed and the learner is told which notes they held.
- **Rules and edge cases:**
  - 1. The group removal ends every wrap held by that tutor.
  - 2. The learner sees a list of notes they held.
  - 3. A test asserts that the tutor's device cannot open a note after removal sync.
  - 4. A key rotation is offered for each note.
  - 5. An offline tutor device keeps the key until it syncs.
  - 6. The limits say that an offline device can read for a while.
- **Data:** none new.
- **API and events:** tutor wraps removed event.
- **UI:** The list.
- **Repo placement:** `packages/core/src/vault/notes-share.ts` (new).
- **Dependencies:** ENC-1116, ENC-1117
- **Acceptance:**
  - [ ] Wraps end on removal.
  - [ ] The list is shown.
  - [ ] The test exists.
  - [ ] Rotation is offered.
  - [ ] Offline devices are noted.
  - [ ] The offline limit is stated.
- **Test plan:** a removal test, an offline test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no wrap removal when a tutor leaves.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1119 Comments by the tutor

- **Parent / sub-features:** parent ENC-1116
- **What it does:** A tutor's comment on a shared note is encrypted to the learner and the tutor.
- **Rules and edge cases:**
  - 1. A comment has its own nonce and is signed by the tutor's key.
  - 2. A comment is visible to the learner and to the tutor.
  - 3. A test asserts that other tutors cannot read it.
  - 4. A comment on a private part is refused.
  - 5. The learner can delete a comment from their copy and cannot delete the tutor's copy.
  - 6. The limits say that the tutor may keep a copy.
- **Data:** a signed encrypted comment.
- **API and events:** comment added event.
- **UI:** The comment thread.
- **Repo placement:** `packages/core/src/vault/notes-share.ts` (new).
- **Dependencies:** ENC-1116
- **Acceptance:**
  - [ ] Comments are signed.
  - [ ] Two readers exist.
  - [ ] The other tutor test exists.
  - [ ] Private parts are refused.
  - [ ] Deletion is per copy.
  - [ ] The copy limit is stated.
- **Test plan:** a signature test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no encrypted comments.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1120 A group of tutors

- **Parent / sub-features:** parent ENC-1116
- **What it does:** A note shared with a tutor group is wrapped to each current member and changes with the group.
- **Rules and edge cases:**
  - 1. A wrap is made per member and not for the group.
  - 2. A new member gets a wrap only when the learner approves.
  - 3. A test asserts that a new member cannot read a note until approved.
  - 4. A removed member's wrap is deleted.
  - 5. A group with over 20 members, our number, needs a second confirm to share.
  - 6. The limits say that a group can grow without the learner noticing if approvals are left on.
- **Data:** a member wrap list.
- **API and events:** member approved event.
- **UI:** The approval list.
- **Repo placement:** `packages/core/src/vault/notes-share.ts` (new).
- **Dependencies:** ENC-1116, PRM-1030
- **Acceptance:**
  - [ ] Wraps are per member.
  - [ ] New members need approval.
  - [ ] The test exists.
  - [ ] Removed wraps are deleted.
  - [ ] Big groups need a confirm.
  - [ ] The notice limit is stated.
- **Test plan:** an approval test, a size test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no group wrap.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1121 Exporting notes for a teacher

- **Parent / sub-features:** parent ENC-1116
- **What it does:** A learner can export chosen notes as a file for a teacher outside the product.
- **Rules and edge cases:**
  - 1. An export is plain text or a PDF the learner picks.
  - 2. The export names the notes in a confirm step.
  - 3. A test asserts that no unchosen note is included.
  - 4. The file carries a note that it is outside the vault.
  - 5. An export is logged with a count only.
  - 6. The limits say that a file has no key and no control.
- **Data:** none.
- **API and events:** notes exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/vault/notes-share.ts` (new).
- **Dependencies:** ENC-1116
- **Acceptance:**
  - [ ] The format is chosen.
  - [ ] A confirm names notes.
  - [ ] The test exists.
  - [ ] A note is in the file.
  - [ ] The log has a count.
  - [ ] The control limit is stated.
- **Test plan:** an export test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` note export exists (`packages/core/src/vault/export.ts`, `buildVaultArchive` line 130); an export chosen for a teacher does not.
- **Arabic and RTL:** The file supports Arabic text and right to left layout.

### ENC-1122 Study notes and the assistant

- **Parent / sub-features:** parent ENC-1116
- **What it does:** A private note is never read by a study assistant unless the learner picks it for one request.
- **Rules and edge cases:**
  - 1. The assistant rules in the vault apply to notes.
  - 2. A pick covers one request.
  - 3. A test asserts that unpicked notes are absent from the assistant context.
  - 4. A picked note is sent only after the sheet shows where it goes.
  - 5. The tutor's shared notes are not picked on the tutor's behalf.
  - 6. The limits say that a sent note has left the device.
- **Data:** none.
- **API and events:** none.
- **UI:** The pick sheet.
- **Repo placement:** `packages/core/src/vault/notes-share.ts` (new).
- **Dependencies:** ENC-1116, ENC-1117
- **Acceptance:**
  - [ ] Vault rules apply.
  - [ ] A pick is single use.
  - [ ] The test exists.
  - [ ] The sheet shows the destination.
  - [ ] Tutor notes are not picked for others.
  - [ ] The leave limit is stated.
- **Test plan:** a pick test, a tutor test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no assistant path into vault content.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1123 What this cannot promise

- **Parent / sub-features:** parent ENC-1116
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A share cannot make a tutor forget a note.
  - 2. A share cannot stop a screenshot.
  - 3. A share cannot reach an offline device in time.
  - 4. A share cannot hide that a note exists from a holder.
  - 5. A share cannot protect a file once exported.
  - 6. A share cannot judge a tutor.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/notes-share.ts` (new).
- **Dependencies:** ENC-1116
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
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
