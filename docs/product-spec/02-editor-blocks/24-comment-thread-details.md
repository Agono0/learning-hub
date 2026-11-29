# 02.24 Comment threads in the editor (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (comment concepts, ideas), `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (offline concepts, ideas).

These entries expand BLK-317 (block-level comments entry points) into the full comment system. Entry points and badges live in BLK-317; this file owns threads, anchors, resolution and the panel.

### BLK-348 Comment thread model

- **Parent / sub-features:** BLK-317. Children: BLK-349 to BLK-357.
- **What it does:** a thread is an ordered list of messages anchored to a block or a text range.
- **Rules and edge cases:**
  1. Thread shape: `{ id, anchor (BLK-349), messages: [{ id, author, body, createdAt, editedAt? }], status: 'open' | 'resolved', resolvedBy?, resolvedAt? }` (proposal; messages are append-only with edit marks, never history-rewritten).
  2. A message edits only by its author and shows an edited mark; deletion by author or page owner leaves a tombstone line ("comment deleted", proposal; thread context survives).
  3. Threads belong to the document, not to a user; leaving members' threads stay (proposal; authorship shows "Former member" per the PRM lane's rules, coordinate).
  4. Thread ids are stable and deep-linkable (BLK-316 family pattern, proposal).
  5. The first message creates the thread; there are no empty threads (proposal; discarding the composer before sending leaves nothing).
- **Data:** new migration, number assigned at implementation: `comment_threads` and `comment_messages` tables (document id, anchor json, status, author, timestamps) (new).
- **API and events:** `threads:create|reply|edit|delete|resolve|reopen` (proposal); change events per thread for live updates (BLK-281 granularity pattern).
- **UI:** none itself.
- **Repo placement:** core `packages/core/src/blocks/comments.ts` (new), db repo (new), tests (new).
- **Dependencies:** BLK-002, BLK-281, BLK-316, BLK-317.
- **Acceptance:**
  - [ ] Append-only with edit marks tested.
  - [ ] Tombstone behavior test.
  - [ ] Deep-link resolution test.
