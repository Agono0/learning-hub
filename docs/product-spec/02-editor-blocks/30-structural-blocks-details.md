# 02.30 Structural blocks details (full template entries)

Header: repo checked at commit 0599f25. Repo anchors: `packages/core/src/free-recall/index.ts` (existing recall logic, verified), `docs/retrieval-forgetting.md` (retrieval practice notes, verified present). No speech-to-text client found in `packages/core/src` or `apps/web/src` by filename search [unverified; BLK-081.2's "existing" claim re-checked below]. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (sub-page, link-to-page, inline database concepts, ideas), `../research/appflowy-inventory-01-editor-blocks.md` (inline database alongside content, ideas).

These entries expand the short entries BLK-071 (sub-page and link-to-page), BLK-073 (breadcrumb), BLK-074 (inline database view) and BLK-081 (recall prompt). The page tree belongs to the 05 lane (coordinate); the database side of BLK-074 lives in the 03 lane; mastery and scheduling belong to the LRN lane.

### BLK-408 Sub-page block and tree sync

- **Parent / sub-features:** BLK-071, BLK-071.1. Children: BLK-024 (mention cousin).
- **What it does:** the `subpage` block creates and displays a child page, keeping the block and the tree in sync.
- **Rules and edge cases:**
  1. Creating the block creates the page and the tree node in one action (BLK-071 summary, pinned); the tree write is the 05 lane's API (coordinate); a tree-write failure rolls the block back with a typed error (proposal; half-created pages are the corruption this prevents).
  2. Moving the block to another page moves the child page under the new parent (BLK-071 acceptance, pinned); the move is one undoable action (BLK-169's one-step rule, pinned).
  3. Deleting the block asks: delete the page or detach it (BLK-071 acceptance, pinned); detach moves the page to the workspace root (05 lane coordinate); the dialog states the page's own sub-page count (the DBS-372 family honesty, proposal).
  4. The block renders the child page's title and icon; title edits on the page reflect in the block live (proposal; the block is a view of the page node).
  5. A missing child page (deleted elsewhere) renders a recover or remove prompt (the BLK-074 missing-database family posture, proposal).
- **Data:** props `{ pageId }`, version 1 (BLK-071 data model, verified from the lane file).
- **API and events:** tree API (05 lane), block events (BLK-173).
- **UI:** the block card, the delete dialog, the recover prompt.
- **Repo placement:** web block (new), tree sync in core (new), tests (new).
- **Dependencies:** BLK-003, BLK-024, BLK-071, BLK-169, BLK-173, 05 lane tree.
- **Acceptance:**
  - [ ] Create rollback test on tree failure.
  - [ ] Move-and-undo test.
  - [ ] Detach dialog test with sub-page count.
- **Test plan:** unit sync tests; UI tests.
- **Sources:** sub-page behavior per BLK-071 (verified from the lane file, Notion and AppFlowy concepts); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the card and dialogs mirror and localize.

### BLK-409 Link-to-page block

- **Parent / sub-features:** BLK-071, BLK-071.2, BLK-071.3. Children: BLK-051 (bookmark card cousin), BLK-024.
- **What it does:** the `page_link` block shows a card for any existing page without touching the tree.
- **Rules and edge cases:**
  1. Two displays: `card` and `inline` (BLK-071 data model, pinned); inline renders as a mention chip (BLK-024's rendering, pinned), card renders title, icon and path (proposal).
  2. Creating paths: the slash command with a page picker (search-first, the DBS-206 picker's family), and dragging a page from the sidebar into the editor (BLK-071.3, verified from the lane file; the drop inserts the block at the drop point).
  3. The card follows the target: title, icon and path update live (proposal); a deleted target renders the BLK-348-family deleted card (pinned posture: offer unlink or recover).
  4. Permission-gated targets render as "restricted page" with no title leak (proposal; the BLK-063 guest-scope posture; PRM lane coordinate).
  5. The block never changes the tree (BLK-071 summary, pinned); moving or deleting it touches only the block.
- **Data:** props `{ pageId, display }`, version 1 (verified from the lane file).
- **API and events:** page picker query, block events.
- **UI:** the card, the chip, the picker.
- **Repo placement:** web block (new), tests (new).
- **Dependencies:** BLK-024, BLK-051, BLK-063, BLK-071, BLK-348.
- **Acceptance:**
  - [ ] Drag-from-sidebar test.
  - [ ] Deleted-target card test.
  - [ ] Restricted-target no-leak test.
- **Test plan:** UI tests.
- **Sources:** link-to-page per BLK-071 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the card mirrors; path segments order per BLK-410 rule 3.

### BLK-410 Breadcrumb and page-path block

- **Parent / sub-features:** BLK-073, BLK-073.1. Children: 05 lane tree.
- **What it does:** shows the current page's ancestor path.
- **Rules and edge cases:**
  1. The block derives the path from the tree (05 lane API, coordinate); it stores nothing but its own settings (proposal; derived data never duplicates truth).
  2. The path updates after a move (BLK-073 acceptance, pinned); the update is live while the page is open (proposal).
  3. Long paths truncate in the middle with an ellipsis segment that opens a menu of the hidden ancestors (BLK-073 acceptance, pinned); RTL paths truncate at the visual start (proposal; the ellipsis sits where the hidden items were, mirrored).
  4. Each segment links to its page; the current page is excluded or rendered unlinked (proposal; linked current page is a no-op trap).
  5. Ancestors the reader cannot access render as a lock segment without the title (proposal; the BLK-409 rule 4 posture).
- **Data:** props `{ showCurrent?: boolean }` (proposal), version 1.
- **API and events:** tree query.
- **UI:** the breadcrumb, the overflow menu.
- **Repo placement:** web block (new), tests (new).
- **Dependencies:** BLK-073, BLK-107, BLK-409, 05 lane tree.
- **Acceptance:**
  - [ ] Live update after move test.
  - [ ] Truncation and RTL truncation test.
  - [ ] Restricted-ancestor test.
- **Test plan:** UI tests.
- **Sources:** breadcrumb per BLK-073 (verified from the lane file, Notion concept); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** RTL truncation per rule 3; separators mirror.

### BLK-411 Inline database view block basics

- **Parent / sub-features:** BLK-074, BLK-074.1. Children: DBS-001, DBS-343 (permissions pinned).
- **What it does:** embeds a database view in a page: the same engine, framed.
- **Rules and edge cases:**
  1. Props `{ databaseId, viewId, height?: number | 'auto' }` (BLK-074 data model, verified from the lane file); `auto` sizes to content up to a cap (proposal: 600 px, then internal scroll).
  2. The frame renders the full view engine (03 lane's components, coordinate); edits inside change the source database (BLK-074 acceptance, pinned).
  3. Permissions resolve against the database, not the page (DBS-343, pinned); a page shared wider than its embedded database shows the frame's permission error, never the data (proposal).
  4. Deleting the block never deletes the database (BLK-074 acceptance, pinned; the undo of the deletion restores the block, the DB was never touched).
  5. A missing database shows a recover prompt: pick another database, convert the frame to static text listing nothing, or remove the block (BLK-074 acceptance, pinned; recover options proposal).
- **Data:** props per rule 1.
- **API and events:** the view engine's (03 lane).
- **UI:** the frame, the recover prompt.
- **Repo placement:** web block wrapper (new), tests (new); engine untouched (03 lane).
- **Dependencies:** BLK-003, BLK-074, DBS-001, DBS-343, 03 lane engine.
- **Acceptance:**
  - [ ] Edit-through test.
  - [ ] Permission-fallthrough test.
  - [ ] Missing-database recover test.
- **Test plan:** UI tests.
- **Sources:** inline database per BLK-074 (verified from the lane file, Notion and AppFlowy concepts); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the frame mirrors per the view's own RTL rules (03 lane).

### BLK-412 Creating and linking inline databases

- **Parent / sub-features:** BLK-074.2, BLK-074.3. Children: BLK-411.
- **What it does:** the two creation paths: new inline database, or link an existing one.
- **Rules and edge cases:**
  1. Slash commands: "database - inline" creates a new database owned by the page (BLK-074.2, verified from the lane file); "database - link existing" opens the database picker (BLK-074.3).
  2. A new inline database scaffolds with the DBS-006 family defaults (three starter properties, proposal) and a default table view (DBS-206 family).
  3. Linking picks the database, then the view (or "new view" which creates one, DBS-003 family) (proposal; two-step picker).
  4. A page-owned inline database moves with the page (tree ownership, 05 lane coordinate) and deletes with it after the trash window (proposal; ownership follows the page).
  5. Linked databases are shared by reference: many blocks, one database (BLK-074 summary's "linked view stays in sync", pinned from the lane file).
- **Data:** the new database per DBS-001.
- **API and events:** database creation events (03 lane).
- **UI:** the slash items, the two-step picker.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-074, BLK-411, DBS-001, DBS-003, DBS-006, DBS-206.
- **Acceptance:**
  - [ ] Scaffold defaults test.
  - [ ] Two-step picker test.
  - [ ] Move-with-page ownership test.
- **Test plan:** UI tests.
- **Sources:** creation paths per BLK-074.2 and BLK-074.3 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** picker text localizes.

### BLK-413 Inline database view interactions and limits

- **Parent / sub-features:** BLK-411. Children: BLK-276 (editor performance, pinned).
- **What it does:** living with embedded views on a busy page.
- **Rules and edge cases:**
  1. A page caps at 10 inline database views; over the cap the slash item explains (proposal; each frame is a live query and a grid).
  2. Frames load lazily: below the fold, a placeholder with the view name; on scroll into view, the engine mounts (proposal; BLK-276's family posture).
  3. A frame can collapse to a header row (title, row count, expand) (proposal; state per block, session-local, the BLK-313 philosophy).
  4. Full-screen: a frame action opens the same view full-screen with a back return (proposal; the DBS-394 family affordance).
  5. Keyboard and reader: the frame is one tab stop entering its grid per DBS-334's rules, announced as "embedded database view, [name], [row count] rows" (BLK-358 catalog row, proposal).
- **Data:** collapse state (session-local).
- **API and events:** none.
- **UI:** placeholder, collapse, full-screen.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-074, BLK-276, BLK-313, BLK-358, DBS-334, DBS-394, BLK-411.
- **Acceptance:**
  - [ ] Lazy mount test.
  - [ ] Collapse and row-count test.
  - [ ] Announcement test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** controls mirror; announcements localize.

### BLK-414 Recall prompt block model

- **Parent / sub-features:** BLK-081, BLK-081.1. Children: BLK-044 (toggle mechanics pinned).
- **What it does:** a hidden answer the learner attempts before revealing.
- **Rules and edge cases:**
  1. Props `{ prompt, mode: 'write' | 'speak' | 'think', confidenceFirst: boolean }`; the answer is the block's children (BLK-081 data model, verified from the lane file; any blocks, not just text).
  2. The answer stays collapsed until an attempt or a deliberate skip, which is recorded (BLK-081 acceptance, pinned; peeking without attempting is not a path).
  3. `confidenceFirst` asks for a confidence rating before reveal (BLK-081 acceptance, pinned); the rating control is the BLK-249-family input style (proposal).
  4. Attempt capture: write mode keeps the typed response with the result; think mode records only the self-rating; speak mode per BLK-415 (proposal; what is stored is per mode, honestly).
  5. The block participates in page export as prompt plus answer, marked as a recall prompt (BLK-168 serializer family, proposal; answers are not stripped).
- **Data:** props per rule 1, version 1.
- **API and events:** attempt events (LRN lane coordinate).
- **UI:** the prompt, the attempt area, the reveal.
- **Repo placement:** web block (new), result logging via `packages/core/src/free-recall/index.ts` (verified present; its API surface [unverified], coordinate), tests (new).
- **Dependencies:** BLK-003, BLK-044, BLK-081, BLK-168, BLK-249, LRN lane.
- **Acceptance:**
  - [ ] No-peek test (reveal requires attempt or recorded skip).
  - [ ] Confidence-before-reveal test.
  - [ ] Export inclusion test.
- **Test plan:** UI tests; unit.
- **Sources:** recall prompt per BLK-081 (verified from the lane file); retrieval rationale in `docs/retrieval-forgetting.md` (verified present).
- **Baseline:** [~] free-recall core exists; no block.
- **Arabic and RTL:** the block mirrors; prompts and answers render RTL.

### BLK-415 Recall prompt modes and answer capture

- **Parent / sub-features:** BLK-414, BLK-081.2. Children: none.
- **What it does:** the three attempt modes in detail.
- **Rules and edge cases:**
  1. Write mode: a plain-text response box with a 2,000-character cap (proposal); the response stores with the attempt record (proposal; reviewable later).
  2. Speak mode: BLK-081.2 references an existing speech-to-text client, but a filename search of `packages/core/src` and `apps/web/src` found none [unverified]; if absent, speak mode ships behind a flag pending the client, with write mode as the fallback (proposal; the honest path).
  3. Think mode: a countdown-free "ready?" gate, then reveal (proposal; nothing to capture, the self-rating is the record).
  4. Switching mode after attempts keeps history: attempts record their mode (proposal; mode-mixed history is normal).
  5. Reveal compares side by side in write and speak modes: response left, answer right, then the self-rating (correct, partial, wrong) (proposal; the rating is the learner's, never auto-graded in v1).
- **Data:** attempt record (mode, response, rating, at) (LRN lane schema, coordinate).
- **API and events:** attempt logged event.
- **UI:** the mode affordances, the compare view.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-081, BLK-414, LRN lane.
- **Acceptance:**
  - [ ] Per-mode capture test.
  - [ ] Mode-mixed history test.
  - [ ] Speak-flag fallback test.
- **Test plan:** UI tests.
- **Sources:** modes per BLK-081 data model (verified); speech client status [unverified] per the header.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the compare view mirrors; responses render RTL.

### BLK-416 Recall prompt results, scheduling and metrics

- **Parent / sub-features:** BLK-414, BLK-081.3. Children: BLK-248 (scheduling linkage family), BLK-256 (analytics family).
- **What it does:** results feed mastery and come back for review.
- **Rules and edge cases:**
  1. Every attempt logs to mastery (BLK-081 acceptance, pinned; the LRN lane's mastery API, coordinate; logging failure queues and retries per the BLK-322 family, proposal).
  2. Recall prompts enter the review queue like flashcards: next-due scheduling by the LRN scheduler (BLK-248's family, pinned there for flashcards; recall prompts follow the same contract, coordinate).
  3. Results appear in metrics (BLK-081 acceptance, pinned; the learning dashboard is LRN lane, coordinate).
  4. A page of recall prompts offers a "review this page" session: sequential prompts in page order (proposal; page-scoped sessions need no scheduler).
  5. Analytics events follow the BLK-256 catalog family: attempted, skipped, revealed, rated (proposal; payloads carry block id and page id, never content).
- **Data:** attempt records (LRN lane).
- **API and events:** per BLK-256's catalog family.
- **UI:** the review-session affordance.
- **Repo placement:** web session flow (new), tests (new).
- **Dependencies:** BLK-081, BLK-248, BLK-256, BLK-322, BLK-414, LRN lane.
- **Acceptance:**
  - [ ] Logging retry test.
  - [ ] Page-session flow test.
  - [ ] Payload no-content test.
- **Test plan:** unit; UI.
- **Sources:** results per BLK-081 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** session UI localizes and mirrors.

### BLK-417 Structural blocks export, print and mobile

- **Parent / sub-features:** BLK-160, BLK-169. Children: BLK-408 to BLK-416.
- **What it does:** this file's blocks across export, print and mobile.
- **Rules and edge cases:**
  1. Sub-page blocks export their page per the BLK-160 rule 5 depth rule (pinned); link-to-page cards export as links (proposal; the envelope's page list includes the target once, the BLK-161 family dedupe).
  2. Breadcrumbs export as a static text path (proposal; a derived block has no export payload of its own).
  3. Inline database views export their database per the DBS-174 family envelope (proposal; linked-included databases land in the envelope's database list once, deduped).
  4. Recall prompts export prompt plus answer per BLK-414 rule 5 (pinned); print renders the answer revealed with a "recall" marker (proposal; paper cannot hide).
  5. Mobile: sub-page and link cards full-width; breadcrumb collapses to the parent segment with the menu (proposal; the BLK-322 family adaptation style); inline database views open full-screen rather than embed-scroll on phones (proposal; the DBS-343 mobile family); recall prompts work fully, speak mode needs the BLK-415 rule 2 client.
- **Data:** none.
- **API and events:** none.
- **UI:** print and mobile renderings.
- **Repo placement:** serializers (new), web and mobile (new), tests (new).
- **Dependencies:** BLK-160, BLK-161, BLK-169, BLK-322, BLK-408, BLK-409, BLK-410, BLK-411, BLK-414, BLK-415, DBS-174.
- **Acceptance:**
  - [ ] Export dedupe test.
  - [ ] Print-reveal test.
  - [ ] Mobile full-screen test.
- **Test plan:** golden-file; UI.
- **Sources:** proposal extending BLK-160 and BLK-169.
- **Baseline:** [ ] new.
- **Arabic and RTL:** print renders per the RTL page rules.
