# 27.140 A sealed archive of the vault

**Status:** built in lane S27 - `packages/core/src/vault-items/sealed-archive.ts`, the settings panel
`apps/web/src/components/VaultArchivePanel.tsx`, and the tests named per entry below. The plaintext
workspace export in `packages/core/src/vault/export.ts` is a different feature and is untouched; its
own screen keeps the warning that the file is not encrypted.

Scope: ENC-036's four rules that were still missing, as one file format and one screen. What this file
does not do: it does not turn the vault's one-sealed-body item model into the five kinds of ENC-030.
That is stated in ENC-1319's baseline rather than pretended.

### ENC-1317 The vault exports as one sealed file

- **Parent / sub-features:** children ENC-1317.1 (format), ENC-1317.2 (envelope), ENC-1317.3 (bounds)
- **What it does:** The whole vault leaves the device as one JSON file whose readable part carries the format, the version and the export time, and whose every title and body sits inside one encrypted envelope.
- **Rules and edge cases:**
  - 1. The readable header is `{format: 'lh-vault-archive', v: 1, exportedAt, envelope}` and nothing else; a title in the clear is a failure of the format, not a display choice.
  - 2. The envelope is the product's existing one (`sync-crypto.ts`): PBKDF2-HMAC-SHA256, `AES-256-GCM`, a fresh 16 byte salt and 12 byte iv per call, and the iteration count stored with the ciphertext, so an old file opens after an upgrade.
  - 3. The export passphrase is at least 12 characters (ENC-002) and is not stored anywhere, so a forgotten export passphrase is unrecoverable by design.
  - 4. An empty vault is refused rather than exported, so an empty file is never mistaken for a backup.
  - 5. The item count is capped at the vault cap (2,000) and the file at 16 MiB; both are refused before anything is sealed or parsed.
  - 6. Every item is validated before the file is made, so an invalid item never reaches an archive.
- **Data:** no table and no migration; the file is a document on disk.
- **API and events:** `sealVaultArchive(items, passphrase, opts)` returns the file text.
- **UI:** the export half of the vault settings panel, with the item count, the passphrase and its confirmation, and the sentence that the file cannot be taken back.
- **Repo placement:** core `packages/core/src/vault-items/sealed-archive.ts` (new), panel `apps/web/src/components/VaultArchivePanel.tsx` (new), tests `packages/core/tests/vault-sealed-archive.test.ts`, `apps/web/tests/dom/vault-archive-panel.test.tsx`.
- **Dependencies:** ENC-001, ENC-002, ENC-030 rule 6.
- **Acceptance:**
  - [x] The header carries no title or body.
  - [x] The file opens with the passphrase it was sealed with.
  - [x] A short passphrase, an empty vault, a too-large vault and a too-large file are each refused.
  - [x] The envelope stores its iteration count.
- **Test plan:** unit (header contents, round trip, each refusal), DOM (the count, the short and mismatched passphrase, the ready state).
- **Sources:** our design; the envelope is `packages/core/src/sync-crypto.ts`, not a new primitive.
- **Baseline:** `[x]` `sealVaultArchive` and `openVaultArchive` in the module above, with 28 core tests. `private-vault/vault-export.ts` remains the policy statement for the account-level export (ENC-650..659) and is not this file.
- **Arabic and RTL:** the count sentence uses the Arabic plural categories; the passphrase field is LTR inside an RTL form and is never trimmed.

### ENC-1318 A wrong passphrase and a changed file are one refusal

- **Parent / sub-features:** children ENC-1318.1 (refusal), ENC-1318.2 (the other three states)
- **What it does:** A file that does not open says one sentence, whichever of the two it is, and the screen never tells an attacker which. A file that is not this format, a version this build cannot read and a file above the size ceiling are separate states because they are not about a secret.
- **Rules and edge cases:**
  - 1. `openVaultArchive` throws `refused` for a wrong passphrase and for a payload whose authentication tag fails, and the screen renders one key (`vaultArchive.refused`) for both.
  - 2. `not_an_archive` covers text that is not JSON, JSON without the format marker, and a payload that decrypts to something other than this format.
  - 3. `unsupported_version` is the file's own version, read before any derivation.
  - 4. `too_large` is decided from the byte length before parsing.
  - 5. A refusal never reports whether an item with a given title exists in the file.
- **Data:** none.
- **API and events:** `ArchiveError.code` carries the state; the screen maps it to one key.
- **UI:** one alert line under the import form.
- **Repo placement:** same module and panel as ENC-1317.
- **Dependencies:** ENC-005, ENC-1317.
- **Acceptance:**
  - [x] A wrong passphrase and a changed byte give the same code and the same sentence.
  - [x] Not-an-archive, unsupported version and too-large are distinct from the refusal.
  - [x] A payload that decrypts to another format is refused as not-an-archive.
