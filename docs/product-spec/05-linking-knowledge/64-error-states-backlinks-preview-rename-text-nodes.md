# 05.64 Error and state detail for backlinks, hover preview, rename safety and canvas text nodes

Per state and per error detail that deepens KNW-002, KNW-003, KNW-004 and KNW-061. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-02-canvas.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-002, 003, 004 and 061 give the main rules; empty, failure and limit states are not written out.

### KNW-800 [ ] Backlinks panel states

- **Parent / sub-features:** deepens KNW-002. Children .1 rules, .2 states, .3 errors.
- **What it does:** Linked mentions group by source page, collapsible with a count, per KNW-002.
- **Rules and edge cases:**
  1. Linked mentions group by source page, collapsible with a count, per KNW-002.
  2. Clicking a mention jumps to the block and the highlight fades after two seconds, per rule 1.
  3. A mention whose source block was deleted disappears on the next render, per rule 7.
  4. A page with no backlinks shows an empty state naming how to create one.
  5. A load failure shows a retry row and keeps earlier results.
  6. Two tabs on different pages show different backlinks and a pinned tab stays, per rule 4.
  7. The four display options are per user, per rule 6.
  8. A source page the viewer cannot read never appears.
- **Data:** none new.
- **API and events:** `GET /api/links/backlinks`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/BacklinksPanel.tsx` (new).
- **Dependencies:** KNW-002
- **Acceptance:**
  - [ ] Deleted source disappears.
  - [ ] Empty state shown.
  - [ ] Unreadable source hidden.
- **Test plan:** panel tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-801 [ ] Unlinked mentions limits

- **Parent / sub-features:** deepens KNW-002. Children .1 rules, .2 states, .3 errors.
- **What it does:** Search is debounced at 250 ms and capped at 200 results with the cap stated, per KNW-002 rule 2.
- **Rules and edge cases:**
  1. Search is debounced at 250 ms and capped at 200 results with the cap stated, per KNW-002 rule 2.
  2. Aliases are included and converting writes a link with the alias as display text, per rule 3.
  3. Excluded paths never appear as unlinked, but explicit links still show as linked, per rule 5.
  4. Converting a mention is one undo entry.
  5. A mention inside code or an existing link is not offered.
  6. Matching is case insensitive and whole word.
  7. A page whose title is one character is not matched.
  8. Convert all asks for confirmation with the count.
- **Data:** none new.
- **API and events:** same endpoint with unlinked flag.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/unlinked.ts` (new).
- **Dependencies:** KNW-002
- **Acceptance:**
  - [ ] Cap stated at 200.
  - [ ] Alias text kept.
  - [ ] Code skipped.
- **Test plan:** mention tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-802 [ ] Preview behavior states

- **Parent / sub-features:** deepens KNW-003. Children .1 rules, .2 states, .3 errors.
- **What it does:** A preview opens after a 250 ms dwell and closes on Escape, pointer leave or scroll, per KNW-003 rule 1.
- **Rules and edge cases:**
  1. A preview opens after a 250 ms dwell and closes on Escape, pointer leave or scroll, per KNW-003 rule 1.
  2. The popover is not focusable and Tab moves past it, per rule 2.
  3. A preview command opens it for the focused link, per rule 3.
  4. A preview request that fails shows the title only with no error popup.
  5. A slow request shows a skeleton after 300 ms.
  6. The popover stays inside the viewport.
  7. On touch a long press opens it and a tap elsewhere closes it.
  8. Only one preview is open at once.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/preview`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/LinkPreview.tsx` (new).
- **Dependencies:** KNW-003
- **Acceptance:**
  - [ ] Never traps focus.
  - [ ] One open at a time.
  - [ ] Failure shows title only.
- **Test plan:** preview tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-803 [ ] Preview content and cache

- **Parent / sub-features:** deepens KNW-003. Children .1 rules, .2 states, .3 errors.
- **What it does:** The preview shows at most 400 characters plus the title as text only, per KNW-003 rule 4.
- **Rules and edge cases:**
  1. The preview shows at most 400 characters plus the title as text only, per KNW-003 rule 4.
  2. No scripts and no embedded media render.
  3. A page the viewer cannot read is never requested, per rule 5.
  4. The cache is keyed by target id and modified time, per rule 6.
  5. An unresolved link shows the typed target and a create action, per rule 7.
  6. The cache holds 100 entries per session.
  7. A preview of a locked page shows the title and the lock icon.
  8. A preview of a trashed page says it is in the trash.