- **Test plan:** unit repo tests.
- **Sources:** thread model per `notion-inventory-02-blocks.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** message bodies render per the bidi rules (BLK-117).

### BLK-349 Comment anchors

- **Parent / sub-features:** BLK-348. Children: BLK-353 (orphans).
- **What it does:** what a thread points at, and how the pointer survives edits.
- **Rules and edge cases:**
  1. Anchor kinds: `block` (a block id) or `range` (block id plus start and end offsets in the text) (proposal; the two kinds share one thread model).
  2. Range anchors track edits through the same position-mapping rules as remote cursors (BLK-329 rule 3 pattern, pinned): insertions before the range shift it, insertions inside extend it.
  3. An anchored text range renders with a comment highlight (distinct from remote-selection highlight, proposal; different color token).
  4. When the anchor's text is edited but the block survives, the anchor re-maps to the nearest surviving range containing any original character; if no original character survives, the anchor degrades to block-level (proposal; BLK-285's nearest-position family).
  5. Block deletion orphans the thread per BLK-353 (pinned there).
- **Data:** anchor json in the thread record.
- **API and events:** none.
- **UI:** the comment highlight.
- **Repo placement:** core anchor mapping (new), tests (new).
- **Dependencies:** BLK-002, BLK-285, BLK-317, BLK-329, BLK-348, BLK-353.
- **Acceptance:**
  - [ ] Edit-tracking fixtures (insert before, inside, delete partial).
  - [ ] Degradation to block-level test.
  - [ ] Highlight distinctness visual test.
- **Test plan:** unit mapping tests with fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** range offsets count code units; an Arabic fixture pins boundary behavior.

### BLK-350 Comment creation paths

- **Parent / sub-features:** BLK-348. Children: BLK-317 (badges).
- **What it does:** every way to start a thread.
- **Rules and edge cases:**
  1. Paths: selected text via the floating toolbar (BLK-036) comment action, the block handle menu (BLK-033), the margin affordance on hover (desktop) or block menu (mobile, BLK-344), and the panel's "new comment on block" (BLK-355) (proposal; all create the same anchor kinds).
  2. The composer supports the BLK-356 rich subset; submitting on Cmd/Ctrl+Enter or the send button; Escape cancels and discards (proposal).
  3. Creating a comment while offline queues it (BLK-332's queue, pinned) with a pending marker.
  4. Guests with comment permission create threads; view-only users see none of the creation paths (BLK-063 roles, pinned).
  5. A selection spanning multiple blocks anchors to the first block with the range clamped to it (proposal; cross-block ranges are v2, documented).
- **Data:** none.
- **API and events:** `threads:create`.
- **UI:** composer, affordances.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-033, BLK-036, BLK-063, BLK-317, BLK-332, BLK-344, BLK-348, BLK-355, BLK-356.
- **Acceptance:**
  - [ ] Each path tested.
  - [ ] Offline queue with pending marker test.
  - [ ] Cross-block clamping test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** composer mirrors; Arabic body fixture.

### BLK-351 Comment notifications and mentions

- **Parent / sub-features:** BLK-348. Children: BLK-024 (mention rendering), 13 lane (notification delivery, coordinate).
- **What it does:** who hears about a comment.
- **Rules and edge cases:**
  1. A reply notifies the thread's participants (author plus repliers) except the replier (proposal).
  2. A person mention (BLK-026) in a comment notifies that person even outside the thread (proposal).
  3. Notification payloads: document title, block excerpt (80 characters), message excerpt (140 characters), deep link (proposal; pinned truncation).
  4. Delivery channels and muting live in the 13 lane's notification settings (coordinate; the editor emits events, delivery is not its concern).
  5. A comment on a resolved thread still notifies but marks the thread context (proposal; resolved is a state, not a mute).
- **Data:** none beyond threads.
- **API and events:** notification events emitted per rule 1 and 2 (proposal).
- **UI:** none in the editor.
- **Repo placement:** core event emission (new), tests (new).
- **Dependencies:** BLK-024, BLK-026, BLK-348, 13 lane.
- **Acceptance:**
  - [ ] Participant fan-out test (no self-notify).
  - [ ] Mention-outside-thread test.
  - [ ] Payload truncation test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** excerpts truncate on grapheme boundaries (Arabic fixture).

### BLK-352 Resolving and reopening threads

- **Parent / sub-features:** BLK-348. Children: BLK-355.
- **What it does:** closing the loop on a thread.
- **Rules and edge cases:**
  1. Anyone with comment permission resolves or reopens (proposal; no owner-only gate, matching the spec-wide collaboration posture).
  2. Resolving hides the thread from the default panel filter and dims its highlight; the anchor badge stays as a resolved marker (proposal; resolved threads remain discoverable).
  3. A new reply on a resolved thread reopens it automatically (proposal; conversation beats ceremony).
  4. Resolve and reopen record who and when (BLK-348's shape, pinned) and log to the document's activity surface where one exists (DBS-259 family for databases, coordinate).
  5. Bulk resolve: the panel offers "resolve all" for the current filter with a confirm naming the count (proposal).
- **Data:** status fields on the thread.
- **API and events:** `threads:resolve`, `threads:reopen`.
- **UI:** resolve buttons, badges, bulk action.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** BLK-317, BLK-348, BLK-355, DBS-259.
- **Acceptance:**
  - [ ] Auto-reopen on reply test.
  - [ ] Bulk resolve confirm test.
  - [ ] Discoverability of resolved threads test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** labels localize.

### BLK-353 Orphaned comments

- **Parent / sub-features:** BLK-349. Children: BLK-007 (trash cousin).
- **What it does:** threads whose anchor block was deleted.
- **Rules and edge cases:**
  1. Deleting an anchored block orphans the thread: the highlight disappears, and the thread moves to the panel's "orphaned" group with the last-known block text excerpt (80 characters, proposal).
  2. Restoring the block from trash (BLK-007) re-attaches the thread automatically (proposal; anchor ids survive trash).
  3. Permanent deletion (trash purge, DBS-226 family timing) keeps the thread readable in the panel but marks the anchor "content deleted" (proposal; discussion history is not collateral damage).
  4. Orphaned threads can still receive replies and resolve (proposal).
  5. A "re-anchor" action lets a participant attach the thread to a surviving block (proposal; manual repair, recorded in the thread).
- **Data:** the orphan marker and excerpt on the thread.
- **API and events:** re-anchor endpoint (proposal).
- **UI:** the orphaned group, re-anchor action.
- **Repo placement:** core (new), web panel (new), tests (new).
- **Dependencies:** BLK-007, BLK-348, BLK-349, BLK-355, DBS-226.
- **Acceptance:**
  - [ ] Orphan and restore round-trip test.
  - [ ] Purge-keeps-thread test.
  - [ ] Re-anchor test.
- **Test plan:** unit; UI.
- **Sources:** orphan handling per `gap2a-notion-airtable-recovery-conflict-offline.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** excerpts truncate on grapheme boundaries.

### BLK-354 Comment permissions

