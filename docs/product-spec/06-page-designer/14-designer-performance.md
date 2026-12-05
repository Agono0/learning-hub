# 06.14 Page designer: performance of the designer itself

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/designer-limits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/page.tsx`, `apps/web/app/globals.css` and the layout document types described in DSG-002. Everything below is our design unless a Sources line says otherwise.

### DSG-1400 Performance targets for editing

- **Parent / sub-features:** child of DSG-002, children DSG-1400.1 (targets), DSG-1400.2 (measurement), DSG-1400.3 (budgets)
- **What it does:** Sets numbers for how fast the designer must feel on a reference mid range laptop and on a phone, so editing a large page does not become a slideshow.
- **Rules and edge cases:**
  - 1. Targets: first render of a 100 block page under 800 ms, drag frame time under 16 ms, settings panel open under 100 ms, layout save round trip under 400 ms.
  - 2. Measurements are taken on the reference devices with a fixed fixture page, not on the developer machine only.
  - 3. A regression above 20 percent on any target fails the performance check in the repo.
  - 4. Budgets per block type are recorded so a new block type cannot quietly double the render cost.
  - 5. Measurement uses the browser's own timing APIs and stores results with the commit id.
  - 6. The designer never blocks the main thread for more than 50 ms during a drag.
  - 7. Targets are re-measured each release and the numbers live in one file the team can read.
- **Data:** performance results per fixture per commit.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** performance fixtures and a check script in the repo, core layout types unchanged.
- **Dependencies:** DSG-002.
- **Acceptance:**
  - [ ] All four targets measured on the reference devices.
  - [ ] A 20 percent regression fails the check.
  - [ ] No long task over 50 ms during drag.
  - [ ] Numbers live in one readable file.
- **Test plan:** performance (fixture run per release), unit (budget file parsing).
- **Sources:** our design.
- **Baseline:** `[ ]` no performance targets or fixtures for the designer.
- **Arabic and RTL:** The fixture page includes an Arabic block so shaping and bidi cost is measured in both directions.

### DSG-1401 Rendering large pages

- **Parent / sub-features:** child of DSG-1400, children DSG-1401.1 (virtualization), DSG-1401.2 (measurement), DSG-1401.3 (limits)
- **What it does:** A page with hundreds of blocks renders only what is on screen plus a margin, so scrolling stays smooth without changing how the page looks or prints.
- **Rules and edge cases:**
  - 1. Blocks outside the viewport plus 800 px are not rendered; their measured heights are kept so the scrollbar does not jump.
  - 2. A block whose height is unknown is measured once with a hidden render and cached per width.
  - 3. Virtualization is off in print and in export, where every block must exist in the document.
  - 4. Find in page (browser search) is not supported while virtualized; the app provides its own page search and says so in the help text.
  - 5. A block that changes height (an expanded table) updates the height cache and pushes content below without a jump.
  - 6. Anchors and deep links scroll to the right block by first measuring it, then rendering it.
  - 7. Pages under 50 blocks render fully, because virtualization overhead is not worth it there.
- **Data:** height cache per block per width.
- **API and events:** none.
- **UI:** an in app page search replacing browser find.
- **Repo placement:** page renderer component, core `packages/core/src/pages/virtualize.ts` (new).
- **Dependencies:** DSG-1400.
- **Acceptance:**
  - [ ] Scrollbar never jumps.
  - [ ] Print and export render every block.
  - [ ] Deep links land on the right block.
  - [ ] Small pages render fully.
- **Test plan:** performance (500 block page scroll), visual (print a virtualized page), manual script (deep link to block 300).
- **Sources:** our design.
- **Baseline:** `[ ]` no virtualization.
- **Arabic and RTL:** Heights are measured in the page direction so a mirrored layout caches separately.

### DSG-1402 Drag and drop frame budget

- **Parent / sub-features:** child of DSG-1400, children DSG-1402.1 (drag), DSG-1402.2 (placeholders), DSG-1402.3 (slow devices)
- **What it does:** Dragging a widget or a block keeps 60 frames per second by moving a light placeholder and committing the real move only on drop.
- **Rules and edge cases:**
  - 1. During a drag only the dragged element and a placeholder move; the rest of the grid is not re-laid out per frame.
  - 2. The drop target is computed from grid geometry with no DOM measurement inside the frame loop.
  - 3. Auto scroll near the viewport edge runs at a fixed speed and never accelerates with distance.
  - 4. On a device that cannot hold the frame budget, the placeholder updates at 30 frames per second and the drag stays usable.
  - 5. A drag that leaves the window cancels cleanly and restores the original position with no save.
  - 6. Keyboard dragging (arrow keys plus a modifier) uses the same commit path, so both input methods behave identically.
  - 7. No network request runs during a drag; the save happens on drop.
- **Data:** drag state only.
- **API and events:** events `layout.saved` after drop.
- **UI:** a placeholder outline with the target size.
- **Repo placement:** designer canvas component.
- **Dependencies:** DSG-1400, DSG-100.
- **Acceptance:**
  - [ ] No layout pass per frame.
  - [ ] 30 fps fallback works.
  - [ ] Cancel restores without saving.
  - [ ] Keyboard and pointer share the commit path.
- **Test plan:** performance (drag on the 100 block fixture), UI (cancel by leaving the window), a11y (keyboard drag).
- **Sources:** our design.
- **Baseline:** `[ ]` no drag implementation to measure.
- **Arabic and RTL:** Grid geometry is computed in logical order so the same code serves both directions.

### DSG-1403 Layout document size limits

- **Parent / sub-features:** child of DSG-1400, children DSG-1403.1 (limits), DSG-1403.2 (enforcement), DSG-1403.3 (guidance)
- **What it does:** Caps the size and complexity of a layout document so one layout cannot slow every page that uses it.
- **Rules and edge cases:**
  - 1. Limits: 200 placements per layout, 8 KB per widget settings object, 64 KB per layout document.
  - 2. Exceeding a limit is refused at save with the offending placement and its size.
  - 3. The designer shows a size meter as the layout grows and warns at 80 percent.
  - 4. A widget whose settings exceed 8 KB suggests moving the content into a page body block instead of settings.
  - 5. Repeated identical settings objects are stored once by reference, which counts once toward the limit.
  - 6. Limits apply to imported layouts too (DSG-1101), with the same messages.
  - 7. The document size is shown in the export dialog before the file is written.
- **Data:** layout size meter.
- **API and events:** events `layout.save.rejected` with `sizeLimit`.
- **UI:** a meter in the designer footer and a warning at 80 percent.
- **Repo placement:** core `packages/core/src/designer/limits.ts` (new).
- **Dependencies:** DSG-1400, DSG-1100.
- **Acceptance:**
  - [ ] All three limits enforced on save and import.
  - [ ] Warning at 80 percent.
  - [ ] Shared settings counted once.
  - [ ] Size shown before export.
- **Test plan:** unit (size accounting), handler (save over limit), UI (meter behavior).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout size limits.
- **Arabic and RTL:** Sizes are bytes, so direction has no effect; messages are translated.

### DSG-1404 Widget render isolation

- **Parent / sub-features:** child of DSG-1400, children DSG-1404.1 (isolation), DSG-1404.2 (errors), DSG-1404.3 (slow widgets)
- **What it does:** Each widget renders inside an isolation boundary, so a widget that throws or hangs cannot take down the page.
- **Rules and edge cases:**
  - 1. A widget that throws renders an error card in its own slot with a retry and a report action.
  - 2. A widget that takes more than 2 seconds to render shows a loading skeleton and is not retried automatically more than twice.
  - 3. Errors are caught per widget, never at the page level, so the rest of the page keeps working.
  - 4. The error card names the widget type and the error code, not a stack trace.
  - 5. A widget erroring three times in a session is paused for the session with a resume action.
  - 6. Widget errors are recorded locally and included in an optional diagnostic export.
  - 7. The isolation boundary is the same in the designer preview and the live page, so a bug reproduces in both.
- **Data:** per widget error counts local only.
- **API and events:** events `widget.render.failed` with widget type and code.
- **UI:** error card in place with retry and report.
- **Repo placement:** widget wrapper component.
- **Dependencies:** DSG-1400, DSG-1200.
- **Acceptance:**
  - [ ] One widget error never breaks the page.
  - [ ] Retry limit respected.
  - [ ] Three failures pause for the session.
  - [ ] Same boundary in preview and live.
- **Test plan:** unit (throwing widget), UI (retry then pause), manual script (export diagnostics).
- **Sources:** our design.
- **Baseline:** `[ ]` no per widget isolation.
- **Arabic and RTL:** Error cards are translated and mirror.

### DSG-1405 Finding slow pages

- **Parent / sub-features:** child of DSG-1400, children DSG-1405.1 (log), DSG-1405.2 (report), DSG-1405.3 (privacy)
- **What it does:** The app records per page load timings locally and shows the user which of their pages are slow, without sending anything anywhere.
- **Rules and edge cases:**
  - 1. The log records page id, block count, first render time and the slowest widget, kept for 30 days locally.
  - 2. The report lists the 10 slowest pages the user can read, with the block count and the slowest widget named.
  - 3. Nothing is uploaded; the diagnostic export is the only way data leaves the device and it is user initiated.
  - 4. The report is opt in and off by default, so it never adds overhead unless enabled.
  - 5. Timings never include page content, titles or ids beyond the page id the user already owns.
  - 6. A page that is slow only because of a slow network query is labelled as such, separate from render slowness.
  - 7. Clearing the log is one action in settings and is immediate.
- **Data:** local `page_timing` rows.
- **API and events:** none.
- **UI:** a slow pages report in settings, off by default.
- **Repo placement:** web app diagnostics module.
- **Dependencies:** DSG-1400, DSG-1404.
- **Acceptance:**
  - [ ] Nothing uploads automatically.
  - [ ] Opt in and off by default.
  - [ ] Network slowness is labelled separately.
  - [ ] Clearing is immediate.
- **Test plan:** unit (log trimming), manual script (enable, load pages, read the report).
- **Sources:** our design.
- **Baseline:** `[ ]` no timing log.
- **Arabic and RTL:** The report is translated and mirrors; numbers use locale digits.

### DSG-1406 Degrading on low end devices

- **Parent / sub-features:** child of DSG-1400, children DSG-1406.1 (detection), DSG-1406.2 (reductions), DSG-1406.3 (recovery)
- **What it does:** On a slow device the designer drops expensive effects first and tells the user what it turned off, instead of becoming unusable.
- **Rules and edge cases:**
  - 1. Detection uses measured frame time over the first 2 seconds, not a user agent string.
  - 2. Reductions in order: backdrop blur, shadows, live preview thumbnails, then drag animation; each step is reversible.
  - 3. The user sees one small notice listing what was reduced and a link to restore defaults.
  - 4. Reduced mode never changes the layout being edited, only how it is drawn while editing.
  - 5. A live page (not the designer) applies only the blur and shadow reductions, never the drag ones.
  - 6. The setting is per device and can be forced on by the user on any device.
  - 7. Returning to a fast device does not carry the reduced mode over.
- **Data:** local `reduced_rendering` per device.
- **API and events:** none.
- **UI:** a notice and a toggle in settings.
- **Repo placement:** designer canvas, CSS in `apps/web/app/globals.css`.
- **Dependencies:** DSG-1400.
- **Acceptance:**
  - [ ] Detection is measurement based.
  - [ ] Reductions are ordered and reversible.
  - [ ] Editing never changes the layout data.
  - [ ] Reduced mode is per device.
- **Test plan:** performance (throttled device profile), UI (notice and restore), manual script (move between devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no reduced rendering mode.
- **Arabic and RTL:** Direction neutral; the notice is translated.
