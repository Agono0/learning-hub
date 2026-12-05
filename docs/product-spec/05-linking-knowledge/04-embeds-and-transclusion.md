# 05.04 Embeds and transclusion

**Status:** reachable - `packages/core/src/embeds/cycle.ts` exists and the import graph reaches it; `packages/core/tests/embeds-cycle.test.ts` imports it; not driven in a browser.

An embed shows another page, section, block, view or file inside the current page, live and read only, with an action to edit at the source. This file specifies the embed surface in detail. KNW-005 states that transclusion exists and shares one implementation with the synced block (BLK-061); this file specifies the cases that surface has to handle.

Research: `../research/obsidian-inventory-01-links.md` (embeds as a link modifier, embed targets, sizing parameters and canvas embed fidelity, fetched 2026-11-29) and `../research/obsidian-inventory-02-canvas.md` (canvas embeds show shapes without card text). Behavior sources only, no code copied.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

Nothing. There is no embed block, no transclusion and no synced block today. The only related code is wikilink parsing (`wikilinkParse` in `packages/core/src/notes.ts`), which returns link text and does not resolve targets.

### KNW-120 [ ] Embed block and resolution

- **Parent / sub-features:** parent KNW-005. Children KNW-120.1 to KNW-120.3.
- **What it does:** An embed block stores a target and a render mode, resolves the target through the link index at read time, and renders the target read only with an "edit at source" action. One block type serves every target kind.
- **Rules and edge cases:**
  1. The block stores `{target_kind, target_id, anchor_kind?, anchor_id?, options}` and never a copy of the target content, so an embed cannot drift.
  2. Resolution goes through the same link index as mentions (KNW-001), so an embed is also a backlink and appears in the target's backlinks panel.
  3. A target the viewer cannot read renders a locked placeholder that states "no access" and never the title.
  4. A deleted target renders a "target deleted" placeholder with a remove action, and the block keeps its size so the page layout does not jump.
  5. An embed of the page it sits in is refused at insertion with a message, because a self embed has no rendering.
  6. Changing the target is one edit that keeps the anchor and options when they still apply, and clears them with a notice when they do not.
  7. An embed renders the target's current content on every page open; there is no cached copy to go stale.
- **Data:** the embed is a block of type `embed` with the props above; no new table for the block itself. A `embed_refs` index row is maintained with the link index. New migration, number assigned at implementation.
- **API and events:** block writes go through the block handler; the resolve call is `POST /api/embeds/resolve` with `{targets[]}` returning only fields the viewer may read.
- **UI:** an embed frame with a header showing the target title and an edit at source action, and four states: loaded, locked, deleted, loading.
- **Repo placement:** renderer `apps/web/src/components/embeds/EmbedBlock.tsx` (new), resolver `packages/core/src/embeds/resolve.ts` (new), tests `packages/core/tests/embeds-resolve.test.ts` (new).
- **Dependencies:** BLK-061, KNW-001, PGS-021.
- **Acceptance:**
  - [ ] An embed appears in the target's backlinks panel.
  - [ ] A locked target shows no title in the DOM.
  - [ ] A deleted target keeps the block size and offers remove.
  - [ ] A self embed is refused at insertion.
- **Test plan:** handler test for denied targets returning no title field; backlink test; self embed refusal test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (embeds as a link modifier, verified).
- **Baseline:** [ ] no embed exists.
- **Arabic and RTL:** The frame header follows the interface direction while the embedded content keeps the target page's direction, so an Arabic embed inside an English page reads right to left inside its frame.

### KNW-121 [ ] Embed targets: page, heading, block, list

