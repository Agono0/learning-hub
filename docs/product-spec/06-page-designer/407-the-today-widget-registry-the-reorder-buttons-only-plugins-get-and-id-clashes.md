# 06.407 Page designer: the Today widget registry, the reorder buttons only plugins get and id clashes

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The registry is `BUILT_IN_WIDGETS`, `PluginWidget` and `useDashboardWidgets` in `apps/web/src/components/dashboard/widgets.tsx` (lines 788 to 960). The page that lays the widgets out is `apps/web/app/page.tsx` (the `move` function at line 100, the row builder at line 164 and the grid at line 255). The plugin contribution type is `DashboardWidgetContribution` in `packages/core/src/plugin.ts`, and the contributions route is `apps/web/src/server/handlers/plugins/contributions/route.ts`. The catalog and bindings design (including the stored order key) is `06-widget-catalog-and-bindings.md`, and the widgets themselves are `403` to `406` in this folder. This file covers how the registry behaves today. All claims are a reading of the code and nothing was run.

### DSG-40700 Reorder buttons that exist only for plugin widgets

- **Parent / sub-features:** child of DSG-40600, children DSG-40700.1 (the flag), DSG-40700.2 (the buttons), DSG-40700.3 (the reset)
- **What it does:** Sets who can move a widget on the Today page.
- **Rules and edge cases:**
  - 1. A widget shows its "Move earlier" and "Move later" buttons only when `chrome` is true. The page builds each entry with `chrome: Boolean(w.chrome)`.
  - 2. The type comment says `chrome` will "hide the reorder chrome" so the stats row keeps its clean look, which reads as if true means no buttons. The page does the opposite, since true shows them. None of the 12 built-in definitions sets it, and the only place in the file that sets it to true is the plugin widget mapping (line 897). So the built-in widgets have no buttons, and the plugin widgets do.
  - 3. The file header says the learner "can reorder everything". For a person with no plugins, nothing on the page can be moved, while the "reset order" button and the saved order key both exist. The reset has nothing to undo.
  - 4. A plugin widget's button swaps its id with the neighbor in the full order list. The neighbor may be a built-in, so a plugin can be moved past the stats row or the review loop, and the built-in cannot be moved back.
  - 5. The buttons show on hover (and always on a coarse pointer). A keyboard user reaches them by tab only after the hover state or focus is on the group (no `focus-within` rule was seen in the markup, unverified).
  - 6. Every widget gets the buttons, and a widget can opt out with a flag named for what it does (`fixed`). The page and the type comment then agree.
  - 7. The disabled test for "Move earlier" is `rowIdx === 0 && cell.id === order[0]`, and for "Move later" it is `cell.id === last`. A half width widget in the second cell of a row is tested the same way as a first cell.
- **Data:** the order list in the browser's local storage.
- **API and events:** none.
- **UI:** the buttons on each widget and the reset button.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/page.tsx`.
- **Dependencies:** DSG-40600, DSG-006.
- **Acceptance:**
  - [ ] Built-in widgets can be moved.
  - [ ] A `fixed` flag opts a widget out.
  - [ ] The type comment matches the flag.
  - [ ] The buttons show on keyboard focus.
  - [ ] A test lists which widgets have buttons.
- **Test plan:** component test (render the page with no plugins and count the move buttons), manual script (tab through the page with a keyboard).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/page.tsx`.
- **Baseline:** `[x]` the `chrome` test on the page, the single true assignment for plugin widgets, the 12 built-ins with no flag and the `reset` control as read; `[ ]` buttons for built-ins, a `fixed` flag and keyboard focus. The missing buttons are a reading of the code and the page was not opened.
- **Arabic and RTL:** The up and down arrows are the same in RTL. The labels "Move X earlier" are translated with the widget title inside.

### DSG-40701 A plugin that takes the id of a built-in widget

