# 27.34 Every client, and what each one can actually do

The vault runs in a browser, a native app, a CLI and an extension, and they are not equally able to keep a secret. These entries set what each may do and what it must refuse.

### ENC-330 The client table

- **Parent / sub-features:** children ENC-331 (no key), ENC-332 (security parity), ENC-339 (limits)
- **What it does:** One table states, per client, whether it can hold a key, whether it can show content, and which operations it may perform.
- **Rules and edge cases:**
  - 1. Four clients are listed: browser, native app, CLI, and browser extension.
  - 2. The browser and native app can hold a key in memory and can show content.
  - 3. The CLI can hold a key in memory for the duration of a command and cannot render rich content.
  - 4. The extension may read a key only for a page the person explicitly activated it on, and never in the background.
  - 5. The table is generated from the client capability constants, so a client cannot claim a capability it does not implement.
  - 6. A test asserts the table matches the constants and that every client declares all three columns.
- **Data:** `CLIENT_CAPABILITIES` constant: `client`, `holds_key`, `shows_content`, `operations`.
- **API and events:** none.
- **UI:** The security page table.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-030, ENC-301, ENC-339.
- **Acceptance:**
  - [ ] Four clients are listed.
  - [ ] Key holding is declared per client.
  - [ ] The extension rule is stated.
  - [ ] The table derives from constants.
  - [ ] Three columns per client.
  - [ ] The table test exists.
- **Test plan:** unit test on the constants, a UI render check.
- **Sources:** our design.
- **Baseline:** `[ ]` no client table exists: `packages/core/src/vault/clients.ts` is absent and the 24 modules in `packages/core/src/vault` contain nothing about clients, so no record of which clients exist or what each can do.
- **Arabic and RTL:** The table is rendered right to left, and client names stay Latin.

### ENC-331 A client that cannot hold the key

- **Parent / sub-features:** parent ENC-330; children ENC-333 (refusals)
- **What it does:** A surface that cannot hold a key in memory shows only what the person chose to publish, and never offers to open the vault.
- **Rules and edge cases:**
  - 1. A server-rendered page, a link preview and a search result for an anonymous visitor fall in this class.
  - 2. Such a surface shows only published content, which is content the person deliberately made readable without a key.
  - 3. It never shows a decrypt control, because a control that cannot work is a lie.
  - 4. It states in one line that the content is published and that the rest needs the app.
  - 5. A test asserts that no page in this class renders a vault unlock control.
  - 6. A test asserts that a published page fetched with a bot user agent shows the same content as one fetched without.
- **Data:** none new.
- **API and events:** none.
- **UI:** The published-page note.
- **Repo placement:** `apps/web/src/app/(public)/` (verified area).
- **Dependencies:** ENC-330, ENC-200.
- **Acceptance:**
  - [ ] Three surfaces are in this class.
  - [ ] Only published content is shown.
  - [ ] No decrypt control exists.
  - [ ] One line explains it.
  - [ ] The no-control test exists.
  - [ ] The bot parity test exists.
- **Test plan:** UI tests over the public routes, a handler test for the bot case.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: `apps/web/src/app/(public)/` does not exist (the router is `apps/web/app/`, with no route group), and no page states that a client cannot hold the key.
- **Arabic and RTL:** The line is Arabic and says the page is published.

### ENC-332 Security features are not per client

- **Parent / sub-features:** parent ENC-330; children ENC-334 (version skew)
- **What it does:** A security feature either exists on every client that can show content, or it is listed as absent with a reason, and there is no third state.
- **Rules and edge cases:**
  - 1. The list covers app lock, screenshot blocking, clipboard notice, chain verification and key rotation prompts.
  - 2. Each feature is present, or absent with a reason such as a platform that offers no screenshot control.
  - 3. An absent feature is shown in the client table, so a person on that client knows before they rely on it.
  - 4. A client cannot ship a feature in a partially working state and call it present; a partial state is a bug against this rule.
  - 5. A test asserts every feature has a row per client with a present or absent value.
  - 6. A test asserts that no row is empty.
