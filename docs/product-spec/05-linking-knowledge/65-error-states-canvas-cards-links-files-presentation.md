# 05.65 Error and state detail for canvas page cards, link nodes, image and file nodes and presentation mode

Per state and per error detail that deepens KNW-062, KNW-063, KNW-064 and KNW-073. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-02-canvas.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-062, 063, 064 and 073 give the main rules; failure and limit states are not written out.

### KNW-810 [ ] Page card states

- **Parent / sub-features:** deepens KNW-062. Children .1 rules, .2 states, .3 errors.
- **What it does:** A card stores page_id and an optional anchor and reads title and excerpt at render, per KNW-062 rule 1.
- **Rules and edge cases:**
  1. A card stores page_id and an optional anchor and reads title and excerpt at render, per KNW-062 rule 1.
  2. A deleted page leaves a page deleted card with a restore action, per rule 2.
  3. An unreadable page renders a locked card with only No access and keeps position and size, per rule 3.
  4. The locked card never leaks the title.
  5. A cross workspace page is refused with a message, per rule 7.
  6. Resize keeps at least two excerpt lines, per rule 4.
  7. A resolve failure shows the last known title with a stale marker.
  8. A restored page returns every card to normal.
- **Data:** none new.
- **API and events:** `POST /api/canvas/[id]/resolve`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/PageCard.tsx` (new).
- **Dependencies:** KNW-062
- **Acceptance:**
  - [ ] Locked card leaks nothing.
  - [ ] Deleted card keeps shape.
  - [ ] Cross workspace refused.
- **Test plan:** card tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-811 [ ] Page card data and drops

- **Parent / sub-features:** deepens KNW-062. Children .1 rules, .2 states, .3 errors.
- **What it does:** The board resolves cards in one batched call, so 200 cards fire one request, per KNW-062 API note.
- **Rules and edge cases:**
  1. The board resolves cards in one batched call, so 200 cards fire one request, per KNW-062 API note.
  2. The call returns only fields the viewer may see.
  3. A row card shows up to five property chips stored per card, per rule 6.
  4. Dropping a card on a text node inserts a mention and does not merge, per rule 5.
  5. An anchor to a deleted heading falls back to the page top with a notice.
  6. The batch is capped at 500 ids; more are chunked.
  7. A failed chunk retries once and then shows stale markers.
  8. Responses are cached for the session and busted on page edit.
- **Data:** none new.
- **API and events:** same endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/resolve.ts` (new).
- **Dependencies:** KNW-062
- **Acceptance:**
  - [ ] 200 cards one request.
  - [ ] Dead anchor falls back.
  - [ ] Chip choice per card.
- **Test plan:** resolve tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-812 [ ] Link preview fetch rules

- **Parent / sub-features:** deepens KNW-063. Children .1 rules, .2 states, .3 errors.
- **What it does:** Opening a board never fetches previews, per KNW-063 rule 1.
- **Rules and edge cases:**
  1. Opening a board never fetches previews, per KNW-063 rule 1.
  2. A fetch happens on add or explicit refresh only.
  3. The fetch has a 5 second timeout and a 1 MB cap, per the API note.
  4. A failure keeps the URL and shows a plain card with the host, per rule 2.
  5. A fetch never blocks saving the node.
  6. Only http and https URLs are fetched, and private network addresses are refused.
  7. Redirects are followed up to 3 times.
  8. Fetch emits canvas.preview.fetched once.
- **Data:** none new.
- **API and events:** `POST /api/canvas/[id]/preview`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/preview-fetch.ts` (new).
- **Dependencies:** KNW-063
- **Acceptance:**
  - [ ] Open fetches nothing.
  - [ ] Private address refused.
  - [ ] Failure keeps URL.
- **Test plan:** fetch tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-813 [ ] Link node states and cache

- **Parent / sub-features:** deepens KNW-063. Children .1 rules, .2 states, .3 errors.
- **What it does:** States are no preview, fetching, fetched, failed and blocked by policy, per KNW-063 UI.
- **Rules and edge cases:**
  1. States are no preview, fetching, fetched, failed and blocked by policy, per KNW-063 UI.
  2. An http URL shows a warning chip and is never auto opened, per rule 4.
  3. An internal lh page link becomes a page card, per rule 5.
  4. Preview images over 512 KB are downscaled and the original URL is kept, per rule 3.
  5. The first click per session confirms before opening.
  6. Cache entries with no node are removed after seven days, per rule 6.
  7. A blocked state names the policy that blocked.
  8. Refresh while fetching is ignored.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/LinkNode.tsx` (new).
