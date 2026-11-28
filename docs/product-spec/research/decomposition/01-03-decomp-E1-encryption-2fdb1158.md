> Bro decomposition batch 1, stable-parent replacement (841 raw set). Raw lines only, no feature credit. Data only.

# Decomposition 03 — E1 (encryption primitives for a local-first app)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/E1-encryption-local-first-7ec11e28.md` (160 raw lines, prepared 29 Nov 2026).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Licence gaps ride on the rows: IETF reader-facing grant text not captured [U] on every RFC row; SQLCipher Community licence name not stated on the page read [U]; NIST position is "no US copyright, may be subject to foreign copyright, AS IS"; libsodium under ISC per repository LICENSE; W3C 2023 license for WebCrypto.

Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token. That ID links the bullet to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block, which are stated once per row. Grouped per-block metadata is valid only through that link; a bullet is never read without its row context. Audit bullets carry `[AUDIT]`.

### D-E1-F1 — Argon2 parameter field constraints (RFC 9106 §3.1)

Class: SOURCED
Artifact: E1 §3.1 | URL: https://www.rfc-editor.org/rfc/rfc9106.txt (via E1; E1 read the .txt form) | Retrieved: 2026-11-29 (E1 session 01:42–01:44 EET)
Access: IETF document notice held; reader-facing grant text not captured [U]
Acceptance check (proposed, unexecuted): a stored verifier rejected when any of salt, t, m, p or version differs from the values used at derivation.

- [D-E1-F1] (SOURCED) f: salt `S` length MUST be ≤ 2^32-1 bytes; 16 bytes RECOMMENDED for password hashing; SHOULD be unique per password
- [D-E1-F1] (SOURCED) f: parallelism `p` MUST be an integer from 1 to 2^24-1
- [D-E1-F1] (SOURCED) f: tag length `T` MUST be an integer number of bytes from 4 to 2^32-1
- [D-E1-F1] (SOURCED) f: memory `m` MUST be an integer number of kibibytes from 8*p to 2^32-1; actual blocks are `m` rounded down to a multiple of 4*p
- [D-E1-F1] (SOURCED) f: passes `t` MUST be an integer from 1 to 2^32-1
- [D-E1-F1] (SOURCED) f: version `v` MUST be one byte 0x13
- [D-E1-F1] (SOURCED) f: optional secret `K` and associated data `X`, each up to 2^32-1 bytes
- [D-E1-F1] (SOURCED) f: type `y` MUST be 0 (Argon2d), 1 (Argon2i) or 2 (Argon2id)
- [D-E1-F1] (SOURCED) b: Argon2id MUST be supported by any implementation of the RFC; Argon2d and Argon2i MAY be supported

### D-E1-F2 — Argon2 recommended profiles (RFC 9106 §7.4)

Class: SOURCED
Artifact: E1 §3.1 | URL: https://www.rfc-editor.org/rfc/rfc9106.txt | Retrieved: 2026-11-29
Access: as D-E1-F1
Acceptance check (proposed, unexecuted): the profile name used for an account is recorded beside the verifier so the key stays derivable after an upgrade.

- [D-E1-F2] (SOURCED) s: FIRST RECOMMENDED: Argon2id with t=1 and 2 GiB memory, "suggested as a default setting for all environments"
- [D-E1-F2] (SOURCED) s: SECOND RECOMMENDED: Argon2id with t=3 and 64 MiB memory, "suggested as a default setting for memory-constrained environments"
- [D-E1-F2] (SOURCED) st: same password with different salt, t, m, p or version produces a different key
- [D-E1-F2] (SOURCED) b: RFC 9106 defines the function, not a self-describing output string, so parameters must travel with the stored verifier

### D-E1-F3 — libsodium password-hashing profiles

Class: SOURCED
Artifact: E1 §3.2 | URL: https://doc.libsodium.org/password_hashing/default_phf (page as cited in E1: default password-hashing page) | Retrieved: 2026-11-29
Access: ISC per repository LICENSE (as recorded by E1)
Acceptance check (proposed, unexecuted): a profile is chosen per device class, and the choice is stored per account; verification fails loudly on profile mismatch.