- **Data:** `CLIENT_SECURITY_MATRIX` constant.
- **API and events:** none.
- **UI:** The expanded client table.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-330, ENC-090.
- **Acceptance:**
  - [ ] Five features are listed.
  - [ ] Each is present or absent with a reason.
  - [ ] Absence is visible to the person.
  - [ ] No partial state is allowed.
  - [ ] Every client has a row per feature.
  - [ ] The empty-row test exists.
- **Test plan:** unit test over the matrix, a manual read of the rendered table.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: there are no per-client capability rules. The security constants that do exist sit inside individual vault modules (`packages/core/src/private-vault/at-rest.ts`, `packages/core/src/private-vault/clipboard.ts`) and none of them is chosen per client.
- **Arabic and RTL:** Absence reasons are Arabic sentences in the table cells.

### ENC-333 What a degraded client must refuse

- **Parent / sub-features:** parent ENC-331; children ENC-335 (CLI)
- **What it does:** A client that cannot meet a requirement refuses the operation instead of performing it with weaker protection.
- **Rules and edge cases:**
  - 1. A client without secure storage refuses to persist a key, and asks for the passphrase each time instead.
  - 2. A client that cannot verify the chain refuses to show the verified badge and says verification is unavailable.
  - 3. A client that cannot block screenshots says so before the person opens a sensitive record, once per session.
  - 4. A client without a second clock source refuses to perform a time-dependent operation and says which one.
  - 5. A refusal names the missing capability, and the person can choose another client.
  - 6. A test asserts each refusal code and that no operation proceeds with a weaker path.
- **Data:** refusal codes `no_secure_storage`, `verification_unavailable`, `capture_uncontrolled`, `time_unavailable`.
- **API and events:** none.
- **UI:** The refusal line with the alternative.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-330, ENC-262.
- **Acceptance:**
  - [ ] Four refusal codes exist.
  - [ ] No weaker path exists.
  - [ ] The badge is withheld.
  - [ ] The capture notice appears once.
  - [ ] The alternative is named.
  - [ ] The refusal tests exist.
- **Test plan:** unit tests per code, UI test for the notice.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no degraded mode and no list of what it must refuse.
- **Arabic and RTL:** Each refusal is one Arabic sentence naming the missing capability.

### ENC-334 Version skew between clients

- **Parent / sub-features:** parent ENC-332; children ENC-337 (minimum versions)
- **What it does:** Clients of different versions work together on the same vault, and a version that cannot read a new format refuses rather than guessing.
- **Rules and edge cases:**
  - 1. The sync format carries a version (ENC-006, ENC-009), so an older client refuses a newer envelope by name.
  - 2. A newer client writes the current format and does not downgrade for an older peer.
  - 3. The older client's refusal message names the update, and the person can read the record on another client meanwhile.
  - 4. A client two versions behind the current one is refused at sign-in, so skew is bounded, stated as a proposal.
  - 5. Skew is recorded per device, and the device list shows the version, so support can see it without asking.
  - 6. A test asserts the refusal for a newer envelope and the two-version bound.
- **Data:** `devices.client_version`.
- **API and events:** refusal code `envelope_too_new` (ENC-009).
- **UI:** The device list with versions and the update prompt.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-009, PRM-337.
- **Acceptance:**
  - [ ] Older clients refuse newer envelopes.
  - [ ] No downgrade write exists.
  - [ ] The refusal names the update.
  - [ ] The two-version bound is a proposal.
  - [ ] Versions appear in the device list.
  - [ ] The refusal test exists.
- **Test plan:** unit tests with two simulated client versions, handler test for the device list.
- **Sources:** our design.
- **Baseline:** `[~]` envelope versioning exists and there is no skew policy: `packages/core/src/sync-crypto.ts` validates one version (`v: z.literal(1)` at `:37`) and one algorithm pair (`:38`, `:40`), so an envelope from another version is rejected rather than handled, and nothing compares client versions.
- **Arabic and RTL:** The update prompt is Arabic and names the client by its plain name.