- **Dependencies:** KNW-063
- **Acceptance:**
  - [ ] Internal link becomes card.
  - [ ] Image downscaled.
  - [ ] Orphan cache removed at 7 days.
- **Test plan:** link tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-814 [ ] Image upload rules

- **Parent / sub-features:** deepens KNW-064. Children .1 rules, .2 states, .3 errors.
- **What it does:** An image over 8 MB is refused with the size in the message, per KNW-064 rule 2.
- **Rules and edge cases:**
  1. An image over 8 MB is refused with the size in the message, per KNW-064 rule 2.
  2. Accepted formats are PNG, JPEG, WebP, GIF and SVG.
  3. SVG is sanitized of scripts and external references before storage.
  4. Ratio is kept on resize and a stretched image shows a ratio unlocked chip, per rule 1.
  5. A content type that does not match the bytes is refused.
  6. A failed upload shows a retry and keeps the node placeholder.
  7. Paste, drop and picker all use the same path.
  8. Upload emits asset.created once.
- **Data:** none new.
- **API and events:** `POST /api/assets`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/image-upload.ts` (new).
- **Dependencies:** KNW-064
- **Acceptance:**
  - [ ] 8 MB refused.
  - [ ] SVG sanitized.
  - [ ] Mismatch refused.
- **Test plan:** upload tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-815 [ ] Image and file node states

- **Parent / sub-features:** deepens KNW-064. Children .1 rules, .2 states, .3 errors.
- **What it does:** Animated GIFs play only when selected or in presentation mode, per KNW-064 rule 3.
- **Rules and edge cases:**
  1. Animated GIFs play only when selected or in presentation mode, per KNW-064 rule 3.
  2. A missing asset shows a broken state with the file name and a remove action and the board still saves, per rule 4.
  3. Alt text is required in the editor with a warning on save and no hard block, per rule 5.
  4. Copy to another board reuses the asset id, per rule 6.
  5. Deleting the last reference keeps bytes until trash retention ends, per rule 7.
  6. A file node shows icon, name and size.
  7. Alt text is used by screen readers and export.
  8. A broken file node can be replaced by uploading again.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/ImageNode.tsx` (new).
- **Dependencies:** KNW-064
- **Acceptance:**
  - [ ] Missing asset board saves.
  - [ ] Copy reuses asset.
  - [ ] Undo restores image.
- **Test plan:** node tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-816 [ ] Presentation entry and frames

- **Parent / sub-features:** deepens KNW-073. Children .1 rules, .2 states, .3 errors.
- **What it does:** Entering asks which frames to include when more than one exists and remembers per board, per KNW-073 rule 1.
- **Rules and edge cases:**
  1. Entering asks which frames to include when more than one exists and remembers per board, per KNW-073 rule 1.
  2. Zero frames presents the whole board as one slide and zero nodes shows nothing to present, per rule 6.
  3. Order is spatial or explicit per the board setting.
  4. Frames deleted since last time are dropped from the saved choice.
  5. Entering needs read access only.
  6. The saved choice is a board field and not per user.
  7. Entering from a read only share works.
  8. Entry restores nothing until exit.
- **Data:** none new.
- **API and events:** board patch.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/PresentEntry.tsx` (new).
- **Dependencies:** KNW-073
- **Acceptance:**
  - [ ] Choice remembered.
  - [ ] Zero frames one slide.
  - [ ] Deleted frames dropped.
- **Test plan:** entry tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-817 [ ] Presentation playback rules

- **Parent / sub-features:** deepens KNW-073. Children .1 rules, .2 states, .3 errors.
- **What it does:** Slides fit with padding and never crop, scaling down to 40 percent then scrolling, per KNW-073 rule 2.
- **Rules and edge cases:**
  1. Slides fit with padding and never crop, scaling down to 40 percent then scrolling, per KNW-073 rule 2.
  2. Arrow keys, space and page keys move and Escape exits restoring the exact view, per rule 3.
  3. Animations are off by default and a 200 ms fade when on, forced off by reduced motion, per rule 4.
  4. No editing affordances, comments or inspector show, per rule 5.
  5. The presenter view shows the next slide and a timer and is optional, per rule 7.
  6. The last slide shows an end marker and Next does nothing more.
  7. A slide count shows as n of m.
  8. Leaving the tab pauses the timer.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/Presenter.tsx` (new).
- **Dependencies:** KNW-073
- **Acceptance:**
  - [ ] Escape restores view.
  - [ ] Reduced motion no fade.
  - [ ] No edit affordances.
- **Test plan:** playback tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