- **Test plan:** unit (each state), DOM (the sentence in English and in Arabic).
- **Sources:** our design.
- **Baseline:** `[x]` `ArchiveError`, `REFUSAL_KEYS` and `ARCHIVE_REFUSAL_KEY`.
- **Arabic and RTL:** the sentence is one translated line, centered in both directions, and names neither the passphrase nor the file.

### ENC-1319 Import validates first, shows the count, and asks one question

- **Parent / sub-features:** children ENC-1319.1 (validation), ENC-1319.2 (counts), ENC-1319.3 (the collision question), ENC-1319.4 (the cap)
- **What it does:** An import plans before it writes. Every item is checked against the same bounds a save uses, the person sees how many will be added, an id that already exists raises one question with three answers, and the write goes through the editor's own save so an import cannot be laxer than typing the item in.
- **Rules and edge cases:**
  - 1. Validation names the position and the field, never the value: title required and at most 120, body at most 20,000, an id, a numeric time, a readable expiry.
  - 2. A file that repeats an id inside itself is refused, with the earlier position named, rather than silently dropping one row.
  - 3. The preview counts what will be added and what collides before any write.
  - 4. The collision question is asked once, with `replace_all`, `keep_both` and `cancel`; nothing is written until it is answered.
  - 5. `keep_both` gives the colliding item a fresh id, `replace_all` rewrites the existing row, `cancel` writes nothing and reports everything as skipped.
  - 6. An import that would pass the vault cap is refused whole, never partly written.
  - 7. The file's own order is kept, so the preview and the write agree.
  - 8. The written text is dropped from memory when the import ends, and the screen says the file is still on the device.
- **Data:** none; the rows are the vault's own.
- **API and events:** `planArchiveImport` and `resolveArchiveImport`; the panel calls `PrivateVaultController.save` per write.
- **UI:** the import half of the panel: file or pasted text, the file passphrase, the counts, the question, the result counts and the skipped count.
- **Repo placement:** same module and panel; the write path is `apps/web/src/lib/private-vault-controller.ts` (`save`).
- **Dependencies:** ENC-030 rule 6, ENC-034, ENC-1317, ENC-1318.
- **Acceptance:**
  - [x] An invalid item plans no writes and names the field.
  - [x] The counts are shown before the write.
  - [x] The question is asked once and blocks the write until answered.
  - [x] The three answers do what they say.
  - [x] The cap is refused whole.
  - [x] The file order is preserved.
- **Test plan:** unit (validation, counts, each answer, cap, order), DOM (preview, disabled button, replace keeps the id, keep-both takes a new one, cancel writes nothing).
- **Sources:** our design.
- **Baseline:** `[x]` the planner and the resolver above, with the DOM tests. **Did not fit:** ENC-034's per-kind field validation is not applied by this import, because this vault stores one sealed text body per item (`private-vault-controller.ts`, `save`) and has no field columns; an archive of it therefore carries titles and bodies, and the kind model in `vault-items/item-validation.ts` is used by the CSV import, not here. Making the vault store kinds is a data-model change, not an import rule, and is not attempted in this lane.
- **Arabic and RTL:** every count is a plural block with all six Arabic categories; the problem list renders the field name in Latin inside Arabic text; no value is ever printed.

### ENC-1320 The archive lives in the vault settings

- **Parent / sub-features:** children ENC-1320.1 (export half), ENC-1320.2 (import half), ENC-1320.3 (locked state)
- **What it does:** One section in the private vault's settings holds both halves. It shows nothing but counts and states, and it says the vault must be unlocked first when it is not.
- **Rules and edge cases:**
  - 1. The section renders nothing but the locked line while the vault is locked.
  - 2. The export half shows the item count, the two passphrase fields and, once a file exists, the download action and the warning that the file cannot be recalled.
  - 3. The import half never shows an item title or value: only counts, the question and the field names of anything refused.
  - 4. The lane `vault-archive-S27` carries every string in English and Arabic, and the surface manifest names it.
- **Data:** none.
- **API and events:** none.
- **UI:** `VaultArchivePanel` mounted in `PrivateVaultStudio` beside the CSV import.
- **Repo placement:** `apps/web/src/components/VaultArchivePanel.tsx`, `apps/web/src/components/shared-lanes.ts`, `apps/web/src/components/shared-lane-catalogs.ts`, `packages/core/src/i18n/catalogs/lanes/vault-archive-S27{,.ar}.ts`.
- **Dependencies:** ENC-1317, ENC-1318, ENC-1319.
- **Acceptance:**
  - [x] The panel is reachable from the vault settings.
  - [x] The locked state offers neither half.
  - [x] No title or value is printed by the import half.
  - [x] Both locales render, with the Arabic plural categories.
- **Test plan:** DOM (counts, refusals, preview, the question, the Arabic forms), `check:i18n-parity`, `check:plural`, `check:surface-lanes`.
- **Sources:** our design.
- **Baseline:** `[x]` the panel and the lane above.
- **Arabic and RTL:** the section follows the page direction; the file name and the passphrase fields stay LTR; counts use locale digits.
