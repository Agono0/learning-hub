# Platform Spec Entries - Worker B

Platform-specific entries for the platform-specific lane. Batch 160, file 1 of 3: worker internals (body, identity-id, raid-validation, signed-request, validation). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1765 Worker body cap contract

What it does: Reads a request body as raw bytes, counting while it streams. Returns null as soon as the running total exceeds `maxBytes`; the rest of the stream is cancelled, never buffered. `readBytesCapped(request, maxBytes)` is the entry.

Repo placement: `apps/worker/src/body.ts` (30 lines).

Rules:

- Streaming byte count with early null return past maxBytes.
- Oversized remainder cancelled, never buffered.

Acceptance:

- [x] `readBytesCapped` streams with a running cap
- [x] Cancellation instead of buffering on overflow

Baseline: Implemented. Worker body cap shipped.

Dependencies: worker routes consuming bounded bodies.

Notes: Streaming-count-then-cancel is the memory-safety rule for a worker with per-request memory limits.

### PLAT-1766 Worker identity id contract

What it does: Worker-side user id for a registered device key. The header records the defect history descriptively: the old id was `usr_` plus the first 16 base64 characters of the SPKI public key, but for every P-256 key those characters are the constant ASN.1 header ("MFkwEwYHKoZIzj0C"), so all keys mapped to one id and a second registration hit the primary key (measured on three generated keys). The new id is a prefix of the SHA-256 of the key bytes.

Repo placement: `apps/worker/src/identity-id.ts` (14 lines).

Rules:

- User id derives from a SHA-256 prefix of the key bytes.
- The SPKI-prefix scheme is retired (constant-ASN.1 collision recorded descriptively).

Acceptance:

- [x] SHA-256-based device user ids
- [x] Collision history recorded descriptively

Baseline: Implemented. Worker identity id shipped.

Dependencies: online identity PLAT-1689 family; signed-request PLAT-1768 (the verifier of these keys).

Notes: A 14-line module with a measured collision story: identity derivation is load-bearing for every signed worker route.

### PLAT-1767 Worker raid validation contract

What it does: Input bounds for the BossRaid socket and the raid-create route, with the provenance of each number recorded: alias validates as 1..40 (matching the apps/web identity handler, and the stats endpoint in validation.ts uses the same 40); id is the web client's `identity.userId` (`usr_` plus 32 hex from identity-id.ts). Exposes `RAID_LIMITS`, `frameByteLength`, `parseRaidInit`, `parseRaidJoin`.

Repo placement: `apps/worker/src/raid-validation.ts` (137 lines).

Rules:

- Alias bound 1..40, consistent with the web identity handler.
- User id shape follows identity-id (`usr_` + 32 hex).
- Frame byte length bounded via `frameByteLength` and RAID_LIMITS.

Acceptance:

- [x] Documented bounds with cross-surface provenance
- [x] Frame byte bounding and validated raid init/join

Baseline: Implemented. Raid validation shipped.

Dependencies: boss-raid DISC-1258 (consumer); identity-id PLAT-1766.

Notes: Bounds carry their provenance so a change on one surface can be traced to the others.

### PLAT-1768 Worker signed request contract

What it does: Verification of signed requests (publish) and join assertions (study rooms). Semantics: no credential headers at all means the caller is anonymous (existing behavior, neutral label); any credential supplied but malformed, stale or not verifying is refused with 401 (no downgrade); a valid signature from a key not registered in `users` is refused with 403.

Repo placement: `apps/worker/src/signed-request.ts` (108 lines).

Rules:

- Anonymous when no credentials; 401 on malformed/stale/invalid credentials; 403 on unregistered keys.
- No downgrade path: a bad credential never falls back to anonymous.

Acceptance:

- [x] Three-tier credential semantics (anonymous / 401 / 403)
- [x] No-downgrade rule on bad credentials

Baseline: Implemented. Signed request verification shipped.

Dependencies: study-room DISC-1257 (join assertions); identity-id PLAT-1766.

Notes: No-downgrade is the security invariant: partial credentials are always worse than none.

### PLAT-1769 Worker endpoint validation contract

What it does: Input validation for public worker endpoints. Invalid input is refused with a message, never silently clamped. Numeric grounding recorded: the shared client schema (packages/core/src/share) types weeklyXp as a non-negative integer with no upper bound, core `levelFromXp` defaults to a max level of 50, and no client in the repo calls /stats/sync - so integer-ness and the lower bound are enforced as recorded.

Repo placement: `apps/worker/src/validation.ts` (93 lines).

Rules:

- Refuse-with-message, never silent clamping.
- weeklyXp non-negative integer per the shared client schema.
- Level math per core `levelFromXp` defaults (max level 50).

Acceptance:

- [x] Refusal-with-message validation
- [x] weeklyXp and level rules grounded in the recorded sources

Baseline: Implemented. Worker endpoint validation shipped.

Dependencies: share core DISC-1144 (client schema); motivation core (`levelFromXp`).

Notes: "Never silently clamped" keeps client bugs visible instead of masking them into wrong data.

---

_Batch 160, file 1 of 3. Entries PLAT-1765 through PLAT-1769. Sources: apps/worker/src heads (body.ts, identity-id.ts, raid-validation.ts, signed-request.ts, validation.ts), 2026-11-29._
