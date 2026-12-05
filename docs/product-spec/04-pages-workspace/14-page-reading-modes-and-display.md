# 04.14 Reading modes and page display

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

How a page looks when it is read rather than edited: reading mode, width, type size, spacing, the sticky header, and the memory of where a person stopped. PGS-011 owns the outline, PGS-052 the table of contents, PGS-085 the navigation model and PGS-109 the print layout. This file owns the display surface between them.

Research: `../research/obsidian-inventory-11-editing-syntax.md` (reading and editing surfaces), `../research/craft-inventory-01-documents-sharing-dailynotes.md` (document display and typography), `../research/obsidian-inventory-17-mobile.md` (mobile reading and scrolling). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `apps/web/app/notes/[id]/page.tsx` renders the editor with a title. `apps/web/app/globals.css` holds a `.prose-hub` block (line 836) with heading, list, link and blockquote styles, and there is no width, size or spacing control.
- `apps/web/app/settings/page.tsx` holds app settings in an untyped store. There is no display setting and no per page display record.
- There is no reading mode, no sticky header and no reading position memory.

### PGS-240 [ ] Reading mode for a page

- **Parent / sub-features:** parent PGS-011. Children PGS-240.1 enter and leave, PGS-240.2 what changes, PGS-240.3 edit from reading mode.
- **What it does:** Reading mode shows the page without editing chrome: no block handles, no slash menu, no property editors. Text is selectable, links work, and one action returns to editing at the same scroll position.
- **Rules and edge cases:**
  1. Reading mode hides block handles, the insert control, drag targets and property editors, and keeps links, checkboxes in a read only state, and code copy buttons.
  2. Entering and leaving reading mode keeps the scroll position to the paragraph, so a person does not lose their place.
  3. A checkbox in reading mode is not clickable; clicking it switches to editing at that line and applies the change there, and the switch is announced.
  4. Reading mode is a view state in the URL, so a shared link can open in reading mode, and the state is not stored as a page setting.
  5. The keyboard shortcut toggles reading mode, and the shortcut is listed in the page menu next to the action.
  6. A page opened from a search result at a matched block enters at that block in whichever mode is active.
  7. Reading mode never hides a lock badge, a share badge or a sync failure, because those are states a reader must still see.
  8. Printing from reading mode uses the print layout (PGS-109) and states that in the print dialog.
- **Data:** none new; view state is a URL parameter.
- **API and events:** none new.
- **UI:** a reading mode toggle in the page menu and toolbar, a URL parameter, a scroll position preserved across the toggle, and an announced switch on a checkbox click.
- **Repo placement:** `apps/web/src/components/pages/ReadingMode.tsx` (new), state in `apps/web/src/lib/page-view.ts` (new), tests `apps/web/tests/reading-mode.test.ts` (new).
- **Dependencies:** PGS-011, PGS-052, PGS-109.
- **Acceptance:**
  - [ ] Reading mode hides editing chrome and keeps links and code copy.
  - [ ] The scroll position survives the toggle in both directions.
  - [ ] A checkbox click switches to editing at that line and is announced.
  - [ ] Lock, share and sync failure badges stay visible.
- **Test plan:** toggle test with scroll assertion; checkbox click test; URL state test; badge visibility test.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (reading and editing surfaces only); our scroll rule.
- **Baseline:** [ ] no reading mode exists; the editor route renders one surface.
- **Arabic and RTL:** Reading mode follows the page direction, code blocks stay left to right, and the toggle label follows the interface language.

### PGS-241 [ ] Page width and full width

- **Parent / sub-features:** parent PGS-011. Children PGS-241.1 three widths, PGS-241.2 full width, PGS-241.3 width and tables.
- **What it does:** A page can be narrow, standard or wide, and a table or a wide block can break out to full width on its own without changing the page width.
- **Rules and edge cases:**
  1. Three widths are named and fixed in the design tokens (narrow 640 px, standard 720 px, wide 900 px), so a page width is a choice and not a pixel value.
  2. A width narrower than the viewport minus the sidebar is clamped, and the control shows the effective width with a note, rather than forcing horizontal scrolling.
  3. Full width removes the side margins and is available per page; it does not change the width of the text column, only the space for wide blocks.
  4. A wide block (a table, a board embed, an image) can break out to full width with one toggle on the block, and the breakout is stored on the block.
  5. Changing the page width reflows the text and keeps the reading position at the same paragraph.
  6. On a viewport under 768 px all three widths render the same and the control is absent with one line explaining why.
  7. The width is part of the display scope setting (PGS-246), so a person can set it for every page and override it on one.
