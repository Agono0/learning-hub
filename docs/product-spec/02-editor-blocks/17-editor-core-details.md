# 02.17 Editor core details (full template entries)

**Status:** reachable - `apps/web/app/notes/page.tsx` exists and the import graph reaches it; `packages/core/tests/designer-selection.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-11-editing-syntax.md` (syntax context), `../research/notion-inventory-02-blocks.md` (block model concepts).

These entries expand the editor core: BLK-030 (state, selection, transactions), BLK-104 (IME), BLK-105 (autosave), BLK-106 (lifecycle), BLK-008.2 (windowing). Repo anchors: notes today are one Markdown string (`packages/core/src/notes.ts`, `apps/web/app/notes/page.tsx`, verified); the block document model below is the new core these entries specify.

### BLK-278 Document model and transaction pipeline

- **Parent / sub-features:** BLK-030. Children: all editor entries.
- **What it does:** the page document as a block tree with every change expressed as a transaction.
- **Rules and edge cases:**
  1. The document is a tree of blocks (BLK-001 structure); text content lives in runs per BLK-020; the tree is immutable between transactions (proposal; changes produce a new tree, enabling cheap undo and change detection).
  2. Every change, from one keystroke to a 1,000-block paste, is a transaction: a list of operations plus before and after selection (proposal; BLK-030's summary, made precise).
  3. Transactions apply through one pipeline: validate, apply, normalize (BLK-200 rule 3 family), emit events, persist (BLK-284) (proposal; no path edits the tree directly).
  4. Validation refuses operations that break invariants (unknown block type, mark on a type that forbids it, child of a type that cannot parent) with a coded error (proposal; the invariant list is data with a test).
  5. Transactions are synchronous and fast: p95 under 16 ms for single-keystroke transactions on the reference laptop (BLK-115 budget, pinned).
- **Data:** block tree per BLK-001; transaction shape `{ ops: Op[], beforeSelection, afterSelection, meta }` (proposal).
- **API and events:** change events per BLK-281.
- **UI:** none directly.
- **Repo placement:** core `packages/core/src/blocks/document.ts` and `transaction.ts` (new), tests `packages/core/tests/transaction.test.ts` (new).
- **Dependencies:** BLK-001, BLK-003, BLK-020, BLK-030, BLK-115, BLK-200.
- **Acceptance:**
  - [ ] Invariant validation test per invariant.
  - [ ] Keystroke transaction budget measured in CI.
- **Test plan:** unit; performance.
- **Sources:** proposal; grounded on BLK-030 and the run model.
- **Baseline:** [ ] new (existing notes are a Markdown string per `packages/core/src/notes.ts`, verified; this entry specifies the block model).
- **Arabic and RTL:** text operations work on logical order always (BLK-108).

### BLK-279 Selection model details

- **Parent / sub-features:** BLK-030. Children: BLK-103, BLK-211.
- **What it does:** the three selection kinds and their transitions: caret, text range, block selection.
- **Rules and edge cases:**
  1. Kinds: caret (collapsed), text range (within or across blocks), block selection (whole blocks, BLK-034) (proposal; one model, three states).
  2. A text range spanning blocks keeps block structure awareness: operations on it (mark, delete, copy) act on runs per block, never flattening (proposal).
  3. Selection is stored as block id plus logical offset pairs (BLK-108: logical, never visual; BLK-208 rule 1 pattern).
  4. Selection after a transaction is explicit: every transaction declares its after-selection (BLK-278 rule 2); a missing after-selection keeps the previous selection mapped through the ops (proposal; mapping rules are data with fixtures).
  5. Block selection anchors to block ids; deleted blocks drop from the selection (proposal).
  6. RTL: selection direction (anchor to focus) is logical; rendering is the platform's (BLK-108).
- **Data:** selection shapes in core.
- **API and events:** selection changes are local events only.
- **UI:** selection rendering.
- **Repo placement:** core `packages/core/src/blocks/selection.ts` (new), tests with a mapping-fixture set (new).
- **Dependencies:** BLK-030, BLK-034, BLK-103, BLK-108, BLK-278.
- **Acceptance:**
  - [ ] Selection mapping fixtures (insert, delete, split, merge) pass.
  - [ ] Cross-block range operations tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** logical-offset rule tested with Arabic fixtures including diacritics.

### BLK-280 Transaction atomicity and failure rules

- **Parent / sub-features:** BLK-278. Children: BLK-284.
- **What it does:** a transaction applies fully or not at all; failures are visible and recoverable.
- **Rules and edge cases:**
  1. A transaction that fails validation or application throws before mutating the document (proposal; there is no half-applied state).
  2. The failing operation's error carries the operation index and the invariant violated (proposal; debuggable reports).
  3. UI actions that build transactions catch failures and show a generic "that edit could not be applied" with a report action (proposal; the document is safe, the user is informed).
  4. A failed transaction never enters the undo history (BLK-244) and never persists (BLK-284) (proposal).
  5. Persistence failure is separate from application failure: an applied-but-unsaved transaction keeps the document dirty and retries per BLK-284 (proposal).
- **Data:** none.
- **API and events:** error telemetry with the coded error (no content).
- **UI:** the failure toast with report.
- **Repo placement:** as BLK-278.
- **Dependencies:** BLK-244, BLK-278, BLK-284.
- **Acceptance:**
  - [ ] No-partial-application test (state identical after failure).
  - [ ] History and persistence exclusion tested.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** toast localizes.

### BLK-281 Change events and subscription granularity

- **Parent / sub-features:** BLK-278. Children: DBS-272 (database live updates cousin).
- **What it does:** who hears about changes and at what granularity.
- **Rules and edge cases:**
  1. Event per transaction: `{ ops summary, affectedBlockIds, source: 'local' | 'remote' | 'undo' }` (proposal).
  2. Subscribers filter by block id (a block component re-renders only when its block or descendants changed, proposal; the BLK-115 budget depends on this).
  3. Events carry no text content in their summary (proposal; content stays in the document, events carry shape).
  4. Remote changes arrive as transactions from the sync layer (09 lane, coordinate) and go through the same pipeline (BLK-278 rule 3) with source `remote` (proposal; one path for all change).
  5. The event log is not persisted; history is undo's job, sync is the sync lane's job (proposal; no third copy).
- **Data:** none.
- **API and events:** the change event contract.
- **UI:** none directly.
- **Repo placement:** core in `packages/core/src/blocks/document.ts` (new), tests there.
- **Dependencies:** BLK-115, BLK-244, BLK-278, 09-lane sync entries.
- **Acceptance:**
  - [ ] Filter granularity tested (unrelated component does not re-render, asserted by render count).
  - [ ] Remote-source path tested.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-282 Document schema versioning

- **Parent / sub-features:** BLK-278. Children: BLK-222 (clipboard skew), DBS-278 (view config cousin).
- **What it does:** documents carry a schema version; old documents migrate on load.
- **Rules and edge cases:**
  1. Each document records its schema version (proposal; starts at 1 for the block model).
  2. Loading an older document runs the migration chain in memory before render; the migrated document saves back on the next edit, not silently (proposal; same philosophy as DBS-278 rule 4: no silent writes).
  3. Unknown block types from a newer version render as a placeholder block with the raw data preserved and re-serialized untouched (forward compatibility, BLK-100 rule 2 pattern extended to storage, proposal).
  4. Migrations are pure functions version-to-version, each with fixtures (proposal; no big-bang migrator).
  5. The current version constant lives in core; bumping it requires a migration and fixtures in the same change (proposal, process rule).
- **Data:** `schemaVersion` on the document.
- **API and events:** none.
- **UI:** placeholder block for unknown types.
- **Repo placement:** core `packages/core/src/blocks/migrations.ts` (new), fixtures (new).
- **Dependencies:** BLK-100, BLK-222, BLK-278, DBS-278.
- **Acceptance:**
  - [ ] Migration chain fixtures per version step.
  - [ ] Unknown-type preservation round-trip tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** placeholder text localizes.

### BLK-283 IME composition details

- **Parent / sub-features:** BLK-104. Children: BLK-120 (auto-format never in composition).
- **What it does:** input method composition (CJK, Arabic diacritic input methods, dead keys) never corrupts the document or the selection.
- **Rules and edge cases:**
  1. During composition, no auto-format, markdown trigger, spellcheck or autosave runs on the composing range (BLK-104 and BLK-109 rule 1 family, pinned together here).
  2. Composition updates render in place; the transaction commits at composition end (proposal; one undo step per composition, not per intermediate state).
  3. A composition interrupted by a remote change (09 lane) keeps composing over the reconciled position; only a remote edit inside the composing range cancels it (proposal, coordinate 09 lane).
  4. Dead-key sequences (common in Arabic and European layouts) count as composition for these rules (proposal).
  5. The keyboard shortcut layer never fires on composition key events (proposal; Enter during composition confirms the candidate, it does not split the block).
- **Data:** composition state in the editor only.
- **API and events:** none.
- **UI:** composition rendering per platform.
- **Repo placement:** web input layer (new), tests with synthetic composition events (new).
- **Dependencies:** BLK-104, BLK-109, BLK-120, BLK-244, BLK-284, 09-lane sync entries.
- **Acceptance:**
  - [ ] No-trigger-during-composition tests (auto-format, shortcut, autosave).
  - [ ] Remote-change interplay tested with a fake stream.
- **Test plan:** unit with synthetic IME events; manual test matrix over Arabic, Japanese, German layouts (recorded).
- **Sources:** proposal; grounded on BLK-104.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic diacritic input via dead keys is a named test case.

### BLK-284 Autosave and dirty tracking details

- **Parent / sub-features:** BLK-105. Children: BLK-280.
- **What it does:** every applied transaction persists; the user never thinks about saving.
- **Rules and edge cases:**
  1. Save triggers: 500 ms after the last transaction in a burst, and immediately on blur or navigation (proposal; BLK-105's summary made precise).
  2. Dirty state is per document: the header shows "saving", "saved", or "save failed, retrying" (proposal; never a spinner without words).
  3. Save failure retries with backoff (1 s, 2 s, 5 s, 10 s, then every 30 s) and keeps the document editable (proposal; BLK-280 rule 5).
  4. Offline: transactions queue locally (08-sync lane owns the queue storage, coordinate); the state shows "offline, will save" (proposal).
  5. A save conflict (server version newer, two tabs) follows BLK-285.
  6. Nothing in autosave ever blocks typing: saves are async and the pipeline never awaits them for the next transaction (BLK-115 budget, proposal).
- **Data:** dirty flag and queue state per document.
- **API and events:** document save endpoint (09 lane coordinate on the exact route).
- **UI:** save state indicator.
- **Repo placement:** web save layer `apps/web/src/components/editor/useAutosave.ts` (new), tests with a fake clock and network (new).
- **Dependencies:** BLK-105, BLK-115, BLK-280, BLK-285, 08-lane and 09-lane entries.
- **Acceptance:**
  - [ ] Burst debounce and immediate-on-blur tested with a fake clock.
  - [ ] Backoff schedule tested.
  - [ ] Typing-never-blocks asserted.
- **Test plan:** unit with fakes.
- **Sources:** proposal; grounded on BLK-105.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the indicator localizes.

### BLK-285 Same-device edit conflicts (two tabs)

- **Parent / sub-features:** BLK-105. Children: 09 lane (multi-device conflicts live there).
- **What it does:** two tabs editing the same page on one device converge without losing work.
- **Rules and edge cases:**
  1. Tabs coordinate through a local channel (BroadcastChannel or equivalent, proposal); a transaction in one tab applies to the other as a remote-source transaction (BLK-281 rule 4).
  2. When the channel is unavailable (old browser), the second tab opens read-only with a banner naming the reason (proposal; stale double-editing is worse).
  3. A tab that was offline-disconnected and reconnects replays its queued transactions through the sync lane's conflict rules (09 lane owns them, coordinate).
  4. The user never sees a conflict dialog for same-device tabs (proposal; convergence is automatic).
- **Data:** none new.
- **API and events:** local channel messages.
- **UI:** the read-only banner.
- **Repo placement:** web (new), tests with two driver instances (new).
- **Dependencies:** BLK-105, BLK-281, BLK-284, 09-lane sync entries.
- **Acceptance:**
  - [ ] Two-tab convergence tested.
  - [ ] No-channel fallback banner tested.
- **Test plan:** integration tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** banner localizes.

### BLK-286 Editor lifecycle details

- **Parent / sub-features:** BLK-106. Children: BLK-278, BLK-284.
- **What it does:** mounting, switching and tearing down editors predictably.
- **Rules and edge cases:**
  1. States: loading, ready, degraded (BLK-112), read-only (BLK-113), failed (proposal; BLK-106's summary enumerated).
  2. Switching pages: flush pending saves (BLK-284 rule 1 immediate), keep history per page (BLK-244 rule 1), release subscriptions (BLK-281) (proposal; the switch checklist is data with a test).
  3. The failed state offers reload and "download a local copy" of the document JSON (proposal; the user's text is one click from safety in the worst case).
  4. First mount focuses the title for new pages and restores the last caret for existing ones (per-device, proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** state screens.
- **Repo placement:** web editor shell (new), tests (new).
- **Dependencies:** BLK-106, BLK-112, BLK-113, BLK-244, BLK-278, BLK-284.
- **Acceptance:**
  - [ ] Switch checklist executed by test.
  - [ ] Failed-state download tested.
- **Test plan:** UI tests.
- **Sources:** proposal; grounded on BLK-106.
- **Baseline:** [ ] new.
- **Arabic and RTL:** state screens localize and mirror.

### BLK-287 Windowing and large-page rendering

- **Parent / sub-features:** BLK-008.2, BLK-115. Children: BLK-243 (find must see unrendered blocks).
- **What it does:** long pages render only what is near the viewport.
- **Rules and edge cases:**
  1. Blocks render within two viewports above and below; beyond that, placeholder spacers hold the scroll height (proposal).
  2. Spacer heights come from measured averages per block type, corrected as real blocks measure (proposal; scroll position must not jump more than a few pixels per correction, tested).
  3. Windowing never affects find (BLK-243 searches the tree, pinned), export, print (BLK-114 renders all), or selection (BLK-279 model, not DOM).
  4. Anchored navigation (BLK-002.3, TOC jumps) scrolls to the target with the window expanding to include it before the scroll (proposal; no jumping at a spacer).
  5. Media blocks outside the window unload their heavy content (video elements, PDF pages) and keep their frame (proposal; memory follows the window too).
- **Data:** none.
- **API and events:** none.
- **UI:** spacers.
- **Repo placement:** web renderer (new), tests with a 5,000-block fixture (new).
- **Dependencies:** BLK-002, BLK-008, BLK-114, BLK-115, BLK-243, BLK-279.
- **Acceptance:**
  - [ ] Scroll stability test (correction jump under threshold).
  - [ ] Anchor-jump-to-spacer test.
  - [ ] Find, export, print unaffected tests.
- **Test plan:** UI; performance with the large fixture.
- **Sources:** windowing per BLK-008.2 (short entry, authority LANES and parent); parameters proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** spacers are direction-neutral; scroll anchoring follows the document direction.
