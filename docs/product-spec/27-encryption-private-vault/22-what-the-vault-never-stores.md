# 27.22 What the vault never stores

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/db/tests/vault-keys-repo.test.ts` imports it; not driven in a browser.

The shortest way to keep a secret is not to keep it. These entries list what the vault and its service refuse to hold, with the reason for each refusal.

**Citation check, 2026-12-02 (main 4419c4c93):** 9 of the 10 entries below cite at least one path that does not resolve in the tree, and 5 of those 9 have no cited path that resolves at all. An earlier count of six was an undercount from a partial pass over six entries before the remaining paths were checked; this line carries the corrected figure. Each entry is flagged in place under its Baseline line with the paths it cites, which of them resolved and which did not. No claim has been corrected or deleted, every acceptance box is untouched, and an entry marked unverified is unverified rather than disproved. The tenth, ENC-214, resolves and is flagged as sound with a baseline that is not.

### ENC-210 No plaintext copy anywhere

- **Parent / sub-features:** children ENC-211 (derived), ENC-212 (exports), ENC-215 (logs)
- **What it does:** The vault keeps one ciphertext and no plaintext copy in a file, a cache, a log or a database column.
- **Rules and edge cases:**
  - 1. No plaintext file is written to disk by the app for any vault purpose, including export, preview and search.
  - 2. No plaintext value is stored in local storage, session storage or a cookie.
  - 3. The service worker never caches a vault response (ENC-136).
  - 4. The decrypted cache lives in memory and is dropped on lock (ENC-132).
  - 5. A downloaded file from the vault is written only through the explicit save action (ENC-193), which is outside the vault by design.
  - 6. A test asserts that no vault code path calls a file write with a decrypted payload.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/index.ts`, tests `packages/core/tests/vault-no-plaintext-file.test.ts` (new).
- **Dependencies:** ENC-017, ENC-136, ENC-132.
- **Acceptance:**
  - [ ] No plaintext file writes.
  - [ ] No browser storage holds a value.
  - [ ] The worker caches nothing.
  - [ ] The memory cache drops on lock.
  - [ ] Only the explicit save writes a file.
  - [ ] The file-write test exists.
- **Test plan:** the test in CI, manual script (unlock, browse, inspect storage).
- **Sources:** our design.
- **Baseline:** `[~]` no plaintext-file rule is stated in code, and the module that would enforce it is not in this package: `packages/core/src/private-vault` holds key, relock and format logic (`relock.ts` with `IDLE_DEFAULT_MS` 2 minutes and `BACKGROUND_DEFAULT_MS` 15 seconds, `reveal.ts`, `watermark.ts`) and contains no `localStorage`, `sessionStorage` or `indexedDB` reference at all, so the sealed store lives outside this package and was not read here. For the worker rule: `registerServiceWorker` in `apps/web/src/platform/pwa.ts` registers `apps/web/public/sw.js`, in production only. Missing: the `vault-no-plaintext-file.test.ts` this entry names, and any code-level statement of the prohibition.
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/tests/vault-no-plaintext-file.test.ts` does not resolve in the tree. The claim stands as written and is unverified.
- **Arabic and RTL:** No interface text.

### ENC-211 No plaintext derived data

- **Parent / sub-features:** children ENC-211.1 (list), ENC-211.2 (why), ENC-211.3 (check)
- **What it does:** Anything derived from a plaintext value is treated as a plaintext value, so a hash of a short secret is not stored as if it were safe.
- **Rules and edge cases:**
  - 1. Derived things that count as plaintext: a hash of a low-entropy value, a prefix, a length, a word count, a first letter and a fuzzy match token.
  - 2. A fingerprint of a public key is allowed, since the key is public (ENC-010).
  - 3. A search token for a local index is allowed only inside the encrypted payload or in memory, never as a stored column.
  - 4. The clipboard hash in ENC-094 is allowed because it exists in memory only and never touches storage.
  - 5. A new derived value needs a row in this entry before it is stored.
  - 6. A test asserts that the vault tables hold no hash column other than the payload hash and the id columns.
- **Data:** the vault tables.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/index.ts`, tests `packages/core/tests/vault-columns.test.ts`.
- **Dependencies:** ENC-210, ENC-160, ENC-201.
- **Acceptance:**
  - [ ] Five derived kinds are listed as plaintext.
  - [ ] Public key fingerprints are allowed.
  - [ ] Search tokens stay inside the payload or memory.
  - [ ] The clipboard hash is memory only.
  - [ ] New derived values need a row.
  - [ ] The hash column test exists.