- **Data:** `page_display(page_id, width, full_width)` and a workspace default; no new table if the settings store carries the default. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/display` with `{width, fullWidth}`; emits `page.display.changed`.
- **UI:** a width control with three named options, a full width toggle, a per block breakout toggle, and an effective width note.
- **Repo placement:** `apps/web/src/components/pages/PageWidth.tsx` (new), tokens in `packages/core/src/design-tokens.ts` (exists), tests `apps/web/tests/page-width.test.ts` (new).
- **Dependencies:** PGS-011, PGS-246, PGS-109.
- **Acceptance:**
  - [ ] The three widths come from tokens and are named.
  - [ ] A width wider than the viewport is clamped with a note.
  - [ ] A block breakout does not change the text column width.
  - [ ] Under 768 px the control is absent with one reason line.
- **Test plan:** clamp test at three viewports; breakout test on a table; reflow scroll test; narrow viewport check.
- **Sources:** our design; `../research/craft-inventory-01-documents-sharing-dailynotes.md` for display width surfaces only.
- **Baseline:** [~] `.prose-hub` in `apps/web/app/globals.css` sets type styles but no width control exists.
- **Arabic and RTL:** Width is symmetric and does not mirror. Margins are inline start and end, so a narrow page stays centered in both directions, and a table inside a wide block scrolls in its own container.

### PGS-242 [ ] Text size, font and line height for pages

- **Parent / sub-features:** parent PGS-011. Children PGS-242.1 text size, PGS-242.2 font choice, PGS-242.3 line height.
- **What it does:** A person can set the page text size, choose between the interface font and a reading font, and adjust line height. The settings apply to page content only, never to the app chrome, so the interface does not grow with the text.
- **Rules and edge cases:**
  1. Text size is a scale of five steps (85, 100, 115, 130 and 150 percent of the base size), and the current step is named in the control.
  2. The font choice offers the interface font and one reading font, and an Arabic reading font is offered separately because a Latin reading font rarely has good Arabic coverage.
  3. A font that cannot render a script in the page falls back per script, and the fallback stack is listed in the settings row so a mixed page does not silently mix fonts.
  4. Line height has three steps and applies to body text only, not to headings or code, and code keeps a fixed line height for alignment.
  5. Code blocks and tables do not scale with the text size beyond 130 percent, and past that they scroll in their container so alignment survives.
  6. The settings apply to the page content area, and the sidebar, the header and the dialogs keep the interface size.
  7. Changing text size reflows without losing the reading position and without re-running search or reloading the page.
- **Data:** `page_display.text_scale`, `font_family`, `line_height` with workspace defaults. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/display`; emits `page.display.changed`.
- **UI:** a display panel with a five step size control, two font choices plus an Arabic reading font, a three step line height, and a font fallback note.
- **Repo placement:** `apps/web/src/components/pages/DisplaySettings.tsx` (new), CSS variables in `apps/web/app/globals.css` (exists), tests `apps/web/tests/page-typography.test.ts` (new).
- **Dependencies:** PGS-011, PGS-246, PGS-250.
- **Acceptance:**
  - [ ] Text size is five named steps and applies to page content only.
  - [ ] An Arabic reading font is offered separately from the Latin one.
  - [ ] Code and tables stop scaling past 130 percent and scroll instead.
  - [ ] Changing size keeps the reading position.
- **Test plan:** scale test at each step; mixed script fallback test; code alignment test at 150 percent; reflow scroll test.
- **Sources:** our design; `../research/craft-inventory-01-documents-sharing-dailynotes.md` for typography surfaces only.
- **Baseline:** [~] `.prose-hub` styles exist with fixed sizes; there is no control and no per page record.
- **Arabic and RTL:** The Arabic reading font is a separate choice, line height steps are tested on Arabic ascenders and descenders, and the size control uses the interface numerals.

### PGS-243 [ ] Line length, paragraph spacing and block spacing

