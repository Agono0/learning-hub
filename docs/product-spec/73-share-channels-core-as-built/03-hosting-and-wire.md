# 73.3 Hosting and the wire (AS BUILT)

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Files: `host-policy.ts` (202 lines), `bounded-body.ts` (122), `serve.ts` (61), `transport.ts` (739). Nothing was run.

### SHC-105 Host policy and bounded bodies

- **Status:** AS BUILT, with the SSRF limit stated in rule 1.
- **Parent / sub-features:** SHC. Siblings: SHC-101 to SHC-104, SHC-106 to SHC-110. Children: none.
- **What it does:** Refuses channel hosts that are not public https endpoints, and caps what a remote host can make the app read or hold.
- **Rules and edge cases:**
  1. The host guard is string level. The module header says so: it refuses literal hosts that are credentialed, loopback, private, link-local, reserved or internal, but it cannot see what a public name resolves to, so it is not a complete SSRF defence and a connect-time check belongs to the runtime that owns the socket (`host-policy.ts` lines 1 to 13).
  2. Only `https` and `http` schemes are accepted, and credentials in the URL are refused (lines 143 to 152).
  3. IP literals are classified: IPv4 loopback, unspecified, private, link-local, shared address space (100.64/10), the reserved blocks and multicast are refused; IPv6 covers `::1`, unspecified, IPv4-mapped and IPv4-compatible forms, IPv4-translated, NAT64 `64:ff9b::/96`, 6to4 `2002::/16`, Teredo `2001::/32`, documentation `2001:db8::/32`, unique-local `fc00::/7`, link-local `fe80::/10`, site-local `fec0::/10` and multicast (lines 96 to 135).
  4. The WHATWG URL parser folds odd IPv4 spellings (decimal, hex, octal, short forms) into dotted decimal before classification, so `http://2130706433/` is seen as loopback (lines 130 to 135).
  5. Single-label host names and the suffixes `.local`, `.internal`, `.localdomain`, `.home.arpa` and `.lan` are refused (lines 26, 157 to 164).
  6. Loopback is refused by default. With `allowHttpLoopback`, only `localhost`, `.localhost` names and the loopback literals `127.0.0.1`, `::1` and `0:0:0:0:0:0:0:1` are allowed, and only they may use plain http (lines 166 to 176, 199 to 202).
  7. The loopback exception is operator-gated, not request-gated: `shareLoopbackDevGate` reads `LH_SHARE_ALLOW_HTTP_LOOPBACK=1` from the host process and requires `NODE_ENV !== 'production'` (lines 184 to 197).
  8. The per-request opt-in is a symbol carried on the fetch init, not a header, so it is never serialized and never reaches the host, and the marker alone authorizes nothing (lines 178 to 190).
  9. Redirect hops are capped at 3 (line 24). The transport re-validates and re-issues same-origin hops itself (SHC-107 rule 7).
  10. Bodies are capped at 16 MiB, item content at 1 MiB, channel ids at 200 characters, 200 versions, 10 000 items per version, content depth 32 and 100 000 nodes (`bounded-body.ts` lines 16 to 28).
  11. `readBoundedText` reads the response as a stream, counts real bytes and cancels the stream at the cap. A declared `Content-Length` over the cap is a fast refusal only, never the bound itself (lines 41 to 69).
  12. `measureJson` walks an already-parsed value with hard byte, depth and node limits and aborts at the first one crossed, so a body that fits the byte cap still cannot expand into an unbounded tree (lines 88 to 122).
  13. `utf8ByteLength` counts bytes without allocating, and a lone surrogate counts as 3 bytes the way `TextEncoder` counts it (lines 71 to 86).
  14. The byte cap bounds memory per attempt, not time: the header says a slow host can drip bytes until the transport timeout (lines 11 to 12).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`, `bounded-body.ts`. Tests: `share-channels-host-policy.test.ts`, `share-channels-host-policy-translated.test.ts`, `share-channels-bounded-body.test.ts`.
- **Dependencies:** the URL API and the Streams API. No node built-ins, which is what lets the same code run in a worker, a Tauri process and the CLI.
- **Acceptance:**
  - [ ] `https://example.com` passes and `http://example.com` is refused.
  - [ ] `http://localhost:3000` is refused without the loopback option and passes with it.
  - [ ] `https://10.0.0.1/`, `https://[::1]/` and `https://printer.local/` are refused.
  - [ ] A response declaring more than the cap is refused before its body is read.
  - [ ] A JSON value 33 levels deep is measured as `too-deep`.
- **Test plan:** the three test files above cover the policy table and the bounds. Add a case for a 4-hop redirect chain and one for a body that streams past the cap without a `Content-Length`.
- **Sources:** `host-policy.ts`, `bounded-body.ts` (read, whole files).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Arabic payloads are counted by UTF-8 bytes and nodes, so an Arabic item costs more bytes per character than a Latin one, which is the correct measure for a wire cap.

