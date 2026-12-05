# 27.2 Cryptographic primitives and how we use them

**Status:** reachable - `apps/web/app/settings/security/page.tsx` exists and the import graph reaches it; `packages/core/tests/crypto-random.test.ts` imports it; not driven in a browser.

Everything in this file already exists in `packages/core/src/crypto-sync.ts` and `packages/core/src/identity-crypto.ts` except where a baseline line says otherwise. The entries here fix the rules that keep those helpers safe as more features call them.

**Citation check, 2026-12-02, main d1fefbaea:** 7 ticked entries in this file cite a path that does not resolve. Each is flagged in place under its Baseline line with what was checked and what the code actually does; no claim is corrected or deleted and every acceptance box is untouched.

### ENC-010 SHA-256 for fingerprints and integrity

- **Parent / sub-features:** children ENC-010.1 (hex form), ENC-010.2 (input form), ENC-010.3 (use list)
- **What it does:** SHA-256 is the one hash used for content fingerprints, device key fingerprints, audit chain links and envelope integrity checks. It is never used for password storage.
- **Rules and edge cases:**
  - 1. `sha256` returns raw bytes and `sha256Hex` returns lowercase hex; both accept a string as UTF-8 or bytes.
  - 2. A fingerprint shown to a person is the first 8 bytes of the hash in hex, grouped as `ab12 cd34 ef56 7890`.
  - 3. SHA-256 is never used to store a passphrase or a PIN; those use PBKDF2 (ENC-003, ENC-040).
  - 4. An integrity check compares hashes with `constantTimeEqual` when the value is a secret, and with `===` only for public content hashes.
  - 5. The hash input for a structured value is `canonicalJson` output, never `JSON.stringify`, so key order cannot change the hash.
  - 6. A hash is never presented as proof of authorship; the UI says `fingerprint`, not `signature`.
- **Data:** no table.
- **API and events:** `sha256`, `sha256Hex` in `packages/core/src/crypto-sync.ts`; `digestHex` in `packages/core/src/identity-crypto.ts` for async callers.
- **UI:** Device fingerprint in settings (PRM-077) and file integrity line in the restore dialog.
- **Repo placement:** core `packages/core/src/crypto-sync.ts`, tests `packages/core/tests/crypto-hash.test.ts` (new).
- **Dependencies:** ENC-013, ENC-014.
- **Acceptance:**
  - [ ] One hash function family is used for all fingerprints.
  - [ ] Structured input goes through canonical JSON.
  - [ ] No passphrase or PIN is hashed with plain SHA-256.
  - [ ] The UI never calls a fingerprint a signature.
- **Test plan:** unit (known vectors, key order invariance), UI (fingerprint grouping), manual script (compare two device fingerprints).
- **Sources:** our design; `sha256`, `sha256Hex` and `digestHex` exist as described.
- **Baseline:** `[x]` the helpers exist in `packages/core/src/crypto-sync.ts` and `packages/core/src/identity-crypto.ts`.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/tests/crypto-hash.test.ts` does not resolve. sha256, sha256Hex, constantTimeEqual and canonicalJson all exist under `packages/core/src/`. The tick rests on a test that is not in the tree. The tick here rests on a test that is not in the tree, while the code the entry describes does exist: that is a false tick rather than a wrong path.
- **Arabic and RTL:** The grouped fingerprint is LTR and selectable; the label `fingerprint` is translated and the grouping stays visible in RTL layout.

### ENC-011 HMAC-SHA256 for local record authenticity

- **Parent / sub-features:** children ENC-011.1 (key source), ENC-011.2 (what is signed), ENC-011.3 (failure state)
- **What it does:** HMAC-SHA256 marks a local record that must not be edited by another app on the same device, such as the app lock record and the vault index. The key is derived from the unlock secret, never stored in clear.
- **Rules and edge cases:**
  - 1. `hmacSha256(key, message)` is the only MAC in core; a second implementation fails review.
  - 2. The key is derived with PBKDF2 from the unlock secret and held in memory only while unlocked.
  - 3. The message is `canonicalJson` of the record without its `mac` field.
  - 4. Verification compares with `constantTimeEqual`.
  - 5. A record with a missing or wrong `mac` is treated as absent: the vault shows `not set up` and never a half-open state.
  - 6. The MAC protects against accidental or casual edits by another process; it is not a claim of protection against an attacker with full device access, and the settings text says so.
- **Data:** `vault_index.mac text`, migration `074`.
- **API and events:** none beyond local verification.
- **UI:** A corrupted vault index shows the setup screen with a line `The saved lock record could not be read`.
- **Repo placement:** core `packages/core/src/crypto-sync.ts`, new `packages/core/src/vault/index-mac.ts`, tests `packages/core/tests/vault-mac.test.ts` (new).
- **Dependencies:** ENC-013, ENC-030, ENC-040.
- **Acceptance:**
  - [ ] One MAC implementation exists.
  - [ ] The key is derived, never stored.
  - [ ] The MAC covers the record without itself.
  - [ ] A bad MAC reads as absent.
- **Test plan:** unit (verify, tamper, missing field), UI (corrupted state), manual script (edit the record in a test database).
- **Sources:** our design; `hmacSha256` exists in `packages/core/src/crypto-sync.ts`.
- **Baseline:** `[x]` `hmacSha256` exists; `[ ]` no vault index uses it yet.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/src/vault/index-mac.ts` does not resolve. hmacSha256, canonicalJson and constantTimeEqual exist in `packages/core/src/crypto-sync.ts`, so the primitive is built under another module.
- **Arabic and RTL:** The corrupted-state sentence is translated and does not include the record contents.

