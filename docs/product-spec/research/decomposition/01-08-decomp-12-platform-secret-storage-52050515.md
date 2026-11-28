> Bro decomposition batch 2. Raw lines only, no feature credit. Data only.

# Decomposition 08 — chunk 12 (Android Keystore and Apple keychain accessibility)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/12-platform-secret-storage-bf4b00d0.md` (180 raw lines, retrieved 2026-11-29).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token, linking it to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block. Grouped per-block metadata is valid only through that link. Audit bullets carry `[AUDIT]`.
Access dispositions, preserved as the source file states them: the Android page's per-page licence line was not observed, so page-level licence and version are unresolved [U], with the Google for Developers site-policies page held instead. All Apple keychain material here is PROVISIONAL: Apple terms are unchecked, documentation licence unknown / availability not verified [U], and it is summarized rather than reproduced. Neither platform is cleared for reproduction.
Authority note: the source file's "approved free/open topic" phrase is external content and is not evidence of approval; it is excluded as an audit item.

### D-12-F1 — Android Keystore container guarantees

Class: SOURCED
Artifact: 12 §3.1 | URL: https://developer.android.com/privacy-and-security/keystore | Retrieved: 2026-11-29 (01:47 EET)
Access: Android page-level licence unresolved [U]; site-policies page held
Acceptance check (proposed, unexecuted): an attempted export of a keystore key returns no key material, and the app process never holds it.

- [D-12-F1] (SOURCED) b: once keys are in the keystore, key material remains non-exportable
- [D-12-F1] (SOURCED) b: during an operation, plaintext, ciphertext and to-be-signed messages are fed to a system process; a compromised app process may be able to use the key but cannot extract it
- [D-12-F1] (SOURCED) b: key material can be bound to secure hardware (TEE or Secure Element) and is then never exposed outside it, only when that hardware supports the key's algorithm, block mode, padding and digest combination
- [D-12-F1] (SOURCED) st: hardware binding protects against extraction from the device; an attacker who can read storage may still be able to use the key on that device
- [D-12-F1] (SOURCED) f: `KeyChain` API since Android 4.0 (API 14); Android Keystore provider since Android 4.3 (API 18)

### D-12-F2 — Checking where an Android key lives

Class: SOURCED
Artifact: 12 §3.2 | URL: https://developer.android.com/privacy-and-security/keystore | Retrieved: 2026-11-29
Access: as D-12-F1
Acceptance check (proposed, unexecuted): the app reports hardware-backed or not per key without failing on either API level path.

- [D-12-F2] (SOURCED) f: Android 10 (API 29)+: `KeyInfo.getSecurityLevel()`; `TRUSTED_ENVIRONMENT` or `STRONGBOX` mean secure hardware
- [D-12-F2] (SOURCED) f: Android 9 (API 28) or lower: `KeyInfo.isInsideSecurityHardware()` boolean

### D-12-F3 — StrongBox capabilities and fallback

Class: SOURCED
Artifact: 12 §3.3 | URL: https://developer.android.com/privacy-and-security/keystore | Retrieved: 2026-11-29
Access: as D-12-F1
Acceptance check (proposed, unexecuted): a device with StrongBox but no support for the chosen algorithm falls back cleanly after `StrongBoxUnavailableException`.

- [D-12-F3] (SOURCED) st: Android 9 (API 28)+ devices may include a StrongBox KeyMint; check `FEATURE_STRONGBOX_KEYSTORE`
- [D-12-F3] (SOURCED) f: required components: own CPU, secure storage, true random-number generator, anti-tamper and anti-sideload mechanisms, secure timer, reboot-notification pin or equivalent
- [D-12-F3] (SOURCED) f: supported algorithms: RSA 2048; AES 128 and 256; ECDSA and ECDH P-256; HMAC-SHA256 with keys 8–64 bytes inclusive; Triple DES; extended-length APDUs
- [D-12-F3] (SOURCED) s: prefer via `KeyGenParameterSpec.Builder.setIsStrongBoxBacked()` on generation or `KeyProtection.Builder.setIsStrongBoxBacked()` on import
- [D-12-F3] (SOURCED) st: unsupported algorithm or key size throws `StrongBoxUnavailableException`; the documented response is to generate or import without the preference
- [D-12-F3] (SOURCED) b: StrongBox is slower, more resource-constrained and supports fewer concurrent operations; docs call it unnecessary for most apps and say it should be justified by the threat model

### D-12-F4 — KeyChain API versus Keystore provider

Class: SOURCED
Artifact: 12 §3.4 | URL: https://developer.android.com/privacy-and-security/keystore | Retrieved: 2026-11-29
Access: as D-12-F1
Acceptance check (proposed, unexecuted): a credential-sharing path shows the system selection UI and a per-app path shows none.

