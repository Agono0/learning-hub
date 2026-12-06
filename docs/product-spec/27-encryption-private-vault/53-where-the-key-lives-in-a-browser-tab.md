# 27.53 Where the key lives in a browser tab

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `apps/web/tests/hotkey-store.test.ts` imports it; not driven in a browser.

The web client has no secure enclave and no native process. These entries say where the vault key sits in a browser and what the tab does when it reloads, sleeps, or is duplicated.

### ENC-520 The key lives in one tab's memory as a non-extractable key

- **Parent / sub-features:** children ENC-521 (reload), ENC-523 (tab discard), ENC-529 (limits)
- **What it does:** The unwrapped key exists only as a non-extractable crypto key in the memory of the tab that unlocked, and never as bytes the page can read.
- **Rules and edge cases:**
  - 1. The key is imported with extractable false, so page script can use it and cannot export it.
  - 2. The vault never holds the raw key in a string, an array, or a typed array after the import step, and the import buffer is overwritten before it is dropped.
  - 3. The key handle is held in a closure owned by the vault module, not on a global object.
  - 4. There is no debug hook that exposes the handle, and the production build strips any development accessor.
  - 5. A second tab does not receive the handle, and it cannot be sent through a message channel because a non-extractable key is not structured cloneable.
  - 6. The tab shows a lock state derived from the handle being present, not from a separate flag that could drift.
  - 7. A test asserts that the handle is non-extractable and that the vault module exposes no export path.
- **Data:** none; the key is not stored.
- **API and events:** none.
- **UI:** The lock state in the header.
- **Repo placement:** `apps/web/src/lib/vault/key-handle.ts` (new).
- **Dependencies:** ENC-110, ENC-310, ENC-521.
- **Acceptance:**
  - [ ] The key is imported non-extractable.
  - [ ] No raw key survives in page memory.
  - [ ] The handle is closure scoped.
  - [ ] No production accessor exists.
  - [ ] A second tab cannot receive the handle.
  - [ ] The lock state comes from the handle.
  - [ ] The non-extractable test exists.
- **Test plan:** an extractability test, a global scope scan test, a two tab test.
- **Sources:** our design.
- **Baseline:** `[~]` the key handling exists in core, not in the web app: `packages/core/src/private-vault/vault-key.ts:110`, `packages/core/src/private-vault/at-rest.ts:78` and `packages/core/src/private-vault/key-ring.ts:182` each import the key as a non-extractable AES-GCM `CryptoKey`, and `apps/web/src/lib/private-vault-controller.ts:114` holds it as `private key: CryptoKey | null`, documented at line 13 as a non-extractable key in memory. What does not exist is the named module: `apps/web/src/lib/vault/` is not a directory.
- **Arabic and RTL:** The lock state labels are short Arabic words.

### ENC-521 A reload locks the vault

- **Parent / sub-features:** parent ENC-520
- **What it does:** A page reload drops the handle, so the vault is locked afterwards and asks for the PIN again.
- **Rules and edge cases:**
  - 1. The reload path does not restore the handle from any storage, because nothing was written.
  - 2. The app starts locked after a reload and the person enters the PIN to unlock.
  - 3. The unlock is per tab, so two tabs each need one unlock and there is no shared session key.
  - 4. A reload during an unsaved edit offers the draft recovery before the lock screen (ENC-372).
  - 5. The lock screen appears before any item content is rendered, so no plaintext flashes on the way in.
  - 6. The reload costs one PIN entry, and the help says so, because that cost is the point.
  - 7. A test asserts that no storage write contains key material after an unlock and a reload.
- **Data:** none.
- **API and events:** none.
- **UI:** The lock screen after a reload.
- **Repo placement:** `apps/web/src/lib/vault/session.ts` (new).
- **Dependencies:** ENC-520, ENC-372, ENC-050.
- **Acceptance:**
  - [ ] No restore path exists.
  - [ ] The app starts locked.
  - [ ] Unlock is per tab.
  - [ ] Draft recovery is offered first.
  - [ ] The lock screen precedes content.
  - [ ] The cost is stated in help.
  - [ ] The storage scan test exists.