### ENC-012 Constant-time comparison

- **Parent / sub-features:** children ENC-012.1 (string form), ENC-012.2 (byte form), ENC-012.3 (use list)
- **What it does:** Secrets are compared without an early exit. The helper touches every byte of the longer value and folds the length difference into the result.
- **Rules and edge cases:**
  - 1. `constantTimeEqual` in `packages/core/src/crypto-sync.ts` compares UTF-8 bytes and never returns early.
  - 2. `constantTimeEqual` in `packages/core/src/focus-lock/pin.ts` compares byte arrays for the PIN path.
  - 3. A comparison of two secrets always goes through one of these; `===` on a token or hash fails review.
  - 4. Length is not treated as secret, because tokens have a fixed length; the helper still folds it into the result.
  - 5. The helper returns a boolean and never throws on differing lengths.
  - 6. A unit test asserts that a comparison with a differing first byte and one with a differing last byte both run the full loop, measured by a call counter in the test build.
- **Data:** no table.
- **API and events:** exported from core.
- **UI:** none.
- **Repo placement:** core `packages/core/src/crypto-sync.ts`, `packages/core/src/focus-lock/pin.ts`, tests `packages/core/tests/crypto-compare.test.ts` (new).
- **Dependencies:** ENC-014.
- **Acceptance:**
  - [ ] Every secret comparison uses the helper.
  - [ ] No early return exists in the helper.
  - [ ] Both implementations are covered by tests.
  - [ ] The loop count test passes.
- **Test plan:** unit (loop counter, differing lengths), review checklist item for `===` on secrets.
- **Sources:** our design; both helpers exist as described.
- **Baseline:** `[x]` both helpers exist in `packages/core/src/crypto-sync.ts` and `packages/core/src/focus-lock/pin.ts`.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/tests/crypto-compare.test.ts` does not resolve; constantTimeEqual exists (`packages/core/src/access/share-link.ts`). The tick here rests on a test that is not in the tree, while the code the entry describes does exist: that is a false tick rather than a wrong path.
- **Arabic and RTL:** No interface text.

### ENC-013 Canonical JSON

- **Parent / sub-features:** children ENC-013.1 (key order), ENC-013.2 (dropped values), ENC-013.3 (cycles)
- **What it does:** `canonicalJson` produces one deterministic string for a value: keys sorted at every depth, `undefined`, functions and symbols dropped from objects, non-finite numbers written as `null`, and cycles rejected.
- **Rules and edge cases:**
  - 1. Sorting happens at every depth, not only at the top, because `JSON.stringify` with a key array filters nested keys and must not be used for fingerprints.
  - 2. An array element that is `undefined` becomes `null`, matching JSON array behavior.
  - 3. A cycle throws `TypeError` with the message `canonicalJson: cyclic structure`.
  - 4. A bigint is written as its decimal string.
  - 5. Two values that differ only in key insertion order produce the same string, and a test asserts it.
  - 6. The output is UTF-8 encoded before hashing or signing, never hashed as UTF-16.
- **Data:** no table.
- **API and events:** `canonicalJson` in `packages/core/src/crypto-sync.ts`.
- **UI:** none.
- **Repo placement:** core `packages/core/src/crypto-sync.ts`, tests `packages/core/tests/canonical-json.test.ts` (new).
- **Dependencies:** ENC-010, ENC-011.
- **Acceptance:**
  - [ ] Sorting is recursive.
  - [ ] Dropped values match JSON semantics.
  - [ ] Cycles throw a typed error.
  - [ ] Key order invariance is tested.
- **Test plan:** unit (nested order, undefined in arrays and objects, cycle, bigint), review checklist for `JSON.stringify` in fingerprint paths.
- **Sources:** our design; the behavior is documented in the header of `canonicalJson` in `packages/core/src/crypto-sync.ts`.
- **Baseline:** `[x]` `canonicalJson` exists with these rules.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/tests/canonical-json.test.ts` does not resolve; canonicalJson exists (`packages/core/src/crypto-sync.ts`). The tick here rests on a test that is not in the tree, while the code the entry describes does exist: that is a false tick rather than a wrong path.
- **Arabic and RTL:** Arabic strings are written as JSON with escaping only where JSON requires it, so a stored Arabic title hashes the same on every platform.

