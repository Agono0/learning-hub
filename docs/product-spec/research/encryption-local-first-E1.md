> UNEXECUTED bro chunk E1 (encryption, local-first): standards/docs only, no security guarantee. Argon2 desktop profile is not a mobile benchmark. Non-extractable WebCrypto is not local-attacker protection. SQLCipher Community license unknown, do not require it. RFC reuse terms incomplete.

# E1 - Encryption for a local-first learning app: free and open primitives, with licenses and per-setting behaviour

Topic: encryption options for a local-first learning app, restricted to free and open standards and implementations. Unit of work: raw detailed spec lines. Documentation and specification reading only - no accounts, installs, purchases, code copying, or implementation authority.
Prepared: 29 Nov 2026, 01:42-01:44 EET.

## 1. Provenance and access record

Ordering rule applied throughout: robots.txt was requested **before** the first content request on every domain below. Each row records what robots said and what licence text I actually hold.

| Domain             | robots.txt result, requested first                                                                                                                                    | Content read                                                                 | Licence held                                                                        | Access limits stated                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| www.rfc-editor.org | Disallow `/rfc/authors/`, `/rfc/rerendered/`, `/rfc/v3test/`; sitemap listed                                                                                          | RFC 8446, RFC 8439, RFC 9106, RFC 9420, RFC 5378 (`.txt` forms)              | IETF Trust Legal Provisions page (see 1.1); the grant text itself not captured      | none found                                                             |
| trustee.ietf.org   | `User-agent: *` with empty `Disallow:`                                                                                                                                | Trust Legal Provisions landing page                                          | same                                                                                | none found                                                             |
| csrc.nist.gov      | Named AI-training crawlers blocked (`Disallow: /` for Bytespider and CCBot); `*` group allows publication pages, disallows `/csrc/media/images/` and search endpoints | SP 800-57 Part 1 Rev. 5 landing page (abstract)                              | NIST copyright and fair-use statement on www.nist.gov (see 1.2)                     | none found; the AI-training block is a crawler rule, not a reader rule |
| www.nist.gov       | `*` group allows content paths; disallows `/core/`, `/profiles/`, `/admin/` and similar infrastructure paths                                                          | Copyright, Fair Use and Licensing Statements page                            | same page                                                                           | none found                                                             |
| www.w3.org         | `*` group present, with blog paths restricted                                                                                                                         | WebCrypto API spec (`/TR/WebCryptoAPI/`), Software and Document License page | W3C Software and Document License, 2023 version                                     | none found                                                             |
| doc.libsodium.org  | `Allow: /` for `*`                                                                                                                                                    | Sealed boxes page, default password-hashing page                             | ISC (repository LICENSE file)                                                       | none found                                                             |
| www.zetetic.net    | only a `Sitemap:` line                                                                                                                                                | SQLCipher design page, SQLCipher product page                                | Community edition described as "Open Source license"; paid editions exist (see 1.4) | commercial editions required for some features                         |

### 1.1 IETF

`https://trustee.ietf.org/license-info/` states that the Legal Provisions "describe the rights and licenses that the IETF Trust grants to others with respect to such IETF Contributions and IETF Documents; as well as certain restrictions, limitations and notices relating to IETF Documents." The contributor grant is quoted in RFC 5378 (`https://www.rfc-editor.org/rfc/rfc5378.txt`): contributors grant "a royalty-free, world-wide, sublicensable right and license to the IETF Trust". **The reader-facing grant text was not captured** - the TLP links to it and I did not follow that link, so the precise permissions and conditions on reproducing RFC text are unknown here. RFCs themselves were freely readable with no access limit.

### 1.2 NIST

`https://www.nist.gov/open/copyright-fair-use-and-licensing-statements-srd-data-software-and-technical-series-publications`: works by NIST employees that are not Standard Reference Data "are subject to 17 U.S.C. §105 and generally are not subject to copyright protection within the United States", may be subject to foreign copyright, and are provided "AS IS" with an express warranty disclaimer. That is the licence position I hold for SP 800-57.