- **Test plan:** a reload test, a two tab test, a storage scan test.
- **Sources:** our design.
- **Baseline:** `[~]` locking on a reload is already the client's behaviour: `apps/web/src/components/PrivateVaultStudio.tsx:132` locks on unmount, with the comment that leaving the page locks the vault and the key never outlives the screen, and line 112 registers a `visibilitychange` handler that locks when the tab goes hidden. What does not exist is a session module at the named path.
- **Arabic and RTL:** The lock screen text is Arabic.

### ENC-522 Nothing about the key is written to browser storage

- **Parent / sub-features:** parent ENC-520; children ENC-050
- **What it does:** The web client keeps no key material in local storage, session storage, IndexedDB, or cookies, ever; device-local state is allowed where the thing it describes is itself device-local.
- **Rules and edge cases:**
  - 1. The rule covers the raw key, the unwrapped key, the PIN, and any derived value that alone unlocks the vault.
  - 2. It also covers the wrapped key, which the service holds and the browser does not need to keep.
  - 3. Ciphertext, item metadata, and the offline read cache are allowed, because they are not keys (ENC-371).
  - 4. A session cookie identifies the signed in account and never unlocks the vault, and the two are separate.
  - 5. The client writes an allowlist of storage keys, and a test asserts that no key outside the allowlist is written.
  - 6. A crash dump or a browser sync of storage therefore cannot carry the key, and the help says that is the reason for the PIN cost.
  - 7. The allowlist is one constant, and a new storage write needs a change to it.
  - 8. The one device-local entry is the vault's own access log, which describes this device's activity and stays on this device: it is never uploaded, and if it ever needs to leave the device it needs a different home and its own decision.
- **Data:** the storage key allowlist.
- **API and events:** none.
- **UI:** The help line on why the PIN is asked again.
- **Repo placement:** `apps/web/src/lib/vault/storage-rules.ts` (new).
- **Dependencies:** ENC-520, ENC-050, ENC-371.
- **Acceptance:**
  - [ ] Key, PIN and derived values are excluded.
  - [ ] The wrapped key is excluded.
  - [ ] Ciphertext and cache are allowed.
  - [ ] The session cookie does not unlock.
  - [ ] The allowlist is enforced and tested.
  - [ ] The help line states the reason.
  - [ ] The allowlist is a single constant.
  - [ ] The access log is never uploaded.
- **Test plan:** an allowlist test, a storage scan after a full session, a cookie test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/browser-tab-key.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing enforces this today, and the web client does write vault state to browser storage: `apps/web/src/components/PrivateVaultStudio.tsx:60` appends access-log rows with `appendAccessRow(window.localStorage, ...)` and passes `window.localStorage` as the storage at line 69. No key material goes there; the access log does, as device-local state of the kind the rule now allows. Its only uses are local: `readAccessLog` and `appendAccessRow` against a local store (`apps/web/src/lib/private-vault-controller.ts:437`, `:442`, `:452`) and the same call at `apps/web/src/components/PrivateVaultStudio.tsx:60`, and no upload path for it exists.
- **Arabic and RTL:** The help line is one Arabic sentence.

### ENC-523 When the browser discards a background tab

- **Parent / sub-features:** parent ENC-520
- **What it does:** A discarded tab loses its handle and comes back locked, and the app treats discard as a lock rather than a bug.
- **Rules and edge cases:**
  - 1. On a discard, the tab's script state is gone and the vault is locked when the tab is restored.
  - 2. The restore path renders the lock screen and does not attempt to reconstruct the handle.
  - 3. An operation that was in flight when the tab was discarded is reported as not completed, and the person is not shown a success.
  - 4. A pending write is left as pending and is reconciled on the next unlock, never assumed applied (ENC-371).
  - 5. The lock timeout (ENC-050) still applies on top of a discard, and a restored tab that was already past the timeout stays locked.
  - 6. A test simulates a discard by dropping the module state and asserts the lock screen appears.
  - 7. The app never tries to keep a tab alive to protect the key, because a browser may discard it anyway.
