# Core test contracts: channels, transport, crypto, sync queue, emergency allowlist

Grounded in `packages/core/tests/{share-channels,share-channels-transport,share-channels-transport-limits,share-channels-host-policy,share-channels-host-policy-translated,share-channels-bounded-body,share-channels-proposals,share-channels-analytics,sync-crypto,crypto-sync,league-sync-queue,focus-lock-emergency}.test.ts` (read this session).

### DISC-541 Core channel versioning contract

- **What it does:** tests/share-channels.test.ts (355 lines) pins the core channel engine: version acceptance, application, diffing, envelope migration, and invite tokens.
- **Repo placement:** `packages/core/tests/share-channels.test.ts` over `src/share-channels.ts`.
- **Rules:**
  - `acceptChannelVersion`, `applyChannelUpdate`, and `applyAllPendingVersions` move a subscriber through versions in order; `diffVersions` computes what changed.
  - `migrateV1Envelope` upgrades older envelopes; old payloads remain subscribable after migration.
  - Invite tokens: `issueInviteToken`, `verifyInviteToken`, and `canSubscribe` gate subscription to link-visibility channels; a bad token never subscribes.
  - `createChannel` builds manifests that validate against the channel schema.
- **Acceptance:**
  - [ ] Pending versions apply in order with no skips.
  - [ ] A v1 envelope migrates and subscribes.
  - [ ] A forged invite token fails verification.
- **Baseline:** [x] Implemented: `packages/core/tests/share-channels.test.ts` shipped.
- **Dependencies:** DISC-457, DISC-531.
- **Notes:** The core engine is host-independent; the db store (DISC-531) and transports plug into exactly this contract.

### DISC-542 Channel HTTP transport and limits contract

- **What it does:** tests/share-channels-transport.test.ts (325 lines) and share-channels-transport-limits.test.ts (311 lines) pin the HttpChannelTransport: status-to-code mapping, fetch seams, and transport limits.
- **Repo placement:** `packages/core/tests/share-channels-transport{,-limits}.test.ts` over `src/share-channels/transport.ts`.
- **Rules:**
  - `codeForStatus` maps HTTP statuses to the transport's error codes; callers see stable codes, not raw statuses.
  - The transport takes a `FetchLike` seam; tests inject fetches, so no network is involved and every status path is exercisable.
  - Limits: manifest and item payloads validate against `ChannelManifestSchema` on the wire; oversize or malformed responses are rejected, never partially applied.
  - Transport failures surface as typed errors the coordinator can retry or report.
- **Acceptance:**
  - [ ] Each mapped status yields its documented code.
  - [ ] A malformed fetched manifest is rejected.
  - [ ] No real network in any test.
- **Baseline:** [x] Implemented: both suites shipped under `packages/core/tests/`.
- **Dependencies:** DISC-541, PLAT-1030 (bounded fetch doctrine).
- **Notes:** The FetchLike seam is the same testability doctrine as the web bounded fetch: real code, fake network.

### DISC-543 Channel host policy contract

- **What it does:** tests/share-channels-host-policy.test.ts (125 lines) and share-channels-host-policy-translated.test.ts (40 lines) pin `checkHostUrl` and `classifyIp`: which channel hosts are fetchable.
- **Repo placement:** `packages/core/tests/share-channels-host-policy{,-translated}.test.ts` over `src/share-channels/host-policy.ts`.
- **Rules:**
  - `checkHostUrl` accepts https public hosts (ports and paths allowed); http is refused except loopback when `allowHttpLoopback` is set for development.
  - `classifyIp` buckets addresses (loopback, private, link-local, and so on); refused classes fail with a reason, not a bare false.
  - IPv4-translated IPv6 forms (`::ffff:0:a.b.c.d`) classify like the embedded IPv4 address, so the translated alias of a private address is refused too; bracketed forms parse identically.
  - The policy is string-level and pure; no DNS, no network.
- **Acceptance:**
  - [ ] A private or loopback host is refused with its reason.
  - [ ] `::ffff:0:7f00:1` classifies loopback.
  - [ ] A public https host with port and path passes.
- **Baseline:** [x] Implemented: both suites shipped under `packages/core/tests/`.
- **Dependencies:** PLAT-1031 (web address-class sibling), DISC-542.
- **Notes:** Same SSRF doctrine as the web bounded fetch, implemented in core so every host (CLI, MCP, server) gets the same refusal set.

### DISC-544 Channel proposals, analytics and bounded body contract

