# 02.22 Editor collaboration and presence (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (conflict and offline concepts, verified where cited).

These entries specify multi-user editing of one document. Same-device two-tab conflicts belong to BLK-285 (pinned); this file owns several people at once. The sync transport belongs to the sync lane (09 lane, marked `unknown` where touched); this file owns editor-side behavior.

### BLK-328 Presence model

- **Parent / sub-features:** BLK-002. Children: BLK-329 to BLK-337.
- **What it does:** who is in this document right now, where they are, and what they are doing.
- **Rules and edge cases:**
  1. A presence session opens when a document gains focus and closes on blur, tab close or 60 seconds without a heartbeat (proposal; heartbeat every 20 seconds, three misses ends the session).
  2. Presence state per session: user id, display name, avatar, color (assigned from an 8-color palette by join order, wrapping, proposal), anchor block id, selection range, `state: 'active' | 'idle' | 'offline'`.
  3. Idle: no input for 5 minutes marks idle (avatar dims); input revives (proposal).
  4. Presence is per document, not per workspace (proposal; no global "online" list).
  5. Presence data is ephemeral: never written to the document or the database; loss of presence data never counts as data loss (proposal; the sync lane owns transport, editor owns semantics).
- **Data:** presence session shape (in-memory only).
- **API and events:** awareness messages over the sync channel (09 lane, transport `unknown`); editor events `presence:join`, `presence:update`, `presence:leave` (proposal).
- **UI:** avatar stack in the header (max 5 avatars, then "+N"), dimming on idle.
- **Repo placement:** web `apps/web/src/components/editor/presence.ts` (new), tests (new).
- **Dependencies:** BLK-002, sync lane (09 lane, `unknown`).
- **Acceptance:**
  - [ ] Heartbeat timeout test (session ends after missed heartbeats).
  - [ ] Idle dim and revive test.
  - [ ] Avatar cap and "+N" test.
- **Test plan:** unit with a fake sync channel.
- **Sources:** presence concepts per `gap2a-notion-airtable-recovery-conflict-offline.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** avatar stack mirrors.

### BLK-329 Remote cursor rendering

- **Parent / sub-features:** BLK-328. Children: BLK-330.
- **What it does:** other people's cursors and selections drawn in the editor.
- **Rules and edge cases:**
  1. A remote cursor renders as a 2-px caret in the user's presence color with a name flag; the flag hides after 3 seconds of stillness and re-shows on movement (proposal).
  2. A remote selection renders as a translucent highlight in the same color (10 percent opacity, proposal; pinned for visual tests).
  3. Cursors render at their block and offset through the editor's coordinate mapping; an anchor pointing at a deleted block renders the cursor at the nearest surviving block boundary (proposal; BLK-285's nearest-position rule cousin).
  4. Remote cursors never affect local scrolling, layout or undo history (proposal; they are an overlay layer, not document content).
  5. Hidden blocks (collapsed toggles, BLK-313) holding a remote cursor show a colored edge marker on the collapsed block instead (proposal).
- **Data:** none beyond presence.
- **API and events:** none.
- **UI:** the cursor overlay layer.
- **Repo placement:** web `apps/web/src/components/editor/RemoteCursors.tsx` (new), tests (new).
- **Dependencies:** BLK-030, BLK-313, BLK-328.
- **Acceptance:**
  - [ ] Deleted-anchor nearest-boundary test.
  - [ ] Overlay independence test (no layout or history effect).
  - [ ] Collapsed-block edge marker test.
- **Test plan:** unit mapping tests; visual tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** carets and flags render correctly in RTL text (fixture with Arabic paragraph).

### BLK-330 Selection sharing and follow mode

- **Parent / sub-features:** BLK-328. Children: BLK-329.
- **What it does:** clicking an avatar jumps to that person's cursor; following keeps you there.
- **Rules and edge cases:**
  1. Clicking a header avatar scrolls their cursor into view centered (proposal).
  2. Follow mode: clicking again (or a Follow affordance) pins the viewport to their cursor until you scroll, type or press Escape (proposal; any local intent breaks follow, no toggle-hunting).
  3. Follow mode shows a slim banner naming who you follow (proposal).
  4. If the followed person leaves, follow ends with a quiet notice in the banner that fades (proposal).
  5. Following someone on a different page version (their client ahead) still follows their anchor block; the rendering tolerates version skew (proposal; presence is anchor-based, not render-tree-based).
- **Data:** follow state (in-memory).
- **API and events:** none beyond presence.
- **UI:** banner, scroll behavior.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-030, BLK-328, BLK-329.
- **Acceptance:**
  - [ ] Follow break conditions tested (scroll, type, Escape).
  - [ ] Leave-during-follow notice test.
- **Test plan:** UI tests.
- **Sources:** follow concepts per `gap2a-notion-airtable-recovery-conflict-offline.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the banner localizes and mirrors.

