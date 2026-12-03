# 74.4 Transport, merge and what is not built (AS BUILT, with NOT BUILT list)

Header: read at `origin/main` `26a792f0`. Files: `packages/core/src/share-channels/host-policy.ts`, `packages/core/src/local-sync/lan-transport.ts` (107 lines), `merge-adapter.ts` (86), `packages/db/src/local-sync-merge.ts` (32). Nothing was run.

### LSA-401 The paired-LAN host policy gate

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent in folder 26 (LSYN).
- **What it does:** Lets the existing share-channels host policy admit LAN destinations for paired sessions only.
- **Rules and edge cases:**
  1. `HostPolicyOptions.allowPairedLan` defaults to off. Off, every private, link-local, loopback and internal-suffix destination stays refused as before.
  2. On, it admits exactly two address classes (`private`, `link-local`) and host names ending in `.local` (mDNS). Every other non-public class and the suffixes `.internal`, `.localdomain`, `.home.arpa`, `.lan` stay refused.
  3. Loopback is governed only by `allowHttpLoopback` (dev and test), never by `allowPairedLan`; with it, only `localhost` and loopback literals pass.
  4. Any non-loopback destination must use `https:`; `http:` is refused with `https is required`.
  5. Single-label host names are refused with `single-label host names are not allowed`.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `host-policy.ts`; tests `local-sync-lan-transport.test.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [x] `.local` names and private v6 pass for paired sessions (test "admits mDNS .local names and private v6 for paired sessions").
  - [x] Plain http to a LAN address is refused (test "refuses plain http for LAN addresses: TLS comes from the pairing exchange").
  - [x] Loopback stays refused without the dev gate (test "keeps refusing non-LAN private-adjacent destinations like loopback").
- **Test plan:** the three tests above.
- **Sources:** repo, `host-policy.ts` lines 20 to 190.
- **Baseline:** [x].
- **Arabic and RTL:** not applicable.

### LSA-402 LanTransport and the merge adapter

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent LSYN-006, LSYN-008, LSYN-011.
- **What it does:** Moves a manifest and chunks to a paired peer over HTTPS, and applies a received change set through the database merge, classifying failure for the UI.
- **Rules and edge cases:**
  1. `LanTransport` wraps the share-channels HTTP transport with `allowPairedLan` forced on; a caller cannot turn it off.
  2. Every request carries `x-lh-local-session` (the session id) and `x-lh-local-session-token` (the session token). The token is key material: it is never logged and never put in a URL.
  3. TLS is required; `allowHttpLoopback` exists for dev and tests only, so a listener test passes only through the loopback gate.
  4. A 404 from the listener maps to `not-found` and is not retried.
  5. `applyRemoteChangeSet(changeSet, executor)` returns session counts `inserted, updated, tombstoned, cardsToReplay` (from `rescheduledCards`), each clamped to a non-negative integer, and hands the change set to the executor untouched.
  6. A thrown `ValidationError` (by name) is a `transfer` failure with the first issue's detail kept; any other throw is a `merge` failure, which the UI shows with no retry. Both use code `invalid-manifest`.
  7. `createMergeBackupExecutor(db?)` in `packages/db/src/local-sync-merge.ts` binds the adapter to `mergeBackup`: unknown tables abort with the names listed and no writes, and a failed merge rolls back completely. Merging the same payload twice changes nothing the second time, and a delete on device A removes the row on device B after one session.
  8. Card replay happens after the merge, outside the SQLite transaction.
- **Data:** none persisted here.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `lan-transport.ts`, `merge-adapter.ts`, `packages/db/src/local-sync-merge.ts`; tests `local-sync-lan-transport.test.ts`, `local-sync-merge-adapter.test.ts`, `packages/db/tests/local-sync-merge.test.ts`.
- **Dependencies:** LSA-401, `mergeBackup` (`packages/db/src/sync.ts`).
- **Acceptance:**
  - [x] Session headers go on manifest fetches and publishes (tests "fetches a manifest from a paired peer over https LAN, with the session headers", "sends the session headers on publishes too").
  - [x] A 404 is `not-found` with no retry (test "maps a 404 from the listener to not-found without retrying").
  - [x] Counts map and clamp; the change set passes through untouched (tests "maps the executor report to session counts, replay included (LSYN-008 rule 3)", "normalizes counts to non-negative integers", "hands the change set through untouched").
  - [x] Transfer versus merge classification (tests "classifies a rejected payload as a transfer failure, keeping the first-issue detail", "classifies any other failure as the merge stage so the UI offers no retry").
  - [x] Unknown tables abort without writes; merge is idempotent; deletes propagate (three tests in `local-sync-merge.test.ts`).
- **Test plan:** the tests above.
- **Sources:** repo, all four files read in full.
- **Baseline:** [x].
- **Arabic and RTL:** not applicable.

### LSA-405 Not built at this commit

- **Status:** NOT BUILT. This entry lists absences so no spec or lane assumes them.
- **Parent / sub-features:** LSA. Intent in folder 26.
- **What it does:** Names each missing piece, its owner and where it would go.
- **Rules and edge cases:**
  1. BUILT since this header: the LAN session server and host (`packages/core/src/local-sync/lan-server.ts`, `lan-session-host.ts`, #1534) and the web driver (`apps/web/src/server/nearby/lan-bridge.ts`, `session-runner.ts`, #1539).
  2. BUILT since this header: peer discovery in core (`packages/core/src/discovery/`, #1534) and the `discovered_peers` and `peer_identity` tables (migrations 421 and 422). Nothing on the web server writes `discovered_peers` yet: the discovery controller lives behind the platform bridge.
  3. Platform key storage for the pair secret. PARTLY BUILT: the pairing route now keeps the pair passphrase in a process-memory map (`apps/web/src/server/nearby/pair-keys.ts`, #1543) and a session proof is derived from it (`packages/core/src/local-sync/session-proof.ts`), so no token travels in a request. A restart forgets the keys and the device must pair again (answer `pair_key_unavailable`). Durable platform key storage is still not built.
  4. The `sync_sessions` (migration 220) and `local_sync_log` (221) tables and the recorder that would write `SyncSessionRecord`: granted to lane L4, gated behind the lead's device-local batch.
  5. BUILT since this header: `/api/nearby/session` (admission through `start`, execution through `run` and `serve`, #1539 and #1543) and the panel's start, cancel and queue UI. NOT BUILT: panel controls for `run` and `serve`.
  6. A timer that calls `SessionRegistry.sweepStale`.
  7. A decompression-size cap (LSA-302 rule 6).
  8. Excluding `trusted_peers` from sync and backup (LSA-104 rule 8).
  9. A BLE transport and its MTU negotiation.
  10. Advertising the port a hosted session binds. `POST /api/nearby/session { action: 'serve' }` binds a listener and returns the port, but it does not publish it: the discovery service owns advertising, it sits behind the platform bridge, and main's server has no hook to it yet. A peer cannot find a served session until that hook exists, so a caller must hand the port to the peer another way. Owner: discovery. Where it goes: a call from `serve` to the platform bridge's announce, after the bind and before the response (bind first, advertise second, DISC-009 rule 5).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** not applicable.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] When any item above merges, this entry loses that line in the same PR.
- **Test plan:** `git ls-tree origin/main` and `git grep` for each named file or table; each line must stay true until its PR merges.
- **Sources:** repo tree at the commit in the header; folder 26.
- **Baseline:** [~] items 1, 2 and 5 are built, 3 partly; items 4, 6 to 10 are not.
- **Arabic and RTL:** not applicable.