- **Parent / sub-features:** parent KNW-120. Children KNW-121.1 to KNW-121.2.
- **What it does:** An embed can show a whole page, one heading section, one block, or one list. The anchor is resolved to a character range at render time so the exact content is shown after edits above it.
- **Rules and edge cases:**
  1. A heading embed shows the heading and everything under it until the next heading of the same or higher level.
  2. A block embed shows exactly that block, including its children when it has any, and never the surrounding paragraph.
  3. A list embed keeps list formatting and checkboxes intact, and a checkbox in an embed is not interactive.
  4. An anchor whose target heading or block no longer exists falls back to the page top with a notice, rather than showing the wrong content.
  5. Two blocks with the same text are distinguished by block id, never by text search.
  6. An anchor inside a collapsed section still resolves, and the embed shows the content even though the source is collapsed.
  7. The embed header states the anchor kind and name, so a reader knows they are seeing a section and not the whole page.
- **Data:** `anchor_kind` in `page | heading | block | list` plus `anchor_id`.
- **API and events:** the resolve call returns the resolved range with the content.
- **UI:** header line with the anchor name and an action to open the source at that anchor.
- **Repo placement:** `packages/core/src/embeds/anchor.ts` (new), tests `packages/core/tests/embeds-anchor.test.ts` (new).
- **Dependencies:** KNW-120, BLK-061.
- **Acceptance:**
  - [ ] A heading embed stops at the next heading of the same level.
  - [ ] A block embed includes children and excludes siblings.
  - [ ] A missing anchor falls back to the page top with a notice.
  - [ ] Checkboxes in an embed are not interactive.
- **Test plan:** unit tests per anchor kind with fixture documents; missing anchor test; collapse interaction test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (embed targets and block references, verified).
- **Baseline:** [ ] no anchors exist.
- **Arabic and RTL:** An embedded section keeps the source page direction, and the anchor name in the header renders in its own direction.

### KNW-122 [ ] Embed cycles and depth

- **Parent / sub-features:** parent KNW-120. Children KNW-122.1 to KNW-122.2.
- **What it does:** Embeds can form cycles (A embeds B which embeds A). The renderer detects a cycle and shows a notice at the point where the cycle closes, and it caps nesting depth.
- **Rules and edge cases:**
  1. Cycle detection is per render path, not global, so the same page can appear twice in a document through different paths without being treated as a cycle.
  2. The closing embed in a cycle renders a notice naming the page that would repeat, with an action to open it instead.
  3. Nesting depth is capped at three levels, and a fourth renders a link with a notice rather than content.
  4. A cycle is reported in the page's link diagnostics so an author can fix it at the source.
  5. Detection works even when the cycle passes through a heading or block anchor, because the path is tracked by page and block, not by page only.
  6. A very wide embed tree (one page embedding twenty pages that each embed five) is capped at 50 rendered embeds per page with a notice, to protect the render budget.
  7. Removing the embed that closes a cycle makes the remaining embeds render normally on the next open with no other action.
- **Data:** none; the render path is computed per open.
- **API and events:** none.
- **UI:** a cycle notice block, and a depth notice block with an open action.
- **Repo placement:** `packages/core/src/embeds/cycle.ts` (new), tests `packages/core/tests/embeds-cycle.test.ts` (new).
- **Dependencies:** KNW-120.
- **Acceptance:**
  - [ ] A two page cycle closes with a notice and does not hang.
  - [ ] The same page twice through different paths is not a false cycle.
  - [ ] Depth four renders a link and a notice.
  - [ ] The 50 embed budget produces a notice.
- **Test plan:** unit test for cycle detection with anchors; false cycle test; budget test with a synthetic wide tree.
- **Sources:** `../research/obsidian-inventory-01-links.md` (nested embed behavior is listed as unknown there, so this entry is our own rule and is marked `unverified` as a competitor claim).
- **Baseline:** [ ] no embed rendering exists.
- **Arabic and RTL:** Notices follow the interface direction, and the repeated page title inside a notice is bidi isolated.

### KNW-123 [ ] Media and file embeds with sizing

