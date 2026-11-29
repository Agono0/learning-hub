# 05.44 Link hover previews

Preview cards when hovering or long pressing a link to a note.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No preview exists.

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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/LinkPreview.tsx` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] A preview shows title, first 300 characters and up to 3 tags is tested.
  - [ ] Images in the preview are limited to one thumbnail is tested.
  - [ ] Limits are constants.
- **Test plan:** preview tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/preview-timing.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Hover opens after 400 ms is tested.
  - [ ] Moving away closes after 200 ms is tested.
  - [ ] Limits are constants.
- **Test plan:** timing tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/PreviewActions.tsx` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Open, open in split and copy link are offered is tested.
  - [ ] Open in split follows PGS-17x rules is tested.
  - [ ] Limits are constants.
- **Test plan:** action tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/preview-settings.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] A setting turns previews off is tested.
  - [ ] A setting changes the delay from 200 to 1000 ms is tested.
  - [ ] Limits are constants.
- **Test plan:** settings tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/preview-cache.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] A preview fetch is cancelled when closed is tested.
  - [ ] Cache holds the last 200 previews is tested.
  - [ ] Limits are constants.
- **Test plan:** cache tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.