### ENC-014 Hex and base64url encodings

- **Parent / sub-features:** children ENC-014.1 (hex), ENC-014.2 (base64url), ENC-014.3 (choice per field)
- **What it does:** Binary values that appear in data or URLs use one of two encodings: lowercase hex for hashes and salts in text columns, base64url without padding for tokens and signatures in URLs.
- **Rules and edge cases:**
  - 1. `toHex` writes lowercase two-digit pairs; a mixed-case hex value fails validation in the schemas that accept it.
  - 2. `toBase64Url` replaces `+` with `-`, `/` with `_` and strips `=` padding.
  - 3. A field's encoding is fixed per field: `salt` and `iv` in the sync envelope are base64 (not url-safe), because they never appear in a URL.
  - 4. A decoder rejects a string with padding where none is allowed.
  - 5. A token in a URL is base64url; a token in a header is base64url too, so one value works in both places.
  - 6. A test round-trips 1,000 random byte arrays through both encodings.
- **Data:** no table.
- **API and events:** `toHex`, `toBase64Url` in `packages/core/src/crypto-sync.ts`; the base64 helpers in `packages/core/src/sync-crypto.ts`.
- **UI:** Tokens shown once at creation use base64url, so the copy action never produces a broken URL.
- **Repo placement:** core `packages/core/src/crypto-sync.ts`, `packages/core/src/sync-crypto.ts`, tests `packages/core/tests/encodings.test.ts` (new).
- **Dependencies:** ENC-001, ENC-009.
- **Acceptance:**
  - [ ] Hex is lowercase everywhere.
  - [ ] Base64url has no padding.
  - [ ] Each field's encoding is fixed and documented.
  - [ ] The round-trip test passes.
- **Test plan:** unit (round trip, padding rejection), UI (copy a token into a URL), manual script (paste a token with padding).
- **Sources:** our design; the helpers exist in `packages/core/src/crypto-sync.ts`.
- **Baseline:** `[x]` both encoders exist.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/tests/encodings.test.ts` does not resolve; toHex exists (`packages/core/src/crypto-sync.ts`) and toBase64Url exists (`packages/core/src/auth/principal.ts`). The tick here rests on a test that is not in the tree, while the code the entry describes does exist: that is a false tick rather than a wrong path.
- **Arabic and RTL:** Encoded values are LTR and break at any character without inserting a hyphen, so a long token does not reorder an Arabic sentence.

### ENC-015 WebCrypto only, and what it does not promise

- **Parent / sub-features:** children ENC-015.1 (no JS crypto), ENC-015.2 (non-extractable keys), ENC-015.3 (honest limits)
- **What it does:** All cryptography goes through the platform WebCrypto API. The app never implements a primitive in JavaScript, and it does not claim that a non-extractable key protects against a local attacker who can read the browser profile.
- **Rules and edge cases:**
  - 1. A dependency that implements AES, SHA or PBKDF2 in JavaScript is refused; the WebCrypto API is the only provider.
  - 2. A runtime without `crypto.subtle` refuses to encrypt and says why, instead of falling back to a pure-JS path.
  - 3. Session keys are created with `extractable: false` where the platform allows it, and the settings text states that this stops script exfiltration, not disk inspection.
  - 4. A key object is never shared across origins through structured clone.
  - 5. A key that must survive a page reload is stored in the device database in wrapped form (ENC-030), not as a raw extractable key.
  - 6. The honest limit sentence is required copy on the security settings page.
- **Data:** no table.
- **API and events:** `deriveAesKey` in `packages/core/src/sync-crypto.ts` is the only key derivation entry.
- **UI:** Security settings line: `Keys stay on this device. A person with full access to this computer could still read the app's storage.`
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, settings page `apps/web/app/settings/security/page.tsx`, tests `packages/core/tests/crypto-runtime.test.ts` (new).
- **Dependencies:** ENC-016, ENC-030, ENC-050.
- **Acceptance:**
  - [ ] No JavaScript crypto implementation is a dependency.
  - [ ] A runtime without subtle refuses to encrypt.
  - [ ] Non-extractable keys are used where possible.
  - [ ] The honest limit sentence is present.