- **Test plan:** the column test in CI, manual script (review a proposed hash column).
- **Sources:** our design.
- **Baseline:** `[ ]` the entry names vault tables, and there are none: `packages/db` has no `vault_lock` or `vault_recovery` table, so there is no column to check and no `vault-columns.test.ts`. The only hash column near this work is `workspaceFileBlobs.hash` (sha256 of attachment bytes) in `packages/db/src/repos/vault.ts`, a file dedupe hash outside the private vault. A rule with no table behind it is not enforced, it is waiting for one.
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/tests/vault-columns.test.ts` does not resolve in the tree. The claim stands as written and is unverified.
- **Arabic and RTL:** No interface text.

### ENC-212 No unencrypted export

- **Parent / sub-features:** children ENC-212.1 (formats), ENC-212.2 (exception), ENC-212.3 (warning)
- **What it does:** The vault exports only in encrypted form, and the single exception is a deliberate save of one item through the viewer.
- **Rules and edge cases:**
  - 1. The vault export produces the encrypted archive from ENC-036 and offers no plain format.
  - 2. The exception is the per-item save from the viewer (ENC-193), which writes one file and warns once.
  - 3. A plain CSV export exists only for import round trips (ENC-074) and is not reachable from the vault screen.
  - 4. The export dialog names the passphrase requirement and shows the archive's version.
  - 5. No export writes a decrypted temporary file at any point, including for large archives.
  - 6. A test asserts that the vault export route has one content type and it is the archive.
- **Data:** no table.
- **API and events:** the export route.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/vault/export.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-036, ENC-193, ENC-210.
- **Acceptance:**
  - [ ] One encrypted format.
  - [ ] One exception, named.
  - [ ] CSV is unreachable from the vault.
  - [ ] The dialog states the passphrase need.
  - [ ] No decrypted temporary file.
  - [ ] The content-type test exists.
- **Test plan:** the content-type test in CI, manual script (export and inspect the file).
- **Sources:** our design.
- **Baseline:** `[~]` the prohibition is violated, and only by the workspace export: `buildVaultArchive` in `packages/core/src/vault/export.ts` writes a plain Markdown archive with no encryption, `GET /api/vault/export` serves it, and the private vault has no export at all (no module in `packages/core/src/private-vault` and no `privatevault.export` key in the lane catalog). The export screen now says so above the button (`vault.export.plaintextWarning`).
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/src/vault/export.ts` resolves. `apps/web/src/app/(app)/vault/` does not: the vault UI lives under `apps/web/src/server/handlers/vault/`. The baseline line `no export route` is contradicted by `apps/web/src/server/handlers/vault/export/route.ts`, which ships and returns `content-type: application/zip` at line 45. This entry's premise is false rather than its citation stale, and it needs a fresh read of the route before any re-tick.
- **Arabic and RTL:** The dialog is one Arabic sentence naming the passphrase requirement.

### ENC-213 No security answers in the vault

- **Parent / sub-features:** children ENC-213.1 (rule), ENC-213.2 (storage), ENC-213.3 (migration)
- **What it does:** The vault does not store security questions or answers as vault items, and the lock's recovery question (ENC-043) is stored as a derived value, not as an item.
- **Rules and edge cases:**
  - 1. A vault item cannot be of a security-question kind, and the kind list has no such entry.
  - 2. The lock's recovery answer is stored as a salted derivation in the unlock record, never as text and never as an item.
  - 3. A person who wants to keep answers for another service stores them as an ordinary secure note, which is their choice and not a special kind.
  - 4. Importing a CSV with security question columns maps them to note fields and does not create a special kind (ENC-074).
  - 5. The distinction is stated once on the lock settings screen.
  - 6. A test asserts that no item kind named for security questions exists.
- **Data:** `vault_lock` record.
- **API and events:** none.
- **UI:** The one line on the lock settings screen.
- **Repo placement:** `packages/core/src/vault/items.ts`, `packages/core/src/focus-lock/pin.ts`.
- **Dependencies:** ENC-043, ENC-030, ENC-074.
- **Acceptance:**
  - [ ] No security-question kind exists.
  - [ ] The recovery answer is a salted derivation.
  - [ ] Answers can be stored as ordinary notes.
  - [ ] CSV import maps to note fields.
  - [ ] The line appears on the lock settings screen.
  - [ ] The kind test exists.
