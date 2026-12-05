# 06.10 Page designer: responsive rules and widget constraints

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/designer-breakpoints.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/globals.css` (breakpoint variables and container queries), `apps/web/src/components/dashboard/widgets.tsx` and `packages/core/src/designer` (layout document types as described in DSG-002). Everything below is our design unless a Sources line says otherwise.

### DSG-900 Breakpoint set

- **Parent / sub-features:** child of DSG-002, children DSG-900.1 (values), DSG-900.2 (container queries), DSG-900.3 (change policy)
- **What it does:** One named breakpoint set drives every responsive decision in pages, layouts and the designer, so a widget does not behave differently on two screens at the same width.
- **Rules and edge cases:**
  - 1. Five names: `xs` under 480, `sm` 480 to 767, `md` 768 to 1099, `lg` 1100 to 1439, `xl` 1440 and above, in CSS pixels.
  - 2. Breakpoints are evaluated with container queries where the container is the page body, and with viewport queries only for full screen surfaces.
  - 3. A widget placed inside a narrow column responds to its column width, not the window width.
  - 4. Changing a breakpoint value requires a layout migration note and a version bump on the layout document.
  - 5. Print uses the `lg` layout and never the `xs` one.
  - 6. Zoom above 150 percent is treated as one step narrower, so a zoomed page does not overflow.
  - 7. The breakpoint names are exported from one module and no file may hardcode a pixel value for them.
- **Data:** `BREAKPOINTS` constant; layout document `version`.
- **API and events:** none.
- **UI:** the designer's width scrubber shows the current breakpoint name.
- **Repo placement:** core `packages/core/src/designer/breakpoints.ts` (new), `apps/web/app/globals.css` (extended).
- **Dependencies:** DSG-002.
- **Acceptance:**
  - [ ] One exported constant holds the values.
  - [ ] Column based widgets respond to column width.
  - [ ] Print always uses `lg`.
  - [ ] No hardcoded breakpoint pixels outside the constant.
- **Test plan:** unit (breakpoint resolver, zoom step), visual (one page at five widths).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/app/globals.css` defines responsive variables; a named set shared with the designer does not exist.
- **Arabic and RTL:** Breakpoints are direction neutral; mirroring happens inside the grid, not by changing widths.

### DSG-901 Per-widget size constraints

- **Parent / sub-features:** child of DSG-005, children DSG-901.1 (min and max), DSG-901.2 (aspect), DSG-901.3 (enforcement)
- **What it does:** Each widget type declares its minimum and maximum grid footprint and an optional aspect rule, and the designer refuses placements outside that range.
- **Rules and edge cases:**
  - 1. Constraints are in grid units: minimum width and height, maximum width and height, all whole numbers.
  - 2. A widget that needs a square or a 2:1 area declares an aspect rule; resizing snaps to the nearest valid size.
  - 3. Dropping a widget smaller than its minimum places it at the minimum instead of refusing the drop, and says so.
  - 4. A layout loaded with a widget below its current minimum is repaired on open and the repair is reported in the layout lint list (DSG-905).
  - 5. Constraints are part of the widget registry entry and cannot be overridden by a layout.
  - 6. A widget with no maximum can grow to the grid width but never beyond the page body.
  - 7. Constraints are validated at save time on the server, not only in the browser.
