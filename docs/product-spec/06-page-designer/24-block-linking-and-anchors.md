# 06.24 Page designer: block links and anchors

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-2400 A stable anchor on every block

- **Parent / sub-features:** child of DSG-100, children DSG-2400.1 (identity), DSG-2400.2 (survival), DSG-2400.3 (display)
- **What it does:** Every block gets an anchor id at creation that survives moving, restyling and renaming, so a link to a block keeps working when the page around it changes.
- **Rules and edge cases:**
  - 1. The anchor is generated at creation and never regenerated, even after a copy into another page (a copy gets a new anchor, the original keeps its own).
  - 2. Reordering a block keeps its anchor; the anchor is not derived from position.
  - 3. Renaming a block does not change the anchor, so a link made before a rename still lands.
  - 4. Deleting a block leaves the anchor reserved for 30 days so a link resolves to a "this block was removed" state instead of the page top.
  - 5. Duplicating a page gives every copied block a fresh anchor and rewrites internal links inside the copy to point at the copy.
  - 6. An anchor is 12 characters, lowercase, and carries no meaning about the block type.
  - 7. Anchors are unique per page, not per workspace, because links always name the page too.
- **Data:** block anchor id, reserved tombstone with deletion time.
- **API and events:** anchor returned with every block read.
- **UI:** none directly; a block's anchor is shown in its link menu for copying.
- **Repo placement:** block model, link resolution.
- **Dependencies:** DSG-100.
- **Acceptance:**
  - [ ] Anchor stable across move, rename, restyle.
  - [ ] Copy gets a new anchor.
  - [ ] Deleted block keeps a tombstone 30 days.
  - [ ] Unique per page.
- **Test plan:** unit (anchor lifecycle), integration (rename then open an old link).
- **Sources:** our design.
- **Baseline:** `[ ]` blocks have ids in the widget model; anchor stability across rename is not confirmed.
- **Arabic and RTL:** The anchor itself is ASCII and never mirrors; the copy-link label is translated.

### DSG-2401 Linking to a block from anywhere

- **Parent / sub-features:** child of DSG-2400, children DSG-2401.1 (syntax), DSG-2401.2 (paste), DSG-2401.3 (resolution)
- **What it does:** A user can point at a block from another page, from a comment, or from outside the app with one link form, and the link opens the page scrolled to that block.
- **Rules and edge cases:**
  - 1. One link form covers page plus anchor; there is no second syntax for blocks.
  - 2. Pasting a page link into a text field offers to convert it to a block link when the copied source was a block.
  - 3. Following a link to a block on a long page scrolls to it and highlights it for 2 seconds.
  - 4. A link to a block in a page the reader cannot open shows the page title and a permission message, never the block content.
  - 5. A link whose anchor no longer exists opens the page at the top with a one-line note.
  - 6. Links resolve inside the app; external sharing of a block link follows the page's own sharing rules.
  - 7. A block link copied from a page in another workspace is refused on paste with a clear message rather than silently broken.
- **Data:** link records resolved at read time.
- **API and events:** link resolution endpoint.
- **UI:** copy block link action, paste conversion prompt, scroll highlight.
- **Repo placement:** link parser, page renderer scroll target.
- **Dependencies:** DSG-2400, DSG-2000.
- **Acceptance:**
  - [ ] Single link form.
  - [ ] Paste conversion offered.
  - [ ] Scroll and highlight on open.
  - [ ] Permission respected for block links.
- **Test plan:** integration (link from another page), manual script (paste a block link, open in a second account without access).
- **Sources:** our design.
- **Baseline:** `[ ]` no block level links.
- **Arabic and RTL:** Highlight animation is direction neutral; messages translated.

### DSG-2402 Backlinks to a block