### ENC-335 The CLI

- **Parent / sub-features:** parent ENC-333; children ENC-336 (extension)
- **What it does:** The CLI unlocks per command, never writes a key to disk, and refuses to run against a vault it cannot verify.
- **Rules and edge cases:**
  - 1. The key is held for one command and released at exit, with the same buffer clearing as any client (ENC-302).
  - 2. The CLI never writes the key or the passphrase to a file, a shell history or an environment variable it sets itself.
  - 3. A long-running CLI operation, such as an export, prompts once and keeps the key in memory for that process only.
  - 4. The CLI prints a refusal and exits non-zero when the chain does not verify, unless the person passes an explicit override flag, and the override is recorded in the audit.
  - 5. The CLI refuses to run as a different user than the one who owns the profile directory.
  - 6. A test asserts no key on disk, the non-zero exit, and the recorded override.
- **Data:** none new.
- **API and events:** audit `cli.chain_override`.
- **UI:** none.
- **Repo placement:** `apps/cli/src/commands/` (verified area), `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-302, ENC-264.
- **Acceptance:**
  - [ ] The key lives for one command.
  - [ ] No key or passphrase is persisted.
  - [ ] Long operations prompt once.
  - [ ] A failed verification exits non-zero.
  - [ ] A profile owned by another user is refused.
  - [ ] The override test exists.
- **Test plan:** CLI integration tests, a filesystem check for key material.
- **Sources:** our design.
- **Baseline:** `[~]` the CLI exists at `apps/cli/src/commands/` (including `capture.ts` and `auth.ts`) and has no vault command: nothing under `apps/cli/src` mentions a vault.
- **Arabic and RTL:** CLI output is English, and Arabic content prints as UTF-8 in the terminal's direction.

### ENC-336 The browser extension

- **Parent / sub-features:** parent ENC-335; children ENC-337 (versions)
- **What it does:** The extension can capture into the vault and read the key only for a page the person activated it on, and it declares exactly which sites it can touch.
- **Rules and edge cases:**
  - 1. The extension requests the narrowest host permissions it can and states them in the install prompt.
  - 2. A key is available to the extension only while a person-initiated action is in progress on that tab, and the key is not kept in the background worker.
  - 3. The extension cannot read a page the person has not activated it on, and it never injects a script automatically.
  - 4. A capture sends the content to the vault through the same encryption path as the app, so the extension never writes ciphertext itself.
  - 5. The extension cannot unlock the vault on its own; it asks the app or the tab for an unlocked session.
  - 6. A test asserts the permission list, the no-background-key rule and the no-auto-injection rule.
- **Data:** `manifest.json` permissions as declared.
- **API and events:** none.
- **UI:** The extension popup with the capture action.
- **Repo placement:** `apps/extension/` (verified area), `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-330, ENC-190.
- **Acceptance:**
  - [ ] Permissions are minimal and stated.
  - [ ] The key lives only during an action.
  - [ ] No automatic injection.
  - [ ] Capture uses the app's encryption path.
  - [ ] The extension cannot unlock alone.
  - [ ] The permission test exists.
- **Test plan:** extension integration tests, a manifest review in CI.
- **Sources:** our design.
- **Baseline:** `[~]` the extension app exists at `apps/extension/` with `src` and `tests`, and nothing under `apps/extension/src` mentions a vault, so there is no capture path.
- **Arabic and RTL:** The popup is Arabic and the capture action keeps the reading order.

### ENC-337 Minimum versions and forced updates

- **Parent / sub-features:** parent ENC-334; children ENC-338 (caching)
- **What it does:** A minimum client version is set per release, and a client below it is refused at sign-in with a message that says what to do.
- **Rules and edge cases:**
  - 1. The minimum is a server-side constant per client, raised only when a security fix requires it.
  - 2. A client below the minimum is refused at sign-in, and the message names the client and the minimum version.
  - 3. An already signed-in client below the minimum is refused on its next request, so an old session does not bypass the rule.
  - 4. The refusal is a 426 status with a link to the download, and the client shows a blocking screen.
  - 5. Raising the minimum is announced to workspace owners when their members are affected (PRM-406).
  - 6. A test asserts the sign-in refusal, the in-session refusal and the status code.
