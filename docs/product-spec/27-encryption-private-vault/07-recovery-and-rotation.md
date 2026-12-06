# 27.7 Recovery, re-encryption and rotation

**Baseline recheck, 2026-12-05, main 02520e002e:** 1 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/app/settings/account/page.tsx` exists and the import graph reaches it; `apps/web/tests/bounded-fetch-address-classes.test.ts` imports it; not driven in a browser.

Keys get lost, devices get replaced and defaults change. These entries say what happens then, and what is honestly unrecoverable.

### ENC-060 Recovery key

- **Parent / sub-features:** children ENC-061 (use), ENC-062 (re-encryption), ENC-064 (loss)
- **What it does:** When a vault is created, the app generates a recovery key that wraps the same data key. It is shown once as a grouped string and a printable card, and it never appears again.
- **Rules and edge cases:**
  - 1. The recovery key is 20 bytes from the CSPRNG, shown as 5 groups of 8 characters in Crockford base32, which avoids the letters I, L, O and U.
  - 2. It wraps the data key with AES-256-GCM under a key derived from the recovery key with PBKDF2 at the same iteration count as the PIN path.
  - 3. The wrapped copy is stored beside the PIN-wrapped copy, so either secret opens the vault.
  - 4. The key is shown exactly once, with a copy action, a print action and a checkbox `I saved this key` before the dialog closes.
  - 5. Closing the dialog without the checkbox keeps the vault set up and marks `recovery_confirmed: false`, which the vault settings show as a warning.
  - 6. A new recovery key can be generated only from an unlocked vault, which replaces the wrapped copy and invalidates the old one.
- **Data:** `vault_key` row with `method = 'recovery'`, migration `081`; `device_settings.recovery_confirmed boolean`.
- **API and events:** core `packages/core/src/vault/recovery.ts` (new).
- **UI:** Setup dialog with the grouped key, copy and print actions and the checkbox; a settings warning when the key was never confirmed.
- **Repo placement:** core `packages/core/src/vault/recovery.ts` (new), component `apps/web/src/components/RecoveryKeyDialog.tsx` (new), tests `packages/core/tests/vault-recovery.test.ts` (new).
- **Dependencies:** ENC-032, ENC-018, ENC-061.
- **Acceptance:**
  - [ ] The key is 20 bytes in Crockford base32 with the four letters excluded.
  - [ ] It wraps the same data key.
  - [ ] It is shown once.
  - [ ] A missing confirmation shows a warning.
- **Test plan:** unit (key format, wrap and unwrap), UI (one-time dialog), manual script (print the key, open the vault with it on a second device).
- **Sources:** our design; the layered-key model with a recovery key is proposed in research `../research/encryption-local-first-E1.md` section 10 and implemented here.
- **Baseline:** `[~]` BUILT: the recovery key format - `RECOVERY_GROUPS` and `RECOVERY_GROUP_SIZE` (`packages/core/src/private-vault/recovery-key.ts:13`, 14), `RecoveryKeyError` (20), `decodeCrockford` (46), `normalizeRecoveryInput` (68), `groupRecoveryKey` (81).
- **Arabic and RTL:** The grouped key is LTR monospace; the print card is laid out for A4 and A5 and keeps the key on one line in RTL locales.

### ENC-061 Opening a vault with the recovery key

- **Parent / sub-features:** children ENC-061.1 (entry), ENC-061.2 (rotation after use), ENC-061.3 (audit)
- **What it does:** A person who forgot the PIN enters the recovery key, sets a new PIN, and the vault re-wraps the data key for the new PIN. The used recovery key is replaced.
- **Rules and edge cases:**
  - 1. The entry field accepts the key with or without spaces and with either case, and normalizes to the canonical form before derivation.
  - 2. A wrong key follows the same attempt cool-down as a wrong PIN (ENC-044).
  - 3. A correct key opens a new PIN form and never opens the item list directly, so the vault cannot be browsed with the recovery key alone.
  - 4. After the new PIN is set, the old PIN-wrapped copy is deleted and the recovery key is marked used.
  - 5. A used recovery key is replaced by a new one, shown once with the same dialog from ENC-060.
  - 6. The local access log records `recovery_used` with no key material.
- **Data:** `vault_key.used_at`; no new table.
- **API and events:** local only.
- **UI:** `Use a recovery key` on the lock screen leading to the key field, then the new PIN form, then the new key dialog.
- **Repo placement:** core `packages/core/src/vault/recovery.ts`, component `apps/web/src/components/VaultResetPin.tsx` (shared with ENC-043).
- **Dependencies:** ENC-060, ENC-040, ENC-044.
- **Acceptance:**
  - [ ] The key is normalized before derivation.
  - [ ] A wrong key consumes an attempt.
  - [ ] A correct key leads to a PIN form, not the item list.
  - [ ] The used key is replaced.
- **Test plan:** unit (normalization, wrap and unwrap), UI (three-step flow), manual script (recover on a second device).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: unlocking with it - `KeyMethod = 'passphrase' | 'recovery'` (`packages/core/src/private-vault/key-ring.ts:19`), method bound into the AAD at 80, `deriveKek` (93), `checkParams` (87).
- **Arabic and RTL:** The key field is LTR and accepts a paste with spaces; the three steps are labelled `1 of 3` in locale digits.

### ENC-062 Re-encryption job

- **Parent / sub-features:** children ENC-062.1 (scope), ENC-062.2 (progress), ENC-062.3 (resume)
- **What it does:** Re-encryption runs as a resumable job with a progress state, so a change of KDF parameters, a new data key or an at-rest switch can be applied without risking a half-written database.
- **Rules and edge cases:**
  - 1. The job processes rows in pages of 200 (`proposal`) inside one transaction per page, so an interruption loses at most one page.
  - 2. Progress is stored as the last completed page key, so a restart continues from there and never reprocesses from the start.
  - 3. Each page writes the new blob and keeps the old one until the page commits, so a rollback restores the old blob.
  - 4. A verification pass decrypts a sample of 20 rows per page with the new key before the page commits.
  - 5. The job reports `pages done`, `rows done` and an estimated remaining time; the estimate is a rough number and the UI says `about`.
  - 6. A job that fails twice in a row stops and reports the failing page key, leaving the vault openable with the old key.
- **Data:** `reencrypt_jobs(id, scope, last_key, pages_done, rows_done, started_at, finished_at, error)`, migration `084`.
- **API and events:** local worker job `apps/worker/src/reencrypt.ts` (new). Events local only.
- **UI:** A progress panel in settings that survives navigation, with a pause action between pages.
- **Repo placement:** core `packages/core/src/vault/reencrypt.ts` (new), worker `apps/worker/src/reencrypt.ts` (new), component `apps/web/src/components/ReencryptProgress.tsx` (new).
- **Dependencies:** ENC-032, ENC-055, ENC-063.
- **Acceptance:**
  - [ ] Pages commit individually.
  - [ ] Resume starts at the last completed page.
  - [ ] A sample is verified per page.
  - [ ] Two failures stop the job with the page key.
- **Test plan:** unit (resume from a stored key, failure twice), worker test (interrupt mid-job), UI (progress survives navigation), manual script (pause and resume).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a resumable rewrite job - `AtRestJob` and `IDLE_JOB` (`packages/core/src/private-vault/at-rest.ts:139`, 147), `nextJobState` with start, progress, finish, fail, resume and reset (158), `effectiveMode` reporting `converting` (186). NOT BUILT: re-encryption of items under a new vault key; this job rewrites pages for the at-rest mode switch, and `rotateRecoveryKey` (`packages/core/src/private-vault/key-ring.ts:324`) re-wraps the recovery path instead.
- **Arabic and RTL:** Progress numbers use locale digits and the `about` qualifier is a translated word placed before the time, which is the natural Arabic order.

### ENC-063 Rotation triggers

- **Parent / sub-features:** children ENC-063.1 (scheduled), ENC-063.2 (event driven), ENC-063.3 (records)
- **What it does:** Keys rotate on a schedule and on named events. Each rotation records what triggered it, so a support question can be answered without guessing.
- **Rules and edge cases:**
  - 1. Scheduled rotation of the data key happens every 12 months (`proposal`) and is offered, not forced, because it requires the vault to be unlocked.
  - 2. Event-driven rotation: a recovery key was used (ENC-061), a device was revoked (ENC-026), the PIN was removed and reset, or an administrator reports a suspected compromise.
  - 3. Rotation generates a new data key, rewraps it for every unlock path, and starts a re-encryption job (ENC-062) for the items.
  - 4. A rotation that is interrupted leaves the old key valid until the job finishes, and the settings page shows `rotation in progress`.
  - 5. The record stores `trigger`, `started_at`, `finished_at` and the job id.
  - 6. Rotation never runs while the app is in the background.
- **Data:** `key_rotations(id, trigger, job_id, started_at, finished_at)`, migration `085`.
- **API and events:** local; a settings action `Rotate now`.
- **UI:** Settings, Security: `Last rotated 3 months ago` with the trigger named, and a `Rotate now` action.
- **Repo placement:** core `packages/core/src/vault/rotation.ts` (new), page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-060, ENC-062, ENC-026.
- **Acceptance:**
  - [ ] The schedule is offered, not forced.
  - [ ] Each event trigger is recorded.
  - [ ] An interrupted rotation keeps the old key valid.
  - [ ] Rotation never runs in the background.
- **Test plan:** unit (trigger table), UI (last rotated line), manual script (rotate now and watch the job).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: the rotation call - `rotateRecoveryKey` (`packages/core/src/private-vault/key-ring.ts:324`), `upgradeOffer` (393). NOT BUILT: anything that decides when to rotate.
- **Arabic and RTL:** The trigger names are translated phrases, and the elapsed time uses the relative format from 13.

### ENC-064 When every key is lost

- **Parent / sub-features:** children ENC-064.1 (state), ENC-064.2 (message), ENC-064.3 (no backdoor)
- **What it does:** If the PIN, the security answer and the recovery key are all lost, the vault content is unreadable. The app says that plainly and offers to reset the vault, and there is no support path that decrypts it.
- **Rules and edge cases:**
  - 1. The lock screen offers `Use a recovery key` and `Forgot everything` and nothing else.
  - 2. `Forgot everything` explains that the items cannot be recovered and offers reset (ENC-039).
  - 3. No support action, server-side key or admin role can decrypt a vault; the settings text states this.
  - 4. The reset deletes the wrapped keys and the item blobs, and the confirmation repeats that the data is gone.
  - 5. An exported vault file made earlier stays readable with its own passphrase, and the message says so.
  - 6. The app never emails a recovery link for the vault, because a link would be a second way in.
- **Data:** no new table.
- **API and events:** local only.
- **UI:** Two actions on the lock screen with a plain explanation of each.
- **Repo placement:** core `packages/core/src/vault/session.ts`, component `apps/web/src/components/VaultLockScreen.tsx`.
- **Dependencies:** ENC-060, ENC-039, ENC-061.
- **Acceptance:**
  - [ ] No support path decrypts a vault.
  - [ ] The message names the earlier export as the only remaining copy.
  - [ ] No recovery email exists.
  - [ ] Reset requires the typed confirmation.
- **Test plan:** UI (two actions and copy), review checklist (no admin decrypt path), manual script (reset after losing keys).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: nearest are `RecoveryKeyError` (`packages/core/src/private-vault/recovery-key.ts:20`) and `planOwnerlessHold` (`packages/core/src/workspace/ownership.ts:111`).
- **Arabic and RTL:** The explanation is authored in Arabic and avoids euphemism; the two actions stack vertically in narrow layouts.

### ENC-065 Group sharing and key epochs

- **Parent / sub-features:** children ENC-065.1 (epoch), ENC-065.2 (join), ENC-065.3 (leave)
- **What it does:** A shared study group that wants private material uses an epoch model: a membership change starts a new epoch with a new group key, and a new member cannot read earlier content unless it is shared on purpose.
- **Rules and edge cases:**
  - 1. This entry is a design note, not an implementation: the group key protocol in the research is an IETF standard, and adopting it means a new spec entry with its own review.
  - 2. An epoch has an id, a member list at that epoch and a group key wrapped per member public key.
  - 3. A new member receives the current epoch key only, so earlier content stays unreadable.
  - 4. A member who leaves triggers a new epoch, and the new key is distributed to the remaining members.
  - 5. A device offline for more than one epoch must fetch the current epoch, not a stored message key.
  - 6. No vendor group key service is a dependency; the standard and our own storage are.
- **Data:** `group_epochs(id, group_id, epoch, created_at)`, `group_epoch_keys(epoch_id, principal_id, wrapped_key)`, migration `086`.
- **API and events:** not implemented; the design is recorded so a later entry can build on it.
- **UI:** Not built. The group settings would show the current epoch number and the member count.
- **Repo placement:** core `packages/core/src/groups/epochs.ts` (new, when built), tests `packages/core/tests/group-epochs.test.ts` (new, when built).
- **Dependencies:** ENC-032, ENC-027, 09.
- **Acceptance:**
  - [ ] The entry is marked as design, not implemented.
  - [ ] A new member gets the current epoch only.
  - [ ] Leaving starts a new epoch.
  - [ ] No vendor service is a dependency.
- **Test plan:** design review only until a separate entry is approved; no code test exists yet.
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 5 records the epoch definitions from the IETF group messaging standard and section 10 proposes epochs for study groups. The research file is provisional and its wording is not copied.
- **Baseline:** `[ ]` NOT BUILT: nearest are `GROUP_ROLES` (`packages/core/src/groups/roles.ts:7`) and `can` (35): membership, no key epoch.
- **Arabic and RTL:** Epoch numbers use locale digits; the member list keeps each name in its own direction.

### ENC-066 Migrating KDF parameters on existing data

- **Parent / sub-features:** children ENC-066.1 (detect), ENC-066.2 (migrate), ENC-066.3 (refuse)
- **What it does:** When the default iteration count or the KDF itself changes, existing records keep their stored parameters and are upgraded one at a time by a re-wrap, not by a bulk rewrite on first launch.
- **Rules and edge cases:**
  - 1. On unlock, the record's `iterations` is compared with the current default; a lower count marks the record `outdated` and the settings page shows `upgrade available`.
  - 2. Upgrading rewraps the data key with the new count and deletes the old wrapped copy after a verification decrypt.
  - 3. A KDF change, not just a count change, requires a new envelope version and the migration note in ENC-006.
  - 4. An outdated record is never refused; it opens with its stored parameters, because refusing would lock people out of their own data.
  - 5. The upgrade is offered once per app version, not on every start.
  - 6. A record with parameters above the current maximum is refused by the schema (ENC-003) rather than accepted and used.
- **Data:** no new table; the record fields from ENC-001 and ENC-040.
- **API and events:** local.
- **UI:** Settings, Security: `Upgrade protection` action with a one-line explanation.
- **Repo placement:** core `packages/core/src/vault/keys.ts`, `packages/core/src/sync-crypto.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-018, ENC-003, ENC-006.
- **Acceptance:**
  - [ ] An outdated record still opens.
  - [ ] The upgrade rewraps and verifies.
  - [ ] A KDF change requires a version bump.
  - [ ] The offer appears once per app version.
