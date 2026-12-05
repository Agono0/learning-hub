# 09.01 Collaboration core: merge model, presence, live editing

**Status:** reachable - `apps/web/app/collaborative/page.tsx` exists and the import graph reaches it; `packages/core/tests/collab-errors.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/core/src/collaborative/`, `packages/db/src/sync.ts`, `packages/db/src/schema.ts` (`online_prefs`, `online_inbox`), `packages/core/src/identity-crypto.ts`, `apps/worker/src/study-room.ts` and `apps/web/app/collaborative/page.tsx`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

What exists today, stated plainly. Live study rooms run on a WebSocket Durable Object (`apps/worker/src/study-room.ts`), with device-key identity and join assertions (`identity-crypto.ts`, `JOIN_ASSERTION_MAX_TTL_MS = 5 * 60_000`). Presence in the social layer is one boolean, `online_prefs.share_presence`, plus `active_room_code`. There is no document co-editing, no per-page operation channel, no cursor model and no participant list for a page. The `collaborative` core module is a CSCL discourse engine, not an editor transport. Everything below is new work placed against those real files.

### COL-001 Merge model decision record

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-001.1 to COL-001.5
- **What it does:** Chooses one merge model for block order, text runs and database rows, writes it as `docs/adr/0005-collaboration-merge-model.md`, and records the measurements that justify it. Until this record is accepted, no transport code is written.
- **Rules and edge cases:**
  1. The record must compare three candidates on the same fixture: (a) sequence CRDT for text plus a tree CRDT with fractional indexes for blocks, (b) a server-ordered operation log in a Durable Object per page, (c) row-level last-writer-wins for database fields with CRDT text inside cells.
  2. The fixture is two devices editing offline for 7 days: 500 text edits, 40 block moves, 10 block deletes that a peer also edited, then a merge.
  3. Acceptance measurement is convergence: every device reaches byte-identical serialized page JSON after merge, in 100 randomized runs.
  4. The record states the measured merge time for a 5,000 block page. Proposal: p95 under 50 ms on the mid-tier reference device used by the existing performance budget.
  5. The record must state how end-to-end encryption coexists with the chosen model. If the server orders operations, it orders opaque ciphertext and cannot inspect or reorder by content.
  6. The record names which data stays on the simpler path: settings keys, counters and device-local tables keep row-level last-write-wins and are excluded from the CRDT.
  7. A rejected candidate stays in the record with the measurement that rejected it, so the question is not reopened without new evidence.
  8. Migration from today's whole-snapshot merge (`mergeBackup` in `packages/db/src/sync.ts`) is a section of the record, with a dual-write window and the test that proves a page merged by both paths ends identical.
  9. Rollback: the record names the flag that returns a page to snapshot merge and the data loss the rollback accepts.
  10. The record is the only place the decision lives. Code comments point to it by path, never restate it.
- **Data:** no new table. The record is a markdown file. The decision id is referenced from `packages/core/src/collaborative/index.ts` module comment.
- **API and events:** none. This entry ships documentation plus a benchmark script at `packages/core/tests/collaboration-merge-bench.test.ts` (new).
- **UI:** none.
- **Repo placement:** `docs/adr/0005-collaboration-merge-model.md` (new), benchmark test in `packages/core/tests/`, prototype modules under `packages/core/src/collaborative/` marked `new`.
- **Dependencies:** BLK-030 (block model ids), PGS-021 (permissions), HIS-031 (sync target model decision in area 12).
- **Acceptance:**
  - [ ] ADR file exists with the three candidates, the fixture, and the measured table.
  - [ ] Benchmark test runs in CI and fails if convergence fails once in 100 runs.
  - [ ] Encryption section states the server's visibility in one sentence that a reviewer can check against the transport code.
  - [ ] Rollback flag and its data loss are named.
- **Test plan:** unit test for the fixture generator; benchmark test as above; manual read-through by two reviewers recorded in the PR description.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (collaboration behavior described, internals not documented), `../research/anytype-inventory-04-sync-encryption-api.md` (ideas only, license unverified). Neither is a verified protocol specification for us.
- **Baseline:** [ ] No merge-model ADR exists. `docs/adr/` holds 0001 to 0004 only.
- **Arabic and RTL:** No direction-specific behavior in the record. Arabic text inside the benchmark fixture is required so text merge is tested on joined and non-joining scripts.

### COL-002 Presence states and heartbeat

- **Parent / sub-features:** parent COL-001, children COL-002.1 to COL-002.5
- **What it does:** Shows who is on a page and what they are doing: active, idle, away, viewing, editing, offline, invisible. One row per participant per page, kept fresh by heartbeat and torn down on disconnect.
- **Rules and edge cases:**
  1. States are exactly `active`, `idle`, `away`, `viewing`, `editing`, `offline`, `invisible`. `invisible` is a user choice and is reported to the server as absent, not as a hidden state.
  2. Heartbeat every 15 s while the tab is visible (proposal). A missed heartbeat does not change state until 30 s pass, then the participant becomes `offline`.
  3. No keyboard, pointer or scroll input for 60 s moves an active editor to `idle` (proposal). A hidden tab moves to `away` immediately, regardless of input.
  4. `viewing` means the page is open and the participant has no focused block. `editing` means a block has focus and the last input was under 5 s ago.
  5. A participant with two tabs on the same page appears once, with the most active state of the two, and both tab ids listed.
  6. Two devices of the same user appear as one avatar with a device count badge, and each device keeps its own cursor (COL-016).
  7. Presence rows expire server-side 60 s after the last heartbeat, so a crashed client cannot leave a ghost.
  8. A permission revocation removes the participant from the list within 30 s even if the client keeps heartbeating.
  9. Read-only viewers get presence and are counted, but their state never becomes `editing`.
  10. The participant list is capped for display at 8 avatars plus a count, but the full list is available in the panel.
  11. Presence is per page, not per workspace. Opening the workspace home shows no per-page presence.
