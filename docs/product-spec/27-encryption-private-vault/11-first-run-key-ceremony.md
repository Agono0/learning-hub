# 27.11 First-run key ceremony

The first five minutes decide whether the rest of this folder holds. These entries fix the order of key creation, what each step shows, and what happens when a step fails.

### ENC-100 Ceremony order

- **Parent / sub-features:** children ENC-101 (failure), ENC-102 (recovery display), ENC-104 (skipping)
- **What it does:** The app creates keys in a fixed order on first run, and each step records whether it completed, so a partial ceremony can be resumed instead of restarted.
- **Rules and edge cases:**
  - 1. Order: device identity key pair (ENC-020), vault data key (ENC-032), unlock method (PIN or platform unlock, ENC-040 or ENC-045), recovery key (ENC-060), encrypted backup default (ENC-054).
  - 2. The data key is created before the unlock method so that a person who abandons setup after the unlock step still has a wrapped key that a recovery key can open later.
  - 3. Each step writes a row to a local `ceremony_state` table with `step`, `completed_at` and `version`.
  - 4. A resumed ceremony skips completed steps and never regenerates a key that already exists, because regenerating the data key would orphan anything already encrypted.
  - 5. The ceremony runs once per install; a second install for the same account goes through ENC-108 instead.
  - 6. The order is enforced in code by a single sequence array, and a test asserts the array order.
- **Data:** `ceremony_state` (new, device local): `step`, `completed_at`, `version`.
- **API and events:** none.
- **UI:** A five-step progress indicator with the step names.
- **Repo placement:** `packages/core/src/vault/ceremony.ts` (new), `apps/web/src/app/(setup)/vault/` (new).
- **Dependencies:** ENC-020, ENC-032, ENC-040, ENC-060.
- **Acceptance:**
  - [ ] Five steps in the stated order.
  - [ ] State is recorded per step.
  - [ ] A resume never regenerates an existing key.
  - [ ] The order is one array with a test.
- **Test plan:** unit test on the sequence, integration test that interrupts after step three and resumes, manual script (kill the app mid-ceremony).
- **Sources:** our design; the key hierarchy in research `../research/encryption-local-first-E1.md` section 3 separates a long-lived data key from unlock methods, and this entry applies that separation to the setup order.
- **Baseline:** `[~]` BUILT: a ceremony model for passkeys - `CeremonyInterruptionOutcome` (`packages/core/src/platform-passkeys/index.ts:79`), with the three rules at 74-78. NOT BUILT: a first-run key ceremony; nearest `apps/web/src/components/FirstRunGate.tsx`, which holds no key state.
- **Arabic and RTL:** Step names are short Arabic labels, and the indicator reads right to left without mirroring the numerals.

### ENC-101 Failure at a step

- **Parent / sub-features:** children ENC-101.1 (retry), ENC-101.2 (abandon), ENC-101.3 (message)
- **What it does:** A failure in any ceremony step leaves the app in a defined state, offers a retry of that step only, and says what is and is not protected yet.
- **Rules and edge cases:**
  - 1. A failed step is retried in place with the same inputs; the step is idempotent for its own artifacts.
  - 2. If the data key step fails, nothing else runs and the app stays on setup, because later steps would wrap a key that does not exist.
  - 3. If the unlock step fails after the data key exists, the app offers to continue without a lock, and the vault is then protected by the recovery key only, which the next screen states.
  - 4. If the recovery key step fails, the person can regenerate a recovery key immediately, and the previous key is invalidated only if it was never shown.
  - 5. Abandoning setup leaves the created keys in place and the ceremony state records where it stopped, so the next launch resumes.
  - 6. The failure sentence names the step in plain words and never shows a stack trace or a key fragment.
- **Data:** `ceremony_state`.
- **API and events:** none.
- **UI:** A retry button and a plain sentence per failure.
- **Repo placement:** `packages/core/src/vault/ceremony.ts`, `apps/web/src/app/(setup)/vault/`.
- **Dependencies:** ENC-100, ENC-017, ENC-064.
- **Acceptance:**
  - [ ] Retry is per step.
  - [ ] A data key failure blocks later steps.
  - [ ] Continuing without a lock is possible and stated.
  - [ ] A failed recovery display regenerates.
  - [ ] No stack trace or key fragment in copy.
- **Test plan:** integration test with an injected failure at each step, manual script (block WebCrypto and see the message).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no defined failure behaviour per step. Nearest is `RecoveryKeyError` (`packages/core/src/private-vault/recovery-key.ts:20`).
- **Arabic and RTL:** Each failure sentence is one Arabic line naming the step with the same word used in the indicator.

### ENC-102 Showing the recovery key