- **Test plan:** unit (outdated detection, rewrap), UI (offer), manual script (lower the stored count in a fixture and open).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 3.2 records the portability note that parameters must be stored per user, which is why an outdated record still opens.
- **Baseline:** `[~]` BUILT: parameters recorded per record - `iterations` and `salt` (`packages/core/src/sync-crypto.ts:26`, 28), `packages/core/src/focus-lock/pin.ts`, bounded by `checkParams` (`packages/core/src/private-vault/key-ring.ts:87`). NOT BUILT: re-deriving existing records at a new cost.
- **Arabic and RTL:** The upgrade sentence is translated and the parameter values appear in an LTR code span.

### ENC-067 Crypto-shredding on delete

- **Parent / sub-features:** children ENC-067.1 (vault), ENC-067.2 (device wipe), ENC-067.3 (account)
- **What it does:** Deleting encrypted data destroys its key first, so a copy of the ciphertext left in a backup or a filesystem journal cannot be read later.
- **Rules and edge cases:**
  - 1. Vault reset deletes the wrapped keys before the item rows (ENC-039).
  - 2. A device wipe deletes the vault key file and the database in that order, and the confirmation says a copy of the database without the key is unreadable.
  - 3. Account deletion deletes server-side ciphertext and any key material the server holds; the server never holds a vault key, so there is nothing to shred there.
  - 4. A backup made before the deletion keeps its own copy and stays readable with its passphrase; the confirmation names this.
  - 5. The operation is recorded in the local access log with the action and time, and in the account audit log for the account case.
  - 6. Shredding is not claimed to erase the physical bytes on a flash device; the settings text says the key is destroyed, not the medium.