- **Data:** `presence_sessions(id, page_id, user_id, device_id, tab_id, state, cursor_json, last_seen_at, joined_at)`, migration 040. One row per tab. Index on `(page_id, last_seen_at)`.
- **API and events:** `POST /api/collab/presence` (heartbeat, upsert), `GET /api/collab/presence?pageId=` (snapshot), events `presence.joined`, `presence.left`, `presence.state` on the page channel.
- **UI:** avatar stack in the page header, participant panel listing name, device, state and last activity, per-block editing hint (COL-006).
- **Repo placement:** core state machine `packages/core/src/collaborative/presence.ts` (new), handler `apps/web/src/server/handlers/collab/presence/route.ts` (new), table in `packages/db/src/schema.ts`, repo `packages/db/src/repos/presence.ts` (new), UI `apps/web/src/components/collab/PresenceStack.tsx` (new).
- **Dependencies:** COL-001, PGS-021, identity keys.
- **Acceptance:**
  - [ ] State transitions match rules 2, 3 and 4 in a fake-clock unit test.
  - [ ] Two tabs of one user collapse to one entry with a device count of 1 and a tab count of 2.
  - [ ] A killed client disappears within 60 s.
  - [ ] Revoking read access removes the participant within 30 s.
- **Test plan:** unit test of the state machine with a fake clock; handler test with two fake clients; Playwright test that opens two contexts and asserts the avatar stack; manual check with airplane mode.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (presence and avatars described at the claim level; internals unknown), `../research/excalidraw-collab-inventory-06.md` (live collaboration described, not specified).
- **Baseline:** [~] `online_prefs.share_presence` and `active_room_code` exist for study rooms only. No page-level presence, no heartbeat, no state machine.
- **Arabic and RTL:** Participant names render with `dir="auto"` per name so an Arabic name inside an English UI keeps its direction. The avatar stack order reverses under `dir="rtl"` using logical flow, not manual reordering. Numerals in the device count follow the interface locale.

### COL-003 Live cursors and selections

- **Parent / sub-features:** parent COL-002, children COL-003.1 to COL-003.4
- **What it does:** Draws each remote participant's caret and selected range in the text they are editing, with a name label, using a stable color per participant per page.
- **Rules and edge cases:**
  1. A cursor payload carries `{blockId, anchor, head, updatedAt}` plus the participant id. Anchor and head are block-local offsets, never global document offsets.
  2. Cursor updates are throttled to one message per 50 ms per participant, with the last position always sent on input stop.
  3. A cursor with no update for 5 s is hidden but the participant stays in the list.
  4. Color assignment comes from a fixed palette of 10 values, assigned by join order and reused after release. Every palette value must pass the existing AA contrast test against both light and dark backgrounds.
  5. The name label truncates at 24 characters with an ellipsis, and shows initials plus color when the block is narrower than the label.
  6. A selection spanning blocks is drawn per block as separate ranges, because a block is the merge unit.
  7. A remote cursor is never drawn inside a block the local user has not loaded; instead the block shows a small presence dot in the margin.
  8. An off-screen cursor shows a direction arrow at the viewport edge with the participant initial, at most 3 arrows at once, nearest first.
  9. Cursors are suppressed entirely when the page is in print preview, in export, and in a published read-only view.
  10. Under `prefers-reduced-motion` the caret blink is disabled and position changes jump without interpolation.
  11. A stale cursor whose block was deleted is dropped silently, and a debug counter records the drop.
- **Data:** cursor positions live in `presence_sessions.cursor_json` and are not persisted after the session ends. No history of cursor movement is stored.
- **API and events:** cursor messages on the page channel, event `cursor.update` with a 200 byte payload cap; server drops payloads over the cap and counts them.
- **UI:** caret and range overlays inside the block editor, margin dots, edge arrows.
- **Repo placement:** `packages/core/src/collaborative/cursors.ts` (new) for mapping and palette assignment, overlay component `apps/web/src/components/collab/RemoteCursors.tsx` (new), block editor hook `apps/web/src/components/editor/useRemoteCursors.ts` (new).
- **Dependencies:** COL-002, BLK-029 (range anchors), BLK-030 (block ids).
- **Acceptance:**
  - [ ] Two clients show each other's caret within 300 ms on a local network.
  - [ ] Palette assignment is stable for a session and passes the contrast test in both themes.
  - [ ] A deleted block drops its cursor without an error in the console.
  - [ ] Reduced motion disables blink and interpolation.
- **Test plan:** unit test for palette assignment and offset mapping; Playwright two-context test for caret visibility; visual snapshot with Arabic text and RTL layout.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (live cursors described; timing and palette rules are ours).
- **Baseline:** [ ] No cursor model exists anywhere in the repo.
- **Arabic and RTL:** Cursor offsets are logical string indices, so an Arabic string with combining marks maps the same way as Latin. Caret rendering follows the block's resolved direction, not the interface direction. The name label sits on the inline-start side of the caret under RTL.

### COL-004 Page session membership and join

- **Parent / sub-features:** parent COL-001, children COL-004.1 to COL-004.4
- **What it does:** Opens and closes a collaboration session for one page: who may join, what the server checks before admitting them, and what happens when the session is full or the network drops.
- **Rules and edge cases:**
  1. Joining requires a signed request from the device key, inside the existing `SIGNED_REQUEST_WINDOW_MS` window of 5 minutes.
  2. The server checks page permission on join and again on every 60 s of the session. A downgraded permission closes the write channel and keeps read.
  3. A page session admits at most 20 concurrent editors (proposal) and 100 viewers (proposal). Over the editor cap the client joins read-only with a stated reason.
  4. Join while offline does not fail: the client records the intent, shows "connecting", and retries with exponential backoff from 1 s to 30 s with jitter.
  5. Leaving is explicit on tab close through `navigator.sendBeacon`, and implicit through heartbeat expiry when the tab is killed.
  6. A reconnect within 60 s resumes the same session id and keeps the participant's color and position in the list.
  7. A reconnect after 60 s starts a new session id and a new color is assigned if the old one was released.
  8. Session ids are opaque and never reused, so a stale message cannot be applied to a new session.
  9. The server rejects a join for a page the user cannot read with `403 page_forbidden`, and the client shows "You no longer have access to this page" without retrying.
  10. A second join from the same tab id replaces the first, so a duplicated tab cannot occupy two editor slots.
