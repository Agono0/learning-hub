# 27.4 The private vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 2 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/VaultActivity.tsx` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

The vault stores secrets the learner needs for study: exam portal logins, a school account, recovery codes, a card for a paid course, an identity number. It is a local store, encrypted per item, unlocked by the app lock secret. No vault exists in the repo today; `packages/core/src/focus-lock/pin.ts` provides the PIN record this folder builds on.

**Citation check, 2026-12-02, main d1fefbaea:** 1 ticked entry in this file cite a path that does not resolve. Each is flagged in place under its Baseline line with what was checked and what the code actually does; no claim is corrected or deleted and every acceptance box is untouched.

### ENC-030 Vault item model and kinds

- **Parent / sub-features:** children ENC-034 (fields per kind), ENC-032 (encryption), ENC-033 (search)
- **What it does:** A vault item has a kind, a title, a set of fields for that kind, an optional note and a creation time. The kinds are fixed, so a field can be validated and displayed without guessing.
- **Rules and edge cases:**
  - 1. Kinds: `login` (username, password, totp secret, url), `note` (free text up to 10,000 characters), `card` (number, expiry month and year, security code, holder), `identity` (id number, issuer, expiry), `recovery_codes` (a list of codes with a used flag).
  - 2. An item id is a UUIDv4 generated on the device; the id is not secret but is not exported in clear.
  - 3. The title is required, at most 120 characters, and is not encrypted (it is part of the index), while every field value is.
  - 4. A kind cannot be changed after creation; a person creates a new item and deletes the old one, so a password field can never become a card number field.
  - 5. An item has one optional `notes` field encrypted with the rest, capped at 10,000 characters.
  - 6. The item count per vault is capped at 2,000 (`proposal`) and the UI shows the count.
- **Data:** `vault_items(id, kind, title, fields_blob, notes_blob, created_at, updated_at, deleted_at)` with every `*_blob` column holding ciphertext, migration `077`.
- **API and events:** local only in release 1; the same shape is used if a sync path is added later.
- **UI:** Vault list grouped by kind with a title and a subtitle that names the kind, never a field value.
- **Repo placement:** core `packages/core/src/vault/index.ts` (new), db repo `packages/db/src/repos/vault.ts` (new), page `apps/web/app/vault/page.tsx` (new).
- **Dependencies:** ENC-031, ENC-032, ENC-034.
- **Acceptance:**
  - [ ] The five kinds are the only kinds.
  - [ ] Titles are plaintext and field values are ciphertext.
  - [ ] A kind cannot change.
  - [ ] The item cap is enforced.
- **Test plan:** unit (kind validation, cap), db test (column contents are not plaintext), UI (grouping), manual script (create one item per kind).
- **Sources:** our design.
- **Baseline:** `[~]` the shapes exist: `packages/core/src/vault/types.ts` holds `VaultFile`, `VaultExportPage`, `VaultExportCanvas` and `VAULT_FRONTMATTER_KEYS`, and the vault rows live in `packages/db/src/repos/vault.ts`. Not verified in this read: the item-kind list itself and the page that shows it.
- **Arabic and RTL:** Titles may be Arabic and sort by locale collation; field labels are translated while the values keep their own direction.

### ENC-031 Vault unlock states

- **Parent / sub-features:** children ENC-031.1 (locked), ENC-031.2 (unlocking), ENC-031.3 (unlocked), ENC-031.4 (failed)
- **What it does:** The vault is locked by default on every app start and after the auto-lock timer. Its states are locked, unlocking, unlocked and failed, and each state has one screen.
- **Rules and edge cases:**
  - 1. Locked: no item is readable, only titles and kinds are shown, and every action leads to the unlock screen.
  - 2. Unlocking: a spinner with the label `Unlocking` and a cancel action that returns to locked.
  - 3. Unlocked: items are readable until the auto-lock timer expires (ENC-041) or the app is backgrounded for longer than the grace period.
  - 4. Failed: one sentence, an attempt counter and the cool-down countdown from ENC-044.
  - 5. The unlocked key lives in memory only; a page reload returns to locked because the key is not persisted anywhere.
  - 6. A second unlock attempt while unlocking is ignored, not queued, so a double tap cannot start two derivations.
