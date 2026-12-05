# 49.02 Visual template builder: the editor

**Status:** reachable - `apps/web/src/components/blueprints/BlueprintStudio.tsx` exists and the import graph reaches it; `apps/web/tests/template-starters.test.ts` imports it; not driven in a browser.

Repo checked at branch head `docs/product-spec-1`. Template: `../00-entry-template.md`. Document model: `01-template-document-model.md`. Everything below is our design. The learner-side page designer is `../06-page-designer/`; this folder is the creator-side editor that produces packaged, updatable templates. Placement: web page `apps/web/app/template-studio/page.tsx` (new), components `apps/web/src/components/template-studio/` (new), core logic `packages/core/src/template-editor/` (new). The existing `apps/web/src/components/blueprints/BlueprintStudio.tsx` is the nearest authoring surface and is the style reference.

### VTB-200 Editor shell and the leader and follower split

- **Parent / sub-features:** root of the editor. Children VTB-200.1 (shell layout), VTB-200.2 (canvas frame), VTB-200.3 (message channel), VTB-200.4 (focus handoff)
- **What it does:** The editor has a leader (the panels and the command bus) and a follower (the canvas that draws the page). The canvas never edits the document itself. It reports what the creator pointed at and draws what the leader tells it to.
- **Rules and edge cases:**
  - 1. The canvas renders the template with the same renderer learners use (VTB-600), inside an isolated frame (an iframe on web and in the webview shells). A bug in a widget cannot take down the panels.
  - 2. The leader and the canvas talk through a typed message channel (`postMessage`). Messages are: `doc.patch` (leader to canvas), `selection.changed`, `hover.changed`, `text.edit.commit`, `drop.request` (canvas to leader).
  - 3. The canvas frame has no network access of its own and receives assets as blobs from the leader.
  - 4. Messages from any origin other than the editor's own are dropped and counted.
  - 5. If the canvas stops answering for 3 seconds the shell shows a "canvas stopped" banner and a reload button, and keeps the document safe (it lives in the leader).
  - 6. Layout: top bar (template name, breakpoint bar, preview, publish), left panel (add widgets, navigator), center canvas, right panel (inspector). On a phone the panels become sheets (VTB-270).
  - 7. Keyboard focus moves between panels and canvas with a defined order and a visible focus ring (VTB-640).
- **Data:** no persistent data. Editor view state (panel sizes, last breakpoint) in local storage per template.
- **API and events:** internal message channel only.
- **UI:** states: loading, ready, canvas stopped, document invalid (shows the first error with a jump link), read-only (an older release opened for viewing).
- **Repo placement:** `apps/web/app/template-studio/page.tsx` (new), `apps/web/src/components/template-studio/EditorShell.tsx` (new), `CanvasFrame.tsx` (new), core `template-editor/messages.ts` (new).
- **Dependencies:** VTB-100, VTB-600.
- **Acceptance:**
  - [ ] A throwing widget in the canvas leaves the panels usable.
  - [ ] A message from a foreign origin is dropped.
  - [ ] Canvas restart restores selection and scroll.
- **Test plan:** unit (message schema), UI (Playwright: crash a widget, reload), manual script (keyboard tour).
- **Sources:** The leader and follower split, the iframe and message passing are described in Webstudio's architecture article ("Sandboxing on Canvas", verified) and in a third-party summary (https://deepwiki.com/webstudio-is/webstudio/4.1-builder-and-canvas-architecture, not checked against source). Our message names and rules are our own.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** The shell mirrors. The left and right panels swap sides in RTL, and the canvas keeps the template's own direction, which can differ from the shell's.

### VTB-210 Commands, patches and undo

