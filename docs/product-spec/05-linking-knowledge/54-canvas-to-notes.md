# 05.54 Canvas cards to notes

Turning text cards on a canvas into real notes and back.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Canvas cards are free text; conversion is not specified.

### KNW-670 [ ] Convert a card

- **Parent / sub-features:** parent KNW-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** A text card can become a note.
- **Rules and edge cases:**
  1. A text card can become a note.
  2. Title is the first line cut at 80 characters.
  3. The card becomes a link card to the new note.
  4. Edges of the card stay.
  5. Needs edit rights on the board and create rights in the space.
  6. Empty cards are refused.
  7. Cards over 20000 characters are refused.
  8. Conversion is one undo step.
- **Data:** none.
- **API and events:** `POST /api/canvases/[id]/cards/[nodeId]/convert`.
- **UI:** card menu action.
- **Repo placement:** `packages/core/src/knowledge/card-convert.ts` (new).
- **Dependencies:** canvas nodes (05.02)
- **Acceptance:**
  - [ ] Empty card is refused.
  - [ ] Edges stay.
  - [ ] One undo.
- **Test plan:** convert tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Title keeps card direction.

### KNW-671 [ ] Bulk convert

- **Parent / sub-features:** parent KNW-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** Up to 50 selected cards can be converted at once.
- **Rules and edge cases:**
  1. Up to 50 selected cards can be converted at once.
  2. A preview lists titles and duplicate titles.
  3. Duplicates get numeric suffixes.
  4. Failures are listed and others proceed.
  5. The run is atomic per card, not for the batch.
  6. Progress is shown.
  7. Cards already linked are skipped.
  8. Result counts are exact.
- **Data:** none.
- **API and events:** `POST /api/canvases/[id]/cards/convert`.
- **UI:** preview dialog.
- **Repo placement:** `packages/core/src/knowledge/card-convert-bulk.ts` (new).
- **Dependencies:** bulk actions (04.31)
- **Acceptance:**
  - [ ] 51 cards are refused.
  - [ ] Linked cards skipped.
  - [ ] Counts exact.
- **Test plan:** bulk tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog mirrors.

### KNW-672 [ ] Inline note from a link card

- **Parent / sub-features:** parent KNW-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** A link card can expand to show the note text read only.
- **Rules and edge cases:**
  1. A link card can expand to show the note text read only.
  2. Expansion shows up to 300 characters.
  3. Expanded size is stored per card.
  4. Private notes show a lock.
  5. Editing happens in the note, not on the card.
  6. Collapse restores the small size.
  7. Expanded cards update on note changes within 5 seconds.
  8. Offline shows the cached text.
- **Data:** `canvas_nodes.expanded`. New migration, number assigned at implementation.
- **API and events:** `GET /api/notes/[id]/preview`.
- **UI:** expand toggle.
- **Repo placement:** `apps/web/src/components/canvas/LinkCard.tsx` (new).
- **Dependencies:** link hover previews (05.44)
- **Acceptance:**
  - [ ] Private shows lock.
  - [ ] Update within 5 seconds.
  - [ ] Offline uses cache.
- **Test plan:** card tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Card text keeps direction.

### KNW-673 [ ] Convert back to a card

- **Parent / sub-features:** parent KNW-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** A link card can be turned back into a text card with a copy of the note text.
- **Rules and edge cases:**
  1. A link card can be turned back into a text card with a copy of the note text.
  2. The note is unchanged.
  3. Text over 20000 characters is cut with a notice.
  4. Edges stay.
  5. Needs read access to the note.
  6. Private notes cannot be copied by people without access.
  7. Conversion is one undo step.
  8. The card records the source note id.
- **Data:** none.
- **API and events:** `POST /api/canvases/[id]/cards/[nodeId]/detach`.
- **UI:** card menu action.
- **Repo placement:** `packages/core/src/knowledge/card-detach.ts` (new).
- **Dependencies:** canvas nodes (05.02)
- **Acceptance:**
  - [ ] Cut shows a notice.
  - [ ] Note unchanged.
  - [ ] Needs read access.
- **Test plan:** detach tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Text keeps direction.

### KNW-674 [ ] Limits and history

- **Parent / sub-features:** parent KNW-670. Children .1 rules, .2 states, .3 errors.
- **What it does:** A board may hold up to 500 link cards.
- **Rules and edge cases:**
  1. A board may hold up to 500 link cards.
  2. Conversion is recorded in board history.
  3. Created notes record the board they came from.
  4. Created notes inherit the board space.
  5. Deleting the board never deletes created notes.
  6. Rate limit is 200 conversions per hour.
  7. Errors name the cause.
  8. Limits are labeled proposals.
- **Data:** `notes.created_from_canvas`. New migration, number assigned at implementation.
- **API and events:** same routes.
- **UI:** history entry.
- **Repo placement:** `packages/core/src/knowledge/card-limits.ts` (new).
- **Dependencies:** board history (05.11)
- **Acceptance:**
  - [ ] 501st link card is refused.
  - [ ] Notes survive board delete.
  - [ ] Rate limit holds.
- **Test plan:** limit tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages translated.