- **Parent / sub-features:** parent PGS-011. Children PGS-243.1 measure, PGS-243.2 paragraph spacing, PGS-243.3 block spacing.
- **What it does:** Beyond the page width, a person can set the text measure, the space between paragraphs and the space between blocks, so a dense page can be made readable without changing the window.
- **Rules and edge cases:**
  1. The measure is expressed in characters per line with three steps (60, 72 and 90), and the rendered width is derived from the current text size, so the measure holds when the size changes.
  2. Paragraph spacing has three steps and applies to consecutive paragraphs, never to the first paragraph after a heading, which keeps its own top margin.
  3. Block spacing applies between top level blocks and not inside lists, so a list does not fall apart.
  4. A measure wider than the page width is clamped, and the control shows the effective measure.
  5. On an Arabic page the measure is computed from the Arabic font metrics, so 72 characters of Arabic do not render wider than 72 characters of Latin at the same size.
  6. The three settings are part of the display scope and follow the same inheritance as width.
  7. A change reflows the page without a reload and keeps the reading position.
- **Data:** `page_display.measure_chars`, `paragraph_spacing`, `block_spacing`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/display`; emits `page.display.changed`.
- **UI:** three compact controls in the display panel with named steps and effective values.
- **Repo placement:** `apps/web/src/components/pages/DisplaySettings.tsx` (new), tests `apps/web/tests/page-spacing.test.ts` (new).
- **Dependencies:** PGS-242, PGS-241, PGS-250.
- **Acceptance:**
  - [ ] The measure is derived from the current text size and holds when the size changes.
  - [ ] The first paragraph after a heading keeps its own top margin.
  - [ ] List items keep block spacing internal to the list.
  - [ ] Arabic and Latin measures render at comparable widths.
- **Test plan:** measure test at three sizes; paragraph margin test; list spacing test; Arabic measure comparison test.
- **Sources:** our design; no vendor measure value is adopted.
- **Baseline:** [ ] no spacing or measure control exists.
- **Arabic and RTL:** The measure is computed per script, paragraph indentation follows the page direction, and spacing values use the interface numerals.

### PGS-244 [ ] Sticky page header and toolbar behavior

- **Parent / sub-features:** parent PGS-011. Children PGS-244.1 sticky header, PGS-244.2 toolbar collapse, PGS-244.3 header on a short page.
- **What it does:** The page header (title, badges, actions) sticks to the top while reading and collapses to a compact bar after scrolling, so the actions stay reachable without covering the text.
- **Rules and edge cases:**
  1. The header sticks only after the title scrolls out of view, and it never covers a heading that is being read, because it collapses to one row before sticking.
  2. The compact bar shows the title truncated and the page actions, and it expands on focus or on scroll up.
  3. The header never sticks on a page shorter than the viewport, and no empty sticky strip is rendered.
  4. The sticky bar respects the safe area on a device with a notch and on a phone with a dynamic toolbar.
  5. The sticky bar is skipped when the page is printed, and the print layout uses the full header once at the top.
  6. A dialog or a menu opened from the sticky bar positions under it and does not cover the title.
  7. Keyboard focus on a link inside the content never scrolls under the sticky bar, because the scroll padding accounts for its height.
- **Data:** none new.
- **API and events:** none new.
- **UI:** a sticky header with a compact state, a safe area rule, a scroll padding rule, and no sticky strip on a short page.
- **Repo placement:** `apps/web/src/components/pages/PageHeader.tsx` (new), tests `apps/web/tests/sticky-header.test.ts` (new).
- **Dependencies:** PGS-011, PGS-186, PGS-109.
- **Acceptance:**
  - [ ] The header sticks only after the title scrolls out of view.
  - [ ] No sticky strip renders on a short page.
  - [ ] Focused links are never hidden under the sticky bar.
  - [ ] The sticky bar is absent in print.
- **Test plan:** scroll test with a long and a short page; focus scroll test; safe area visual check; print preview check.
- **Sources:** our design; `../research/obsidian-inventory-17-mobile.md` for mobile header behavior only.
- **Baseline:** [ ] no header exists beyond the editor title.
- **Arabic and RTL:** The compact bar follows the page direction, the truncated title keeps its own direction, and the actions sit at the inline end.

### PGS-245 [ ] Reading position memory

- **Parent / sub-features:** parent PGS-011. Children PGS-245.1 remember per page, PGS-245.2 restore rules, PGS-245.3 clear.
- **What it does:** The app remembers where a person stopped reading each page and offers to return there, without hijacking a deliberate open from the top.
- **Rules and edge cases:**
  1. The position is stored per page per device as a block id and an offset, not as a pixel value, so a reflowed page still restores near the same text.
  2. Returning to a page from the browser back action restores the position silently; opening a page from a link or a search result starts at the top or the matched block instead.
  3. The restore is offered with a small "continue where you left off" action rather than forced, and the action names the block's heading.
  4. A position whose block was deleted falls back to the nearest following block, and a position older than 90 days is discarded.
  5. The stored position never syncs between devices, and the settings row says it is per device.
  6. Clearing reading positions is one action per device with a count of pages affected.
  7. A page in reading mode and the same page in editing mode share one position, so a toggle does not lose the place.
- **Data:** device local `reading_positions(pageId, blockId, offset, updatedAt)`; no table.
- **API and events:** none new.
- **UI:** a continue action with the block heading, a settings row with a clear action and a count, and a silent restore on back navigation.
- **Repo placement:** `apps/web/src/lib/reading-positions.ts` (new), tests `apps/web/tests/reading-positions.test.ts` (new).
- **Dependencies:** PGS-011, PGS-082, PGS-240.
- **Acceptance:**
  - [ ] The position is stored as a block id and an offset, not a pixel value.
  - [ ] Back navigation restores silently and a link open starts at the top.
  - [ ] A deleted block falls back to the next one.
  - [ ] Positions older than 90 days are discarded.
- **Test plan:** reflow restore test; back versus link open test; deleted block test; clear with count test.
- **Sources:** our design; `../research/obsidian-inventory-17-mobile.md` for mobile scroll restoration only.
- **Baseline:** [ ] no reading position is stored.
- **Arabic and RTL:** The offset is measured from the logical start of the block, so a restore lands correctly in both directions, and the continue action isolates the heading text.

### PGS-246 [ ] Display scope: global, workspace and page

- **Parent / sub-features:** parent PGS-011. Children PGS-246.1 scope levels, PGS-246.2 inheritance and override, PGS-246.3 reset at each level.
- **What it does:** Display settings resolve in three levels: the person's global default, the workspace default and a page override. Each control says which level it is changing, and reset works at the level being edited.
- **Rules and edge cases:**
  1. Resolution is page override, then workspace default, then the person's global default, and the display panel shows the resolved value and its source for every row.
  2. An override is created only by an explicit "set for this page" action, so a change made while a page is open never silently becomes a page override.
  3. A workspace default is set by an owner or admin and applies to members who have not set their own global value, and the row states which of the two is winning.
  4. Reset on a page removes the override and falls back to the workspace value, with the resulting value shown before the reset is confirmed.
  5. Reset at the workspace level is one action with a count of affected members' rows that will change.
  6. A person's global default applies to pages with no override in any workspace, and the settings page shows it as one row per setting.
  7. A page override never changes print output unless the print setting says the page display applies, and that rule is stated in the print dialog.
- **Data:** `display_defaults(user_id, key, value)` and `workspace_display_defaults(workspace_id, key, value)`; page overrides in `page_display`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/display/defaults`, `PATCH /api/workspaces/[id]/display`; emits `display.default.changed`.
- **UI:** a display panel with a source label per row, a set for this page action, a reset per level, and a resolved value preview.
- **Repo placement:** `packages/core/src/pages/display-scope.ts` (new), handler `apps/web/src/server/handlers/display/route.ts` (new), tests `packages/core/tests/display-scope.test.ts` (new).
- **Dependencies:** PGS-241 to PGS-245, PGS-034, PGS-120.
- **Acceptance:**
  - [ ] Every display row shows its resolved value and its source level.
  - [ ] An override is created only by an explicit action.
  - [ ] Reset on a page shows the resulting value before confirming.
  - [ ] A page override does not change print output unless the print setting says so.
