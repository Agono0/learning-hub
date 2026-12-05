# 26. Local sync, device discovery and transports

**Status:** reachable - `packages/core/src/sync-crypto.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

Scope added by Ag (Nov 29): an Android app (and other clients) that discovers other devices on the same network and syncs with them, over LAN, Bluetooth or Wi-Fi Direct, with encrypted data. No paid service as a dependency. Verified starting point (commit 37105ab): a search for bluetooth, wifi direct, mDNS, zeroconf, webrtc and nearby found no implementation in `apps` or `packages`. Existing sync pieces: `packages/db/src/sync.ts` (`mergeBackup`, natural keys, tombstones), `cloud-sync.ts`, `backup.ts`, `share-channel-sync.ts`, `packages/core/src/sync-crypto.ts` (E2EE envelope). Entries are written by the sync lane, see `../LANES.md`.

The root id is defined below as a structural heading so references resolve. (local sync, device discovery and transports); entries reference it as their parent.

### DISC-000 Local sync, device discovery and transports (root)

Structural root, not a feature entry: every top-level entry in this folder lists it as parent. It has no template fields by design and is excluded from entry counts.