### SHC-106 The manifest response

- **Status:** AS BUILT.
- **Parent / sub-features:** SHC. Children: none.
- **What it does:** The one response builder a channel host uses for `GET /share/channels/<id>/manifest`, so every host answers the same way and an unauthenticated caller learns nothing.
- **Rules and edge cases:**
  1. The result is a plain object: status 200, 304 or 404, a header map and a body string or null (`serve.ts` lines 15 to 19). No framework type is involved, so the same builder serves a Next route, a static host or a test.
  2. A missing manifest is 404 with `cache-control: no-store` and no body (lines 21 to 28).
  3. Invite-only channels are authorized before anything else: an empty token, a token in the wrong format, or a token the host's `isInviteAllowed` refuses all return the same 404 as a missing channel, so the response does not reveal that the channel exists (lines 39 to 48).
  4. An authorized invite response is `200` with `cache-control: no-store`, never an ETag and never a 304, so a shared cache cannot hold it (lines 44 to 49).
  5. Link channels get an ETag built from the current version's checksum, falling back to `"v<currentVersion>"` when the version is not in the history, and `cache-control: public, max-age=60` (lines 51 to 58).
  6. A matching `if-none-match` returns 304 with the same headers and no body (line 59).
  7. The body is `JSON.stringify(manifest)` with no transformation, so what a subscriber receives is what the checksums cover (lines 46, 60).
- **Data:** none.
- **API and events:** the route it backs. In the web app the manifest route is covered by `apps/web/tests/share-channels-manifest-route.test.ts`.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/serve.ts`. There is no `serve.test.ts` in the tree; the route test covers it.
- **Dependencies:** SHC-103 for the token format check, SHC-101 for the manifest type.
- **Acceptance:**
  - [ ] An invite channel with no token returns 404 and no ETag.
  - [ ] An invite channel with an accepted token returns 200 and `no-store`.
  - [ ] A link channel returns an ETag equal to the current version checksum.
  - [ ] A matching `if-none-match` returns 304 with an empty body.
- **Test plan:** add a unit test for the invite path (format-valid token that the host refuses) and one for the checksum fallback when the current version is absent from the history.
- **Sources:** `serve.ts` (read, whole file).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. The body is JSON; Arabic titles and descriptions travel as escaped strings and are rendered by the pages that read them.

### SHC-107 Transport: fetch, publish, retries and redirects

- **Status:** AS BUILT.
- **Parent / sub-features:** SHC. Children: SHC-108.
- **What it does:** Moves manifests between hosts. Two implementations share one interface: an in-memory transport for tests and same-process hosting, and an HTTP transport that is fetch-injected, runtime-neutral, bounded, retrying and host-guarded.
- **Rules and edge cases:**
  1. The interface is three methods: `fetchManifest`, `publishManifest` and `listChannels` (`transport.ts` lines 121 to 138).
  2. Errors are typed: a `TransportError` carries a code (`network`, `http`, `invalid-manifest`, `checksum-mismatch`, `timeout`, `host-refused`, and the not-found and unauthorized codes the coordinator uses) plus an optional status and the channel id (lines 53 to 90). `codeForStatus` maps HTTP statuses to codes (lines 92 to 100).
  3. The HTTP transport takes an injected `fetch`, a base URL, a timeout (default 10 s), a maximum attempt count (default 3), a backoff base (250 ms) and a sleep function, so a test can run the retry path without waiting (lines 239 to 284).
  4. `guardedFetch` is the only place the transport calls fetch. Every attempt, every read and every publish, and every redirect hop passes the host policy first (lines 329 to 345).
  5. Redirects are never followed by the runtime. A same-origin redirect is re-validated and re-issued by the transport itself, GET only, at most 3 hops; cross-origin, downgrade and opaque redirects are refused (lines 322 to 370).
  6. One timeout covers the request and the body read together, so a host cannot drip bytes forever (lines 300 to 324, 425 to 440).
  7. Retries are for transient failures only: a thrown fetch, a timeout, or an HTTP status of 500 or above. Auth, validation and checksum failures are thrown at once (lines 292 to 300).
  8. Backoff is exponential from the base: 250 ms, 500 ms, then the attempt limit (lines 447 to 452).
  9. A manifest is trusted only after both gates: the schema parse, then every version's checksum. A mismatch is a `checksum-mismatch` error naming the bad versions (lines 394 to 410).
  10. `fetchManifest` sends `accept: application/json`, the invite token as `x-lh-invite-token` when given, and `if-none-match` when the caller has an ETag; a 304 returns null, which the coordinator reads as "nothing new" (lines 414 to 456).
  11. `publishManifest` validates the manifest it is about to send with the same parser a subscriber would use, so a publisher cannot ship a manifest whose checksums do not verify (lines 458 to 470).
  12. The in-memory transport stores manifests by id and can be seeded, refuses nothing, and reports `accepted` on publish; it exists for tests and same-process hosting (lines 155 to 235).
- **Data:** none.
- **API and events:** `GET /share/channels/<id>/manifest` and its publish counterpart, as URL shapes only; the routes live in the apps.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`. Tests: `share-channels-transport.test.ts`, `share-channels-transport-limits.test.ts`.
- **Dependencies:** SHC-101 (schema, checksums), SHC-103 (token header), SHC-105 (host policy, bounded read).
- **Acceptance:**
  - [ ] A 500 answer is retried up to the attempt limit and then thrown with its status.
  - [ ] A 401 is thrown without a retry.
  - [ ] A 304 returns null.
  - [ ] A cross-origin redirect is refused as `host-refused`.
  - [ ] A manifest with a bad checksum is refused before it is returned.
