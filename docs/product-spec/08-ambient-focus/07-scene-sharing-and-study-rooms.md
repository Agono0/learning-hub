# 08.07 Ambient focus: scene sharing, study rooms and social surfaces

**Status:** reachable - `apps/web/app/collaborative/page.tsx` exists and the import graph reaches it; `packages/core/tests/ambient-room-connection.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` (study room server code exists), `apps/web/app/collaborative/page.tsx` and `packages/core/src/share/index.ts` (share envelope with checksum). Entries below are our design unless a Sources line says otherwise.

## Sharing a scene

### AMB-800 Scene export format and asset rules

- **Parent / sub-features:** child of AMB-041, children AMB-800.1 (document), AMB-800.2 (assets), AMB-800.3 (size)
- **What it does:** A scene exports as a versioned document with its background choice, overlays, mixer, timer preset and widget layout, and never carries large media unless the user chooses to attach it.
- **Rules and edge cases:**
  - 1. The document holds references for bundled assets and generated presets, and inline data only for user images the user explicitly attaches.
  - 2. An attached image is capped at 2 MB after encoding; a larger image is replaced by a gradient derived from its dominant colors, with a note.
  - 3. Video backgrounds are never attached; the export keeps a poster frame and says the video is not included.
  - 4. Sample pack references travel as pack ids with versions, and a missing pack falls back to synthesis on import.
  - 5. The document is capped at 64 KB without attachments and 2.5 MB with them.
  - 6. The share string variant excludes attachments entirely and refuses to build when the document exceeds 8 KB.
  - 7. A round trip of a scene with no attachments yields an equal document.
- **Data:** `scenes` document from AMB-001 plus an `assets` array.
- **API and events:** none.
- **UI:** export dialog with a checkbox for attaching the background image and the resulting size shown.
- **Repo placement:** core `packages/core/src/ambient/scene-codec.ts` (new), tests `packages/core/tests/ambient-scene-codec.test.ts` (new).
- **Dependencies:** AMB-001, AMB-041, MKT-012.
- **Acceptance:**
  - [ ] Attachments are opt in and capped.
  - [ ] Video is never embedded.
  - [ ] Missing packs fall back to synthesis.
  - [ ] Round trip passes without attachments.
- **Test plan:** unit (codec and caps), UI (export with and without an image), manual script (import on a device without the pack).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/scene-codec.ts` `exportScene` and
  `buildShareString`, pinned by `packages/core/tests/ambient-scene-codec.test.ts`: the round trip
  without attachments, the 2 MB attachment cap, the video poster note instead of an embedded
  video, and the share string refusing above 8 KB.
- **Baseline:** `[x]` `packages/core/src/ambient/scene-codec.ts` exports the versioned document, caps an attachment at 2 MB and the document at 64 KB without attachments and 2.5 MB with them, replaces a video with its poster frame and a note, and builds and reads the 8 KB share string.
- **Arabic and RTL:** The dialog is translated; scene names keep their own direction and file names stay LTR.

### AMB-801 What an imported scene may change

- **Parent / sub-features:** child of AMB-041, children AMB-801.1 (permission list), AMB-801.2 (no autoplay), AMB-801.3 (consent)
- **What it does:** Importing a scene shows a plain list of anything that needs the user's attention: online embeds, packs to download, a volume above the user's cap, motion the user disabled, and any link the scene would open.
- **Rules and edge cases:**
  - 1. The list appears before the scene is saved, and each item can be turned off for this import.
  - 2. Imported scenes never autoplay audio and never start a timer.
  - 3. Online embeds and music embeds stay disabled unless the user enables them in the import list.
  - 4. A scene volume above the user's cap is clamped and the clamp is shown.
  - 5. Motion settings from the scene never override the user's reduced motion or flash limits (AMB-702).
  - 6. A scene that contains a URL is shown as text, not opened, and the user chooses whether to keep it.
  - 7. The import result lists what was turned off so the user can change it later in scene settings.
- **Data:** none.
- **API and events:** event `scene.import.reviewed`.
- **UI:** an import review sheet with a switch per item and a short reason line.
- **Repo placement:** core `packages/core/src/ambient/import-review.ts` (new), component `apps/web/src/components/ambient/ImportReviewSheet.tsx` (new).
- **Dependencies:** AMB-800, AMB-702, AMB-011.
- **Acceptance:**
  - [ ] Nothing plays or runs on import.
  - [ ] Each item can be turned off.
  - [ ] User limits always win over scene settings.
  - [ ] The result lists what was disabled.
- **Test plan:** unit (review item generation), UI (import with three items), manual script (import a scene with an online embed).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/import-review.ts` with `parseSceneDocument` in
  `scene-codec.ts`, pinned by `packages/core/tests/ambient-scene-codec.test.ts`: the review lists
  embed, volume, motion and links, nothing plays on import, user limits win, and a damaged string
  is refused rather than thrown.
