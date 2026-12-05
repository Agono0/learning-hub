# 04.32 Tree ordering and drag and drop

How children are ordered and how a drag changes the tree: manual order, sorted folders, drop zones, auto expand, limits on depth, and keyboard moves. PGS-002 owns the tree and PGS-149 mobile gestures. This file owns the ordering rules and drop semantics.

Research: `../research/notion-inventory-02-blocks.md` (sidebar drag), `../research/obsidian-inventory-17-mobile.md` (file explorer sorting), `../research/appflowy-inventory-11-settings.md` (sidebar ordering). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Notes have a parent link and a manual order number. There is no sort mode per parent and no drop semantics documented.

### PGS-430 [ ] Manual order storage

- **Parent / sub-features:** parent PGS-430. Children .1 position, .2 gaps, .3 rebalance.
- **What it does:** Manual order is stored so a move writes one row.
- **Rules and edge cases:**
  1. Each child has a position number with gaps of 1024.
  2. A move between two siblings takes the midpoint of their positions.
  3. When no integer midpoint exists the siblings of that parent are rebalanced in one transaction.
  4. A move to the start uses half of the first position, to the end last plus 1024.
  5. Two concurrent moves to the same gap both succeed and order by position then id.
  6. Positions are never shown to people.
  7. Rebalance never changes the visible order.
  8. Sorted parents (PGS-431) keep the stored manual order for when sort is switched off.
- **Data:** `pages.position` numeric. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/position`; emits `page.moved`.
- **UI:** none.
- **Repo placement:** `packages/core/src/pages/position.ts` (new).
- **Dependencies:** PGS-002.
- **Acceptance:**
  - [ ] A move writes one row.
  - [ ] Rebalance keeps order.
  - [ ] Concurrent moves both succeed.
- **Test plan:** midpoint test; rebalance test; concurrency test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### PGS-431 [ ] Sorted children

- **Parent / sub-features:** parent PGS-430. Children .1 modes, .2 per parent, .3 override.
- **What it does:** A parent can sort its children automatically.
- **Rules and edge cases:**
  1. Modes are manual, title A to Z, title Z to A, created newest, created oldest, and updated newest.
  2. The mode is stored per parent page and per space root.
  3. Title sort is case folded and uses the locale collation with numeric parts compared as numbers.
  4. A drag in a sorted parent is refused with a message offering to switch to manual.
  5. Switching to manual keeps the displayed order as the manual order.
  6. Daily and period pages always sort by date and ignore the mode.
  7. The mode shows as a small glyph on the parent.
  8. The sort is applied on the client from loaded children and on the server for paging.
- **Data:** `pages.child_sort` enum. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/child-sort`.
- **UI:** a sort menu on a parent.
- **Repo placement:** `packages/core/src/pages/child-sort.ts` (new).
- **Dependencies:** PGS-430.
- **Acceptance:**
  - [ ] Numeric parts sort as numbers.
  - [ ] Switch to manual keeps the order.
  - [ ] Daily pages ignore the mode.
- **Test plan:** collation fixtures; switch test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic collation follows the locale rules; Arabic Indic digits compare as numbers.

### PGS-432 [ ] Drop zones and drop result

- **Parent / sub-features:** parent PGS-430. Children .1 before, .2 inside, .3 after.
- **What it does:** A drag shows where the page will land.
- **Rules and edge cases:**
  1. A row has three drop zones: top quarter for before, middle half for inside, bottom quarter for after.
  2. A line shows before and after, and a highlighted row shows inside.
  3. Dropping inside makes the page the last child of the target.
  4. A page cannot be dropped inside itself or its descendants, and the cursor shows not allowed.
  5. Dropping onto a collapsed row after hovering 700 ms expands it first.
  6. Releasing outside the tree cancels the move.
  7. Drop on a locked target is refused and says why.
  8. Every drop is undoable by the toast for 10 seconds.