- **Parent / sub-features:** children ENC-102.1 (display), ENC-102.2 (copy), ENC-102.3 (expiry)
- **What it does:** The recovery key is shown exactly once, in a form a person can write down, with capture blocking and a copy path that warns about clipboard history.
- **Rules and edge cases:**
  - 1. The key is shown grouped in four-character blocks for readability, with a checksum block at the end so a transcription error is detectable.
  - 2. The screen sets the capture flag (ENC-090) and draws the background cover on background (ENC-091).
  - 3. A copy action copies the grouped form with separators stripped, and the note from ENC-094 applies.
  - 4. The screen stays until the person leaves it deliberately; there is no auto-dismiss timer, because a timer is how keys get lost.
  - 5. Leaving without confirming (ENC-103) keeps the key retrievable for that session only, and after the session it is gone.
  - 6. The key is never sent by email, message or notification, and the screen says so.
- **Data:** `vault_recovery` (existing per ENC-060).
- **API and events:** none.
- **UI:** The recovery key screen with copy and continue.
- **Repo placement:** `apps/web/src/app/(setup)/vault/recovery/` (new), mobile setup screens.
- **Dependencies:** ENC-060, ENC-090, ENC-094.
- **Acceptance:**
  - [ ] Grouped form with a checksum block.
  - [ ] Capture flag and cover applied.
  - [ ] Copy strips separators and warns.
  - [ ] No auto-dismiss.
  - [ ] Never sent by message.
- **Test plan:** manual script (view, copy, background the app), unit test on checksum validation.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no screen shows a recovery key. The module generates and normalises one (`packages/core/src/private-vault/recovery-key.ts:46`, 68, 81); no component named for it exists under `apps/web/src/components`.
- **Arabic and RTL:** The key blocks are Latin alphanumerics and render left to right inside an otherwise RTL screen, with the label above them in Arabic.

### ENC-103 Confirming the key was saved

- **Parent / sub-features:** children ENC-103.1 (challenge), ENC-103.2 (skip), ENC-103.3 (record)
- **What it does:** The person proves they saved the recovery key by typing two blocks of it, and skipping the challenge is allowed with an explicit acknowledgment.
- **Rules and edge cases:**
  - 1. The challenge asks for two randomly chosen blocks, not the whole key, so transcription of the whole key is not required.
  - 2. Comparison is constant time (ENC-012) and case-insensitive, and it ignores the separators.
  - 3. Three failed attempts show the key again rather than locking the screen.
  - 4. Skipping requires checking one box that states the consequence in one sentence, and the skip is recorded locally.
  - 5. A completed challenge writes `recovery_confirmed_at` and the skip writes `recovery_skipped_at`, so the app can prompt once later.
  - 6. The prompt appears at most once, after seven days, and never blocks the app.
- **Data:** `vault_recovery.recovery_confirmed_at`, `recovery_skipped_at`.
- **API and events:** none.
- **UI:** Two block inputs, a skip checkbox, and the later one-time prompt.
- **Repo placement:** `apps/web/src/app/(setup)/vault/recovery/`, `packages/core/src/vault/recovery.ts`.
- **Dependencies:** ENC-102, ENC-012.
- **Acceptance:**
  - [ ] Two random blocks are asked for.
  - [ ] Comparison is constant time and separator-insensitive.
  - [ ] Three failures show the key again.
  - [ ] Skipping needs the checkbox and is recorded.
  - [ ] The later prompt appears once.
- **Test plan:** unit tests on comparison, manual script (fail three times, then skip).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no confirmation that the key was saved. Nearest is `isWellFormedPairingCode` (`packages/core/src/device-discovery/pairing-code.ts:71`).
- **Arabic and RTL:** The two input fields accept Latin characters with the keyboard in Latin mode, and the labels are Arabic.

### ENC-104 Setting up without a vault

- **Parent / sub-features:** children ENC-104.1 (skip), ENC-104.2 (later), ENC-104.3 (state)
- **What it does:** A person can finish setup without a vault, and creating one later runs the same ceremony from the vault step onward.
- **Rules and edge cases:**
  - 1. Skipping the vault still creates the device identity key, because signing requests needs it (ENC-020).
  - 2. The skip is recorded as `vault_skipped_at` and the vault entry point stays visible in navigation.
  - 3. Creating a vault later runs steps two to five of ENC-100 and does not touch the identity key.
  - 4. Nothing encrypted exists before the vault is created, so no migration is needed.
  - 5. The app never nags beyond one entry in the navigation and one settings row.
  - 6. A backup taken while no vault exists contains no vault tables and restores into an install with no vault without error.
- **Data:** `ceremony_state`, `vault_skipped_at`.
- **API and events:** none.
- **UI:** A skip action on the vault step and a persistent navigation entry.
- **Repo placement:** `apps/web/src/app/(setup)/vault/`, `apps/web/src/components/nav/`.
- **Dependencies:** ENC-100, ENC-051, ENC-053.
- **Acceptance:**
  - [ ] Identity key is created even when skipped.
  - [ ] The skip is recorded.
  - [ ] Later creation runs steps two to five.
  - [ ] No nagging beyond two places.
  - [ ] A vault-free backup restores cleanly.