- **Data:** registry fields `minW`, `minH`, `maxW`, `maxH`, `aspect?`.
- **API and events:** layout save validation.
- **UI:** resize handles snap and a tooltip shows the allowed range.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx` (registry extended), core `packages/core/src/designer/constraints.ts` (new).
- **Dependencies:** DSG-005, DSG-100.
- **Acceptance:**
  - [ ] Out of range placements are repaired, not silently kept.
  - [ ] Snap always lands on a valid size.
  - [ ] Server rejects an invalid layout.
  - [ ] Layouts cannot override registry constraints.
- **Test plan:** unit (constraint solver, aspect snap), handler (invalid layout post), UI (resize a constrained widget).
- **Sources:** our design.
- **Baseline:** `[~]` `widgets.tsx` lists widget types; size constraints are not declared there.
- **Arabic and RTL:** Sizes are direction neutral; snapping and handles mirror.

### DSG-902 Reflow order and packing

- **Parent / sub-features:** child of DSG-900, children DSG-902.1 (reading order), DSG-902.2 (packing), DSG-902.3 (gaps)
- **What it does:** When a breakpoint narrows, widgets reflow in a defined order and pack upward, so a layout never leaves a hole where a widget used to fit.
- **Rules and edge cases:**
  - 1. Reading order follows the grid order of the widest breakpoint the layout was authored at, row by row, start to end.
  - 2. Packing is compact upward within a column and never moves a widget past another widget's reading order.
  - 3. A widget spanning two columns at `lg` becomes one column at `md` and keeps its position in reading order.
  - 4. Gaps smaller than one grid unit collapse; larger gaps are preserved as intentional spacing.
  - 5. The reflow result is computed deterministically, so two devices with the same width and layout see the same order.
  - 6. A layout can pin a widget to the top at every breakpoint; a pinned widget keeps its reading order position but is placed first.
  - 7. Reflow never runs at save time; it runs at render from the layout document.
- **Data:** layout document placements and `pinned` flag.
- **API and events:** none.
- **UI:** the designer shows a ghost of the narrower reflow while dragging.
- **Repo placement:** core `packages/core/src/designer/reflow.ts` (new).
- **Dependencies:** DSG-900, DSG-901.
- **Acceptance:**
  - [ ] Reading order is stable across widths.
  - [ ] Packing never reorders widgets.
  - [ ] Reflow is deterministic for identical input.
  - [ ] Pinned widgets are placed first.
- **Test plan:** unit (golden reflow snapshots at four widths), visual (drag across breakpoints).
- **Sources:** our design.
- **Baseline:** `[ ]` no reflow algorithm.
- **Arabic and RTL:** Reading order follows the start edge, so the sequence is mirrored in RTL and the order itself is unchanged.

### DSG-903 Widget density variants

- **Parent / sub-features:** child of DSG-901, children DSG-903.1 (comfortable), DSG-903.2 (compact), DSG-903.3 (minimal)
- **What it does:** Widgets render in one of three density variants chosen per placement, so a small tile can drop labels while a large one keeps them.
- **Rules and edge cases:**
  - 1. Comfortable is the default and includes title, value and one supporting line.
  - 2. Compact drops the supporting line and keeps title and value.
  - 3. Minimal keeps the value only, with the title available as a tooltip and to screen readers.
  - 4. Density is chosen per placement in a layout and defaults from the placement size.
  - 5. A widget that cannot reach minimal density (for example a chart) keeps its smallest readable form and says so in the settings panel.
  - 6. Density never changes the underlying data query, only the rendering.
  - 7. Minimal density never hides a value that has no tooltip alternative.
- **Data:** placement `density: 'comfortable'|'compact'|'minimal'`.
- **API and events:** none.
- **UI:** a density selector in the widget settings panel (DSG-600).
- **Repo placement:** widget wrapper component in the dashboard components folder.
- **Dependencies:** DSG-901, DSG-600.
- **Acceptance:**
  - [ ] Three variants render for every widget that supports them.
  - [ ] Minimal keeps an accessible name.
  - [ ] Density never changes the query.
  - [ ] Unsupported density is explained.
- **Test plan:** visual (all widgets at three densities), a11y (screen reader on minimal).
- **Sources:** our design.
- **Baseline:** `[ ]` no density variants.
- **Arabic and RTL:** Density rules are text length aware, so the compact variant keeps two lines for Arabic labels when one would truncate.

### DSG-904 Hidden and pinned widget states

- **Parent / sub-features:** child of DSG-901, children DSG-904.1 (hidden), DSG-904.2 (pinned), DSG-904.3 (per device)
- **What it does:** A widget can be hidden without being removed from the layout, and hidden state can be per device so a phone layout hides what a desktop layout shows.
- **Rules and edge cases:**
  - 1. Hiding keeps the placement, its settings and its position, and the designer shows it as a ghost.
  - 2. Hidden state can be stored per layout (all devices) or per device; per device wins when both exist.
  - 3. A pinned widget is placed first at every breakpoint and cannot be pinned twice with two different positions.
  - 4. Hiding every widget on a surface shows the empty state, never a blank page.
  - 5. Hiding a widget never deletes its data or its saved settings.
  - 6. Per device state is stored locally and is never written to the shared layout document.
  - 7. Restoring a hidden widget returns it to its stored position if that position is free, else to the first free slot.
- **Data:** layout placements `hidden`, local `device_hidden` set, placement `pinned`.
- **API and events:** none.
- **UI:** eye toggle in the layer list and a device scope switch.
- **Repo placement:** designer state module.
- **Dependencies:** DSG-901, DSG-902.
- **Acceptance:**
  - [ ] Hiding preserves settings and position.
  - [ ] Per device state never enters the shared document.
  - [ ] All hidden shows the empty state.
  - [ ] Restore handles a taken position.
- **Test plan:** unit (scope resolution), UI (hide on phone, check desktop), manual script (restore into a taken slot).
- **Sources:** our design.
- **Baseline:** `[~]` `widgets.tsx` stores a widget order in localStorage; hidden and pinned states do not exist.
- **Arabic and RTL:** The layer list and eye toggle mirror; no direction dependence in stored state.

### DSG-905 Layout linting

- **Parent / sub-features:** child of DSG-002, children DSG-905.1 (checks), DSG-905.2 (repairs), DSG-905.3 (report)
- **What it does:** A lint pass over a layout reports overlapping placements, out of range sizes, missing sources and unreachable widgets, and can repair the safe cases in one action.
- **Rules and edge cases:**
  - 1. Checks: overlap, size below minimum, size above maximum, widget removed from the registry, missing required binding, duplicate pinned position, unreachable placement under a breakpoint.
  - 2. Repairs are automatic only for overlap (move to first free slot) and size (clamp to range); everything else needs a decision.
  - 3. A widget removed from the registry is kept in the document but rendered as a placeholder with a note, never dropped silently.
  - 4. The lint result lists each problem with the widget, the breakpoint and a one line fix.
  - 5. Lint runs on open, on save and before export; a layout with errors cannot be exported.
  - 6. Repair is undoable in one step.
  - 7. A layout with only warnings can be saved and exported, with the warnings listed in the export dialog.
- **Data:** lint report object with severity per item.
- **API and events:** events `layout.lint.failed` with counts by check.
- **UI:** a lint panel listing problems with a repair all button.
- **Repo placement:** core `packages/core/src/designer/lint.ts` (new).
- **Dependencies:** DSG-901, DSG-902, DSG-904.
- **Acceptance:**
  - [ ] All seven checks run.
  - [ ] Only the two safe repairs are automatic.
  - [ ] Unknown widgets survive as placeholders.
  - [ ] Errors block export, warnings do not.
- **Test plan:** unit (one fixture per check), UI (repair all, undo), handler (export blocked).
- **Sources:** our design.
- **Baseline:** `[ ]` no linting.
- **Arabic and RTL:** Lint messages are translated and the panel mirrors.

### DSG-906 Responsive preview

- **Parent / sub-features:** child of DSG-900, children DSG-906.1 (width scrubber), DSG-906.2 (device frames), DSG-906.3 (data)
- **What it does:** The designer previews a layout at any width from 320 to 1920 with named device frames, and the preview uses real widget data rather than placeholders.
- **Rules and edge cases:**
  - 1. The scrubber moves in 1 px steps and snaps to breakpoint edges within 4 px.
  - 2. Device frames are named presets (small phone, large phone, tablet, laptop, desktop) and are editable in local settings.
  - 3. Preview renders real data with the same queries as the live page; a widget that fails to load shows its own error state in the preview.
  - 4. Preview never writes to the layout, the widget settings or the database.
  - 5. A preview wider than the editor area scrolls horizontally and shows a scale percentage.
  - 6. The current breakpoint name and the reflow step are shown beside the scrubber.
  - 7. Preview of a public layout (DSG-806) shows the visitor view with personal widgets hidden.
- **Data:** preview width local only.
- **API and events:** none.
- **UI:** scrubber, frame presets and a breakpoint label.
- **Repo placement:** designer preview component.
- **Dependencies:** DSG-900, DSG-902, DSG-806.
- **Acceptance:**
  - [ ] Snapping works at every breakpoint edge.
  - [ ] Preview reads real data and writes nothing.
  - [ ] Public preview hides personal widgets.
  - [ ] Scale percentage appears when scrolling.
- **Test plan:** UI (scrub across edges, switch frames), handler check (no write requests during preview), visual (public preview).
- **Sources:** our design.
- **Baseline:** `[ ]` no preview mode.
- **Arabic and RTL:** Preview mirrors for RTL layouts and the scrubber stays left to right.