- [D-E1-F3] (SOURCED) f: algorithm constant `crypto_pwhash_ALG_ARGON2ID13`, Argon2id version 1.3, available since libsodium 1.0.13
- [D-E1-F3] (SOURCED) f: `opslimit` bounds: `crypto_pwhash_OPSLIMIT_MIN`..`_MAX`; `memlimit` bounds: `MEMLIMIT_MIN`..`_MAX` (bytes of RAM)
- [D-E1-F3] (SOURCED) s: INTERACTIVE profile requires 64 MiB dedicated RAM
- [D-E1-F3] (SOURCED) s: MODERATE profile requires 256 MiB and about 0.7 s on a 2.8 GHz Core i7
- [D-E1-F3] (SOURCED) s: SENSITIVE profile requires 1024 MiB and about 3.5 s on the same CPU
- [D-E1-F3] (SOURCED) b: same key from same password requires same algorithm, salt, opslimit and memlimit; "these parameters must be stored for each user"
- [D-E1-F3] (SOURCED) f: stored verification string carries algorithm identifier, version, opslimit and memlimit
- [D-E1-F3] (SOURCED) u: the stated timings are for a desktop CPU and must not be transferred to phones [U]

### D-E1-F4 — ChaCha20-Poly1305 AEAD discipline (RFC 8439)

Class: SOURCED
Artifact: E1 §4.1 | URL: https://www.rfc-editor.org/rfc/rfc8439.txt | Retrieved: 2026-11-29
Access: as D-E1-F1
Acceptance check (proposed, unexecuted): a per-key nonce ledger rejects reuse before encryption, with a message budget well under the block limit.

- [D-E1-F4] (SOURCED) f: nonce is 96 bits, treated as three 32-bit little-endian words
- [D-E1-F4] (SOURCED) f: block-function additions are modulo 2^32 (counter space)
- [D-E1-F4] (SOURCED) f: the AEAD uses 256-bit keys and a 128-bit tag (128-bit keys and 8/12-round variants exist historically)
- [D-E1-F4] (SOURCED) b: the nonce "MUST not be repeated for the same key"
- [D-E1-F4] (SOURCED) f: stated limit: a single (key, nonce) combination limited to 2^32 blocks, or 256 GB; nonce space must be partitioned to avoid reuse
- [D-E1-F4] (SOURCED) st: one nonce reuse under one key breaks confidentiality for both messages and voids MAC protection on both

### D-E1-F5 — TLS 1.3 0-RTT properties (RFC 8446, partial capture)

Class: SOURCED
Artifact: E1 §4.2 | URL: https://www.rfc-editor.org/rfc/rfc8446.txt | Retrieved: 2026-11-29
Access: as D-E1-F1
Acceptance check (proposed, unexecuted): an offline-composed message queue never sends newly composed content as 0-RTT data on resume.

- [D-E1-F5] (SOURCED) b: 0-RTT exists and "the security properties for 0-RTT data are weaker"
- [D-E1-F5] (SOURCED) b: 0-RTT data "is not forward secret", encrypted solely under a key derived from the resumed secret
- [D-E1-F5] (SOURCED) b: 0-RTT data "cannot be duplicated within a connection"; the RFC devotes a section to anti-replay
- [D-E1-F5] (SOURCED) u: per-record nonce construction (§5.3), record size limits and the cipher-suite list were not captured [U]

### D-E1-F6 — MLS group end-to-end model (RFC 9420, partial capture)

Class: SOURCED
Artifact: E1 §5 | URL: https://www.rfc-editor.org/rfc/rfc9420.txt | Retrieved: 2026-11-29
Access: as D-E1-F1
Acceptance check (proposed, unexecuted): a member joining at epoch N cannot read epoch N-1 content unless keys were shared out of band.

- [D-E1-F6] (SOURCED) f: a group is "a logical collection of clients that share a common secret value at any given time"
- [D-E1-F6] (SOURCED) st: group state is a linear sequence of epochs, each depending on its predecessor; an epoch is a state where a specific set of authenticated clients hold shared cryptographic state
- [D-E1-F6] (SOURCED) f: a KeyPackage is a signed object describing identity and capabilities, including an HPKE key others can encrypt to
- [D-E1-F6] (SOURCED) f: a GroupInfo message carries the group context to new members
- [D-E1-F6] (SOURCED) b: the abstract claims forward secrecy and post-compromise security for groups
- [D-E1-F6] (SOURCED) st: a membership change advances the epoch and rotates the group secret; a device offline across many epochs needs a catch-up path, not a stored message key
- [D-E1-F6] (SOURCED) u: key schedule, Welcome/Commit formats and the exact PCS wording were not captured [U]