- **Parent / sub-features:** child of VTB-200. Children VTB-210.1 (command), VTB-210.2 (patch), VTB-210.3 (transaction), VTB-210.4 (history), VTB-210.5 (autosave)
- **What it does:** Every edit is a named command that produces a patch. Patches are applied to the document, sent to the canvas, saved, and kept for undo. This is the one path for all changes.
- **Rules and edge cases:**
  - 1. A **command** has a name, validated input, and a function that returns a **patch**: a list of operations `{op: add|replace|remove, path, value}` over the flat document (JSON Patch shape, RFC 6902, with paths as arrays).
  - 2. A **transaction** groups the patches of one user action (moving a node touches the old parent, the new parent and the node). Undo reverts the whole transaction.
  - 3. Each patch is stored with its inverse patch, so undo does not recompute.
  - 4. The history keeps the last 200 transactions per editing session, proposal. Closing the editor clears it; the draft itself is saved.
  - 5. Typing in a text node merges into one transaction until a pause of 800 ms or a blur, proposal.
  - 6. A patch that would make the document invalid (VTB-100 rules) is rejected before it applies, with the failing path, and nothing changes.
  - 7. Autosave writes the draft after each transaction, debounced at 500 ms and forced on blur and on close. The save state is shown: saved, saving, failed (VTB-280).
  - 8. A failed save keeps the patches in memory and retries with backoff. The creator can export the draft file at any time (VTB-440).
  - 9. Patches carry `actor` and `time`, so a later collaboration feature (VTB-290) can merge them.
  - 10. Redo is cleared by any new transaction after an undo.
- **Data:** `template_drafts` row (document JSON, `revision` integer, `updated_at`). History is in memory.
- **API and events:** events `template.draft.saved`, `template.draft.save_failed`.
- **UI:** undo and redo buttons and keyboard shortcuts (Ctrl or Cmd Z, Shift Z); a history popover listing the last 20 command names.
- **Repo placement:** core `template-editor/commands.ts`, `patch.ts`, `history.ts` (new); db repo `packages/db/src/repos/template-drafts.ts` (new); schema and migration (new, placeholder number).
- **Dependencies:** VTB-100.
- **Acceptance:**
  - [x] Apply then undo returns the document to an identical value (deep equal) for every command. (`template-editor.test.ts` add/undo/redo and the property test over seeds.)
  - [x] A move is one undo step. (`template-editor.test.ts`.)
  - [x] An invalid patch changes nothing. (`template-editor.test.ts` rejects bad paths atomically.)
  - [x] Autosave survives a reload. (Drafts store on the device: `template-widgets.test.ts` round trip and unreadable-data handling; the studio loads them on mount.)
  - [x] The inverse of every inverse equals the original patch. (`template-editor.test.ts` normalizes add onto an existing key and checks the double inverse.)
- **Test plan:** unit (property test: random command sequences, undo all returns the start), handler (draft save, revision conflict), UI.
- **Sources:** Webstudio's article describes JSON patches for sync and an undo layer on top of Immer and Nanostores that groups changes into transactions (https://webstudio.is/blog/webstudios-architecture-an-overview, verified). We use patches and transactions as ideas; the implementation is ours and uses no part of their libraries' code beyond what a normal dependency would be. Whether to adopt the open source Immer library as a dependency is a decision for the implementer and is checked against the repo's dependency rules (`unknown`).
- **Baseline:** `[x]` commands, patches, undo, autosave and the property test shipped on this branch.
- **Arabic and RTL:** Shortcut keys are the same in RTL. Undo and redo button order mirrors.

### VTB-220 Canvas, breakpoint bar and preview

- **Parent / sub-features:** child of VTB-200. Children VTB-220.1 (zoom), VTB-220.2 (width presets), VTB-220.3 (preview mode), VTB-220.4 (learner state preview)
- **What it does:** Shows the page at a chosen width, lets the creator switch breakpoint, and previews the page as a learner would see it, including with sample learner data.
- **Rules and edge cases:**
  - 1. Selecting a breakpoint sets the canvas width and makes new style edits apply to that breakpoint (VTB-241 shows which).
  - 2. Zoom 25 to 200 percent. Zoom is view state, not stored in the document.
  - 3. Preview mode hides editor outlines and handles, and makes widgets interactive.
  - 4. Sample data: the creator picks a sample profile (empty learner, new learner with 10 cards due, heavy learner with 500 due) so bindings can be checked with realistic numbers. Sample data is fixed fixtures, never the creator's real study data.
  - 5. The creator can toggle the template direction (LTR, RTL) and language in the preview.
  - 6. Preview of an update (VTB-520) can open a released installed copy next to the draft.