- **Data:** no table for state; the key is a module-scoped value cleared on lock.
- **API and events:** local actions; no network.
- **UI:** One route `apps/web/app/vault/page.tsx` with four rendered states and no partial content in the locked state.
- **Repo placement:** core `packages/core/src/vault/session.ts` (new), page `apps/web/app/vault/page.tsx`, component `apps/web/src/components/VaultLockScreen.tsx` (new).
- **Dependencies:** ENC-030, ENC-040, ENC-041.
- **Acceptance:**
  - [ ] The vault starts locked on every app start.
  - [ ] A reload returns to locked.
  - [ ] A double tap starts one derivation.
  - [ ] The locked state shows no field value.
- **Test plan:** unit (state machine), UI (four states), manual script (reload while unlocked).
- **Sources:** our design.
- **Baseline:** `[~]` the pieces exist but not a named state model: attempt gating is in `packages/core/src/private-vault/unlock-attempts.ts` and key handling in `private-vault/vault-key.ts` (`CreatedVault`, `WrappedVaultKey`). A single unlock-state machine was not found in this read, and that is the missing part.
- **Arabic and RTL:** The unlock screen is centered in both directions and the attempt counter uses locale digits.

### ENC-032 Per-item encryption with a wrapped data key

- **Parent / sub-features:** children ENC-032.1 (data key), ENC-032.2 (wrapping), ENC-032.3 (per-item iv)
- **What it does:** One random data key encrypts every item. The unlock secret derives a key that wraps the data key, so changing the unlock secret rewraps one small value instead of re-encrypting the whole vault.
- **Rules and edge cases:**
  - 1. The data key is 32 random bytes from the CSPRNG, generated once per vault.
  - 2. The wrapped data key is `AES-256-GCM` ciphertext of the data key under the key derived from the unlock secret with PBKDF2-HMAC-SHA256 at the PIN iteration count.
  - 3. Each item field blob is `AES-256-GCM` under the data key with its own 12 byte iv and the item id as additional authenticated data, so a blob cannot be moved to another item.
  - 4. A change to the unlock secret rewraps the data key and leaves item blobs untouched, so it is fast and does not risk a partial re-encryption.
  - 5. A missing or unparsable wrapped key means the vault is not set up, and the UI offers setup, never a half state.
  - 6. The data key never leaves memory and is zeroed on lock where the runtime allows it.
- **Data:** `vault_key(id, wrapped_key, salt, iterations, kdf, created_at)`, migration `078`; item blobs in `vault_items`.
- **API and events:** core `packages/core/src/vault/keys.ts` (new).
- **UI:** No key material is shown; the settings page states `Your vault key never leaves this device`.
- **Repo placement:** core `packages/core/src/vault/keys.ts` (new), tests `packages/core/tests/vault-keys.test.ts` (new).
- **Dependencies:** ENC-030, ENC-040, ENC-018.
- **Acceptance:**
  - [ ] The data key comes from the CSPRNG.
  - [ ] Each blob has its own iv and item id as additional data.
  - [ ] Changing the unlock secret rewraps only the data key.
  - [ ] A bad wrapped key reads as not set up.
- **Test plan:** unit (wrap and unwrap, blob moved to another item fails), db test (no plaintext), UI (setup state), manual script (change the PIN and open the vault).
- **Sources:** our design; the wrapped-key pattern follows the layered-key model in research `../research/encryption-local-first-E1.md` section 10, which is a proposal there and a design here.
- **Baseline:** `[~]` `packages/core/src/private-vault/vault-key.ts` holds `VAULT_KEY_BYTES` 32, `NONCE_BYTES` 12, `SALT_BYTES` 16, `MIN_ITERATIONS`, `WrappedVaultKey` and `SealedItem`. Not verified in this read: whether each item gets its own data key wrapped by the vault key, which is what this entry asks for.
- **Arabic and RTL:** No key text is shown; the settings sentence is translated.