- **Parent / sub-features:** child of DSG-2400, children DSG-2402.1 (count), DSG-2402.2 (list), DSG-2402.3 (privacy)
- **What it does:** A block shows how many other places link to it and can list them, so a user can see what depends on a block before changing or deleting it.
- **Rules and edge cases:**
  - 1. The backlink count appears in the block menu, not on the block face, so the canvas stays clean.
  - 2. The list shows page title and a one-line snippet of the linking context.
  - 3. Only sources the reader can open are listed; the count shown matches the list the reader sees, never a larger hidden number.
  - 4. Deleting a block with backlinks asks for confirmation and names the count.
  - 5. Backlinks update within a few seconds of a new link, not instantly, and the panel says when it was last counted.
  - 6. Links from comments count and are labelled as comments.
  - 7. A block with more than 100 backlinks shows the first 100 with a count, and the rest are reachable by search rather than by paging.
- **Data:** backlink index.
- **API and events:** backlink read per block.
- **UI:** block menu entry with count and panel.
- **Repo placement:** link index, block menu.
- **Dependencies:** DSG-2401.
- **Acceptance:**
  - [ ] Count matches visible list.
  - [ ] Delete confirmation names the count.
  - [ ] Comment links included and labelled.
  - [ ] Staleness stated.
- **Test plan:** integration (create links then read backlinks), permission test (reader without access to one source).
- **Sources:** our design.
- **Baseline:** `[ ]` no backlinks.
- **Arabic and RTL:** The panel is mirrored; snippets keep their own direction (DSG-1702 rules applied locally).

### DSG-2403 Anchors in exported and printed output

- **Parent / sub-features:** child of DSG-2400, children DSG-2403.1 (export), DSG-2403.2 (print), DSG-2403.3 (limits)
- **What it does:** Exported pages carry anchors so an internal block link still works in the export, and printed pages carry no anchor text at all.
- **Rules and edge cases:**
  - 1. HTML export writes the anchor as an element id, so a link inside the export resolves.
  - 2. A block link to a page that is also in the same export becomes a relative link; a link to a page outside the export becomes plain text with the page title.
  - 3. PDF and print output never shows anchor ids, and internal block links become page-number references only when the target is in the same print job.
  - 4. Markdown export writes the anchor as an HTML comment above the block, which survives a round trip and is invisible when rendered.
  - 5. Exports do not include the tombstone list, so a link to a deleted block in an export goes to the page top.
  - 6. Anchor ids are not renamed on export, so a link from an older export still matches.
  - 7. A block inside a collapsed section still exports its anchor, and the export opens that section.
- **Data:** export renderer anchor handling.
- **API and events:** none.
- **UI:** export dialog notes that internal links are kept where possible.
- **Repo placement:** export renderers.
- **Dependencies:** DSG-2400, DSG-1100.
- **Acceptance:**
  - [ ] HTML export keeps working anchors.
  - [ ] No anchor ids in print or PDF.
  - [ ] Markdown round trips the anchor.
  - [ ] Cross export links degrade to text.
- **Test plan:** unit (export fixtures), manual script (export, open, click an internal link).
- **Sources:** our design.
- **Baseline:** `[ ]` no anchor aware export.
- **Arabic and RTL:** Exported anchors are ASCII; export dialog text translated.

### DSG-2404 Moving a linked block

- **Parent / sub-features:** child of DSG-2400, children DSG-2404.1 (within page), DSG-2404.2 (across pages), DSG-2404.3 (reporting)
- **What it does:** Moving a block keeps every link working, including when the block moves to a different page, where the link target is rewritten once and reported to the user.
- **Rules and edge cases:**
  - 1. Moving within a page changes nothing about links.
  - 2. Moving to another page rewrites links that pointed at the old page plus anchor to the new page plus the same anchor.
  - 3. Rewriting is done in one transaction; a failure leaves every link unchanged.
  - 4. After a cross page move the user is told how many links were updated.
  - 5. Links from outside the workspace cannot be rewritten, so the old page keeps a redirect stub to the new page plus anchor for 90 days.
  - 6. Moving a block into a page the mover cannot edit is refused, not partially applied.
  - 7. A moved block keeps its comments attached to the block, and their links are rewritten the same way.