- **Data:** view state only.
- **API and events:** none.
- **UI:** states: empty page, loading data sources, sample data on, preview on.
- **Repo placement:** `template-studio/BreakpointBar.tsx`, `PreviewControls.tsx` (new); fixtures in core `template-runtime/sample-profiles.ts` (new).
- **Dependencies:** VTB-130, VTB-200, VTB-600.
- **Acceptance:**
  - [x] Changing breakpoint changes canvas width and edit target. (`template-studio.test.ts` maps the three preview widths 390/820/1280 to `base`/`tablet`/`desktop` through `activeBreakpointId`, and shows a style edit made at the desktop preset reading back on desktop only while the phone preset keeps the base value.)
  - [x] Zoom runs 25 to 200 percent and stays view state. (`template-studio.test.ts` finds the zoom control with its 25 to 200 options, and the editor renders the canvas at `zoom:100%` while the document itself carries no zoom.)
  - [~] Preview mode hides editor outlines and makes widgets interactive. (The toggle renders with `aria-pressed`, the canvas carries `data-preview`, and preview mode swaps `TemplateRender` for `TemplateActionHost`, which runs validated tap actions. The browser pass in `apps/web/tests/ui/template-builder.spec.ts` has not run in CI yet.)
  - [~] The creator can set the preview direction. (A direction control offers follow-template, LTR and RTL and sets `dir` on the canvas; not yet checked in a browser.)
  - [x] Sample profile changes bound values. (`sampleSource` fixtures in `template-runtime/sample-profiles.ts`; the preview has a sample data control and `apps/web/tests/template-render-bindings.test.ts` shows the same bound prop reading 3 and then 120. The empty profile answers `empty`, so a widget shows its empty state instead of a zero.)
  - [x] RTL preview mirrors the page. (`TemplateRender` takes dir from the template language via `languageDirection`.)
- **Test plan:** UI, visual (three widths, two profiles).
- **Sources:** Webstudio's breakpoint bar at the top of the canvas is described on its breakpoints page (https://docs.webstudio.is/university/foundations/breakpoints, verified). Sample profiles are our design.
- **As built:** the canvas header has a sample data control (none, empty learner, new learner with 10 due, heavy learner with 500 due) wired to the renderer's data env; profiles are fixed fixtures. The size tabs now offer phone, tablet and desktop, and the width comes from `DEVICE_PREVIEW_WIDTHS` through `activeBreakpointId`, so the style panel edits the breakpoint the width lands on. Zoom is a 25 to 200 percent select applied as the canvas `zoom` style, held in component state and never written to the document. Preview mode is a toggle that swaps the renderer for `TemplateActionHost`, so tap actions run and the page behaves as a learner's copy; the direction select sets `dir` on the canvas and defaults to following the template. The controls sit in the preview panel header in `TemplateEditor.tsx` rather than the new `PreviewControls.tsx` the placement note names, because the panel header already holds the sample control and the size tabs. Rule 6 (open a released copy beside the draft) belongs to VTB-520 and is still open.
- **Baseline:** `[~]` sample profiles, width presets, zoom and preview mode shipped; the direction toggle ships but the in-browser check is pending, and rule 6 is open.
- **Arabic and RTL:** Rule 5.

### VTB-230 Navigator

