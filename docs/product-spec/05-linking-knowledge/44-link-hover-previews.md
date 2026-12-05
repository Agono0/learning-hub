# 05.44 Link hover previews

**Status:** reachable - `apps/web/src/lib/preview-cache.ts` exists and the import graph reaches it; `packages/core/tests/link-preview.test.ts` imports it; not driven in a browser.

Preview cards when hovering or long pressing a link to a note.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The preview content, timing, settings and cache rules exist as pure modules with tests. The hover
  card component itself does not exist yet.

### KNW-570 [ ] Preview content

- **Parent / sub-features:** parent KNW-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** A preview shows title, first 300 characters and up to 3 tags.
- **Rules and edge cases:**
  1. A preview shows title, first 300 characters and up to 3 tags.
  2. Images in the preview are limited to one thumbnail.
  3. Previews never show content the person cannot read.
  4. Unreadable targets show a locked note without a title.
  5. Missing targets show the missing note state.
  6. Preview text is plain text.
  7. The card is at most 360 pixels wide.
  8. Previews load from a cache first.
- **Data:** none.
- **API and events:** `GET /api/notes/[id]/preview`.
- **UI:** Hover card of at most 360 pixels.
- **Repo placement:** `apps/web/src/components/knowledge/LinkPreview.tsx` (new).
- **Dependencies:** wiki link syntax (05.14), links and sharing rules (05.27)
- **Acceptance:**
  - [ ] A locked target shows no title.
  - [ ] A missing target shows the missing state.
  - [ ] Preview text is plain with 300 characters at most.
- **Test plan:** preview tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1 to 7 in `packages/core/src/knowledge/link-preview.ts` (`pagePreview`, `plainPreviewText`, `takeCharacters`) and `GET /api/pages/[id]/preview?workspaceId=` (the page projection: title, plain excerpt, up to 3 tags). A locked page answers `state: locked` with no title and no text, a missing or trashed page answers `state: missing`. Rule 8 is a client rule and the cache is `apps/web/src/lib/preview-cache.ts`. [ ] the card component and its one thumbnail rule (rule 2) are not built. The route is `/api/pages/[id]/preview`, not `/api/notes/[id]/preview`.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-571 [ ] Preview timing

- **Parent / sub-features:** parent KNW-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** Hover opens after 400 ms.
- **Rules and edge cases:**
  1. Hover opens after 400 ms.
  2. Moving away closes after 200 ms.
  3. Touch uses long press.
  4. Only one preview is open at a time.
  5. Keyboard focus opens it with a shortcut.
  6. Escape closes it.
  7. Previews are off while dragging.
  8. Reduced motion removes fades.
- **Data:** none.
- **API and events:** none, client timing only.
- **UI:** Delay settings in the preview card behavior.
- **Repo placement:** `apps/web/src/lib/preview-timing.ts` (new).
- **Dependencies:** KNW-570
- **Acceptance:**
  - [ ] Hover delay is 400 ms by default.
  - [ ] Only one card is open at a time.
  - [ ] Reduced motion removes the fade.
- **Test plan:** timing tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] every timing rule in `apps/web/src/lib/preview-timing.ts` (`PreviewTiming`): 400 ms open, 200 ms close, long press on touch, one card at a time, Escape closes at once, nothing opens while dragging, zero fade under reduced motion. [ ] the keyboard shortcut that opens a card (rule 5) belongs to the card component, which is not built. [ ] the settings surface that changes the delay is not built; `preview-settings.ts` holds the values.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-572 [ ] Preview actions

- **Parent / sub-features:** parent KNW-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** Open, open in split and copy link are offered.
- **Rules and edge cases:**
  1. Open, open in split and copy link are offered.
  2. Open in split follows PGS-17x rules.
  3. The card can pin open until Escape.
  4. Pinned cards can be dragged up to 3.
  5. Actions are keyboard reachable.
  6. Copy link copies the wiki link form.
  7. Actions are disabled for locked notes.
  8. No action edits the note.
- **Data:** none.
- **API and events:** none new; uses open note routes.
- **UI:** Action row with Open, Open in split, Copy link.
- **Repo placement:** `apps/web/src/components/knowledge/PreviewActions.tsx` (new).
- **Dependencies:** KNW-570, tabs and split view (04.17)
- **Acceptance:**
  - [ ] Actions are disabled for locked notes.
  - [ ] Up to 3 pinned cards.
  - [ ] Copy gives the wiki link form.
- **Test plan:** action tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] the action row is not built. The open note routes it needs exist, and the locked state the actions must respect is served by the preview route.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-573 [ ] Preview settings

- **Parent / sub-features:** parent KNW-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** A setting turns previews off.
- **Rules and edge cases:**
  1. A setting turns previews off.
  2. A setting changes the delay from 200 to 1000 ms.
  3. A setting limits preview length to 100 to 600 characters.
  4. Settings are per device.
  5. Defaults restore with one action.
  6. Disabled previews never fetch.
  7. Settings are applied without reload.
  8. Values are validated.
- **Data:** none.
- **API and events:** none; local settings.
- **UI:** Settings section with toggle, delay slider and length field.
- **Repo placement:** `apps/web/src/lib/preview-settings.ts` (new).
- **Dependencies:** KNW-570
- **Acceptance:**
  - [ ] Delay outside 200 to 1000 is rejected.
  - [ ] Length outside 100 to 600 is rejected.
  - [ ] Disabled previews make no request.
- **Test plan:** settings tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 2, 3, 5 and 8 in `apps/web/src/lib/preview-settings.ts` (`checkPreviewSettings`, `parseStoredPreviewSettings`, `resetPreviewSettings`, `shouldFetchPreview`): per device, delay 200 to 1000 ms, length 100 to 600, an out of range value refused, one action restores the defaults, a disabled preview never fetches. [ ] the settings section UI is not built. Rule 7 (apply without a reload) follows from the values being read per hover.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-574 [ ] Preview performance

- **Parent / sub-features:** parent KNW-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** A preview fetch is cancelled when closed.
- **Rules and edge cases:**
  1. A preview fetch is cancelled when closed.
  2. Cache holds the last 200 previews.
  3. Entries expire after 5 minutes.
  4. A note edit invalidates its entry.
  5. At most 2 fetches run at once.
  6. A slow fetch over 1 second shows a skeleton.
  7. Failures show a retry, not a blank.
  8. Offline uses cache only.
- **Data:** none.
- **API and events:** none new; client cache of preview calls.
- **UI:** Skeleton card after 1 second and retry on failure.
- **Repo placement:** `apps/web/src/lib/preview-cache.ts` (new).
- **Dependencies:** KNW-570
- **Acceptance:**
  - [ ] Cache holds 200 entries with 5 minute expiry.
  - [ ] Editing a note drops its entry.
  - [ ] More than 2 parallel fetches are queued.
- **Test plan:** cache tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 2, 3, 4 and 5 in `apps/web/src/lib/preview-cache.ts` (`PreviewCache`): a closed card aborts its fetch and its result is not stored, 200 entries with a 5 minute expiry, an edit drops the entry, at most 2 fetches at once with the rest queued. [x] rule 7: a rejected fetch rejects to the caller, which shows its retry. [ ] rule 6 (skeleton after 1 second) and rule 8 (offline reads the cache only) are card behaviour and are not built; `PREVIEW_SKELETON_MS` is exported for the card.
- **Arabic and RTL:** Labels are translated and layout mirrors.