### ENC-033 Vault search runs only when unlocked

- **Parent / sub-features:** children ENC-033.1 (in-memory search), ENC-033.2 (no plaintext index), ENC-033.3 (result rendering)
- **What it does:** Searching the vault decrypts titles and, if the person opts in, field values in memory, and searches there. No plaintext index is ever written to disk.
- **Rules and edge cases:**
  - 1. Search is available only in the unlocked state; the locked state shows no search box.
  - 2. Titles are searched by default; a switch `Also search inside items` extends the search to decrypted field values for the current session only.
  - 3. The search index is built in memory on unlock and dropped on lock.
  - 4. A result shows the title and the field label that matched, never the matched value.
  - 5. Arabic search normalizes diacritics and alef forms before comparing, so a query without diacritics finds an entry written with them.
  - 6. A search over 2,000 items stays under 100 ms on the reference device (`proposal`), measured by a benchmark test.
- **Data:** no table; in-memory index only.
- **API and events:** core `packages/core/src/vault/search.ts` (new).
- **UI:** Search box in the vault header, the opt-in switch in the vault settings, results with a field label chip.
- **Repo placement:** core `packages/core/src/vault/search.ts` (new), component `apps/web/src/components/VaultSearch.tsx` (new), tests `packages/core/tests/vault-search.test.ts` (new).
- **Dependencies:** ENC-031, ENC-030.
- **Acceptance:**
  - [ ] No search box exists while locked.
  - [ ] No plaintext index is written to disk.
  - [ ] Results never show the matched value.
  - [ ] Arabic normalization is applied.
- **Test plan:** unit (normalization, index lifetime), db test (no index table), UI (result chips), benchmark (2,000 items).
- **Sources:** our design.
- **Baseline:** `[x]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/PrivateVaultStudio.tsx`, `apps/web/src/components/VaultSearch.tsx`, `packages/core/src/vault/search.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: accurate: there is no vault search module in `packages/core/src/vault` (no `search.ts`), so search over the vault does not exist yet.
- **Arabic and RTL:** The normalization table is shared with the app search in PRM-034, so both find the same Arabic spellings.

### ENC-034 Field validation per kind

- **Parent / sub-features:** children ENC-034.1 (login), ENC-034.2 (card), ENC-034.3 (identity), ENC-034.4 (recovery codes)
- **What it does:** Each kind validates its own fields before saving, with rules that are checkable and stated in the form.
- **Rules and edge cases:**
  - 1. Login: username 1 to 200 characters; password 1 to 500 characters with no trimming; url optional and must parse as `https`.
  - 2. Card: number 12 to 19 digits after removing spaces and dashes; expiry month 1 to 12 and year within 20 years; security code 3 to 4 digits; holder 1 to 120 characters.
  - 3. Identity: id number 4 to 40 characters; issuer 1 to 120; expiry optional and must be a valid date.
  - 4. Recovery codes: 1 to 100 codes, each 4 to 40 characters, duplicates refused with the duplicate position named.
  - 5. A field that fails validation keeps the form open and names the field, never the value.
  - 6. Validation runs before encryption, so an invalid item never produces a blob.
- **Data:** no table change; validators in core.
- **API and events:** core `packages/core/src/vault/validate.ts` (new).
- **UI:** Field errors under each input; the card number field groups digits as they are typed but stores digits only.
- **Repo placement:** core `packages/core/src/vault/validate.ts` (new), tests `packages/core/tests/vault-validate.test.ts` (new), component `apps/web/src/components/VaultItemForm.tsx` (new).
- **Dependencies:** ENC-030, ENC-032.
- **Acceptance:**
  - [ ] Each kind has its own validator with the stated bounds.
  - [ ] Duplicate recovery codes are refused with a position.
  - [ ] Errors name the field and not the value.
  - [ ] Invalid items produce no blob.
- **Test plan:** unit (bounds at each edge, duplicate codes), UI (field errors), manual script (paste a card number with spaces).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/lib/private-vault-controller.ts`, `packages/core/src/vault-items/item-validation.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not located in this read: no per-kind field validation was found in `packages/core/src/vault`. This line says where the read looked, not that nothing anywhere validates.
- **Arabic and RTL:** Card and id fields are LTR; the holder and issuer fields accept Arabic; error sentences are translated and never include the typed value.

### ENC-035 Copying a secret to the clipboard

- **Parent / sub-features:** children ENC-035.1 (copy action), ENC-035.2 (auto clear), ENC-035.3 (no read)
- **What it does:** Copying a password or code puts it on the clipboard for 30 seconds and then clears it, and the vault never reads the clipboard back.
- **Rules and edge cases:**
  - 1. Copy is an explicit per-field action; there is no `copy all`.
  - 2. A timer clears the clipboard after 30 seconds only if the clipboard still holds the copied value, checked by comparison in memory.
  - 3. The vault never calls a clipboard read API.
  - 4. The copy action writes a local access log entry with the item id and the field name, not the value.
  - 5. On a platform without a clear API, the UI shows `Copied. Clear your clipboard when you are done.`
  - 6. The copied value is not rendered in a toast or a tooltip.
- **Data:** `vault_access_log(item_id, field, action, at)` device local, migration `079`.
- **API and events:** core `packages/core/src/vault/clipboard.ts` (new).
- **UI:** Copy icon per field with a 30 second countdown chip while the timer runs.
- **Repo placement:** core `packages/core/src/vault/clipboard.ts` (new), component `apps/web/src/components/VaultField.tsx` (new).
- **Dependencies:** ENC-030, PRM-068.
- **Acceptance:**
  - [ ] Copy is per field.
  - [ ] The clipboard is cleared after 30 seconds when the platform allows.
  - [ ] The vault never reads the clipboard.
  - [ ] No toast shows the value.
- **Test plan:** unit (timer and comparison), UI (countdown chip), manual script (copy, paste in another app, wait 30 seconds).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/private-vault/clipboard.ts` holds `SecretClipboard`, `CLIPBOARD_CLEAR_MS` 30 seconds and `ClearOutcome` with cleared, changed, unreadable and failed. Not verified: the screen and the access-log line for a copy.
- **Arabic and RTL:** The countdown chip uses locale digits; the fallback sentence is translated and does not name the OS clipboard manager.