- **Test plan:** integration test for the vault-free backup, manual script (skip, then create a vault later).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no setup without a vault. Nearest is `apps/web/src/components/FirstRunGate.tsx`.
- **Arabic and RTL:** The skip action is a single Arabic word, and the navigation label is the same word used in settings.

### ENC-105 Choosing the unlock method

- **Parent / sub-features:** children ENC-105.1 (options), ENC-105.2 (default), ENC-105.3 (change)
- **What it does:** The ceremony offers the unlock methods the device actually supports and picks the strongest available as the default, without hiding the weaker one.
- **Rules and edge cases:**
  - 1. Options are shown only when supported: platform unlock (ENC-045) and a PIN (ENC-040).
  - 2. The default is platform unlock when available, then PIN, then no lock with the recovery key only.
  - 3. Each option carries one line stating what it protects against, in the same words used in ENC-047.
  - 4. Choosing no lock is allowed and shows the recovery-key consequence once.
  - 5. The method can be changed later (ENC-048) and the ceremony does not re-run.
  - 6. The chosen method is recorded in `ceremony_state` with its step so a resume does not re-ask.
- **Data:** `ceremony_state`, `vault_lock` (per ENC-040 and ENC-045).
- **API and events:** none.
- **UI:** Three radio options with one-line descriptions.
- **Repo placement:** `apps/web/src/app/(setup)/vault/lock/`, mobile setup screens.
- **Dependencies:** ENC-040, ENC-045, ENC-047, ENC-048.
- **Acceptance:**
  - [ ] Unsupported methods are hidden.
  - [ ] The default order is platform, PIN, none.
  - [ ] Each option has one line of copy.
  - [ ] No-lock is allowed with the consequence shown.
  - [ ] The choice is recorded.
- **Test plan:** manual script on a device with and without platform unlock.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: the methods as a type - `KeyMethod` (`packages/core/src/private-vault/key-ring.ts:19`), AAD binding at 80. NOT BUILT: a first-run screen that offers the choice.
- **Arabic and RTL:** Option labels are Arabic and the one-line descriptions are kept under 70 characters so they do not wrap into three lines at 320 px.

### ENC-106 Importing a vault during setup

- **Parent / sub-features:** children ENC-106.1 (source), ENC-106.2 (validation), ENC-106.3 (merge)
- **What it does:** Setup can start from an existing encrypted export, and the import validates before it writes so a wrong passphrase never leaves a half-filled vault.
- **Rules and edge cases:**
  - 1. The import accepts the encrypted archive from ENC-036 and nothing else; a plain CSV is not offered at setup.
  - 2. Validation opens the archive in memory, checks the manifest and counts items before writing any row.
  - 3. A wrong passphrase fails before the vault exists, so the ceremony continues from the unlock step with an empty vault.
  - 4. A successful import sets the ceremony to completed for steps two to five, since the archive supplies the data key and the wrapped form.
  - 5. The archive's KDF parameters are adopted as-is and flagged for migration per ENC-066 if they are below the current default.
  - 6. The imported item count is shown once after import, so a truncated archive is visible immediately.
- **Data:** `vault_items`, `vault_meta` (existing), `ceremony_state`.
- **API and events:** none.
- **UI:** A file picker with a passphrase field and a count summary.
- **Repo placement:** `apps/web/src/app/(setup)/vault/import/` (new), `packages/core/src/vault/import.ts`.
- **Dependencies:** ENC-036, ENC-066, ENC-074.
- **Acceptance:**
  - [ ] Only the encrypted archive is accepted.
  - [ ] Validation precedes any write.
  - [ ] A wrong passphrase leaves no vault.
  - [ ] Ceremony steps are marked from the archive.
  - [ ] The item count is shown.
- **Test plan:** integration test with a wrong passphrase and with a truncated archive, manual script (import a real export).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `packages/core/src/vault/import.ts`, `packages/core/src/share-channels/import.ts:39`. NOT BUILT: import inside the ceremony.
- **Arabic and RTL:** The count summary uses a numeral and a noun in Arabic, with the plural form chosen by the count.

### ENC-107 What the ceremony must not do

- **Parent / sub-features:** children ENC-107.1 (no transmission), ENC-107.2 (no analytics), ENC-107.3 (no shortcuts)
- **What it does:** The setup screens are held to a short list of prohibitions, because they are the only moment when every key is in memory at once.
- **Rules and edge cases:**
  - 1. No key, key fragment or derived value is sent to any server, including crash reporting and analytics.
  - 2. Analytics events during setup carry only step names and outcomes, never durations of the passphrase field or input lengths.
  - 3. No default passphrase, no suggested passphrase and no generated passphrase that the app keeps.
  - 4. No automatic screenshot, share sheet or deep link may open a setup screen with a key on it.
  - 5. The passphrase field is never pre-filled and never remembered by the platform autofill, which is set by the field attributes.
  - 6. A test asserts that no setup screen renders a value from a key store into a network request builder.