- **Data:** none.
- **API and events:** none.
- **UI:** The lock screen on restore.
- **Repo placement:** `apps/web/src/lib/vault/session.ts` (new).
- **Dependencies:** ENC-520, ENC-050, ENC-371.
- **Acceptance:**
  - [ ] A discard leads to locked.
  - [ ] No handle reconstruction.
  - [ ] In flight work is reported as not completed.
  - [ ] Pending writes reconcile on unlock.
  - [ ] The lock timeout still applies.
  - [ ] The discard simulation test exists.
  - [ ] No keep alive attempt exists.
- **Test plan:** a discard test, an in flight report test, a timeout test.
- **Sources:** our design.
- **Baseline:** `[~]` a hidden tab already locks: `apps/web/src/components/PrivateVaultStudio.tsx:112` registers `onVis`, which calls `setBackground(document.visibilityState === 'hidden')` through the controller (`setBackground` at `apps/web/src/lib/private-vault-controller.ts:259`), and the lock reason is `privatevault.lock.background`. What does not exist is discard-specific handling, and no `pageshow` or bfcache handler exists anywhere in apps/web.
- **Arabic and RTL:** The not completed message is one Arabic sentence.

### ENC-524 Two tabs on the same account

- **Parent / sub-features:** parent ENC-520; children ENC-444
- **What it does:** Each tab unlocks on its own, and a tab never borrows another tab's key, so closing one tab does not lock the other.
- **Rules and edge cases:**
  - 1. Each tab runs its own unlock ceremony and holds its own handle.
  - 2. A tab never asks another tab to perform a decryption, so there is no cross tab message carrying plaintext.
  - 3. Closing one tab leaves the other unlocked, and the other tab's handle is unaffected.
  - 4. The PIN is entered per tab, and the help says the cost is deliberate.
  - 5. A tab opened by a link into an item starts locked and shows the item after unlock, without losing the destination.
  - 6. Two tabs writing the same item follow the normal conflict rules (ENC-230), and the tab holding an older version sees the conflict, not a silent overwrite.
  - 7. A test asserts that no cross tab message contains item plaintext or key material.
- **Data:** none.
- **API and events:** none.
- **UI:** The unlock prompt per tab.
- **Repo placement:** `apps/web/src/lib/vault/session.ts` (new).
- **Dependencies:** ENC-444, ENC-520, ENC-230.
- **Acceptance:**
  - [ ] Unlock is per tab.
  - [ ] No cross tab decryption.
  - [ ] Closing one tab leaves the other unlocked.
  - [ ] The per tab cost is stated.
  - [ ] A deep link survives the lock screen.
  - [ ] Conflicts follow the sync rules.
  - [ ] The message scan test exists.
- **Test plan:** a two tab test, a deep link test, a conflict test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/browser-tab-key.ts`, `packages/core/src/private-vault/session.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no cross-tab coordination for the vault. The only cross-tab listeners in apps/web are appearance (`apps/web/src/components/AppearanceApplier.tsx:57`) and hotkeys (`apps/web/src/lib/hotkey-store.ts:81`).
- **Arabic and RTL:** The unlock prompt is Arabic.

### ENC-525 The back button cache

- **Parent / sub-features:** parent ENC-520
- **What it does:** A page restored from the browser's back and forward cache is treated as a new load and re-checked before content is shown.
- **Rules and edge cases:**
  - 1. The app listens for the page show event and treats a restored page as locked unless the handle is still present.
  - 2. A restored page that still holds a handle checks the lock timeout before showing content (ENC-050).
  - 3. A restored page never shows content that was rendered before a lock in the same tab.
  - 4. The check runs before the first paint of item content, and a brief blank frame is acceptable where a flash of content is not.
  - 5. A test covers the three cases: handle present and within timeout, handle present and past timeout, handle absent.
  - 6. The app does not rely on the browser clearing the cache, because browsers differ.
  - 7. The restore path does not re-run the network fetch for a locked page, so a locked page shows the lock screen rather than a spinner.