- **Parent / sub-features:** child of DSG-40700, children DSG-40701.1 (the map), DSG-40701.2 (the check), DSG-40701.3 (the namespace)
- **What it does:** Sets what happens when two widgets share an id.
- **Rules and edge cases:**
  - 1. The hook builds one list of built-ins followed by the plugin widgets and turns it into a `Map` by id. A `Map` built from pairs keeps the last value for a repeated key, so a plugin widget with the id `stats` replaces the Stats widget in the page (a reading of the language rule, not run).
  - 2. The contribution type says the id is "namespaced by convention", for example `plugin-id.widget`. Nothing seen in the loader checks it for dashboard widgets. The loader checks that plugin names are unique and valid, and the widget ids are pushed into an array by the plugin's own setup.
  - 3. Two plugins with the same widget id also collapse to the last one. The first is gone with no message.
  - 4. A replaced widget also replaces its span and its title, so the page loses a first party widget because of a plugin the person installed.
  - 5. The order key stores ids only. A plugin removed later leaves its id in the saved list, and the hook skips ids it does not know, which is correct, and the saved list keeps growing with ids it never prunes.
  - 6. The hook rejects a plugin widget whose id has no dot or clashes with a built-in id, logs it once with the plugin name, and keeps the built-in.
  - 7. A test registers a plugin widget with the id `stats` and expects the built-in to remain.
- **Data:** none new.
- **API and events:** `GET /api/plugins/contributions`.
- **UI:** none, other than the log line.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/plugin-loader.ts`.
- **Dependencies:** DSG-40700.
- **Acceptance:**
  - [ ] A built-in id cannot be taken by a plugin.
  - [ ] A repeated plugin id is reported.
  - [ ] The saved order drops unknown ids on write.
  - [ ] The namespace rule is checked.
  - [ ] A test covers a clash with `stats`.
- **Test plan:** unit (build the list with a clashing id), manual script (a test plugin with the id `agenda`).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/plugin.ts`, `packages/core/src/plugin-loader.ts`.
- **Baseline:** `[x]` the `Map` built from the combined list, the "by convention" comment and the unpruned stored list as read; `[ ]` a clash check and a prune. The loader's check on widget ids was looked for and not found.
- **Arabic and RTL:** None.

### DSG-40702 A wrapper component that is new on every render

- **Parent / sub-features:** child of DSG-40700, children DSG-40702.1 (the identity), DSG-40702.2 (the state), DSG-40702.3 (the fix)
- **What it does:** Sets how plugin widgets are mounted.
- **Rules and edge cases:**
  - 1. For each plugin widget the hook builds a `WidgetDef` whose `component` is a function declared inside the `map` callback (`PluginWidgetWrapper`). The `map` runs on each render of the hook, so each render gives each plugin widget a new function.
  - 2. React identifies a component type by function identity. A new function means a different type, so the old widget is unmounted and a new one is mounted whenever the page renders. The page re-renders on the 30 second dashboard poll and on every reorder (per the comment in `app/page.tsx`).
  - 3. The data query uses the cache key `['plugin-widget', id]` with a stale time of 60 seconds, so the data comes back at once, and the visible cost is a remount (a flash for the skeleton free content, and a loss of any hover state). A plugin that keeps state inside its widget cannot, since the widget is declarative and has none.
  - 4. The error boundary around each widget is keyed by id, so it is not reset by this.
  - 5. A test renders the hook twice and expects the same component identity for a plugin widget.
  - 6. The wrapper is memoized by widget id, or the `PluginWidget` takes the definition through a prop, with one stable component type.
  - 7. This is a reading of React's rules. It was not profiled, and the effect may be small.
- **Data:** none.
- **API and events:** none.
- **UI:** plugin tiles on the Today page.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40701.
- **Acceptance:**
  - [ ] A plugin widget keeps one component type.
  - [ ] A re-render does not remount it.
  - [ ] A test checks identity across two renders.
  - [ ] The poll does not flash a plugin tile.
  - [ ] A profile shows no remount.
