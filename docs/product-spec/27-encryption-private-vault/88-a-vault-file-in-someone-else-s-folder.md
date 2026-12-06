# 27.88 A vault file in someone else's folder

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/platform-files/index.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

People put a vault file in a folder service they already pay for. These entries say what the file looks like there and what the service can learn.

### ENC-870 The vault file is opaque to the folder service

- **Parent / sub-features:** children ENC-871 (file), ENC-875 (service), ENC-879 (limits)
- **What it does:** The vault file in another service's folder is the encrypted payload and a small plain header, and nothing in it names an item.
- **Rules and edge cases:**
  - 1. The file is the vault payload under the vault key, per the envelope rules (ENC-560).
  - 2. The header carries a format version and a random vault id, and no name, address, or workspace name.
  - 3. A test asserts that the file's plain header holds only the version and the id.
  - 4. Item names, folder names, and tags appear only inside the encrypted payload.
  - 5. The file size reveals roughly how much is stored, and the help says so.
  - 6. The product does not write a second index file beside it, since a second file is a second leak.
  - 7. The limits say that a folder service sees the file name, its size, and when it changes.
- **Data:** none new.
- **API and events:** none.
- **UI:** The export screen's file name.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-560, ENC-560, ENC-872.
- **Acceptance:**
  - [ ] The file is the encrypted payload.
  - [ ] The header holds two fields.
  - [ ] The header test exists.
  - [ ] Names stay inside.
  - [ ] The size point is in the help.
  - [ ] No second index file.
  - [ ] The file name limit is stated.
- **Test plan:** a header test, a scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a file module exists and no folder service is wired to it: `packages/core/src/platform-files/index.ts` re-exports `files`, and `folder|drive|dropbox|onedrive` appears in no file under `packages/core/src/platform-files/`. What a folder service would see is therefore not defined anywhere.
- **Arabic and RTL:** The help text is Arabic.

### ENC-871 A file name that names nothing

- **Parent / sub-features:** parent ENC-870
- **What it does:** The default file name is a random string with the product's extension, and a person can rename it to anything.
- **Rules and edge cases:**
  - 1. The default name is a random string of twelve characters and the product's extension.
  - 2. The name is not derived from the workspace or the person, so it cannot be guessed from a name.
  - 3. A person can rename the file in the folder service, and the vault finds it by its content and not its name.
  - 4. A test asserts that a renamed file is still found.
  - 5. The export screen suggests keeping the extension, since it is how a person recognizes the file.
  - 6. The product does not offer a name that includes the workspace name, and the help says why.
  - 7. The limits say that a person's own rename can reveal the file's purpose, and the choice is theirs.
- **Data:** none new.
- **API and events:** none.
- **UI:** The suggested name.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-560, ENC-560.
- **Acceptance:**
  - [ ] A random name is suggested.
  - [ ] The name derives from nothing.
  - [ ] A rename is tolerated.
  - [ ] The rename test exists.
  - [ ] The extension is suggested.
  - [ ] No workspace name is offered.
  - [ ] The rename limit is stated.
- **Test plan:** a name test, a rename test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/folder-copy.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no file name is chosen for an exported vault file. Names are used as they are to build page paths (`packages/core/src/vault/paths.ts:85`).
- **Arabic and RTL:** The suggested name is Latin and the help is Arabic.

### ENC-872 Finding the vault file in a folder

- **Parent / sub-features:** parent ENC-870
- **What it does:** The vault finds its file by the vault id in the header and refuses a file whose id belongs to another vault.
- **Rules and edge cases:**
  - 1. The app scans the chosen folder for files with the product's extension and reads only their headers.
  - 2. A file whose header id matches the vault is offered as that vault.
  - 3. A file with another vault's id is listed as a different vault and needs its own key.
  - 4. A test asserts that another vault's file is not opened with this vault's key.
  - 5. A file with no readable header is listed as unreadable and not deleted.
  - 6. The scan reads no payload, so it works before any key is entered.
  - 7. The limits say that the scan reads headers of every matching file, and the help says so before the first scan.
- **Data:** none new.
- **API and events:** none.
- **UI:** The folder picker and the file list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-871, ENC-560.
- **Acceptance:**
  - [ ] The scan reads headers only.
  - [ ] A matching id is offered.
  - [ ] Another id is listed separately.
  - [ ] The id test exists.
  - [ ] Unreadable files are kept.
  - [ ] The scan needs no key.
  - [ ] The header read limit is stated.
- **Test plan:** a scan test, an id test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/folder-copy.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing looks for a vault file in a folder. The nearest piece is the `files` module (`packages/core/src/platform-files/index.ts`), which handles files and knows no folder.
- **Arabic and RTL:** The list is Arabic.

### ENC-873 Two devices writing the same file

