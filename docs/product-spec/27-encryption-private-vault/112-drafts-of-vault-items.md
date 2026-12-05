# 27.112 Drafts of vault items

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A draft is written before it is saved, and it can hold a secret. These entries say where drafts live and when they go.

### ENC-1092 A draft is encrypted from the first key

- **Parent / sub-features:** children ENC-1093, ENC-1094, ENC-1095, ENC-1099
- **What it does:** A draft of a vault item is encrypted under the item key as it is typed and never exists in plain form on disk.
- **Rules and edge cases:**
  - 1. The draft is saved at most every 2 seconds, our number.
  - 2. Each save is an encrypted blob with a new nonce.
  - 3. A test asserts that no plain draft text reaches disk or the log.
  - 4. A new item has its key made at the start of the draft.
  - 5. The draft is removed when the item is saved or discarded.
  - 6. A crash keeps the last encrypted draft.
  - 7. The limits say that memory holds plain text while typing.
- **Data:** an encrypted draft blob.
- **API and events:** draft saved event with no content.
- **UI:** The draft indicator.
- **Repo placement:** `packages/core/src/vault/drafts.ts` (new).
- **Dependencies:** ENC-560, ENC-1093, ENC-1094, ENC-1095, ENC-1099
- **Acceptance:**
  - [ ] Saves are encrypted.
  - [ ] Nonces are new.
  - [ ] The disk test exists.
  - [ ] Keys start with the draft.
  - [ ] Saved items remove drafts.
  - [ ] Crashes keep the last draft.
  - [ ] The memory limit is stated.
