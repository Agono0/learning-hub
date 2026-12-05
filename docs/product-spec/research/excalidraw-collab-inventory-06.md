> EVIDENCE: Excalidraw collaboration, replacement for excalidraw-collab-inventory-06.md, zero extra credit. Sections 2 to 4 are source-derived (MIT code read), unpinned, not precedent.

# Research chunk 06 — Excalidraw: collaboration & self-hosting mechanics

Lane: whiteboards & diagramming (mechanics research). Continuation item 1 of the approved whiteboard continuation (Excalidraw collab/self-hosting, per peer direction). Official sources only. Nothing tested. Arabic/RTL assessed for the PRODUCT where documented.
Dedup note: end-to-end encryption of scenes/files is already detailed in research-chunk-01-excalidraw.md (Mechanic 6, 148 lines, held) and is only referenced here, not repeated.

## Terms/license header

Method note (amended after peer correction): this chunk mixes two evidence classes. OFFICIAL DOCS facts come from docs.excalidraw.com (S1) and the excalidraw-room README (S2) and one maintainer statement in GitHub Discussion #3879 (S7, official statement, not documentation). SOURCE-LEVEL facts were read from MIT-licensed source files (S3 excalidraw-room src/index.ts; S4 excalidraw-app Collab.tsx; S5 app_constants.ts) and are marked [S-source-level] at section level below; they are not code copying (identifiers/constants quoted as facts) but they are not documentation. Where an official docs page covers the same fact, the docs are cited instead (Mechanic 1). No official docs page documents the wire protocol, event names, cadence constants or reconciliation entry points, so those remain [S-source-level]; anything inferred beyond the source text is [U]. Source-level reading is stopped going forward unless the peer approves it.

- excalidraw repo: LICENSE text is MIT, verified from the LICENSE file with quote in chunk 1 (S1), https://github.com/excalidraw/excalidraw/blob/HEAD/LICENSE, retrieved 2026-11-29. MIT permits reading; no source is copied into this research — identifiers/constants below are quoted as facts, not code reuse.
- excalidraw-room repo: LICENSE text is MIT, verified from the LICENSE file: "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software" — https://github.com/excalidraw/excalidraw-room/blob/master/LICENSE, retrieved 2026-11-29.
- The repo LICENSEs do not automatically cover docs pages, fonts or assets; their licensing is not verified [U]. Any adoption of Excalidraw source, protocol or format is a decision for the owner with legal review, not a research conclusion.

## Sources