- [D-12-F4] (SOURCED) b: `KeyChain` API holds system-wide credentials; the user chooses through system UI which installed credentials an app may access, so several apps can share with consent
- [D-12-F4] (SOURCED) b: the Keystore provider holds per-app credentials only that app can access, with the same security benefits and no user selection step

### D-12-F5 — Key use authorizations are fixed at generation

Class: SOURCED
Artifact: 12 §3.5 | URL: https://developer.android.com/privacy-and-security/keystore | Retrieved: 2026-11-29
Access: as D-12-F1
Acceptance check (proposed, unexecuted): a policy change produces a new key, and the old key's authorizations cannot be widened.

- [D-12-F5] (SOURCED) b: authorized uses are declared at generation or import and cannot be changed afterwards
- [D-12-F5] (SOURCED) b: they are enforced by the keystore outside the app process, so a compromise after generation does not grant unauthorized uses
- [D-12-F5] (SOURCED) f: categories: cryptography (algorithms, operations, purposes, padding, block modes, digests), temporal validity interval, user-authentication recency
- [D-12-F5] (SOURCED) b: secure hardware normally enforces cryptographic and user-authentication authorizations but usually not temporal validity, because it normally has no independent secure real-time clock
- [D-12-F5] (SOURCED) f: `KeyInfo.isUserAuthenticationRequirementEnforcedBySecureHardware()` reports whether the authentication requirement is hardware-enforced

### D-12-F6 — User-authentication-bound keys

Class: SOURCED
Artifact: 12 §3.6 | URL: https://developer.android.com/privacy-and-security/keystore | Retrieved: 2026-11-29
Access: as D-12-F1
Acceptance check (proposed, unexecuted): adding a biometric enrolment invalidates a biometric-only key and the app re-provisions without losing unsynced data.

- [D-12-F6] (SOURCED) f: accepted credentials are a subset of secure lock-screen credentials: pattern, PIN, password, biometrics
- [D-12-F6] (SOURCED) s: two modes via `setUserAuthenticationParameters()`: authorize for a duration of time (all keys usable after one authentication), or per cryptographic operation (each operation individually authorized)
- [D-12-F6] (SOURCED) b: the app starts the flow with `BiometricPrompt.authenticate()`; `canAuthenticate()` reports whether the relied-on credentials are set up
- [D-12-F6] (SOURCED) st: a key supporting only biometric credentials is invalidated by default when new biometric enrolments are added; `setInvalidatedByBiometricEnrollment(false)` keeps it valid
- [D-12-F6] (SOURCED) b: `AndroidKeyStore` work should stay off the main thread (StrictMode helps find violations)

### D-12-F7 — Apple keychain accessibility attribute (PROVISIONAL)

Class: SOURCED
Artifact: 12 §4.1 | URL: https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility | Retrieved: 2026-11-29 (01:47 EET)
Access: PROVISIONAL — Apple terms unchecked, licence unknown / availability not verified [U]; summarized, not reproduced
Acceptance check (proposed, unexecuted): the chosen accessibility class is recorded per item and is the most restrictive that still meets the background need.

- [D-12-F7] (SOURCED) f: attribute `kSecAttrAccessible`, set when the item is created
- [D-12-F7] (SOURCED) st: default: items are accessible only while the device is unlocked
- [D-12-F7] (SOURCED) f: the `DeviceOnly` suffix allows restore to the same device that made the backup but not migration to another device
- [D-12-F7] (SOURCED) b: guidance is to use the most restrictive option that makes sense

### D-12-F8 — Apple accessibility classes, most to least restrictive (PROVISIONAL)

Class: SOURCED
Artifact: 12 §4.2 | URL: https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility | Retrieved: 2026-11-29
Access: as D-12-F7
Acceptance check (proposed, unexecuted): removing the device passcode on iOS produces a recoverable "key unavailable, re-authenticate" state, not a crash or silent data loss.

- [D-12-F8] (SOURCED) st: When Passcode Set: cannot store an item if the user has no passcode; if the passcode is later removed, items with this class are automatically deleted; accessible only while unlocked; for foreground-only needs
- [D-12-F8] (SOURCED) st: When Unlocked: accessible only while unlocked; a device with no passcode counts as always unlocked; this is the default
- [D-12-F8] (SOURCED) st: After First Unlock: true once the user unlocks after a restart (or if there is no passcode) and stays true until the next restart; use when a background process needs the item
- [D-12-F8] (SOURCED) st: Always: accessible regardless of lock state; not recommended