- **Parent / sub-features:** child of VTB-200. Children VTB-230.1 (tree), VTB-230.2 (drag reorder), VTB-230.3 (search), VTB-230.4 (hidden and locked markers)
- **What it does:** A tree of the page's nodes with names, so the creator can select, reorder, hide, lock and rename without clicking on the canvas.
- **Rules and edge cases:**
  - 1. Rows show the label or the kind name, a kind icon, hidden and locked markers, and a part badge.
  - 2. Drag to reorder or move into a node that accepts children. A drop that would break a rule (leaf target, cycle) shows a not-allowed cursor and a reason in the live region.
  - 3. Keyboard: arrows to move selection, Alt plus arrows to move the node, Enter to rename, Delete to delete. All are commands (VTB-210).
  - 4. Search filters rows by label, kind or text content.
  - 5. A tree with more than 300 visible rows uses windowing (`apps/web/src/lib/use-windowed-list.ts` is the starting point).
  - 6. Deleting a node that other nodes bind to (a variable's scope node) asks first and lists what breaks.
- **Data:** view state only.
- **API and events:** none.
- **UI:** states: empty page, large tree, search with no results.
- **Repo placement:** `template-studio/Navigator.tsx` (new).
- **Dependencies:** VTB-110, VTB-210.
- **Acceptance:**
  - [ ] Every mouse action has a keyboard path.
  - [x] Windowed tree keeps selection visible. (`apps/web/tests/template-nav-window.test.ts` proves a tree over 300 rows renders a slice instead of every row; an effect scrolls the selected row into the window. The scroll-into-view itself has no DOM test yet.)
  - [~] Enter renames the selected row, Escape cancels. (The tree's Enter opens an input on the row, Enter or blur commits through the `setLabel` command and Escape drops the draft; `apps/web/tests/ui/template-builder.spec.ts` exercises it in the browser pass, which has not run yet.)
  - [~] Drag to reorder, with a refusal reason for a drop that would break a rule. (`checkDrop` in `template-editor/tree.ts` refuses a row onto itself, into its own subtree, inside a widget that takes no children, beside a page root and back where it already sits, and returns the adjusted parent and index otherwise; `packages/core/tests/template-nav-drop.test.ts` covers each reason plus a cross-parent move. The tree rows are draggable and the refusal shows in a live region. The drag itself has not run in a browser yet.)
  - [x] Search filters rows by label, kind or text content. (`searchTree` in `template-editor/tree.ts` matches a row's label, its kind name and its own text props, and returns the matches plus the ancestors that keep them reachable; `packages/core/tests/template-nav-search.test.ts` covers label, kind and text matches, the ancestor rows, an empty query and a query with no match. The navigator puts a search box over the tree and says when nothing matches.)
  - [x] Delete lists broken bindings. (`bindingsBrokenByDelete` in `template-doc/bindings.ts`; the editor asks first with `template.nav.deleteBreaks` and only deletes on confirm. `packages/core/tests/template-bind-commands.test.ts`.)
- **Test plan:** UI (keyboard-only reorder), unit (drop validity).
- **Sources:** our design. Webstudio's builder has a navigator panel on the left and its layout is summarized in the DeepWiki page above (third-party).
- **As built:** tree rows show label, kind name, locked and hidden markers and the part badge; arrows move selection, Alt plus arrows reorder, Delete removes; a page over 300 rows windows through `use-windowed-list`. Deleting a node that bindings depend on asks first and lists each binding. A search box above the tree filters rows by label, kind or text content and keeps the ancestors of each match, so a match deep in the page still shows inside its tree; Escape clears it and a query with no match says so rather than showing an empty panel. Windowing counts the filtered rows, not the whole page. Rows are draggable: the drop position comes from where in the row the pointer is (top edge before, middle inside, bottom edge after), a refused drop says why in a live region, and a drop that is allowed runs the move command. A row that is being dragged dims, and the target row shows an inset line or a ring for the position it would take. Enter turns the selected row into an input for its label: Enter or leaving the field commits, Escape drops the draft, and an empty label falls back to the widget's name.
- **Baseline:** `[~]` tree, windowing, search, drag reorder, the rename key and the delete check shipped; the browser pass over the drag and the rename is open.
- **Arabic and RTL:** Tree indentation uses inline-start. Arrow keys for expand and collapse swap in RTL.

### VTB-240 Inspector

- **Parent / sub-features:** child of VTB-200. Children VTB-240.1 (settings tab), VTB-240.2 (style tab), VTB-240.3 (bindings tab), VTB-240.4 (lock tab)
- **What it does:** The right panel for the selected node: its settings from the registry, its styles, its bindings and its lock state.
- **Rules and edge cases:**
  - 1. The settings tab is generated from the widget registry entry (VTB-300): one control per declared prop, typed, with help text and limits.
  - 2. Invalid input shows its error under the control and does not apply.
  - 3. When several nodes are selected, only props they share are shown and edits apply to all as one transaction.
  - 4. Every control has a label for screen readers (VTB-640).
  - 5. A reset action returns a prop to its registry default.
- **Data:** none.
- **API and events:** none.
- **UI:** states: nothing selected (shows page settings), one node, many nodes, locked node (read-only with reason).
- **Repo placement:** `apps/web/src/components/template-studio/TemplateEditor.tsx`.
- **Dependencies:** VTB-300, VTB-140.
- **Acceptance:**
  - [x] Controls come from registry schema, not hand written per widget. (`PropControl` builds every control from `entry.props`; `template-widgets.test.ts` checks every default passes its own check.)
  - [x] Multi-select edit is one undo step. (Shift/⌘ click in the navigator; `setHiddenMany`/`setLockMany`/`removeMany` merge the single-node patches into one command, `template-multi-select.test.ts`.)
  - [x] Locked node is read-only. (A part instance is read-only in the inspector with its reason shown; its contents are edited once in the part, and Detach copies them into the page.)
- **Test plan:** unit (schema to controls), UI.
- **Sources:** Webstudio's component metadata lets the builder generate its settings from a declaration (architecture article, "Native extensibility", verified, API described as unstable). Our registry format is ours.
- **Baseline:** `[x]` implemented in `apps/web/src/components/template-studio/TemplateEditor.tsx`.
- **Arabic and RTL:** Panel mirrors. Numeric inputs use the learner locale digits only in preview, never in stored values.

### VTB-241 Style tab

- **Parent / sub-features:** child of VTB-240. Children VTB-241.1 (style source bar), VTB-241.2 (property sections), VTB-241.3 (value inputs)
- **What it does:** Edits styles for the selected node at the active breakpoint and state, with the style source bar showing which layer receives the edit.
- **Rules and edge cases:**
  - 1. The style source bar lists the node's layers in merge order (VTB-120). The active layer is highlighted and is where edits go.
  - 2. A property set at a lower breakpoint shows as inherited, with the breakpoint it comes from. Editing it creates an override at the active breakpoint.
  - 3. Creating a token from a local layer moves its declarations to a new named layer and attaches it. Nothing else changes visually (a test checks the rendered output is identical before and after).
  - 4. Value inputs accept units and token references. Arrow keys step values. An out-of-range value is clamped with a notice (VTB-121 rule 7).
  - 5. Only properties on the allowed list appear.
  - 6. A "show effective style" view shows the merged result and which layer won each property.
- **Data:** none.
- **API and events:** commands from VTB-210.
- **UI:** states: no override, inherited, overridden, token attached, token missing (red marker).
- **Repo placement:** `template-studio/StyleTab.tsx`, `StyleSourceBar.tsx` (new).
- **Dependencies:** VTB-120, VTB-121, VTB-130.
- **Acceptance:**
  - [x] Turning a local layer into a token leaves rendering identical. (`packages/core/tests/template-style-sources.test.ts` resolves the node at 390, 820 and 1280 before and after `tokenizeLocalLayer`, gets the same values, and reparses the patched document; the token is registered in `doc.tokens` and the local layer is gone.)
  - [x] Inherited vs overridden is shown per property. (`readStyleField` labels each field `Set here`, `Inherited` or `Not set` against the layer being edited, and returns the layer id and breakpoint it is set on; `template-style-sources.test.ts` reads the same property against a token layer and against the node's own layer and gets `local` and then `inherited`. The style section renders those labels; the browser pass is still pending.)
  - [x] Effective style names the winning layer. (`explainNodeStyle` in `template-editor/style-sources.ts` returns the winning layer, its type, its token name and its breakpoint for every property; it is built from `winningDeclarations`, the same ranking `resolveNodeStyle` uses, and the test asserts the two agree property for property. A value pointing at an undefined token is flagged `missingToken`.)
- **Test plan:** unit (merge explanation), visual (before and after token creation), UI.
- **Sources:** Webstudio style panel and style sources: https://docs.webstudio.is/university/foundations/style-panel (read in search excerpt only; page body not fully read, so details beyond "style source bar with local, token and tag sources" are unverified) and the design tokens page (verified).
- **As built:** the style section starts with a source bar that lists the node's layers in merge order (widget defaults first, then its own refs) and marks the layer an edit goes to. A local layer with declarations can be named and turned into a token from the bar, which moves the declarations to a `token` layer, registers it in `doc.tokens` and repoints the node, so nothing changes on the canvas. "Show effective style" lists every resolved property with the value, the layer that won it and the breakpoint it came from, and marks a value whose token is missing. The bar and the effective view live in `StyleSection.tsx` rather than the new `StyleTab.tsx` and `StyleSourceBar.tsx` the placement note names, because the style controls were already there. Every chip that belongs to the node is a button: picking one makes it the layer edits go to, so a token layer can be edited directly and the field labels switch from `Set here` to `Inherited` with it. Widget default layers are listed but not pickable, because a node cannot edit a shared layer. After a token is created the token layer becomes the edit target on its own. A value typed outside a field's range is clamped by the command and the field says which value it kept, instead of failing silently. A length field carries a unit select (px, rem, em, percent) that rewrites the value in the chosen unit, and a field whose property a token declares offers a token picker, so the field can point at a token instead of a literal; a field that points at a token shows the token's name in place of the number, and clearing it goes back to a value. The token picker only lists tokens that declare that property, so a color token can never land on a text size.
- **Baseline:** `[~]` source bar, token creation, layer-target switching and effective style shipped; the browser and visual check is open.
- **Arabic and RTL:** Spacing controls are labeled "start" and "end", not left and right. The source chips use logical margin classes and `dir="auto"` on token names.

### VTB-250 Adding and arranging widgets

- **Parent / sub-features:** child of VTB-200. Children VTB-250.1 (insert menu), VTB-250.2 (drag from panel), VTB-250.3 (paste), VTB-250.4 (copy between templates)
- **What it does:** Adds widgets from a categorized list, by drag, by click and by keyboard, and copies widgets between pages and templates.
- **Rules and edge cases:**
  - 1. The insert menu lists registry kinds by category with a search box. A kind the template's schema does not support is not listed.
  - 2. A drop target shows where the node will land. Invalid targets are refused with a reason.
  - 3. Copy puts a transfer payload on the clipboard: the nodes, their styles and tokens they use, their bindings and the assets they reference, with new ids on paste. Pasting into another template never carries over variables the target lacks without asking.
  - 4. A payload from outside the app is validated like any document (VTB-100) before it applies.
  - 5. Paste of a payload larger than the node limits is refused.
- **Data:** clipboard payload JSON (schema versioned).
- **API and events:** commands `insertNode`, `pasteNodes`.
- **UI:** states: empty page (shows the starter chooser), drag over invalid target.
- **Repo placement:** `template-studio/InsertMenu.tsx` (new), core `template-editor/transfer.ts` (new).
- **Dependencies:** VTB-210, VTB-300.
- **Acceptance:**
  - [x] Paste assigns new ids and keeps relative structure. (`packages/core/tests/template-transfer.test.ts`: the pasted copy has a fresh id, the same props and a fresh parent link; a colliding id is never reused.)
  - [x] Unsafe payload rejected. (Same file: a payload without our version marker or without nodes is refused, and a payload that fails document validation is refused before anything applies.)
  - [x] Cross-template paste lists missing variables. (`pasteTransfer` returns `missing-variables` with the ids; the editor shows `template.transfer.missing` and offers "Paste without those bindings", which drops only those bindings.)
- **Test plan:** unit (transfer round trip), UI.
- **Sources:** Webstudio documents a copy and paste payload for style groups between projects (https://docs.webstudio.is/university/mcp, verified for that one case). The full node payload is our design.
- **As built:** core `template-editor/transfer.ts` (payload with nodes, local style layers, the tokens those styles reference, scoped variables, bindings and referenced assets; paste rewrites ids, validates the result as a document, and reports missing variables). The editor copies the selection with Ctrl/Cmd+C into a per-device payload and pastes with Ctrl/Cmd+V, asking first when a variable is missing. The insert menu still lists every kind without a search box, and drag-from-panel is still open.
- **Baseline:** `[~]` copy and paste shipped; insert-menu search and drag are still open.
- **Arabic and RTL:** Drop indicators use logical sides.

### VTB-260 Starters and learning-aware scaffolds

- **Parent / sub-features:** child of VTB-200
- **What it does:** Gives a creator a good start: starter templates built on the learning engine (spaced review dashboard, study plan, exam countdown), so a new template is already tied to the learning science core.
- **Rules and edge cases:**
  - 1. Starters are bundled with the app as ordinary template documents, installed read-only and copied on use.
  - 2. At least these starters: blank, daily review dashboard, subject hub with notes and decks, exam preparation plan.
  - 3. A starter shows which learning widgets it uses and what each does in plain words.
  - 4. The editor warns, never blocks, when a template has no widget that records study activity (a notes-only template is out of scope for the product rules in `00-README.md`).
- **Data:** bundled files under `apps/web/public/template-starters/` (new, `unknown` whether public assets are the right place).
- **API and events:** none.
- **UI:** starter chooser on a new template and on an empty page.
- **Repo placement:** `template-studio/StarterChooser.tsx` (new), starters in `packages/core/src/template-doc/starters/` (new).
- **Dependencies:** VTB-300.
- **Acceptance:**
  - [x] Each starter validates and renders on all three breakpoints. (`apps/web/tests/template-starters.test.ts` renders blank, review dashboard, subject hub and exam plan at 360, 800 and 1200 px; every starter now carries base, tablet and desktop breakpoints.)
  - [x] The no-learning-widget warning appears for a notes-only page. (`recordsStudyActivity` in the widget registry; the editor shows `template.warn.notesOnly` and never blocks save or release.)
- **Test plan:** unit (starters validate), visual.
- **Sources:** our design. Relates to `../06-page-designer/39-page-templates.md` (DSG-3900, learner-side starting layouts).
- **As built:** starters blank, review dashboard, subject hub and exam plan in `packages/core/src/template-editor/starters.ts`, each with three breakpoints and a `uses` list the chooser turns into plain words. Registry entries carry `descKey` and `recordsActivity`. Bundled as code, not files under `public/`, because a starter is built from the same commands a creator uses.
- **Baseline:** `[~]` starters, chooser labels and the notes-only warning shipped; Arabic starter copy and the RTL render test are still open.
- **Arabic and RTL:** Every starter has Arabic strings (VTB-132) and passes an RTL render test.

### VTB-270 The editor on a phone

- **Parent / sub-features:** child of VTB-200
- **What it does:** Lets a creator make light edits on a phone: text, images, reordering and publishing, with the full style tools available but not the main target.
- **Rules and edge cases:**
  - 1. Below 700 px the panels become bottom sheets and the canvas fills the screen.
  - 2. Touch: long press to select, drag handle to move, two-finger pan on the canvas. Touch targets are at least 44 px.
  - 3. With the soft keyboard open the canvas scrolls the edited node into view.
  - 4. Publishing from a phone is allowed. The publish checklist (VTB-430) is the same.
  - 5. Pen input moves nodes the same as touch, and does not draw (drawing is a widget, not an editor mode).
- **Data:** none.
- **API and events:** none.
- **UI:** states: keyboard open, sheet open, offline.
- **Repo placement:** responsive styles in the shell components; Android shell is `apps/native/src-tauri/gen/android`.
- **Dependencies:** VTB-200.
- **Acceptance:**
  - [ ] All editor actions reachable by touch.
  - [ ] Keyboard never hides the edited node.
- **Test plan:** Playwright with a phone viewport, manual script on an Android device (not run here).
- **As built:** tree rows and insert controls carry a 44px minimum touch height (`min-h-11`, and the window row height matches), the phone layout keeps every pane reachable through the tabs, and `apps/web/tests/ui/template-builder.spec.ts` drives the editor at 1440 and 390 px in English and Arabic, light and dark, asserting the 44px row height and capturing `ui-screenshots/` evidence. Long press, drag handle, two-finger pan and keyboard-open scrolling are still open; both acceptance boxes stay unticked until the CI run passes and the screenshots are inspected.
- **Sources:** our design. Relates to `../16-mobile-native-accessibility/`.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Sheets slide in from the inline-end edge.

### VTB-280 Save state, validation and publish readiness

- **Parent / sub-features:** child of VTB-200. Children VTB-280.1 (save state), VTB-280.2 (problems panel), VTB-280.3 (readiness)
- **What it does:** Shows whether the draft is saved and lists every problem that blocks or warns before a release.
- **Rules and edge cases:**
  - 1. Problem levels: error (blocks publish), warning (does not block), info.
  - 2. Each problem names a node or setting and has a "go to" action.
  - 3. Errors include: invalid document, unknown widget kind, missing alt text, unresolved binding type, asset over limit, contrast failure on a default state (VTB-640), missing change note (VTB-520).
  - 4. Warnings include: untranslated strings, no learning widget, nodes hidden on every breakpoint, unused tokens.
  - 5. The problems panel updates within 300 ms after a transaction for documents under 5,000 nodes (proposal).
- **Data:** computed, not stored.
- **API and events:** event `template.readiness.changed`.
- **UI:** problems badge on the top bar, panel with filter by level.
- **Repo placement:** `apps/web/src/components/template-studio/TemplateEditor.tsx`, `apps/web/src/components/template-studio/ReleasePanel.tsx`.
- **Dependencies:** VTB-100, VTB-640.
- **Acceptance:**
  - [x] Each listed error blocks publish. (The editor lists publish-mode errors and disables release creation while any exist.)
  - [x] Each problem has a working go-to. (Clicking a readiness row selects the offending node and opens settings.)
- **Test plan:** unit (problem finders), UI.
- **Sources:** our design.
- **Baseline:** `[x]` implemented in `apps/web/src/components/template-studio/TemplateEditor.tsx` and `apps/web/src/components/template-studio/ReleasePanel.tsx`.
- **Arabic and RTL:** Problem text is localized with the app.

### VTB-290 Collaboration later: patch format as the contract

- **Parent / sub-features:** child of VTB-200
- **What it does:** Does not build live co-editing. It fixes the rules that make it possible later, so the first wave does not paint us into a corner.
- **Rules and edge cases:**
  - 1. Patches carry `actor`, `time` and a per-actor sequence number from the first release of the editor.
  - 2. Node ids are random and never reused, so two creators' inserts cannot collide.
  - 3. The draft stores `revision`. A save with a stale revision is refused and the editor offers to reload, never overwrites silently.
  - 4. Two devices of the same creator editing the same draft fall under rule 3.
  - 5. A real-time merge approach (a CRDT or operational transform) is a separate decision. Webstudio's own article says it did not finish real-time collaboration and its issue tracker lists conflict resolution as open research (https://webstudio.is/blog/webstudios-architecture-an-overview, https://github.com/webstudio-is/webstudio/issues/46, verified). We do not claim a design for it.
- **Data:** `revision` on `template_drafts`.
- **API and events:** event `template.draft.conflict`.
- **UI:** conflict dialog with reload and export-my-copy.
- **Repo placement:** core `template-editor/patch.ts`, db repo `template-drafts.ts`.
- **Dependencies:** VTB-210.
- **Acceptance:**
  - [ ] A stale save is refused.
  - [ ] Exporting my copy yields a valid document file.
- **Test plan:** handler (two saves, one stale).
- **Sources:** as listed. Our design.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Dialog mirrors.