- **Data:** `presence_sessions` as in COL-002, plus `session_id` (uuid) and `channel_seq` (last acknowledged sequence).
- **API and events:** `POST /api/collab/session/join`, `POST /api/collab/session/leave`, events `session.opened`, `session.closed`, `session.capacity`.
- **UI:** connection chip in the header with states connecting, live, reconnecting, offline, read-only; a toast on capacity with the viewer fallback.
- **Repo placement:** handler `apps/web/src/server/handlers/collab/session/route.ts` (new), Durable Object `apps/worker/src/page-room.ts` (new, modeled on `study-room.ts`), client `apps/web/src/lib/collab-client.ts` (new).
- **Dependencies:** COL-001, COL-005, identity-crypto signed requests, PGS-021.
- **Acceptance:**
  - [ ] A join outside the 5 minute signing window is rejected with a specific error.
  - [ ] The 21st editor joins read-only and sees the stated reason.
  - [ ] Reconnect within 60 s keeps color and list position.
  - [ ] Permission downgrade closes writes within 60 s.
- **Test plan:** handler tests for window, cap and permission; client test with a mocked socket for backoff schedule; manual test on a flaky network profile.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (sharing and access described), repo `identity-crypto.ts` for the signed window.
- **Baseline:** [~] `apps/worker/src/study-room.ts` already admits sockets into a study room with join assertions; no page session, no editor cap, no reconnect contract.
- **Arabic and RTL:** Status text is translated, and the connection chip places its icon on the inline-start side. No direction-specific layout beyond logical properties.

### COL-005 Operation transport and acknowledgement

- **Parent / sub-features:** parent COL-001, children COL-005.1 to COL-005.5
- **What it does:** Carries edit operations between clients of one page: batching, ordering, acknowledgement, duplicate suppression and resume after a disconnect.
- **Rules and edge cases:**
  1. Every operation has a client-generated id, a monotonically increasing per-session sequence number and a payload. The server assigns the authoritative order.
  2. A batch is at most 50 operations or 16 KB, whichever comes first. A single operation over 16 KB is rejected with `op_too_large` and the client splits it.
  3. Delivery is at-least-once. The receiver deduplicates by operation id and keeps a 1,000 id window per session (proposal).
  4. Acknowledgements are cumulative: ack of sequence N means every operation up to N was applied.
  5. On reconnect the client sends its last acknowledged sequence and the server replays from there.
  6. If the replay backlog exceeds 500 operations (proposal), the server sends a snapshot instead and the client replaces its state after a diff check.
  7. Queued outbound data over 2 MB pauses sending, shows a "changes waiting" chip, and resumes when the queue drains below 512 KB (proposal).
  8. An operation for a page the session no longer has access to is rejected with `403` and never retried.
  9. The server never applies an operation twice; applying is idempotent by operation id even if the client resends after a timeout.
  10. Envelope version is explicit. An unknown version is rejected with `unsupported_envelope` and the client shows an update prompt instead of retrying.
- **Data:** operations are transient, stored in a per-page ring buffer of the last 5,000 operations for replay (proposal), not in SQLite. `channel_seq` persists on the session row.
- **API and events:** WebSocket messages `op.batch`, `op.ack`, `op.replay`, `op.snapshot`; HTTP fallback `POST /api/collab/ops` for a single batch when WebSocket is blocked.
- **UI:** nothing user-visible beyond the waiting chip and the update prompt.
- **Repo placement:** Durable Object `apps/worker/src/page-room.ts` (new), core batching and dedupe `packages/core/src/collaborative/transport.ts` (new), HTTP fallback handler `apps/web/src/server/handlers/collab/ops/route.ts` (new).
- **Dependencies:** COL-001, COL-004.
- **Acceptance:**
  - [ ] Duplicate delivery of the same batch applies once (test with forced retry).
  - [ ] Reconnect resumes from the last ack and loses no operation.
  - [ ] A batch over the size cap is rejected with a specific error and the client splits it.
  - [ ] Unknown envelope version produces the update prompt, not a retry loop.
- **Test plan:** unit tests for batching, dedupe and ack math; integration test with a socket that drops after every second message; load test with 20 clients on one page.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (realtime collaboration described; batching numbers are our proposals).
- **Baseline:** [ ] No operation transport exists. `apps/worker/src/study-room.ts` carries presence and room state only.
- **Arabic and RTL:** Payloads are UTF-8 JSON with no direction assumption. Batch byte accounting counts encoded bytes, so an Arabic operation of 500 characters counts about 1,000 bytes and can hit the cap sooner.

### COL-006 Soft edit hints on blocks

- **Parent / sub-features:** parent COL-002, children COL-006.1 to COL-006.3
- **What it does:** Shows a short "Nour is editing" hint on a block another participant has focused, without preventing anyone from editing it.
- **Rules and edge cases:**
  1. The hint is advisory only. It never blocks input and never rejects a write.
  2. A hint is set when a participant focuses a block, refreshed every 10 s while focus is held, and cleared on blur or after 15 s without refresh.
  3. At most one hint per block is shown; if two participants edit the same block, the hint reads "2 people editing" and lists both in the tooltip.
  4. Table cells show a hint at row level, not per cell, so a wide table is not covered in labels.
  5. Typing into a hinted block by the local user replaces the hint with "you and Nour" for 5 s and records the overlap in the debug log (COL-017).
  6. A hint disappears immediately when the page is in read-only mode or the participant loses write access.
  7. Hints are off by default in focus mode (area 08) to keep the screen quiet, and the setting is remembered per user.
  8. A hint on a block the local user cannot see (collapsed toggle) is not rendered, and its presence is exposed only through the block's margin dot.
