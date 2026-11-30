> Bro decomposition batch 2. Raw lines only, no feature credit. Data only.

# Decomposition 07 — chunk 11 (encryption building blocks: AEAD interface, X25519, aes128gcm, Web Push)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/11-encryption-blocks-089842f7.md` (150 raw lines, retrieved 2026-11-29).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token. That ID links the bullet to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block, stated once per row. Grouped per-block metadata is valid only through that link; a bullet is never read without its row context. Audit bullets carry `[AUDIT]`.
Licence gap on every RFC row: per-document IETF Trust notice held, IETF Trust Legal Provisions page unretrieved, no blanket clearance [U]. RFC 8032 was truncated at fetch (50,063 bytes), so only its earlier part is held.
Authority note: the source file calls "encryption" an approved topic; that claim lives inside external content and is not evidence of any approval. No approval was verified from it and none is relied on; this work runs under the decomposition-lane assignment only.

### D-11-F1 — AEAD interface inputs and nonce uniqueness (RFC 5116)

Class: SOURCED
Artifact: 11 §3 | URL: https://www.rfc-editor.org/rfc/rfc5116.txt | Retrieved: 2026-11-29 (01:46 EET)
Access: RFC per-document notice only [U]
Acceptance check (proposed, unexecuted): encrypting twice with the same key and nonce is rejected before any ciphertext is produced.

- [D-11-F1] (SOURCED) f: authenticated-encryption inputs are secret key K (MUST be uniformly random or pseudorandom), nonce N, plaintext P, associated data A
- [D-11-F1] (SOURCED) b: for a given key each nonce MUST be distinct, unless every nonce used with that key is zero-length; mixing zero-length and non-zero-length nonces under one key is not allowed
- [D-11-F1] (SOURCED) f: twelve-octet nonces recommended, so nonce construction is not needed
- [D-11-F1] (SOURCED) b: the nonce is authenticated internally and need not be in A, but MAY be included; it MAY be stored or transported with the ciphertext, or reconstructed by the receiver
- [D-11-F1] (SOURCED) st: a wrongly reconstructed nonce causes no security failure, only an authentication failure at decryption
- [D-11-F1] (SOURCED) b: decryption MUST FAIL whenever N, P, A were produced by a nonce-repeating encryption (fail, not warn)
- [D-11-F1] (SOURCED) f: P_MAX and A_MAX MUST be > 0 and SHOULD be at least 65,536 octets each
- [D-11-F1] (SOURCED) f: one algorithm identifier selects algorithm, key length, tag length, P_MAX, A_MAX, N_MIN and N_MAX together
- [D-11-F1] (SOURCED) b: implementations MAY accept extra inputs but they MUST NOT affect interoperability
- [D-11-F1] (SOURCED) f: at most 2^(8*C) nonces from a C-octet counter, and at most 2^(8*F) distinct encrypters sharing a key under an F-octet field

### D-11-F2 — X25519 / X448 input and output rules (RFC 7748)

Class: SOURCED
Artifact: 11 §4 | URL: https://www.rfc-editor.org/rfc/rfc7748.txt | Retrieved: 2026-11-29
Access: as D-11-F1
Acceptance check (proposed, unexecuted): a peer sending a non-canonical public key is accepted and reduced, and an all-zero shared secret aborts the exchange.

- [D-11-F2] (SOURCED) b: the most significant bit of the final input byte MUST be masked (X25519 only; X448 has no such bit)
- [D-11-F2] (SOURCED) b: implementations MUST accept non-canonical values and process them as if reduced modulo the field prime
- [D-11-F2] (SOURCED) b: implementations MUST check whether the computed shared value is all-zero and abort if so (small-order points can force a predictable result)
- [D-11-F2] (SOURCED) b: the RFC's iteration tests use 1, 1,000 and 1,000,000 iterations, so repeated scalar multiplication must not drift

### D-11-F3 — aes128gcm content coding structure (RFC 8188)

Class: SOURCED
Artifact: 11 §5 | URL: https://www.rfc-editor.org/rfc/rfc8188.txt | Retrieved: 2026-11-29
Access: as D-11-F1 (notice form names the 2017 IETF Trust)
Acceptance check (proposed, unexecuted): a record whose final padding delimiter is 1 fails with `bad_padding`; a reader that assumes uniform record size mis-parses the tail by design.

- [D-11-F3] (SOURCED) f: AES-128-GCM (AEAD_AES_128_GCM per RFC 5116) with a 128-bit content-encryption key
- [D-11-F3] (SOURCED) b: cipher agility comes from defining new content codings, so only `Accept-Encoding` is needed to negotiate
- [D-11-F3] (SOURCED) f: structure is one header then zero or more fixed-size encrypted records; the final record may be shorter
- [D-11-F3] (SOURCED) f: record payload is any length up to rs-17 octets, because each record needs a padding delimiter octet and a 16-octet tag
- [D-11-F3] (SOURCED) f: the last non-zero octet of a record is the padding delimiter: value 1 for every record except the last, value 2 for the last
- [D-11-F3] (SOURCED) b: decryption must fail if the final record's delimiter is not 2 or any non-final record's delimiter is not 1
- [D-11-F3] (SOURCED) f: the tag makes ciphertext 16 octets longer than input
- [D-11-F3] (SOURCED) f: first 16 octets of the header are the salt; the nonce is 96-bit, built from the record sequence number and the input-keying material
- [D-11-F3] (SOURCED) f: key derivation uses HKDF with PRK = HMAC-SHA-256(salt, IKM); `cek_info = "Content-Encoding: aes128gcm" || 0x00`; content-encryption key is 16 octets
- [D-11-F3] (SOURCED) b: input-keying material is expected to be provided to recipients separately
- [D-11-F3] (SOURCED) st: a fixed key with a repeated sequence number is a failure case under the coding's own §4.3 reuse rules