- **Parent / sub-features:** BLK-348. Children: BLK-063 (guest model), BLK-113 (read-only).
- **What it does:** who can read, write, resolve and moderate comments.
- **Rules and edge cases:**
  1. Capabilities per role: view-only reads comments but sees no composer; comment adds threads and replies, edits and deletes own messages; edit adds resolve and reopen; owner adds deleting others' messages (proposal; mapped through the PRM lane's roles, coordinate).
  2. Locked pages (BLK-113) freeze comment creation but keep reading; existing threads stay resolvable by edit-capable users (proposal; a lock freezes content, not housekeeping).
  3. Guests see only threads on pages in their scope (BLK-063 rule 2, pinned).
  4. Permission checks run server-side on every comment mutation (proposal; UI hiding is convenience, never the boundary).
  5. Rate limits: comment creation throttles per user (proposal; the DBS-243 spam-guard family, coordinate with the 09 lane's rate limiting).
- **Data:** none.
- **API and events:** 403 variants with reason codes (proposal).
- **UI:** hidden affordances per role, error toasts.
- **Repo placement:** core checks (new), web (new), tests (new).
- **Dependencies:** BLK-063, BLK-113, BLK-348, DBS-243, PRM lane.
- **Acceptance:**
  - [ ] Per-role capability matrix test.
  - [ ] Server-side enforcement test (UI bypassed).
  - [ ] Locked-page behavior test.
- **Test plan:** unit; integration.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** error text localizes.

### BLK-355 The comments panel

- **Parent / sub-features:** BLK-348. Children: BLK-352, BLK-353.
- **What it does:** one place listing every thread in the document.
- **Rules and edge cases:**
  1. Groups: open, resolved, orphaned (BLK-353); filters by author and by anchor block (proposal; the filter bar persists per session, not synced).
  2. Ordering: open by newest activity; resolved by resolution time; orphaned by creation (proposal; pinned).
  3. Clicking a thread scrolls to its anchor and flashes the highlight (proposal; orphaned threads show their excerpt instead).
  4. The panel is a right-side drawer on desktop, a full-screen sheet on phone (BLK-347 rule 5, pinned).
  5. The panel shows a live unread badge; opening a thread marks it read for the current user only (proposal; read state is per user, synced through the 09 lane, unknown transport).
- **Data:** per-user read state (synced, unknown storage lane).
- **API and events:** thread change events.
- **UI:** the drawer and sheet.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-317, BLK-347, BLK-348, BLK-352, BLK-353.
- **Acceptance:**
  - [ ] Group and filter test.
  - [ ] Scroll-and-flash test.
  - [ ] Per-user read state test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the drawer anchors to the reading-end side and mirrors.

### BLK-356 Comment rendering and rich content

- **Parent / sub-features:** BLK-348. Children: BLK-020 (rich text cousin).
- **What it does:** what a comment body can contain.
- **Rules and edge cases:**
  1. Subset of inline marks: bold, italic, strikethrough, inline code, links, person mentions, emoji (proposal; no colors, no equations, no blocks).
  2. Bodies cap at 2,000 characters with a counter from 1,800 (proposal; comments are conversation, not documents).
  3. Links auto-linkify (BLK-306 family rules, pinned) and unfurl never (proposal; no external fetches from comment rendering, privacy posture per the html-scan rules).
  4. Code spans render monospace with the LTR-run bidi rules (BLK-117, pinned).
  5. Editing history is not exposed in UI; only the edited mark (BLK-348 rule 1, pinned).
- **Data:** body stored as the same rich-text run model (BLK-020, pinned).
- **API and events:** none.
- **UI:** message rendering.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-020, BLK-117, BLK-306, BLK-348, html-scan rules.
- **Acceptance:**
  - [ ] Subset enforcement test (a pasted color mark strips).
  - [ ] Cap and counter test.
  - [ ] No-unfurl test (no network on render).
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic bodies with diacritics are a fixture.

### BLK-357 Comment sync and presence interplay

- **Parent / sub-features:** BLK-348. Children: BLK-328 (presence), BLK-331 (merge).
- **What it does:** comments appear live, and comment state never fights document sync.
- **Rules and edge cases:**
  1. New threads and replies push to open clients within one sync round (proposal; the thread change events ride the same channel as document changes, 09 lane transport unknown).
  2. Comment changes merge trivially (append-only messages, last-writer status fields, proposal; no text-level merge needed).
  3. A "someone is typing a comment here" dot shows on the thread being replied to (proposal; scoped to the thread, BLK-334's throttle family).
  4. Offline comments queue per BLK-350 rule 3; on reconnect they interleave by timestamp (proposal; no conflict surface for comments, BLK-333 is document-only).
  5. Thread load is paginated (50 threads per page, newest activity first, proposal; large documents stay fast per BLK-336's posture).
- **Data:** none.
- **API and events:** thread change events; typing signals.
- **UI:** typing dot, pagination.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** BLK-328, BLK-331, BLK-332, BLK-333, BLK-334, BLK-336, BLK-348, BLK-350.
- **Acceptance:**
  - [ ] Live-arrival test with two simulated clients.
  - [ ] Offline interleave test.
  - [ ] Pagination test at 51 threads.
- **Test plan:** unit; integration with the fake sync channel.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.