- **Parent / sub-features:** parent ENC-870
- **What it does:** Two devices that sync through a folder service can overwrite each other, and the vault keeps a version check and reports a conflict instead of losing the older write.
- **Rules and edge cases:**
  - 1. The payload carries a version counter and the id of the device that wrote it.
  - 2. A write checks the file's version before saving, and a changed version stops the write.
  - 3. A stopped write reports a conflict and offers to keep both, with the other version saved beside it under a stated suffix.
  - 4. A test asserts that a conflicting write does not overwrite the newer file.
  - 5. The conflict view shows both versions' item counts and times, since a merge is not attempted.
  - 6. The product does not merge automatically, since a wrong merge on encrypted items is silent.
  - 7. The limits say that a folder service can sync a file after a device checked it, and the version check narrows the window and cannot close it.
- **Data:** the version counter and the writer id.
- **API and events:** the vault conflict event.
- **UI:** The conflict view.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-560, ENC-550.
- **Acceptance:**
  - [ ] The version and writer are recorded.
  - [ ] A changed version stops the write.
  - [ ] Both versions can be kept.
  - [ ] The conflict test exists.
  - [ ] The view shows counts and times.
  - [ ] No automatic merge.
  - [ ] The window limit is stated.
- **Test plan:** a conflict test, a keep both test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/folder-copy.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no two-device write case, because nothing writes a vault file to a folder.
- **Arabic and RTL:** The view is Arabic.

### ENC-874 A folder service that keeps versions

- **Parent / sub-features:** parent ENC-870
- **What it does:** The help says that a folder service may keep old versions of the file, and that an old version is an old key state.
- **Rules and edge cases:**
  - 1. The help names the possibility in one sentence and does not promise to reach those versions.
  - 2. An old version is decryptable only with the key that was current then, so a rotated key makes it unreadable (ENC-600).
  - 3. The product offers no action to delete old versions in the service.
  - 4. A test asserts that the help mentions old versions.
  - 5. The key rotation entry's help points at the same sentence, so a person rotating a key knows why.
  - 6. The product does not warn per rotation, since the sentence is standing.
  - 7. The limits say that a rotated key leaves old versions behind that the old key still opens, and destroying that key is the only remedy.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help sentence.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-600, ENC-560.
- **Acceptance:**
  - [ ] The sentence exists.
  - [ ] Old versions need the old key.
  - [ ] No delete action is offered.
  - [ ] The sentence test exists.
  - [ ] The rotation help points at it.
  - [ ] No per rotation warning.
  - [ ] The old key limit is stated.
- **Test plan:** a copy review, a help render test, a rotation test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/folder-copy.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no version handling for a folder service. The nearest piece is `packages/core/src/platform-storage/tabs-and-versions.ts`, which evicts versions locally.
- **Arabic and RTL:** The sentence is Arabic.

### ENC-875 What the folder service can learn

- **Parent / sub-features:** parent ENC-870
- **What it does:** A short list states what the service sees, so a person picks a service knowingly.
- **Rules and edge cases:**
  - 1. The list names the file name, the file size, the times of change, the account that owns the folder, and the devices that reach it.
  - 2. The list says that item names, item text, and folder names are not visible.
  - 3. The list says that the service's own logs and retention are outside the product's control.
  - 4. A test asserts that the list has all five visible facts.
  - 5. The list appears in the help and in the folder setup screen.
  - 6. The list does not claim that the service cannot correlate the file with the person, since the folder's owner is the person.
  - 7. The limits say that the service knows who stores the file, and the product cannot hide that.
- **Data:** none.
- **API and events:** none.
- **UI:** The list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-871, ENC-873.
- **Acceptance:**
  - [ ] Five visible facts are listed.
  - [ ] The hidden facts are listed.
  - [ ] The service's own logs are named.
  - [ ] The list test exists.
  - [ ] The list appears in two places.
  - [ ] No correlation claim.
  - [ ] The owner limit is stated.
- **Test plan:** a list test, a copy review, a render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/folder-copy.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no statement of what a folder service can learn, because no file leaves the app.
- **Arabic and RTL:** The list is Arabic.

### ENC-876 A folder that becomes public

- **Parent / sub-features:** parent ENC-870
- **What it does:** If a person makes the folder public in the service, the file is downloadable, and the payload's encryption is what stands between a stranger and the items.
- **Rules and edge cases:**
  - 1. The product cannot see the service's sharing state and does not claim to.
  - 2. The payload stays encrypted under the vault key, so a stranger with the file has ciphertext.
  - 3. The vault key's own protection decides whether the file is openable, and a key derived from a passphrase with the stated iterations makes guessing costly (ENC-565).
  - 4. A test asserts that a downloaded file cannot be read without the key.
  - 5. The help says that a public folder is a public copy of the ciphertext.
  - 6. The product suggests a private folder at setup and does not check the choice.
  - 7. The limits say that a weak passphrase plus a public folder is a real risk, and the passphrase rule is the defense (ENC-566).
