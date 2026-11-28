> Provisional bro chunk Encryption11 (RFC AEAD, X25519, content encryption, WebPush). Overlaps E1, dedupe.

# Chunk 11 — Encryption building blocks for local and server sync

Scope: approved free/open topic "encryption". IETF Standards Track RFCs only. No accounts, installs, purchases, code copying, implementation or testing. Retrieval date 2026-11-29 (EET).

Unit: one raw detailed spec line = one field, limit, input/output rule or precondition an implementer must reproduce, with its source. No padding; nothing repeated from chunks 08–10.

## 1. Coverage by the 13 types

| #   | Type                   | What this chunk holds                                                                                                                              |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Admin / billing        | Nothing.                                                                                                                                           |
| 2   | Accessibility          | Nothing.                                                                                                                                           |
| 3   | Offline                | Indirect: these primitives are what make queued offline writes safe to replay, via nonce/sequence rules. Sections 3–6.                             |
| 4   | Security / privacy     | The whole chunk: AEAD interface rules, key/nonce uniqueness, all-zero shared-secret rejection, content-coding key derivation.                      |
| 5   | Integrations           | Moderate: the aes128gcm content coding is an HTTP content coding negotiated by Accept-Encoding, so it is an integration contract. Section 4.       |
| 6   | Analytics              | Nothing.                                                                                                                                           |
| 7   | Gamification           | Nothing.                                                                                                                                           |
| 8   | Social / collaboration | Nothing sourced.                                                                                                                                   |
| 9   | Content authoring      | Thin: record framing and padding affect what a reader can stream. Section 4.                                                                       |
| 10  | Moderation             | Nothing.                                                                                                                                           |
| 11  | Support                | Thin: distinguishable failure states (bad tag, wrong padding delimiter, all-zero secret) are what make decryption failures diagnosable. Section 8. |
| 12  | Onboarding             | Nothing.                                                                                                                                           |
| 13  | Bilingual / i18n       | Nothing: all inputs here are octet strings, and the ASCII labels used in key derivation are fixed protocol constants, not user text. Section 7.    |

## 2. Sources and licensing

| Source                                                              | URL                                        | Retrieved | Licence / access                                                                                                                                                                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RFC 5116 — An Interface and Algorithms for Authenticated Encryption | https://www.rfc-editor.org/rfc/rfc5116.txt | 01:46 EET | Free and open publication; document carries an IETF Trust copyright notice and is subject to BCP 78 and the IETF Trust Legal Provisions. The Legal Provisions page was not retrieved in this session, so no blanket clearance is claimed. |
| RFC 7748 — Elliptic Curves for Security (X25519, X448)              | https://www.rfc-editor.org/rfc/rfc7748.txt | 01:46 EET | Same notice form and same limitation.                                                                                                                                                                                                     |
| RFC 8188 — Encrypted Content-Encoding for HTTP (aes128gcm)          | https://www.rfc-editor.org/rfc/rfc8188.txt | 01:46 EET | Notice reads "Copyright (c) 2017 IETF Trust and the persons identified as the document authors. All rights reserved." Same limitation.                                                                                                    |
| RFC 8291 — Message Encryption for Web Push                          | https://www.rfc-editor.org/rfc/rfc8291.txt | 01:46 EET | Same notice form and same limitation.                                                                                                                                                                                                     |
| RFC 8032 — EdDSA (Ed25519, Ed448)                                   | https://www.rfc-editor.org/rfc/rfc8032.txt | 01:46 EET | Retrieved but truncated by the fetch at 50,063 bytes, so only the earlier part is held; signature internals are [U] here.                                                                                                                 |

Robots for www.rfc-editor.org were checked before the first fetch of that domain in this topic (chunk 08, section 2); no disallowed path was fetched.

## 3. RFC 5116 — the AEAD interface

Sourced behavior.