### BLK-331 Block-level merge rules for concurrent edits

- **Parent / sub-features:** BLK-002. Children: BLK-285 (same-device cousin), BLK-332.
- **What it does:** two people editing different blocks, or the same block, merge without either losing work.
- **Rules and edge cases:**
  1. Edits to different blocks merge freely, including concurrent inserts at the same position (both survive, order by the sync layer's tie-break, proposal; the editor never resolves ordering itself).
  2. Concurrent text edits in the same block merge character-wise (CRDT or OT semantics owned by the sync lane, `unknown` transport; the editor consumes merged states and keeps local selection mapping, proposal).
  3. Concurrent prop edits on the same block: last-writer-wins per prop key, not per block (proposal; one person changing level and another toggling collapse both win).
  4. A delete of a block that another user is editing resurrects the block in trash with the editor's name in the deletion banner (BLK-007 pattern, proposal; deletions are soft, so nothing is lost).
  5. The merge never produces invalid documents: capability and depth rules (BLK-003, BLK-006) validate merged output and the sync layer rejects a merge that violates them (proposal; the validator runs on merge results, not just local edits).
- **Data:** none.
- **API and events:** merge results arrive as document changes (BLK-281 subscription, pinned).
- **UI:** the deletion banner variant.
- **Repo placement:** core merge validation `packages/core/src/blocks/merge.ts` (new), tests (new).
- **Dependencies:** BLK-002, BLK-003, BLK-006, BLK-007, BLK-281, BLK-285, sync lane (`unknown`).
- **Acceptance:**
  - [ ] Same-position insert tie-break test (both survive).
  - [ ] Per-prop last-writer test.
  - [ ] Post-merge validation test (an injected invalid merge is rejected).
- **Test plan:** unit with simulated concurrent operations.
- **Sources:** merge semantics per `gap2a-notion-airtable-recovery-conflict-offline.md` (verified as concepts); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic text merges in the fixtures.

### BLK-332 Offline editing and reconnect merge

- **Parent / sub-features:** BLK-331. Children: BLK-285.
- **What it does:** editing keeps working offline; reconnecting merges.
- **Rules and edge cases:**
  1. Offline edits queue locally in order; the offline indicator shows in the header (proposal; visible, quiet, non-blocking).
  2. Editing offline is fully featured except media upload (the DBS-187 family resumable upload queue handles files; pinned pattern) and anything the sync lane marks online-only (`unknown` list).
  3. On reconnect the queue replays through the same merge rules as BLK-331; the user sees a brief "Syncing" state, then the up-to-date indicator (proposal).
  4. A queue older than 30 days that cannot merge cleanly opens the conflict surface (BLK-333) instead of forcing or dropping (proposal; BLK-285's rule 6 family).
  5. Reloading while offline restores the queue and the document from local persistence (proposal; nothing typed offline is lost to a refresh).
- **Data:** the local queue (persisted, device-local).
- **API and events:** `sync:state` events (proposal).
- **UI:** the offline and syncing indicators.
- **Repo placement:** web (new), core queue (new), tests (new).
- **Dependencies:** BLK-285, BLK-331, DBS-187, sync lane (`unknown`).
- **Acceptance:**
  - [ ] Reload-while-offline restoration test.
  - [ ] Replay-through-merge test with a concurrent remote edit.
  - [ ] 30-day conflict-surface trigger test.
- **Test plan:** unit; integration with the fake sync channel.
- **Sources:** offline concepts per `gap2a-notion-airtable-recovery-conflict-offline.md` (verified as concepts); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** indicators localize.

### BLK-333 The conflict surface

- **Parent / sub-features:** BLK-331, BLK-332. Children: BLK-285 rule 6.
- **What it does:** when automatic merge cannot keep both versions, a human sees the two states and picks.
- **Rules and edge cases:**
  1. Conflicts are rare by design (BLK-331 merges almost everything); the surface exists for the long-offline divergent case (proposal).
  2. The surface shows a two-pane diff at block granularity: same, added, removed, changed; changed blocks show inline text diffs (proposal).
  3. Resolution is per block: keep mine, keep theirs, keep both (theirs inserted after mine, proposal); a "keep mine for all" and "keep theirs for all" bulk action exists.
  4. Resolution never loses the unpicked version silently: it saves as a trashed duplicate (BLK-007 pattern, proposal).
  5. The surface blocks closing the document only for the affected document; other work continues (proposal).
- **Data:** conflict record (transient, derived).
- **API and events:** none beyond sync.
- **UI:** the two-pane diff.
- **Repo placement:** web `apps/web/src/components/editor/ConflictResolver.tsx` (new), tests (new).
- **Dependencies:** BLK-007, BLK-285, BLK-331, BLK-332.
- **Acceptance:**
  - [ ] Per-block resolution and bulk actions tested.
  - [ ] Unpicked-version trash preservation test.
  - [ ] Scope-of-blocking test (other documents usable).
- **Test plan:** UI tests with fixture conflicts.
- **Sources:** conflict UI concepts per `gap2a-notion-airtable-recovery-conflict-offline.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the diff panes respect each version's direction.

### BLK-334 Typing indicators and edit activity

- **Parent / sub-features:** BLK-328. Children: none.
- **What it does:** subtle signals that someone is actively typing in this document.
- **Rules and edge cases:**
  1. Typing state broadcasts on the first keystroke after 2 idle seconds and stops 3 seconds after the last keystroke (proposal; throttled, never per-keystroke messages).
  2. The indicator renders as a pulsing dot on the person's remote cursor flag, never as a chat-style "is typing..." line (proposal; editor, not messenger).
  3. Typing state reveals the block, not the text (proposal; presence never leaks content ahead of sync).
  4. The indicator suppresses when only one other person is present and their cursor is already visible (proposal; redundant signal).
- **Data:** none.
- **API and events:** presence update with `typing: boolean` (proposal).
- **UI:** the cursor flag dot.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-328, BLK-329.
- **Acceptance:**
  - [ ] Throttle timing test.
  - [ ] Suppression rule test.
- **Test plan:** unit timing tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-335 Awareness payload format and throttling

- **Parent / sub-features:** BLK-328. Children: BLK-334.
- **What it does:** the wire shape and send rate of presence updates.
- **Rules and edge cases:**
  1. Payload: `{ docId, sessionId, user, anchor, selection, state, typing, clientVersion }` as compact JSON (proposal; field set pinned, unknown fields ignored per BLK-282 rule 3).
  2. Updates send at most every 100 ms per session, coalesced (proposal; cursor movement coalesces, discrete events like join send immediately).
  3. Payloads over 2 KB are a bug: presence carries no content (BLK-334 rule 3, pinned as a budget).
  4. The editor tolerates stale awareness (out-of-order or old updates apply by timestamp, newest wins, proposal).
  5. Awareness never retries a failed send as data: dropping an update is fine, the next one supersedes it (proposal; awareness is lossy by design).
- **Data:** the payload shape (in core for testability).
- **API and events:** the awareness channel (09 lane transport, `unknown`).
- **UI:** none.
- **Repo placement:** core `packages/core/src/blocks/awareness.ts` (new), tests (new).
- **Dependencies:** BLK-002, BLK-282, BLK-328, BLK-334, sync lane (`unknown`).
- **Acceptance:**
  - [ ] Coalescing rate test.
  - [ ] Newest-wins application test.
  - [ ] Size budget test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-336 Editor performance under collaboration

- **Parent / sub-features:** BLK-115. Children: BLK-287.
- **What it does:** remote activity must not slow local typing.
- **Rules and edge cases:**
  1. Applying remote changes never blocks the main thread for more than 8 ms per frame budget (proposal; large remote batches apply incrementally per BLK-287's windowing).
  2. Local keystroke latency target stays at BLK-115's budget with 10 concurrent remote editors in the test fixture (proposal; CI-measured).
  3. Remote cursor rendering throttles to animation frames; presence updates faster than frame rate coalesce (proposal).
  4. Presence joins and leaves never re-render the document body, only the overlay (BLK-329 rule 4, pinned as a performance rule).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** web and core performance paths (new), performance tests (new).
- **Dependencies:** BLK-115, BLK-287, BLK-328, BLK-329, BLK-331.
- **Acceptance:**
  - [ ] CI latency test with simulated 10-editor load.
  - [ ] Overlay-only re-render test.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-337 Collaboration test harness

- **Parent / sub-features:** BLK-328. Children: BLK-325 (harness cousin).
- **What it does:** the simulated multi-client rig that every collaboration rule tests against.
- **Rules and edge cases:**
  1. The harness spins N scripted clients over the fake sync channel, each with a deterministic operation script and seeded randomness (proposal; failures replay deterministically from the seed).
  2. Scenario library: concurrent typing in one block, insert storms at one position, delete-versus-edit, offline divergence and reconnect, join mid-edit, presence churn (proposal; one fixture per BLK-328 to BLK-336 rule that cites the harness).
  3. Invariants checked after every scenario: document validity (BLK-331 rule 5), convergence (all clients byte-equal), no lost operations (proposal).
  4. The harness runs in CI; a convergence failure blocks merge (proposal; same posture as BLK-325 rule 5).
- **Data:** fixture scripts.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/collab/` (new).
- **Dependencies:** BLK-003, BLK-281, BLK-285, BLK-325, BLK-328 to BLK-336.
- **Acceptance:**
  - [ ] Deterministic replay test (same seed, same result).
  - [ ] The three invariants assert on every shipped scenario.
- **Test plan:** this entry is the harness.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** an Arabic concurrent-typing scenario is in the library.
