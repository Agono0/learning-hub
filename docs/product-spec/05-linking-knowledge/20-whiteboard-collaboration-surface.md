# 05.20 Whiteboard collaboration surface

What people see when several of them work on one canvas or whiteboard: presence, cursors, follow, locks on objects, comments on the board, and limits. Sync is lane 09. This file owns the visible rules and the limits.

Research: `../research/excalidraw-collab-inventory-06.md` (collaboration model), `../research/miro-inventory-03.md` (presence and comments), `../research/tldraw-inventory-02.md` (multiplayer presence). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No presence or multi user state exists for canvases. `canvases` (line 1323) is edited by one session at a time.

### KNW-340 [ ] Presence list and cursors

- **Parent / sub-features:** parent KNW-340. Children .1 list, .2 cursor, .3 idle.
- **What it does:** People on the board appear in a list and as labelled cursors.
- **Rules and edge cases:**
  1. The presence list shows up to 8 avatars and a count for more, with names in a tooltip.
  2. A cursor shows the person's name and color, and fades after 5 seconds without movement.
  3. Each person gets one of 12 palette colors, kept for the whole session and unique among people present.
  4. With more than 12 people, colors repeat and the name label disambiguates.
  5. A person idle for 2 minutes is marked idle and shown dimmed.
  6. A person can hide other cursors for themselves, which does not hide the list.
  7. Cursor positions are sent at most 20 times per second and dropped when behind.
  8. Cursors are never stored and are not in history.
- **Data:** none; ephemeral channel.
- **API and events:** realtime channel `canvas:[id]`; emits `canvas.presence`.
- **UI:** an avatar stack and cursors.
- **Repo placement:** `apps/web/src/components/canvas/Presence.tsx` (new).
- **Dependencies:** KNW-020, lane 09.
- **Acceptance:**
  - [ ] Cursors fade in 5 seconds.
  - [ ] Idle at 2 minutes.
  - [ ] Cursor rate is capped at 20 per second.
- **Test plan:** rate test; idle test with a fake clock.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Name labels sit to the inline end of the cursor and keep their direction.

### KNW-341 [ ] Follow a person

- **Parent / sub-features:** parent KNW-340. Children .1 follow, .2 break, .3 view.
- **What it does:** A person can follow another person's view of the board.
- **Rules and edge cases:**
  1. Follow is started from the avatar menu and shows a banner naming the person.
  2. The followed viewport is applied with the same camera easing as present mode.
  3. Pan or zoom by the follower stops following and says so once.
  4. Follow stops when the leader leaves and shows a short message.
  5. A leader can turn off being followed in their settings.
  6. A follower sees the leader's selection outline but not their private notes.
  7. Follow works across any zoom level with the leader's viewport fitted to the follower's screen, not copied pixel for pixel.
  8. At most 20 people can follow one person.
- **Data:** none.
- **API and events:** channel message `viewport`; emits none.
- **UI:** a banner and an avatar menu.
- **Repo placement:** `apps/web/src/lib/canvas-follow.ts` (new).
- **Dependencies:** KNW-340.
- **Acceptance:**
  - [ ] Pan stops following.
  - [ ] Leaders can opt out.
  - [ ] Viewport is fitted, not copied.
- **Test plan:** follow test; opt out test; fit test.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Banner text is translated.

### KNW-342 [ ] Object locking while editing

- **Parent / sub-features:** parent KNW-340. Children .1 soft lock, .2 release, .3 override.
- **What it does:** An object being edited by one person is protected from others for a short time.
- **Rules and edge cases:**
  1. A soft lock marks a node while a person edits its text or drags it, with their color around it.
  2. Others can select it but cannot change it until the lock releases.
  3. A lock releases 3 seconds after the last edit, or when the person leaves the node.
  4. A lock held for more than 2 minutes with no edit is released.
  5. An editor with manage rights can override a lock with a confirm, and the holder is told.
  6. A hard lock set by a person on a node is separate and shown with a lock glyph; it stays until removed.
  7. A hard lock can be set by editors and removed by the setter or managers.
  8. Locks are not shown on exports.
- **Data:** soft locks are ephemeral; `canvas_nodes.locked_by` for hard locks. New migration, number assigned at implementation.
- **API and events:** channel `lock`; `PATCH /api/canvases/[id]/nodes/[nid]`.
- **UI:** a colored frame and a lock glyph.
- **Repo placement:** `apps/web/src/lib/canvas-locks.ts` (new).
- **Dependencies:** KNW-340.
- **Acceptance:**
  - [ ] Soft lock releases in 3 seconds.
  - [ ] Override tells the holder.
  - [ ] Hard locks persist.
- **Test plan:** lock timing test; override test.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Lock glyph sits at the leading corner of the node.

### KNW-343 [ ] Comments and reactions on a board

