# 27.120 Signing in to the vault from a new browser tab

**Status:** reachable - `apps/web/next.config.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A vault opened in a second tab raises questions of keys held twice. These entries say how tabs share or do not share a key.

### ENC-1156 One key holder per browser profile

- **Parent / sub-features:** children ENC-1157, ENC-1158, ENC-1159, ENC-1163
- **What it does:** Only one tab holds the vault key and other tabs ask it for actions instead of copying the key.
- **Rules and edge cases:**
  - 1. The holder tab is chosen by a lock the tabs agree on.
  - 2. Other tabs send requests such as decrypt this item and get the result.
  - 3. A test asserts that only one tab holds the key.
  - 4. When the holder closes, the vault locks in the other tabs.
  - 5. A request carries an item id and never the key.
  - 6. A holder tab that hangs is replaced after 10 seconds, our number, and asks for the unlock.
  - 7. The limits say that a browser extension can read any tab.
- **Data:** a lock name and message channel.
- **API and events:** holder changed event.
- **UI:** The tab notice.
- **Repo placement:** `packages/core/src/vault/sessions.ts` (new).
- **Dependencies:** ENC-560, ENC-1157, ENC-1158, ENC-1159, ENC-1163
- **Acceptance:**
  - [ ] One tab holds the key.
  - [ ] Others send requests.
  - [ ] The test exists.
  - [ ] Holder close locks others.
  - [ ] Requests carry no key.
  - [ ] Hung holders are replaced.
  - [ ] The extension limit is stated.
- **Test plan:** a holder test, a close test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the unlocked key lives in the page, not in a holder: `apps/web/src/lib/private-vault-controller.ts` keeps it in memory (key use at 226 and 437, lock at 259) and `apps/web/src/components/PrivateVaultStudio.tsx:112` locks on idle. That covers one page holding the key and locking it; the entry adds one holder per browser profile and asks between tabs instead of copying the key. `packages/core/src/vault/sessions.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1157 A second window of the same app

- **Parent / sub-features:** parent ENC-1156
- **What it does:** A second window follows the same holder rules and shows the lock state at once.
- **Rules and edge cases:**
  - 1. A new window asks the holder whether the vault is open.
  - 2. The window shows locked until the holder answers.
  - 3. A test asserts that a new window never shows plain items without an answer.
  - 4. A lock in one window locks all.
  - 5. A new window opened after a lock asks for the unlock.
  - 6. The limits say that a window can show items already decrypted.
- **Data:** none.
- **API and events:** window opened event.
- **UI:** The lock state.
- **Repo placement:** `packages/core/src/vault/sessions.ts` (new).
- **Dependencies:** ENC-1156
- **Acceptance:**
  - [ ] A new window asks.
  - [ ] It shows locked first.
  - [ ] The test exists.
  - [ ] A lock locks all.
  - [ ] A lock needs an unlock.
  - [ ] The shown limit is stated.
- **Test plan:** a window test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: nothing coordinates two windows, and `apps/web/src/lib/private-vault-controller.ts` is per-page state.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1158 Private browsing

- **Parent / sub-features:** parent ENC-1156
- **What it does:** In a private window the vault holds the key in memory only and does not store a device wrap.
- **Rules and edge cases:**
  - 1. A private window stores no device wrap and no cache.
  - 2. Every open needs the passphrase.
  - 3. A test asserts that no storage entry remains after the window closes.
  - 4. A note says that biometrics are not available.
  - 5. Sync works while open and stops at close.
  - 6. The limits say that the browser may keep traces.
- **Data:** none stored.
- **API and events:** private open event.
- **UI:** The private note.
- **Repo placement:** `packages/core/src/vault/sessions.ts` (new).
- **Dependencies:** ENC-1156
- **Acceptance:**
  - [ ] No wrap is stored.
  - [ ] The passphrase is needed.
  - [ ] The storage test exists.
  - [ ] A note is shown.
  - [ ] Sync stops at close.
  - [ ] The trace limit is stated.
- **Test plan:** a storage test, a note test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no private-window detection and no memory-only mode, because no device wrap is stored at all (see ENC-1160).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1159 Cross site safety