- **Data:** none.
- **API and events:** none.
- **UI:** The lock screen on restore.
- **Repo placement:** `apps/web/src/lib/vault/session.ts` (new).
- **Dependencies:** ENC-520, ENC-050, ENC-521.
- **Acceptance:**
  - [ ] The page show event is handled.
  - [ ] The timeout is checked on restore.
  - [ ] Pre lock content is not shown.
  - [ ] The check precedes paint.
  - [ ] All three cases are tested.
  - [ ] No reliance on the browser clearing.
  - [ ] A locked restore shows the lock screen, not a spinner.
- **Test plan:** a back cache test per case, a paint order test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/browser-tab-key.ts`, `packages/core/src/private-vault/session.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no `pageshow` or bfcache handler in apps/web, so a page restored from the back and forward cache is not re-checked today.
- **Arabic and RTL:** The lock screen text is Arabic.

### ENC-526 The service worker never holds a key

- **Parent / sub-features:** parent ENC-520; children ENC-371
- **What it does:** The background worker handles caching and notifications only, and no decryption happens there.
- **Rules and edge cases:**
  - 1. The service worker never imports a key and never calls a decrypt function.
  - 2. It may cache ciphertext and item metadata for offline use (ENC-371).
  - 3. A notification about an encrypted item is built from metadata the service sent, not from decrypted content (ENC-401).
  - 4. A background sync that runs without an open tab uploads ciphertext only, and a queued decrypt is refused there.
  - 5. The worker's message handler accepts an allowlisted set of message kinds, and a decrypt request is not among them.
  - 6. A test asserts the worker bundle contains no crypto import path for decryption.
  - 7. The limits state that offline decrypt without an unlocked tab is not supported, and that this is deliberate.
- **Data:** the worker message allowlist.
- **API and events:** none.
- **UI:** None; this is a rule about the worker.
- **Repo placement:** `apps/web/src/service-worker.ts` (extend).
- **Dependencies:** ENC-371, ENC-401, ENC-529.
- **Acceptance:**
  - [ ] No key import in the worker.
  - [ ] Ciphertext and metadata caching is allowed.
  - [ ] Notification text comes from metadata.
  - [ ] A queued decrypt is refused.
  - [ ] The message allowlist excludes decrypt.
  - [ ] The bundle scan test exists.
  - [ ] The offline limit is stated.
- **Test plan:** a bundle scan test, a message allowlist test, an offline sync test.
- **Sources:** our design.
- **Baseline:** `[~]` a service worker exists, just not at the named path: `apps/web/public/sw.js` (157 lines), registered from `apps/web/src/platform/pwa.ts:28`. Its header (lines 4-11) says navigations are network-first with a cached shell and non-GET API calls are never cached, and it holds no key and does no decryption. `apps/web/src/service-worker.ts` is absent.
- **Arabic and RTL:** The notification text is Arabic and comes from metadata, so the worker needs no key.

### ENC-527 Crash reports and telemetry

- **Parent / sub-features:** parent ENC-520; children ENC-470
- **What it does:** Error reporting cannot carry plaintext or key material, and the redaction is enforced before the payload leaves the page.
- **Rules and edge cases:**
  - 1. A crash report carries a message, a stack, a route pattern, and a build id, and no item content.
  - 2. The error object is scrubbed of any value that came from a decrypt call, and the scrub list is one constant.
  - 3. A route pattern never contains an item id, and the route is normalized before it is attached.
  - 4. The telemetry client is initialized with a redaction hook that runs on every event, not only on errors.
  - 5. A test feeds a payload containing a canary string from a decrypted field and asserts the string is absent from what the client sends.
  - 6. A crash inside the vault module reports the module and the error class only, and no ciphertext and no key handle.
  - 7. The limits state that a browser extension with page access is outside what the product can protect against.
- **Data:** the redaction constant.
- **API and events:** the telemetry payload shape.
- **UI:** None.
- **Repo placement:** `apps/web/src/lib/telemetry/redact.ts` (new).
- **Dependencies:** ENC-470, ENC-520, ENC-529.
- **Acceptance:**
  - [ ] The payload field list is fixed.
  - [ ] The scrub list is one constant.
  - [ ] Routes are normalized.
  - [ ] The redaction hook runs on every event.
  - [ ] The canary test exists.
  - [ ] A vault error reports class only.
  - [ ] The extension limit is stated.