### D-E1-F7 — NIST SP 800-57 vocabulary (abstract only)

Class: SOURCED
Artifact: E1 §6 | URL: https://www.nist.gov/open/copyright-fair-use-and-licensing-statements-srd-data-software-and-technical-series-publications (licence); SP 800-57 Pt 1 Rev 5 landing page (abstract) | Retrieved: 2026-11-29
Access: US Government work, not subject to US copyright, may be subject to foreign copyright, provided AS IS
Acceptance check (proposed, unexecuted): none; the row supplies vocabulary only, and no numeric requirement is asserted.

- [D-E1-F7] (SOURCED) f: the document covers security-service definitions, algorithm and key-type specifications, protection requirements per key type, and key-management functions
- [D-E1-F7] (SOURCED) f: publication May 2020; supersedes Rev. 4
- [D-E1-F7] (SOURCED) u: nothing beyond the abstract was read; no NIST number is asserted anywhere in E1 [U]

### D-E1-F8 — WebCrypto key-handling constraints (W3C WebCrypto API)

Class: SOURCED
Artifact: E1 §7 | URL: https://www.w3.org/TR/WebCryptoAPI/ | Retrieved: 2026-11-29
Access: W3C Software and Document License 2023 (attribution-style, no fee)
Acceptance check (proposed, unexecuted): a browser build documents that non-extractable keys are not at-rest protection, and the claim never appears in UI copy.

- [D-E1-F8] (SOURCED) f: `extractable` indicates whether raw keying material may be exported; a non-extractable key cannot be exported by script
- [D-E1-F8] (SOURCED) b: a `CryptoKey` may be shared across origins via structured clone; once shared, the source origin cannot restrict or revoke access
- [D-E1-F8] (SOURCED) st: deserializing a key object as a different type may expose key material that should stay hidden (including when `[[extractable]]` is false)
- [D-E1-F8] (SOURCED) b: the spec defines no key-storage mechanism; without deliberate persistence (e.g. IndexedDB), keys live only for the current page
- [D-E1-F8] (SOURCED) b: no normative guarantee that key material will not be persisted to disk, possibly unencrypted, or be inaccessible to same-privilege local actors
- [D-E1-F8] (SOURCED) b: same scheme+host+port shares one storage partition regardless of path
- [D-E1-F8] (SOURCED) st: consequences E1 draws: non-extractable stops script exfiltration but not a local attacker reading the profile; page-scoped keys vanish on navigation; structured-clone sharing is one-way

### D-E1-F9 — SQLCipher page-level at-rest encryption (Community edition)

Class: SOURCED
Artifact: E1 §8 | URLs: https://www.zetetic.net/sqlcipher/design/ ; https://www.zetetic.net/sqlcipher/ | Retrieved: 2026-11-29
Access: Community edition described as "Open Source license" without the licence name on the page read [U]; Commercial/Enterprise/Enterprise FIPS tiers exist with features and up-to-4x performance claims not in Community
Acceptance check (proposed, unexecuted): a wrong passphrase and a tampered page surface as two distinct UI failure states (key-derivation failure vs MAC verification failure).

- [D-E1-F9] (SOURCED) f: each database page is encrypted and decrypted individually; default page size 4096 bytes, adjustable at runtime
- [D-E1-F9] (SOURCED) f: each page has its own random CSPRNG initialization vector, stored at the end of the page
- [D-E1-F9] (SOURCED) b: IVs are regenerated on write so the same IV is not reused on subsequent writes of the same page data
- [D-E1-F9] (SOURCED) b: every page write includes an HMAC-SHA512 of ciphertext and IV at the page end; the MAC is checked on read; tampering surfaces as an error, not silent plaintext
- [D-E1-F9] (SOURCED) f: passphrase initialization derives key data with PBKDF2-HMAC-SHA512; a unique random salt sits in the first 16 bytes of the file
- [D-E1-F9] (SOURCED) s: default KDF iteration count 256,000, changeable at runtime via `PRAGMA kdf_iter`
- [D-E1-F9] (SOURCED) f: the page-HMAC key differs from the encryption key; derived from it via PBKDF2 with 2 iterations and a variation of the database salt
- [D-E1-F9] (SOURCED) st: page size, kdf_iter and passphrase are per-database settings; a database created with one kdf_iter cannot be opened with another unless the value is known
- [D-E1-F9] (SOURCED) st: the file is self-describing for the salt (first bytes) but not for the iteration count