- **Data:** derived from `presence_sessions.cursor_json.focusBlockId`; no new table.
- **API and events:** reuses `presence.state` and `cursor.update`; no new event.
- **UI:** inline hint chip at the block's inline-end edge; tooltip with names; margin dot for collapsed blocks.
- **Repo placement:** `apps/web/src/components/collab/EditHint.tsx` (new), block wrapper change in `apps/web/src/components/editor/BlockShell.tsx` (new or existing wrapper, verify at implementation).
- **Dependencies:** COL-002, COL-003.
- **Acceptance:**
  - [ ] Two participants on one block produce the plural hint with both names.
  - [ ] Typing over a hint does not block input and shows the overlap for 5 s.
  - [ ] Focus mode hides hints and the setting persists across reloads.
- **Test plan:** unit test for hint aggregation; Playwright test with two contexts focusing one block; visual check in focus mode.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (concurrent editing described; hints are our design).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** The hint chip sits on the inline-end edge so it mirrors under RTL. The plural string uses the interface locale's plural rules (area 13), and Arabic names inside the chip use `dir="auto"`.

### COL-007 Offline merge notice

- **Parent / sub-features:** parent COL-001, children COL-007.1 to COL-007.3
- **What it does:** Tells the user, once, that changes made offline were combined with changes from another device or person, and offers a review before they keep editing.
- **Rules and edge cases:**
  1. The notice appears when a local session had unacknowledged operations and the server reported remote operations on the same page.
  2. It states counts: operations merged, blocks touched, and conflicts that could not be merged automatically.
  3. It never blocks editing. The page is editable while the notice is open.
  4. "Review changes" opens the diff view (HIS-021) scoped to the merged blocks.
  5. Dismissing records the page version it referred to; the same merge does not raise the notice again.
  6. A merge with zero conflicts shows the notice as informational; a merge with conflicts uses the warning style and names the conflicting blocks.
  7. The notice is suppressed for merges that only touched blocks the local user never edited, and the count is still written to the activity log (HIS-029).
  8. The notice is not shown inside focus mode; it queues and appears when focus mode ends.
- **Data:** `merge_notices(id, page_id, session_id, merged_ops, touched_blocks, conflicts, dismissed_at, created_at)`, migration 041. Rows older than 30 days are purged with the trash sweep (HIS-004).
- **API and events:** event `merge.notice` from the session channel; `POST /api/collab/merge-notices/:id/dismiss`.
- **UI:** a top banner with counts, Review changes, Dismiss; warning variant for conflicts.
- **Repo placement:** core computation `packages/core/src/collaborative/merge-summary.ts` (new), component `apps/web/src/components/collab/MergeNotice.tsx` (new).
- **Dependencies:** COL-005, HIS-020, HIS-021.
- **Acceptance:**
  - [ ] An offline edit plus a remote edit raises exactly one notice with correct counts.
  - [ ] Dismissing the same merge keeps it dismissed after reload.
  - [ ] Zero-conflict and conflict variants use different styles.
- **Test plan:** unit test for the summary computation; Playwright test that goes offline, edits, comes back and asserts the banner; visual check of both variants.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (offline and conflict behavior described, dated, untested).
- **Baseline:** [ ] No merge notice exists. `mergeBackup` reports counts to its caller only.
- **Arabic and RTL:** Counts use the interface locale's numeral system. The banner uses logical margins and its icon sits on the inline-start side.

### COL-008 Follow a participant

- **Parent / sub-features:** parent COL-002, children COL-008.1 to COL-008.2
- **What it does:** Lets a participant follow another participant's viewport so a reviewer can watch a writer work, with an obvious way to stop.
- **Rules and edge cases:**
  1. Follow is available only for participants with read access to the page.
  2. Following scrolls the local viewport to the leader's block, not to a pixel offset, so different zoom levels stay sane.
  3. Manual scroll, click or key press exits follow immediately, with no confirmation.
  4. The header shows "Following Nour" with a stop button while active.
  5. Only one leader at a time. Starting a second follow replaces the first.
  6. Follow pauses after 60 s of leader inactivity and resumes on the leader's next scroll, with the paused state visible.
  7. Follow is not available in focus mode or in the mobile layout under 640 px, where it is replaced by a "jump to Nour" button.
  8. A leader who leaves the page ends follow and shows "Nour left the page".
- **Data:** no persistence. Follow state is local component state.
- **API and events:** consumes `viewport.update` messages from the leader; no new server state.
- **UI:** header chip with stop control, edge toast on leader leaving.
- **Repo placement:** `apps/web/src/components/collab/FollowControl.tsx` (new), hook `apps/web/src/components/editor/useFollow.ts` (new).
- **Dependencies:** COL-002, COL-003.
- **Acceptance:**
  - [ ] Manual scroll exits follow on the first scroll event.
  - [ ] Leader inactivity pauses follow after 60 s and resumes on scroll.
  - [ ] Under 640 px the control is the jump button, not follow.
- **Test plan:** Playwright with two contexts; unit test of the pause timer with a fake clock; visual check at 375 px.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (collaboration session described; follow is our design).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Scroll position is computed from block ids, so direction changes do not skew it. The chip mirrors under RTL.

### COL-009 Presence and cursor accessibility

- **Parent / sub-features:** parent COL-002, children COL-009.1 to COL-009.3
- **What it does:** Makes presence usable without sight and without motion: a readable participant list, non-color cues and a quiet screen-reader mode.
- **Rules and edge cases:**
  1. Remote cursors are never announced by screen readers. Presence is announced only through the participant list.
  2. The participant list is a `role="list"` with each entry named "Nour, editing, 2 devices". Joins and leaves announce in a polite live region at most once per 10 s.
  3. Every cursor color is paired with initials, so color is never the only cue.
  4. Under `prefers-reduced-motion` the caret blink, the edge arrows animation and the avatar stack transition are disabled.
  5. The participant panel is reachable by keyboard through a documented shortcut and traps focus while open, with Escape closing it.
  6. All presence text meets AA contrast in both themes; the existing contrast test is extended with the 10 cursor palette values.
  7. A screen-reader-only mode in settings turns off live announcements entirely and leaves the list readable on demand.
