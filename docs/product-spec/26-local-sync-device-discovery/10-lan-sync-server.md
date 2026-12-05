# 26. Local sync: LAN listener and manifest exchange

**Status:** reachable - `packages/core/src/local-sync/lan-server.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-lan-server.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The serving side of a local session: a short-lived listener on the host device and the manifest exchange the client drives, reusing the channel-sync machinery (`ChannelManifest`, checksums, `SyncCoordinator`) from `packages/core/src/share-channels/`.

### LSYN-017 Short-lived LAN listener

- **Parent / sub-features:** LSYN-001.
- **What it does:** The host device runs an HTTPS listener for exactly the session's lifetime, bound to the port it advertised, answering only the paired peer.
- **Rules and edge cases:**
  1. The listener binds port 0 at session setup and the granted port goes into the SRV record (DISC-009 rule 5); it never claims a fixed port.
  2. Only the paired peer's TLS identity is accepted (DISC-031); every other connection is closed without a response body.
  3. Request heads are bounded and timed, mirroring the loopback hardening in `apps/native/src-tauri/src/loopback_http.rs` (existing pattern: 8 KB head cap, 5-second deadlines, connection cap 16, constant-time token comparison).
  4. The listener answers only the sync routes (`new`: session manifest, chunk fetch, chunk push, ack); any other path gets 404.
  5. Session end closes the listener; the port is never reused within a short window (proposal: 60 seconds) to avoid cross-session confusion.
- **Data:** `sync_sessions` rows as in LSYN-001.
- **API and events:** Session routes (`new`).
- **UI:** None direct.
- **Repo placement:** `packages/core/src/local-sync/lan-server.ts` (`new`), platform socket bridges (`new`), hardening pattern from `loopback_http.rs` (existing).
- **Dependencies:** LSYN-001, DISC-031.
- **Acceptance:**
  - [ ] An unpaired connection gets nothing.
  - [ ] A slow client frees its slot within the deadline.
  - [ ] The port closes at session end (probe test).
- **Test plan:** Abuse-pattern integration tests mirroring the loopback tests.
- **Sources:** `apps/native/src-tauri/src/loopback_http.rs` (existing hardening pattern); session design is ours.
- **Baseline:** [~] Hardening pattern exists for loopback; the LAN listener is [ ].
- **Arabic and RTL:** No direction-specific behavior.

### LSYN-018 Manifest exchange with checksums

- **Parent / sub-features:** LSYN-001.
- **What it does:** The client fetches the host's change manifest, verifies every version checksum before merging, and skips work when already current.
- **Rules and edge cases:**
  1. The manifest validates against the existing `ChannelManifestSchema` (existing `packages/core/src/share-channels/engine.ts`): channelId, type, title (max 200), description (max 1000), authorHandle (learner-chosen, never a real name), visibility, createdAt, currentVersion, versions with per-version checksums.
  2. Every version checksum verifies before any item merges; one bad checksum fails the whole fetch with `checksum-mismatch` (existing behavior, `verifyManifestIntegrity`).
  3. The cumulative content cap applies: the sum of item content across versions may not exceed the 16 MB body cap (existing superRefine rule).
  4. `hasPendingUpdate` short-circuits an already-current peer to `already-current` with no merge (existing SyncCoordinator behavior).
  5. Checksum tokens use the `lh2.` prefix scheme (existing); the older 32-bit token format is recognized and handled per the existing compatibility comment.
- **Data:** Manifest and versions as in the existing schema.
- **API and events:** `fetchManifest` with the existing conditional-request option (`ifNoneMatch` checksum, 304 means current).
- **UI:** Session progress shows versions applied.
- **Repo placement:** `packages/core/src/share-channels/engine.ts` (existing), adapter `packages/core/src/local-sync/manifest-adapter.ts` (`new`).
- **Dependencies:** LSYN-001, LSYN-006.
- **Acceptance:**
  - [ ] A doctored version fails with `checksum-mismatch` and merges nothing.
  - [ ] An already-current peer does zero merge work.
  - [ ] An over-cap manifest is rejected by schema.
- **Test plan:** Schema and integrity unit tests with the existing fixtures.
- **Sources:** `packages/core/src/share-channels/engine.ts`, `transport.ts` (existing code, verified).
- **Baseline:** [x] Schema, checksums and coordinator exist. [ ] Local adapter.
- **Arabic and RTL:** Manifest title and description may be Arabic; limits are byte-based and validated by encoded length (consistent with DISC-007).

### LSYN-019 Serving shared channels to nearby devices

- **Parent / sub-features:** LSYN-018.
- **What it does:** A device that hosts a shared-material channel can serve it to nearby paired devices over LAN, so a classroom or study group distributes updates without internet.
- **Rules and edge cases:**
  1. The serving side reuses the channel endpoints shape: GET manifest at `/share/channels/:id/manifest` (existing path shape in `HttpChannelTransport`).
  2. Invite-only channels still require their invite token over LAN; pairing does not bypass channel authorization (rule from the existing `unauthorized` error path).
  3. The host serves only channels the local user chose to host; there is no open index of everything on the device.
  4. Serving stops with the session or when the user turns hosting off; a served channel shows its listeners in the channel UI (new).
  5. Creator updates propagate on the next LAN session, matching the product vision that updates reach everyone who downloaded the material.
- **Data:** Existing channel and subscription tables; serving state per channel (`new` flag `hosted_locally`).
- **API and events:** Existing channel routes over the LAN transport.
- **UI:** Channel page shows local serving state.
- **Repo placement:** `packages/core/src/local-sync/lan-server.ts` (`new`), channel code `packages/core/src/share-channels/` (existing).
- **Dependencies:** LSYN-017, LSYN-018.
- **Acceptance:**
  - [ ] An invite-only channel without a token fails with `unauthorized` over LAN.
  - [ ] A device with hosting off serves nothing.
- **Test plan:** Integration test with two devices and one invite-only channel.
- **Sources:** `packages/core/src/share-channels/transport.ts` (existing code).
- **Baseline:** [~] Channel serving exists for configured hosts; LAN serving is [ ].
- **Arabic and RTL:** Channel UI mirrors in RTL.

### LSYN-020 Pairwise sessions are not a mesh

- **Parent / sub-features:** LSYN-002.
- **What it does:** Multi-device groups sync through sequential pairwise sessions; there is no group broadcast of content and no transitive trust.
- **Rules and edge cases:**
  1. Content moves only between paired devices; a device never forwards another peer's data to a third device (new hard rule).
  2. Trust is non-transitive: A paired with B and B paired with C does not let A and C sync without their own pairing.
  3. In a group setting, each learner's device pairs with the host device; the host serves channels (LSYN-019) and learners pull.
  4. Merge convergence still holds because `mergeBackup` is idempotent and commutative in outcome for the union of change sets (existing design property; convergence test required).
  5. The UI shows the pairwise model plainly so users do not expect device-to-device relay.
- **Data:** None new.
- **API and events:** None new.
- **UI:** Group sync explainer on the trusted devices page.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`), docs (`new`).
- **Dependencies:** LSYN-002, LSYN-006.
- **Acceptance:**
  - [ ] A three-device group converges to the same content after pairwise sessions (test).
  - [ ] No code path forwards third-party data.
- **Test plan:** Three-node convergence test; forwarding audit.
- **Sources:** `packages/db/src/sync.ts` merge properties (existing code); model is our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explainer copy localized.