### ENC-036 Vault export and import are encrypted

- **Parent / sub-features:** children ENC-036.1 (export), ENC-036.2 (import), ENC-036.3 (refusal)
- **What it does:** The whole vault exports as one encrypted envelope with its own passphrase, and imports only that envelope. A plaintext export does not exist.
- **Rules and edge cases:**
  - 1. Export re-encrypts the item set with a passphrase the person enters, using the envelope from 27.1, so a vault export and a backup share one format.
  - 2. The exported file carries no plaintext titles; the title list is inside the ciphertext.
  - 3. Import validates the envelope, decrypts, validates every item with ENC-034, and writes all items in one transaction.
  - 4. An import that finds an existing item id asks once whether to replace all, keep both or cancel; a per-item prompt is not offered.
  - 5. A wrong passphrase and a tampered file both refuse with the sentence from ENC-005.
  - 6. The import count is shown before the write (`42 items will be added`).
- **Data:** no new table; the file is a document on disk.
- **API and events:** core `packages/core/src/vault/export.ts` (new).
- **UI:** Export and import in vault settings with the passphrase field and the count preview.
- **Repo placement:** core `packages/core/src/vault/export.ts` (new), component `apps/web/src/components/VaultExportDialog.tsx` (new), tests `packages/core/tests/vault-export.test.ts` (new).
- **Dependencies:** ENC-001, ENC-005, ENC-034.
- **Acceptance:**
  - [ ] No plaintext export exists.
  - [ ] Titles are inside the ciphertext.
  - [ ] Import is one transaction.
  - [ ] The conflict question is asked once.