- **Baseline:** `[x]` `packages/core/src/ambient/import-review.ts` lists what an import may change with one switch per item and applies the user's limits, so an import never plays audio and never starts a timer.
- **Arabic and RTL:** The sheet mirrors and items are translated; URLs stay LTR.

## Study rooms

### AMB-802 Presence without chat

- **Parent / sub-features:** child of AMB-042, children AMB-802.1 (presence), AMB-802.2 (identity), AMB-802.3 (opt out)
- **What it does:** A study room shows who is studying, their timer state and nothing else unless the room enables chat. Presence works with a chosen handle and can be hidden.
- **Rules and edge cases:**
  - 1. Presence carries a handle, a timer state (focus, break, idle) and a joined time; no page content, course names or task titles.
  - 2. The handle defaults to the user's league handle if one exists, otherwise a generated name; real names are never shown unless the user types one as a handle.
  - 3. A user can join hidden: they see others and are listed as "someone studying" without a handle.
  - 4. Presence updates at most once every 10 seconds and on state change.
  - 5. Leaving removes presence within 15 seconds; a dropped connection expires presence after 60 seconds.
  - 6. The room shows a participant count even when all are hidden.
  - 7. Presence is never stored beyond the session and never written to the study log.
- **Data:** room presence in the worker session store; no table.
- **API and events:** room join and leave messages over the existing socket; events `room.joined`, `room.left`.
- **UI:** a participant strip with handle, state icon and time, and a hidden mode toggle.
- **Repo placement:** worker `apps/worker/src/study-room.ts` (extended), component `apps/web/src/components/ambient/RoomStrip.tsx` (new).
- **Dependencies:** AMB-042, 09 collaboration area.
- **Acceptance:**
  - [ ] No content beyond handle and timer state leaves the device.
  - [ ] Hidden mode works.
  - [ ] Presence expires after a drop.
  - [ ] Updates are rate limited.
- **Test plan:** unit (presence expiry), handler (join hidden), manual script (two devices, one drops).
- **Sources:** our design; existing `apps/worker/src/study-room.ts`.
- **Baseline:** `[x]` `apps/worker/src/study-room.ts` runs the room, and `packages/core/src/ambient/shared-timer.ts` holds the presence rules: a handle and a timer state only, a hidden join that shows as someone studying, a 10 second update floor, a 15 second leave window, a 60 second drop expiry and a count that includes hidden people. The room strip component is not built.
- **Arabic and RTL:** Handles render in their own direction; the strip mirrors and state labels are translated.

### AMB-803 Shared timer rules

