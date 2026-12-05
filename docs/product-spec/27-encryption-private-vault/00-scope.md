# 27. Encryption and private vault

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Scope: encryption of data at rest and in transit, a private vault for sensitive items, app lock, and the key lifecycle around all three. No paid service or paid library is a dependency anywhere in this folder. Every primitive named here is free and open: WebCrypto, PBKDF2, AES-GCM, SHA-256, HMAC, ECDSA P-256.

## Verified starting point

Checked at branch head `472d86fa` on `docs/product-spec-1`:

- `packages/core/src/sync-crypto.ts` implements an end-to-end encrypted sync and backup envelope: `EncryptedSyncEnvelope` with `encrypted`, `v`, `kdf: 'PBKDF2-SHA256'`, `iterations`, `cipher: 'AES-256-GCM'`, `salt`, `iv`, `ciphertext`, `exportedAt`. `DEFAULT_PBKDF2_ITERATIONS` is 210,000, the schema bounds iterations between 10,000 and 2,000,000, salt has a minimum of 16 base64 characters and iv a minimum of 12. `encryptSyncPayload` draws a 16 byte salt and a 12 byte iv from `crypto.getRandomValues` on every call, derives an AES-256-GCM key with PBKDF2-HMAC-SHA256 and returns the envelope. `decryptSyncPayload` parses the envelope, re-derives with the stored iterations and throws one error for a wrong passphrase or a tampered payload.
- `packages/core/src/crypto-sync.ts` has `sha256`, `sha256Hex`, `hmacSha256`, `utf8`, `toHex`, `toBase64Url`, `constantTimeEqual` and `canonicalJson` (keys sorted at every depth, cycles throw).
- `packages/core/src/identity-crypto.ts` has ECDSA P-256 device identity (`generateIdentityKeyPair`, `signIdentityPayload`, `verifyIdentityPayload`), a challenge builder, `SIGNED_REQUEST_WINDOW_MS` and `JOIN_ASSERTION_MAX_TTL_MS` both at 5 minutes, `digestHex`, `requestSigningPayload` and `joinAssertionPayload`.
- `packages/core/src/focus-lock/pin.ts` holds a PIN vault record with `PIN_PBKDF2_ITERATIONS = 600_000`, a 4 to 12 digit `pinSchema`, a per-record salt and iteration count, an optional security question with its own salt and hash, `createPinVault`, `verifyPin` and `verifySecurityAnswer`, both failing closed on a record that does not parse.
- `packages/db/src/backup.ts` keeps `DEVICE_LOCAL_TABLES` (`sync_configs`, `focus_bridge`, `online_identity`, `push_subscriptions`), keeps AI endpoint columns device local through `AI_ENDPOINT_COLUMNS`, `holdsAiSecret` and `aiSettingsOverlay`, and validates a backup with `backupFileSchema` at `BACKUP_VERSION = 1`.
- `packages/db/src/schema.ts` stores the device key in `online_identity` (`mode`, `user_id`, `alias`, `pub_key`, `priv_key`, `registered_at`) and documents that the table is exported empty and ignored on restore.

Not found: a private vault for arbitrary secrets, per-item encryption, an app lock beyond the focus-lock PIN, an encrypted search index, key rotation, a recovery key, and any at-rest database encryption.

## Entry map

| File                          | Ids                | Scope                                                         |
| ----------------------------- | ------------------ | ------------------------------------------------------------- |
| `01-sync-envelope.md`         | ENC-001 to ENC-008 | The encrypted sync and backup envelope and its states         |
| `02-crypto-primitives.md`     | ENC-010 to ENC-018 | Hash, MAC, compare, canonical JSON, encodings, random source  |
| `03-device-identity.md`       | ENC-020 to ENC-028 | Device key pair, signed requests, join assertions, revocation |
| `04-private-vault.md`         | ENC-030 to ENC-039 | The private vault: item kinds, unlock states, search, export  |
| `05-app-lock.md`              | ENC-040 to ENC-048 | PIN vault, auto lock, recovery question, lockout, biometrics  |
| `06-backup-and-at-rest.md`    | ENC-050 to ENC-058 | Backup validation, device-local tables, at-rest options       |
| `07-recovery-and-rotation.md` | ENC-060 to ENC-068 | Recovery key, re-encryption, rotation, group epochs           |

## Rules that apply to every entry in this folder

1. No paid dependency. A primitive that only exists behind a paid tier is a comparison note, never a requirement.
2. Stored parameters travel with the ciphertext: iterations, salt and version are in the record, so an upgrade never makes old data underivable.
3. A wrong secret and a tampered payload are different states in the UI even when the underlying library reports one error, and neither state leaks whether a record exists.
4. Nothing in this folder claims a security guarantee that the code does not enforce. Where a property is not implemented, the entry says so in its baseline line.
5. Arabic and RTL are stated per entry. Secret fields are LTR, passphrases are not trimmed, and error text is translated without naming a guessed secret.
