# 05.75 Error and state detail for layers, live presence, board to slide deck and export presets

Per state and per error detail that deepens KNW-147, KNW-148, KNW-149 and KNW-150. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-02-canvas.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-147, 148, 149 and 150 give the main rules; limit, disconnect and refusal states are not written out.

### KNW-910 [ ] Z-order rules

- **Parent / sub-features:** deepens KNW-147. Children .1 rules, .2 states, .3 errors.
- **What it does:** Z-order is a numeric key per node and reordering rewrites only the moved node using fractional keys, per KNW-147 rule 1.
- **Rules and edge cases:**
  1. Z-order is a numeric key per node and reordering rewrites only the moved node using fractional keys, per KNW-147 rule 1.
  2. Highlighter strokes always render below text and the panel states it, per rule 2.
  3. Reordering a frame moves its members as a block keeping relative order, per rule 6.
  4. A paste normalizes z-order so the pasted set keeps its internal order, per rule 7.
  5. Bring to front on the top node does nothing and says so.
  6. A key gap that is too small triggers a rebalance of the board keys in one patch.
  7. Rebalance never changes the visual order.
  8. Z-order actions on a read only board are refused with the locked notice.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/zorder.ts` (new).
- **Dependencies:** KNW-147
- **Acceptance:**
  - [ ] One write per move.
  - [ ] Frame moves as block.
  - [ ] Paste keeps order.
- **Test plan:** zorder tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-911 [ ] Layers panel states

- **Parent / sub-features:** deepens KNW-147. Children .1 rules, .2 states, .3 errors.
- **What it does:** The panel groups nodes by frame with an Ungrouped section, per KNW-147 rule 3.
- **Rules and edge cases:**
  1. The panel groups nodes by frame with an Ungrouped section, per KNW-147 rule 3.
  2. Selecting a row selects the node and scrolls it into view, per rule 4.
  3. A locked node shows a lock marker and cannot be dragged, per rule 5.
  4. A board with no nodes shows an empty panel state.
  5. The panel is windowed above 500 rows.
  6. Drag reorder is also available through keyboard actions.
  7. A deleted node disappears from the panel without refresh.
  8. Row labels are text and not color only.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/LayersPanel.tsx` (new).
- **Dependencies:** KNW-147
- **Acceptance:**
  - [ ] Lock marker shown.
  - [ ] Select scrolls into view.
  - [ ] Windowed over 500.
- **Test plan:** panel tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-912 [ ] Cursor and laser rules

- **Parent / sub-features:** deepens KNW-148. Children .1 rules, .2 states, .3 errors.
- **What it does:** Cursors send at most 20 times per second and interpolate, per KNW-148 rule 1.
- **Rules and edge cases:**
  1. Cursors send at most 20 times per second and interpolate, per KNW-148 rule 1.
  2. A label shows display name and palette color and hides after three seconds idle, per rule 2.
  3. The laser trail fades in 1.2 seconds and is never stored or exported, per rule 3.
  4. A cursor of a disconnected user is removed within two seconds, per rule 6.
  5. Reduced motion disables interpolation and trails, per rule 7.
  6. Cursor positions are board coordinates.
  7. A viewer with no edit rights still shows a cursor.
  8. A channel send failure drops positions without queueing.
- **Data:** none new.
- **API and events:** presence channel.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/presence.ts` (new).
- **Dependencies:** KNW-148
- **Acceptance:**
  - [ ] 20 per second cap.
  - [ ] Laser not stored.
  - [ ] Stale removed in 2 s.
- **Test plan:** cursor tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-913 [ ] Follow mode states

- **Parent / sub-features:** deepens KNW-148. Children .1 rules, .2 states, .3 errors.
- **What it does:** Follow pins the follower viewport to the leader and names the leader, with one stop action, per KNW-148 rule 4.
- **Rules and edge cases:**
  1. Follow pins the follower viewport to the leader and names the leader, with one stop action, per KNW-148 rule 4.
  2. Following never moves the leader viewport and the help says the leader may not see followers, per rule 5.
  3. A leader who disconnects ends following with a notice.
  4. Any manual pan or zoom by the follower stops following.
  5. Follow mode jumps instead of gliding under reduced motion, per rule 7.
  6. A follower cannot follow themselves.
  7. A follower count cap of 50 per leader is a labeled proposal.
  8. Following is not stored.
- **Data:** none new.
- **API and events:** presence channel.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/Follow.tsx` (new).
- **Dependencies:** KNW-148
- **Acceptance:**
  - [ ] Manual pan stops follow.
  - [ ] Leader leaves ends follow.
  - [ ] Reduced motion jumps.