- **Test plan:** a disk test, a crash test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` defines `DEFAULT_PBKDF2_ITERATIONS = 210_000` (line 19) and AES-256-GCM (lines 13, 27, 40), and nothing else here exists. The only draft storage in the tree is for forms and it is plaintext: `formDrafts.answers` JSON at `packages/db/src/schema.ts:4199`.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1093 A draft that outlives the lock

- **Parent / sub-features:** parent ENC-1092
- **What it does:** A draft stays across a lock and asks for the unlock to resume.
- **Rules and edge cases:**
  - 1. Lock saves a last encrypted draft before the key clears.
  - 2. The draft list shows a fixed label and a time and no text.
  - 3. A test asserts that the draft list has no title.
  - 4. Resuming needs the unlock.
  - 5. A draft older than 30 days, our number, is removed with a note.
  - 6. The limits say that an unlocked draft is as open as an item.
- **Data:** the draft time.
- **API and events:** draft resumed event.
- **UI:** The draft list.
- **Repo placement:** `packages/core/src/vault/drafts.ts` (new).
- **Dependencies:** ENC-1092
- **Acceptance:**
  - [ ] Lock saves a draft.
  - [ ] The list shows labels.
  - [ ] The title test exists.
  - [ ] Resume needs unlock.
  - [ ] Old drafts are removed.
  - [ ] The open limit is stated.
- **Test plan:** a lock test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no vault draft to survive a lock.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1094 Drafts on several devices

- **Parent / sub-features:** parent ENC-1092
- **What it does:** A draft is local to the device unless the person sends it, and a sent draft is encrypted to their devices.
- **Rules and edge cases:**
  - 1. The default is local only.
  - 2. A sent draft is wrapped to the person's other devices.
  - 3. A test asserts that the server cannot read a sent draft.
  - 4. The newest save wins with a note, and an older save is kept as a version.
  - 5. A draft on a lost device is removed by the remote wipe option.
  - 6. The limits say that two devices can edit the same draft and cause a note.
- **Data:** a wrap per device.
- **API and events:** draft sent event.
- **UI:** The send to devices option.
- **Repo placement:** `packages/core/src/vault/drafts.ts` (new).
- **Dependencies:** ENC-1092
- **Acceptance:**
  - [ ] Drafts are local by default.
  - [ ] Sent drafts are wrapped.
  - [ ] The server test exists.
  - [ ] Conflicts keep versions.
  - [ ] Wipe removes drafts.
  - [ ] The edit limit is stated.
- **Test plan:** a wrap test, a conflict test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no draft sync.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1095 Pasting into a draft

- **Parent / sub-features:** parent ENC-1092
- **What it does:** A paste into a secret field strips formatting and does not keep the clipboard in the app's history.
- **Rules and edge cases:**
  - 1. A paste adds plain text only.
  - 2. The app does not keep a paste history.
  - 3. A test asserts that no paste history exists.
  - 4. A paste from a vault copy clears the clipboard if it still holds the value.
  - 5. A very large paste over 1 MB, our number, is refused with a stated reason.
  - 6. The limits say that a paste manager outside the app can keep the value.
- **Data:** none.
- **API and events:** paste refused event.
- **UI:** The paste notice.
- **Repo placement:** `packages/core/src/vault/drafts.ts` (new).
- **Dependencies:** ENC-1092
- **Acceptance:**
  - [ ] Pastes are plain.
  - [ ] No history exists.
  - [ ] The test exists.
  - [ ] The clipboard is cleared.
  - [ ] The cap is 1 MB.
  - [ ] The manager limit is stated.
- **Test plan:** a paste test, a size test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no paste handling for a secret field.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1096 Autosave and undo

- **Parent / sub-features:** parent ENC-1092
- **What it does:** The undo stack lives in memory and is dropped at lock.
- **Rules and edge cases:**
  - 1. The stack holds at most 100 steps, our number.
  - 2. A lock drops the stack.
  - 3. A test asserts that undo has nothing after a lock.
  - 4. The stack is never written to disk.
  - 5. A crash drops the stack and keeps the encrypted draft.
  - 6. The limits say that undo after a lock is not possible.
- **Data:** none.
- **API and events:** none.
- **UI:** The undo control.
- **Repo placement:** `packages/core/src/vault/drafts.ts` (new).
- **Dependencies:** ENC-1092
- **Acceptance:**
  - [ ] The cap is 100.
  - [ ] Lock drops the stack.
  - [ ] The test exists.
  - [ ] Nothing is written.
  - [ ] Crashes keep the draft.
  - [ ] The limit is stated.
- **Test plan:** an undo test, a disk test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no undo stack for vault content; nothing in `packages/core/src/vault/` or `apps/web/src/lib/private-vault-controller.ts` keeps one.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1097 Discarding a draft

- **Parent / sub-features:** parent ENC-1092
- **What it does:** Discarding destroys the draft ciphertext and the new key if the item was never saved.
- **Rules and edge cases:**
  - 1. Discard asks for confirmation if the draft has over 20 characters, our number.
  - 2. A discard removes the blob and the key.
  - 3. A test asserts that no blob remains after discard.
  - 4. An empty draft discards without a question.
  - 5. The discard cannot be undone.
  - 6. The limits say that the device storage may keep traces of deleted data.
- **Data:** none.
- **API and events:** draft discarded event.
- **UI:** The discard dialog.
- **Repo placement:** `packages/core/src/vault/drafts.ts` (new).
- **Dependencies:** ENC-1092
- **Acceptance:**
  - [ ] Confirmation has a threshold.
  - [ ] Blob and key are removed.
  - [ ] The test exists.
  - [ ] Empty drafts skip the ask.
  - [ ] Discard is final.
  - [ ] The trace limit is stated.
- **Test plan:** a discard test, a threshold test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no draft to discard and no draft key.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1098 Drafts and the assistant

- **Parent / sub-features:** parent ENC-1092
- **What it does:** A draft is never read by the assistant, even if the person picked the saved item earlier.
- **Rules and edge cases:**
  - 1. The assistant sees only saved items that were picked.
  - 2. A draft is excluded until it is saved.
  - 3. A test asserts that a draft is not in any pick list.
  - 4. The pick sheet says that drafts are not sent.
  - 5. A saved item that becomes a draft again leaves the pick.
  - 6. The limits say that a person can paste a draft into a prompt.
- **Data:** none.
- **API and events:** none.
- **UI:** The pick sheet.
- **Repo placement:** `packages/core/src/vault/drafts.ts` (new).
- **Dependencies:** ENC-1092, ENC-1093
- **Acceptance:**
  - [ ] Only saved items can be picked.
  - [ ] Drafts are excluded.
  - [ ] The test exists.
  - [ ] The sheet says so.
  - [ ] Edits end the pick.
  - [ ] The paste limit is stated.
- **Test plan:** a pick test, a draft test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no assistant read path for vault content at all, so a draft is not the gap.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1099 What this cannot promise

- **Parent / sub-features:** parent ENC-1092
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A draft cannot hide text from memory while typing.
  - 2. A draft cannot prevent a keylogger.
  - 3. A draft cannot remove storage traces.
  - 4. A draft cannot merge two devices without a note.
  - 5. A draft cannot be undone after a lock.
  - 6. A draft cannot protect a pasted value elsewhere.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/drafts.ts` (new).
- **Dependencies:** ENC-1092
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