| Element                            | Rule                                                                                                                                                                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inputs to authenticated encryption | Secret key K (MUST be uniformly random or pseudorandom), nonce N, plaintext P, associated data A                                                                                                                           |
| Nonce uniqueness                   | For a given key, each nonce MUST be distinct, unless every nonce used with that key is zero-length. Mixed lengths are not allowed: if zero-length nonces are used with a key, all nonces with that key MUST be zero-length |
| Recommended nonce size             | Twelve octets, so that nonce construction is not needed                                                                                                                                                                    |
| Nonce in AD                        | The nonce is authenticated internally and need not be included in A; it MAY be included                                                                                                                                    |
| Nonce transport                    | The nonce MAY be stored or transported with the ciphertext, or reconstructed by the receiver                                                                                                                               |
| Reconstructed nonces               | No security failure results from a wrongly reconstructed nonce: the decryption simply fails authentication                                                                                                                 |
| Decryption                         | Takes K, N, ciphertext C, A; returns plaintext or FAIL. It MUST FAIL whenever N, P, A were produced by a nonce-repeating encryption                                                                                        |
| P_MAX                              | Maximum plaintext length per algorithm; MUST be > 0 and SHOULD be at least 65,536 octets                                                                                                                                   |
| A_MAX                              | Maximum associated-data length; MUST be > 0 and SHOULD be at least 65,536 octets                                                                                                                                           |
| Algorithm identifiers              | One identifier selects algorithm, key length, tag length, P_MAX, A_MAX, N_MIN, N_MAX together                                                                                                                              |
| Extensions                         | Implementations MAY accept extra inputs, but they MUST NOT affect interoperability                                                                                                                                         |
| Counter-based nonces               | At most 2^(8*C) nonces can be generated from a C-octet counter, and at most 2^(8*F) distinct encrypters can share a key under an F-octet field                                                                             |

## 4. RFC 7748 — X25519 / X448

Sourced behavior.

| Element                | Rule                                                                                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Input decoding, X25519 | The most significant bit of the final byte MUST be masked (X25519 only; X448 has no such bit)                                                             |
| Non-canonical values   | Implementations MUST accept non-canonical values and process them as if they had been reduced modulo the field prime                                      |
| Shared secret check    | Implementations MUST check whether the computed shared value K is all-zero and abort if so                                                                |
| Why                    | The all-zero output check exists because small-order points can force a predictable result                                                                |
| Test vectors           | The RFC's iteration tests use 1, 1,000 and 1,000,000 iterations, so an implementation is expected to survive repeated scalar multiplication without drift |

## 5. RFC 8188 — the aes128gcm content coding

Sourced behavior.

| Element            | Rule                                                                                                                              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Algorithm          | AES-128-GCM, identified as AEAD_AES_128_GCM in RFC 5116, with a 128-bit content-encryption key                                    |
| Negotiation        | Cipher agility is achieved by defining new content codings, so only `Accept-Encoding` is needed to negotiate                      |
| Structure          | One header, then zero or more fixed-size encrypted records; the final record may be shorter                                       |
| Record payload     | Any length up to rs-17 octets, because each record needs a padding delimiter octet and a 16-octet tag                             |
| Padding delimiter  | Last non-zero octet of a record: value 1 for every record except the last, value 2 for the last                                   |
| Padding validation | Decryption must fail if the final record's delimiter is not 2, or if any non-final record's delimiter is not 1                    |
| Tag                | AEAD_AES_128_GCM makes ciphertext 16 octets longer than input                                                                     |
| Header, salt       | First 16 octets of the header are the salt parameter                                                                              |
| Nonce              | 96-bit, constructed from the record sequence number and the input-keying material                                                 |
| Key derivation     | HKDF (RFC 5869) with PRK = HMAC-SHA-256(salt, IKM)                                                                                |
| Key info label     | `cek_info = "Content-Encoding: aes128gcm"                                                                                         |     | 0x00` |
| Key size           | Content-encryption key is 16 octets                                                                                               |
| IKM delivery       | Input-keying material is expected to be provided to recipients separately                                                         |
| Key/nonce reuse    | The coding has its own rules for key and nonce reuse (Section 4.3); a fixed key with a repeated sequence number is a failure case |

## 6. RFC 8291 — Web Push message encryption

Sourced behavior.