- **Parent / sub-features:** parent KNW-340. Children .1 pin, .2 reply, .3 reaction.
- **What it does:** People can leave pinned comments and quick reactions on a board.
- **Rules and edge cases:**
  1. A comment pins to a point or a node and follows the node when it moves.
  2. Comments reuse the thread rules of PGS-310 for length, replies and resolve.
  3. A reaction is one of 6 emoji and shows a count; one person can add each emoji once per target.
  4. Reactions are limited to 100 per target.
  5. A pinned comment shows a number marker and the list is in a side panel.
  6. Resolved comments hide their markers.
  7. Comments are not shown in present mode unless the presenter shows them.
  8. Comments are excluded from exports unless the option is on.
- **Data:** reuses `comment_threads` with `canvas_id` and `node_id` columns. New migration, number assigned at implementation.
- **API and events:** `POST /api/canvases/[id]/comments`; emits `canvas.comment.created`.
- **UI:** number markers and a side panel.
- **Repo placement:** `apps/web/src/components/canvas/BoardComments.tsx` (new).
- **Dependencies:** KNW-340, PGS-310.
- **Acceptance:**
  - [ ] Comments follow nodes.
  - [ ] One emoji once per person.
  - [ ] Hidden in present mode.
- **Test plan:** follow node test; reaction test.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Markers sit at the pin point; panel on the inline end side.

### KNW-344 [ ] Board size and member limits

- **Parent / sub-features:** parent KNW-340. Children .1 nodes, .2 people, .3 degrade.
- **What it does:** Fixed limits keep a shared board usable.
- **Rules and edge cases:**
  1. A board holds up to 5000 nodes and 10000 edges, with a warning at 80 percent.
  2. Up to 50 people can be present at once; the 51st opens read only with a message.
  3. Beyond 2000 nodes the app turns off cursor labels for far away cursors.
  4. Beyond 5000 nodes new nodes are refused with the limit stated and a link to split the board.
  5. A node text is limited to 10000 characters.
  6. An image on a board is limited to 10 MB and is recompressed to a longest side of 4096 px on upload.
  7. Limits are shown in the board info panel.
  8. Every limit is a named constant in one file and tested.
- **Data:** none.
- **API and events:** errors from board routes.
- **UI:** a board info panel.
- **Repo placement:** `packages/core/src/canvas/limits.ts` (new).
- **Dependencies:** KNW-340.
- **Acceptance:**
  - [ ] The 51st person is read only.
  - [ ] The 5001st node is refused.
  - [ ] Limits are constants.
- **Test plan:** limit tests per constant.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated.

### KNW-345 [ ] Reconnect and offline on a board

- **Parent / sub-features:** parent KNW-340. Children .1 offline, .2 merge, .3 notice.
- **What it does:** A board keeps working offline and merges when the person is back.
- **Rules and edge cases:**
  1. Edits made offline queue locally as in PGS-351 and send in order.
  2. Position changes to the same node merge by last write per property, with the later timestamp winning.
  3. Text edits to the same node merge by the text sync engine.
  4. A node deleted by one person and edited by another is restored with the edit and a notice.
  5. An offline period over 7 days shows a banner suggesting a reload before editing.
  6. Presence shows an offline person as away for 2 minutes then removes them.
  7. A merge notice lists the count of nodes changed by others while away.
  8. Offline editing needs the board to have been opened once on the device.
- **Data:** none new.
- **API and events:** `POST /api/sync/changes`.
- **UI:** a banner and a notice.
- **Repo placement:** `apps/web/src/lib/canvas-offline.ts` (new).
- **Dependencies:** KNW-340, PGS-351.
- **Acceptance:**
  - [ ] Delete plus edit restores.
  - [ ] A 7 day gap shows a banner.
  - [ ] Merge notices list counts.
- **Test plan:** merge fixtures; gap test.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notices are translated.

### KNW-346 [ ] Roles on a board

- **Parent / sub-features:** parent KNW-340. Children .1 roles, .2 view only, .3 invite.
- **What it does:** Board roles map to the page share levels and add two board specific limits.
- **Rules and edge cases:**
  1. Roles follow PGS-320 levels: full access, can edit, can comment and can view.
  2. A viewer sees presence and cursors but sends none.
  3. A commenter can comment and react but not move or edit nodes.
  4. An editor can lock nodes softly and hard lock them.
  5. Only full access can delete the board or change sharing.
  6. A guest on a board counts toward the 50 person limit.
  7. Role changes apply within 60 seconds on open boards.
  8. The role of the current person shows in the board header.
- **Data:** uses permission tables of lane 11.
- **API and events:** part of permission routes.
- **UI:** a role badge.
- **Repo placement:** `apps/web/src/components/canvas/BoardRole.tsx` (new).
- **Dependencies:** KNW-340, PGS-320.
- **Acceptance:**
  - [ ] Commenters cannot move nodes.
  - [ ] Guests count toward the limit.
  - [ ] Role badge shows.
- **Test plan:** role matrix test.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Badge text is translated.