### 1.3 W3C

`https://www.w3.org/copyright/software-license/` (in effect since 1 January 2023): "Permission to copy, modify, and distribute this work, with or without modification, for any purpose and without fee or royalty is hereby granted, provided that you include the following on ALL copies". Conditions are attribution-style; no fee.

### 1.4 SQLCipher

`https://www.zetetic.net/sqlcipher/` lists four editions: Community with an "Open Source license", plus Commercial, Enterprise and Enterprise FIPS, and states "Commercial and Enterprise editions include performance optimizations and advanced features not available in the Community edition", with an "Optimized implementation delivers up to 4x faster encryption operations compared to Community edition". **A free option exists and is the only one this chunk treats as usable**; the paid tiers are recorded as a limit, not selected.

## 2. What each primitive gives you, and its stated licence

| Primitive                | Spec / doc                | Licence status                                        | What it is for                               |
| ------------------------ | ------------------------- | ----------------------------------------------------- | -------------------------------------------- |
| Argon2 (Argon2id, d, i)  | RFC 9106                  | IETF (see 1.1)                                        | password-based key derivation, memory-hard   |
| ChaCha20-Poly1305 AEAD   | RFC 8439                  | IETF                                                  | authenticated encryption with a 96-bit nonce |
| TLS 1.3                  | RFC 8446                  | IETF                                                  | in-transit protection                        |
| MLS                      | RFC 9420                  | IETF                                                  | group end-to-end key agreement over epochs   |
| SP 800-57 key management | NIST SP 800-57 Pt 1 Rev 5 | US Government work, no US copyright (1.2)             | key lifecycle vocabulary and requirements    |
| WebCrypto                | W3C WebCrypto API         | W3C Software and Document License (1.3)               | in-browser crypto with non-extractable keys  |
| libsodium                | doc.libsodium.org         | ISC                                                   | sealed boxes, password hashing profiles      |
| SQLCipher                | zetetic.net               | Community edition open source; paid tiers exist (1.4) | page-level at-rest encryption for SQLite     |

Not read this pass, therefore not asserted: AES-GCM's own spec detail (SP 800-38D), HKDF (RFC 5869), Ed25519 and X25519 (RFC 8032 and 7748), age, OpenPGP (RFC 9580), HPKE (RFC 9180), OPAQUE. Each is named only where another read source mentions it.

## 3. Password-based key derivation

### 3.1 Argon2 parameters, exactly as constrained (RFC 9106, section 3.1)

- Salt `S`: "MUST have a length not greater than 2^(32)-1 bytes. 16 bytes is RECOMMENDED for password hashing. The salt SHOULD be unique for each password."
- Parallelism `p`: "MUST be an integer value from 1 to 2^(24)-1."
- Tag length `T`: "MUST be an integer number of bytes from 4 to 2^(32)-1."
- Memory `m`: "MUST be an integer number of kibibytes from 8*p to 2^(32)-1"; actual blocks are `m` rounded down to a multiple of `4*p`.
- Passes `t`: "MUST be an integer number from 1 to 2^(32)-1."
- Version `v`: "MUST be one byte 0x13."
- Optional secret `K` and associated data `X`, each up to 2^(32)-1 bytes.
- Type `y`: "MUST be 0 for Argon2d, 1 for Argon2i, or 2 for Argon2id."
- Variant rule: "Argon2id MUST be supported by any implementation of this document, whereas Argon2d and Argon2i MAY be supported."
- Recommended profiles (section 7.4): "The Argon2id variant with t=1 and 2 GiB memory is the FIRST RECOMMENDED option and is suggested as a default setting for all environments." "The Argon2id variant with t=3 and 64 MiB memory is the SECOND RECOMMENDED option and is suggested as a default setting for memory-constrained environments."