- **Data:** no new table.
- **API and events:** local for the first two cases; the account case uses the deletion route from PRM-054.
- **UI:** Each deletion dialog lists what remains readable and what does not.
- **Repo placement:** core `packages/core/src/vault/reset.ts`, handler `apps/web/src/server/handlers/account/delete/route.ts` (new), page `apps/web/app/settings/account/page.tsx`.
- **Dependencies:** ENC-039, PRM-054, ENC-058.
- **Acceptance:**
  - [ ] The key is deleted before the ciphertext.
  - [ ] The backup case is named in the confirmation.
  - [ ] The log records the action.
  - [ ] The text says the medium is not erased.
- **Test plan:** unit (delete order), UI (dialogs), manual script (wipe, then try to open a copied database).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `runShred` (`packages/core/src/private-vault/shred.ts:59`), `assertKeysFirst` (51), `SHRED_CONFIRM_WORD` (49), `ShredScope` (13).
- **Arabic and RTL:** The remaining-data list is a translated table that mirrors; the action names are past-tense verbs in Arabic.

### ENC-068 Residual risks we do not solve

- **Parent / sub-features:** children ENC-068.1 (device access), ENC-068.2 (runtime), ENC-068.3 (provider)
- **What it does:** The folder states the risks the design accepts, so nobody reads a green checklist as a security guarantee.
- **Rules and edge cases:**
  - 1. A person with full access to an unlocked device can read an unlocked vault; the lock is a gate, not encryption of the screen.
  - 2. A browser build keeps keys in memory; a compromised browser extension or a memory dump can read them, and non-extractable keys do not prevent that.
  - 3. A sync provider sees the ciphertext and its size and timing; the envelope does not hide that a backup happened or how large it is.
  - 4. A malicious OS update or a rooted device can capture the PIN at entry; the design does not claim to defend against that.
  - 5. A weak passphrase remains weak regardless of the iteration count, and the UI says so at the field rather than in a footnote.
  - 6. Each risk above appears in the settings security page in plain words, and a review checklist item confirms the text exists.
