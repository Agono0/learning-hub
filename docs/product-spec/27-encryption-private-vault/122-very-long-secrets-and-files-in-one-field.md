# 27.122 Very long secrets and files in one field

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A long text such as a key file or a seed phrase list needs care. These entries say how long values are stored and shown.

### ENC-1172 A long value is chunked and encrypted

- **Parent / sub-features:** children ENC-1173, ENC-1174, ENC-1175, ENC-1179
- **What it does:** A value over 64 KB is split into chunks, each encrypted with its own nonce, and joined only in memory.
- **Rules and edge cases:**
  - 1. The chunk size is 64 KB, our number.
  - 2. A chunk index and a total are part of the authenticated data.
  - 3. A test asserts that a missing or swapped chunk fails to decrypt.
  - 4. The joined value is kept only while shown.
  - 5. A value over 8 MB is refused in a text field and offered as a file.
  - 6. The first chunk holds no title or label.
  - 7. The limits say that the number of chunks shows the size.
- **Data:** chunk blobs.
- **API and events:** long value saved event.
- **UI:** The field.
- **Repo placement:** `packages/core/src/vault/large-secrets.ts` (new).
- **Dependencies:** ENC-560, ENC-1173, ENC-1174, ENC-1175, ENC-1179
- **Acceptance:**
  - [ ] Chunks are 64 KB.
  - [ ] Index and total are authenticated.
  - [ ] The swap test exists.
  - [ ] Joined values are short lived.
  - [ ] The text cap is 8 MB.
  - [ ] The first chunk holds no label.
  - [ ] The size limit is stated.
- **Test plan:** a chunk test, a swap test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` defines `DEFAULT_PBKDF2_ITERATIONS = 210_000` (line 19) and AES-256-GCM (lines 13, 27, 40), and nothing else here exists. Chunking in the tree belongs to other content: base64 upload chunks at `apps/web/src/server/storage.ts:48` and theory bodies chunked to a section limit at `packages/core/src/curriculum/lhcf/bundle.ts:35`. `packages/core/src/vault/large-secrets.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1173 Showing a long value

- **Parent / sub-features:** parent ENC-1172
- **What it does:** A long value is shown in pages and masked by default.
- **Rules and edge cases:**
  - 1. The first screen shows the mask and the length class, such as long.
  - 2. A reveal shows one page at a time.
  - 3. A test asserts that no page is built before the reveal.
  - 4. Search inside the value is local and clears at lock.
  - 5. A copy copies one page and says so.
  - 6. The limits say that a person can scroll while others watch.
- **Data:** none.
- **API and events:** long reveal event.
- **UI:** The pager.
- **Repo placement:** `packages/core/src/vault/large-secrets.ts` (new).
- **Dependencies:** ENC-1172
- **Acceptance:**
  - [ ] The first screen is masked.
  - [ ] Pages are one at a time.
  - [ ] The build test exists.
  - [ ] Search is local.
  - [ ] A copy says one page.
  - [ ] The watcher limit is stated.
- **Test plan:** a page test, a search test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no function, no caller and no screen shows a long value in pages or masks it. Reveal exists for a single value (`packages/core/src/private-vault/reveal.ts:19`); mask does not (`packages/core/src/vault/mask.ts` is absent).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1174 A list of short secrets

- **Parent / sub-features:** parent ENC-1172
- **What it does:** A list of words or codes is stored as separate values in one item so each can be revealed alone.
- **Rules and edge cases:**
  - 1. Each entry is its own field with its own mask.
  - 2. The order is part of the item.
  - 3. A test asserts that revealing one entry shows no other.
  - 4. An entry can be marked used and keeps its value.
  - 5. A used entry shows a mark and no value change.
  - 6. The limits say that a list is as sensitive as its union.
- **Data:** a list of fields.
- **API and events:** entry revealed event.
- **UI:** The list view.
- **Repo placement:** `packages/core/src/vault/large-secrets.ts` (new).
- **Dependencies:** ENC-1172, ENC-1173
- **Acceptance:**
  - [ ] Each entry has a mask.
  - [ ] Order is stored.
  - [ ] The test exists.
  - [ ] Used marks exist.
  - [ ] Values do not change.
  - [ ] The union limit is stated.
- **Test plan:** a reveal test, a used test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no item holds separate revealable values, so there is no function, caller or screen for it.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1175 Pasting a long value