- **Test plan:** a canary test, a route normalization test, a hook coverage test.
- **Sources:** our design.
- **Baseline:** `[~]` telemetry redaction exists: `apps/web/src/lib/telemetry.ts` (`CrashReportPayload` line 15, `sanitizeString` line 59, `sanitizeContext` line 83, `reportError` line 127), with the rules from `packages/core/src/logging/scrub.ts` (`CRASH_REDACTION_RULES`) applied in `apps/web/src/server/handlers/telemetry/policy/route.ts:8`. What is missing is a vault-specific rule: no scrub rule names key material, and `apps/web/src/lib/telemetry/` is not a directory.
- **Arabic and RTL:** Not applicable to payloads; any user facing error text is Arabic.

### ENC-528 Clipboard and screen protection in a browser

- **Parent / sub-features:** parent ENC-520; children ENC-100
- **What it does:** The browser cannot block screenshots or a clipboard copy, so the product says so instead of pretending.
- **Rules and edge cases:**
  - 1. The web client does not claim screenshot protection, because the platform gives no reliable signal.
  - 2. Copy from a decrypted field is allowed, and the copy is the person's action and their responsibility, stated once in the help.
  - 3. The client can clear the clipboard on a lock only where the platform permits it, and it does not rely on that for safety.
  - 4. A paste into the vault is treated as an import and follows the import rules (ENC-260).
  - 5. The native apps keep their own screen protection rules (ENC-100), and the help says the web client is weaker.
  - 6. A test asserts that no UI string claims screen or clipboard protection on the web.
  - 7. The limits name the three things a browser cannot do: block a screenshot, block a copy, and prove the tab is the only reader.
- **Data:** none.
- **API and events:** none.
- **UI:** The one line in the help and the lock clipboard attempt.
- **Repo placement:** `apps/web/src/lib/vault/clipboard.ts` (new).
- **Dependencies:** ENC-100, ENC-260, ENC-529.
- **Acceptance:**
  - [ ] No screenshot protection claim.
  - [ ] Copy is allowed with the one line stated.
  - [ ] Clipboard clearing is best effort only.
  - [ ] Paste follows the import rules.
  - [ ] The native comparison is stated.
  - [ ] The no claim test exists.
  - [ ] The three browser limits are named.
- **Test plan:** a copy string review, a clipboard attempt test, a paste routing test.
- **Sources:** our design.
- **Baseline:** `[~]` a clipboard module exists in core: `packages/core/src/private-vault/clipboard.ts` (`SecretClipboard` line 37, `CLIPBOARD_CLEAR_MS = 30_000` line 17). The browser-specific module does not: `apps/web/src/lib/vault/clipboard.ts` is absent and `apps/web/src/lib/vault/` is not a directory.
- **Arabic and RTL:** The help line is one Arabic sentence.

### ENC-529 What the browser client cannot promise

- **Parent / sub-features:** parent ENC-520
- **What it does:** The limits are stated, because a web vault looks like the native one and is not.
- **Rules and edge cases:**
  - 1. It cannot protect content from a browser extension or a script injected into the page, since both run with page access.
  - 2. It cannot keep the vault unlocked across a reload, and it does not try.
  - 3. It cannot block a screenshot or a clipboard copy.
  - 4. It cannot decrypt offline without an unlocked tab.
  - 5. It cannot promise that a non-extractable key is unreachable by a browser flaw, only that page script cannot export it.
  - 6. It cannot protect against a compromised browser build, and the help says the native app is the stronger client.
  - 7. Nothing here weakens encryption, and a conflict between a smoother web session and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the web client help.
- **Repo placement:** `apps/web/src/lib/vault/session.ts` (new).
- **Dependencies:** ENC-520, ENC-526, ENC-528.
- **Acceptance:**
  - [ ] The extension limit is stated.
  - [ ] The reload limit is stated.
  - [ ] The screenshot and copy limit is stated.
  - [ ] The offline decrypt limit is stated.
  - [ ] The key reachability limit is stated.
  - [ ] The browser build limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no browser limits text and no session module at the named path.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
