# The encrypted private vault: what is already built

This is the answer to "what do I not have to write" for anyone picking up #5936 (an encrypted
export, so the notes can leave the device) or anything else in `packages/core/src/private-vault`.
It records the primitives that exist, their parameters, and the one name collision that misleads.

## The name collision

`GET /api/vault/export` is **not** the private vault's export. It is the stored-pages vault as a
plaintext, Obsidian-compatible Markdown `.zip` (pages, attachments, canvases), and its counterpart
`POST /api/vault/import` restores that tree. The private vault's notes are sealed at rest and
nothing takes them off the device yet (#5936). Two different vaults, one word.

## Key material and parameters

`packages/core/src/private-vault/vault-key.ts`:

| | |
|---|---|
| `VAULT_KEY_BYTES` | 32 |
| `NONCE_BYTES` | 12 |
| `SALT_BYTES` | 16 |
| `MIN_ITERATIONS` / `MAX_ITERATIONS` | 10,000 / 2,000,000 |
| `SEALED_PADDED_VERSION` | 2 |

Functions: `createVaultKey`, `unlockVaultKey`, `unlockVaultKeyWithRecovery`, `rewrapVaultKey`
(the vault key wrapped by the passphrase), and `sealItem` / `openItem` for the items themselves.
Items are sealed, padded and versioned, so what is on disk is already a container of a known shape.

## The key in a person's hand

`backup-code.ts` (spec 27.102, ENC-1010..1019) is the vault key in a compact printed form with a
checksum: generated only while unlocked, never stored by the product, and the screen says it is the
key. Its rule 4 is the one that matters to any export design - a code shared by mistake is a shared
key, the remedy is a rotation, and a rotation cannot reach a copy already taken. Any export that
carries a wrapped key inherits exactly that.

## What is deliberately not backed up

`backup-and-new-phone.ts` (spec 27.46, ENC-450..459) is pure rules, no I/O. `BACKUP_NEVER_LIST`
names the things a backup must never carry - `decryptedCache`, `writeQueue`,
`plaintextExportInProgress`, `pin`, `unwrappedKey`, `keyCheckValuePreimage` - and `BACKUP_LIMITS`
states the limits, including that a platform backup cannot restore a vault whose wrapped key did not
come back, and that a platform key-store backup is outside the vault's control.

## The archive file

`packages/core/src/vault-items/sealed-archive.ts` is the documented container (spec 27, ENC-036), and
the archive panel in `PrivateVaultStudio.tsx` is where a person makes one. The file is JSON:

| field | meaning |
| --- | --- |
| `format` | `lh-vault-archive`, readable before anything is decrypted |
| `v` | `1`, the format version |
| `exportedAt` | ISO timestamp, plaintext, so two files can be told apart |
| `envelope` | the sealed payload, an `EncryptedSyncEnvelope` (`packages/core/src/sync-crypto.ts:20-30`) |

The envelope carries `kdf: 'PBKDF2-SHA256'` with the iteration count stored beside the ciphertext,
`cipher: 'AES-256-GCM'`, a fresh 16-byte `salt` and 12-byte `iv` per call, and the `ciphertext`.
Titles travel inside the ciphertext; nothing about a note is readable in the file. Opening it needs
the passphrase and nothing else, so a second copy of the app - or a small script that does the two
steps - can read it. `openVaultArchive` is the reference reader.

Import goes back through the editor's rules: `validateArchiveItems` runs before a single row is
written, the item cap and field bounds are the editor's, and a collision is asked once with three
answers (`replace_all`, `keep_both`, `cancel`).

## Two downloads, and which one is the export

- **The archive panel** writes the container above. That is the supported way to move notes to
  another device or another copy of the app.
- **The limits panel** writes `exportEnvelope()` from `apps/web/src/lib/private-vault-controller.ts`:
  the stored value byte for byte, as `private-vault-<date>.json`, with no `format` field and no
  version. It is this device's own sealed backup, restorable by this app's storage and not
  self-describing, and it is labelled that way on screen rather than called an export.

Both need the passphrase. Both controls are visible while the vault is locked, disabled, and say what
unlocks them (#5936); before that change they simply disappeared.
