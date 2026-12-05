# 09.73 Sketches on shared cards

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (noteBullets with `cardId`) and COL-460 to COL-465 (attachment collaboration). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member draws a simple sketch on a card. Sketches are stored as strokes, not as images, so they stay small.

### COL-760 Drawing a sketch

- **Parent / sub-features:** parent COL-460, children COL-760.1 to COL-760.2
- **What it does:** A member draws on a card with pen and eraser.
- **Rules and edge cases:**
  1. A sketch holds strokes with points, color index and width.
  2. A card holds at most 5 sketches (proposal) and a sketch at most 5,000 points (proposal).
  3. Palette is 8 fixed colors with enough contrast on light and dark themes.
  4. Only members with edit access can draw.
  5. Drawing works with touch, pen and mouse.
  6. A test asserts the point and sketch caps.
- **Data:** stroke JSON per sketch; new migration, number assigned at implementation.
- **API and events:** `POST /api/cards/:id/sketches`; event `sketch.created`.
- **UI:** a canvas with pen, eraser and undo.
- **Repo placement:** `packages/core/src/sketch/model.ts` (new).
- **Dependencies:** COL-460
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Edit access needed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sketch exists.
- **Arabic and RTL:** The canvas does not mirror drawings in RTL.

### COL-761 Two people drawing

- **Parent / sub-features:** parent COL-760, children COL-761.1 to COL-761.2
- **What it does:** States concurrent drawing.
- **Rules and edge cases:**
  1. Strokes are added, never edited; two members add strokes in any order.
  2. Stroke order is by server time.
  3. Erasing removes whole strokes by id.
  4. Erasing a stroke a peer is erasing is idempotent.
  5. One member's undo only affects their own last stroke.
  6. A test asserts the own-stroke undo.
- **Data:** none.
- **API and events:** none.
- **UI:** author colors off by default.
- **Repo placement:** `packages/core/src/sketch/merge.ts` (new).
- **Dependencies:** COL-760, HIS-034
- **Acceptance:**
  - [ ] Add-only strokes.
  - [ ] Undo is per member.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sketch merge exists.
- **Arabic and RTL:** None.

### COL-762 Showing a sketch

- **Parent / sub-features:** parent COL-760, children COL-762.1 to COL-762.2
- **What it does:** States display and export.
- **Rules and edge cases:**
  1. A sketch renders on the card as vector at any size.
  2. An export to image uses the same renderer and a white background.
  3. Text alternative is required to publish a sketch on a shared deck (COL-574 style).
  4. Without it the sketch shows a missing description mark.
  5. Sketches hide in study mode when the member turns them off.
  6. A test asserts the alt text rule.
- **Data:** an `alt_text` field.
- **API and events:** none.
- **UI:** an alt text field.
- **Repo placement:** `packages/core/src/sketch/render.ts` (new).
- **Dependencies:** COL-760, COL-574
- **Acceptance:**
  - [ ] Vector render.
  - [ ] Alt text is asked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sketch rendering exists.
- **Arabic and RTL:** Alt text keeps its direction.

### COL-763 Sketches in shares and copies

- **Parent / sub-features:** parent COL-760, children COL-763.1 to COL-763.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A shared deck link carries sketches as read-only.
  2. A copy carries them as new sketches with no authors.
  3. A bundle carries them (COL-441).
  4. An import of an image file creates an image attachment, not a sketch.
  5. Deleting the card deletes its sketches to trash with it.
  6. A test asserts no authors on copies.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/sketch/portability.ts` (new).
- **Dependencies:** COL-760, COL-441
- **Acceptance:**
  - [ ] Copies drop authors.
  - [ ] Imports make images.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sketch portability exists.
- **Arabic and RTL:** None.

### COL-764 Accessibility and input

- **Parent / sub-features:** parent COL-760, children COL-764.1 to COL-764.2
- **What it does:** States non-pointer use.
- **Rules and edge cases:**
  1. A keyboard mode draws straight lines between points chosen with arrow keys.
  2. Every control has a name for screen readers.
  3. Pressure and tilt are optional.
  4. Palm touch is ignored while a pen is active.
  5. Contrast of the 8 colors is checked against both themes.
  6. A test asserts the contrast check.
- **Data:** none.
- **API and events:** none.
- **UI:** a keyboard drawing mode.
- **Repo placement:** `packages/core/src/sketch/a11y.ts` (new).
- **Dependencies:** COL-760, COL-204
- **Acceptance:**
  - [ ] Keyboard mode exists.
  - [ ] Contrast checked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sketch input rules exist.
- **Arabic and RTL:** Arrow directions follow screen directions, not text direction.

### COL-765 Limits and moderation

- **Parent / sub-features:** parent COL-760, children COL-765.1 to COL-765.2
- **What it does:** States abuse and size limits.
- **Rules and edge cases:**
  1. A sketch over its point cap stops accepting strokes and says so.
  2. Editors can delete any sketch; authors delete theirs.
  3. A report goes through moderation (COL-250).
  4. Sketch bytes count toward the workspace quota (COL-242).
  5. A reported sketch is hidden from non-editors until reviewed.
  6. A test asserts hide on report.
- **Data:** none.
- **API and events:** none.
- **UI:** a report action.
- **Repo placement:** `packages/core/src/sketch/limits.ts` (new).
- **Dependencies:** COL-760, COL-250, COL-242
- **Acceptance:**
  - [ ] Cap message shown.
  - [ ] Reports hide.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sketch limits exist.
- **Arabic and RTL:** The message is Arabic-ready.