- **Test plan:** unit (round trip, tamper, wrong passphrase), db test (transaction rollback), UI (count preview), manual script (export, edit one byte, import).
- **Sources:** our design.
- **Baseline:** `[~]` the export exists and is **not** encrypted: `buildVaultArchive` in `packages/core/src/vault/export.ts` writes a plain Markdown archive (frontmatter, `[[wikilinks]]`, `attachments/`, `canvases/`), `exportStoredVault` in `packages/db/src/repos/vault.ts` feeds it, `GET /api/vault/export` serves it, and `vault/import.ts` reads a plain archive back. This is the workspace vault export (pages, attachments, canvases) and it is the only export in the tree: `packages/core/src/private-vault` has no export module and the panel has no key for one, so the sealed-item envelope these rules describe is missing rather than misplaced. The export screen (`apps/web/src/components/pages/VaultExportOptions.tsx`) now says, above the download button and before anything is written, that the file is not encrypted and that anyone who gets it can read every page in it (`vault.export.plaintextWarning`, English and Arabic). Still to do: the encrypted envelope in the rules above, and the `[ ]` rule "no plaintext export exists" is not met by today's code. **Lane S27, Dec 5 2026:** the private vault now exports as one sealed file with its own passphrase - `packages/core/src/vault-items/sealed-archive.ts` and the settings panel `apps/web/src/components/VaultArchivePanel.tsx`, rules and tests in `140-sealed-archive-and-import.md` (ENC-1317..1320). This is the private-vault envelope; the plaintext workspace export above is unchanged and still carries its warning.
- **Arabic and RTL:** The count sentence uses the Arabic plural rules and the file name keeps its direction.

### ENC-037 The vault is not shared in release 1

- **Parent / sub-features:** children ENC-037.1 (no grant), ENC-037.2 (no link), ENC-037.3 (future note)
- **What it does:** A vault item cannot be shared, published, exported to a workspace or attached to a message. The UI offers no path to it, and the API has no route for it.
- **Rules and edge cases:**
  - 1. The vault tables have no `workspace_id` and no grant column.
  - 2. A share envelope never includes vault content, and the export in PRM-035 excludes the vault tables by name.
  - 3. An attachment picker does not list vault items.
  - 4. The vault page states `Items here are not shared with anyone`.
  - 5. A future sharing design must come with its own entry, its own threat note and a re-encryption story, not a flag flip.
  - 6. A test asserts that no route in the route inventory names a vault table as a share source.
- **Data:** none beyond ENC-030.
- **API and events:** absence is the rule; the route inventory test covers it.
- **UI:** The one-line statement on the vault page.
- **Repo placement:** core `packages/core/src/vault/index.ts`, test `apps/web/tests/route-inventory.test.ts` (shared with PRM-087).
- **Dependencies:** ENC-030, PRM-035, PRM-052.
- **Acceptance:**
  - [ ] No vault table has a workspace or grant column.
  - [ ] Export and attachments exclude the vault.
  - [ ] The statement is visible on the vault page.
  - [ ] The inventory test covers it.
- **Test plan:** unit (export exclusion), inventory test, UI (statement), manual script (try to attach a vault item).
- **Sources:** our design.
- **Baseline:** `[ ]` a product-scope statement rather than code: there is no sharing path for vault items in the tree, so the entry holds by absence. Nothing to mark built.
- **Arabic and RTL:** The statement is translated and sits under the vault title in both directions.

### ENC-038 Local vault access log

- **Parent / sub-features:** children ENC-038.1 (entries), ENC-038.2 (retention), ENC-038.3 (no values)
- **What it does:** The vault keeps a local log of unlocks, failed attempts, copies and item edits, so a person can see what happened on this device. The log never contains a value.
- **Rules and edge cases:**
  - 1. Entries: `unlock`, `unlock_failed`, `lock`, `copy`, `item_created`, `item_updated`, `item_deleted`, `export`, `import`.
  - 2. Each entry stores the action, the item id when relevant, the field name when relevant, and a timestamp.
  - 3. The log is device local and is never synced or exported.
  - 4. Retention is 90 days with a rolling delete; the settings page states it.
  - 5. Failed attempts are capped at one entry per minute to keep the log readable.
  - 6. The log is readable only in the unlocked state.
