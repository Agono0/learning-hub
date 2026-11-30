> Provisional bro chunk 12 (platform secret storage: Android Keystore/StrongBox, Apple Keychain). Hardware binding conditional.

# Chunk 12 — Platform secret storage: Android Keystore and Apple keychain accessibility

Scope: approved free/open topic "platform" and "vaults/privacy". Official platform documentation only. No accounts, installs, purchases, code copying, implementation or testing. Retrieval date 2026-11-29 (EET).

Unit: one raw detailed spec line = one field, state, restriction or failure an implementer must reproduce, with its source. No padding; nothing repeated from chunks 08–11.

## 1. Coverage by the 13 types

| #   | Type                   | What this chunk holds                                                                                                                                 |
| --- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Admin / billing        | Nothing.                                                                                                                                              |
| 2   | Accessibility          | Thin: both platforms delegate the biometric or passcode prompt to system UI; no accessibility guidance on either page read. [U]                       |
| 3   | Offline                | Moderate: key availability relative to device lock state decides whether a background sync can decrypt at all. Sections 5, 6.                         |
| 4   | Security / privacy     | The whole chunk: non-exportable keys, hardware binding, user-authentication-bound keys, invalidation on enrolment, keychain accessibility classes.    |
| 5   | Integrations           | Thin: system-wide credential access through KeyChain is a cross-app integration point. Section 3.4.                                                   |
| 6   | Analytics              | Nothing.                                                                                                                                              |
| 7   | Gamification           | Nothing.                                                                                                                                              |
| 8   | Social / collaboration | Nothing.                                                                                                                                              |
| 9   | Content authoring      | Nothing.                                                                                                                                              |
| 10  | Moderation             | Nothing.                                                                                                                                              |
| 11  | Support                | Moderate: distinct failure states (strong box unavailable, key invalidated, item not accessible while locked) are what support can act on. Section 8. |
| 12  | Onboarding             | Moderate: "require passcode before we can store this" is an onboarding gate on iOS. Section 5.                                                        |
| 13  | Bilingual / i18n       | Thin: secret values are opaque bytes; only the OS-rendered prompts carry language. Section 7.                                                         |

## 2. Sources and licensing

| Source                                          | URL                                                                                        | Retrieved | Licence / access                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Android — Android Keystore system               | https://developer.android.com/privacy-and-security/keystore                                | 01:47 EET | Per-page licence line not observed: the automated fetch returned article text only, with no footer or version marker. Held instead: Google for Developers site policies (https://developers.google.com/terms/site-policies, retrieved 01:43 EET). Page-level licence and version [U]; no Android page text is reproduced at length. |
| Apple — Restricting keychain item accessibility | https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility | 01:47 EET | License unknown / source availability not verified. developer.apple.com/terms/ returned an agreements index with no documentation-reuse clause captured. Summarized, not reproduced.                                                                                                                                                |

Robots for developer.android.com and developer.apple.com were checked before the first fetch of each domain in this topic (chunk 08, section 2); no disallowed path was fetched.

## 3. Android Keystore

Source: https://developer.android.com/privacy-and-security/keystore (retrieved 01:47 EET). Sourced behavior.

### 3.1 What the container guarantees

| Guarantee                          | Detail                                                                                                                                                                                                                                          |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Non-exportable key material        | Once keys are in the keystore, key material remains non-exportable                                                                                                                                                                              |
| No key material in the app process | During a cryptographic operation, plaintext, ciphertext and to-be-signed messages are fed to a system process that performs the operation. A compromised app process may be able to use the key but cannot extract it                           |
| Hardware binding                   | Key material can be bound to secure hardware, TEE or a Secure Element, and is then never exposed outside that hardware. Enabled only when the device's secure hardware supports the key's algorithm, block mode, padding and digest combination |
| Scope of the protection            | Hardware binding protects against extraction from the device; an attacker who can read storage may still be able to use the key on that device                                                                                                  |
| API lineage                        | `KeyChain` API since Android 4.0 (API 14); Android Keystore provider since Android 4.3 (API 18)                                                                                                                                                 |

### 3.2 Checking where a key lives

| Target SDK                  | Check                                | Values                                                                       |
| --------------------------- | ------------------------------------ | ---------------------------------------------------------------------------- |
| Android 10 (API 29)+        | `KeyInfo.getSecurityLevel()`         | `TRUSTED_ENVIRONMENT` or `STRONGBOX` mean the key resides in secure hardware |
| Android 9 (API 28) or lower | `KeyInfo.isInsideSecurityHardware()` | Boolean                                                                      |

