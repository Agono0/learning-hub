# 27.5 App lock

**Baseline recheck, 2026-12-05, main 02520e002e:** 3 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

The app lock is the secret that unlocks the private vault and, when the person turns it on, the app itself. The PIN record already exists in `packages/core/src/focus-lock/pin.ts` with `PIN_PBKDF2_ITERATIONS = 600_000`, a `pinSchema` of 4 to 12 digits, a per-record salt and iteration count, and an optional security question with its own salt and hash.

**Citation check, 2026-12-02, main d1fefbaea:** 2 ticked entries in this file cite a path that does not resolve. Each is flagged in place under its Baseline line with what was checked and what the code actually does; no claim is corrected or deleted and every acceptance box is untouched.

### ENC-040 The PIN record

- **Parent / sub-features:** children ENC-043 (question), ENC-044 (attempts), ENC-048 (change)
- **What it does:** Setting a PIN stores one record: format version, iteration count, salt, hash, and optionally a question with its own salt and hash. There is no plaintext PIN anywhere.
- **Rules and edge cases:**
  - 1. The record is `{ version: 1, iterations, salt, hash, question?, answerHash?, answerSalt? }` validated by `pinVaultSchema`.
  - 2. `salt` is 32 hex characters and `hash` is 64 hex characters; a record that fails the regexes is treated as absent by `verifyPin`.
  - 3. The PIN is 4 to 12 digits by `pinSchema`; a shorter or non-numeric input returns `false` without a derivation.
  - 4. Iterations default to 600,000 and are stored per record so a future default change does not lock anyone out.
  - 5. Setting a question without an answer throws, and an answer without a question throws.
  - 6. The record lives in the settings JSON, so it travels with a backup; the derived key never does.
- **Data:** `settings.pin` JSON column holding the record; no migration.
- **API and events:** `createPinVault`, `verifyPin`, `verifySecurityAnswer` in `packages/core/src/focus-lock/pin.ts`.
- **UI:** Lock settings screen with a numeric keypad, a 4 to 12 digit rule line and a confirmation step.
- **Repo placement:** core `packages/core/src/focus-lock/pin.ts`, page `apps/web/app/settings/security/page.tsx`, tests `packages/core/tests/pin-vault.test.ts` (new).
- **Dependencies:** ENC-018, ENC-041, ENC-032.
- **Acceptance:**
  - [ ] The record shape is validated on read and write.
  - [ ] A corrupted record verifies as false, never throws.
  - [ ] Iterations are per record.
  - [ ] Question and answer are all or nothing.