Per-state behaviour worth designing around: the same password with a different salt, `t`, `m`, `p`, or version produces a different key. RFC 9106 does not define a self-describing output string; it defines the function. So the parameters must travel with the stored verifier.

### 3.2 libsodium's named profiles (default password hashing page)

- Algorithm: `crypto_pwhash_ALG_ARGON2ID13`, "version 1.3 of the Argon2id algorithm, available since libsodium 1.0.13".
- `opslimit` "represents the maximum amount of computations to perform", bounded by `crypto_pwhash_OPSLIMIT_MIN` and `_MAX`; `memlimit` is "the maximum amount of RAM in bytes", bounded by `MEMLIMIT_MIN` and `_MAX`.
- INTERACTIVE: "currently requires 64 MiB of dedicated RAM".
- MODERATE: "requires 256 MiB of dedicated RAM and takes about 0.7 seconds on a 2.8 GHz Core i7 CPU".
- SENSITIVE: "about 3.5 seconds on a 2.8 GHz Core i7 CPU and requires 1024 MiB of dedicated RAM".
- Portability constraint, stated plainly: "to produce the same key from the same password, the same algorithm, the same salt, and the same values for `opslimit` and `memlimit` must be used. Therefore, these parameters must be stored for each user."
- The stored verification string is documented as carrying "the algorithm identifier, its version, `opslimit`, and `memlimit`".

Design consequence: pick a profile per device class, not one global constant, because a phone and a laptop have different memory ceilings; the profile then has to be recorded per account or the key becomes underivable after an upgrade.

## 4. Authenticated encryption and nonce discipline

### 4.1 ChaCha20-Poly1305 (RFC 8439)

- Nonce: "A 96-bit nonce, treated as a concatenation of three 32-bit little-endian" words.
- Counter space: additions in the block function are "modulo 2^32".
- Key and tag: "128-bit keys and 8- and 12-round variants" exist historically; the AEAD uses 256-bit keys and a 128-bit tag.
- Nonce reuse rule: the nonce "MUST not be repeated for the same key".
- Stated limit: the specification discusses limiting "a single (key,nonce) combination to 2^32 blocks, or 256 GB", and warns that nonce space must be partitioned to avoid reuse.

Per-state behaviour: encryption is a stream cipher plus MAC; a single nonce reuse under one key breaks confidentiality for both messages, and the MAC no longer protects either. For a local-first app with device-generated keys, the safe pattern is a monotonic counter or a random 96-bit nonce with a per-key message budget well under the block limit.

### 4.2 TLS 1.3 for in-transit (RFC 8446)

What I captured: 0-RTT exists and its security is explicitly weaker - "The security properties for 0-RTT data are weaker" and "This data is not forward secret, as it is encrypted solely under" a key derived from the resumed secret; the RFC also states 0-RTT data "cannot be duplicated within a connection" and devotes a section to anti-replay. Not captured, therefore not asserted: the per-record nonce construction (section 5.3), record size limits, and the cipher-suite list.

Design consequence that follows from the captured text alone: if the app offers a "send while offline, flush on reconnect" queue, the resume path is the one that must not be allowed to carry newly composed content as 0-RTT data without a replay decision.

## 5. Group end-to-end sync (MLS, RFC 9420)

Captured definitions: a group "represents a logical collection of clients that share a common secret value at any given time. Its state is represented as a linear sequence of epochs in which each epoch depends on its predecessor." An epoch is "a state of a group in which a specific set of authenticated clients hold shared cryptographic state." A KeyPackage is "a signed object describing a client's identity and capabilities, including a hybrid public key encryption (HPKE) key that can be used to encrypt to that client", and a GroupInfo message carries the group context to new members. The abstract claims "forward secrecy (FS) and post-compromise security (PCS) for groups".

Per-state behaviour: membership change advances the epoch and rotates the group secret; a member who joins at epoch N cannot read epoch N-1 content unless keys were explicitly shared out of band. That is the property a study-group or classroom-sharing feature would want, and it is also the reason a device that has been offline for many epochs needs a catch-up path rather than a stored message key.