- **Data:** none new. One user setting `a11y_presence_announcements` in `user_settings` (proposal key name).
- **API and events:** none.
- **UI:** participant panel, live region, settings toggle.
- **Repo placement:** `apps/web/src/components/collab/ParticipantPanel.tsx` (new), settings row in the accessibility section (`apps/web/app/settings`), contrast test extension in `apps/web/tests/token-contrast.test.ts`.
- **Dependencies:** COL-002, COL-003, a11y rules in area 16.
- **Acceptance:**
  - [ ] A screen reader reads the list with state and device count per entry.
  - [ ] Live announcements are throttled to one per 10 s.
  - [ ] Palette values pass the extended contrast test.
  - [ ] Reduced motion removes all three animations.
- **Test plan:** manual NVDA and VoiceOver pass; automated axe check on the panel; unit test of the announcement throttle.
- **Sources:** none external. This is our accessibility standard applied to presence.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** The panel and live region use logical properties. Arabic names are read by the screen reader in their own direction, and the state word follows the interface locale.

### COL-010 Real-time co-editing of pages

- **Parent / sub-features:** parent COL-001, children COL-010.1 to COL-010.5
- **What it does:** Several people edit one page at once. Text converges, block order converges, and a reader sees other people's changes as they land.
- **Rules and edge cases:**
  1. Two clients typing in the same block converge to identical text after a partition heals. This is a property test with randomized edit scripts, not a demo.
  2. Block insert, delete and move converge under the chosen model, including the case where one client moves a block another client deletes.
  3. A client that is read-only cannot send operations, and the server rejects any it receives with `403` even if the client is buggy.
  4. Remote operations never enter the local undo stack (COL-011, HIS-010). Undo after a remote edit reverses the local edit only.
  5. Every applied remote operation updates the block's `updated_at` and its activity entry, so history and co-editing agree.
  6. A block locked by an in-flight local composition (IME) buffers remote edits until composition ends, then applies them in order.
  7. Convergence is checked on reconnect: if local state and replayed state differ, the client takes the server state and reports a divergence counter.
  8. Co-editing is disabled for a page whose history is being restored (HIS-021), with a stated reason in the header.
- **Data:** page body operations as in COL-005; block rows gain `last_op_seq` (integer) to detect divergence, migration 042.
- **API and events:** COL-005 transport; events `page.op.applied`, `page.divergence`.
- **UI:** the editor renders remote changes in place; no separate "incoming" mode.
- **Repo placement:** `packages/core/src/collaborative/page-doc.ts` (new) for the document model, editor integration in `apps/web/src/components/editor/`, tests in `packages/core/tests/collaborative-page-doc.test.ts` (new).
- **Dependencies:** COL-001, COL-005, BLK-029, BLK-030, HIS-020.
- **Acceptance:**
  - [ ] Randomized convergence test passes 100 runs with two and three clients.
  - [ ] Read-only client writes are rejected server-side.
  - [ ] Undo after a remote edit reverses only the local edit.
  - [ ] IME composition buffers remote edits and applies them after composition.
- **Test plan:** property tests in `packages/core/tests`; Playwright three-context test; manual IME test with an Arabic keyboard.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (real-time editing claimed), `../research/excalidraw-collab-inventory-06.md` (live collaboration described).
- **Baseline:** [ ] No co-editing. The editor is single-writer today.
- **Arabic and RTL:** Text merge must handle Arabic combining marks and bidi controls without splitting a grapheme cluster. The property test includes an Arabic generator with diacritics and mixed Latin digits.

### COL-011 Database multi-user edits

- **Parent / sub-features:** parent COL-010, children COL-011.1 to COL-011.4
- **What it does:** Several people edit one database at once: cells, row order, properties and views, with rules that say which change wins and where a loser is recorded.
- **Rules and edge cases:**
  1. Cell values merge per field with a vector clock. Concurrent edits to different cells of one row both survive.
  2. Concurrent edits to one cell keep the later clock and write the losing value to the conflict log (HIS-047) with author and time.
  3. Multi-select and tag fields merge as a set union with tombstones, so adding a tag on two devices yields one tag, not two.
  4. Checklist fields merge per item by item id, not by position.
  5. Row order uses fractional positions; concurrent inserts at the same position are ordered by device id, which is stable and visible in the debug log.
  6. Deleting a row is a tombstone. An edit with a clock newer than the tombstone restores the row and is marked restored in the activity log.
  7. Property schema changes (add, rename, retype, delete) are serialized through the page channel and are not merged as field values. A concurrent retype and cell edit keeps the cell value and marks the cell "needs review".
  8. Formula and rollup values are recomputed locally after merge and never synced as stored values.
  9. A view definition (filter, sort, group) merges per key with last-writer-wins, and two users changing the same filter key produce a conflict entry rather than a silent overwrite.
- **Data:** `row_clocks(row_id, field, clock_json)` (new, migration 043) or a JSON column on the row, decided by the COL-001 ADR; `db_conflicts(id, row_id, field, losing_value, winner_value, author_id, created_at)` (new).
- **API and events:** operations on the page channel; events `row.updated`, `row.restored`, `conflict.logged`.
- **UI:** conflict badge on the cell, conflict list in the database panel, "needs review" cell style.
- **Repo placement:** `packages/core/src/collaborative/row-merge.ts` (new), repo `packages/db/src/repos/db-conflicts.ts` (new), UI `apps/web/src/components/boards/ConflictBadge.tsx` (new).
- **Dependencies:** COL-010, DBS-001, DBS-017.
- **Acceptance:**
  - [ ] Different cells of one row edited concurrently both survive.
  - [ ] Same cell concurrently edited keeps the later clock and logs the loser.
  - [ ] Tag union has no duplicates after three-device merge.
  - [ ] Tombstone plus newer edit restores the row and logs it.