- **Parent / sub-features:** parent ENC-1156
- **What it does:** The vault page keeps the app's existing header policy and states the decision behind it: framing is denied, and the content policy is frame-ancestors only with no connect-src, deliberately, because inline hydration scripts, sqlite-wasm workers and user-chosen AI endpoints would break under a stricter policy. The cost is named with the decision: a script already running in the page is not stopped from sending data out.
- **Rules and edge cases:**
  - 1. Framing is denied for the whole app, the vault page included, by `X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'`, which are already sent (`apps/web/next.config.ts:54`).
  - 2. The content policy stays frame-ancestors only and carries no connect-src. That is the decision, not an omission: inline hydration scripts, sqlite-wasm workers and user-chosen AI endpoints would break under a stricter policy.
  - 3. The cost of the decision is stated in the limits: a script already running in the page, or an extension with page access, is not stopped by these headers from sending data out.
  - 4. The vault file route keeps its own sandboxing policy and `nosniff`, so a renamed file cannot run as a page.
  - 5. The vault page loads no third party script, and the vault key is never put in a cookie.
  - 6. A test asserts the headers are sent as described, and the limits say that a browser flaw can bypass headers.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/sessions.ts` (new).
- **Dependencies:** ENC-1156
- **Acceptance:**
  - [ ] Framing is denied for the vault page as it already is for the app.
  - [ ] The frame-ancestors-only policy and its reason are stated as a decision.
  - [ ] The cost of that decision is stated in the limits.
  - [ ] The header test exists.
  - [ ] No third party script loads on the vault page.
  - [ ] Cookies hold no key.
  - [ ] The flaw limit is stated.
- **Test plan:** a header test, a copy review that the decision and its cost are both stated.
- **Sources:** our design.
- **Baseline:** `[~]` framing is already blocked for the whole app, and restricting outbound connections is a decision the app has made the other way: `securityHeaders` at `apps/web/next.config.ts:54` sends `X-Frame-Options: DENY` (55) and `Content-Security-Policy: frame-ancestors 'none'` (57), and the comment at 49 says the CSP is frame-ancestors only so inline scripts and user-chosen endpoints stay open; the vault file route adds `nosniff` and a sandboxing CSP (`apps/web/src/server/handlers/vault/files/[id]/route.ts:15`). So the framing half is built and the data-leaving half is a statement to make, not a header to add.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1160 Storage of the device wrap

- **Parent / sub-features:** parent ENC-1156
- **What it does:** The wrapped device key is stored in browser storage that scripts of other origins cannot read, and it is not enough to open the vault.
- **Rules and edge cases:**
  - 1. The stored wrap needs the passphrase or a platform credential.
  - 2. The wrap is not readable from a different origin.
  - 3. A test asserts that the wrap alone cannot decrypt an item.
  - 4. Clearing site data removes the wrap and the vault asks for the passphrase.
  - 5. The wrap has a version for later changes.
  - 6. The limits say that a script on the same origin can read storage.
- **Data:** a stored wrap.
- **API and events:** none.
- **UI:** The sign in screen.
- **Repo placement:** `packages/core/src/vault/sessions.ts` (new).
- **Dependencies:** ENC-1156
- **Acceptance:**
  - [ ] The wrap needs a second factor.
  - [ ] Other origins cannot read it.
  - [ ] The test exists.
  - [ ] Clearing data removes it.
  - [ ] A version exists.
  - [ ] The same origin limit is stated.
- **Test plan:** a wrap test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no device wrap is stored. Unlock today is the passphrase or the recovery key through the key ring (`packages/core/src/private-vault/key-ring.ts:199`) and the key is memory-only.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1161 Idle in a hidden tab

- **Parent / sub-features:** parent ENC-1156
- **What it does:** A tab that is hidden counts as idle on the shorter background rule.
- **Rules and edge cases:**
  - 1. A hidden tab starts the background timer.
  - 2. The timer is 15 seconds, our number, matching the app rule.
  - 3. A test asserts that a hidden tab locks after the timer.
  - 4. A tab brought back inside the timer needs no unlock.
  - 5. A tab that cannot report its state is treated as hidden.
  - 6. The limits say that the browser may pause timers.
- **Data:** none.
- **API and events:** tab hidden event.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/sessions.ts` (new).
- **Dependencies:** ENC-1156
- **Acceptance:**
  - [ ] Hidden tabs start the timer.
  - [ ] The timer is 15 seconds.
  - [ ] The test exists.
  - [ ] Return inside the timer is free.
  - [ ] Unknown state is hidden.
  - [ ] The pause limit is stated.
- **Test plan:** a timer test, a state test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` locking on idle and on background exists: `apps/web/src/lib/private-vault-controller.ts:259` and `apps/web/src/components/PrivateVaultStudio.tsx:112`. That covers one idle rule for a visible page; the entry adds a shorter rule for a hidden tab.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1162 Closing the browser

- **Parent / sub-features:** parent ENC-1156
- **What it does:** Closing the browser clears memory keys, and the next start asks for the passphrase or a platform credential.
- **Rules and edge cases:**
  - 1. The key lives in memory only.
  - 2. A crash loses the key and the vault asks again.
  - 3. A test asserts that a restart needs an unlock.
  - 4. A restored session is not unlocked.
  - 5. The tab shows the lock state before any item.
  - 6. The limits say that a browser can restore page content from its own cache.
- **Data:** none.
- **API and events:** none.
- **UI:** The lock state.
- **Repo placement:** `packages/core/src/vault/sessions.ts` (new).
- **Dependencies:** ENC-1156
- **Acceptance:**
  - [ ] The key is in memory only.
  - [ ] Crashes lose the key.
  - [ ] The test exists.
  - [ ] Restored sessions are locked.
  - [ ] The lock shows first.
  - [ ] The cache limit is stated.
- **Test plan:** a restart test, a restore test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no platform-credential unlock path; the passphrase and the recovery key are the only ways in (`packages/core/src/private-vault/key-ring.ts:199`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1163 What this cannot promise

- **Parent / sub-features:** parent ENC-1156
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A browser tab cannot be safe from an extension.
  - 2. A browser tab cannot stop a script on the same origin.
  - 3. A browser tab cannot control the browser's cache.
  - 4. A browser tab cannot lock a paused timer.
  - 5. A browser tab cannot hide a decrypted item on screen.
  - 6. A browser tab cannot hold a key through a crash.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/sessions.ts` (new).
- **Dependencies:** ENC-1156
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