| Element              | Rule                                                                                                                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Key agreement        | ECDH on P-256; the ephemeral public key goes in the header's keyid field and the random salt in the salt field                                                                                                                                                          |
| Key derivation, hash | HKDF with SHA-256                                                                                                                                                                                                                                                       |
| Salt for extract     | The authentication secret is the HKDF extract salt                                                                                                                                                                                                                      |
| Key info             | `key_info = "WebPush: info"                                                                                                                                                                                                                                             |     | 0x00 |     | ua_public |     | as_public` |
| Steps                | HKDF-Extract(salt = auth_secret, IKM = ecdh_secret) → PRK; HKDF-Expand(PRK, key_info, 32) gives the input-keying material for the RFC 8188 step; then PRK2 = HMAC-SHA-256(salt, IKM2), cek = HKDF-Expand(PRK2, cek_info, 16), nonce = HKDF-Expand(PRK2, nonce_info, 12) |
| Salt                 | `salt = random(16)`                                                                                                                                                                                                                                                     |
| Payload ceiling      | A push service is not required to support more than 4096 octets of payload; after the 16-octet AEAD tag that is at most 3993 octets of plaintext                                                                                                                        |

## 7. Arabic and RTL in this chunk

| Item                  | Observation                                                                                                                                 | Status                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| All inputs            | Keys, nonces, plaintexts and associated data are octet strings; no text semantics, no directionality, no normalization                      | Sourced from the interface definitions.           |
| Key-derivation labels | `"Content-Encoding: aes128gcm"`, `"WebPush: info"` and similar are fixed ASCII protocol constants; they must not be translated or localized | Sourced (the labels are specified byte-for-byte). |
| User-visible names    | Encrypted payloads are opaque; any Arabic content is inside the ciphertext, so there is no bidi handling at this layer                      | Analysis, not sourced.                            |

## 8. Limits and failure modes

| Source    | Limit or failure                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------------------- |
| AEAD      | Nonce reuse under one key destroys confidentiality and authenticity; the interface forbids it rather than detecting it |
| AEAD      | Zero-length and non-zero-length nonces cannot be mixed under one key                                                   |
| AEAD      | Decryption MUST FAIL, not warn, when inputs were produced by a nonce-repeating encryption                              |
| X25519    | Small-order points that produce an all-zero shared secret MUST abort the exchange                                      |
| X25519    | Non-canonical public keys MUST be accepted and reduced, so strict-decoder implementations reject valid peers           |
| aes128gcm | A wrong padding delimiter is a hard decryption failure, which is how truncated or reordered records surface            |
| aes128gcm | Fixed record size means the last record is smaller; a reader that assumes uniform records mis-parses the tail          |
| Web Push  | Payloads above 3993 plaintext octets are outside what a push service must support                                      |

## 9. Gaps

- RFC 8032 (EdDSA) was truncated at fetch time, so signature encoding, verification steps and the cofactor rules are not covered here. [U]
- RFC 5869 (HKDF) was not retrieved; its extract/expand steps are described here only as RFC 8188 and RFC 8291 state them. [U]
- Key management, rotation policy, key storage and trust-on-first-use are out of scope of every source read; no source in this chunk defines them. [U]
- No implementation, test vector run or interoperability check was performed. Every statement is documentation-derived.
- Licence clearance is partial: RFC text is held as per-document notices with the Legal Provisions page unretrieved.

## 10. Proposed place in our app — design only, unexecuted

Proposed crypto envelope for synced records, design only:

- `Envelope { version, key_id, nonce (12 octets), ciphertext, tag }` with the AEAD rule enforced in one place: a nonce may never be reused under a `key_id`.
- `KeyRecord { key_id, created_at, algorithm, status: active|retired|revoked }`, so rotation is data, not code.
- `ReplayCursor { device_id, last_sequence }` because a 96-bit nonce built from a sequence number is only safe while the sequence never repeats.
- Decryption failures map to distinct states: `bad_tag`, `bad_padding`, `unknown_key`, `all_zero_secret`, rather than one opaque error.

Acceptance criteria (unexecuted, no test run):

1. Encrypting twice with the same key and nonce is rejected before any ciphertext is produced. Unexecuted.
2. A payload of 4096 octets is rejected for the push path while 3993 is accepted. Unexecuted.
3. A record whose final padding delimiter is 1 fails with `bad_padding`. Unexecuted.
4. A rotated key decrypts old records and new writes use the new `key_id`. Unexecuted.

## 11. Counts

- Sources read for this chunk: 5 RFCs (5116, 7748, 8188, 8291, 8032 partial).
- Line count of this file: reported in the delivery message from the file's own `wc -l`.