- **Data:** no table.
- **API and events:** none.
- **UI:** Settings, Security: a `What this does not protect against` expander with the five items.
- **Repo placement:** page `apps/web/app/settings/security/page.tsx`, review checklist under `.github/` (`unknown` whether a checklist file exists at this commit).
- **Dependencies:** ENC-015, ENC-047, ENC-064.
- **Acceptance:**
  - [ ] The five risks are listed in the UI.
  - [ ] Each is stated in plain words without hedging.
  - [ ] The passphrase warning sits at the field.
  - [ ] A review item confirms the text.
- **Test plan:** UI (expander content), review checklist run, manual script (read the page in both languages).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` sections 7 and 9 record the WebCrypto limits and the deliberate absence of sender authentication in sealed boxes, which inform items 2 and 3.
- **Baseline:** `[ ]` NOT BUILT: no residual-risk page. `residualRisk|residual risk` over the six files of this batch finds nothing; the one hit elsewhere is a comment in `apps/web/src/server/bounded-fetch.ts:15`. Nearest is `packages/core/src/vault/health.ts` (`weakness` 136, `isOld` 146, `clearedReport` 229), imported at `apps/web/src/components/VaultHealthStudio.tsx:16` and rendered by `apps/web/app/vault-health/page.tsx:4`; it scores strength and age, not residual risk.
- **Arabic and RTL:** Each risk is authored in Arabic as a full sentence with the subject first, and the expander keeps its order in RTL.