- **Test plan:** follow tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-914 [ ] Deck conversion rules

- **Parent / sub-features:** deepens KNW-149. Children .1 rules, .2 states, .3 errors.
- **What it does:** Only frames become slides and nodes outside frames offer one board overview slide the user can decline, per KNW-149 rule 1.
- **Rules and edge cases:**
  1. Only frames become slides and nodes outside frames offer one board overview slide the user can decline, per KNW-149 rule 1.
  2. Slides render at 1920 by 1080 scaled and centered and other ratios are letterboxed, per rule 2.
  3. A frame over 200 nodes becomes one image with a note, per rule 4.
  4. Slide order follows the presentation order, per rule 5.
  5. The deck is new and never modifies an existing one, per rule 6.
  6. Text stays editable where the format allows and shapes and ink become images, per rule 3.
  7. The report lists image parts.
  8. A cancelled conversion creates no deck.
- **Data:** none new.
- **API and events:** deck create.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/to-deck.ts` (new).
- **Dependencies:** KNW-149
- **Acceptance:**
  - [ ] Letterbox not crop.
  - [ ] Over 200 one image.
  - [ ] New deck only.
- **Test plan:** deck tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-915 [ ] Deck conversion refusals

- **Parent / sub-features:** deepens KNW-149. Children .1 rules, .2 states, .3 errors.
- **What it does:** A board with zero frames is refused naming the fix of grouping content into frames, per KNW-149 rule 7.
- **Rules and edge cases:**
  1. A board with zero frames is refused naming the fix of grouping content into frames, per KNW-149 rule 7.
  2. A frame with no content becomes a blank slide named after the frame.
  3. A failure midway removes the deck created.
  4. A board over 100 frames asks for confirmation with the count.
  5. Frame names become slide titles and empty names become Slide N.
  6. The deck lands in the learning workspace.
  7. Conversion runs as a job with progress.
  8. The report is plain text with counts.
- **Data:** none new.
- **API and events:** deck create.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/to-deck-checks.ts` (new).
- **Dependencies:** KNW-149
- **Acceptance:**
  - [ ] Zero frames refused.
  - [ ] Midway failure cleans up.
  - [ ] 100 frames asks.
- **Test plan:** refusal tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-916 [ ] Preset rules

- **Parent / sub-features:** deepens KNW-150. Children .1 rules, .2 states, .3 errors.
- **What it does:** A preset is a named set of scale, background, margin and crop and built in presets are visible and copyable, per KNW-150 rule 1.
- **Rules and edge cases:**
  1. A preset is a named set of scale, background, margin and crop and built in presets are visible and copyable, per KNW-150 rule 1.
  2. A preset name is required and unique per user with a suggested suffix, per rule 7.
  3. The last used preset is remembered per board and one over the pixel cap is refused with the size, per rule 5.
  4. Content bounds crop trims with a 24 pixel margin and selection crops exactly, per rule 3.
  5. A built in preset cannot be edited, only copied.
  6. Up to 30 personal presets per user.
  7. The 31st is refused with the limit.
  8. Deleting a preset never changes past exports.
- **Data:** none new.
- **API and events:** preset endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/presets.ts` (new).
- **Dependencies:** KNW-150
- **Acceptance:**
  - [ ] Unique name suffix.
  - [ ] Over cap refused.
  - [ ] Built in not editable.
- **Test plan:** preset tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-917 [ ] Print and background rules

- **Parent / sub-features:** deepens KNW-150. Children .1 rules, .2 states, .3 errors.
- **What it does:** The print preset paginates at A4 or Letter by locale with an override, 10 mm margins and a frame label per page, per KNW-150 rule 2.
- **Rules and edge cases:**
  1. The print preset paginates at A4 or Letter by locale with an override, 10 mm margins and a frame label per page, per KNW-150 rule 2.
  2. A transparent background is allowed for PNG and SVG and refused for PDF with an explanation, per rule 4.
  3. Browser print uses the same pagination as the PDF preset, per rule 6.
  4. A page size change re-paginates at once.
  5. A frame larger than a page splits across pages with overlap.
  6. A board with no frames prints with the board name as the label.
  7. Print margins below 5 mm are refused.
  8. The preview matches the exported file.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/print.ts` (new).
- **Dependencies:** KNW-150
- **Acceptance:**
  - [ ] PDF refuses transparent.
  - [ ] Print matches PDF.
  - [ ] Margin floor 5 mm.
- **Test plan:** print tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
