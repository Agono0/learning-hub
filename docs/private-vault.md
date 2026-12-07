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

## Open

#5936 asks for an encrypted export file. The open question there is the container's compatibility
promise - a documented framing and KDF parameters that a small script can open, or our app on
another device - and it is an owner decision, not a lane's. Nothing in this file is that decision.
