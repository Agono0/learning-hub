# 27.126 Overwriting and erasing on a device

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

Deleting a secret should leave as little behind as the platform allows. These entries say what is done and what is not.

### ENC-1204 Erasing a key is the main act

- **Parent / sub-features:** children ENC-1205, ENC-1206, ENC-1207, ENC-1211
- **What it does:** The vault treats destroying the item key as the real deletion, because the ciphertext is then unreadable. The order is already built in `packages/core/src/private-vault/shred.ts` and nothing in the product reaches it: the gap is the caller and the dialog, and that dialog is owed product work, not a module to create beside the existing one.
- **Rules and edge cases:**
  - 1. The key is overwritten in memory and its storage entry is removed.
  - 2. The ciphertext is deleted afterward.
  - 3. A test asserts that after key removal the item cannot be decrypted even if the ciphertext remains.
  - 4. Key removal comes first in the order.
  - 5. A crash between steps leaves the item undecryptable and the cleanup finishes at next start.
  - 6. The step order is fixed in code.
  - 7. The limits say that a copy of the key made earlier defeats this.
- **Data:** none new.
- **API and events:** item destroyed event.
- **UI:** The delete dialog.
- **Repo placement:** `packages/core/src/private-vault/shred.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-560, ENC-1205, ENC-1206, ENC-1207, ENC-1211
- **Acceptance:**
  - [ ] The key is destroyed first.
  - [ ] Ciphertext is deleted after.
  - [ ] The undecryptable test exists.
  - [ ] Crashes are cleaned at start.
  - [ ] The order is fixed.
  - [ ] The earlier copy limit is stated.
  - [ ] The dialog says what is erased.
- **Test plan:** a key test, a crash test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` built and unreachable: `runShred` (`packages/core/src/private-vault/shred.ts:59`) with `assertKeysFirst` (51) and `SHRED_CONFIRM_WORD` (49) already enforces key-first order. Only the test references them (`packages/core/tests/vault-shred.test.ts:24`, 52); nothing in the product reaches them. The gap is the caller and the dialog, owed product work alongside member removal and the vault epoch, not a module to add beside this one.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1205 Flash storage

- **Parent / sub-features:** parent ENC-1204
- **What it does:** The vault does not claim to overwrite data on flash storage because the platform can keep old blocks.
- **Rules and edge cases:**
  - 1. The vault does not write random bytes over files and does not claim to.
  - 2. The screen says that deleting the key is the protection.
  - 3. A test asserts that the copy says no overwrite claim.
  - 4. The vault relies on file level encryption by the platform where present.
  - 5. A device with no storage encryption is noted in the status.
  - 6. The limits say that old blocks may remain until the platform reuses them.
- **Data:** none.
- **API and events:** none.
- **UI:** The status line.
- **Repo placement:** `packages/core/src/private-vault/shred.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1204
- **Acceptance:**
  - [ ] No overwrite claim is made.
  - [ ] Key deletion is the protection.
  - [ ] The copy test exists.
  - [ ] Platform encryption is relied on.
  - [ ] No encryption is noted.
  - [ ] The block limit is stated.
- **Test plan:** a copy test, a status test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no copy about flash storage anywhere, so no function, caller or screen for it.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1206 Erasing a whole vault

- **Parent / sub-features:** parent ENC-1204
- **What it does:** A person can erase the whole vault on a device, and the app removes keys first and then the files. The plan exists in `packages/core/src/private-vault/shred.ts` and only the test reaches it; the app path and the dialog are owed product work alongside member removal and the vault epoch.
- **Rules and edge cases:**
  - 1. The erase needs the passphrase or a confirm of the device unlock.
  - 2. Keys go first and then files and indexes.
  - 3. A test asserts that the vault cannot open after the first step.
  - 4. The server copy is untouched unless the person also chooses to delete it.
  - 5. A second step deletes the server copy after a wait of 7 days, our number.
  - 6. The limits say that other devices keep their copy.
- **Data:** none.
- **API and events:** vault erased event.
- **UI:** The erase dialog.
- **Repo placement:** `packages/core/src/private-vault/shred.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1204, ENC-1205
- **Acceptance:**
  - [ ] The erase needs a confirm.
  - [ ] Keys go first.
  - [ ] The test exists.
  - [ ] The server copy stays by default.
  - [ ] A second step has a wait.
  - [ ] The other devices limit is stated.
- **Test plan:** an erase test, a wait test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` built and unreachable: the plan and its scopes exist (`packages/core/src/private-vault/shred.ts:13`, 59). Only the test references them (`packages/core/tests/vault-shred.test.ts:52`); no route and no dialog mounts them. The gap is the caller and the dialog, owed product work alongside member removal and the vault epoch.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1207 Caches and indexes

- **Parent / sub-features:** parent ENC-1204
- **What it does:** Every cache and index derived from vault content is encrypted or cleared at lock.
- **Rules and edge cases:**
  - 1. The list of caches is kept in one place in the code.
  - 2. A new cache must be added to the list.
  - 3. A test asserts that every listed cache is cleared at lock.
  - 4. A test fails if a cache is created outside the list.
  - 5. A cache that cannot be encrypted is memory only.
  - 6. The limits say that a missed cache is a bug and the list is the audit surface.
- **Data:** a cache list.
- **API and events:** cache cleared event.
- **UI:** none.
- **Repo placement:** `packages/core/src/private-vault/shred.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1204
- **Acceptance:**
  - [ ] The list is in one place.
  - [ ] New caches join it.
  - [ ] The clear test exists.
  - [ ] The stray cache test exists.
  - [ ] Unencryptable caches are memory only.
  - [ ] The bug limit is stated.