- **Test plan:** the kind test in CI, manual script (read the lock settings line).
- **Sources:** our design; `packages/core/src/focus-lock/pin.ts` normalizes the answer, and this entry keeps that value out of the item model.
- **Baseline:** `[~]` holds where it can be checked: `securityAnswerSchema` is used only in `packages/core/src/focus-lock/pin.ts` (lines 38, 167 and 227) for the app lock, and no file under `packages/core/src/vault` or `packages/core/src/private-vault` mentions a security answer. Not verified: the device store, which this package does not contain.
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/src/vault/items.ts` does not resolve; `packages/core/src/focus-lock/pin.ts` does. No security-question kind exists anywhere in `packages` or `apps` under `security_question` or `securityQuestion`, so rule 1 is untested rather than satisfied: a rule that passes because the thing it constrains does not exist pins nothing.
- **Arabic and RTL:** The line is one Arabic sentence with no jargon.

### ENC-214 No password reuse checking against a server

- **Parent / sub-features:** children ENC-214.1 (rule), ENC-214.2 (local), ENC-214.3 (statement)
- **What it does:** The vault can warn about a reused password inside the vault, and it never checks a password against a breach service or a server.
- **Rules and edge cases:**
  - 1. Reuse detection compares values locally while unlocked and reports a count of duplicates.
  - 2. No password, hash prefix or length is sent anywhere for a breach check.
  - 3. The interface says the check is local and does not include breach data.
  - 4. A future breach check would need an entry here, a design that does not reveal the password, and the person's explicit opt-in.
  - 5. The reuse result is held in memory and not stored.
  - 6. A test asserts that the reuse path performs no network request.
- **Data:** no table.
- **API and events:** none.
- **UI:** The reuse count and the statement.
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
- **Dependencies:** ENC-033, ENC-210, ENC-162.
- **Acceptance:**
  - [ ] Local comparison only.
  - [ ] Nothing is sent anywhere.
  - [ ] The statement is shown.
  - [ ] A breach check needs an entry and opt-in.
  - [ ] The result is memory only.
  - [ ] The no-network test exists.
- **Test plan:** the no-network test in CI, manual script (read the reuse count).
- **Sources:** our design.
- **Baseline:** `[~]` the local check is built: `packages/core/src/vault/health.ts` exists and is exported from `vault/index.ts`, and the reuse check runs against a bundled list in that module with no network call in the file. Not verified: that no route elsewhere proxies the check to a service.
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/src/vault/health.ts` resolves and carries the reuse, weak-value and age checks (ENC-1228 to ENC-1231). The citation is sound; the baseline line below is not, because the check exists.
- **Arabic and RTL:** The statement is one Arabic sentence and the count uses the Arabic plural form.

### ENC-215 No secret in a notification

- **Parent / sub-features:** children ENC-215.1 (payload), ENC-215.2 (body), ENC-215.3 (check)
- **What it does:** A vault-related notification never carries a value, a title or a one-time code, and says only that something happened in the vault.
- **Rules and edge cases:**
  - 1. Allowed: the fact that an item was added, changed or deleted, and the item count if the person enabled previews.
  - 2. Never: a title, a value, a code, a file name or a recognized text fragment.
  - 3. The push payload follows PRM-180 and the vault adds nothing to it.
  - 4. A one-time code is never sent as a notification, since a code in a notification is readable on a lock screen.
  - 5. The in-app list shows the same generic line as the push, for consistency.
  - 6. A test asserts that a notification generated from a vault change contains no field from the item payload.
- **Data:** `notifications`.
- **API and events:** the notification builder.
- **UI:** The generic line.
- **Repo placement:** `packages/core/src/notifications/payload.ts`, `packages/core/src/vault/index.ts`.
- **Dependencies:** ENC-210, PRM-180, ENC-070.
- **Acceptance:**
  - [ ] Two allowed facts.
  - [ ] Five prohibited kinds.
  - [ ] The payload shape is unchanged.
  - [ ] Codes are never notified.
  - [ ] The in-app line matches the push.
  - [ ] The payload test exists.
