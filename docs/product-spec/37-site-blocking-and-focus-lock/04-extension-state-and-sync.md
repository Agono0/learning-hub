# 37.04 Extension state and sync

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. The extension learns the lock from the desktop app or the web app. It trusts a loopback reply by pairing token only, and trusts a web reply only when a signed proof verifies. The code itself states that loopback is not authenticated.

### LOK-401 Stored state validation

- **Parent / sub-features:** none
- **What it does:** Everything the extension keeps in `chrome.storage.local` is checked by one reader before use. Stale, hand-edited or wrong-typed values are dropped instead of trusted.
- **Rules and edge cases:**
  1. Storage keys are `pairingToken`, `loopbackPort` and `lastKnownLock`.
  2. A port must be an integer from 1 to 65535, from a number or a numeric string; anything else becomes the default 47615.
  3. A token is trimmed, and an empty token is treated as absent.
  4. A lock must have a boolean `active`; otherwise it is `null`. Missing or wrong-typed `endsAt` becomes `null`, and non-string domain entries are filtered out.
  5. An unknown `source` value becomes `legacy`.
  6. `migratedAt` is kept only on a legacy entry and only when it parses as a date.
  7. `isLockActive` is true only while `active` is set and `endsAt` is later than now. A lock with `active: true` and no end is not active.
- **Data:** `StoredLock {active, endsAt, domains, source?, migratedAt?}`, `ExtensionState {pairingToken?, loopbackPort, lastKnownLock}`.
- **API and events:** none.
- **UI:** read by the popup (LOK-602).
- **Repo placement:** `apps/extension/src/state.ts`, tests `apps/extension/tests/state.test.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] Port `"70000"` and `"abc"` both fall back to 47615.
  - [ ] A lock without a boolean `active` reads as `null`.
  - [ ] An active lock whose end has passed reads as not active.
- **Test plan:** unit tests exist for ports, well-formed state and the active check; add one for `migratedAt` rules.
- **Sources:** `apps/extension/src/state.ts`, `apps/extension/tests/state.test.ts` (read, verified).
- **Baseline:** [x] `apps/extension/src/state.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-402 Sync order: loopback, verified web fallback, cache

- **Parent / sub-features:** parent of LOK-403, LOK-404
- **What it does:** One sync pass asks the desktop app first, then the web app with a proof check, then falls back to the last lock it saved. The result decides whether rules are applied or cleared.
- **Rules and edge cases:**
  1. Loopback: `GET http://127.0.0.1:<port>/v1/lock` with the pairing token as a bearer header. With no token stored, loopback is skipped.
  2. A good loopback reply also triggers a fire-and-forget `POST /v1/heartbeat` carrying the extension id.
  3. Web fallback: `GET http://localhost:3000/api/focus/max?nonce=<random>` with no token in the URL or body. Without a stored token the fallback is not tried at all.
  4. Every request has a 5 second timeout that covers headers and body, and a 64 KB body cap that is checked on the declared length and again while streaming.
  5. A reply that fails to verify is treated like a failed fetch. It never changes rules or the cache.
  6. A fetched active lock with a future end applies rules; any other fetched result clears them. The lock is saved with its source label either way.
  7. With nothing fetched and a cached lock, the cache decides using its own end time; with no cache, rules are cleared.
- **Data:** `lastKnownLock.source` is `loopback`, `fallback-verified` or `legacy`.
- **API and events:** `GET /v1/lock`, `POST /v1/heartbeat` on the native bridge (`apps/native/src-tauri/src/loopback_http.rs`, not read here), `GET /api/focus/max`.
- **UI:** none.
- **Repo placement:** `apps/extension/src/sync.ts` (`runSync`, `readBoundedJson`), `apps/extension/src/service-worker.ts`, tests `apps/extension/tests/sync.test.ts`.
- **Dependencies:** LOK-401, LOK-403, LOK-404.
- **Acceptance:**
  - [ ] A forged unsigned reply with `active: false` does not clear an active cached lock.
  - [ ] An oversize body is ignored without being fully read.
  - [ ] Two overlapping passes leave only the later one's effects.