- **Data:** none new.
- **API and events:** same endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/preview-cache.ts` (new).
- **Dependencies:** KNW-003
- **Acceptance:**
  - [ ] Edit shows at once.
  - [ ] Trashed page labeled.
  - [ ] Cache capped at 100.
- **Test plan:** cache tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-804 [ ] Rename and move states

- **Parent / sub-features:** deepens KNW-004. Children .1 rules, .2 states, .3 errors.
- **What it does:** Rename updates zero link rows because links hold ids, per KNW-004 rule 1.
- **Rules and edge cases:**
  1. Rename updates zero link rows because links hold ids, per KNW-004 rule 1.
  2. Undo of a rename is one write with no link work, per rule 6.
  3. A rename colliding with a sibling is allowed and a tooltip shows the full path, per rule 4.
  4. A move within a workspace keeps every link, per rule 3.
  5. A rename shows no warning dialog, per the UI note.
  6. A failed rename write restores the old title with a toast.
  7. Titles are 1 to 200 characters and an empty title becomes Untitled.
  8. Rename emits page.renamed once.
- **Data:** none new.
- **API and events:** `PATCH /api/pages/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/rename.ts` (new).
- **Dependencies:** KNW-004
- **Acceptance:**
  - [ ] Zero link rows touched.
  - [ ] Collision allowed.
  - [ ] Empty becomes Untitled.
- **Test plan:** rename tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-805 [ ] Cross workspace and export

- **Parent / sub-features:** deepens KNW-004. Children .1 rules, .2 states, .3 errors.
- **What it does:** A cross workspace move that would widen the audience for a title is blocked and names the audience, per KNW-004 rule 2.
- **Rules and edge cases:**
  1. A cross workspace move that would widen the audience for a title is blocked and names the audience, per KNW-004 rule 2.
  2. A link to a page that moved across workspaces renders external with the workspace name and is not clickable across, per rule 7.
  3. The notice states how many links changed form.
  4. Markdown export writes the current title as link text, per rule 5.
  5. An export of an external form link writes plain text with the workspace name.
  6. Moving back restores the normal form.
  7. The block is shown in the history of both pages.
  8. Moves are logged in the audit event catalog.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/cross-workspace.ts` (new).
- **Dependencies:** KNW-004
- **Acceptance:**
  - [ ] Audience named on block.
  - [ ] External link not clickable.
  - [ ] Move back restores.
- **Test plan:** move tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-806 [ ] Text node editing states

- **Parent / sub-features:** deepens KNW-061. Children .1 rules, .2 states, .3 errors.
- **What it does:** Double click enters editing in place and a badge opens the page, per KNW-061.
- **Rules and edge cases:**
  1. Double click enters editing in place and a badge opens the page, per KNW-061.
  2. Editing never moves or resizes the card and long content scrolls inside, per rule 2.
  3. Any block type works because the card reuses the block editor, per rule 1.
  4. Escape leaves editing and saves.
  5. An empty text node left after editing is removed after 5 seconds unless pinned.
  6. The loading state shows last saved content, never blank.
  7. Empty state reads Type or paste to add text with the caret placed.
  8. Collaborators see a block level diff summary.
- **Data:** none new.
- **API and events:** `PATCH /api/canvas/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/TextNode.tsx` (new).
- **Dependencies:** KNW-061
- **Acceptance:**
  - [ ] Edit does not move card.
  - [ ] Empty node removed.
  - [ ] Loading never blank.
- **Test plan:** node tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-807 [ ] Text node paste and unknown blocks

- **Parent / sub-features:** deepens KNW-061. Children .1 rules, .2 states, .3 errors.
- **What it does:** An unknown block renders a placeholder with raw JSON and saving keeps it, per KNW-061 rule 3.
- **Rules and edge cases:**
  1. An unknown block renders a placeholder with raw JSON and saving keeps it, per KNW-061 rule 3.
  2. Pasted rich text keeps headings, lists, links and inline code and drops fonts, colors and sizes with a one line notice, per rule 4.
  3. A pasted URL on its own line offers conversion to a link node, per rule 5.
  4. Converting to a page keeps the board placement and converting back restores the node, per rule 6.
  5. A text node has no implicit title, per rule 7.
  6. Color is a palette token and never raw hex.
  7. Pasting over 100000 characters is refused with the limit.
  8. Conversion is one undo entry.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/canvas-paste.ts` (new).
- **Dependencies:** KNW-061
- **Acceptance:**
  - [ ] Unknown block kept.
  - [ ] Styling dropped with notice.
  - [ ] Over limit refused.
- **Test plan:** paste tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