- **Test plan:** unit tests per field type with hand-built clocks; three-device integration test; UI test for the conflict badge.
- **Sources:** `../research/airtable-inventory-01-views-automations-interfaces.md` (views described), `../research/notion-inventory-01-databases.md` (properties described). Merge rules are ours.
- **Baseline:** [ ] No multi-user database editing. Shared material channels sync published snapshots, not live edits.
- **Arabic and RTL:** Text cells merge on logical indices. Select values are compared by stable id, never by label, so a translated option label cannot create a duplicate.

### COL-012 Concurrent block moves and structure

- **Parent / sub-features:** parent COL-010, children COL-012.1 to COL-012.2
- **What it does:** Defines what happens when two people restructure the same page at once: moves, indents, splits and merges of blocks.
- **Rules and edge cases:**
  1. Moving block A into block B while another client deletes B moves A to B's former parent, not into the void, and records the repair.
  2. Moving the same block twice concurrently resolves to one final parent and position, chosen by the later clock, with the loser in the debug log only.
  3. Creating a cycle (moving a parent into its own child) is rejected on both clients with `cycle_rejected`, and the move is not sent.
  4. Splitting a block while a peer types at the split point keeps the typed text in the first half, because the split carries an offset and the typed run is inserted before the split applies.
  5. Merging two blocks while a peer edits the second keeps the peer's text appended in the merged block and marks the merge point in the activity log.
  6. Indenting the first block of a page is a no-op, not an error, and does not create an operation.
  7. A move into a collapsed toggle still applies and the toggle opens briefly with a highlight so the user sees where the block went.
  8. A structural operation that arrives for a block the client has not loaded is queued until the block loads, with a 30 s timeout after which the client refetches the page.
- **Data:** structure operations carry parent id, position and clock; no new table.
- **API and events:** `block.move`, `block.split`, `block.merge`, `block.indent` operations on the page channel.
- **UI:** highlight on the destination toggle; repair notices in the debug panel.
- **Repo placement:** `packages/core/src/collaborative/structure-ops.ts` (new), tests `packages/core/tests/collaborative-structure.test.ts` (new).
- **Dependencies:** COL-010, BLK-030.
- **Acceptance:**
  - [ ] Move into a deleted parent lands on the former parent and logs the repair.
  - [ ] Cycle attempt is rejected on both clients and never sent.
  - [ ] Split during typing keeps text in the first half.
  - [ ] Unloaded block operations queue and time out at 30 s.
- **Test plan:** unit tests for each numbered rule with two simulated clients; Playwright drag test with two contexts.
- **Sources:** none external; rules derive from the chosen merge model.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Structure operations are direction-agnostic. Indent and outdent keys map to logical indentation, so the RTL keyboard shortcuts do not reverse the operation.

### COL-013 Collaboration rate limits and backpressure

- **Parent / sub-features:** parent COL-005, children COL-013.1 to COL-013.3
- **What it does:** Keeps one noisy client from degrading a page for everyone, and tells the noisy client what is happening.
- **Rules and edge cases:**
  1. Per session: at most 100 operation batches per 10 s and 20 cursor messages per second (proposal). Over the limit the server drops cursor messages first, then batches.
  2. Per page: at most 1,000 operations per 10 s across all sessions (proposal). Over the page limit the server slows acknowledgements and sends `slow_down` with a retry-after in milliseconds.
  3. A client that exceeds the per-session limit three times in 60 s is put in a 30 s cool-down where only one batch per second is accepted, and the UI says "editing is being paced".
  4. Dropped cursor messages are not retried; dropped operation batches are retried after the cool-down.
  5. The server counts drops per page per minute and exposes the count to the debug panel (COL-017).
  6. Bulk operations (paste of 500 blocks, import into a page) are sent as one batch marked `bulk`, which is exempt from the batch count but not from the byte cap, and is applied atomically.
  7. A bulk batch over the byte cap is split by the client into chunks of 16 KB with a shared bulk id, applied in order, and the page is read-only for that client until the bulk completes.
  8. Rate limit responses never lose data: the client keeps the operation queued until it is acknowledged or the user is told it failed.
- **Data:** counters in Durable Object memory, not SQLite. `bulk_id` travels in the operation envelope.
- **API and events:** `429` with `retry_after_ms` on the HTTP fallback; `slow_down` message on the socket.
- **UI:** pacing chip, bulk progress bar, failure notice with a retry action.
- **Repo placement:** limiter in `apps/worker/src/page-room.ts` (new), client queue in `apps/web/src/lib/collab-client.ts` (new).
- **Dependencies:** COL-005.
- **Acceptance:**
  - [ ] Cursor messages drop before operation batches under pressure.
  - [ ] Three over-limit windows in 60 s produce the cool-down and the pacing chip.
  - [ ] A 500 block paste applies atomically through chunked bulk operations.
  - [ ] No operation is lost on a rate limit response.
- **Test plan:** load test with a scripted noisy client; unit test of the limiter windows; integration test of chunked bulk apply.
- **Sources:** `../research/notion-inventory-05-api.md` (rate limiting described for the public API, not for realtime; our realtime numbers are proposals).
- **Baseline:** [ ] No realtime limits exist. `apps/worker/src/validation.ts` validates request shapes for other worker routes.
- **Arabic and RTL:** Byte accounting uses UTF-8 length, so Arabic text consumes roughly two bytes per character and reaches the cap sooner. The pacing chip is translated and uses logical placement.

### COL-014 Collaboration queue while offline

- **Parent / sub-features:** parent COL-005, children COL-014.1 to COL-014.3
- **What it does:** Keeps edits made with no connection in order and applies them when the connection returns, without duplicating or reordering them.
- **Rules and edge cases:**
  1. The queue is per page, persisted in IndexedDB, and survives a reload.
  2. Queue order is the local sequence order. Replay sends batches in that order and stops on the first failure.
  3. A queued operation older than 7 days (proposal) is not replayed automatically; the user is asked whether to apply or discard, because the page may have moved far.
  4. The queue holds at most 5,000 operations or 10 MB per page (proposal). Over the cap the editor becomes read-only with a stated reason, and the user must sync or export.
  5. Replay after a long offline period shows the merge notice (COL-007) and never silently replaces local text.
  6. A queued operation for a block that no longer exists is dropped at replay with a counter, and the drop is listed in the review view.
  7. Signing out or clearing site data warns when a non-empty queue exists, naming the page and the operation count.
  8. The queue is excluded from backups (it is a transient send buffer) and its loss is stated in the clear-data dialog.