- **Test plan:** unit (runtime stub without subtle), dependency review, UI (settings copy), manual script (open the app in a browser with WebCrypto disabled).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 7 records that WebCrypto places no requirement on how key material is stored on disk, which is why the limit sentence exists. The research file is provisional and used as a standards reference only.
- **Baseline:** `[x]` WebCrypto is the only provider in `packages/core/src/sync-crypto.ts`; `[ ]` no honest limit copy exists.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/app/settings/security/page.tsx` does not resolve, and there is no security page under `apps/web/app/settings/` (that directory holds devices, privacy, storage and log-redaction). `deriveAesKey` exists (`packages/core/src/sync-crypto.ts`), so the core is built and the screen named here is not.
- **Arabic and RTL:** The limit sentence is authored in Arabic and avoids the English idiom `at rest`, which has no direct equivalent.

### ENC-016 Random source policy

- **Parent / sub-features:** children ENC-016.1 (allowed sources), ENC-016.2 (forbidden sources), ENC-016.3 (test guard)
- **What it does:** Every random value that matters to security comes from the platform CSPRNG. `Math.random` is never used for a token, salt, iv, nonce, id or key.
- **Rules and edge cases:**
  - 1. Allowed sources: `crypto.getRandomValues` in the browser and `crypto.randomUUID` for non-secret identifiers.
  - 2. Forbidden: `Math.random`, `Date.now` alone, a counter, a hash of a timestamp.
  - 3. A lint rule fails the build on `Math.random` in `packages/core/src/` and `apps/*/src/` except in a test fixture with an explicit comment.
  - 4. A token uses at least 32 bytes of CSPRNG output encoded as base64url (PRM-010 requires 128 bits; 256 is our default).
  - 5. A nonce for a signed request uses 16 bytes.
  - 6. A runtime without a CSPRNG refuses to mint a token instead of using a weaker source.
- **Data:** no table.
- **API and events:** `randomHex` in `packages/core/src/focus-lock/pin.ts` is the existing helper; a shared one moves to core.
- **UI:** none.
- **Repo placement:** core `packages/core/src/crypto-random.ts` (new), lint config, tests `packages/core/tests/crypto-random.test.ts` (new).
- **Dependencies:** ENC-004, ENC-014.
- **Acceptance:**
  - [~] A guard test catches `Math.random` in the security paths; the tree-wide lint rule is not added (see the baseline).
  - [x] Token length is at least 32 bytes.
  - [x] Nonce length is 16 bytes.
  - [x] A missing CSPRNG refuses to mint.
- **Test plan:** unit (lengths, refusal), lint dry run, manual script (add a `Math.random` call and watch the build fail).
- **Sources:** our design; `randomHex(16)` in `packages/core/src/focus-lock/pin.ts` is the existing pattern.
- **Baseline:** `[x]` in `packages/core/src/crypto-random.ts`: `ALLOWED_SOURCES`, `FORBIDDEN_SOURCES`, `randomBytes` (refuses to mint with no CSPRNG), `mintToken` (32 bytes as base64url), `mintNonce` (16 bytes) and `findForbiddenRandomUses`, with six tests in `tests/crypto-random.test.ts`. `[~]` rule 3 is a guard test over the security paths (`crypto-sync.ts`, `identity-crypto.ts`, `crypto-random.ts`, `focus-lock/pin.ts`), not a lint rule over `packages/core/src` and `apps/*/src`: `Math.random` is already used on main for things with no security weight (`a11y/wcag.ts`, `automations/retry.ts`, `ambient/scene-engine.ts`, `cards.ts`), so a tree-wide ban fails on main today. The lint rule is the missing part.
- **Arabic and RTL:** No interface text.

### ENC-017 Key material never reaches a log, a screen or a share

- **Parent / sub-features:** children ENC-017.1 (log redaction), ENC-017.2 (screen), ENC-017.3 (share)
- **What it does:** A private key, a derived key, a passphrase or a PIN never appears in a log line, an error message, a screenshot surface, an export or a share envelope.
- **Rules and edge cases:**
  - 1. The redaction list from PRM-078 includes `priv_key`, `passphrase`, `pin`, `salt` and `derived_key`.
  - 2. A key is never put in a React prop that renders to text, and a review checklist item covers it.
  - 3. An export (PRM-035) excludes `online_identity` by construction, because the table is device local.
  - 4. A share envelope has no settings section at all (PRM-052).
  - 5. A crash report has the stack trace and the last log lines only, all redacted (PRM-058).
  - 6. A test greps the built client bundle for the string `priv_key` outside the crypto module and fails when it appears.
- **Data:** no table.
- **API and events:** shared redaction module from PRM-078.
- **UI:** A key is shown only as a fingerprint (ENC-010).
- **Repo placement:** core `packages/core/src/permissions/redact.ts` (shared), tests `apps/web/tests/bundle-secrets.test.ts` (new).
- **Dependencies:** ENC-010, ENC-015, PRM-078.
- **Acceptance:**
  - [ ] Redaction covers the key names.
  - [ ] No key is rendered as text.
  - [ ] Exports exclude the device identity table.
  - [ ] The bundle grep test passes.
- **Test plan:** unit (redaction fixture), bundle test, UI (fingerprint only), manual script (search the built bundle).
- **Sources:** our design.
- **Baseline:** `[ ]` no redaction module and no bundle test.
- **Arabic and RTL:** No interface text beyond the fingerprint row, which is LTR.

### ENC-018 Key derivation choice and its upgrade path

- **Parent / sub-features:** children ENC-018.1 (current choice), ENC-018.2 (parameters travel), ENC-018.3 (upgrade path)
- **What it does:** The app uses PBKDF2-HMAC-SHA256 today, stores its parameters with every ciphertext, and has a written path to a memory-hard KDF without breaking old files.
- **Rules and edge cases:**
  - 1. Current: PBKDF2-HMAC-SHA256 with 210,000 iterations for sync and 600,000 for the app lock PIN.
  - 2. Parameters travel with the record: iterations, salt and KDF name, so an old record stays openable after a default change.
  - 3. A future KDF arrives as a new envelope version (ENC-006), never as a silent switch, and old files keep their version until re-encrypted (ENC-007).
  - 4. A memory-hard KDF is recorded as a design option with its parameters (salt length, memory, passes, parallelism) and its license checked before adoption; the Argon2 profile numbers in the research file are desktop measurements and are not treated as mobile targets.
  - 5. A paid-only KDF or a paid database encryption tier is never a requirement; the free option is the only one adopted.
  - 6. A benchmark in the test suite records derivation time on the CI machine so a future change to the default is visible.
- **Data:** no table; the KDF name is an envelope field.
- **API and events:** `deriveAesKey` in `packages/core/src/sync-crypto.ts`.
- **UI:** The backup details row names the KDF, which is how a support conversation confirms the version.
- **Repo placement:** core `packages/core/src/sync-crypto.ts`, tests `packages/core/tests/kdf-benchmark.test.ts` (new).
- **Dependencies:** ENC-003, ENC-006, ENC-007.
- **Acceptance:**
  - [x] Parameters travel with the record.
  - [ ] A KDF change requires a new version.
  - [ ] No paid-only primitive is a requirement.
  - [x] The benchmark runs in the unit suite.
- **Test plan:** unit (parameter round trip), benchmark run, UI (details row), manual script (decrypt a file made with the previous default).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` sections 3.1 and 3.2 record the Argon2 parameter rules and the portability note that parameters must be stored, which is the reason for rule 2. The research file is provisional and its timing numbers are not adopted.
- **Baseline:** `[x]` PBKDF2 with stored parameters is implemented in `packages/core/src/sync-crypto.ts` (210,000 iterations) and `packages/core/src/focus-lock/pin.ts` (600,000 for the PIN), and `tests/kdf-benchmark.test.ts` now covers rules 2 and 6: an envelope made at 10,000 iterations opens from its own parameters while the default is 210,000, a wrong passphrase is refused, and the default derivation is timed with a loose ceiling so a change to the default is visible. `[~]` rule 3's upgrade path is the existing envelope version, not something this test adds, and the benchmark is part of the unit suite rather than a separate CI job.
- **Citation check (2026-12-02, main d1fefbaea, before this PR added the test):** `packages/core/tests/kdf-benchmark.test.ts` does not resolve and no separate benchmark job exists; `deriveAesKey` exists (`packages/core/src/sync-crypto.ts`) and the benchmark runs inside the unit suite. The tick here rests on a test that is not in the tree, while the code the entry describes does exist: that is a false tick rather than a wrong path.
- **Arabic and RTL:** The KDF name stays LTR; the details row label is translated and does not attempt to transliterate the algorithm name.
