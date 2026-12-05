# 27.123 When the phone key store fails

**Status:** reachable - `apps/web/src/components/settings/DiagnosticsSection.tsx` exists and the import graph reaches it; `packages/core/tests/support-log-scrub.test.ts` imports it; not driven in a browser.

The platform key store can fail or be reset. These entries say how the vault behaves when it does.

### ENC-1180 A key store error is not a wrong passphrase

- **Parent / sub-features:** children ENC-1181, ENC-1182, ENC-1183, ENC-1187
- **What it does:** The vault tells the difference between a key store failure and a wrong passphrase and never counts a store failure as a failed try.
- **Rules and edge cases:**
  - 1. A store error has its own code in the error list.
  - 2. A store error does not raise the wrong try counter.
  - 3. A test asserts that a store error leaves the counter unchanged.
  - 4. The screen says that the phone's secure store could not be used.
  - 5. The vault offers to unlock with the passphrase alone if the person allows.
  - 6. The error is logged by code only.
  - 7. The limits say that a passphrase only unlock is slower to use.
- **Data:** an error code.
- **API and events:** key store error event.
- **UI:** The error screen.
- **Repo placement:** `packages/core/src/vault/keystore-fail.ts` (new).
- **Dependencies:** ENC-560, ENC-1181, ENC-1182, ENC-1183, ENC-1187
- **Acceptance:**
  - [ ] Store errors have a code.
  - [ ] The counter is unchanged.
  - [ ] The test exists.
  - [ ] The text is plain.
  - [ ] Passphrase only is offered.
  - [ ] The log has a code.
  - [ ] The slower limit is stated.
- **Test plan:** an error test, a counter test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` failed-attempt counting exists for platform unlock and does not tell a store failure from a wrong secret: `MAX_FAILED_ATTEMPTS = 5` (`packages/core/src/platform-lock/attempts.ts:12`), `INPUT_LOCKOUT_MS` (14), `unlockInputAllowed` (20) and the fallback ladder at 37 and 62. The entry adds the store-failure branch so a store error never counts as a try. `packages/core/src/vault/keystore-fail.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1181 The store was reset

- **Parent / sub-features:** parent ENC-1180
- **What it does:** If the platform key store was reset, the device wrap is gone, and the vault asks for the passphrase to make a new one.
- **Rules and edge cases:**
  - 1. The vault detects a missing wrap.
  - 2. The vault never invents a new key for existing data.
  - 3. A test asserts that a missing wrap triggers the passphrase path.
  - 4. The person is told why in plain words.
  - 5. A new wrap is made after a successful passphrase unlock.
  - 6. The limits say that a reset also removes biometric access until re enrolled.
- **Data:** none.
- **API and events:** wrap missing event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/keystore-fail.ts` (new).
- **Dependencies:** ENC-1180
- **Acceptance:**
  - [ ] Missing wraps are detected.
  - [ ] No key is invented.
  - [ ] The test exists.
  - [ ] The reason is plain.
  - [ ] A new wrap follows unlock.
  - [ ] The biometric limit is stated.
- **Test plan:** a wrap test, a path test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the store is already named per platform and the loss flow already has a name: `SecretStore = 'keychain' | 'keystore' | 'credential-store' | 'memory-only'` (`packages/core/src/platform-security/secrets.ts:10`), `secretStoreFor` (12) and `secretStoreLossFlow()` returning `'named-reauth'` (28). That covers detecting the store and naming the recovery flow; the entry adds the vault's own re-ask and re-wrap.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1182 A store that loses keys on backup restore

- **Parent / sub-features:** parent ENC-1180
- **What it does:** A restored phone backup may not carry the key store, and the vault says so on first open.
- **Rules and edge cases:**
  - 1. The first open after a restore checks the wrap.
  - 2. A missing wrap shows a restore notice.
  - 3. A test asserts that data without a wrap stays locked.
  - 4. The notice explains the passphrase path.
  - 5. The vault does not claim the backup is broken.
  - 6. The limits say that a platform decides what its backups hold.
- **Data:** none.
- **API and events:** restore detected event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/keystore-fail.ts` (new).
- **Dependencies:** ENC-1180
- **Acceptance:**
  - [ ] The first open checks the wrap.
  - [ ] A notice is shown.
  - [ ] The locked test exists.
  - [ ] The path is explained.
  - [ ] No false claim.
  - [ ] The platform limit is stated.
- **Test plan:** a restore test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no function, no caller and no screen mentions a restored backup or a missing store.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1183 A store that is slow or locked

- **Parent / sub-features:** parent ENC-1180
- **What it does:** A slow store gets a timeout and a retry, and a locked store asks the person to unlock the phone.
- **Rules and edge cases:**
  - 1. The timeout is 10 seconds, our number.
  - 2. A retry is offered once.
  - 3. A test asserts that a timeout shows the retry and does not wipe anything.
  - 4. A locked phone shows a notice to unlock the phone first.
  - 5. The vault never stores a key outside the store to avoid the delay.
  - 6. The limits say that a slow store can annoy people.