- **Parent / sub-features:** child of AMB-042, children AMB-803.1 (sync), AMB-803.2 (drift), AMB-803.3 (local control)
- **What it does:** A room can run a shared timer so everyone sees the same block, with drift correction and the right to leave the shared timer at any moment.
- **Rules and edge cases:**
  - 1. The shared timer is authoritative on the server: start time, duration and state; clients render from the difference to their own clock, adjusted by a measured offset.
  - 2. Measured offset is refreshed every 60 seconds and on reconnect; a drift above 2 seconds is corrected by jumping, not by stretching.
  - 3. Any participant can start a shared block when the room allows it; the room setting chooses host only or anyone.
  - 4. A user can leave the shared timer and run a personal one; their presence then shows a personal state, not the room state.
  - 5. Pausing requires the same permission as starting; a paused shared timer shows who paused it.
  - 6. The room ends a shared block automatically when the duration elapses, even if the host disconnects.
  - 7. A room with no participants for 10 minutes closes and frees its code.
- **Data:** room timer state in the worker session store.
- **API and events:** `room.timer.start`, `room.timer.pause`, `room.timer.end`; events mirrored to clients.
- **UI:** a shared timer chip with the room name, and a leave shared timer action.
- **Repo placement:** worker `apps/worker/src/study-room.ts` (extended), `apps/web/src/components/ambient/SharedTimerChip.tsx` (new).
- **Dependencies:** AMB-802, AMB-030.
- **Acceptance:**
  - [ ] Drift stays under 2 seconds.
  - [ ] Permission setting is enforced.
  - [ ] Leaving the shared timer is always possible.
  - [ ] Blocks end without the host.
- **Test plan:** unit (offset math and drift correction), handler (permissions), manual script (host disconnects mid block).
- **Sources:** our design.
- **Baseline:** `[x]` the timer is server-owned in `apps/worker/src/study-room.ts` over
  `packages/core/src/ambient/shared-timer.ts`, pinned by
  `apps/worker/tests/study-room-timer.test.ts` (host and anyone permission, pause and resume
  keeping the remainder, the alarm ending a block with nobody connected, an expired block settling
  on join) and `apps/web/tests/shared-timer-view.test.ts` (the view and the refusal keys).
- **Baseline:** `[x]` `packages/core/src/ambient/shared-timer.ts` holds the shared timer: host-only or anyone control, a 60 second offset refresh, a 2 second drift jump, a 10 minute empty room close and the 1 minute to 4 hour block bounds.
- **Arabic and RTL:** The chip is translated and mirrors; remaining time uses locale digits.

### AMB-804 Shared scene chosen by the host

- **Parent / sub-features:** child of AMB-042, children AMB-804.1 (host scene), AMB-804.2 (local override), AMB-804.3 (consent)
- **What it does:** A host can pick a scene for the room, and each participant may keep their own scene instead, without telling the room which they chose.
- **Rules and edge cases:**
  - 1. The host scene is shared as a scene reference, never as media; participants who lack the pack see the synthesized fallback.
  - 2. A participant's local override always wins and is not reported to others.
  - 3. The host scene never changes a participant's audio volume, motion settings or sensory limits.
  - 4. Changing the host scene mid block applies at the next block, not immediately, so nobody's background changes mid focus.
  - 5. A participant joining mid block gets the current host scene only if they have no local override set.
  - 6. If the host leaves, the scene stays until the room empties; it does not follow the next host automatically.
  - 7. The room shows the scene name, not the scene's contents.
- **Data:** `room.scene_ref` in the session store.
- **API and events:** `room.scene.set`; events `room.scene.changed`.
- **UI:** a scene row in the room panel with Use host scene and Keep mine.
- **Repo placement:** worker route extension, `apps/web/src/components/ambient/RoomSceneControl.tsx` (new).
- **Dependencies:** AMB-802, AMB-001, AMB-702.
- **Acceptance:**
  - [ ] Local override always wins and stays private.
  - [ ] No media travels through the room.
  - [ ] Changes apply at the next block.
  - [ ] Sensory settings are never changed by the room.
