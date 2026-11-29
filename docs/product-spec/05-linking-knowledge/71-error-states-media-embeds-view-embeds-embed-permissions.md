# 05.71 Error and state detail for media embeds, view and board embeds and embed permissions

Per state and per error detail that deepens KNW-123, KNW-124 and KNW-125. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-02-blocks.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-123, 124 and 125 give the main rules; fallback, limit and denied states are not written out.

### KNW-870 [ ] Media embed sizing and options

- **Parent / sub-features:** deepens KNW-123. Children .1 rules, .2 states, .3 errors.
- **What it does:** A width only option preserves aspect ratio and a width and height pair stretches only when the ratio is unlocked with a chip, per KNW-123 rule 1.
- **Rules and edge cases:**
  1. A width only option preserves aspect ratio and a width and height pair stretches only when the ratio is unlocked with a chip, per KNW-123 rule 1.
  2. Display options are structured fields, per rule 5.
  3. A media embed wider than the content scales down and never causes horizontal scroll, per rule 6.
  4. A width below 40 pixels or above 4000 is clamped with the field in error.
  5. Height without width is refused.
  6. A zero or negative size is refused.
  7. A reset clears the options to defaults.
  8. Option edits are one undo entry.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/embeds/MediaEmbed.tsx` (new).
- **Dependencies:** KNW-123
- **Acceptance:**
  - [ ] Width only keeps ratio.
  - [ ] No horizontal scroll.
  - [ ] Clamped sizes.
- **Test plan:** sizing tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-871 [ ] Media playback and PDF states

- **Parent / sub-features:** deepens KNW-123. Children .1 rules, .2 states, .3 errors.
- **What it does:** A PDF embed with a page option opens on that page and a page past the end clamps to the last with a notice, per KNW-123 rule 2.
- **Rules and edge cases:**
  1. A PDF embed with a page option opens on that page and a page past the end clamps to the last with a notice, per KNW-123 rule 2.
  2. An unsupported codec shows a download action instead of a broken player, per rule 3.
  3. Autoplay is off and a player never starts on page open, per rule 7.
  4. An image embed inherits asset alt text or shows a save warning, per rule 4.
  5. A missing asset shows a broken state with the file name.
  6. A PDF that fails to render shows a download action.
  7. Page numbers below one clamp to one.
  8. Playback controls are keyboard operable.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/embeds/PdfEmbed.tsx` (new).
- **Dependencies:** KNW-123
- **Acceptance:**
  - [ ] Page past end clamps.
  - [ ] Unsupported codec downloads.
  - [ ] No autoplay.
- **Test plan:** playback tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-872 [ ] View and board embed rules

- **Parent / sub-features:** deepens KNW-124. Children .1 rules, .2 states, .3 errors.
- **What it does:** A view embed renders rows read only with the view filters and opening a row navigates, per KNW-124 rule 1.
- **Rules and edge cases:**
  1. A view embed renders rows read only with the view filters and opening a row navigates, per KNW-124 rule 1.
  2. A canvas embed renders shapes and edges without card text and states the limit with an open action, per rule 2.
  3. A mind map embed renders read only at a fixed fit zoom with no dragging, per rule 3.
  4. The embed stores the view or board id and its size, never a snapshot, per rule 6.
  5. Each surface caps at 200 rendered elements with a notice and open action, per rule 5.
  6. The open action opens the full surface in the same tab.
  7. A modifier opens in a new tab.
  8. The embed has a title read by screen readers.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/embeds/SurfaceEmbed.tsx` (new).
- **Dependencies:** KNW-124
- **Acceptance:**
  - [ ] 200 element cap.
  - [ ] No snapshot stored.
  - [ ] Row click navigates.
- **Test plan:** surface tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-873 [ ] View and board embed failures

- **Parent / sub-features:** deepens KNW-124. Children .1 rules, .2 states, .3 errors.
- **What it does:** A view with a filter on a deleted property shows without that filter and a warning chip, per KNW-124 rule 4.
- **Rules and edge cases:**
  1. A view with a filter on a deleted property shows without that filter and a warning chip, per KNW-124 rule 4.
  2. Editing the source updates the embed on next open and the embed never caches the old shape, per rule 7.
  3. A deleted source shows the deleted placeholder with the stored title removed.
  4. A source the viewer cannot read shows the locked placeholder.
  5. A load failure shows retry and keeps the frame size.
  6. A view embed of a database in another workspace is refused at insertion.
  7. A source in the trash shows a trash state with a restore action for editors.
  8. The warning chip lists which filter was dropped.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/embeds/surface-resolve.ts` (new).
- **Dependencies:** KNW-124
- **Acceptance:**
  - [ ] Dropped filter warns.
  - [ ] Deleted placeholder.
  - [ ] Locked placeholder.
- **Test plan:** failure tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-874 [ ] Embed access rules

- **Parent / sub-features:** deepens KNW-125. Children .1 rules, .2 states, .3 errors.
- **What it does:** A viewer without access sees a locked placeholder with no title and no excerpt, per KNW-125 rule 1.
- **Rules and edge cases:**
  1. A viewer without access sees a locked placeholder with no title and no excerpt, per KNW-125 rule 1.
  2. An embed exposes no property values, comments or history, per rule 6.
  3. A guest in a shared tree sees embeds inside the tree and locked placeholders elsewhere, per rule 7.
  4. An embed of another workspace is refused at insertion with a message, per rule 4.
  5. The locked placeholder has the same size as the real embed.
  6. The placeholder reveals only that a page exists.
  7. Access is checked per viewer at read time.
  8. The check result is not cached across viewers.
- **Data:** none new.
- **API and events:** page permission check.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/embeds/permission.ts` (new).
- **Dependencies:** KNW-125
- **Acceptance:**
  - [ ] Locked reveals nothing.
  - [ ] Guest sees tree only.
  - [ ] Per viewer check.
- **Test plan:** access tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-875 [ ] Embed sharing and revocation

- **Parent / sub-features:** deepens KNW-125. Children .1 rules, .2 states, .3 errors.
- **What it does:** Sharing a page never grants access to its embeds and the share dialog lists embeds that stay locked, per KNW-125 rule 2.
- **Rules and edge cases:**
  1. Sharing a page never grants access to its embeds and the share dialog lists embeds that stay locked, per KNW-125 rule 2.
  2. A published snapshot renders only embeds the owner can read and others become plain text mentions, per rule 3.
  3. Revoking access takes effect on next open and an open page re-renders on the permission change event, per rule 5.
  4. The share dialog count of locked embeds is exact.
  5. A plain text mention carries the title only when the owner may expose it.
  6. Re-granting access restores the embed on next open.
  7. Revocation never deletes the embed block.
  8. A permission event failure falls back to the next open check.
- **Data:** none new.
- **API and events:** permission change events.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/embed-permission-events.ts` (new).
- **Dependencies:** KNW-125
- **Acceptance:**
  - [ ] Dialog lists locked embeds.
  - [ ] Snapshot has no locked frame.
  - [ ] Revoke re-renders.
- **Test plan:** sharing tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