- **Data:** none.
- **API and events:** key store timeout event.
- **UI:** The retry prompt.
- **Repo placement:** `packages/core/src/vault/keystore-fail.ts` (new).
- **Dependencies:** ENC-1180
- **Acceptance:**
  - [ ] The timeout is 10 seconds.
  - [ ] A retry is offered.
  - [ ] The no wipe test exists.
  - [ ] A locked phone shows a notice.
  - [ ] No key is stored elsewhere.
  - [ ] The annoy limit is stated.
- **Test plan:** a timeout test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no store timeout and no retry. The lockout rules at `packages/core/src/platform-lock/attempts.ts:20` cover input, not a slow store.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1184 Platforms with a weak store

- **Parent / sub-features:** parent ENC-1180
- **What it does:** On a platform whose store is software only, the vault says so and asks for a stronger passphrase.
- **Rules and edge cases:**
  - 1. The vault reads the store's level where the platform reports it.
  - 2. A software only level shows a notice.
  - 3. A test asserts that the notice appears for that level.
  - 4. The minimum passphrase length rises to 16, our number.
  - 5. The notice is shown again after an app update.
  - 6. The limits say that a platform's report can be wrong.
- **Data:** a store level.
- **API and events:** weak store event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/keystore-fail.ts` (new).
- **Dependencies:** ENC-1180, ENC-1181
- **Acceptance:**
  - [ ] The level is read.
  - [ ] The notice shows.
  - [ ] The test exists.
  - [ ] The minimum rises to 16.
  - [ ] The notice returns after updates.
  - [ ] The report limit is stated.
- **Test plan:** a level test, a length test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a notice about a weaker store already exists: `packages/core/src/platform-lock/policy.ts:28` says keystore guarantees are weaker on modified devices. That covers the notice; the entry adds the software-only case and the stronger-passphrase request.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1185 Moving to a new store

- **Parent / sub-features:** parent ENC-1180
- **What it does:** If the store changes after an update, the vault re wraps the device key under the new store with the person present.
- **Rules and edge cases:**
  - 1. A re wrap needs an unlock.
  - 2. The old wrap is deleted after the new wrap is checked.
  - 3. A test asserts that the old wrap stays until the new one works.
  - 4. An interrupted move leaves the old wrap.
  - 5. The person sees a note that the store changed.
  - 6. The limits say that a move cannot run without the person.
- **Data:** two wraps during the move.
- **API and events:** store moved event.
- **UI:** The note.
- **Repo placement:** `packages/core/src/vault/keystore-fail.ts` (new).
- **Dependencies:** ENC-1180
- **Acceptance:**
  - [ ] A re wrap needs an unlock.
  - [ ] The old wrap goes after the check.
  - [ ] The test exists.
  - [ ] Interrupted moves keep the old wrap.
  - [ ] A note is shown.
  - [ ] The person limit is stated.
- **Test plan:** a move test, an interrupt test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no re-wrap when the store changes, and nothing detects the change.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1186 Diagnostics without secrets

- **Parent / sub-features:** parent ENC-1180
- **What it does:** A diagnostic report from the vault holds error codes and versions and no key data.
- **Rules and edge cases:**
  - 1. A report has the app version, the platform version, and the code.
  - 2. The report is shown to the person before sending.
  - 3. A test asserts that no field can hold key material.
  - 4. Sending is opt in.
  - 5. The report is deleted after 30 days, our number.
  - 6. The limits say that codes can reveal a device model.
- **Data:** a report.
- **API and events:** report sent event.
- **UI:** The report preview.
- **Repo placement:** `packages/core/src/vault/keystore-fail.ts` (new).
- **Dependencies:** ENC-1180
- **Acceptance:**
  - [ ] A report has three facts.
  - [ ] The person sees it first.
  - [ ] The test exists.
  - [ ] Sending is opt in.
  - [ ] Deletion is at 30 days.
  - [ ] The model limit is stated.
- **Test plan:** a report test, a preview test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a diagnostics bundle is already built and mounted: `buildDiagnosticsBundle` (`packages/core/src/diagnostics/bundle.ts:65`) with `DIAGNOSTICS_BUNDLE_VERSION` (8), called at `apps/web/src/components/settings/DiagnosticsSection.tsx:62` and shown in settings, capped by `DIAGNOSTICS_BUNDLE_MAX_BYTES` (`packages/core/src/platform-recovery/index.ts:100`). What the entry adds is the vault-specific guarantee that no key data can enter it; today only crash text is scrubbed (`redactCrashText`, `packages/core/src/logging/scrub.ts:42`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1187 What this cannot promise

- **Parent / sub-features:** parent ENC-1180
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A key store failure cannot be fixed by the vault.
  - 2. A key store failure cannot be told apart from loss in every case.
  - 3. A key store failure cannot be avoided on a weak platform.
  - 4. A key store failure cannot be hidden from the person.
  - 5. A key store failure cannot recover a missing wrap.
  - 6. A key store failure cannot prove the backup is good.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/keystore-fail.ts` (new).
- **Dependencies:** ENC-1180
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