- **Test plan:** unit (create, verify, corrupt, non-numeric input), UI (keypad and confirmation), manual script (set a 4 digit and a 12 digit PIN).
- **Sources:** our design; every rule is read from `packages/core/src/focus-lock/pin.ts`.
- **Baseline:** `[x]` the PIN record, `createPinVault`, `verifyPin` and `verifySecurityAnswer` exist.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/app/settings/security/page.tsx` does not resolve and no security page exists. verifyPin and pinVaultSchema exist (`packages/core/src/focus-lock/pin.ts`) and are wired at `apps/web/src/server/handlers/focus/max/exit/route.ts:99` and `MaxFocusExitGate.tsx:34`.
- **Arabic and RTL:** The keypad uses locale digits and mirrors its layout, while the stored PIN is always ASCII digits.

### ENC-041 Auto lock timer

- **Parent / sub-features:** children ENC-041.1 (choices), ENC-041.2 (grace period), ENC-041.3 (timer reset)
- **What it does:** The vault locks after a period without interaction. The choices are 1, 5 and 15 minutes and `immediately`, with a default of 5 minutes, and the range stops at 15 because the shipped native policy clamps the idle period to 30 minutes and a longer choice would be silently shortened.
- **Rules and edge cases:**
  - 1. The timer starts on unlock and resets on a vault interaction, not on any app interaction, so reading a page does not keep the vault open.
  - 2. A background period shorter than 30 seconds does not lock, so switching to copy a value does not force a re-unlock.
  - 3. `immediately` locks as soon as the vault view closes.
  - 4. The timer is per device and is stored in device settings, not in the synced settings.
  - 5. A system clock change does not extend the timer; elapsed time is measured with a monotonic counter where available and falls back to a clamped wall clock.
  - 6. Locking clears the in-memory data key (ENC-032) and the search index (ENC-033).
- **Data:** `device_settings.vault_lock_minutes int not null default 5`, migration `080`.
- **API and events:** local only.
- **UI:** Settings, Security, `Lock the vault after` with the four choices; the vault header shows a lock icon and the remaining time on hover.
- **Repo placement:** core `packages/core/src/vault/session.ts` (new), page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-031, ENC-032, ENC-042.
- **Acceptance:**
  - [ ] The four choices exist with the stated default.
  - [ ] The grace period is 30 seconds.
  - [ ] A clock change cannot extend the timer.
  - [ ] Locking clears the key and the index.
- **Test plan:** unit (timer with a fake clock, clock jump), UI (choices), manual script (unlock, wait, watch the lock).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no auto lock.
- **Arabic and RTL:** The minute choices use Arabic dual and plural forms; the remaining-time text follows the same plural rules.

### ENC-042 Lock when the app is hidden

- **Parent / sub-features:** children ENC-042.1 (visibility), ENC-042.2 (screenshot protection), ENC-042.3 (resume state)
- **What it does:** When the app is hidden, backgrounded or loses focus beyond the grace period, the vault locks and the screen shows no vault content in the task switcher.
- **Rules and edge cases:**
  - 1. A `visibilitychange` to hidden starts the grace timer; a return within the grace period restores the unlocked view.
  - 2. On Android the vault route sets `FLAG_SECURE` while unlocked, so the task switcher shows a blank card.
  - 3. On web the lock screen replaces content on hidden and the previous DOM is unmounted, not hidden with CSS.
  - 4. A screenshot taken by the person is allowed; a screen recording is not detected and the settings text says so.
  - 5. Returning after the grace period shows the lock screen with the attempt counter reset.
  - 6. A modal open at lock time is dismissed, so a half-filled form does not stay on screen behind the lock.
- **Data:** no table.
- **API and events:** local only.
- **UI:** Lock screen with the app name and an unlock action, and no item titles.
- **Repo placement:** core `packages/core/src/vault/session.ts`, component `apps/web/src/components/VaultLockScreen.tsx` (new), native `apps/native/src-tauri` (secure flag, `unknown` whether it is set today).
- **Dependencies:** ENC-041, ENC-046.
- **Acceptance:**
  - [ ] Hidden beyond the grace period locks.
  - [ ] Content is unmounted, not hidden.
  - [ ] Android sets the secure flag while unlocked.
  - [ ] A modal is dismissed at lock.
- **Test plan:** unit (visibility transitions), UI (lock screen), manual script (background the app and open the task switcher).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no app lock and no secure flag.
- **Arabic and RTL:** The lock screen is centered in both directions and shows the app name in the product's Arabic name.

### ENC-043 Security question recovery

- **Parent / sub-features:** children ENC-043.1 (set), ENC-043.2 (verify), ENC-043.3 (answer change)
- **What it does:** A person can set one security question. The answer is normalized, hashed with its own salt, and used only to reset the PIN, never to unlock the vault directly.
- **Rules and edge cases:**
  - 1. The question is 1 to 200 characters and the answer is trimmed, lowercased and capped at 200 characters before hashing.
  - 2. The answer uses its own salt, never the PIN salt.
  - 3. A correct answer opens the reset flow, which requires a new PIN and re-wraps the data key (ENC-048).
  - 4. A correct answer does not unlock the vault; the person must set a new PIN first.
  - 5. Five wrong answers follow the same cool-down as wrong PINs (ENC-044).
  - 6. Removing the question requires the current PIN, so an attacker with the device cannot remove the recovery path.
- **Data:** `question`, `answerHash`, `answerSalt` inside the PIN record.
- **API and events:** `verifySecurityAnswer` in `packages/core/src/focus-lock/pin.ts`.
- **UI:** `Forgot your PIN?` on the lock screen leading to the question, then the new PIN form.
- **Repo placement:** core `packages/core/src/focus-lock/pin.ts`, component `apps/web/src/components/VaultResetPin.tsx` (new).
- **Dependencies:** ENC-040, ENC-044, ENC-048.
- **Acceptance:**
  - [ ] The answer is normalized the same way at set and verify.
  - [ ] The answer has its own salt.
  - [ ] A correct answer never unlocks directly.
  - [ ] Removing the question requires the PIN.
- **Test plan:** unit (normalization cases, own salt), UI (reset flow), manual script (answer with different spacing and case).
- **Sources:** our design; `securityAnswerSchema` and `verifySecurityAnswer` in `packages/core/src/focus-lock/pin.ts`.
- **Baseline:** `[x]` the question and answer hashing exist; `[ ]` no reset flow.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/src/components/VaultResetPin.tsx` does not resolve. answerHash, answerSalt, securityAnswerSchema and verifySecurityAnswer all exist in `packages/core/src/focus-lock/pin.ts`, so the derivation is built and the screen named here is not.
- **Arabic and RTL:** An Arabic answer is normalized with the same trim and lowercase pass, which leaves Arabic letters unchanged; the question text may be Arabic and renders in the page direction.

### ENC-044 Attempt limit and cool-down