- **Parent / sub-features:** parent ENC-1172
- **What it does:** A paste over 1 MB asks for confirmation and runs off the main thread.
- **Rules and edge cases:**
  - 1. The ask shows the size.
  - 2. The work happens without freezing the screen.
  - 3. A test asserts that the screen stays responsive during a large paste.
  - 4. A cancel leaves the field unchanged.
  - 5. The pasted value is not kept in the clipboard history of the app.
  - 6. The limits say that a clipboard manager may keep it.
- **Data:** none.
- **API and events:** large paste event.
- **UI:** The confirm.
- **Repo placement:** `packages/core/src/vault/large-secrets.ts` (new).
- **Dependencies:** ENC-1172
- **Acceptance:**
  - [ ] The ask shows size.
  - [ ] The screen stays responsive.
  - [ ] The test exists.
  - [ ] Cancel is clean.
  - [ ] No app history is kept.
  - [ ] The manager limit is stated.
- **Test plan:** a paste test, a cancel test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no paste path for vault content. The 1 MB refusal in file 112 has no code behind it either.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1176 Syncing a long value

- **Parent / sub-features:** parent ENC-1172
- **What it does:** A long value syncs as chunks, and only changed chunks are sent.
- **Rules and edge cases:**
  - 1. Each chunk has a hash of its ciphertext.
  - 2. A changed chunk is replaced and the rest stay.
  - 3. A test asserts that an edit to one chunk sends one chunk.
  - 4. A broken connection resumes at the next chunk.
  - 5. The server sees chunk sizes and times.
  - 6. The limits say that sizes and times are visible.
- **Data:** a hash per chunk.
- **API and events:** chunk synced event.
- **UI:** The sync state.
- **Repo placement:** `packages/core/src/vault/large-secrets.ts` (new).
- **Dependencies:** ENC-1172
- **Acceptance:**
  - [ ] Hashes are per chunk.
  - [ ] Only changed chunks go.
  - [ ] The one chunk test exists.
  - [ ] Resumes work.
  - [ ] The server sees sizes.
  - [ ] The visible limit is stated.
- **Test plan:** a sync test, a resume test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no vault sync at all. Sync that exists is for pages (`packages/core/src/local-sync/protocol.ts`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1177 A long value and the assistant

- **Parent / sub-features:** parent ENC-1172
- **What it does:** A long value is never sent whole to an assistant, and a pick covers named parts only.
- **Rules and edge cases:**
  - 1. A pick of a long value asks which parts.
  - 2. A part is limited to 4,000 characters, our number.
  - 3. A test asserts that an unpicked part is not sent.
  - 4. The sheet shows the parts and the destination.
  - 5. A pick expires with the request.
  - 6. The limits say that a sent part has left the device.
- **Data:** none.
- **API and events:** none.
- **UI:** The pick sheet.
- **Repo placement:** `packages/core/src/vault/large-secrets.ts` (new).
- **Dependencies:** ENC-1172, ENC-1020
- **Acceptance:**
  - [ ] A pick names parts.
  - [ ] Parts are capped.
  - [ ] The test exists.
  - [ ] The sheet shows parts.
  - [ ] The pick expires.
  - [ ] The leave limit is stated.
- **Test plan:** a part test, a pick test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no assistant path into vault content. `apps/web/src/lib/private-vault-controller.ts` has no assistant reference.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1178 Deleting a long value

- **Parent / sub-features:** parent ENC-1172
- **What it does:** Deleting destroys every chunk and the chunk list.
- **Rules and edge cases:**
  - 1. Delete removes chunks on the device and asks the server to drop them.
  - 2. A partial delete is retried.
  - 3. A test asserts that no chunk remains after delete.
  - 4. The chunk list is dropped last.
  - 5. A restore from trash restores all chunks together.
  - 6. The limits say that storage may hold traces.
- **Data:** none.
- **API and events:** long value deleted event.
- **UI:** The delete dialog.
- **Repo placement:** `packages/core/src/vault/large-secrets.ts` (new).
- **Dependencies:** ENC-1172
- **Acceptance:**
  - [ ] Chunks are removed.
  - [ ] Partial deletes retry.
  - [ ] The test exists.
  - [ ] The list goes last.
  - [ ] Restores are whole.
  - [ ] The trace limit is stated.
- **Test plan:** a delete test, a retry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no chunk list to destroy.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1179 What this cannot promise

- **Parent / sub-features:** parent ENC-1172
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A chunked value cannot hide its size.
  - 2. A chunked value cannot be shown without a memory copy.
  - 3. A chunked value cannot stop a clipboard manager.
  - 4. A chunked value cannot recall a sent part.
  - 5. A chunked value cannot erase storage traces.
  - 6. A chunked value cannot protect a screen while shown.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/large-secrets.ts` (new).
- **Dependencies:** ENC-1172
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
