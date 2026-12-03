# Local sync: the session engine runs in the hub worker, and the socket is the gap

Written 2026-12-03, after the native discovery bridge landed (#1542, #1553) and the first Native
check that ever finished built the shell (#2133).

**Correction.** The first version of this note said the session engine was server-only and that the
desktop build had no pair key at runtime. That was wrong, and it is worth naming the error: I looked
for a Next server in the desktop build, did not find one, and stopped there. The desktop build does
not run a Next server, but it does run a hub worker, and the worker is the backend.

## The finding

The engine, the key store and the database are already in the desktop build's runtime. Only the
accept side is missing.

The rules are already runtime-agnostic and live in `packages/core/src/local-sync/`: `LanSessionServer`
(binding, admission, caps, proof, port reuse), `LanSessionHost` (bind then advertise, goodbye then
close), `session-proof.ts` and `lan-transport.ts`. Everything that makes a session real at runtime
does not:

| Piece | Where it lives now | Desktop build |
| --- | --- | --- |
| Database | `packages/db`, sqlite-wasm over an OPFS pool | Works: `apps/web/src/hub/worker.ts` calls `initDb({ driver: 'sqlite-wasm', path })` |
| Handlers, including the nearby ones | `apps/web/src/server/handlers/**`, registered in `apps/web/src/hub/handlers-registry.ts` | Works: the worker imports the registry and matches routes itself (`nearby/session` at lines 1544 and 1565) |
| Pair-key store | `apps/web/src/server/nearby/pair-keys.ts`, an in-process `Map` | Works: the module loads in the worker, so the map is a real memory-only store there, forgotten on restart as PLAT-263 says |
| Host session and handler set | `apps/web/src/server/nearby/session-runner.ts` (`createHostSession`, `LanSessionHandlers`) | Works: core-only imports, reachable from the worker |
| Socket bridge | `apps/web/src/server/nearby/lan-bridge.ts` (`node:http`) | **Does not work**: `node:http` is not in `next.config.ts`'s NODE_BUILTINS list and has no shim in `apps/web/src/platform/shims/` |

What that means, plainly:

- The session engine, the admission limiter, the key store and the DB are all already in the right
  runtime. A session can be built and served in the desktop build in principle.
- What is missing is the accept side: a bridge that can bind a port and turn a connection into a
  `LanConnection` in a runtime with no `node:http`.
- Discovery in the shell can look for peers, and with #1553 it can answer a question, but it has no
  session to announce, so two shells still see an empty list.

## What has to move

Three things, in this order.

1. **The pair-key store.** From `apps/web/src/server/nearby/pair-keys.ts` into core: a `PairKeyStore`
   interface (`store`, `forget`, `has`, `get`) with `createMemoryPairKeyStore`, and
   `pairProofFor(store, lookup)` where `lookup` is the injected port
   `{ trustedPeer(pairId) -> { deviceId, keyRef, revokedAt } | null, localDeviceId() }`, because core
   must not import the database. Memory-only, never in a row, never logged. One store, not one per
   runtime; `apps/web` keeps a thin shim so its imports and the `clearPairKeys` test seam still work.
2. **The host-session seam.** `createHostSession` and its `LanSessionHandlers` set out of
   `session-runner.ts` and into core, unchanged: it imports only `@learning-hub/core` today. The
   db-backed adapters (`backupAll`, `createMergeBackupExecutor`) stay in the app and are injected.
3. **The connection contract, with admission.** `LanSessionServer` construction becomes a core
   factory taking the store, the lookup and a `LanConnection` source, and the admission limiter moves
   with it. One interface, two sources: `lan-bridge.ts` for the Next server and an IPC-backed source
   for the worker. No source decides admission for itself.

## What does not move

- `LanSessionServer`, `LanSessionHost`, the proof and the transport: already core, already tested.
- `lan-bridge.ts`: Node's socket bridge. The shell needs its own, and a Rust one is the natural next
  piece. Not before the key store, because a listener that can answer nobody is a half feature.
- Pairing UX and `PairingFlow`: unchanged here, but pairing asks the same runtime question and should
  be answered with the same seam rather than a second one.

## Order of work

1. Pair-key seam into core. Reviewer 15 wrote the store and the proof and owns those files; one move,
   coordinated, not two.
2. Host-session seam into core, with the connection contract and admission.
3. An IPC-backed connection source for the worker, and a Rust listener that binds port 0, accepts,
   and relays each accepted connection's bytes. The engine still runs in JS, in the worker, where the
   DB and the store already are.
4. Wire the session section of `DiscoveryPanel` to a `LanSessionHost` built from those seams.

Until step 1 lands, a listener in the shell would be a second path to a server with no store and no
limiter, which is why it is not being built yet.