### 3.3 StrongBox

| Item                 | Rule                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Availability         | Android 9 (API 28)+ devices may include a StrongBox KeyMint; check `FEATURE_STRONGBOX_KEYSTORE`                                                                                                  |
| Required components  | Its own CPU, secure storage, a true random-number generator, mechanisms against package tampering and unauthorized sideloading, a secure timer, a reboot notification pin or equivalent          |
| Supported algorithms | RSA 2048; AES 128 and 256; ECDSA and ECDH P-256; HMAC-SHA256 with keys from 8 to 64 bytes inclusive; Triple DES; extended-length APDUs                                                           |
| Preference           | Pass true to `KeyGenParameterSpec.Builder.setIsStrongBoxBacked()` on generation or `KeyProtection.Builder.setIsStrongBoxBacked()` on import                                                      |
| Failure              | If StrongBox does not support the algorithm or key size, the framework throws `StrongBoxUnavailableException`; the documented response is to generate or import without the StrongBox preference |
| Trade-off            | StrongBox is slower, more resource-constrained and supports fewer concurrent operations; the docs say it is unnecessary for most apps and should be justified by the threat model                |

### 3.4 KeyChain versus Keystore provider

| Choice            | Behavior                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KeyChain` API    | System-wide credentials; the user chooses through system UI which installed credentials an app may access, so several apps can share credentials with consent |
| Keystore provider | Per-app credentials only that app can access, with the same security benefits, and no user selection step                                                     |

### 3.5 Key use authorizations

| Rule                 | Detail                                                                                                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| When set             | Authorized uses are declared at generation or import time and cannot be changed afterwards                                                                                               |
| Enforcement          | Enforced by the keystore outside the app's process, so a compromise after generation does not grant unauthorized uses                                                                    |
| Categories           | Cryptography (algorithms, operations, purposes, padding, block modes, digests); temporal validity interval; user authentication recency                                                  |
| Hardware enforcement | Secure hardware normally enforces cryptographic and user-authentication authorizations, but usually not temporal validity, because it normally has no independent secure real-time clock |
| Query                | `KeyInfo.isUserAuthenticationRequirementEnforcedBySecureHardware()` reports whether the authentication requirement is hardware-enforced                                                  |

### 3.6 User-authentication-bound keys

| Item                                          | Rule                                                                                                                                                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Credentials accepted                          | A subset of the secure lock-screen credentials: pattern, PIN, password, biometrics                                                                                                                                                 |
| Modes via `setUserAuthenticationParameters()` | (a) authorize for a duration of time: all keys usable once the user authenticates with an allowed credential; (b) authorize for the duration of a specific cryptographic operation: each operation must be individually authorized |
| Prompt                                        | The app starts the flow with `BiometricPrompt.authenticate()`                                                                                                                                                                      |
| Precondition check                            | `canAuthenticate()` reports whether the credentials a key relies on are set up                                                                                                                                                     |
| Invalidation                                  | A key that supports only biometric credentials is invalidated by default whenever new biometric enrolments are added; `setInvalidatedByBiometricEnrollment(false)` keeps it valid instead                                          |
| Threading                                     | Cryptographic operations may be slow; apps should keep `AndroidKeyStore` work off the main thread (`StrictMode` helps find violations)                                                                                             |

## 4. Apple keychain accessibility

Source: https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility (retrieved 01:47 EET). Summarized, not reproduced.

### 4.1 The attribute

| Item                | Rule                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Attribute           | `kSecAttrAccessible`, set when the item is created                                                                             |
| Default             | Items are accessible only while the device is unlocked                                                                         |
| Suffix `DeviceOnly` | The item can be restored to the same device that made the backup, but is not migrated when another device's backup is restored |
| Guidance            | Use the most restrictive option that makes sense                                                                               |

### 4.2 Accessibility classes, most to least restrictive

| Class              | Behavior                                                                                                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| When Passcode Set  | Cannot store an item if the user has no passcode; if the passcode is later removed, items with this class are automatically deleted; accessible only while unlocked. For foreground-only needs |
| When Unlocked      | Accessible only while unlocked; a device with no passcode counts as always unlocked; this is the default                                                                                       |
| After First Unlock | True once the user unlocks after a restart, or if there is no passcode; stays true until the next restart. Use when a background process needs the item                                        |
| Always             | Accessible regardless of lock state; not recommended                                                                                                                                           |

### 4.3 Demanding user presence

An `SecAccessControl` instance can be supplied as the item's access control so that access requires user presence, beyond the device being unlocked. The example given is a banking app that checks for the authorized user immediately before retrieving credentials, in case the device is handed over unlocked.

## 5. State matrix that matters for a sync app

| Device state                     | Android Keystore, auth-bound key                        | Apple keychain, When Unlocked            | Apple keychain, After First Unlock |
| -------------------------------- | ------------------------------------------------------- | ---------------------------------------- | ---------------------------------- |
| Booted, never unlocked           | Not usable                                              | Not accessible                           | Not accessible                     |
| Unlocked, recently authenticated | Usable within the configured duration, or per operation | Accessible                               | Accessible                         |
| Locked after first unlock        | Usable only if the key was not auth-bound               | Not accessible                           | Accessible                         |
| No passcode set                  | Depends on the configured credentials                   | Accessible (counts as always unlocked)   | Accessible                         |
| Passcode removed                 | Unaffected unless the key requires lock-screen auth     | Items with When Passcode Set are deleted | Items remain                       |

The last row is the trap: an app that stores a sync key under When Passcode Set loses it silently when the user removes their passcode.

## 6. Arabic and RTL in this chunk

| Item                           | Observation                                                                                                 | Status                           |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Secret values                  | Opaque byte strings on both platforms; no text semantics, no normalization                                  | Sourced from the APIs described. |
| Biometric and passcode prompts | Rendered by the OS, so language follows the device setting; no Arabic strings were observed in this session | [U]                              |
| Key aliases and account labels | Plain strings chosen by the app; neither page constrains script or normalization                            | [U]                              |

## 7. Limits and failure modes

| Source           | Limit or failure                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Android Keystore | Key authorizations are immutable after generation; a policy change requires a new key                                  |
| Android Keystore | Temporal validity intervals are usually not enforced by secure hardware, so a clock change can extend a key's life     |
| Android Keystore | Biometric-only keys die on new biometric enrolment unless explicitly configured otherwise                              |
| Android Keystore | StrongBox rejects unsupported algorithms with `StrongBoxUnavailableException`                                          |
| Android Keystore | `AndroidKeyStore` work on the main thread can stall the UI                                                             |
| Apple            | The default accessibility class blocks background access while locked                                                  |
| Apple            | Removing the passcode deletes When Passcode Set items                                                                  |
| Apple            | Non-DeviceOnly items can migrate to another device through a backup restore                                            |
| Apple            | `Always` is documented as not recommended, so any background requirement should be met with After First Unlock instead |

## 8. Gaps

- Android key attestation is mentioned on the page but its certificate format and verification steps were not read; attestation is [U] here.
- Apple's Secure Enclave and `SecAccessControl` flag semantics (biometry vs device passcode, reuse windows) were not read beyond the presence requirement; [U].
- Neither page states behaviour under device-to-device migration for Android keys; [U].
- No device testing was performed. Every statement is documentation-derived.
- Licence: Android page-level licence unknown (no footer observed), Apple documentation licence unknown; neither is cleared for reproduction.

## 9. Proposed place in our app — design only, unexecuted

Proposed key-storage policy, design only:

- `LocalKey { alias, purpose, hardware_backed, auth_bound, invalidation_policy }` stored as metadata only; the secret itself never leaves the platform store.
- Sync key stored so that background sync can run after first unlock, not only while unlocked: Apple After First Unlock; Android key without a per-use authentication requirement, with the trade-off recorded explicitly.
- Any key requiring user authentication uses per-operation authorization for high-value actions, and a short duration window for routine ones.
- A revoked or invalidated key surfaces as a distinct state with a re-enrolment path, never as a generic "sync failed".

Acceptance criteria (unexecuted, no test run):

1. Removing the device passcode on iOS produces a recoverable "key unavailable, re-authenticate" state, not a crash or silent data loss. Unexecuted.
2. Adding a biometric enrolment invalidates a biometric-only Android key and the app re-provisions without losing unsynced data. Unexecuted.
3. A device with StrongBox but no support for the chosen algorithm falls back cleanly after `StrongBoxUnavailableException`. Unexecuted.
4. Background sync succeeds while the device is locked after first unlock on both platforms. Unexecuted.

## 10. Counts

- Sources read for this chunk: 2 documentation pages (1 Android, 1 Apple).
- Line count of this file: reported in the delivery message from the file's own `wc -l`.
