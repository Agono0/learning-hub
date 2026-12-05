# 27.36 Putting the vault on a new platform

A new platform is a new set of things the operating system may do to the vault. These entries set what must exist before a client ships there and what it may claim.

### ENC-350 What a platform must provide

- **Parent / sub-features:** children ENC-351 (key storage), ENC-352 (capture), ENC-355 (sign-off), ENC-359 (limits)
- **What it does:** Before a client ships on a platform, the platform must provide five capabilities, and a missing one is stated as a gap rather than worked around quietly.
- **Rules and edge cases:**
  - 1. The five: a process-isolated app model, encrypted local storage or a way to encrypt the database file, a secure key store or an equivalent, a background and lock hook, and an update channel.
  - 2. A platform missing the secure key store may use a passphrase-derived unlock record instead, and the client table records the difference (ENC-332).
  - 3. A platform missing a lock hook cannot ship the vault, because an app that cannot lock cannot claim an app lock.
  - 4. Each capability is recorded with how it was verified on that platform, not with a claim that it exists.
  - 5. A capability that later stops working is a gap, and the client table is updated rather than the old claim kept.
  - 6. A test asserts the five rows per platform in the client table and that each has a verification note.
- **Data:** `PLATFORM_CAPABILITIES` constant per platform.
- **API and events:** none.
- **UI:** The client table section for the platform.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-330, ENC-301, ENC-359.
- **Acceptance:**
  - [ ] Five capabilities are required.
  - [ ] A missing key store is substituted and recorded.
  - [ ] A missing lock hook blocks shipping.
  - [ ] Verification notes are recorded.
  - [ ] Lost capabilities update the table.
  - [ ] The five-row test exists.
- **Test plan:** a platform review checklist, a table consistency test.
- **Sources:** our design.
- **Baseline:** `[ ]` no platform table exists: `packages/core/src/vault/clients.ts` is absent and nothing states what a platform must provide.
- **Arabic and RTL:** Platform names stay Latin in the table; the notes are Arabic.

### ENC-351 Where the key lives on a new platform

- **Parent / sub-features:** parent ENC-350; children ENC-353 (lifecycle)
- **What it does:** A new client states exactly where the device key and the unlock record live, and it never invents a third place to keep either.
- **Rules and edge cases:**
  - 1. The device key lives in the platform key store where one exists, and otherwise in an encrypted file unlocked by the passphrase.
  - 2. The unlock record lives in the same place as the device key, so one compromise does not need two paths.
  - 3. The vault key is never persisted anywhere, on any platform, in any form.
  - 4. A platform whose key store syncs to the vendor cloud is treated as a platform backup, and the client says so (ENC-231).
  - 5. The client states the storage location in its security page, in one sentence a person can check.
  - 6. A test asserts that no third storage location is written by the client's code paths.
- **Data:** per-platform storage locations in the client table.
- **API and events:** none.
- **UI:** The platform security page sentence.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new), `apps/native/src-tauri/` (verified area).
- **Dependencies:** ENC-350, ENC-230.
- **Acceptance:**
  - [ ] The device key location is stated.
  - [ ] The unlock record shares it.
  - [ ] The vault key is never persisted.
  - [ ] Vendor-synced stores are treated as backups.
  - [ ] The sentence exists in the security page.
  - [ ] The no-third-location test exists.
- **Test plan:** code path review, a filesystem check on the new platform.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: `apps/native/src-tauri/` exists as a Tauri shell (`Cargo.toml`, `capabilities/`, `src/`) and nothing in it, or in `apps/native/src`, mentions a vault or key storage for one.
- **Arabic and RTL:** The sentence names the platform store as written and stays Arabic around it.

### ENC-352 Screenshots, recording and app switchers

- **Parent / sub-features:** parent ENC-350; children ENC-354 (input)
- **What it does:** The new client blocks or warns about capture according to what the platform allows, and the app switcher preview is covered where the platform permits it.
- **Rules and edge cases:**
  - 1. If the platform has a capture-blocking API, the client uses it for vault screens.
  - 2. If it has only a warning hook, the client shows a one-time warning before a sensitive screen and records the gap in the client table.
  - 3. The app switcher thumbnail is replaced with a neutral image where the platform allows it, and the gap is recorded where it does not.
  - 4. Screen recording is treated the same as screenshots, and a platform that cannot distinguish them is recorded as unable.
  - 5. The client never claims capture protection it does not have, and the security page sentence matches the table row.
  - 6. A test asserts the table row, the warning path and the neutral thumbnail where available.
- **Data:** capture capability per platform.
- **API and events:** none.
- **UI:** The warning and the neutral thumbnail.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new), `apps/native/src-tauri/` (verified area).
- **Dependencies:** ENC-090, ENC-350.
- **Acceptance:**
  - [ ] Blocking is used where available.
  - [ ] Warning is used where only that exists.
  - [ ] The thumbnail is neutral where possible.
  - [ ] Recording is treated as capture.
  - [ ] No claim beyond the table.
  - [ ] The table test exists.