- **Test plan:** `sync.test.ts` already holds these cases; run on every change to `sync.ts`. Manual: stop the app and confirm the cached lock still blocks.
- **Sources:** `apps/extension/src/sync.ts`, `apps/extension/src/service-worker.ts`, `apps/extension/tests/sync.test.ts` (read, verified).
- **Baseline:** [x] `apps/extension/src/sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-403 Signed lock proof for the web fallback

- **Parent / sub-features:** child of LOK-402
- **What it does:** The web app signs the lock it reports with HMAC-SHA256 under the pairing token the user pasted into the extension. The extension accepts the web reply only if the signature and every bound field check out.
- **Rules and edge cases:**
  1. The nonce is 16 to 64 characters from letters, digits, `_` and `-`, created fresh for each request, and the proof must echo it. A replayed old reply fails.
  2. `issuedAt` may differ from the verifier clock by at most 120 seconds, and the proof may live at most 120 seconds. The signer defaults to 60.
  3. The domain list is lowercased, validated, de-duplicated and sorted, at most 500 entries of at most 253 characters. A list that is valid but not already in that order fails.
  4. For an active lock the accepted end is the earlier of `endsAt` and `hardCapAt`. It must be in the future and within 4 hours of the verifier clock.
  5. An active proof without an end fails. An inactive proof is valid and has a null end.
  6. The signed text has a fixed tag and length-prefixed fields, so one value cannot borrow bytes from its neighbor.
  7. Threat limit, stated in the code: this stops a responder that does not know the token. It does not stop a process that can read the database, the extension storage, or the token from the running web app.
- **Data:** `LockProof {v, nonce, issuedAt, expiresAt, lock, mac}`; the web side reads the token through `getFocusBridgeToken` and never returns it.
- **API and events:** `GET /api/focus/max?nonce=`; the `proof` field is omitted when there is no nonce, no bridge row or the lock cannot be represented. A standard-mode session with no end is reported inactive.
- **UI:** none.
- **Repo placement:** `packages/core/src/focus-lock/fallback-proof.ts` (`signLockProof`, `verifyLockProof`), `apps/web/src/server/handlers/focus/max/route.ts`, tests in `apps/extension/tests/sync.test.ts`.
- **Dependencies:** LOK-402, LOK-405.
- **Acceptance:**
  - [ ] A proof signed with another token, another nonce or an altered field is rejected.
  - [ ] A proof 3 minutes old is rejected.
  - [ ] An `endsAt` past `hardCapAt` is applied with the earlier time.
- **Test plan:** sync tests cover rotation, tampering and cap handling; add a unit file for `fallback-proof.ts` (none located, path `unknown`).
- **Sources:** `packages/core/src/focus-lock/fallback-proof.ts`, `apps/web/src/server/handlers/focus/max/route.ts` (read, verified).
- **Baseline:** [x] `packages/core/src/focus-lock/fallback-proof.ts`.
- **Arabic and RTL:** no direction-specific behavior; domains are ASCII.

### LOK-404 Legacy cached lock window

- **Parent / sub-features:** child of LOK-402
- **What it does:** A lock saved by an older extension version has no provenance, so it may have come from an unsigned reply. It is still honored, but only for a short, fixed window that cannot grow.
- **Rules and edge cases:**
  1. A legacy entry is honored until the earlier of its own `endsAt` and 4 hours after it was first seen by this version.
  2. First sight stamps `migratedAt` and saves it once. Later passes and restarts keep that stamp, so the window never slides.
  3. A `migratedAt` in the future (clock moved back, edited storage) is clamped to now, so the window is never longer than now plus 4 hours.
  4. A legacy entry is never relabeled as verified. Only a fresh verified result replaces it.
  5. An inactive legacy entry is not stamped.
  6. The legacy window applies only when no fetch succeeded; any verified result takes over at once.
- **Data:** `StoredLock.migratedAt` (ISO).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/extension/src/sync.ts` (`cachedLockUntil`, cache branch of `runSync`), `apps/extension/src/state.ts`, tests `apps/extension/tests/sync.test.ts`, `apps/extension/tests/service-worker-wiring.test.ts`.
- **Dependencies:** LOK-401, LOK-402.
- **Acceptance:**
  - [ ] A legacy lock first seen at T stops being honored at T plus 4 hours even if its end is later.
  - [ ] A future `migratedAt` cannot extend the window.
  - [ ] The window survives a worker restart.
- **Test plan:** the legacy cases in `sync.test.ts` exist (the `legacy cache migration` and `legacy persistence` groups); keep them in the required set. Remove the code path once no pre-provenance installs remain (date `proposal`: review at the next extension major version).
- **Sources:** `apps/extension/src/sync.ts`, `apps/extension/src/state.ts` (read, verified).
- **Baseline:** [x] `apps/extension/src/sync.ts` `cachedLockUntil`.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-405 Pairing token lifecycle

- **Parent / sub-features:** related LOK-403, LOK-602
- **What it does:** The pairing token ties the extension to the user's app. The app creates it, the user pastes it into the extension popup, and rotating it cuts off any extension holding the old one.
- **Rules and edge cases:**
  1. `GET /api/focus/bridge` creates the bridge row on first use and returns the token, the last heartbeat time, the extension id and port 47615.
  2. The port is a fixed value in the handler. The extension port setting can differ, which breaks loopback until the two match.
  3. `POST` with `rotate` issues a new token. Proofs signed with the old token then fail and the cache decides until the user pastes the new one.
  4. `POST` with `heartbeat` stores the time and optional extension id.
  5. `GET /api/focus/max` reads the token without creating it, so a status read cannot create credentials.
  6. The popup token input is a plain text field with autocomplete off, so the token is visible while typed or pasted.
- **Data:** `focusBridge` table row: token, `lastHeartbeatAt`, `extensionId`.
- **API and events:** `GET/POST /api/focus/bridge`.
- **UI:** token field in the popup (LOK-602); the app settings screen path is `unknown`.
- **Repo placement:** `apps/web/src/server/handlers/focus/bridge/route.ts`, `packages/db/src/repos/focus-lock.ts` (`getOrCreateFocusBridge`, `rotateFocusBridgeToken`, `recordFocusBridgeHeartbeat`).
- **Dependencies:** LOK-403.
- **Acceptance:**
  - [ ] Rotation makes an old-token proof fail verification.
  - [ ] A lock status read with no bridge row creates no row.
  - [ ] A heartbeat updates `lastHeartbeatAt`.
- **Test plan:** handler tests for each action; manual: rotate, confirm the extension falls back to cache until re-paired.
- **Sources:** `apps/web/src/server/handlers/focus/bridge/route.ts`, `packages/db/src/repos/focus-lock.ts`, `apps/extension/src/popup.html` (read, verified).
- **Baseline:** [x] `apps/web/src/server/handlers/focus/bridge/route.ts`.
- **Arabic and RTL:** the token is ASCII; the field should be forced left to right in an Arabic UI.