- **Test plan:** the payload test in CI, manual script (change a vault item and read the notification).
- **Sources:** our design.
- **Baseline:** `[~]` a notification path exists, but no vault notification does: `apps/web/src/platform/reminders.ts` and `permissions.ts` send notifications and `apps/web/public/sw.js` calls `showNotification` with `data.title` and a body, while nothing in the tree builds a notification from a vault change and there is no `packages/core/src/notifications/payload.ts`. So the prohibition is untested rather than enforced: the check this entry asks for is that no vault value reaches `showNotification`.
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/src/notifications/payload.ts` does not resolve; there is no `packages/core/src/notifications/` directory. `packages/core/src/vault/index.ts` resolves. The claim stands as written and is unverified.
- **Arabic and RTL:** The generic line is one Arabic sentence with no placeholder.

### ENC-216 No secret in a share or an invite

- **Parent / sub-features:** children ENC-216.1 (share), ENC-216.2 (invite), ENC-216.3 (check)
- **What it does:** A vault value never travels inside a share, an invite, a comment or a mention, and a message that would carry one is refused rather than sanitized.
- **Rules and edge cases:**
  - 1. The share and invite payload builders reject a vault item id, since a share of a vault item does not exist in release 1 (ENC-037).
  - 2. A comment or mention that includes a vault value as pasted text is allowed, since it is ordinary text the person typed, and the interface warns once when the paste comes from the vault.
  - 3. The warning names the item and asks for confirmation, and it appears only for a paste from the vault.
  - 4. A refused share request returns the typed denial and writes a denied-attempt audit event.
  - 5. The warning text is the same in both languages and is reviewed with the security copy rule.
  - 6. A test asserts that a share request naming a vault item id is refused.
- **Data:** no table.
- **API and events:** the share route validates the item kind.
- **UI:** The paste warning.
- **Repo placement:** `packages/core/src/vault/index.ts`, `apps/web/src/components/editor/`.
- **Dependencies:** ENC-037, ENC-094, PRM-167.
- **Acceptance:**
  - [ ] Share and invite reject vault item ids.
  - [ ] Pasted text is allowed with a warning.
  - [ ] The warning names the item.
  - [ ] Refusals are audited.
  - [ ] The copy is reviewed.
  - [ ] The share test exists.
- **Test plan:** the share test in CI, manual script (paste a vault value into a comment).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no share or invite route mentions a vault item, there is no paste warning, and there is no `apps/web/src/components/editor/` directory (the editors are flat files in `apps/web/src/components`). The refusal rule has no code path to refuse in.
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/src/vault/index.ts` resolves. `apps/web/src/components/editor/` does not resolve. The claim stands as written and is unverified.
- **Arabic and RTL:** The warning is one Arabic sentence and the confirm label is one word.

### ENC-217 No key material in the app bundle or config

- **Parent / sub-features:** children ENC-217.1 (bundle), ENC-217.2 (config), ENC-217.3 (check)
- **What it does:** No key, salt, seed or fixed secret ships inside the app bundle, and the app derives everything it needs at runtime.
- **Rules and edge cases:**
  - 1. No hardcoded key, salt, iv or seed appears in the bundle, including in a test fixture that ships.
  - 2. Fixed parameters such as iteration counts are allowed, since they are not secrets (ENC-003).
  - 3. The build fails on a match for a high-entropy string literal longer than 32 characters in a production bundle.
  - 4. The check runs on the built output, not on the source, since a bundler can inline values.
  - 5. A false positive is allowlisted with a comment naming the file and the reason.
  - 6. A test asserts that the built bundle contains no allowlisted entry that has since been removed from the source.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** build script, `packages/core/tests/bundle-no-credentials.test.ts`.
- **Dependencies:** ENC-079, ENC-016, ENC-210.
- **Acceptance:**
  - [ ] No hardcoded secret of four kinds.
  - [ ] Parameters are allowed.
  - [ ] The build fails on high-entropy literals.
  - [ ] The check runs on built output.
  - [ ] False positives are allowlisted with reasons.
  - [ ] Stale allowlist entries fail the test.
