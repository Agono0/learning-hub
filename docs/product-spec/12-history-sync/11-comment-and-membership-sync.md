# 12.11 Syncing comments and membership

**Status:** reachable - `packages/core/src/comments/anchor.ts` exists and the import graph reaches it; `packages/core/tests/comments-anchor.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (no comment or membership tables; `online_inbox` and `online_prefs` hold online state today), `packages/db/src/sync.ts` (whole-snapshot merge, no per-row conflict handling) and `packages/core/src/share-channels/engine.ts` (learner state protected, channel content replaced where undiverged). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Comments and membership are the two kinds of shared state that cannot be merged by union or by last writer without losing meaning: a union of members is an access bug, and last-writer-wins on a thread's resolved state loses the argument. These entries state how each syncs.

### HIS-170 Comments sync as their own rows

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-170.1 to HIS-170.3
- **What it does:** States that a comment is an entity with its own identity and revisions, synced as rows, rather than part of the page snapshot it hangs on.
- **Rules and edge cases:**
  1. A comment syncs as a row with an id assigned at creation on the author's device and never changed, so two devices converge on the same identity.
  2. A page snapshot never contains comments, so merging page content cannot resurrect or duplicate a comment.
  3. Comment rows carry `page_id`, `block_id`, `thread_id`, `author`, `created_at`, `edited_at` and `deleted_at`.
  4. A comment edit syncs as a new revision row appended to the comment; revisions are ordered by their own creation and never rewritten.
  5. A deleted comment syncs as a tombstone (HIS-150), so every device shows the same gap and no device keeps the text.
  6. Comments sync before the page content they anchor to when a device has both pending, so an anchor never arrives before its target.
  7. A comment whose anchor block does not exist locally yet is held in a pending state and applied when the block arrives, with a cap of 24 hours (proposal) before it is marked orphaned.
  8. An orphaned comment stays readable from the page's orphaned list, and is not deleted, because deleting it would lose the author's words.
  9. Comment rows never include the author's display name as authoritative text; the display name is resolved locally, with the stored fallback from HIS-140.
  10. Comment sync is per page, so a learner with 400 shared pages does not sync every comment on open.
- **Data:** `comments`, `comment_revisions`; `comment_sync_state` (page_id, last_synced_at).
- **API and events:** comment payload in the sync envelope; events `comment.synced`, `comment.orphaned`.
- **UI:** orphaned comments listed on the page with a notice; a pending anchor shows the comment greyed with a reason.
- **Repo placement:** `packages/db/src/sync.ts` (payload), comment routes, `packages/db/src/schema.ts`.
- **Dependencies:** HIS-150, COL-020, COL-022, HIS-044.
- **Acceptance:**
  - [ ] A page snapshot contains no comment, asserted on payload content.
  - [ ] A comment created offline converges with the same id on two devices.
  - [ ] A comment before its anchor is held and applied when the block arrives.
  - [ ] A tombstone appears on both devices with no text.
- **Test plan:** two-device sync tests with offline comment creation; a payload assertion; an anchor-ordering test.
- **Sources:** none external. The 24 hour hold is a proposal.
- **Baseline:** [~] Sync exists as whole-snapshot merge, and comment rows now exist in the database (`commentThreads`, `commentComments`, `commentMentions` in `packages/db/src/schema.ts`). `packages/db/src/sync.ts` names neither comments nor anchors, so there is no per-entity comment sync and no orphan handling.
- **Arabic and RTL:** Comment text follows `dir="auto"` per comment; the orphaned notice is localized and the greyed pending state carries a text reason, not colour alone.

### HIS-171 Membership syncs as events, not as a set

- **Parent / sub-features:** parent HIS-170, children HIS-171.1 to HIS-171.3
- **What it does:** States why membership cannot be merged as a set of members and must sync as ordered events, because a union of two devices' member lists re-adds a removed member.
- **Rules and edge cases:**
  1. Membership changes sync as append-only events (invite, accept, remove, role change, leave), each with an id, an actor and a server sequence.
  2. A device computes current membership by replaying events in sequence order; it never unions two member lists.
  3. A removal is an event, so a device that was offline when the removal happened cannot resurrect the member by syncing an older set.
  4. A role change carries the previous and new role; replay takes the newest event per member and ignores a stale one with an older sequence.
  5. An event that arrives out of order is buffered until the gap is filled, with a cap of 200 buffered events (proposal) and a resync request when the cap is hit.
  6. The server sequence for membership is global to the workspace, not per member, so two members' events order consistently.
  7. A member's own removal event is applied locally even if the device is offline at the time of the next sync, and the device then stops syncing that workspace.
  8. Membership events are never compacted below the retention window (HIS-155), because replay depends on them.
  9. A permission decision is never made from a locally computed membership that is more than 5 minutes stale (proposal); the client refreshes before a sensitive action such as a share.
  10. A test asserts that a removed member cannot be reintroduced by a device that was offline across the removal.
- **Data:** `membership_events` (id, workspace_id, seq, kind, actor, target, role_before, role_after, at); `workspace_member_state` derived locally.
- **API and events:** membership event stream in the sync payload; events `membership.applied`.
- **UI:** member list derived from state; a "membership out of date" line when the local state is stale beyond the window.
- **Repo placement:** `packages/db/src/sync.ts` (payload), membership module in `packages/core/src/` marked `new`.
- **Dependencies:** HIS-152, COL-031, COL-035, HIS-047.
- **Acceptance:**
  - [ ] A removed member stays removed after an offline device syncs.
  - [ ] Out-of-order events are buffered and applied after the gap fills.
  - [ ] A stale local membership blocks a share action until refreshed.
  - [ ] Replay of the same event stream twice yields identical state.
- **Test plan:** replay unit tests with a fixture event stream; a three-device offline removal test; a buffer cap test.
- **Sources:** none external. The 200 event buffer and 5 minute staleness are proposals.
- **Baseline:** [ ] No membership model exists, so membership is not synced at all.
- **Arabic and RTL:** The staleness line is localized; role names come from the localized role labels, not raw enum values.

### HIS-172 Resolve state without last-writer-wins

- **Parent / sub-features:** parent HIS-170, children HIS-172.1 to HIS-172.3
- **What it does:** States how two members resolving and reopening the same thread at once resolves, since last-writer-wins would silently flip a decision.
- **Rules and edge cases:**
  1. Resolve and reopen are events with a sequence, not a boolean field overwritten by the last writer.
  2. Current state is the newest event for the thread; a device shows the state from the highest sequence it holds and marks the thread pending if a gap exists.
  3. Two resolves in the same second produce two events and one resulting state; both appear in the activity log (HIS-151).
  4. A resolve and a reopen crossing each other leave the newer sequence winning, and the losing action stays visible in the log so nobody's action disappears.
  5. A thread resolved on a device that has not yet seen a newer comment is still resolved; the comment does not silently reopen it.
  6. Reopen after a block delete is refused (HIS-151) and the refusal is local, not synced as an event.
  7. A resolve event from a member who has since been removed is applied and kept, because it happened while they had access.
  8. State is never inferred from the presence of a resolution note; the event is the only source.
  9. A device with an unresolved gap in thread events shows the thread as pending rather than guessing, and the UI says the state is being fetched.
  10. A test asserts that replaying the same resolve and reopen events in either arrival order yields the same final state when sequences are respected.
- **Data:** `thread_events` (id, thread_id, seq, kind, actor, at); derived `thread_state`.
- **API and events:** thread event stream in the sync payload.
- **UI:** pending state on the thread header with a short reason.
- **Repo placement:** thread module in `packages/core/src/`, sync payload in `packages/db/src/sync.ts`.
- **Dependencies:** HIS-151, HIS-171, COL-024.
- **Acceptance:**
  - [ ] Replay in either arrival order yields the same final state.
  - [ ] A resolve on a stale device still wins by sequence.
  - [ ] A gap shows pending, not a guessed state.
  - [ ] A removed member's resolve is kept.
- **Test plan:** replay tests with permuted arrival orders; a stale-device test.
- **Sources:** none external.
- **Baseline:** [ ] No thread state is synced.
- **Arabic and RTL:** The pending reason is localized; the resolved label is a localized past-tense verb.

### HIS-173 Sync of comment anchors when blocks move

- **Parent / sub-features:** parent HIS-170, children HIS-173.1 to HIS-173.3
- **What it does:** States how an anchor follows its block across a move on another device, so a thread does not end up attached to the wrong paragraph.
- **Rules and edge cases:**
  1. An anchor is stored as a block id plus a text range inside that block, not as a position number.
  2. When a block moves, the anchor needs no change, because the block id did not change.
  3. When a block's text changes such that the range no longer matches, the anchor keeps its range and the thread shows "text changed" rather than snapping to a different phrase.
  4. When a block is split, the anchor follows the part that contains its range start, and the thread records a `split-followed` entry.
  5. When two blocks merge, the anchor range is remapped by offset and the thread records `merged-followed`.
  6. When a block is deleted, the thread is orphaned per HIS-170 and stays readable.
  7. Anchor remapping is computed from the operation that changed the block, not from a re-scan of the page, so it is deterministic across devices.
  8. A remap that cannot be computed (a block replaced wholesale by a paste) leaves the anchor at the block with the whole block as its range, and says so.
  9. Anchor changes never rewrite comment text or revisions.
  10. A test replays the same move, split and merge operations on two devices and asserts identical anchor ranges.
- **Data:** anchor fields on the comment row (`block_id`, `range_start`, `range_end`, `anchor_state`).
- **API and events:** anchor remap in the apply path; events `anchor.remapped`, `anchor.orphaned`.
- **UI:** a "text changed" marker on a thread whose range no longer matches.
- **Repo placement:** `packages/core/src/collaborative/` (apply path), comment module.
- **Dependencies:** HIS-170, COL-022, COL-012.
- **Acceptance:**
  - [ ] A block move changes no anchor.
  - [ ] A split follows the range start and records the entry.
  - [ ] A merge remaps by offset identically on two devices.
  - [ ] A deleted block orphans the thread without deleting it.
- **Test plan:** deterministic replay tests for move, split and merge; an orphan test.
- **Sources:** none external.
- **Baseline:** [~] Anchors exist and are not synced. `packages/core/src/comments/anchor.ts` and `anchor-remap.ts` define and remap them, and `repair.ts` repairs the ones that lost their target; nothing in `packages/db/src/sync.ts` carries an anchor, so anchor sync does not exist.
- **Arabic and RTL:** Ranges are stored on the logical string, so combining marks and bidi controls do not shift them; the "text changed" marker is localized.

### HIS-174 Conflict rules for shared state

- **Parent / sub-features:** parent HIS-170, children HIS-174.1 to HIS-174.3
- **What it does:** Collects the conflict rules for every shared object in one table, so a reader can check one place instead of inferring from several entries.
- **Rules and edge cases:**
  1. Page content: merge model from COL-001. Cards and review history: union (HIS-041). Settings: per key (HIS-042, COL-135).
  2. Comments: append-only rows with revisions, no merge needed (HIS-170). Thread state: event sequence (HIS-172). Anchors: operation-derived remap (HIS-173).
  3. Membership: event replay, never a union (HIS-171). Trash: per object with a tombstones rule (HIS-002). Attachments: rows sync, bytes do not (COL-116).
  4. Templates: channel content replaced where undiverged, learner state protected (HIS-120, COL-144). Channel manifests: version chain with idempotent apply (HIS-122).
  5. A shared object with no rule in this table is not synced, and adding one requires adding a row here first.
  6. Every row names the losing side and what happens to it: kept locally, recorded as a conflict, or dropped with a log entry.
  7. No row in this table may say "last writer wins" for anything that carries a decision or an access fact.
  8. The table is checked against the payload builder by a test that enumerates synced entity kinds and fails when one has no rule.
  9. A rule change is a spec change with the same test updated, so the table cannot drift from the payload.
  10. The table is the only place the rules are summarized; each entry above remains the detailed statement.
- **Data:** no new table. The table lives in this entry and in the payload builder's mapping.
- **API and events:** payload builder mapping in `packages/db/src/sync.ts`.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts` (mapping), `docs/product-spec/12-history-sync/` (this table).
- **Dependencies:** HIS-170 to HIS-173, COL-001, HIS-041, HIS-042.
- **Acceptance:**
  - [ ] A synced entity kind with no rule fails the enumeration test.
  - [ ] No rule uses last-writer-wins for a decision or access fact.
  - [ ] Every row states the losing side's treatment.