- **Test plan:** resolution test across three levels; override creation test; reset preview test; print test with an override.
- **Sources:** our design; `../research/appflowy-inventory-11-settings.md` for settings scope surfaces only.
- **Baseline:** [ ] no display scope exists; the settings store is untyped and app wide.
- **Arabic and RTL:** Source labels follow the interface language, values render with interface numerals, and the panel follows the interface direction.

### PGS-247 [ ] Page density and compact display

- **Parent / sub-features:** parent PGS-011. Children PGS-247.1 compact mode, PGS-247.2 what compacts, PGS-247.3 density and accessibility.
- **What it does:** A compact display reduces block spacing, image size and embed height so a long reference page fits more on one screen, without changing the text size or hiding content.
- **Rules and edge cases:**
  1. Compact mode reduces block spacing to the smallest step, caps image height at 240 px with the full image one click away, and caps embed height at 320 px with a resize handle.
  2. Compact mode never hides a block, collapses a list or truncates text, because a reference page that hides content is worse than a long one.
  3. Compact mode is a page override with a workspace default, and it does not affect reading mode's own spacing steps.
  4. A capped image states its original size in the caption control, and expanding one image does not expand the rest.
  5. Compact mode is off for a page that contains a board or a canvas embed, with one line explaining why, because those blocks need their own height.
  6. Density does not change the touch target size of interactive blocks, so a link or a checkbox keeps its 44 px target on a phone.
  7. A person who prefers larger text can combine compact mode with a larger text size, and the two settings are independent.
