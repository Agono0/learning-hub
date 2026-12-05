# 61.2 The editor plug-in contract and its menus (AS BUILT)

**Status:** reachable - `apps/web/src/components/pages/editor/contract.ts` exists and the import graph reaches it; `apps/web/tests/pages-api.test.ts` imports it; not driven in a browser.

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Files: `apps/web/src/components/pages/editor/contract.ts` (123 lines), `renderers/` (5 files), `menus/useEditorMenus.tsx` (347), `menus/EditorMenuPopup.tsx` (116), `packages/core/src/blocks/slash.ts` (433), `packages/core/src/pages/anchors.ts` (77). Nothing was run.

### OBX-104 The plug-in contract and the four block renderers

- **Status:** AS BUILT.
- **Parent / sub-features:** OBX. Parent OBX-101. Children: none.
- **What it does:** Fixes the boundary between the editor core and everything that draws inside it, so a block kind, a menu or a link click can be added without editing the core surface. Four block kinds ship with a renderer: callout, math, footnote and mermaid.
- **Rules and edge cases:**
  1. Two slots, no core edits. A renderer is a React component registered under `BlockRenderers` for one of four kinds (`contract.ts` lines 14 to 19, 28 to 42); a menu is a `TriggerHandlers` object (`contract.ts` lines 73 to 86). `useEditorMenus` fills the second slot, `renderers/index.ts` fills the first, and `PageWorkspace.tsx` passes both at lines 623 and 626.
  2. A renderer is pure. It receives `source` (the block's raw Markdown), `dir`, `meta` and `activate`, and must not fetch or write (`contract.ts` lines 21 to 34). `readOnly` is passed so a renderer hides its edit affordances.
  3. `activate` is the only way back to source. Clicking a drawn callout, footnote or math block calls it, which makes that segment active and shows its Markdown (SegmentView lines 172 to 209; renderers call `onClick={activate}`).
  4. Missing renderer, visible fallback. When a kind has no plugged renderer the core draws its own plain version, so nothing is hidden (`SegmentView.tsx` lines 109 to 118).
  5. Callout: the kind, icon and tone come from `CALLOUT_KIND_META` in `packages/core/src/blocks/callouts.ts`, the body is rendered through the shared `ui/Markdown`, and the header shows the title, else the translated kind label (`renderers/CalloutBlock.tsx`).
  6. Math: KaTeX renders `$$` blocks with `displayMode` from the meta, `throwOnError: false` and `strict: 'warn'`, so a bad formula shows its source instead of crashing (`renderers/MathBlock.tsx`).
  7. Footnote: the label is shown exactly as written, with the body rendered through `ui/Markdown`; cross-block numbering is not done here (`renderers/FootnoteBlock.tsx`).
  8. Mermaid: diagrams render through `renderMermaidLite` in `packages/core/src/blocks/mermaid-lite.ts`, a dependency-free subset. A diagram outside the subset falls back to its code with a note (`renderers/MermaidBlock.tsx`).
  9. The editor handle exposes one method, `scrollToOffset(from, to?)`, which moves the caret, makes that block active and scrolls it into view (`contract.ts` lines 88 to 94; `LivePreviewEditor.tsx` lines 78 to 90). The outline uses it: `PageOutline` is fed the Markdown and the caret offset, extracts headings with `extractOutline`, marks the heading under the caret with `aria-current="location"`, and jumps through `onJump` (`apps/web/src/components/pages/outline/PageOutline.tsx` lines 14 to 68; wired at `PageWorkspace.tsx` lines 612 to 617).
  10. The outline list may lag one render behind the text on a long page, because it reads a deferred copy of the Markdown (`useDeferredValue`, line 32 of `PageOutline.tsx`).
- **Data:** none.
- **API and events:** none.
- **UI:** the editor surface and the outline panel above it.
- **Repo placement:** `apps/web/src/components/pages/editor/contract.ts`, `editor/RefHandlersContext.tsx`, `editor/renderers/`, `editor/outline/PageOutline.tsx`; core grammars `packages/core/src/blocks/callouts.ts`, `mermaid-lite.ts`, `outline.ts`.
- **Dependencies:** OBX-101, OBX-102; BLK-009 (inline runs).
- **Acceptance:**
  - [ ] Removing the callout renderer from the map leaves the callout visible through the core fallback.
  - [ ] Clicking a drawn math block makes it active and shows its `$$` source.
  - [ ] A mermaid diagram outside the supported subset shows its code and a note.
  - [ ] The outline marks the heading that contains the caret and scrolls to a clicked heading.
  - [ ] A renderer receives `readOnly` true on a locked page.
- **Test plan:** `apps/web/tests/editor-renderers.test.ts` covers the renderer set; `apps/web/tests/live-preview-view.test.ts` covers the fallbacks. Add a test for the outline's active heading and one for a renderer that ignores `readOnly`.
- **Sources:** `contract.ts`, `renderers/*.tsx`, `PageOutline.tsx`, `useEditorMenus.tsx` wiring (read).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** every renderer receives `dir` and applies it to its outer element, so an Arabic callout body or footnote aligns right; math and mermaid are drawn left to right because their content is notation. Callout labels come from the i18n catalogs, which carry Arabic strings for the `editor.*` keys (55 keys in both `packages/core/src/i18n/catalogs/en.ts` and `ar.ts`).

### OBX-105 The slash menu and the `[[` link menu

- **Status:** AS BUILT.
- **Parent / sub-features:** OBX. Parent OBX-101. Children: none.
- **What it does:** Typing `/` at a line start or after a space opens the block menu, and typing `[[` opens the link menu: page titles first, then that page's headings after `#`, then its blocks after `#^`. Choosing a row writes Markdown in place of the trigger.
- **Rules and edge cases:**
  1. Two detectors, one write. The editor's `detectTrigger` decides when a menu opens and where the popup goes (`packages/core/src/blocks/live-preview.ts` lines 247 to 268). The menu re-detects with `detectSlashTrigger` or `detectWikilinkTrigger` before writing, and a null there writes nothing (`useEditorMenus.tsx` lines 210 to 250; `slash.ts` lines 174 and 254).
  2. Slash trigger: the `/` must start the line or follow whitespace, the query has no whitespace, and the caret is not inside a code fence. `https://x` never opens it because the `/` follows a colon (`slash.ts` lines 147 to 193).
  3. Slash items are a fixed catalog of 14 rows, each carrying the Markdown that `importMarkdown` reads back as that block type (`slash.ts` lines 32 to 145). A block item must stand at the start of its line, so a non-blank prefix gets a newline first (`applySlashItem`, lines 227 to 235).
  4. Slash filtering: label prefix beats keyword prefix beats label substring beats keyword substring, ties keep menu order, and an empty query returns every row (`filterSlashItems`, lines 196 to 215). The translated label is matched as well as the English one.
  5. Wikilink trigger: `[[` on the current line, no bracket and no `|` inside the query (aliases are typed by hand), `^` only after a `#`, never inside a fence, and an existing `]]` right after the caret is reported so the insert does not double it (`slash.ts` lines 237 to 268).
  6. Title stage: the query searches pages after a 150 ms debounce, ranks exact title, then prefix, then the rest, each group by shorter title, keeps only kinds `doc` and `database`, and shows at most 8 rows (`rankPageTitles`, lines 331 to 366; `useEditorMenus.tsx` lines 185 to 208).
  7. A title the link form cannot hold is marked with a warning in the list, and choosing it shows the `editor.autocomplete.unlinkable` notice instead of inserting a link that would not read back (`useEditorMenus.tsx` line 232; `isLinkableTitle`, `slash.ts` lines 298 to 301).
  8. Heading stage: after `Title#`, rows are that page's headings, filtered by the needle with the same folding as link targets, each row hinting its level. After `[[#` the page is the one being edited (`splitWikilinkQuery`, lines 270 to 288). The heading list and its route are OLG-006.
  9. Block stage: after `Title#^`, rows are that page's blocks with an 80 character preview and a cap, and the written id is upper case (`applyLinkTarget`, `slash.ts` lines 410 to 433). The block list is OLG-006.
  10. A title that matches no page, or matches several pages equally, completes nothing further: the menu shows the loading, empty or ambiguous status instead of guessing (`useEditorMenus.tsx` lines 118 to 141).
  11. Anchors are fetched per target page, cached for the session of one trigger, and the cache is dropped when the trigger ends so an edit made meanwhile shows up (`useEditorMenus.tsx` lines 143 to 160). The route and its payload are OLG-006.
  12. Keyboard: ArrowDown and Tab step forward, ArrowUp steps back, both wrap; Enter chooses; Escape dismisses. The highlighted row is announced through `aria-activedescendant` on the editing surface, with ids `editor-slash-list-<i>` and `editor-link-list-<i>` (`moveMenuIndex`, `slash.ts` lines 324 to 328; `useEditorMenus.tsx` lines 253 to 283).
  13. A choice writes only the changed span, not the whole document, so the caret and the undo history stay where they were (`useEditorMenus.tsx` lines 217 to 249).
  14. The popup stays inside the viewport with an 8 px margin, opens above the caret when there is no room below, and in a right-to-left line it ends at the caret instead of starting there (`placeMenu`, `slash.ts` lines 368 to 407).
  15. Gap: there is no row to create a missing page, no alias completion, and no hover preview from the menu. Each of those is a separate feature id in `05-linking-knowledge`, not part of this surface.
- **Data:** none of its own. The anchor rows it lists are computed from blocks on read (`packages/db/src/repos/pages.ts` `storedPageAnchors`, line 128); OLG-006 records them.
- **API and events:** `GET /api/pages/:id/anchors?workspaceId=` returns `{ headings, blocks }` (`apps/web/src/server/handlers/pages/[id]/anchors/route.ts`, 14 lines; OLG-006 owns it). Page search reuses `GET /api/pages?q=` through `searchPages` in `apps/web/src/lib/pages-api.ts`.
- **UI:** `editor/menus/EditorMenuPopup.tsx` (116 lines), rendered by `PageWorkspace.tsx` at line 636.
- **Repo placement:** `packages/core/src/blocks/slash.ts`, `packages/core/src/pages/anchors.ts`, `apps/web/src/components/pages/editor/menus/useEditorMenus.tsx`, `editor/menus/EditorMenuPopup.tsx`.
- **Dependencies:** OBX-101, OBX-104; OLG-001 and OLG-006 (link syntax, anchor list); KNW-281 to KNW-283 (autocomplete and targets).
- **Acceptance:**
  - [ ] `/h1` at a line start replaces the trigger with `# ` and keeps the caret after it.
  - [ ] `/` after `https:` opens nothing.
  - [ ] `[[` lists at most 8 pages of kinds doc and database, exact titles first.
  - [ ] `[[Page#` lists that page's headings, and `[[Page#^` lists its blocks with the id written upper case.
  - [ ] Choosing a title that holds `#` shows the unlinkable notice and writes nothing.
  - [ ] Escape closes the menu and leaves the typed query in place.
- **Test plan:** `packages/core/tests/blocks-slash.test.ts` covers triggers, filtering and the writes; `apps/web/tests/live-preview-view.test.ts` covers the surface. Add a test for the ambiguous title status and one for the double-bracket guard.
- **Sources:** `slash.ts`, `useEditorMenus.tsx`, `anchors.ts`, the anchors route (read).
- **Baseline:** [x] shipped, with the three gaps in rule 15.
- **Arabic and RTL:** the title search folds with `normalizePageTarget`, which strips Arabic diacritics and unifies alef forms, so a typed `مقدمة` matches `مُقدِّمة`. Heading filtering uses the same folding. Popups take `dir` from the caret's block and mirror their placement in an RTL line (`placeMenu`), and every item label comes from the catalogs, which carry Arabic.