- **Data:** no table.
- **API and events:** none.
- **UI:** The setup screens.
- **Repo placement:** `apps/web/src/app/(setup)/`, tests `packages/core/tests/setup-no-network.test.ts` (new).
- **Dependencies:** ENC-017, ENC-058, PRM-078.
- **Acceptance:**
  - [ ] No key material leaves the device.
  - [ ] Analytics carry step names and outcomes only.
  - [ ] No passphrase is generated or suggested.
  - [ ] Autofill is disabled on the passphrase field.
  - [ ] The no-network test exists.
- **Test plan:** the no-network test in CI, manual script with the network inspector open through setup.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no prohibitions list for a ceremony.
- **Arabic and RTL:** The autofill attribute is language independent; the field label is Arabic like the rest of setup.

### ENC-108 Joining an existing account on a new device

- **Parent / sub-features:** children ENC-108.1 (path), ENC-108.2 (no new data key), ENC-108.3 (failure)
- **What it does:** A second device joins an existing account through a sign-in and an approval on an existing device, and it never creates a new data key.
- **Rules and edge cases:**
  - 1. The join path is: sign in, approve on an existing device (ENC-073), then set a local unlock method for the vault on this device.
  - 2. The data key arrives wrapped for the new device's public key, so the new device never sees the recovery key or the original passphrase.
  - 3. A device that joins while no other device is available can use the recovery key path (ENC-061) instead.
  - 4. A failed approval leaves the new device signed out of the vault and signed in to the account, which the screen states.
  - 5. The new device records its own `ceremony_state` with steps one and two marked as joined rather than created.
  - 6. The joining device appears in the device list with the name it reports, and the approving device sees that name before approving.
- **Data:** `devices` (per ENC-026), `ceremony_state`.
- **API and events:** join request and approval routes (per ENC-073).
- **UI:** An approval prompt on the existing device naming the new one.
- **Repo placement:** `apps/web/src/app/(setup)/vault/join/` (new), mobile setup screens.
- **Dependencies:** ENC-073, ENC-061, ENC-026.
- **Acceptance:**
  - [ ] No new data key on join.
  - [ ] The recovery key is not required when a device is available.
  - [ ] A failed approval is stated plainly.
  - [ ] The approving device sees the new device name.
- **Test plan:** integration test for the join flow, manual script on two devices.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: pairing - `packages/core/src/device-discovery/pairing-session.ts`, `packages/core/src/device-discovery/pairing-exchange.ts`, `DEFAULT_PAIRING_TTL_MS` (`packages/core/src/device-discovery/types.ts:89`).
- **Arabic and RTL:** The approval prompt shows the device name as reported, which may be Latin, inside an Arabic sentence.

### ENC-109 A local record of the ceremony

- **Parent / sub-features:** children ENC-109.1 (contents), ENC-109.2 (no secrets), ENC-109.3 (use)
- **What it does:** The app keeps a local record of what setup did, so support can answer what exists without asking for a key.
- **Rules and edge cases:**
  - 1. The record holds step names, completion times, the chosen unlock method, whether a recovery key was confirmed or skipped, and the app version.
  - 2. It holds no key, no fragment, no passphrase length and no answer to a security question.
  - 3. It is shown on a support screen the person can open and read, in the same words as the setup screens.
  - 4. It is included in the encrypted backup, so a restore can tell what the source install had.
  - 5. It is never sent anywhere automatically, and the person can copy it as text for support.
  - 6. Reading it requires no unlock, since it contains no secret.
- **Data:** `ceremony_state`, included in the backup table list.
- **API and events:** none.
- **UI:** A support screen under settings.
- **Repo placement:** `apps/web/src/app/(settings)/support/`, `packages/core/src/vault/ceremony.ts`.
- **Dependencies:** ENC-100, ENC-050, ENC-017.
- **Acceptance:**
  - [ ] Five kinds of fact are recorded.
  - [ ] No secret or length appears.
  - [ ] It is readable without unlocking.
  - [ ] It is backed up.
  - [ ] It is never sent automatically.
- **Test plan:** unit test asserting the record fields, manual script (open the support screen and copy).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no local record of a ceremony. Nearest is `ACCESS_LOG_KEY` (`packages/core/src/private-vault/clipboard.ts:19`).
- **Arabic and RTL:** The support screen is Arabic and copies as plain text, so the copied form is Latin keys with Arabic labels.