- **Data:** `page_display.compact` boolean. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/display`; emits `page.display.changed`.
- **UI:** a compact toggle, capped images with an expand control, capped embeds with a handle, and an explanation on pages with board embeds.
- **Repo placement:** `apps/web/src/components/pages/PageContent.tsx` (new), tests `apps/web/tests/page-density.test.ts` (new).
- **Dependencies:** PGS-243, PGS-246, PGS-123.
- **Acceptance:**
  - [ ] Compact mode hides no content and truncates no text.
  - [ ] An expanded image does not expand the others.
  - [ ] A page with a board embed states why compact mode is off.
  - [ ] Touch targets stay at 44 px in compact mode.
- **Test plan:** content visibility test with a long page; image expand test; board embed test; touch target measurement on a phone viewport.
- **Sources:** our design; no vendor density value is adopted.
- **Baseline:** [ ] no density control exists.
- **Arabic and RTL:** Compact spacing is symmetric, the image expand control sits at the inline end, and captions keep their own direction.

### PGS-248 [ ] Display and print parity

- **Parent / sub-features:** parent PGS-109. Children PGS-248.1 what carries to print, PGS-248.2 what does not, PGS-248.3 parity check.
- **What it does:** The print layout states which display settings it follows and which it ignores, so a printed page matches what the person saw where it can and differs only where paper requires it.
- **Rules and edge cases:**
  1. Print follows text size, font, line height and measure, and ignores the viewport width, the sticky header and compact image caps.
  2. Print always uses the full page width of the paper and a measure of 90 characters at most, and it says so in the print dialog.
  3. Images print at their natural size up to the page width, and an image larger than the page is scaled to fit with its aspect kept.
  4. Embeds print as a titled placeholder with a link, because an interactive block cannot print, and the dialog says that before printing.
  5. A page accent prints as a thin rule under the title, and the accent is never used for body text.
  6. The parity check is a visual test: the same page rendered on screen and to PDF is compared for line breaks, image sizes and heading spacing, with the known differences listed in the test.
  7. Print never includes a badge, a toolbar or an action, and a lock or share state appears as one line of text in the footer.
- **Data:** none new.
- **API and events:** none new; the print dialog reads the resolved display values.
- **UI:** a print dialog listing what carries and what does not, a print stylesheet, and a footer with state lines.
- **Repo placement:** `apps/web/app/globals.css` print block (exists, extended), `packages/core/src/pages/print-layout.ts` (new), tests `apps/web/tests/print-parity.test.ts` (new).
- **Dependencies:** PGS-109, PGS-246, PGS-247.
- **Acceptance:**
  - [ ] Print follows type settings and ignores the sticky header and compact caps.
  - [ ] An embed prints as a titled placeholder with a link.
  - [ ] A lock or share state appears as one footer line.
  - [ ] The parity test lists known differences explicitly.
- **Test plan:** PDF render comparison at three type sizes; embed placeholder test; footer state test; image scaling test.
- **Sources:** our design; `../research/obsidian-inventory-10-publish.md` for print surfaces only.
- **Baseline:** [~] `.prose-hub` styles exist; there is no print layout module and no parity test.
- **Arabic and RTL:** Printed pages use the page direction, Arabic text keeps its own direction in headers and footers, and page numbers follow the interface numerals.

### PGS-249 [ ] Display defaults and reset

- **Parent / sub-features:** parent PGS-246. Children PGS-249.1 shipped defaults, PGS-249.2 reset all display, PGS-249.3 what reset never touches.
- **What it does:** A reset returns display settings to the shipped defaults at the level chosen, and it states exactly which rows will change and which it will leave alone.
- **Rules and edge cases:**
  1. The shipped defaults are named in the settings page (standard width, 100 percent text, interface font, three line height steps, no compact, no full width), so a reset has a known destination.
  2. Reset all display at the person level changes every display row and reports the count of changed rows, and it is one undo step.
  3. Reset never touches content, page covers, page icons, page accents, reading positions or print settings, and the confirmation lists those as untouched.
  4. A reset on one page removes only that page's overrides and leaves workspace and global values as they are.
  5. A reset while a page is open applies immediately and keeps the reading position.
  6. A reset that fails partway reports the rows that changed and the rows that did not, and offers a retry for the rest.
  7. Reset is available offline and syncs as one settings change, so a device that reconnects does not replay it row by row.
- **Data:** none new.
- **API and events:** `POST /api/display/reset` with `{level, pageId}`; emits `display.reset` with the changed row count.
- **UI:** a reset action per level, a shipped defaults list, a confirmation listing untouched items, and a partial failure report.
- **Repo placement:** `packages/core/src/pages/display-reset.ts` (new), handler `apps/web/src/server/handlers/display/reset/route.ts` (new), tests `packages/core/tests/display-reset.test.ts` (new).
- **Dependencies:** PGS-246, PGS-034, PGS-032.
- **Acceptance:**
  - [ ] The shipped defaults are listed before a reset.
  - [ ] Reset reports the count of changed rows and undoes in one step.
  - [ ] The confirmation lists what reset never touches.
  - [ ] A partial failure reports changed and unchanged rows.
- **Test plan:** reset at each level; undo test; partial failure test with a stubbed write; offline reset then reconnect.
- **Sources:** our design; `../research/appflowy-inventory-11-settings.md` for reset surfaces only.
- **Baseline:** [ ] no display settings exist to reset.
- **Arabic and RTL:** The defaults list follows the interface language, the count uses interface numerals, and the confirmation keeps page titles in their own direction.

### PGS-250 [ ] Display accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children PGS-250.1 reading mode, PGS-250.2 typography, PGS-250.3 header and position.
- **What it does:** The display surface respects the reader's own settings, keeps contrast and reflow at every size, and handles Arabic type, direction and numerals correctly.
- **Rules and edge cases:**
  1. The app respects the system text size and reduced motion preferences on first run, and a person can override them, with the override named in the settings row.
  2. Body text keeps at least 4.5 to 1 contrast at every text size step and in both themes, and headings keep at least 3 to 1.
  3. At 200 percent zoom the page reflows to one column, the sticky header stays one row, and no control is clipped.
  4. Arabic body text is tested for line height at each step so diacritics are not clipped, and a page with diacritics is part of the visual test set.
  5. Code blocks and URLs stay left to right inside an RTL page, and their own scroll container keeps the scrollbar on the correct side.
  6. Reading mode announces the mode change once, and the mode is exposed as a pressed state on its toggle.
  7. The reading position restore is announced once with the heading it restored to, so a screen reader user is not silently moved.
  8. Every display control is reachable by keyboard, has a visible focus ring in both directions, and names its current value.
- **Data:** none.
- **API and events:** none.
- **UI:** system preference respect with a named override, contrast-checked type scale, reflow rule, left to right code containers, and announced mode and restore.
- **Repo placement:** `apps/web/src/components/pages/DisplaySettings.tsx` (new), tests `apps/web/tests/display-a11y.test.ts` (new).
- **Dependencies:** PGS-240 to PGS-249, PGS-012.
- **Acceptance:**
  - [ ] System text size and reduced motion are respected on first run.
  - [ ] Body contrast passes at every size step in both themes.
  - [ ] Arabic diacritics are not clipped at any line height step.
  - [ ] A reading position restore is announced once with its heading.
- **Test plan:** contrast computation per step; diacritics visual set; zoom reflow check; screen reader mode and restore announcement check.
- **Sources:** our design; `../research/obsidian-inventory-11-editing-syntax.md` for reading surfaces only.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; no display controls exist.
- **Arabic and RTL:** This entry is the direction contract for display: Arabic line height at every step, left to right code containers, and numerals following the interface setting.