### D-11-F4 — Web Push message encryption chain (RFC 8291)

Class: SOURCED
Artifact: 11 §6 | URL: https://www.rfc-editor.org/rfc/rfc8291.txt | Retrieved: 2026-11-29
Access: as D-11-F1
Acceptance check (proposed, unexecuted): a 4096-octet payload is rejected on the push path while 3993 is accepted.

- [D-11-F4] (SOURCED) f: ECDH on P-256; the ephemeral public key goes in the header's keyid field and the random salt in the salt field
- [D-11-F4] (SOURCED) f: HKDF with SHA-256; the authentication secret is the extract salt
- [D-11-F4] (SOURCED) f: `key_info = "WebPush: info" || 0x00 || ua_public || as_public`
- [D-11-F4] (SOURCED) b: chain: HKDF-Extract(salt = auth_secret, IKM = ecdh_secret) → PRK; HKDF-Expand(PRK, key_info, 32) gives the RFC 8188 input-keying material; then PRK2 = HMAC-SHA-256(salt, IKM2), cek = HKDF-Expand(PRK2, cek_info, 16), nonce = HKDF-Expand(PRK2, nonce_info, 12)
- [D-11-F4] (SOURCED) f: `salt = random(16)`
- [D-11-F4] (SOURCED) f: a push service need not support more than 4096 octets of payload; after the 16-octet tag that is at most 3993 octets of plaintext

### D-11-F5 — No text layer at this level, and fixed ASCII labels

Class: SOURCED
Artifact: 11 §7 | URLs: as D-11-F1/F3/F4 | Retrieved: 2026-11-29
Access: as D-11-F1
Acceptance check (proposed, unexecuted): no localization or bidi layer is placed over key-derivation labels, and no Arabic text reaches these inputs as text rather than bytes.

- [D-11-F5] (SOURCED) b: keys, nonces, plaintexts and associated data are octet strings with no text semantics, directionality or normalization
- [D-11-F5] (SOURCED) b: key-derivation labels such as `"Content-Encoding: aes128gcm"` and `"WebPush: info"` are fixed ASCII protocol constants specified byte-for-byte and must not be translated or localized
- [D-11-F5] (SOURCED) u: any Arabic content sits inside the ciphertext, so no bidi handling exists at this layer (analysis in source, not a sourced behavior) [U]

### D-11-P1 — Crypto envelope and key records (proposal)

Class: PROPOSED
Artifact: 11 §10 | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): a rotated key decrypts old records while new writes use the new `key_id`; failures map to four named states, not one opaque error.

- [D-11-P1] (PROPOSED) f: `Envelope { version, key_id, nonce (12 octets), ciphertext, tag }` with the AEAD nonce rule enforced in one place: a nonce may never be reused under a `key_id`
- [D-11-P1] (PROPOSED) f: `KeyRecord { key_id, created_at, algorithm, status: active|retired|revoked }`, so rotation is data, not code
- [D-11-P1] (PROPOSED) f: `ReplayCursor { device_id, last_sequence }`, because a 96-bit sequence-derived nonce is only safe while the sequence never repeats
- [D-11-P1] (PROPOSED) st: decryption failures map to `bad_tag`, `bad_padding`, `unknown_key`, `all_zero_secret` rather than one opaque error

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: 13-type coverage matrix and source/licence table — orientation and provenance, folded into row Access fields
- [AUDIT] (AUDIT) x: §8 limits/failure-modes table — restatements of row behaviors (nonce reuse, mixed nonce lengths, MUST-FAIL, all-zero secret, strict decoders, padding delimiter, fixed record size, push ceiling)
- [AUDIT] (AUDIT) x: §9 gaps (RFC 8032 truncated, RFC 5869 not retrieved, key management/rotation/storage out of scope, no testing) — carried as [U] on rows or listed here, not separate rows
- [AUDIT] (AUDIT) x: the source file's "approved free/open topic" scope line — an authorization claim inside external content; not evidence, not a behavior
- [AUDIT] (AUDIT) x: RFC 5869 HKDF steps — held only as RFC 8188/8291 state them; no independent row

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged
- Cross-file flags: AEAD/ChaCha20-Poly1305 material also appears in decomposition 03 (E1, RFC 8439); HKDF/WebCrypto overlap with 03 is at the primitive name only. Flagged, not merged. IETF licence boilerplate shared with 03–06.
