# Local sync: the session engine is server-only

Written 2026-12-03, after the native discovery bridge landed (#1542, #1553) and the first Native
check that ever finished built the shell (#2133).

## The finding

LAN sync cannot run in the desktop shell today, and the listener is not the reason.

The rules are already runtime-agnostic and live in `packages/core/src/local-sync/`: `LanSessionServer`
(binding, admission, caps, proof, port reuse), `LanSessionHost` (bind then advertise, goodbye then
close), `session-proof.ts` and `lan-transport.ts`. Everything that makes a session real at runtime
does not:

| Piece | Where it lives now | Why the shell cannot use it |
| --- | --- | --- |
| Pair-key store | `apps/web/src/server/nearby/pair-keys.ts`, an in-process `Map` | Next server runtime. The desktop shell serves a static export through `apps/native/src-tauri/src/loopback_http.rs` and runs no Next server |
| Serve, guest, cancel | `apps/web/src/server/handlers/nearby/session/route.ts` | API route, same runtime |
| Host session and handler set | `apps/web/src/server/nearby/session-runner.ts` (`createHostSession`, `LanSessionHandlers`) | Imported only by that route and by tests |
| Socket bridge | `apps/web/src/server/nearby/lan-bridge.ts` (`node:http`) | Node only |

What that means, plainly:

- In the desktop build there is no pair key at runtime, so `deriveSessionProof` has nothing to
  derive from, so no listener could legitimately answer anyone.
- Nothing constructs `LanSessionHost` or `LanSessionServer` outside the server route and the tests,
  so the session section of `DiscoveryPanel` has no production owner in any build.
- Discovery in the shell can look for peers, and with #1553 it can answer a question, but it has no
  session to announce, so two shells still see an empty list.

## What has to move

Two things, in this order.

1. **The pair-key store.** From `apps/web/src/server/nearby/pair-keys.ts` into core, behind a small
   seam (`storePairKey`, `forgetPairKey`, `hasPairKey`, `pairProofFor`), memory-only as PLAT-263
   requires, never in a row, never logged, never exported. Both runtimes import the same module. One
   store, not one per runtime.
2. **The host-session seam.** `createHostSession` and its `LanSessionHandlers` set out of
   `session-runner.ts` and into core. It imports only `@learning-hub/core` today, so it moves
   cleanly; the db-backed adapters (`backupAll`, `createMergeBackupExecutor`) stay in the app and are
   injected by whoever opens the session.

## What does not move

- `LanSessionServer`, `LanSessionHost`, the proof and the transport: already core, already tested.
- `lan-bridge.ts`: Node's socket bridge. The shell needs its own, and a Rust one is the natural next
  piece. Not before the key store, because a listener that can answer nobody is a half feature.
- Pairing UX and `PairingFlow`: unchanged here, but pairing asks the same runtime question and should
  be answered with the same seam rather than a second one.

## Order of work

1. Pair-key seam into core. Reviewer 15 wrote the store and the proof and owns those files; one move,
   coordinated, not two.
2. Host-session seam into core.
3. A native socket bridge for the shell: a Rust listener that binds port 0, accepts, wraps each
   connection as a `LanConnection` with the caps core already enforces, and hands it to the existing
   `LanSessionServer`. No second server, no second admission rule.
4. Wire the session section of `DiscoveryPanel` to a `LanSessionHost` built from those two seams.

Until step 1 lands, a listener in the shell is a socket nobody can prove themselves to, which is why
it is not being built yet.