- **Data:** none new.
- **API and events:** none.
- **UI:** The setup suggestion.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-565, ENC-566.
- **Acceptance:**
  - [ ] No claim about sharing state.
  - [ ] The payload stays encrypted.
  - [ ] The key protection is named.
  - [ ] The download test exists.
  - [ ] The help sentence exists.
  - [ ] A private folder is suggested.
  - [ ] The weak passphrase limit is stated.
- **Test plan:** a download test, a copy review, a setup test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/folder-copy.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no public-folder case. The previous line cited the sync crypto module and its PBKDF2 parameters, which describe how a payload is encrypted rather than what a folder can see.
- **Arabic and RTL:** The suggestion is Arabic.

### ENC-877 A folder that is deleted

- **Parent / sub-features:** parent ENC-870
- **What it does:** A deleted folder or file leaves the vault without its folder copy, and the product reports it and keeps the local vault.
- **Rules and edge cases:**
  - 1. A missing file is reported once, with the last time the vault saw it.
  - 2. The local vault is not touched, since the folder copy is one copy.
  - 3. The product offers to write a new file to the same folder or another one.
  - 4. A test asserts that a missing file leaves the local vault readable.
  - 5. A folder that is deleted and recreated needs the file written again, and the setup screen says so.
  - 6. The report does not treat a temporary sync outage as a deletion, since one failed read is not a missing file; the report needs two reads an hour apart.
  - 7. The limits say that the folder copy can vanish without warning, and the local vault plus a printed key are the real backups.
- **Data:** the last seen time.
- **API and events:** the folder copy missing event.
- **UI:** The report.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-860, ENC-873.
- **Acceptance:**
  - [ ] One report with the last seen time.
  - [ ] The local vault is untouched.
  - [ ] A new write is offered.
  - [ ] The missing file test exists.
  - [ ] The recreate case is explained.
  - [ ] Two reads an hour apart are needed.
  - [ ] The vanishing copy limit is stated.
- **Test plan:** a missing file test, a report test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/folder-copy.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no folder deletion case, because no folder is used.
- **Arabic and RTL:** The report is Arabic.

### ENC-878 A second folder as a copy

- **Parent / sub-features:** parent ENC-870
- **What it does:** A person can point the vault at a second folder, and the vault writes the same file to both and reads from whichever answers.
- **Rules and edge cases:**
  - 1. The second folder is a copy and not a second vault, so both files carry the same vault id and version.
  - 2. A write goes to both folders, and a failure on one is reported and does not stop the other.
  - 3. A read prefers the higher version, and equal versions read from the first folder.
  - 4. A test asserts that a write reaches both folders.
  - 5. The two folders can be in different services, and the visible facts list applies to each (ENC-875).
  - 6. Removing a folder stops its writes and does not delete its file.
  - 7. The limits say that two copies are two chances for one to be stale, and the version check is the guard.
- **Data:** the folder list.
- **API and events:** none.
- **UI:** The folder list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-873, ENC-875.
- **Acceptance:**
  - [ ] Both files share the vault id.
  - [ ] A write reaches both.
  - [ ] The higher version is read.
  - [ ] The write test exists.
  - [ ] Different services are allowed.
  - [ ] Removal keeps the file.
  - [ ] The stale copy limit is stated.
- **Test plan:** a write test, a read test, a removal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/folder-copy.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no second folder as a copy.
- **Arabic and RTL:** The folder list is Arabic.

### ENC-879 What a folder copy cannot promise

- **Parent / sub-features:** parent ENC-870
- **What it does:** The limits are stated, because a folder service feels like a backup.
- **Rules and edge cases:**
  - 1. It cannot hide the file's existence, size, or change times from the service.
  - 2. It cannot reach the service's old versions, logs, or retention.
  - 3. It cannot stop a service from syncing a stale file over a newer one, and the version check narrows the window.
  - 4. It cannot see whether the folder is shared publicly.
  - 5. It cannot restore a key that was lost, since the file holds ciphertext and not the key.
  - 6. It cannot promise that a deleted file comes back, and a second folder plus a printed key are the real backups.
  - 7. Nothing here weakens a permission check, and a conflict between convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the folder help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-870, ENC-877, ENC-878.
- **Acceptance:**
  - [ ] The service visibility limit is stated.
  - [ ] The old versions limit is stated.
  - [ ] The sync race limit is stated.
  - [ ] The sharing limit is stated.
  - [ ] The key restore limit is stated.
  - [ ] The deletion limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for a folder copy.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