- **Parent / sub-features:** parent KNW-120. Children KNW-123.1 to KNW-123.2.
- **What it does:** Images, audio, video and PDFs embed inline with display options: width, height, aspect preservation and, for PDFs, a page number and a height.
- **Rules and edge cases:**
  1. A width only option preserves aspect ratio, and a width and height pair stretches only when the user unlocks the ratio, which shows a chip.
  2. A PDF embed with a page option opens on that page and shows the page control, and a page beyond the document clamps to the last page with a notice.
  3. Audio and video playback depends on device codecs, and an unsupported codec shows a download action instead of a broken player.
  4. An image embed without alt text inherits the asset's alt text when one exists, and otherwise shows a save time warning (PGS-012).
  5. Display options are stored as structured fields, so a UI can edit them instead of the user editing link text.
  6. A media embed larger than the content width scales down and never causes horizontal scroll on the page.
  7. Autoplay is off for audio and video, and a player never starts on page open.
- **Data:** `options: {width, height, ratio_locked, page}` on the embed block.
- **API and events:** the asset is served by the existing asset route.
- **UI:** an embed frame with a sizing control in the block menu and a player or viewer inside.
- **Repo placement:** `apps/web/src/components/embeds/MediaEmbed.tsx` (new), tests `apps/web/tests/media-embed.test.ts` (new).
- **Dependencies:** KNW-120, BLK-056.
- **Acceptance:**
  - [ ] Width only preserves aspect ratio.
  - [ ] A PDF page beyond the end clamps with a notice.
  - [ ] An unsupported codec shows a download action.
  - [ ] No media autoplays on page open.
- **Test plan:** sizing test at three container widths; PDF page clamp test; codec fallback test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (embed sizing parameters, verified).
- **Baseline:** [ ] no media embed exists.
- **Arabic and RTL:** Media has no direction of its own, and the caption or alt text renders in its own direction under the media.

### KNW-124 [ ] Embedding a view, a canvas or a mind map

- **Parent / sub-features:** parent KNW-120. Children KNW-124.1 to KNW-124.2.
- **What it does:** A database view, a canvas board or a mind map can be embedded. Each renders with a stated fidelity limit and an action to open the full surface.
- **Rules and edge cases:**
  1. A database view embed renders the view's rows read only with the view's filters, and an interaction such as opening a row navigates to the row rather than editing inside the embed.
  2. A canvas embed renders node shapes and edges without card text, and states that limitation with an open action, matching the source's own fidelity limit.
  3. A mind map embed renders the map read only at a fixed zoom that fits the frame, with no dragging.
  4. An embed of a view whose filters reference a deleted property shows the view without that filter and a warning chip.
  5. Each of the three surfaces caps at 200 rendered elements inside an embed, with a notice and an open action beyond that.
  6. The embed stores the view or board id and its own size, never a snapshot of the content.
  7. Editing the source view or board updates the embed on next open, and the embed never caches the old shape.
- **Data:** `target_kind` in `view | canvas | mindmap`.
- **API and events:** the resolve call returns a compact render payload per kind.
- **UI:** a framed read only surface with a fidelity note and an open action.
- **Repo placement:** `apps/web/src/components/embeds/SurfaceEmbed.tsx` (new), tests `apps/web/tests/surface-embed.test.ts` (new).
- **Dependencies:** KNW-120, DBS-030, KNW-060.
- **Acceptance:**
  - [ ] A canvas embed shows shapes without card text and states the limit.
  - [ ] A view embed respects the view's filters and navigates on open.
  - [ ] The 200 element cap produces a notice and an open action.
  - [ ] The embed never stores a snapshot.
- **Test plan:** UI test per surface kind; filter deletion test; cap test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (canvas embed fidelity, verified), `../research/obsidian-inventory-02-canvas.md` (canvas card text limit, verified).
- **Baseline:** [ ] no surface embed exists.
- **Arabic and RTL:** Each surface renders with its own direction inside a frame that follows the interface direction, and the fidelity note is localized.

### KNW-125 [ ] Embed permissions and sharing