- **Data:** IndexedDB store `collab_queue` with `{pageId, seq, opId, payload, queuedAt}`; no SQLite table.
- **API and events:** replay uses the COL-005 transport; event `queue.replayed` with counts.
- **UI:** queue size chip in the header, review view listing dropped operations, clear-data warning.
- **Repo placement:** `apps/web/src/lib/collab-queue.ts` (new), IndexedDB helpers beside the existing sync paths.
- **Dependencies:** COL-005, HIS-034.
- **Acceptance:**
  - [ ] Queue survives reload and replays in order.
  - [ ] A 7 day old operation asks before applying.
  - [ ] Cap reached makes the editor read-only with a stated reason.
  - [ ] Clearing site data with a non-empty queue warns with counts.
- **Test plan:** unit tests with a fake IndexedDB; Playwright offline test; manual reload test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (offline editing described, untested).
- **Baseline:** [~] `packages/db/src/sync.ts` merges snapshots and `sync_tombstones`, and `leagueRemoteQueues` queues outbound league actions. No per-page edit queue.
- **Arabic and RTL:** Queue payloads are direction-neutral JSON. The chip and dialogs use translated strings with logical layout.

### COL-015 Presence privacy settings

- **Parent / sub-features:** parent COL-002, children COL-015.1 to COL-015.2
- **What it does:** Gives each user control over whether they appear present, whether their cursor is shared and whether their current block is visible.
- **Rules and edge cases:**
  1. Three independent settings: show me in participant lists, share my cursor position, share my current block. All default on for pages the user has write access to.
  2. Turning off "show me" removes the user from lists and cursors immediately, without ending the session, and their edits still apply.
  3. Turning off cursor sharing keeps the participant listed as viewing, with no position.
  4. Presence for a page the user has only read access to is limited to "viewing", with no current block shared.
  5. Settings apply per account, not per page, and the page header shows a small icon when presence is hidden so the user is not confused by an empty list.
  6. Presence data for a hidden user is not stored server-side beyond the session row needed to route their operations, and that row carries no cursor.
  7. An admin cannot override these settings, and no admin view lists hidden presence.
- **Data:** `user_settings` keys `presence_visible`, `presence_cursor`, `presence_block` (proposal names), read by the client before join.
- **API and events:** join payload carries the three flags; server strips cursor and block fields when disabled.
- **UI:** settings rows in privacy, header icon when hidden, participant list empty state that says "presence is hidden".
- **Repo placement:** `packages/core/src/collaborative/privacy.ts` (new), settings rows in `apps/web/app/settings` (privacy section), server stripping in `apps/worker/src/page-room.ts` (new).
- **Dependencies:** COL-002, COL-003, PRM area rules in 11.
- **Acceptance:**
  - [ ] Hidden user is absent from lists and cursors but their edits still apply.
  - [ ] Cursor off still lists the participant as viewing.
  - [ ] Read-only user never shares a current block.
  - [ ] No admin surface exposes hidden presence.
- **Test plan:** unit test of the stripping function; Playwright test with two contexts and toggled settings; grep test that no admin handler reads presence rows.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (sharing described; privacy controls are ours).
- **Baseline:** [~] `online_prefs.share_presence` exists for the social layer. No per-page presence privacy.
- **Arabic and RTL:** Settings labels are translated. The hidden-presence icon carries a tooltip in the interface locale.

### COL-016 Same user on several devices

- **Parent / sub-features:** parent COL-002, children COL-016.1 to COL-016.2
- **What it does:** Keeps two devices of one person coherent in a session: one avatar, two cursors, and a clear rule for which device wins when both edit the same block.
- **Rules and edge cases:**
  1. Devices are identified by the existing stable `deviceId` used by sync (`syncDeviceSchema`, 8 to 64 characters).
  2. One avatar per user with a device count badge; each device gets its own cursor color from the palette, both derived from the user's base color by lightness step.
  3. Concurrent edits from two devices of one user merge like any two clients, with no special rule and no self-conflict suppression.
  4. Undo on device A does not undo device B's edit, even though both belong to one user.
  5. A device that has not synced in 30 days is not listed in the session device count.
  6. The device list in the participant tooltip shows device names, truncated at 24 characters, in join order.
  7. Renaming a device changes only the label, never the id, and the new name appears in the next session.
- **Data:** `sync_devices` already exists through `listSyncDevices`; presence rows carry `device_id`.
- **API and events:** no new endpoints; `presence.joined` carries `deviceId`.
- **UI:** avatar badge, tooltip device list, device rename in settings.
- **Repo placement:** `apps/web/src/components/collab/PresenceStack.tsx` (new), reuse of `listSyncDevices` in `packages/db/src/sync.ts`.
- **Dependencies:** COL-002, HIS-032.
- **Acceptance:**
  - [ ] Two devices of one user render one avatar with count 2.
  - [ ] Undo on one device leaves the other device's edit intact.
  - [ ] A device idle for 30 days is excluded from the count.
- **Test plan:** unit test of the grouping function; Playwright test with two contexts signed in as one account.
- **Sources:** repo `packages/db/src/sync.ts` for device identity.
- **Baseline:** [~] Device identity and `listSyncDevices` exist. No grouped presence.
- **Arabic and RTL:** Device names use `dir="auto"`. The count badge uses locale numerals.

### COL-017 Collaboration debug panel