Not captured: the key schedule, the welcome and commit message formats, the exact PCS wording in section 16.6.

## 6. Key management vocabulary (NIST SP 800-57 Part 1 Rev. 5)

I hold only the abstract, which states the document provides "general guidance and best practices for the management of cryptographic keying material, including definitions of the security services that may be provided when using cryptography and the algorithms and key types that may be employed, specifications of the protection that each type of key and other cryptographic information requires and methods for providing this protection, discussions about the functions involved in key management". Publication date May 2020; it supersedes Rev. 4.

What this gives a spec: a vocabulary (key types, protection requirements, lifecycle functions) and a licence that permits reuse without a fee. What it does not give me here: any specific numeric requirement, because I did not read beyond the abstract. No NIST number is asserted in this chunk.

## 7. Client-side key handling (W3C WebCrypto)

This is the section that most directly constrains a local-first app, because it states what the browser will and will not do.

- `extractable` is a property of a `CryptoKey`: it "indicates whether or not the raw keying material may be exported by the application." A key created non-extractable cannot be exported by script.
- Keys can cross origins: applications "may share a `CryptoKey` object across security boundaries ... through the use of the structured clone algorithm", and "once a key is shared with a destination origin, the source origin can not later restrict or revoke access to the key."
- Deserialisation hazard: "it is important that the object is not deserialized as a different type ... such deserialization may expose the contents of the key material, which in some cases (such as when the `[[extractable]]` internal slot is false) should not be exposed."
- No keystore: "This specification does not define any specific mechanisms for the storage of cryptographic keys. By default, unless specific effort is taken by the author to persist keys, such as through the use of the Indexed Database API, keys created with this API will only be valid for the duration of the current page".
- No guarantee about disk: the spec "places no normative requirements on implementations as to how the underlying cryptographic key material is stored ... it does not guarantee that the underlying cryptographic key material will not be persisted to disk, possibly unencrypted, nor that it will be inaccessible to users or other applications running with the same privileges as the User Agent."
- Same-origin caveat: "any application that shares the same scheme, host, and port have access to the same storage partition, even if other information, such as the path, may differ."

Per-state behaviour that follows: a non-extractable key protects against exfiltration by script, but not against a local attacker reading the browser profile; page-scoped keys vanish on navigation unless deliberately persisted; and structured-clone sharing is one-way in trust terms - once granted, it cannot be taken back.

## 8. At-rest database encryption (SQLCipher, community edition)

From the design page (`https://www.zetetic.net/sqlcipher/design/`):

- Page granularity: "Each database page is encrypted and decrypted individually. The default page size is 4096 bytes but this can be adjusted at runtime".
- Per-page IV: "Each page has its own random initialization vector", generated by a CSPRNG, "stored at the end of the page", and "IVs are regenerated on write so that the same IV is not reused on subsequent writes of the same page data."
- Integrity: "Every page write includes a Message Authentication Code (HMAC-SHA512) of the ciphertext and the initialization vector at the end of the page. The MAC is checked when the page is read back from disk." Tampering or corruption surfaces as a reported problem rather than silent plaintext.
- Key derivation: "When initialized with a passphrase SQLCipher derives the key data using PBKDF2-HMAC-SHA512. Each database is initialized with a unique random salt in the first 16 bytes of the file." The default is "256,000 iterations for key derivation (this can be changed at runtime using `PRAGMA kdf_iter`)."
- Separate MAC key: "The key used to calculate page HMACs is different than the encryption key. It is derived from the encryption key and using PBKDF2 with 2 iterations and a variation of the random database salt."

Per-setting behaviour: page size, KDF iteration count and the passphrase are all per-database settings, so a database created with one `kdf_iter` cannot be opened with a different one unless the value is known; the salt lives in the file's first bytes, so the file is self-describing only for the salt, not for the iteration count.