- **Data:** none.
- **API and events:** `PATCH /api/pages/[id]/move`; emits `page.moved`.
- **UI:** drop lines and highlights.
- **Repo placement:** `apps/web/src/components/sidebar/TreeDnd.tsx` (new).
- **Dependencies:** PGS-430.
- **Acceptance:**
  - [ ] No drop into descendants.
  - [ ] Hover expands after 700 ms.
  - [ ] Undo lasts 10 seconds.
- **Test plan:** zone test; descendant test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Drop lines run in the row direction and indent on the leading side.

### PGS-433 [ ] Depth and width limits

- **Parent / sub-features:** parent PGS-430. Children .1 depth, .2 children, .3 warning.
- **What it does:** Limits keep the tree usable.
- **Rules and edge cases:**
  1. Depth is limited to 12 levels; a move that would exceed it is refused with the limit stated.
  2. A parent holds up to 5000 direct children; the 5001st create is refused.
  3. A warning shows at 80 percent of each limit.
  4. A subtree move is refused if the deepest descendant would exceed depth 12 after the move.
  5. Limits are constants with tests.
  6. The tree shows a count of hidden children beyond the first 200 with a Show more action.
  7. The depth of a page shows in the page info panel.
  8. Imports respect the same limits and report refusals.
- **Data:** none.
- **API and events:** errors from move and create routes.
- **UI:** messages.
- **Repo placement:** `packages/core/src/pages/tree-limits.ts` (new).
- **Dependencies:** PGS-430.
- **Acceptance:**
  - [ ] Depth 12 is the limit.
  - [ ] Subtree depth is checked.
  - [ ] Show more appears after 200.
- **Test plan:** limit tests.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated.

### PGS-434 [ ] Keyboard moves

- **Parent / sub-features:** parent PGS-430. Children .1 move, .2 indent, .3 announce.
- **What it does:** Every drag result can be done with keys.
- **Rules and edge cases:**
  1. Alt with up or down moves the focused page among siblings.
  2. Alt with the inward arrow nests it under the previous sibling, and the outward arrow lifts it to after its parent.
  3. Each move announces the new parent name and position as a sentence.
  4. A move refused by a rule announces the reason.
  5. A move is one undo step.
  6. Keyboard moves work in sorted parents only after switching to manual, with the prompt.
  7. Move keys are in the shortcut map and can be rebound.
  8. Multi selection moves the group as a block.
- **Data:** none.
- **API and events:** same as drop.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/sidebar/useTreeMoveKeys.ts` (new).
- **Dependencies:** PGS-430, PGS-300.
- **Acceptance:**
  - [ ] Moves announce parent and position.
  - [ ] Undo is one step.
  - [ ] Group moves keep order.
- **Test plan:** key test; announcement test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Inward and outward arrows swap in RTL.

### PGS-435 [ ] Tree rendering for large workspaces

- **Parent / sub-features:** parent PGS-430. Children .1 virtual, .2 lazy, .3 expand state.
- **What it does:** The tree stays fast with many pages.
- **Rules and edge cases:**
  1. Rows are virtualized so only visible rows and a buffer of 20 render.
  2. Children load when a parent is first expanded, in pages of 200.
  3. Expanded state is stored per person per workspace and capped at 2000 stored ids.
  4. Opening the active page expands its ancestors and scrolls it into view.
  5. Collapse all and expand to level N actions exist for N from 1 to 3.
  6. A tree of 20000 pages renders the first screen in under 300 ms on the reference device.
  7. The loading state of a parent shows a placeholder row, not a spinner that shifts rows.
  8. Row height is fixed per density setting so scroll math is exact.
- **Data:** `tree_state(user_id, workspace_id, expanded_ids)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/children?cursor=`.
- **UI:** virtual rows.
- **Repo placement:** `apps/web/src/components/sidebar/VirtualTree.tsx` (new).
- **Dependencies:** PGS-430.
- **Acceptance:**
  - [ ] First screen under 300 ms.
  - [ ] Ancestors expand for the active page.
  - [ ] Rows have fixed height.
- **Test plan:** render budget test; expand test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Indentation uses logical padding.