- **What it does:** tests/share-channels-proposals.test.ts (114 lines), share-channels-analytics.test.ts (57 lines), and share-channels-bounded-body.test.ts (121 lines) pin proposal operations, manifest analytics, and the bounded body reader.
- **Repo placement:** `packages/core/tests/share-channels-{proposals,analytics,bounded-body}.test.ts`.
- **Rules:**
  - Proposals: `ChannelProposalSchema` and `ProposalOperationSchema` validate proposal payloads; `applyProposalOperations` applies an accepted proposal's operations to produce the next version, and invalid operations are rejected.
  - Analytics: `manifestAnalytics` tracks per-version activity and lifetime totals from the manifest's own history; analytics are derived, not stored separately.
  - Bounded body: `readBoundedText` reads a stream to a byte cap and cancels, `measureJson` and `utf8ByteLength` size payloads honestly, and `BodyLimitError` is the typed breach error.
  - The bounded body reader mirrors the web inbound limit doctrine (PLAT-1032) in core so CLI and server share it.
- **Acceptance:**
  - [ ] An invalid proposal operation is rejected by the schema.
  - [ ] Analytics equal a manual count of manifest history.
  - [ ] An over-cap body raises BodyLimitError with the stream cancelled.
- **Baseline:** [x] Implemented: the three suites shipped under `packages/core/tests/`.
- **Dependencies:** DISC-535, DISC-536, PLAT-1032.
- **Notes:** Core-level bounding is what lets the headless server enforce the same caps as the web app without copying code.

### DISC-545 Sync crypto and invite crypto contract

- **What it does:** tests/sync-crypto.test.ts (44 lines) and crypto-sync.test.ts (131 lines) pin the encryption and hashing primitives: AES-256-GCM with PBKDF2-SHA256 for sync envelopes, and the HMAC/hash helpers behind invite tokens.
- **Repo placement:** `packages/core/tests/{sync-crypto,crypto-sync}.test.ts` over `src/sync-crypto.ts` and `src/crypto-sync.ts`.
- **Rules:**
  - `encryptSyncPayload` and `decryptSyncPayload` round-trip UTF-8 JSON (the fixture mixes Japanese, Arabic, and emoji) and `isEncryptedSyncEnvelope` validates envelope shape.
  - Wrong keys fail decryption loudly; a corrupted envelope fails shape validation, never partial decryption.
  - `canonicalJson`, `constantTimeEqual`, `hmacSha256`, `sha256Hex`, `toHex`, and `utf8` are pinned: canonical JSON is byte-stable, comparisons are constant-time.
  - Invite tokens (DISC-541) are built on these primitives; the suites pin both layers.
- **Acceptance:**
  - [ ] Multilingual payloads round-trip exactly.
  - [ ] A wrong key fails decryption.
  - [ ] `canonicalJson` output is stable across key orders.
- **Baseline:** [x] Implemented: `packages/core/tests/{sync-crypto,crypto-sync}.test.ts` shipped.
- **Dependencies:** DISC-541; LSYN crypto entries.
- **Notes:** Constant-time comparison and canonical JSON are the details crypto tests exist to pin; both are one-line regressions with severe consequences.

### DISC-546 League sync queue and emergency allowlist contract

- **What it does:** tests/league-sync-queue.test.ts (346 lines) pins the league sync queue (bounded, backed off, classified), and focus-lock-emergency.test.ts (81 lines) pins the M2-15 emergency allowlist enforcement.
- **Repo placement:** `packages/core/tests/{league-sync-queue,focus-lock-emergency}.test.ts`.
- **Rules:**
  - Queue: `enqueue`, `dueItems`, `classifyOutcome`, `backoffMs`; bounded by `MAX_QUEUE_ITEMS` (breach raises `SyncQueueFullError`), `MAX_ATTEMPTS`, and backoff between `BASE_BACKOFF_MS` and `MAX_BACKOFF_MS`.
  - `classifyOutcome` separates transient from permanent failures; permanent failures do not retry forever.
  - Emergency allowlist: `EMERGENCY_DIALER_URI` and `SYSTEM_ALLOWED_APPS` survive every merge; `mergeAllowlists` unions user and system sets, and `isAppAlwaysAllowed` keeps the dialer reachable even with an empty user allowlist.
  - `normalizeAppName` and `sessionAllowlistSchema` keep allowlist entries well-formed.
- **Acceptance:**
  - [ ] A full queue raises SyncQueueFullError.
  - [ ] Backoff stays within its bounds across attempts.
  - [ ] The dialer is allowed with an empty user allowlist.
- **Baseline:** [x] Implemented: `packages/core/tests/{league-sync-queue,focus-lock-emergency}.test.ts` shipped.
- **Dependencies:** DISC-472 (league remote), PLAT-1072 (lock task bridge), DISC-511.
- **Notes:** The queue bounds are the anti-amplification rules for league sync; the allowlist floor is the safety floor for lock mode, enforced in core so every host inherits it.