- **Test plan:** the enumeration test; a review checklist item on the PR template.
- **Sources:** none external.
- **Baseline:** [ ] Sync merges whole snapshots and has no per-entity rules.
- **Arabic and RTL:** None. The table is developer text.

### HIS-175 What a new device receives on join

- **Parent / sub-features:** parent HIS-170, children HIS-175.1 to HIS-175.3
- **What it does:** States the first-sync scope for a new device or a new member, so joining a busy workspace does not download everything or nothing.
- **Rules and edge cases:**
  1. A new device of an existing learner receives settings, membership events, page list metadata and the 20 most recent pages' content (proposal), then fills the rest on demand.
  2. A new member receives the workspace's shared pages they have access to at metadata level, and page content when they open it.
  3. Comments sync per page on open (HIS-170), never in bulk on join.
  4. Attachment bytes never arrive on join; only metadata (COL-116).
  5. A first sync reports progress with counts of pages and a cancel action, because a large workspace can take minutes.
  6. Cancelling a first sync leaves the device in a usable state with the pages it already has and a resume action.
  7. A first sync that fails part way resumes from the last completed page, tracked by a marker per page.
  8. The device states the workspace's retention and quota in the first-sync summary, so limits are known before the learner hits them.
  9. A guest link visitor gets no first sync: they see the shared page only, with no local workspace state.
  10. A first sync never includes trash contents beyond the count, so a new device does not download deleted items.
- **Data:** `first_sync_state` (workspace_id, phase, pages_done, pages_total, started_at).
- **API and events:** first-sync job in the sync module; events `first-sync.progress`, `first-sync.done`.
- **UI:** progress screen with counts and cancel; a resume action on next open.
- **Repo placement:** `packages/db/src/sync.ts`, first-sync UI in `apps/web/src/`.
- **Dependencies:** HIS-170, HIS-171, COL-116, COL-032.
- **Acceptance:**
  - [ ] A new device syncs metadata plus the 20 most recent pages, not all content.
  - [ ] Cancel leaves a usable device with a resume action.
  - [ ] A failed first sync resumes at the last completed page.
  - [ ] A guest link gets no first sync.
- **Test plan:** first-sync tests with a fixture workspace of 200 pages; a cancel and resume test.
- **Sources:** none external. The 20 page figure is a proposal.
- **Baseline:** [ ] No first-sync scope exists; sync merges a whole snapshot.
- **Arabic and RTL:** Progress counts use locale digits; the cancel and resume actions are localized verbs.
