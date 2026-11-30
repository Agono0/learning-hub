# 05.89 State and error detail for board images, board storage, board history and board to page links

Per state and per error detail that deepens KNW-223, KNW-224, KNW-225 and KNW-226. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/obsidian-inventory-02-canvas.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-223 to 226 give the main rules; image limits, ownership on delete, snapshot timing and card states are not written out.

### KNW-1050 [ ] Image size, paste and drop

- **Parent / sub-features:** deepens KNW-223. Children .1 rules, .2 states, .3 errors.
- **What it does:** An imported image keeps its pixel size as initial node size, capped to the visible board area, per KNW-223 rule 1.
- **Rules and edge cases:**
  1. An imported image keeps its pixel size as initial node size, capped to the visible board area, per KNW-223 rule 1.
  2. The original size is kept in the node data.
  3. A pasted image becomes a node at the pointer position, per rule 4.
  4. A dropped file becomes a node at the drop point and is selected afterwards.
  5. Paste with no pointer position uses the view centre.
  6. A file over the asset limit is refused before upload with the limit and size, per rule 6.
  7. A refusal leaves the board unchanged.
  8. An unsupported file type is refused with the accepted types listed.
- **Data:** none new.
- **API and events:** POST upload board image.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` board view (new).
- **Dependencies:** KNW-223
- **Acceptance:**
  - [ ] Size capped.
  - [ ] Drop position.
  - [ ] Oversize refused.
- **Test plan:** image import tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/synthesis-whiteboards-zero-credit.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1051 [ ] SVG, animation and decode limit

- **Parent / sub-features:** deepens KNW-223. Children .1 rules, .2 states, .3 errors.
- **What it does:** An SVG imports as an image by default, per KNW-223 rule 2.
- **Rules and edge cases:**
  1. An SVG imports as an image by default, per KNW-223 rule 2.
  2. Convert to shapes is offered with a warning that the result is approximate.
  3. A converted SVG groups into one group node, per rule 3.
  4. A conversion over 500 shapes is refused with the count.
  5. An animated image imports as a static first frame with a play control and a note, per rule 5.
  6. An image over the decode limit is downscaled with a note visible in the inspector, per rule 7.
  7. An SVG with script content is imported with scripts removed and a note.
  8. A corrupt image becomes a placeholder with its file name.
- **Data:** none new.
- **API and events:** POST upload board image.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` board view (new).
- **Dependencies:** KNW-223
- **Acceptance:**
  - [ ] 500 shape cap.
  - [ ] Animated static.
  - [ ] Scripts stripped.
- **Test plan:** svg and decode tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/synthesis-whiteboards-zero-credit.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1052 [ ] Board storage and naming

- **Parent / sub-features:** deepens KNW-224. Children .1 rules, .2 states, .3 errors.
- **What it does:** A board stores nodes and edges as JSON in canvases and images as asset references, per KNW-224 rule 1.
- **Rules and edge cases:**
  1. A board stores nodes and edges as JSON in canvases and images as asset references, per KNW-224 rule 1.
  2. A board row never grows with image bytes.
  3. A board name is required and capped at 120 characters, per rule 2.
  4. A duplicate name in a folder is allowed with a hint.
  5. A name of only whitespace is refused.
  6. Arabic names keep their direction and count characters, not bytes.
  7. A board moved to another folder keeps its id and links, per rule 7.
  8. A page link points at the id, never the name.
- **Data:** none new.
- **API and events:** POST and PATCH board.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-224
- **Acceptance:**
  - [ ] No bytes in row.
  - [ ] Name limit.
  - [ ] Move keeps id.
- **Test plan:** board storage tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/synthesis-whiteboards-zero-credit.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1053 [ ] Ownership, delete and duplicate

- **Parent / sub-features:** deepens KNW-224. Children .1 rules, .2 states, .3 errors.
- **What it does:** A board can be owned by a page or stand alone, per KNW-224 rule 3.
- **Rules and edge cases:**
  1. A board can be owned by a page or stand alone, per KNW-224 rule 3.
  2. The board stores its page and the page stores the board id.
  3. Deleting the owning page leaves the board with a page removed property, per rule 4.
  4. Deleting a board leaves a removed board block that offers to create a new one, per rule 5.
  5. Restoring a deleted board from trash reconnects the embedding block.
  6. Duplicating a board copies nodes and edges and shares assets by reference, per rule 6.
  7. Deleting the original keeps shared assets while a duplicate uses them.
  8. A duplicate name gets a copy suffix.