- **Parent / sub-features:** parent KNW-120. Children KNW-125.1 to KNW-125.2.
- **What it does:** An embed respects the target's permissions at read time for each viewer, and sharing a page with an embed never grants access to the embedded page.
- **Rules and edge cases:**
  1. A viewer without access to the target sees a locked placeholder that reveals only that a page exists, with no title and no excerpt.
  2. Sharing a page does not propagate access to its embeds, and the share dialog lists embeds whose targets will stay locked for the recipient.
  3. A published snapshot renders only embeds the publishing owner can read, and replaces the rest with a plain text mention so no locked frame appears on a public page.
  4. An embed of a page in another workspace is refused at insertion with a message.
  5. Revoking access to a target takes effect on the next page open, and an open page re-renders the affected embeds when it receives the permission change event.
  6. An embed never exposes a target's property values, comments or history, only its rendered content.
  7. A guest viewing a shared tree sees embeds to pages in that tree and locked placeholders for everything else.
- **Data:** none; permissions are evaluated per read.
- **API and events:** the resolve call evaluates permission per target and omits denied fields entirely; emits `permission.changed` which the client uses to re-resolve.
- **UI:** locked placeholder with a request access action where the workspace allows it.
- **Repo placement:** permission checks in `packages/core/src/permissions/effective.ts` (extend), tests `apps/web/tests/embed-permissions.test.ts` (new).
- **Dependencies:** KNW-120, PGS-021, PGS-022.
- **Acceptance:**
  - [ ] A locked embed reveals no title and no excerpt.
  - [ ] The share dialog lists embeds that will stay locked.
  - [ ] A published page contains no locked frame.
  - [ ] A revoke re-renders affected embeds on the open page.
- **Test plan:** handler test that denied targets return no fields; publish test with a mixed set; revoke test with two clients.
- **Sources:** `../research/notion-inventory-04-sharing.md` (sharing does not widen access, dated claims).
- **Baseline:** [ ] no embeds, so no embed permission rules exist.
- **Arabic and RTL:** The locked placeholder text follows the interface language and direction, and no target title is present in any attribute.

### KNW-126 [ ] Embed editing, conversion and undo

- **Parent / sub-features:** parent KNW-120. Children KNW-126.1 to KNW-126.2.
- **What it does:** An embed can be created from a mention, converted to a mention and back, moved, and undone as one step, without losing its target or options.
- **Rules and edge cases:**
  1. Toggling embed on a mention keeps the target and display text, so a conversion is reversible in one action.
  2. Undo of a conversion restores the previous form and its options, including a heading or block anchor.
  3. Moving an embed block keeps its target and options, and the backlink entry follows the block, not the page position.
  4. Duplicating a page with embeds keeps the embeds pointing at the same targets, because a copy of an embed is a second view of the same source.
  5. Converting an embed whose target was deleted keeps the placeholder form and does not silently become text.
  6. Dragging a page card from the sidebar into a document creates a mention, and holding a modifier creates an embed, with the modifier stated in the drop hint.
  7. Every embed edit is one undo entry, and a bulk paste of ten embeds is one entry per block.
- **Data:** none new.
- **API and events:** block writes as usual.
- **UI:** a block menu with embed and mention actions, a drop hint that names the modifier, and standard undo toasts.
- **Repo placement:** `packages/core/src/embeds/convert.ts` (new), tests `packages/core/tests/embeds-convert.test.ts` (new).
- **Dependencies:** KNW-120, BLK-024.
- **Acceptance:**
  - [ ] Conversion to embed and back preserves target and options.
  - [ ] Undo restores the exact previous form.
  - [ ] Duplicating a page keeps embed targets.
  - [ ] A modifier drop creates an embed and the hint says which modifier.
- **Test plan:** conversion round trip test; undo test; page duplicate test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (toggle the leading marker, verified).
- **Baseline:** [ ] no conversion exists.
- **Arabic and RTL:** The drop hint is localized and the modifier name stays Latin, and the block menu follows the interface direction.