- **Parent / sub-features:** children ENC-044.1 (counter), ENC-044.2 (cool-down), ENC-044.3 (fail closed)
- **What it does:** Five wrong PINs start a cool-down that doubles from 1 minute to 15 minutes. The counter is stored with the PIN record so a reload does not reset it.
- **Rules and edge cases:**
  - 1. The counter and the last attempt time are stored beside the PIN record, not in memory.
  - 2. Attempts 1 to 4 show the remaining count; attempt 5 starts a 1 minute cool-down, then 2, 4, 8 and 15 minutes capped at 15.
  - 3. A successful unlock clears the counter and the cool-down.
  - 4. A cool-down that is running at app start is honoured, and the lock screen shows the countdown.
  - 5. A tampered record that no longer parses verifies as false and counts as a failed attempt, so editing the record is not a shortcut.
  - 6. The counter is not synced; a second device has its own counter because it has its own record.
- **Data:** `settings.pin_failures { count, lastAttemptAt, cooldownUntil }`; no migration.
- **API and events:** local only; the handler layer enforces it, as the comment in `verifyPin` states.
- **UI:** Lock screen with `4 attempts left` and, in cool-down, a countdown and a disabled keypad.
- **Repo placement:** core `packages/core/src/focus-lock/pin.ts`, new `packages/core/src/vault/attempts.ts`, component `apps/web/src/components/VaultLockScreen.tsx`.
- **Dependencies:** ENC-040, ENC-043, ENC-045.
- **Acceptance:**
  - [ ] The counter persists across reloads.
  - [ ] The cool-down doubles and caps at 15 minutes.
  - [ ] Success clears both.
  - [ ] A corrupted record counts as a failure.
- **Test plan:** unit (cool-down sequence with a fake clock), UI (countdown), manual script (five wrong PINs, reload, try again).
- **Sources:** our design; the comment in `verifyPin` in `packages/core/src/focus-lock/pin.ts` states that attempts are rate limited at the handler layer, which this entry makes concrete.
- **Baseline:** `[~]` `verifyPin` exists and fails closed; `[ ]` no counter or cool-down.
- **Arabic and RTL:** The countdown uses locale digits and the remaining-attempts sentence uses the Arabic plural rules.

### ENC-045 Platform unlock as a second path

- **Parent / sub-features:** children ENC-045.1 (enrollment), ENC-045.2 (fallback), ENC-045.3 (removal)
- **What it does:** Where the platform offers a device authenticator, the person can unlock the vault with it. The PIN stays as the fallback and the data key is wrapped for both paths.
- **Rules and edge cases:**
  - 1. Enrolling requires the PIN first, so a device authenticator cannot be added without the existing secret.
  - 2. The authenticator path unwraps the same data key through a second wrapped copy, so either path opens the same vault.
  - 3. A failed authenticator attempt falls back to the PIN screen without consuming a PIN attempt.
  - 4. Removing the authenticator requires the PIN and deletes the second wrapped copy.
  - 5. A platform without an authenticator hides the option entirely rather than showing it disabled.
  - 6. The settings text states that a device authenticator is only as strong as the device unlock.
- **Data:** `vault_key` gains a second row with `method` (`pin`, `platform`), migration `081`.
- **API and events:** local; the platform adapter exposes availability.
- **UI:** Settings, Security, `Unlock with your device` switch, shown only when available.
- **Repo placement:** core `packages/core/src/vault/keys.ts`, platform `apps/web/src/platform/permissions.ts` (extend), component `apps/web/src/components/VaultLockScreen.tsx`.
- **Dependencies:** ENC-032, ENC-040, ENC-044.
- **Acceptance:**
  - [ ] Enrollment requires the PIN.
  - [ ] Both paths unwrap the same data key.
  - [ ] A failed authenticator attempt does not consume a PIN attempt.
  - [ ] Removal requires the PIN.
- **Test plan:** unit (two wrapped copies), UI (option visibility), manual script (enroll, unlock both ways).
- **Sources:** our design.
- **Baseline:** `[ ]` no second unlock path.
- **Arabic and RTL:** The switch label is translated and names the device, not a brand; the fallback sentence points to the PIN screen.

### ENC-046 The lock screen shows nothing

- **Parent / sub-features:** children ENC-046.1 (no titles), ENC-046.2 (no counts), ENC-046.3 (notification content)
- **What it does:** The locked state shows the app name, an unlock action and nothing else. No item title, count, category or last-used time appears.
- **Rules and edge cases:**
  - 1. The locked view renders no vault query result, not even a count.
  - 2. A reminder or notification never includes a vault item title.
  - 3. The app switcher preview is blank on platforms that allow it (ENC-042).
  - 4. A deep link to a vault item while locked opens the lock screen and remembers the target for after unlock.
  - 5. The lock screen never shows the number of items or the last edited item.
  - 6. An error during unlock shows a generic sentence, not a stack trace or a record detail.
