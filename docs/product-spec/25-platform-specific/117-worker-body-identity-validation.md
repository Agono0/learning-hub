# Worker edge: body caps, identity derivation, signed requests and input bounds

Grounded in `apps/worker/src/{body,identity-id,signed-request,validation,raid-validation}.ts` (headers and bodies read this session).

### PLAT-1001 Worker streaming body cap

- **What it does:** apps/worker/src/body.ts reads a request body as raw bytes, counting while it streams, and rejects the moment the running total exceeds the cap.
- **Repo placement:** `apps/worker/src/body.ts`.
- **Rules:**
  - `readBytesCapped(request, maxBytes)` returns null as soon as the running total exceeds `maxBytes`; the rest of the stream is cancelled, never buffered.
  - The count accumulates per chunk before any storage decision, so an over-cap body costs at most one chunk past the limit, never the whole body in memory.
  - A request with no body reads as zero bytes, not an error.
  - Cancellation failures are swallowed: the cap decision is already made, and a failed cancel must not mask the rejection.
  - Every public worker endpoint that accepts a body must use this reader; a direct `request.arrayBuffer()` is an unbounded read and a defect.
- **Acceptance:**
  - [ ] A body one byte over the cap returns null with the stream cancelled.
  - [ ] A body exactly at the cap succeeds.
  - [ ] Peak memory during an over-cap upload stays bounded by the cap plus one chunk.
- **Baseline:** [x] Implemented: `apps/worker/src/body.ts` shipped.
- **Dependencies:** DISC-457 (the same bounded-read doctrine on the client side).
- **Notes:** Streaming rejection is the whole point: buffering-then-checking would make the cap cosmetic.

### PLAT-1002 Worker user id derivation

- **What it does:** apps/worker/src/identity-id.ts derives the worker-side user id for a registered device key, replacing a broken derivation that collapsed every P-256 key to one id.
- **Repo placement:** `apps/worker/src/identity-id.ts`.
- **Rules:**
  - The documented defect: the old id was `usr_` plus the first 16 base64 characters of the SPKI public key, and for every P-256 key those characters are the constant ASN.1 header, so all keys mapped to one id and a second registration hit the primary key; the collision was measured on three generated keys.
  - The current id is `usr_` plus the first 16 bytes (32 hex chars) of the SHA-256 of the raw key bytes.
  - Derivation is pure: the same key always yields the same id, on any worker instance, with no stored mapping.
  - The id derives from the key bytes, never from any request-supplied alias or claim.
- **Acceptance:**
  - [ ] Two generated P-256 keys derive two different ids.
  - [ ] The same key derives the same id across processes.
  - [ ] The legacy constant-header collision cannot recur (regression covered by the derivation's determinism over distinct keys).
- **Baseline:** [x] Implemented: `apps/worker/src/identity-id.ts` shipped.
- **Dependencies:** DISC-392 (the identity whose key this derives from).
- **Notes:** A real measured collision, documented in the header; ids derived from key material must be derived from the whole key, never a prefix with structural constant bytes.

### PLAT-1003 Signed request verification ladder

- **What it does:** apps/worker/src/signed-request.ts verifies signed requests (publish) and join assertions (study rooms) under a strict four-rung ladder.
- **Repo placement:** `apps/worker/src/signed-request.ts`.
- **Rules:**
  - No credential headers at all: the caller is anonymous (existing behavior, neutral label).
  - Any credential supplied but malformed, stale, or not verifying: refused with 401; there is no downgrade from "bad credentials" to anonymous.
  - A valid signature from a key not registered in `users`: refused with 403 register-required; a signature alone is a key, not an identity.
  - A valid signature from a registered key: the identity (id and alias) comes from the `users` row, never from the request.
  - Freshness uses core's `SIGNED_REQUEST_WINDOW_MS` with the payload built by core's `requestSigningPayload` and verified by core's `verifyIdentityPayload`; the worker implements no crypto of its own.
- **Acceptance:**
  - [ ] A request with a garbage signature is 401, not anonymous.
  - [ ] A valid but unregistered key is 403 with register-required.
  - [ ] A signed request claiming another user's alias still resolves to the key owner's `users` row.
- **Baseline:** [x] Implemented: `apps/worker/src/signed-request.ts` shipped.
- **Dependencies:** PLAT-1002, DISC-392.
- **Notes:** The no-downgrade rung is the anti-downgrade guarantee: supplying credentials opts into verification.

### PLAT-1004 Worker public input validation

- **What it does:** apps/worker/src/validation.ts validates input for the public worker endpoints, refusing invalid input with a message and never silently clamping it.
- **Repo placement:** `apps/worker/src/validation.ts`.
- **Rules:**
  - Refuse, never clamp: an out-of-range value is an error the caller sees, not a quiet edit into range.
  - Bounds carry documented provenance: integer-ness and lower bounds follow the shared client contract (weeklyXp is a non-negative integer in the client schema); the upper bounds (weeklyXp 1,000,000, streak 36,500, level 10,000, alias 40) are generous sanity limits the repo does not otherwise define, chosen only to keep absurd values off the public leaderboard, and the header says so.
  - Ids match `ID_PATTERN` (`^[A-Za-z0-9_-]{1,64}$`).
  - User-generated text passes core's `filterContentSafety` before acceptance.
  - The module records why each number exists; a bound without provenance is not added.
- **Acceptance:**
  - [ ] A weeklyXp of -1 or 1.5 is refused, not clamped to 0 or 1.
  - [ ] An alias over 40 characters is refused.
  - [ ] Every numeric bound in the module has its provenance comment.
- **Baseline:** [x] Implemented: `apps/worker/src/validation.ts` shipped.
- **Dependencies:** PLAT-1003; DISC-379 (the XP these stats report).
- **Notes:** Honest provenance matters here: the sanity caps are judgment calls, and the comments keep future editors from treating them as learned constants.

### PLAT-1005 Raid validation bounds

- **What it does:** apps/worker/src/raid-validation.ts bounds the BossRaid socket and raid-create route, with each limit traced to its source.
- **Repo placement:** `apps/worker/src/raid-validation.ts`.
- **Rules:**
  - Alias is 1 to 40, matching the web identity route and the stats endpoint.
  - Ids accept all three shipped shapes (`usr_` + 32 hex, the older `usr_` + base36 default, and the literal `usr_self`), all under 64 characters; no character set is enforced because the callers do not guarantee one, but the id must be a non-empty string without control characters.
  - Boss keys bound at 1 to 40, matching the web raid route; rosters cap at `ROOM_MAX_PARTICIPANTS` (50), the same limit study rooms use.
  - Lengths count UTF-16 code units (JavaScript string length, the unit zod's `.max()` counts), while the frame limit counts UTF-8 bytes of the raw message; the header pins this distinction.
  - Revalidation happens at the worker even when the web route already validated; the socket path must not trust upstream checks.
- **Acceptance:**
  - [ ] All three id shapes pass; an id with control characters fails.
  - [ ] A 51st participant is refused.
  - [ ] A frame over the byte limit is refused regardless of its code-unit length.
- **Baseline:** [x] Implemented: `apps/worker/src/raid-validation.ts` shipped.
- **Dependencies:** PLAT-1004, PLAT-1002, DISC-402.
- **Notes:** The mixed-units warning (UTF-16 vs UTF-8) is the kind of detail that produces real bypasses when unstated.