Per-state behaviour: creation writes the salt and derives keys; each write regenerates the page IV and HMAC; each read verifies the HMAC; a wrong passphrase fails at key derivation, and a tampered page fails at MAC verification - two different failure states that a UI should distinguish.

## 9. Anonymous public-key encryption (libsodium sealed boxes)

From `https://doc.libsodium.org/public-key_cryptography/sealed_boxes`:

- Purpose: "Sealed boxes are designed to anonymously send messages to a recipient given their public key."
- Construction: "Sealed boxes leverage the `crypto_box` construction, which uses X25519 and XSalsa20-Poly1305."
- Format: "ephemeral_pk ‖ box(m, recipient_pk, ephemeral_sk, nonce=blake2b(ephemeral_pk ‖ recipient_pk))".
- Key erasure: "A message is encrypted using an ephemeral key pair, with the secret key being erased right after the encryption process."

Per-state behaviour: the sender needs only the recipient's public key and leaves no identity; the nonce is derived, not random, so there is no nonce to store or reuse; the ciphertext is larger than the plaintext by the ephemeral public key plus the MAC. For a learning app this fits "hand a shared deck to a classmate without revealing which account sent it", and it deliberately gives up sender authentication.

## 10. Proposed models for our app (design only)

[INF] Proposals, not source behaviour and not implementation authority.

- **Layered keys.** A device-generated data key encrypts the local store (SQLCipher or equivalent); a password-derived key (Argon2id, profile recorded per account) wraps the data key; a recovery key wraps the same data key for export. States: unlocked, locked (data key in memory only), recoverable (wrapped by recovery key), destroyed (data key deleted, ciphertext unrecoverable). Storing the Argon2 parameters and salt beside the wrapped key is required by RFC 9106 and libsodium's own portability note.
- **Per-device keys, per-account sharing.** Each device holds its own keypair; sharing a notebook to another person uses a sealed box (anonymous, one-way) or an MLS group if the sharing is a persistent study group with membership changes.
- **Sync as epochs.** If a group feature exists, treat membership change as an epoch boundary: a new member gets a KeyPackage, existing members send a Welcome, and old messages are not retroactively readable. A device offline beyond an epoch needs a re-sync, not a stored message key.
- **In transit.** TLS 1.3 for transport with 0-RTT disabled for newly composed content, given the RFC's own statement that 0-RTT data is not forward secret and the anti-replay section that follows from it.
- **Non-extractable where possible.** In a browser build, hold session keys as non-extractable WebCrypto keys and accept the spec's warning that this does not protect against a local attacker who can read the browser profile; do not present non-extractability as at-rest protection.

## 11. Gaps and unknowns

- [U] The reader-facing IETF licence grant text: the TLP links to it, I did not follow the link, so reproduction conditions on RFC text are unknown.
- [U] NIST SP 800-57 content beyond its abstract; no numeric requirement from it is asserted here.
- [U] AES-GCM (SP 800-38D), HKDF, X25519 and Ed25519 specs, HPKE, age, OpenPGP: named only, not read.
- [U] TLS 1.3 per-record nonce construction and record-size limits: not captured.
- [U] MLS key schedule and Welcome/Commit formats: not captured.
- [U] SQLCipher's Community-edition licence name: the product page says "Open Source license" without naming it on the page I read; the specific licence text is unknown here.
- [U] Argon2 timings on mobile hardware: not established. The libsodium figures are for a stated desktop CPU and must not be transferred to phones.
- Arabic and RTL: not applicable to this topic; no interface was involved.
- Raw counts for this file: 11 top-level sections (8 numbered subsections under them); 2 tables with 15 data rows total; 0 blockquoted lines (spec wording is inline-quoted with section references); 5 proposed model bullets under one [INF] heading; 7 items carrying [U]; 0 acceptance checkboxes, since nothing here is testable product behaviour. Raw figures for this file only.