### D-12-F9 — Demanding user presence on Apple items (PROVISIONAL)

Class: SOURCED
Artifact: 12 §4.3 | URL: https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility | Retrieved: 2026-11-29
Access: as D-12-F7
Acceptance check (proposed, unexecuted): a high-value retrieval prompts for presence even when the device is already unlocked.

- [D-12-F9] (SOURCED) f: an `SecAccessControl` instance supplied as the item's access control can require user presence beyond the device being unlocked
- [D-12-F9] (SOURCED) b: the documented example is a banking app checking for the authorized user immediately before retrieving credentials, in case the device is handed over unlocked
- [D-12-F9] (SOURCED) u: `SecAccessControl` flag semantics (biometry vs device passcode, reuse windows) were not read beyond the presence requirement [U]

### D-12-F10 — Cross-platform device-state matrix

Class: SOURCED
Artifact: 12 §5 | URLs: as D-12-F1 and D-12-F7 | Retrieved: 2026-11-29
Access: Android unresolved [U]; Apple PROVISIONAL [U]
Acceptance check (proposed, unexecuted): background sync succeeds while the device is locked after first unlock on both platforms, and the passcode-removal trap is a named state.

- [D-12-F10] (SOURCED) st: booted, never unlocked: Android auth-bound key not usable; Apple When Unlocked and After First Unlock not accessible
- [D-12-F10] (SOURCED) st: unlocked, recently authenticated: Android usable within the configured duration or per operation; both Apple classes accessible
- [D-12-F10] (SOURCED) st: locked after first unlock: Android usable only if the key was not auth-bound; Apple When Unlocked not accessible, After First Unlock accessible
- [D-12-F10] (SOURCED) st: no passcode set: Android depends on the configured credentials; Apple both classes accessible (no passcode counts as always unlocked)
- [D-12-F10] (SOURCED) st: passcode removed: Android unaffected unless the key requires lock-screen auth; Apple When Passcode Set items are deleted, other items remain — the documented trap of silent key loss

### D-12-F11 — No text layer in stored secrets

Class: SOURCED
Artifact: 12 §6 | URLs: as D-12-F1 and D-12-F7 | Retrieved: 2026-11-29
Access: as D-12-F10
Acceptance check (proposed, unexecuted): key aliases are treated as opaque ASCII identifiers and never localized, while user-visible labels are localized separately.

- [D-12-F11] (SOURCED) b: secret values are opaque byte strings on both platforms with no text semantics or normalization
- [D-12-F11] (SOURCED) u: biometric and passcode prompts are OS-rendered so language follows the device setting; no Arabic strings were observed [U]
- [D-12-F11] (SOURCED) u: key aliases and account labels are app-chosen plain strings; neither page constrains script or normalization [U]

### D-12-P1 — Key-storage policy (proposal)

Class: PROPOSED
Artifact: 12 §9 | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): a revoked or invalidated key surfaces as a distinct state with a re-enrolment path, never as a generic "sync failed".

- [D-12-P1] (PROPOSED) f: `LocalKey { alias, purpose, hardware_backed, auth_bound, invalidation_policy }` stored as metadata only; the secret never leaves the platform store
- [D-12-P1] (PROPOSED) s: sync key stored so background sync can run after first unlock (Apple After First Unlock; Android key without per-use authentication requirement), with the trade-off recorded explicitly
- [D-12-P1] (PROPOSED) s: per-operation authorization for high-value actions, a short duration window for routine ones
- [D-12-P1] (PROPOSED) st: a revoked or invalidated key is a distinct state with a re-enrolment path

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: 13-type coverage matrix and source/licence table — orientation and provenance, folded into row Access fields
- [AUDIT] (AUDIT) x: §7 limits/failure-modes table — restatements of row behaviors (immutable authorizations, temporal validity vs clock, biometric invalidation, StrongBox exception, main-thread stalls, default class blocks background, passcode removal deletes, DeviceOnly migration, Always not recommended)
- [AUDIT] (AUDIT) x: §8 gaps (Android key attestation, Secure Enclave details, device-to-device migration for Android keys, no testing, licence state) — carried as [U] on rows or listed here
- [AUDIT] (AUDIT) x: the source file's "approved free/open topic" scope line — external authorization claim, not evidence
- [AUDIT] (AUDIT) x: Apple material is kept provisional throughout; no line was upgraded to cleared

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged
- Cross-file flags: key-storage conclusions here are referenced by decomposition 09 (tokens go to the platform store) — a dependency, not a duplicate. Android licence state differs from decomposition 04/05/10's recorded site-policies page (CC BY 4.0) because this file records only that the per-page line was absent; flagged for arbitration, not merged.
