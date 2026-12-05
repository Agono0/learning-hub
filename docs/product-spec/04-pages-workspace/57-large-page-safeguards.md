# 04.57 Large page safeguards

Behavior for very large pages so editing stays usable.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No size limits or large page behavior are specified.

### PGS-670 [ ] Size limits

- **Parent / sub-features:** parent PGS-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page holds up to 20000 blocks.
- **Rules and edge cases:**
  1. A page holds up to 20000 blocks.
  2. A page body is at most 5 MB of text.
  3. At 80 percent a notice suggests splitting the page.
  4. At the limit new blocks are refused with the reason.
  5. Existing content stays editable at the limit.
  6. Pasted content over the limit is cut at a block boundary with a notice.
  7. Limits are checked on the server.
  8. Limits are constants labeled proposals.
- **Data:** none.
- **API and events:** server checks on `PATCH /api/pages/[id]`.
- **UI:** size notice.
- **Repo placement:** `packages/core/src/pages/size-limits.ts` (new).
- **Dependencies:** limits as constants (PGS-535)
- **Acceptance:**
  - [ ] Block 20001 is refused.
  - [ ] Paste is cut at a boundary.
  - [ ] Notice at 80 percent.
- **Test plan:** size tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notice translated.

### PGS-671 [ ] Rendering large pages

- **Parent / sub-features:** parent PGS-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** Only blocks near the viewport are rendered.
- **Rules and edge cases:**
  1. Only blocks near the viewport are rendered.
  2. Scroll to a block by id works for unrendered blocks.
  3. Find in page searches all blocks, not only rendered ones.
  4. Scroll position is kept on reload.
  5. Print renders all blocks in chunks.
  6. First paint is within 500 ms for the top 100 blocks on the reference device.
  7. Images load lazily.
  8. Collapsed toggles do not render their children.
- **Data:** none.
- **API and events:** none; client side.
- **UI:** virtual list.
- **Repo placement:** `apps/web/src/components/editor/VirtualBlocks.tsx` (new).
- **Dependencies:** reading modes (04.14)
- **Acceptance:**
  - [ ] Find reaches unrendered blocks.
  - [ ] Scroll to id works.
  - [ ] Print includes all blocks.
- **Test plan:** render tests with a 20000 block fixture.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### PGS-672 [ ] Split suggestion

- **Parent / sub-features:** parent PGS-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** The notice offers Split by headings.
- **Rules and edge cases:**
  1. The notice offers Split by headings.
  2. The action uses the split rules in KNW-631.
  3. The preview lists new page titles.
  4. It never runs without a confirm.
  5. It can be dismissed for 30 days per page.
  6. Suggestions appear only to editors.
  7. The result keeps links through ids.
  8. Undo is available for 24 hours.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/split`.
- **UI:** notice action.
- **Repo placement:** `packages/core/src/pages/split-suggest.ts` (new).
- **Dependencies:** split notes (05.50)
- **Acceptance:**
  - [ ] Confirm required.
  - [ ] Dismiss lasts 30 days.
  - [ ] Undo in 24 hours.
- **Test plan:** suggest tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Titles keep direction.

### PGS-673 [ ] Save and sync of large pages

- **Parent / sub-features:** parent PGS-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** Edits are sent as block changes, not whole pages.
- **Rules and edge cases:**
  1. Edits are sent as block changes, not whole pages.
  2. A change batch is at most 500 blocks.
  3. Larger changes are split into batches in order.
  4. A failed batch retries up to 3 times.
  5. Progress shows after 2 seconds.
  6. Sync conflicts follow the sync surface rules.
  7. Offline edits are stored as block changes.
  8. Memory use on the reference device stays under 300 MB.
- **Data:** none.
- **API and events:** batch route `POST /api/pages/[id]/changes`.
- **UI:** sync progress.
- **Repo placement:** `packages/core/src/pages/change-batches.ts` (new).
- **Dependencies:** sync surface (04.24)
- **Acceptance:**
  - [ ] Batches are ordered.
  - [ ] Retries stop at 3.
  - [ ] Progress after 2 seconds.
- **Test plan:** batch tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages translated.

### PGS-674 [ ] Import of large content

- **Parent / sub-features:** parent PGS-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** Import beyond the page limit splits into linked pages by heading.
- **Rules and edge cases:**
  1. Import beyond the page limit splits into linked pages by heading.
  2. The report lists created pages.
  3. A split never cuts inside a code block or table.
  4. The index page lists parts in order.
  5. Import of over 100 MB is refused.
  6. Progress shows per file.
  7. Failures list the file and reason.
  8. Counts are exact.
- **Data:** none.
- **API and events:** import routes.
- **UI:** import report.
- **Repo placement:** `packages/core/src/pages/import-split.ts` (new).
- **Dependencies:** page import (04.27)
- **Acceptance:**
  - [ ] Code blocks stay whole.
  - [ ] Over 100 MB refused.
  - [ ] Counts exact.
- **Test plan:** import tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report translated.