- **Data:** no table.
- **API and events:** local.
- **UI:** Lock screen with the app name, one button and the attempt state when relevant.
- **Repo placement:** component `apps/web/src/components/VaultLockScreen.tsx`, tests `apps/web/tests/vault-lock-screen.test.ts` (new).
- **Dependencies:** ENC-031, ENC-042.
- **Acceptance:**
  - [ ] No title or count renders while locked.
  - [ ] Notifications carry no vault content.
  - [ ] A deep link waits for unlock.
  - [ ] Errors are generic.
- **Test plan:** UI (render while locked, assert no item text), handler (notification payload), manual script (deep link while locked).
- **Sources:** our design.
- **Baseline:** `[ ]` no vault.
- **Arabic and RTL:** The generic sentence is translated and the app name uses the Arabic product name.

### ENC-047 What the app lock protects

- **Parent / sub-features:** children ENC-047.1 (vault always), ENC-047.2 (whole app optional), ENC-047.3 (exceptions)
- **What it does:** The app lock always protects the vault. A person can also turn on `Lock the whole app`, which covers pages, cards and reviews, and the settings page states the difference.
- **Rules and edge cases:**
  - 1. With `Lock the whole app` off, pages and cards open without a PIN and only the vault asks for it.
  - 2. With it on, every route except the lock screen and the settings recovery path requires unlock.
  - 3. The choice is per device, because a shared laptop and a personal phone need different answers.
  - 4. Turning the whole-app lock on requires the PIN; turning it off requires the PIN.
  - 5. A lock never encrypts page content; it gates the interface, and the settings text says so.
  - 6. Emergency access: a person can disable the whole-app lock from settings on a device where they know the PIN, and there is no remote bypass.
- **Data:** `device_settings.app_lock_scope text not null default 'vault' check (app_lock_scope in ('vault','app'))`, migration `082`.
- **API and events:** local.
- **UI:** Settings, Security, a two-option control with a one-line explanation per option.
- **Repo placement:** core `packages/core/src/vault/session.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-041, ENC-046.
- **Acceptance:**
  - [ ] The vault is always protected.
  - [ ] Whole-app mode gates every route.
  - [ ] The choice is per device.
  - [ ] The text says a lock is not encryption.
- **Test plan:** unit (scope resolution), UI (two options), manual script (toggle and open a page).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no app lock.
- **Arabic and RTL:** Each option's explanation is authored in Arabic and the two options stack vertically in narrow RTL layouts.

### ENC-048 Changing or removing the PIN

- **Parent / sub-features:** children ENC-048.1 (change), ENC-048.2 (remove), ENC-048.3 (re-wrap)
- **What it does:** Changing the PIN verifies the old one, creates a new record and re-wraps the vault data key. Removing the PIN requires the current one and either deletes the vault or leaves it unopenable, and the person is told which.
- **Rules and edge cases:**
  - 1. A change requires the old PIN, then a new PIN twice, then re-wraps the data key with the new derived key.
  - 2. A change never re-encrypts item blobs, because the data key is unchanged (ENC-032).
  - 3. Removing the PIN requires the current PIN and offers two outcomes: keep the vault unlocked without a PIN (not allowed) or delete the vault. Only the second exists in release 1, and the dialog says so.
  - 4. Deleting the vault on PIN removal uses the reset flow (ENC-039) with its typed confirmation.
  - 5. A failed change leaves the old record and the old wrapped key intact.
  - 6. A change writes a local access log entry `pin_changed` with no secret.
- **Data:** PIN record in settings; `vault_key` row updated on re-wrap.
- **API and events:** `createPinVault` with a new salt; local only.
- **UI:** `Change PIN` and `Remove PIN` in settings, each with the current PIN field first.
- **Repo placement:** core `packages/core/src/focus-lock/pin.ts`, `packages/core/src/vault/keys.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-040, ENC-032, ENC-039.
- **Acceptance:**
  - [ ] A change re-wraps and does not re-encrypt items.
  - [ ] A failed change leaves the old state usable.
  - [ ] Removal requires the current PIN.
  - [ ] Removal without deletion is not offered.
- **Test plan:** unit (re-wrap round trip), UI (two dialogs), manual script (change, unlock with new, remove).
- **Sources:** our design.
- **Baseline:** `[~]` `createPinVault` generates a fresh salt per call, which is the primitive a change needs; `[ ]` no change or removal flow.
- **Arabic and RTL:** The PIN fields use locale digits on the keypad and store ASCII; the dialog text is translated and states the deletion consequence plainly.