- **Data:** `vault_access_log` from ENC-035, migration `079`.
- **API and events:** local only.
- **UI:** Vault settings, `Recent activity` list with time and action; no values.
- **Repo placement:** core `packages/core/src/private-vault/access-log.ts` (new; `core/src/vault/` is the notes vault, so the private vault module is the honest home), component `apps/web/src/components/VaultActivity.tsx` (new).
- **Dependencies:** ENC-035, ENC-031.
- **Acceptance:**
  - [x] The log has the nine actions (plus `clipboard_clear` and `reveal`, which ENC-094 rule 6 and ENC-098 rule 5 require).
  - [x] No entry carries a value (`sanitizeRow` keeps only action, time, item id and field).
  - [x] Retention is 90 days.
  - [x] The log is readable only when unlocked.
- **Test plan:** unit (entry shapes, retention), UI (activity list), manual script (unlock, copy, delete an item, read the log).
- **Sources:** our design.
- **Baseline:** AS-BUILT: the rules live in `packages/core/src/private-vault/access-log.ts`, rows are written by `apps/web/src/lib/private-vault-controller.ts`, and the list is `VaultActivity.tsx` inside the vault settings. Still to do: the `export` and `import` rows wait on the encrypted export path (ENC-036), which has no screen yet.
- **Citation check (2026-12-02, main d1fefbaea):** `core/src/vault/` does not resolve as written; it is `packages/core/src/vault/`. The path is missing its leading directory, nothing more.
- **Arabic and RTL:** Action names are translated verbs in the past tense; times use the relative format from 13.

### ENC-039 Deleting a vault item and shredding the key

- **Parent / sub-features:** children ENC-039.1 (item delete), ENC-039.2 (vault reset), ENC-039.3 (what remains)
- **What it does:** Deleting an item removes its ciphertext rows. Resetting the vault deletes the wrapped data key, which makes every remaining blob unreadable even if a copy of the file survives.
- **Rules and edge cases:**
  - 1. An item delete removes the row and its blobs in one transaction and writes one access log entry.
  - 2. A deleted item is not kept in a trash for the vault, because a trash is a second copy of a secret.
  - 3. A vault reset requires the unlock secret and a typed confirmation of the word `delete`.
  - 4. Reset deletes the wrapped data key first, then the items, so an interruption leaves unreadable ciphertext rather than readable data.
  - 5. The confirmation lists what remains: the local access log, the audit trail of the account, and any exported file the person made earlier, which stays readable with its own passphrase.
  - 6. A backup taken before the reset still contains the old blobs and the old wrapped key; the confirmation says so, because only the person knows where their backups are.
- **Data:** `vault_items.deleted_at` is not used; rows are removed. `vault_key` row removed on reset.
- **API and events:** local actions; no network.
- **UI:** Item delete in the row menu; vault reset in vault settings with the typed confirmation and the remaining-data list.
- **Repo placement:** core `packages/core/src/vault/reset.ts` (new), component `apps/web/src/components/VaultResetDialog.tsx` (new), tests `packages/core/tests/vault-reset.test.ts` (new).
- **Dependencies:** ENC-032, ENC-036, ENC-038.
- **Acceptance:**
  - [ ] Item delete removes rows and blobs together.
  - [ ] No vault trash exists.
  - [ ] Reset deletes the wrapped key before the items.
  - [ ] The remaining-data list includes old backups and exports.
- **Test plan:** unit (reset order, interruption), db test (rows removed), UI (typed confirmation), manual script (reset, then try to open an old blob).
- **Sources:** our design; the layered-key model in research `../research/encryption-local-first-E1.md` section 10 names a `destroyed` state, which this entry implements as deleting the wrapped key.
- **Baseline:** `[~]` whole-vault shredding is built in `packages/core/src/private-vault/shred.ts` (`runShred`, `assertKeysFirst`, `SHRED_CONFIRM_WORD`, scopes vault_reset, device_wipe and account_delete). Not found in this read: per-item key shredding on delete, which is what this entry asks for.
- **Arabic and RTL:** The typed confirmation compares the typed word after trimming and case folding, and accepts the Arabic word `حذف` when the interface is Arabic.