- **Data:** link rewrite record, redirect stub with expiry.
- **API and events:** move operation returns rewritten link count.
- **UI:** confirmation naming the count after a cross page move.
- **Repo placement:** block move service, link rewrite.
- **Dependencies:** DSG-2401, DSG-2402.
- **Acceptance:**
  - [ ] Links rewritten atomically.
  - [ ] Count reported to the mover.
  - [ ] Redirect stub for 90 days.
  - [ ] Refused when the target page is not editable.
- **Test plan:** integration (move across pages with links from two accounts), failure injection (abort mid move).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross page block move.
- **Arabic and RTL:** The confirmation is translated; counts use locale digits (DSG-1703).

### DSG-2405 Anchor search and "linked from here"

- **Parent / sub-features:** child of DSG-2400, children DSG-2405.1 (search), DSG-2405.2 (scope), DSG-2405.3 (limits)
- **What it does:** A user can search for a block by its text and jump straight to it, and can list every block on the current page that links elsewhere.
- **Rules and edge cases:**
  - 1. Page search matches block text and lists results with their section, jumping to the block on select.
  - 2. A second view lists outbound links from the current page with target page titles, so a user can audit what this page depends on.
  - 3. Outbound links to pages the reader cannot open show the title only.
  - 4. Search inside the page runs locally over the loaded page and is instant; it does not need the server.
  - 5. The outbound list is capped at 200 rows with a count.
  - 6. Both views are reachable from the page menu and by keyboard shortcut.
  - 7. Neither view edits anything; both are read only.
- **Data:** none new; reads the link index and page content.
- **API and events:** none.
- **UI:** in-page search overlay, outbound link list.
- **Repo placement:** page menu, search overlay.
- **Dependencies:** DSG-1300, DSG-2401.
- **Acceptance:**
  - [ ] In-page search jumps to a block.
  - [ ] Outbound list with titles.
  - [ ] Works offline for the loaded page.
  - [ ] Read only.
- **Test plan:** UI (search and jump), offline test (search with network off).
- **Sources:** our design.
- **Baseline:** `[ ]` no in-page search or outbound list.
- **Arabic and RTL:** Search results mirror; matched text keeps its direction.

### DSG-2406 When an anchor cannot be honoured

- **Parent / sub-features:** child of DSG-2400, children DSG-2406.1 (states), DSG-2406.2 (wording), DSG-2406.3 (no guessing)
- **What it does:** Defines exactly what a user sees when a block link cannot land, so a broken link never silently opens an unrelated place.
- **Rules and edge cases:**
  - 1. Five states: block found, block deleted, page exists but anchor unknown, page not accessible, page deleted.
  - 2. Each state shows the page title and one sentence, never a bare error code.
  - 3. The app never guesses a nearby block or the page top as a substitute without saying so.
  - 4. Block deleted offers the page's comment thread on that block when it still exists, because the discussion often holds the context.
  - 5. Page deleted shows the last known title and the deletion date when the reader had access.
  - 6. Page not accessible shows the title and a request access action, never a hint about the block.
  - 7. Every state is keyboard reachable and announced to a screen reader as a status, not an alert.
- **Data:** tombstone and deletion records.
- **API and events:** link resolution returns a typed state.
- **UI:** five state screens.
- **Repo placement:** link resolution, page renderer.
- **Dependencies:** DSG-2400, DSG-2000.
- **Acceptance:**
  - [ ] Five typed states.
  - [ ] No silent substitution.
  - [ ] Permission never leaks block content.
  - [ ] Announced as status.
- **Test plan:** unit (each state), a11y (announcement), manual script (delete a linked block and follow the link).
- **Sources:** our design.
- **Baseline:** `[ ]` no typed link states.
- **Arabic and RTL:** All five sentences translated; each keeps the page title's direction (DSG-1702).