### D-E1-F10 — libsodium sealed boxes

Class: SOURCED
Artifact: E1 §9 | URL: https://doc.libsodium.org/public-key_cryptography/sealed_boxes | Retrieved: 2026-11-29
Access: ISC per repository LICENSE (as recorded by E1)
Acceptance check (proposed, unexecuted): a shared item delivered by sealed box carries no sender identity, and the UI states that sender authentication was deliberately given up.

- [D-E1-F10] (SOURCED) b: sealed boxes anonymously send messages to a recipient given only their public key
- [D-E1-F10] (SOURCED) f: construction uses `crypto_box`: X25519 with XSalsa20-Poly1305
- [D-E1-F10] (SOURCED) f: wire format: ephemeral_pk ‖ box(m, recipient_pk, ephemeral_sk, nonce=blake2b(ephemeral_pk ‖ recipient_pk))
- [D-E1-F10] (SOURCED) b: the ephemeral secret key is erased right after encryption
- [D-E1-F10] (SOURCED) st: the nonce is derived, not random, so there is no nonce to store or reuse; ciphertext exceeds plaintext by the ephemeral public key plus the MAC

### D-E1-P1 — Layered key model (proposal)

Class: PROPOSED
Artifact: E1 §10 [INF] | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): each of the four keystore states is reachable and named in the model: unlocked, locked, recoverable, destroyed.

- [D-E1-P1] (PROPOSED) st: a device-generated data key encrypts the local store; states: unlocked / locked (data key in memory only) / recoverable (wrapped by recovery key) / destroyed (data key deleted, ciphertext unrecoverable)
- [D-E1-P1] (PROPOSED) b: a password-derived key (Argon2id, profile recorded per account) wraps the data key; a recovery key wraps the same data key for export
- [D-E1-P1] (PROPOSED) b: Argon2 parameters and salt are stored beside the wrapped key, as RFC 9106 and libsodium's portability note require

### D-E1-P2 — Sharing and sync key model (proposal)

Class: PROPOSED
Artifact: E1 §10 [INF] | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): a membership change in a persistent group is recorded as an epoch boundary with old content not retroactively readable.

- [D-E1-P2] (PROPOSED) b: each device holds its own keypair; one-way sharing uses a sealed box; a persistent study group with membership changes uses an MLS group
- [D-E1-P2] (PROPOSED) st: membership change = epoch boundary: new member gets a KeyPackage, existing members send a Welcome, old messages not retroactively readable
- [D-E1-P2] (PROPOSED) b: a device offline beyond an epoch re-syncs rather than relying on a stored message key
- [D-E1-P2] (PROPOSED) s: TLS 1.3 for transport with 0-RTT disabled for newly composed content
- [D-E1-P2] (PROPOSED) b: browser build holds session keys as non-extractable WebCrypto keys while accepting the spec's local-attacker caveat; non-extractability is never presented as at-rest protection

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: the robots.txt and access-record table rows — provenance metadata, folded into each row's Access field
- [AUDIT] (AUDIT) x: primitives named but not read (AES-GCM, HKDF, Ed25519/X25519, age, OpenPGP, HPKE, OPAQUE) — no claims to decompose; listed only as [U] gaps
- [AUDIT] (AUDIT) x: "per-state behaviour worth designing around" paragraphs — analysis restating row content; their enforceable content is carried as st-tagged lines on the rows
- [AUDIT] (AUDIT) x: the file's own raw-counts section — bookkeeping, not behavior
- [AUDIT] (AUDIT) x: Argon2 timing transfer to mobile — kept as one [U] line on D-E1-F3, not a separate row

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged
- Cross-file flags: RFC licence gap text is shared boilerplate with decompositions 04–06 (same IETF notice); each file's rows cite their own artifacts, no feature-level overlap claimed with other Batch 1 files
