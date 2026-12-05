# 09.135 Signed request contents

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/core/src/identity-crypto.ts (requestSigningPayload, digestHex, identityChallenge, key functions). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1380 What a signed request says

- **Parent / sub-features:** parent COL-010, children COL-1380.1 to COL-1380.2
- **What it does:** Pins the text signed for one request to a worker.
- **Rules and edge cases:**
  1. The text has six parts joined by a pipe: lh-req:v1, method, host, path and query, timestamp, body hash.
  2. The method is turned to upper case.
  3. The query is part of the path, so changing a query value breaks the signature.
  4. The timestamp is in milliseconds as a number.
  5. Any change in any part breaks the signature.
  6. A test asserts that get and GET give the same text.
- **Data:** none.
- **API and events:** requestSigningPayload.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Six parts.
  - [ ] Method upper.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] requestSigningPayload builds this text.
- **Arabic and RTL:** None.

### COL-1381 Body hash

- **Parent / sub-features:** parent COL-1380, children COL-1381.1 to COL-1381.2
- **What it does:** States how the body is bound.
- **Rules and edge cases:**
  1. The body hash is the SHA-256 of the exact body bytes, in lower case hex.
  2. digestHex accepts text or bytes.
  3. Text is read as UTF-8.
  4. A body changed by one byte changes the hash.
  5. An empty body still has a hash, the hash of nothing.
  6. A test asserts the known hash of the empty string.
- **Data:** none.
- **API and events:** digestHex.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1380
- **Acceptance:**
  - [ ] Exact bytes.
  - [ ] Hex lower.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] digestHex returns lower case hex of SHA-256.
- **Arabic and RTL:** Arabic text hashes as UTF-8 bytes.

### COL-1382 Five minute clock window

- **Parent / sub-features:** parent COL-1380, children COL-1382.1 to COL-1382.2
- **What it does:** Pins the time window.
- **Rules and edge cases:**
  1. SIGNED_REQUEST_WINDOW_MS is 5 minutes.
  2. A timestamp may differ from the verifier's clock by that much in either direction.
  3. A request outside the window is refused.
  4. A member whose device clock is wrong sees failures.
  5. The member should see a clear clock message (proposal).
  6. A test asserts the constant equals 300,000.
- **Data:** none.
- **API and events:** signed request headers.
- **UI:** a check your clock message.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1380
- **Acceptance:**
  - [ ] Both directions.
  - [ ] Clear message.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the constant exists; the check that uses it is in the worker.
- **Arabic and RTL:** Message is translated.

### COL-1383 Host and path binding

- **Parent / sub-features:** parent COL-1380, children COL-1383.1 to COL-1383.2
- **What it does:** States what a request cannot be reused for.
- **Rules and edge cases:**
  1. The host is signed, so a request for one worker fails on another.
  2. The path is signed, so a request for one route fails on another.
  3. The method is signed, so a read cannot become a write.
  4. An attacker who sees one request cannot change it.
  5. The attacker can still replay it inside the window (proposal: add a request id).
  6. A test asserts that a different path fails.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1380
- **Acceptance:**
  - [ ] Bound parts.
  - [ ] Replay noted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] binding exists; a request id for replay is not built.
- **Arabic and RTL:** None.

### COL-1384 Registration challenge

- **Parent / sub-features:** parent COL-1380, children COL-1384.1 to COL-1384.2
- **What it does:** States the text signed when a member registers.
- **Rules and edge cases:**
  1. The challenge is lh-identity:v1, the user id and a timestamp joined by colons.
  2. The signed text is the challenge, a pipe and the alias.
  3. A signature is therefore valid for one alias only.
  4. An impostor cannot reuse it under another name.
  5. Changing the alias requires a new signature.
  6. A test asserts that two aliases give two different texts.
- **Data:** none.
- **API and events:** identityChallenge, identitySigningPayload.
- **UI:** an alias change confirm.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1380
- **Acceptance:**
  - [ ] Alias bound.
  - [ ] New alias new signature.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] both functions exist as described.
- **Arabic and RTL:** The alias may be Arabic; it is signed as UTF-8.

### COL-1385 Key format

- **Parent / sub-features:** parent COL-1380, children COL-1385.1 to COL-1385.2
- **What it does:** States which keys are used.
- **Rules and edge cases:**
  1. Keys are ECDSA on curve P-256 with SHA-256.
  2. The public key is base64 SPKI and the private key base64 PKCS8.
  3. A runtime with no WebCrypto throws WebCrypto unavailable in this runtime.
  4. verify returns false rather than throwing.
  5. The same code runs in browsers, Node 22 and workers.
  6. A test asserts a round trip of sign then verify.
- **Data:** none.
- **API and events:** generateIdentityKeyPair, signIdentityPayload.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1384
- **Acceptance:**
  - [ ] P-256.
  - [ ] Round trip.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] these functions exist as described.
- **Arabic and RTL:** None.