- **Test plan:** manual capture attempts on the new platform, a table review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: nothing in `apps/native/src-tauri/` configures screen capture, recording or app switcher behaviour for a vault.
- **Arabic and RTL:** The warning is one Arabic sentence naming the platform limitation.

### ENC-353 Background, sleep and process death

- **Parent / sub-features:** parent ENC-350; children ENC-355 (sign-off)
- **What it does:** The client locks on background and on sleep, and it assumes the process can die at any moment without a callback.
- **Rules and edge cases:**
  - 1. Lock on background fires within the platform's allowed window, and the client states the window in the table.
  - 2. The client does not rely on a terminate callback, because a platform may kill a process without one.
  - 3. Any write in progress uses the batch commit rule (ENC-281), so a kill leaves whole batches.
  - 4. The staging plaintext of an import (ENC-251) is cleaned at next start, since a kill may skip the cleanup.
  - 5. A platform that cannot lock on background is refused for the vault, per ENC-350.
  - 6. A test asserts that a killed process leaves no partial record and that the next start cleans staging.
- **Data:** background window per platform.
- **API and events:** audit `vault.relocked` with the trigger.
- **UI:** The lock screen.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-301, ENC-251.
- **Acceptance:**
  - [ ] Lock on background fires.
  - [ ] No terminate callback is relied on.
  - [ ] Batches are atomic.
  - [ ] Staging is cleaned at start.
  - [ ] No lock hook means no vault.
  - [ ] The kill test exists.
- **Test plan:** kill tests on the new platform, a manual background test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no handling of background, sleep or process death for a vault key.
- **Arabic and RTL:** The lock screen reason is Arabic, per ENC-301.

### ENC-354 Typing, paste and the clipboard

- **Parent / sub-features:** parent ENC-352; children ENC-355 (sign-off)
- **What it does:** The client treats the platform keyboard and clipboard as outside its control and says so where a person will read it.
- **Rules and edge cases:**
  - 1. Secure text entry is requested for the passphrase field where the platform supports it, and the gap is recorded where it does not.
  - 2. Paste into the passphrase field is allowed and never logged, and a paste of a very long string is truncated with a stated cap.
  - 3. Copying a record shows the leaving-the-vault notice (ENC-308), and the clipboard entry is not marked as confidential unless the platform offers a way to do that.
  - 4. The client does not read the clipboard on its own, ever, including on open.
  - 5. Autofill is opted out of for vault fields where the platform allows it.
  - 6. A test asserts the no-clipboard-read rule and the notice on copy.
- **Data:** none.
- **API and events:** none.
- **UI:** The passphrase field and the copy notice.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-308, ENC-352.
- **Acceptance:**
  - [ ] Secure entry is requested.
  - [ ] Paste is allowed and not logged.
  - [ ] The copy notice appears.
  - [ ] The clipboard is never read.
  - [ ] Autofill is opted out.
  - [ ] The no-read test exists.
- **Test plan:** manual input tests on the platform, a code check for clipboard reads.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists on the platform side: `packages/core/src/private-vault/clipboard.ts` holds the clipboard rules, and no platform binding applies them.
- **Arabic and RTL:** The copy notice is Arabic and the pasted text keeps its own direction.

### ENC-355 Signing off a new platform

- **Parent / sub-features:** parent ENC-350; children ENC-357 (testing)
- **What it does:** A platform ships only after a checklist is signed with evidence per row, and an unsigned row blocks the release.
- **Rules and edge cases:**
  - 1. The checklist rows come from ENC-350 to ENC-354, plus update channel, crash reporting and debug-build rules (ENC-307).
  - 2. Each row needs a verification note: what was run and what was observed.
  - 3. A row may be signed as a gap, and a gap blocks the release only if it is in the blocking set, which is the lock hook and the key store substitute.
  - 4. The signed checklist is kept with the release record and is readable by the security reviewer.
  - 5. A platform update that changes a capability reopens the affected rows, and the client table is updated with the new note.
  - 6. A test asserts that a missing note on a blocking row fails the release check.
- **Data:** `platform_signoffs` (new): `platform`, `version`, `rows`, `signed_by`, `signed_at`.
- **API and events:** none.
- **UI:** The internal checklist page.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-350, ENC-307.
- **Acceptance:**
  - [ ] Rows cover five areas plus three extras.
  - [ ] Each row has a note.
  - [ ] Gaps are allowed and marked.
  - [ ] The blocking set is two rows.
  - [ ] The signoff is kept with the release.
  - [ ] The missing-note test exists.
- **Test plan:** the release check itself, a review of one past signoff.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no sign-off record for a platform.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-356 What a platform may not claim