- **Test plan:** the bundle test in CI, manual script (add a fake key and watch the build fail).
- **Sources:** our design.
- **Baseline:** `[ ]` not built: there is no `bundle-no-credentials.test.ts` in `packages/core/tests` and no build step that scans the bundle for key material. The prohibition holds only as long as no build step starts injecting one, which is not the same as being checked.
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/tests/bundle-no-credentials.test.ts` does not resolve, and `build script` names no file. The claim stands as written and is unverified.
- **Arabic and RTL:** No interface text.

### ENC-218 No backup of the vault key outside the vault

- **Parent / sub-features:** children ENC-218.1 (rule), ENC-218.2 (exception), ENC-218.3 (statement)
- **What it does:** The vault key is never written to a place the vault cannot lock, and the only copy outside the device is the wrapped form in the recovery record.
- **Rules and edge cases:**
  - 1. The key exists in memory while unlocked and in the wrapped unlock records at rest.
  - 2. It is never written to the app's own backup unless the backup is the encrypted one (ENC-054), and even then only in wrapped form.
  - 3. It is never placed on the clipboard, in a file, in a notification or in a log (ENC-017, ENC-129).
  - 4. The recovery key is a separate secret that unwraps the vault key, and it is the only way back without an unlock method (ENC-060).
  - 5. The statement appears in the security note in one sentence.
  - 6. A test asserts that the wrapped key columns are the only key-shaped columns in the schema.
- **Data:** `vault_lock`, `vault_recovery`.
- **API and events:** none.
- **UI:** The security note sentence.
- **Repo placement:** `packages/core/src/vault/index.ts`, tests `packages/core/tests/vault-key-columns.test.ts` (new).
- **Dependencies:** ENC-060, ENC-054, ENC-017.
- **Acceptance:**
  - [ ] Two at-rest locations only.
  - [ ] Unencrypted backups are excluded.
  - [ ] Four prohibited places.
  - [ ] The recovery key is separate.
  - [ ] The note sentence exists.
  - [ ] The column test exists.
- **Test plan:** the column test in CI, manual script (read the security note).
- **Sources:** our design.
- **Baseline:** `[~]` half-built, and its tables do not exist: key material is wrapped in `WrappedVaultKey` and `SealedItem` in `packages/core/src/private-vault/vault-key.ts`, the recovery secret is separate in `recovery-key.ts` (`RECOVERY_KEY_BYTES` 20, `RECOVERY_GROUPS` 5, `RECOVERY_GROUP_SIZE` 8, `generateRecoveryKey`, `formatRecoveryKey`), and `packages/db` has no `vault_lock` or `vault_recovery` table, so `vault-key-columns.test.ts` has no schema to read. Not verified: the device store that holds the wrapped records.
- **Citation check (2026-12-02, main 4419c4c93):** `packages/core/src/vault/index.ts` resolves; `packages/core/tests/vault-key-columns.test.ts` does not. `packages/db/tests/vault-keys-repo.test.ts` and the `vault_key_records` table (migration 313) do exist, so the behaviour may be covered under another name; that is not established here.
- **Arabic and RTL:** The sentence is one Arabic line with no jargon.

### ENC-219 Reviewing a new "never store" rule

- **Parent / sub-features:** children ENC-219.1 (process), ENC-219.2 (record), ENC-219.3 (test)
- **What it does:** When a feature wants to store something new, this file is where the decision is recorded, and a refusal is recorded as clearly as an allowance.
- **Rules and edge cases:**
  - 1. A proposal names what would be stored, where, why, and what the leak would expose.
  - 2. The outcome is one of allowed with a rule, allowed inside the payload, or refused with a reason.
  - 3. A refusal is written here with the date and the reason, so the same proposal is not re-litigated silently.
  - 4. An allowance adds a row to the relevant entry and a test where the value can be checked mechanically.
  - 5. The file is reviewed with ENC-160 when the inference list changes.
  - 6. A documentation test asserts that every refusal in this file has a date and a reason.
- **Data:** the entries in this file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file, `docs/product-spec/tests/never-store.test.mjs` (new).
- **Dependencies:** ENC-210, ENC-160, ENC-089.
- **Acceptance:**
  - [ ] Four facts in a proposal.
  - [ ] Three possible outcomes.
  - [ ] Refusals carry a date and a reason.
  - [ ] Allowances add a row and a test.
  - [ ] The file is reviewed with the inference list.
  - [ ] The documentation test exists.
- **Test plan:** the documentation test in CI, manual script (add a refusal without a date and watch it fail).
- **Sources:** our design.
- **Baseline:** `[ ]` no process is recorded: `docs/product-spec/tests/` does not exist, so the documentation test this entry names has nowhere to live, and no refusal with a date and a reason is written in this file.
- **Citation check (2026-12-02, main 4419c4c93):** `docs/product-spec/tests/never-store.test.mjs` does not resolve and `docs/product-spec/tests` does not exist. The claim stands as written and is unverified.
- **Arabic and RTL:** No interface text.