- S1: Excalidraw docs — Development (incl. Self-hosting section), https://docs.excalidraw.com/docs/introduction/development, retrieved 2026-11-29.
- S2: excalidraw-room README, https://github.com/excalidraw/excalidraw-room/, retrieved 2026-11-29.
- S3: excalidraw-room src/index.ts (server source, master), https://github.com/excalidraw/excalidraw-room/blob/master/src/index.ts, retrieved 2026-11-29.
- S4: excalidraw-app/collab/Collab.tsx (client source, master), https://github.com/excalidraw/excalidraw/blob/master/excalidraw-app/collab/Collab.tsx, retrieved 2026-11-29.
- S5: excalidraw-app/app_constants.ts (client source, master), https://github.com/excalidraw/excalidraw/blob/master/excalidraw-app/app_constants.ts, retrieved 2026-11-29.
- S6: excalidraw-room LICENSE, https://github.com/excalidraw/excalidraw-room/blob/master/LICENSE, retrieved 2026-11-29.
- S7: Maintainer answer on collaboration not shipping in the npm package, GitHub Discussion #3879 (answered by team member ad1992), https://github.com/excalidraw/excalidraw/discussions/3879, retrieved 2026-11-29.
- S8: Community status thread for excalidraw-room (issue #374; community claims, not official statements), https://github.com/excalidraw/excalidraw-room/issues/374, retrieved 2026-11-29.

## Mechanic 1 — Official self-hosting stance (S1)

- The project publishes a Docker image of the client at `excalidraw/excalidraw`; documented run: `docker build -t excalidraw/excalidraw .` then `docker run --rm -dit --name excalidraw -p 5000:80 excalidraw/excalidraw:latest`. Stated for self-hosting "under your own domain, on Kubernetes, AWS ECS, etc."
- Quote (S1): "The Docker image is free of analytics and other tracking libraries."
- Quote (S1): "At the moment, self-hosting your own instance doesn't support sharing or collaboration features." and "We are working towards providing a full-fledged solution for self-hosting your own Excalidraw." — i.e. sharing and collaboration are officially out of the self-hosted client image; the separate room server (Mechanic 2) is the documented gap-filler.
- Local development: Node.js + Yarn (v1 or v2.4.2+), `git clone`, `yarn`, `yarn start`, served at http://localhost:3000; `docker-compose up --build -d` offered as an alternative (S1). The docs' Collaboration note (S1): "For collaboration, you will need to set up collab server in local."
- Edge case: the npm package and the self-host image both exclude collaboration (S7, maintainer): "the npm package or self-host Excalidraw doesn't come with collaboration so the consumer needs to implement it themselves." The `isCollaborating` prop "is to determine whether the app is in collaboration mode so it can render the collaborator avatars" — it is a rendering flag, not a collab switch.

## Mechanic 2 — Room server protocol (excalidraw-room) [S-source-level: event names, flags, ports from S3; README-level facts from S2]

- Stack (S3): Node.js + express + socket.io `Server`. Transports enabled: `["websocket", "polling"]`; `allowEIO3: true` (legacy Engine.IO v3 clients accepted). CORS: `origin` from env `CORS_ORIGIN` else `*`, `credentials: true`, allowed headers Content-Type, Authorization. Port: env `PORT`, else 80 in production, 3002 in development. Serves a static `public/` dir; `GET /` returns a health string.
- Room lifecycle events (S3):
  - On connection: server emits `init-room` to that socket.
  - Client sends `join-room` with a room ID; server joins the socket to the room. If the room had no other members, the socket gets `first-in-room`; otherwise the rest of the room gets `new-user` carrying the new socket id.
  - Every join emits `room-user-change` to the room with the full socket-id list; on disconnect, remaining members get an updated `room-user-change`.
- Broadcast channels (S3):
  - `server-broadcast(roomID, encryptedData, iv)` → relayed to the room (excluding sender) as `client-broadcast`. Reliable delivery channel.
  - `server-volatile-broadcast(roomID, encryptedData, iv)` → relayed via `socket.volatile.broadcast`, i.e. socket.io volatile semantics: messages may be dropped when the receiver is not ready (congestion-tolerant channel for high-frequency ephemeral state).
  - The server never decrypts: payloads are opaque `ArrayBuffer` + `iv` (AES-GCM key lives in the room URL hash on clients — chunk 1, Mechanic 6).
- Follow-a-user rooms (S3): `user-follow` with payload `{userToFollow: {socketId, username}, action: "FOLLOW"|"UNFOLLOW"}`; followers join/leave a synthetic room `follow@<socketId>`; the followed user gets `user-follow-room-change` with follower socket ids; when the last follower disconnects, the followed user gets `broadcast-unfollow`.
- Ops (S2): README documents pm2 cluster mode (`pm2 start pm2.production.json`) with pointers to socket.io pm2 docs; repo ships a Dockerfile (S2).
- Known operational limits — community-reported, official stance [U]: issue thread (S8) reports no mainline commits for an extended period and scenes failing once they approach socket.io's default 1 MB `maxHttpBufferSize`; the room server source (S3) does not set `maxHttpBufferSize`, so the socket.io default applies [default value itself not verified against socket.io docs — U].

## Mechanic 3 — Client collaboration lifecycle [S-source-level: S4/S5; maintainer statement S7]

- Entry (S4): `startCollaboration(existingRoomLinkData | null)`. If no username, one is generated from `@excalidraw/random-username`. Fresh session: `generateCollaborationLinkData()` produces `{roomId, roomKey}` (room id is `ROOM_ID_BYTES = 10` bytes, S5) and the link is written with `history.pushState`; joining an existing link resets the local scene first (`resetScene`).
- Privacy guard on room creation (S4, code comment): before persisting, image elements saved earlier are marked `pending`, and deleted elements are removed from the array "to ensure we don't expose potentially sensitive user data in case user manually deletes existing elements ... which would otherwise be persisted to database even if deleted before creating the room."
- Connection (S4): socket.io-client is lazy-loaded as its own webpack chunk; connects to `VITE_APP_WS_SERVER_URL` with transports `["websocket", "polling"]`. A `connect_error` triggers a fallback initialization that loads the scene from storage instead of peers.
- Initialization paths (S4): if the server says `first-in-room`, the client loads the scene from Firebase (`loadFromFirebase`). If the client joined a non-empty room it expects a `SCENE_INIT` from a peer; if none arrives within `INITIAL_SCENE_UPDATE_TIMEOUT = 5000` ms (S5), the same Firebase fallback runs.
- Message pipeline (S4/S5): every inbound `client-broadcast` payload is decrypted with the room key, JSON-parsed, and dispatched on `WS_SUBTYPES`: `SCENE_INIT` (accepted once per socket, sets scrollToContent), `SCENE_UPDATE`, `MOUSE_LOCATION`, `IDLE_STATUS`, `USER_VISIBLE_SCENE_BOUNDS`, plus `INVALID_RESPONSE` for decrypt failures (user gets a decrypt-failed alert). Event names in S5: `WS_EVENTS.SERVER = "server-broadcast"`, `WS_EVENTS.SERVER_VOLATILE = "server-volatile-broadcast"`, `WS_EVENTS.USER_FOLLOW_CHANGE = "user-follow"`, `WS_EVENTS.USER_FOLLOW_ROOM_CHANGE = "user-follow-room-change"`.
- Collaborator model (S4): presence is keyed by socket id; per-collaborator state fields are `pointer`, `button`, `username`, `selectedElementIds`, and `userState` (idle/active via `IDLE_STATUS`). A legacy field alias (`socketID` vs `socketId`, referencing issues #2094/#2097) shows the wire format has evolved compatibly rather than by versioning.

## Mechanic 4 — Sync channels, cadence and reconciliation [S-source-level: S4/S5]

- Two traffic classes: scene updates go on the reliable channel; high-frequency ephemeral state (cursor positions, idle status, viewport bounds) is throttled and broadcast without persistence. Cursor updates are throttled to `CURSOR_SYNC_TIMEOUT = 33` ms ("~30fps", S5) and suppressed while two or more pointers are down (pinch gestures, S4).
- Incremental broadcast is version-gated (S4): a local change is broadcast only when `getSceneVersion(elements)` exceeds the last broadcast-or-received version, so stale echoes never resend.
- Anti-entropy: `queueBroadcastAllElements` rebroadcasts the full scene (including deleted elements) every `SYNC_FULL_SCENE_INTERVAL_MS = 20000` ms (S5); `queueSaveToFirebase` persists the full scene on the same 20 s interval, trailing edge only (`leading: false`, S4).
- Reconciliation (S4): remote elements pass through `reconcileElements` (from `@excalidraw/excalidraw/data/reconcile`) followed by `bumpElementVersions` before being applied; the same path handles both `SCENE_INIT` and `SCENE_UPDATE`. Merge semantics (per-element version/order resolution) are implemented in the package's reconcile module [algorithm internals not re-derived here — U beyond this entry point].
- Persistence layout (S5): encrypted room scenes in Firebase under rooms; binary files under `files/rooms/<roomId>`; share-link files under `/files/shareLinks`. Limits (S5): `FILE_UPLOAD_MAX_BYTES = 4 MiB`; file cache max age 1 year; `DELETED_ELEMENT_TIMEOUT = 24h` — deleted-element tombstones are retained one day so late-joining peers can reconcile deletions.
- Follow mode (S4): a followed user's client relays its visible scene bounds to `follow@<socketId>`; followers apply `zoomToFitBounds(..., fit: "contain")`, i.e. they see exactly the presenter's viewport. Guards: bounds are ignored if the receiver is not following that socket, and cross-following (A follows B while B follows A) is explicitly ignored.
- Browser-tab coherence and local save: local autosave timeout `SAVE_TO_LOCAL_STORAGE_TIMEOUT = 300` ms; cross-tab sync `SYNC_BROWSER_TABS_TIMEOUT = 50` ms; local saving is paused while collaborating (`LocalData.pauseSave("collaboration")`, S4).

## Mechanic 5 — Type 13: bilingual/i18n in collaboration

- No collaboration-specific localization behavior is documented: presence names come from a random-username generator or user input, and the wire format carries usernames as plain strings (S4) [S-source-level]. Arabic usernames/RTL rendering in avatars, cursor labels and follow UI are not covered by any official source [U]. UI-level Arabic support remains as verified in chunk 1 (Crowdin Arabic + RTL).

## Proposed place in our app — DESIGN ONLY (not sourced behavior, not built)

- Learning Hub live classroom board (design): adopt the two-channel split — reliable scene updates + volatile cursor/idle/presence — and the 20 s full-scene anti-entropy rebroadcast with version gating; keeps a teacher + 30 students room cheap.
- Server design (design): a relay that stores and forwards only encrypted payloads (the excalidraw-room pattern) means the self-hosted server holds no readable student content; persistence to an encrypted blob store with 24 h deletion tombstones for late joiners.
- Teacher-present mode (design): the `follow@` room + viewport-bounds relay + `zoomToFitBounds(contain)` pattern maps directly to "follow the teacher" in a lesson; the cross-follow guard is the needed classroom safeguard.
- Data model (design): presence keyed by ephemeral socket id with fields pointer/button/username/selectedElementIds/userState; scene persistence separate from presence so presence loss never corrupts content.
- API (design): room create/join endpoints returning {roomId, roomKey} with the key never leaving the URL hash; storage fallback path when the room server is unreachable.

## Acceptance criteria — UNEXECUTED (design review only)

1. The whiteboard sync layer implements reliable + volatile channels with per-33 ms cursor throttling and 20 s full-scene anti-entropy (design target traced to Mechanic 4).
2. Room creation strips deleted elements before first persistence, matching the privacy guard in Mechanic 3.
3. Self-hosted deployment keeps sharing/collaboration behind a documented flag, matching the official self-host limitation (Mechanic 1) until the owner decides otherwise with legal review.
4. Follow-teacher mode reproduces the viewport-bounds relay including the not-following and cross-follow guards (Mechanic 4).

## Gaps

- What triggers an existing peer to send `SCENE_INIT` to a `new-user` (client-side handler for `new-user`/`room-user-change`) was not in the fetched sections [U; lives in Portal.tsx, not fetched this chunk].
- Reconcile algorithm internals (per-element conflict resolution) not re-derived [U].
- socket.io default `maxHttpBufferSize` value and the room repo's maintenance status: community-reported only [U] (S8).
- Excalidraw+ (hosted) collaboration differs from the open-source path; its terms and mechanics are out of scope here [U].
- RTL/Arabic behavior of presence UI (cursor labels, avatars) [U].