### KNW-127 [ ] Embed export and print

- **Parent / sub-features:** parent KNW-120. Children KNW-127.1 to KNW-127.2.
- **What it does:** Exports and print resolve embeds into their content, with a stated depth limit, and never emit a locked frame or a live reference that would break outside the app.
- **Rules and edge cases:**
  1. Markdown export inlines an embed's content under a heading that names the source, and a block embed inlines the block text.
  2. HTML and PDF export inline the rendered content with the source title as a caption.
  3. Export stops at depth three and writes a plain mention beyond it, so an export cannot expand into a huge document.
  4. A locked embed exports as a plain text line stating that the content was not available, with no title.
  5. An export of a page with a cycle stops at the cycle point and writes the mention form, so the export always terminates.
  6. Print follows the same rules as HTML export, and a print of a page with embeds never prints an empty frame.
  7. The export report counts resolved embeds and stopped ones, so a reader knows what was flattened.
- **Data:** none.
- **API and events:** the export handlers from PGS-106, PGS-107 and PGS-108 call the resolver.
- **UI:** no separate UI; the export report shows the counts.
- **Repo placement:** `packages/core/src/embeds/export.ts` (new), tests `packages/core/tests/embeds-export.test.ts` (new).
- **Dependencies:** KNW-120, PGS-106, PGS-108.
- **Acceptance:**
  - [ ] Markdown export inlines content with a source heading.
  - [ ] Export stops at depth three with a mention.
  - [ ] A locked embed exports no title.
  - [ ] A cyclic page exports and terminates.
- **Test plan:** export fixture with nested embeds and a cycle; locked embed export test; depth limit test.
- **Sources:** our design; `../research/obsidian-inventory-01-links.md` does not describe export behavior for embeds.
- **Baseline:** [ ] no export handles embeds.
- **Arabic and RTL:** Inlined Arabic content keeps its direction, and the source heading is written in the interface language with the title in its own direction.

### KNW-128 [ ] Embed accessibility and RTL

- **Parent / sub-features:** parent KNW-120. Children KNW-128.1 to KNW-128.2.
- **What it does:** Embeds are announced as regions with a label naming the source, their content is reachable in reading order, and the Arabic behavior is defined per embed kind.
- **Rules and edge cases:**
  1. An embed frame is a `region` with an accessible name that states the target title and the anchor kind, so a screen reader user knows where they are.
  2. The edit at source action is the first focusable element in the frame, and the embedded content follows in reading order.
  3. A locked or deleted placeholder is announced with its state and offers its one action.
  4. An embedded page's headings are demoted by one level in the reading outline so the host page keeps a single heading hierarchy.
  5. In RTL the frame header and its action mirror, and the embedded content keeps the source direction.
  6. Arabic embedded content keeps diacritics and uses a font with full coverage before a fallback.
  7. A media embed carries the asset alt text as its accessible name, and a video embed without captions states that no captions are available.
- **Data:** none.
- **API and events:** none.
- **UI:** region semantics, demoted headings, labelled media, mirrored header in RTL.
- **Repo placement:** `apps/web/src/components/embeds/EmbedBlock.tsx` (extend), tests `apps/web/tests/embeds-a11y.test.ts` (new).
- **Dependencies:** KNW-120, PGS-012.
- **Acceptance:**
  - [ ] Each embed is a labelled region naming its source.
  - [ ] Embedded headings are demoted by one level.
  - [ ] A locked placeholder is announced with its state.
  - [ ] A video without captions says so.
- **Test plan:** axe pass on a page with four embed kinds; screen reader script through a page with a locked embed; RTL visual check.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (accessibility, verified at the claim level), `../research/gap3-rtl-arabic-locale.md` (RTL, verified at the claim level).
- **Baseline:** [ ] no embeds exist.
- **Arabic and RTL:** This entry is the direction authority for embeds: mirrored header and action, source direction preserved inside the frame, Arabic font coverage, and demoted headings in both directions.
