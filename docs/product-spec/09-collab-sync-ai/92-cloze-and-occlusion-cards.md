# 09.92 Cloze and image occlusion cards in a shared deck

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (noteBullets with `cardId`) and COL-760 to COL-765 (sketches on cards). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A cloze hides words in text; an occlusion hides regions of an image. Both are one card with several hidden parts.

### COL-950 Cloze deletions

- **Parent / sub-features:** parent COL-163, children COL-950.1 to COL-950.2
- **What it does:** A card text can hide parts for recall.
- **Rules and edge cases:**
  1. A hidden part is marked with an id in the source text.
  2. A card with N hidden parts yields N review items that share the card text.
  3. A card holds at most 20 hidden parts (proposal).
  4. Parts with the same id are hidden together.
  5. Editing text keeps part ids unless the marked text is deleted.
  6. A test asserts that N parts yield N review items.
- **Data:** part marks in card content; new migration, number assigned at implementation if review items are stored.
- **API and events:** none.
- **UI:** a hide action in the editor.
- **Repo placement:** `packages/core/src/cloze/model.ts` (new).
- **Dependencies:** COL-163
- **Acceptance:**
  - [ ] N parts give N items.
  - [ ] Cap is 20.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cloze exists.
- **Arabic and RTL:** Hidden spans work inside mixed direction text.

### COL-951 Editing a cloze together

- **Parent / sub-features:** parent COL-950, children COL-951.1 to COL-951.2
- **What it does:** States concurrent edits.
- **Rules and edge cases:**
  1. Two members hiding different parts of one card both succeed.
  2. Two members hiding the same words create one part, the earlier server time keeps the id.
  3. Removing a hide by one member while another edits the hidden text keeps the text and removes the mark.
  4. A part whose text is deleted is removed and its review state is dropped, with a count shown to editors.
  5. Part ids are never reused on one card.
  6. A test asserts that ids are never reused.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/cloze/merge.ts` (new).
- **Dependencies:** COL-950, COL-012
- **Acceptance:**
  - [ ] Both hides succeed.
  - [ ] Ids never reused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cloze merge exists.
- **Arabic and RTL:** None.

### COL-952 Member schedules for parts

- **Parent / sub-features:** parent COL-950, children COL-952.1 to COL-952.2
- **What it does:** States per member state per part.
- **Rules and edge cases:**
  1. Each part has its own schedule per member.
  2. A new part starts as new for every member.
  3. A removed part drops its schedules.
  4. An edit to the card text that keeps the part keeps the schedules (HIS-530).
  5. Totals count parts, not cards, and say so.
  6. A test asserts that totals count parts.
- **Data:** none.
- **API and events:** none.
- **UI:** a parts note in totals.
- **Repo placement:** `packages/core/src/cloze/schedule.ts` (new).
- **Dependencies:** COL-950, HIS-530
- **Acceptance:**
  - [ ] Per part schedules.
  - [ ] Totals say parts.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No part schedule exists.
- **Arabic and RTL:** Counts use Western digits.

### COL-953 Image occlusion

- **Parent / sub-features:** parent COL-950, children COL-953.1 to COL-953.2
- **What it does:** Hides rectangles on an image.
- **Rules and edge cases:**
  1. A mask is a rectangle in image coordinates stored as fractions of width and height.
  2. A card holds at most 30 masks (proposal).
  3. Masks survive resizing of the image display.
  4. A replaced image keeps masks and shows a check prompt to editors.
  5. Each mask is a part for scheduling (COL-952).
  6. A test asserts that masks use fractions.
- **Data:** mask rows in card content.
- **API and events:** none.
- **UI:** a mask drawing tool.
- **Repo placement:** `packages/core/src/cloze/occlusion.ts` (new).
- **Dependencies:** COL-950, COL-460
- **Acceptance:**
  - [ ] Fractions stored.
  - [ ] Cap is 30.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No occlusion exists.
- **Arabic and RTL:** Masks do not mirror when the interface mirrors; image content is not flipped.

### COL-954 Accessibility of hidden parts

- **Parent / sub-features:** parent COL-950, children COL-954.1 to COL-954.2
- **What it does:** States reader support.
- **Rules and edge cases:**
  1. Hidden parts are announced as hidden with their order number.
  2. An alternative text for each mask is required before publishing the card to a shared deck.
  3. Reveal works by keyboard and touch.
  4. Color is not the only marker of a hidden part.
  5. Reduced motion removes reveal animation (COL-203).
  6. A test asserts that masks need alt text.
- **Data:** an alt text per mask.
- **API and events:** none.
- **UI:** an alt field.
- **Repo placement:** `packages/core/src/cloze/a11y.ts` (new).
- **Dependencies:** COL-950, COL-203
- **Acceptance:**
  - [ ] Alt required.
  - [ ] Keyboard reveal.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cloze accessibility exists.
- **Arabic and RTL:** Alt text keeps its language.

### COL-955 Export and copies

- **Parent / sub-features:** parent COL-950, children COL-955.1 to COL-955.2
- **What it does:** States portability.
- **Rules and edge cases:**
  1. Export writes hidden parts with a clear marker syntax and masks as fractions.
  2. A copy of a deck keeps parts and drops schedules.
  3. Import of cloze markers from files creates parts after a preview.
  4. A part inside a formula is refused (COL-933).
  5. Imports over the cap are refused with the numbers.
  6. A test asserts the marker round trip.
- **Data:** none.
- **API and events:** none.
- **UI:** an import preview.
- **Repo placement:** `packages/core/src/cloze/portability.ts` (new).
- **Dependencies:** COL-950, COL-933
- **Acceptance:**
  - [ ] Round trip.
  - [ ] Cap enforced.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cloze export exists.
- **Arabic and RTL:** Markers keep text direction.