- **Parent / sub-features:** parent COL-005, children COL-017.1 to COL-017.2
- **What it does:** Gives a developer or a support engineer a local view of the session: sequence numbers, acks, drops, repairs and conflicts, with no content bodies.
- **Rules and edge cases:**
  1. The panel is behind a setting and a keyboard shortcut, off by default, and never shown in published views.
  2. It lists the last 200 events with time, type, sequence, size and result. Operation payloads are summarized as type and byte size, never as text.
  3. Counters shown: operations sent, acked, dropped, deduplicated; cursor messages dropped; repairs; conflicts; divergence events.
  4. The panel can copy a redacted report to the clipboard as JSON, with ids but no content, for a bug report.
  5. It works offline and shows the queue depth from COL-014.
  6. It never sends anything on its own and has no remote switch.
  7. The panel is available in the packaged desktop and Android builds as well as the web build, from the same code.
- **Data:** in-memory ring buffer of 200 events; nothing persisted.
- **API and events:** none.
- **UI:** a side drawer with a table and copy button.
- **Repo placement:** `apps/web/src/components/collab/DebugPanel.tsx` (new), shared with native through the same web bundle.
- **Dependencies:** COL-005, COL-013, COL-014.
- **Acceptance:**
  - [ ] Panel lists 200 events and copies a redacted JSON report.
  - [ ] No operation text appears anywhere in the panel or the report.
  - [ ] Panel is absent in published read-only views.
- **Test plan:** unit test of the redaction function; manual check in web and desktop builds; grep test that the panel is not mounted in published routes.
- **Sources:** none external.
- **Baseline:** [ ] Not built. `apps/worker/src/telemetry.ts` collects server-side counters, not a client panel.
- **Arabic and RTL:** Panel labels are English-only developer text and are excluded from translation. Numbers use Latin digits so reports are greppable.

### COL-018 Collaboration error states

- **Parent / sub-features:** parent COL-005, children COL-018.1 to COL-018.2
- **What it does:** Names every failure a collaboration session can hit, with a stable code, a user sentence and a recovery action, so the UI never shows a raw socket error.
- **Rules and edge cases:**
  1. Codes are fixed: `page_forbidden`, `session_full_readonly`, `op_too_large`, `unsupported_envelope`, `slow_down`, `signature_expired`, `page_archived`, `server_unavailable`, `offline_queue_full`.
  2. Each code maps to one sentence in the interface locale and one action: retry, join read-only, update the app, wait, sign in again, export and free space.
  3. `server_unavailable` retries automatically with backoff and shows "reconnecting" for the first 60 s, then the offline banner with a manual retry.
  4. `signature_expired` re-signs once automatically; a second failure asks the user to sign in again.
  5. `page_archived` is terminal for the session and offers "open read-only copy".
  6. No error state ever discards the local queue. A terminal state keeps the queue and offers export.
  7. Every error is counted per code in the debug panel (COL-017).
  8. Unknown server errors fall back to `server_unavailable` and log the raw code locally, never to the user.
- **Data:** none persisted beyond counters.
- **API and events:** server error payloads carry `{code, retryAfterMs?}`.
- **UI:** inline banners and toasts per code; the offline banner reuses the existing shell.
- **Repo placement:** `packages/core/src/collaborative/errors.ts` (new) as the single code map, UI mapping in `apps/web/src/components/collab/`.
- **Dependencies:** COL-005, COL-014.
- **Acceptance:**
  - [ ] Every code in rule 1 has a sentence and an action in the map, checked by a unit test that fails on a missing entry.
  - [ ] A terminal error keeps the queue and offers export.
  - [ ] Unknown errors map to `server_unavailable` and never surface a raw code.
- **Test plan:** unit test of the map completeness; handler tests producing each code; manual check of three codes.
- **Sources:** none external.
- **Baseline:** [ ] No collaboration error taxonomy exists.
- **Arabic and RTL:** Every sentence is translated with the interface locale. Codes stay English and are never translated, so support can match them.

### COL-019 Convergence test harness

- **Parent / sub-features:** parent COL-001, children COL-019.1 to COL-019.3
- **What it does:** Runs randomized multi-client editing against the merge model in CI so a regression in convergence fails a build instead of reaching a user.
- **Rules and edge cases:**
  1. The harness generates random operation scripts from a seed and replays them on 2 to 4 clients with random partitions.
  2. Every run asserts byte-identical serialized state across clients and no lost operation from the union of all client operations.
  3. The seed is printed on failure and accepted as an input so a failure is reproducible with one command.
  4. The suite runs 100 seeds in CI on every pull request touching `packages/core/src/collaborative/` or `packages/db/src/sync.ts`.
  5. Arabic text generation is part of the default generator, not an optional mode.
  6. Each run also asserts that the undo stack after convergence reverses only local operations (COL-010 rule 4).
  7. A performance assertion fails a run when merge time for 1,000 operations exceeds 200 ms (proposal), so a slow merge cannot pass silently.
  8. The harness is a normal vitest file and needs no network, so it runs in the existing unit job.
- **Data:** fixtures generated in memory; no stored corpus.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/collaboration-convergence.test.ts` (new), generator `packages/core/tests/helpers/collab-gen.ts` (new).
- **Dependencies:** COL-010, COL-011, COL-012.
- **Acceptance:**
  - [ ] 100 seeds pass locally and in CI.
  - [ ] A forced regression (mutated merge function) fails at least one seed.
  - [ ] Failure output names the seed and the diverging block id.
- **Test plan:** the harness is the test; a mutation run proves it can fail.
- **Sources:** none external.
- **Baseline:** [ ] No convergence tests. `packages/core/tests` holds unit tests for other modules.
- **Arabic and RTL:** The generator emits Arabic strings with diacritics and mixed-direction runs by default, so a bidi bug fails convergence.

## Research input for this file

`../research/excalidraw-collab-inventory-06.md` describes a live collaboration session, cursors and room behavior. It is a description of a product, not a protocol, and no timing, palette or cap number is taken from it. `../research/appflowy-inventory-07-collaboration-sharing.md` describes real-time editing, comments and sharing at the claim level and states that internals are undocumented and permissions untested. `../research/anytype-inventory-04-sync-encryption-api.md` gives sync and encryption ideas only, with license unverified. All numeric limits above are marked proposal and are ours to change after measurement.