- **Test plan:** the two transport test files cover the retry, redirect and bound paths. Add a case where the body exceeds the cap mid-stream and one where `if-none-match` matches.
- **Sources:** `transport.ts` (read, whole file).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Channel ids are percent-encoded in the URL; manifest bodies are UTF-8 JSON.

### SHC-108 The sync coordinator and its store

- **Status:** AS BUILT, with the conditional-fetch gap in rule 4.
- **Parent / sub-features:** SHC. Parent SHC-107. Children: none.
- **What it does:** Walks the local subscription list, fetches each channel's manifest, re-checks access, applies pending versions and records one record per attempt so a dashboard can show the last sync and any failure without guessing.
- **Rules and edge cases:**
  1. The store interface is six methods: read one subscription, list them, save one, read and save local items, and append a sync record (`transport.ts` lines 511 to 518). The core ships an in-memory implementation; the web app supplies a database one.
  2. A record carries the channel id, the time, the from and to versions, an outcome of `updated`, `already-current` or `failed`, the merge result when there was one, the applied versions and an error code and message when it failed (lines 520 to 530).
  3. Syncing a channel with no local subscription writes a `failed` record with the not-found code instead of throwing (lines 577 to 592).
  4. The coordinator fetches unconditionally. A comment states why: it does not cache the manifest, so it has no ETag to send, and hosts without conditional support still work; the cost is one full body per channel per pass even when nothing changed (lines 592 to 600).
  5. A null manifest (304) or a manifest that is not newer records `already-current`, updates `lastSyncAt` and stops (lines 613 to 628).
  6. Access is re-checked on every sync, so a creator flipping a channel from link to invite takes effect on the subscriber's next pass; a refusal records `failed` with the unauthorized code and the reason (lines 630 to 646).
  7. Otherwise every pending version is applied in order, the local items and the subscription's `localVersion` and `lastSyncAt` are saved, and an `updated` record is written (lines 648 to 670).
  8. `syncAll` runs a fixed worker pool sized by `concurrency` (default 3) over the subscription list and returns a summary with counts of checked, updated, already current and failed, plus every record (lines 671 to 703).
  9. Invite tokens come from an options map keyed by channel id, not from stored state, so a token is supplied by the caller for each pass (lines 541 to 556).
  10. The clock is injectable, which is what makes the timestamps testable (line 566).
  11. The in-memory store sorts subscriptions by channel id and keeps records in an array, so a summary is deterministic in tests (lines 705 to 739).
  12. Gap: nothing schedules `syncAll`. It is a method a caller runs; the scheduling lives outside this module.
- **Data:** `SyncRecord` and `SyncSummary` as above. Persistence is the store's.
- **API and events:** none.
- **UI:** the dashboard that shows last-synced and failures reads these records; it is outside this folder.
- **Repo placement:** `packages/core/src/share-channels/transport.ts` (coordinator and in-memory store, lines 511 to 739). Tests: `apps/web/tests/share-channels-sync.test.ts` covers the wired path; there is no core coordinator test file.
- **Dependencies:** SHC-102 (merge), SHC-103 (access re-check), SHC-107 (transport).
- **Acceptance:**
  - [ ] A channel with no subscription yields a failed record and no exception.
  - [ ] An unchanged channel yields `already-current` and updates `lastSyncAt`.
  - [ ] A channel flipped to invite-only yields a failed record with the unauthorized code.
  - [ ] `syncAll` never runs more than `concurrency` fetches at once.
  - [ ] A failed channel does not stop the others in the same pass.
- **Test plan:** add a core test for the coordinator with a fake transport: one already-current, one updated and one refused in a single `syncAll`, asserting the summary counts and the record order.
- **Sources:** `transport.ts` coordinator and store sections (read).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Records hold ids, numbers and an error message string; the message shown to a user is the page's job.