- **Parent / sub-features:** parent ENC-355; children ENC-359 (limits)
- **What it does:** A client on a new platform may not claim a protection that the platform's own documentation does not support, even when a reviewer believes it works.
- **Rules and edge cases:**
  - 1. A claim needs a platform capability in the table plus a verification note, and belief is not evidence.
  - 2. A claim about a platform that the platform vendor documents as best effort is worded as best effort.
  - 3. A claim is removed when a platform update breaks it, and the removal is announced in the release notes.
  - 4. A marketing page and the security page must agree, and a disagreement fails the copy review.
  - 5. The client never claims "military grade", "unhackable" or an equivalent, in either language.
  - 6. A test asserts the forbidden phrases are absent from both language catalogs.
- **Data:** claim list per platform.
- **API and events:** none.
- **UI:** The security page and the marketing page.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-355, ENC-332.
- **Acceptance:**
  - [ ] A claim needs a table row and a note.
  - [ ] Best-effort platforms are worded as such.
  - [ ] Broken claims are removed and noted.
  - [ ] Both pages agree.
  - [ ] Forbidden phrases are absent.
  - [ ] The catalog test exists.
- **Test plan:** a catalog grep in CI, a copy review per release.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no statement of what a platform may not claim.
- **Arabic and RTL:** The forbidden phrases list includes Arabic equivalents.

### ENC-357 Testing on the new platform

- **Parent / sub-features:** parent ENC-355; children ENC-358 (rollout)
- **What it does:** A new platform gets the same crypto tests as every other client plus platform-specific tests for locking, capture and process death.
- **Rules and edge cases:**
  - 1. The shared suite covers envelope round trips, tamper refusal, wrong passphrase and version refusal (ENC-005, ENC-006).
  - 2. Platform tests cover lock on background, kill during a batch, capture attempt, clipboard copy notice and the passphrase field.
  - 3. The tests run on a real device or a faithful emulator, and the signoff note names which.
  - 4. A test that cannot run on the platform is recorded as not run with the reason, not skipped silently.
  - 5. The suite is run again on every major platform version, and a failure reopens the signoff row.
  - 6. A test asserts the shared suite is included and that a skipped platform test carries a reason.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/` (verified area), `apps/native/src-tauri/` (verified area).
- **Dependencies:** ENC-355, ENC-005.
- **Acceptance:**
  - [ ] The shared crypto suite runs.
  - [ ] Five platform tests exist.
  - [ ] Real device or emulator is named.
  - [ ] Not-run tests carry a reason.
  - [ ] Major version changes rerun it.
  - [ ] The inclusion test exists.
- **Test plan:** the platform test suite, a review of one signoff note.
- **Sources:** our design.
- **Baseline:** `[~]` a vault test area exists in `packages/core/tests/` (20 `vault-*.test.ts` files) and no platform suite exists.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-358 Rolling out to a new platform

- **Parent / sub-features:** parent ENC-357; children ENC-359 (limits)
- **What it does:** A new platform starts with the vault features that are fully verified and adds the rest as the rows are signed, with the client table showing what is missing.
- **Rules and edge cases:**
  - 1. The first release may ship with the vault read-only on that platform, and the client table says so.
  - 2. A feature is enabled per platform by a constant, not by a runtime guess about the platform.
  - 3. A person on a partial client sees what is unavailable, in the same way a degraded client does (ENC-333).
  - 4. The minimum version rule (ENC-337) applies from the first release, so a partial client cannot be used to bypass a later requirement.
  - 5. Enabling a feature requires the corresponding signoff row, and the release check enforces it.
  - 6. A test asserts the per-platform constant and that an unsigned row blocks the feature flag.
- **Data:** per-platform feature flags.
- **API and events:** none.
- **UI:** The partial-client notice.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-333, ENC-337.
- **Acceptance:**
  - [ ] Read-only first release is allowed.
  - [ ] Flags are per platform.
  - [ ] Unavailable features are shown.
  - [ ] Minimum version applies at once.
  - [ ] A signoff row gates each flag.
  - [ ] The gate test exists.
- **Test plan:** the release check, a manual run on a partial client.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no rollout plan for a new platform.
- **Arabic and RTL:** The partial notice is Arabic and lists the unavailable actions as words.

### ENC-359 What a platform claim cannot promise

- **Parent / sub-features:** parent ENC-350
- **What it does:** The spec states that a verified checklist describes a tested build and not a guarantee about the platform.
- **Rules and edge cases:**
  - 1. The platform can change under the app between releases, and the next release reruns the rows.
  - 2. A verified row describes behavior on the tested device and not on every device of that platform.
  - 3. A platform with a locked bootloader or a vendor modification may behave differently from the tested image, and the client cannot tell.
  - 4. A signed checklist does not cover a compromised device.
  - 5. It does not cover a future platform version that removes a capability, which is why the table is rechecked per major version.
  - 6. A test asserts the limits text lists these five points and that the client table links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text under the client table.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-350, ENC-355, ENC-356.
- **Acceptance:**
  - [ ] Platform drift is stated.
  - [ ] Tested-device scope is stated.
  - [ ] Vendor modifications are stated.
  - [ ] Device compromise is stated.
  - [ ] Future versions are stated.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, a read-through with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no platform claim is made, so none is qualified.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