- **Test plan:** unit (the identity test), manual script (watch a plugin tile through two polls with the React profiler on).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/page.tsx`.
- **Baseline:** `[x]` the inline function in the `map`, the 30 second poll and the id keyed boundary as read; `[ ]` a stable type. The remount is a reading, not profiled.
- **Arabic and RTL:** None.

### DSG-40703 What a plugin widget may show and what it checks first

- **Parent / sub-features:** child of DSG-40700, children DSG-40703.1 (the data), DSG-40703.2 (the link), DSG-40703.3 (the limits)
- **What it does:** Sets the contents of a plugin tile.
- **Rules and edge cases:**
  - 1. The widget shows the title, then either the first six items of `{ items: [{ title, detail }] }` fetched from `dataHref`, or the description when there is no `dataHref`. The items are text only, in a list with truncation, so markup in a title is shown as text.
  - 2. The list is cut at six with no "more" link. The cut is silent.
  - 3. An empty answer and a failed answer both read "Nothing from the plugin yet." The query's error is not read, so a plugin whose endpoint is down looks like a plugin with no data.
  - 4. The `href` makes the whole tile a link. A plugin chooses the destination, and the type says only "where a click on the widget header routes". The value is not checked here against a list of in-app paths. A value that starts with a scheme other than http is passed to the link component (not tested).
  - 5. `dataHref` goes to the same request helper that the rest of the app uses. Whether an absolute address is refused was not read (unverified). A relative API path is the documented form.
  - 6. The tile shows an error line, like the Activity widget does, when the query failed, and shows "N more" when the list is cut.
  - 7. The contributions route (and its result type) refuses a link whose path is not under the app, and `dataHref` must start with `/api/`.
- **Data:** none.
- **API and events:** the plugin's own `dataHref` path.
- **UI:** the tile.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/plugins/contributions/route.ts`.
- **Dependencies:** DSG-40702.
- **Acceptance:**
  - [ ] A failed fetch shows an error line.
  - [ ] A cut list shows a count.
  - [ ] A link must be an app path.
  - [ ] `dataHref` must be an API path.
  - [ ] A test covers `javascript:` and an absolute address.
- **Test plan:** unit (the route with bad links), component test (a failing endpoint and a list of nine items).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/plugin.ts`, `apps/web/src/server/handlers/plugins/contributions/route.ts`.
- **Baseline:** `[x]` the six item cut, the single empty text, the whole tile link and the text only items as read; `[ ]` an error line, a more count and path checks. The route's own checks were not found in the file read.
- **Arabic and RTL:** Titles come from the plugin and may be in any language, so each row uses its own direction. The detail sits at the end side.

### DSG-40704 Order that is read after the first paint

- **Parent / sub-features:** child of DSG-40703, children DSG-40704.1 (the read), DSG-40704.2 (the shape), DSG-40704.3 (the write)
- **What it does:** Sets how the saved order is loaded and written.
- **Rules and edge cases:**
  - 1. The state starts as the default order. An effect that runs after mount reads `lh-dashboard-order` from local storage and replaces it. The first paint is always the default order, and a person with a saved order sees the page rearrange a moment later. The data is also fetched at that time, so the swap is usually hidden by the skeleton, and not when the data is cached.
  - 2. The value is parsed and tested with `Array.isArray` only. The elements are not tested as strings. A list with numbers or objects is accepted. The ids that do not match a widget are skipped, and the page is fine, though `order.indexOf` for the move buttons runs on the cleaned list.
  - 3. A saved list with a repeated id is handled, since the first match removes the id from the map and the second finds nothing.
  - 4. A new built-in widget, or a plugin widget that arrives after the save, is appended at the end. A new first party widget therefore always appears at the bottom for a person with a saved order, below every plugin tile.
  - 5. The write is wrapped in a catch for private mode and says nothing, so the new order is kept in memory only and is lost on reload. The page does not tell the person.
  - 6. The order lives on this device only. A second device or a cleared browser shows the default order. The sync of this key is a design question of the layout spec (06-widget-catalog-and-bindings) and is not decided here.
  - 7. The saved order is read in the first render with a lazy state function, so there is no flash, and a failed write shows a small notice once.
- **Data:** `lh-dashboard-order` in local storage, a list of ids.
- **API and events:** none.
- **UI:** the page order.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40703, DSG-40700.
- **Acceptance:**
  - [ ] The saved order is used in the first render.
  - [ ] Elements are checked as strings.
  - [ ] A failed write is reported once.
  - [ ] New widgets are placed by a rule that is stated.
  - [ ] A test covers a saved list with a number in it.
- **Test plan:** unit (the parse with bad values), manual script (reorder, reload with a cold cache, and note any flash).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/page.tsx`.
- **Baseline:** `[x]` the effect based read, the array only check, the end append for new widgets and the silent catch on write as read; `[ ]` a first render read, a string check and a notice. The flash is a reading, not seen.
- **Arabic and RTL:** None.