- **Data:** `MIN_CLIENT_VERSIONS` constant.
- **API and events:** status 426; audit `client.version_refused`.
- **UI:** The blocking update screen.
- **Repo placement:** `apps/web/src/middleware.ts` (verified area), `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-334, PRM-406.
- **Acceptance:**
  - [ ] Minimums are per client.
  - [ ] Sign-in is refused below the minimum.
  - [ ] In-session requests are refused too.
  - [ ] The status is 426 with a link.
  - [ ] Raising it is announced.
  - [ ] The in-session test exists.
- **Test plan:** handler tests for both paths, a manual check of the blocking screen.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: `apps/web/src/middleware.ts` does not exist. The request interceptor is `apps/web/proxy.ts` (Next 16's renamed middleware) with its logic in `apps/web/src/lib/host-guard.ts`, and it refuses a Host or Origin this server does not serve, not an old client version.
- **Arabic and RTL:** The blocking screen is Arabic and names the minimum version as a Latin string.

### ENC-338 What a client may keep locally

- **Parent / sub-features:** parent ENC-337; children ENC-339 (limits)
- **What it does:** Each client keeps a stated set of local state, and nothing on that list is plaintext content.
- **Rules and edge cases:**
  - 1. Allowed local state: the device key handle, the unlock record, the encrypted database, the encrypted index, the chain file, and UI preferences.
  - 2. Never kept: plaintext records, the vault key unwrapped, the passphrase, or a plaintext search history.
  - 3. A client that needs a temporary file for an export writes it only when the person asks for a plaintext export, and the app says the file is unprotected.
  - 4. The list is per client in the table, and a client with extra state declares it with a reason.
  - 5. A test scans a client's data directory after a session and asserts no plaintext marker appears.
  - 6. A test asserts the export warning appears before a plaintext export starts.
- **Data:** `CLIENT_LOCAL_STATE` constant.
- **API and events:** none.
- **UI:** The plaintext export warning.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-330, ENC-250.
- **Acceptance:**
  - [ ] Six allowed kinds are listed.
  - [ ] Four forbidden kinds are listed.
  - [ ] Temporary plaintext is export-only and warned.
  - [ ] Extra state needs a reason.
  - [ ] The directory scan test exists.
  - [ ] The export warning test exists.
- **Test plan:** directory scans in integration tests, UI test for the warning.
- **Sources:** our design.
- **Baseline:** `[ ]` no local state policy exists: no module in `packages/core/src/vault` decides what a client may keep. `packages/core/src/private-vault/at-rest.ts` says how items are stored, not what a client may cache.
- **Arabic and RTL:** The warning is two Arabic sentences, the second naming the file path.

### ENC-339 What parity cannot promise

- **Parent / sub-features:** parent ENC-330
- **What it does:** The spec states what a client table cannot establish, so a person does not read a green row as a guarantee.
- **Rules and edge cases:**
  - 1. A row says what the code is meant to do and not what a given build does; a build can be older than the table.
  - 2. A platform can change under the app, such as a screenshot control that stops working after an operating system update.
  - 3. A client running on a compromised device meets the table and still leaks.
  - 4. Parity across clients does not make a weak platform strong; it only makes the gap visible.
  - 5. The table is only as good as its tests, and a feature without a test is a claim.
  - 6. A test asserts the limits text lists these five points and that the client table links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text under the table.
- **Repo placement:** `packages/core/src/vault/clients.ts` (new).
- **Dependencies:** ENC-330, ENC-332, ENC-333.
- **Acceptance:**
  - [ ] Intent versus build is stated.
  - [ ] Platform drift is stated.
  - [ ] Device compromise is stated.
  - [ ] Parity is not strength.
  - [ ] Untested features are claims.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no parity statement is shipped.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