- **Data:** none new.
- **API and events:** POST duplicate board.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-224
- **Acceptance:**
  - [ ] Page removed property.
  - [ ] Removed block offered.
  - [ ] Assets shared.
- **Test plan:** ownership and duplicate tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/synthesis-whiteboards-zero-credit.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1054 [ ] Snapshots and retention

- **Parent / sub-features:** deepens KNW-225. Children .1 rules, .2 states, .3 errors.
- **What it does:** A snapshot is taken on a save that adds or removes a node or changes an edge, no more than once per minute, per KNW-225 rule 1.
- **Rules and edge cases:**
  1. A snapshot is taken on a save that adds or removes a node or changes an edge, no more than once per minute, per KNW-225 rule 1.
  2. A drag alone makes no snapshot.
  3. A snapshot stores the document, a label with node and edge counts and the actor, per rule 2.
  4. A snapshot is never edited after writing.
  5. History is kept for 90 days or the last 50 snapshots, whichever is larger, per rule 4.
  6. The board menu states both limits.
  7. The limits are labeled proposals.
  8. A snapshot write failure does not block the save and is logged.
- **Data:** none new.
- **API and events:** GET board history.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-225
- **Acceptance:**
  - [ ] Once per minute.
  - [ ] Immutable snapshot.
  - [ ] Retention stated.
- **Test plan:** snapshot tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/synthesis-whiteboards-zero-credit.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1055 [ ] Preview and restore

- **Parent / sub-features:** deepens KNW-225. Children .1 rules, .2 states, .3 errors.
- **What it does:** A restore shows a read only preview with counts and time before it applies, per KNW-225 rule 5.
- **Rules and edge cases:**
  1. A restore shows a read only preview with counts and time before it applies, per KNW-225 rule 5.
  2. Restore writes a new snapshot naming the source version, per rule 3.
  3. Restore by a non author with edit access is allowed and names them, per rule 6.
  4. Restore without edit access is refused.
  5. A removed image asset shows a placeholder in the restored board, per rule 7.
  6. The preview lists how many placeholders will appear.
  7. A restore that fails leaves the board unchanged.
  8. Cancel at the preview changes nothing.
- **Data:** none new.
- **API and events:** POST restore board version.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-225
- **Acceptance:**
  - [ ] Preview first.
  - [ ] History moves forward.
  - [ ] Placeholder for removed image.
- **Test plan:** restore tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/synthesis-whiteboards-zero-credit.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1056 [ ] Page cards and backlinks

- **Parent / sub-features:** deepens KNW-226. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page card stores the page id and the page backlinks panel lists the board with name and node position, per KNW-226 rule 1.
- **Rules and edge cases:**
  1. A page card stores the page id and the page backlinks panel lists the board with name and node position, per KNW-226 rule 1.
  2. A page embedding a board stores the board id and the board reference list shows the page, per rule 2.
  3. A board link counts in page in-degree and the report labels the source as a board, per rule 3.
  4. A card to a page the viewer cannot read shows a locked state without a title.
  5. A card is not a transclusion and says so in its menu, per rule 6.
  6. The card shows a preview, not live content.
  7. The preview text is cut at a labeled proposal of 280 characters.
  8. Two cards to one page count once in in-degree.
- **Data:** none new.
- **API and events:** GET page backlinks.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-226
- **Acceptance:**
  - [ ] Backlink lists board.
  - [ ] In-degree counts once.
  - [ ] Not transclusion.
- **Test plan:** card and backlink tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/synthesis-whiteboards-zero-credit.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1057 [ ] Rename, delete and shared document

- **Parent / sub-features:** deepens KNW-226. Children .1 rules, .2 states, .3 errors.
- **What it does:** Deleting a page leaves the card with a removed page state and a create new page action, per KNW-226 rule 4.
- **Rules and edge cases:**
  1. Deleting a page leaves the card with a removed page state and a create new page action, per KNW-226 rule 4.
  2. The card keeps its position and size.
  3. Renaming a page updates the card title, per rule 5.
  4. A custom label stays and the title shows in the tooltip.
  5. A board embedded and opened alone shows the same document, per rule 7.
  6. An edit in one place appears in the other within a second, a labeled proposal.
  7. A conflicting edit in both places merges by the board sync rules and shows no error.
  8. Offline edits in the embed sync on reconnect.
- **Data:** none new.
- **API and events:** none; card state.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-226
- **Acceptance:**
  - [ ] Removed state action.
  - [ ] Custom label kept.
  - [ ] Embed shows same doc.
- **Test plan:** rename and embed tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/synthesis-whiteboards-zero-credit.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