- **Test plan:** unit (override resolution), UI (scene row), manual script (host change mid block).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/room-scene.ts` holds the reference-only host scene, the private local override that always wins, a change that waits for the next block, the scene that stays when the host leaves and never follows the next host, and the rule that a room scene changes no volume, motion or sensory limit. The worker route and the room panel are not built.
- **Arabic and RTL:** Scene names keep their own direction; the row mirrors.

### AMB-805 Room codes, entry and privacy

- **Parent / sub-features:** child of AMB-042, children AMB-805.1 (codes), AMB-805.2 (entry), AMB-805.3 (moderation)
- **What it does:** Rooms are joined by a short code or a link, codes are unguessable, and the room has basic moderation tools so a shared space stays usable.
- **Rules and edge cases:**
  - 1. A code is 6 characters from an unambiguous alphabet and expires when the room closes; the link includes the code.
  - 2. Joining requires the code and a display choice (handle or hidden); no account details are exchanged.
  - 3. A room holds at most 20 participants; a 21st is told the room is full.
  - 4. The host can mute chat, remove a participant and lock the room to new joins.
  - 5. Removed participants cannot rejoin for the life of the room.
  - 6. Room names are optional, capped at 40 characters and filtered by the same content filter as the library.
  - 7. A room code is never logged with the participant list in a way that survives the session.
- **Data:** session store only.
- **API and events:** `room.create`, `room.join`, `room.remove`; events `room.locked`, `room.participant.removed`.
- **UI:** a join screen with a code field and a display choice, and a host menu with the moderation actions.
- **Repo placement:** worker `apps/worker/src/study-room.ts` (extended), `apps/web/src/components/ambient/JoinRoom.tsx` (new).
- **Dependencies:** AMB-802.
- **Acceptance:**
  - [ ] Codes are unambiguous and expire.
  - [ ] The cap is 20.
  - [ ] Removed participants cannot rejoin.
  - [ ] Names pass the content filter.
- **Test plan:** unit (code generation), handler (join full, rejoin after removal), UI (host menu).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/worker/src/study-room.ts` issues and verifies join assertions with an expiry and refuses a code that no room was ever created under; the code format, its lifetime and the hidden join rules are not confirmed against the client.
- **Arabic and RTL:** The join screen mirrors, the code field stays LTR, and room names accept Arabic.

### AMB-806 Reconnection and room failure states

- **Parent / sub-features:** child of AMB-042, children AMB-806.1 (reconnect), AMB-806.2 (failure), AMB-806.3 (offline)
- **What it does:** A dropped connection recovers quietly, and a room that ends or fails shows a clear state with a next step, without losing the user's own session.
- **Rules and edge cases:**
  - 1. Reconnect uses exponential backoff from 1 to 30 seconds, capped at 6 attempts, then shows a manual retry.
  - 2. On reconnect the client resyncs the shared timer from the server and never replays missed events as if they happened now.
  - 3. If the room closed while offline, the client shows "room closed" and keeps the user's personal session running.
  - 4. The personal timer and study log never depend on the room connection.
  - 5. A room server error shows a code and a retry, and reports nothing about other participants.
  - 6. Presence is re-announced after reconnect with the current state, not the stale one.
  - 7. The app never rejoins a room automatically after the user left it.
- **Data:** none.
- **API and events:** client events `room.reconnect`, `room.failed`.
- **UI:** a status line in the room panel with retry, and a toast when a room closes.
- **Repo placement:** `apps/web/src/lib/room-client.ts` (new), tests `apps/web/tests/room-client.test.ts` (new).
- **Dependencies:** AMB-802, AMB-803.
- **Acceptance:**
  - [ ] Backoff and attempt cap are exact.
  - [ ] Timer resyncs without replay.
  - [ ] Personal session is unaffected by room failures.
  - [ ] No automatic rejoin after a user leaves.
- **Test plan:** unit (backoff and resync), UI (room closed while offline), manual script (network drop for 2 minutes).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/room-connection.ts` holds the backoff (1 second doubling to 30, six attempts then a manual retry), the resync from the server without replaying missed events, the room-closed-while-offline state, the independence of the personal session and the refusal to rejoin a room the user left. The room client is not built.
- **Arabic and RTL:** Status text is translated and the panel mirrors.