- **Test plan:** a list test, a stray test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no cache or index is cleared at lock. The lock path (`apps/web/src/lib/private-vault-controller.ts:259`) sweeps no derived store.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1208 Logs and crash dumps

- **Parent / sub-features:** parent ENC-1204
- **What it does:** Logs and crash dumps are filtered so that no vault content or key bytes can enter them.
- **Rules and edge cases:**
  - 1. Log calls in vault code accept ids and codes only.
  - 2. A crash handler strips memory regions marked as secret.
  - 3. A test asserts that a crash dump has no marked region.
  - 4. A debug build still follows the rule.
  - 5. A log line is checked in tests for secret patterns.
  - 6. The limits say that a platform crash dump may include memory the app cannot mark.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/private-vault/shred.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1204, ENC-1020
- **Acceptance:**
  - [ ] Logs take ids only.
  - [ ] Secret regions are stripped.
  - [ ] The dump test exists.
  - [ ] Debug builds follow.
  - [ ] Log lines are scanned.
  - [ ] The platform dump limit is stated.
- **Test plan:** a log test, a dump test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` log redaction exists: `REDACTED_FIELDS` (`packages/core/src/vault/logs.ts:40`), `CRASH_REDACTION_RULES` (`packages/core/src/logging/scrub.ts:14`) and `redactCrashText` (42), exported through `packages/core/src/index.ts:201`. That covers field redaction and crash text; the entry adds the guarantee about key bytes and the proof that no path writes them.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1209 Trash for vault items

- **Parent / sub-features:** parent ENC-1204
- **What it does:** A deleted vault item stays encrypted in the trash for 30 days and is then erased by key.
- **Rules and edge cases:**
  - 1. The trash keeps the key wrapped in the trash record.
  - 2. A restore needs the vault open.
  - 3. A test asserts that after 30 days the key is gone.
  - 4. The person can empty the trash at once.
  - 5. Emptying shows the count and asks to confirm.
  - 6. The limits say that restore is only possible inside the period.
- **Data:** a trash record.
- **API and events:** trash emptied event.
- **UI:** The trash screen.
- **Repo placement:** `packages/core/src/private-vault/shred.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1204, PRM-1098
- **Acceptance:**
  - [ ] The trash keeps a wrapped key.
  - [ ] Restore needs the vault.
  - [ ] The 30 day test exists.
  - [ ] Emptying is possible.
  - [ ] A confirm shows the count.
  - [ ] The period limit is stated.
- **Test plan:** a trash test, an empty test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no vault trash and no 30-day window for one. Page trash exists for pages (`packages/db/src/repos/database-import-runs.ts:73`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1210 Proof of erasure

- **Parent / sub-features:** parent ENC-1204
- **What it does:** The vault can tell the person that an item's key was destroyed and cannot prove that no copy exists. The sentences exist in `packages/core/src/private-vault/shred.ts` and only the test reaches them; showing them needs the dialog, which is owed product work alongside member removal and the vault epoch.
- **Rules and edge cases:**
  - 1. The record says that the key was removed on this device at a time.
  - 2. The record does not claim removal elsewhere.
  - 3. A test asserts that the copy has no claim of global erasure.
  - 4. Other devices show their own record at their next sync.
  - 5. The record is kept as a short line.
  - 6. The limits say that nothing proves the absence of an earlier copy.
- **Data:** a short record.
- **API and events:** erasure recorded event.
- **UI:** The record line.
- **Repo placement:** `packages/core/src/private-vault/shred.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1204
- **Acceptance:**
  - [ ] The record names this device.
  - [ ] No global claim exists.
  - [ ] The test exists.
  - [ ] Other devices add records.
  - [ ] The line is short.
  - [ ] The absence limit is stated.
- **Test plan:** a record test, a copy test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` built and unreachable: `shredNotice` (`packages/core/src/private-vault/shred.ts:94`) returns the sentences per scope. Only the test references it (`packages/core/tests/vault-shred.test.ts:6`); nothing in the product shows them. The gap is the dialog that displays them, owed product work alongside member removal and the vault epoch.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1211 What this cannot promise

- **Parent / sub-features:** parent ENC-1204
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. Erasure cannot reach storage blocks the platform keeps.
  - 2. Erasure cannot reach other devices at once.
  - 3. Erasure cannot defeat an earlier copy of a key.
  - 4. Erasure cannot prove that no copy exists.
  - 5. Erasure cannot clean a platform crash dump.
  - 6. Erasure cannot be undone after the trash period.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/private-vault/shred.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1204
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
