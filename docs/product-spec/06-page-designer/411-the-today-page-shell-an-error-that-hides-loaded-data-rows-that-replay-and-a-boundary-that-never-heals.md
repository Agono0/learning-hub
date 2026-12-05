# 06.411 Page designer: the Today page shell, an error that hides loaded data, rows that replay and a boundary that never heals

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The shell is `apps/web/app/page.tsx` (the query at line 82, the error branch at line 105, the skeleton at line 123, the rows loop at line 289 and `Entrance` at line 60). The crash container is `apps/web/src/ui/ErrorBoundary.tsx`. The widget registry and the reorder buttons are `407`, the top of the page is `408`, the timer widget is `409`, the quick review tile is `410`, and the error taxonomy is `apps/web/src/lib/use-api-error.ts` (`classifyRequestError`). All claims are a reading of the code and nothing was run.

### DSG-41100 An error branch that replaces a page that already has data

- **Parent / sub-features:** child of DSG-41000, children DSG-41100.1 (the query), DSG-41100.2 (the branch), DSG-41100.3 (the copy)
- **What it does:** Sets what the page shows when a refresh fails after a successful load.
- **Rules and edge cases:**
  - 1. The page polls `/api/dashboard` every 30 seconds while the tab is visible and refetches when the window gets focus. The code tests `isError` first and returns the error callout when it is true, before it looks at `data`.
  - 2. With the query library in use, a failed refetch sets `isError` and keeps the earlier `data`. So a short network drop or a server error during one poll replaces the whole page (hero, tiles, widgets) with one callout, even though the page has fresh enough data on hand (a reading of how the library reports a failed refetch, not run).
  - 3. The page then waits for the next poll or for the person to press "Try again". A person who looked away comes back to an error for a problem that was gone after five seconds.
  - 4. The callout has no header, no navigation hint and no layout of its own. The error branch also skips the page title, so the tab shows no "Today" heading.
  - 5. The proposal: the error branch applies only when there is no data. With data, the page keeps showing it and adds a small status line "Could not refresh, showing data from 2 minutes ago" with a retry link. The age comes from `dataUpdatedAt`.
  - 6. A reader announces the status line politely, and not as an alert, since the page still works.
  - 7. A test fails the second fetch and expects the page, with the status line.
- **Data:** none.
- **API and events:** `GET /api/dashboard`.
- **UI:** the page and the status line.
- **Repo placement:** `apps/web/app/page.tsx`.
- **Dependencies:** DSG-41000.
- **Acceptance:**
  - [ ] A failed refresh keeps the data.
  - [ ] A status line shows the age.
  - [ ] The first load error still uses the callout.
  - [ ] The title stays in the error state.
  - [ ] A test covers the second fetch failing.
- **Test plan:** component test (the first fetch succeeds and the second fails), manual script (go offline for one poll and come back).
- **Sources:** `apps/web/app/page.tsx`, `apps/web/src/lib/use-api-error.ts`.
- **Baseline:** `[x]` the `isError` check before `data`, the 30 second poll, the refetch on focus and the callout without a page title as read; `[ ]` the keep-data rule. The library behaviour is from its documented model and was not run here.
- **Arabic and RTL:** The status line is translated, and the age uses a locale relative time format.

### DSG-41101 Rows that replay their entrance when a reorder changes the pairs

- **Parent / sub-features:** child of DSG-41100, children DSG-41101.1 (the key), DSG-41101.2 (the slot), DSG-41101.3 (the comment)
- **What it does:** Sets when the entrance motion runs.
- **Rules and edge cases:**
  - 1. The `Entrance` wrapper keeps the first slot in a ref, so a re-render with a new step does not change the delay. The comment says that widget reorders "keep the same delay and never re-trigger the rise".
  - 2. Each row uses a key made of its widget ids joined by a plus sign. When a reorder changes which widgets share a row (two half-width widgets that are paired differently), the key changes, React unmounts the old row and mounts a new one, and the new `ClayIn` plays its rise again. The ref does not help, because it is a new component.
  - 3. A single half-width widget moved past a full-width one changes the pairs of all the half-width rows after it, so one click can replay the rise of several rows at once, each with its own slot delay (`rowsBase` plus the row index).
  - 4. A person who has reduced motion gets no rise, so the issue is for others, and it is a small jump, not a fault.
  - 5. The proposal: key the row by its position and keep the cell ids as keys inside it, or pass a flag so that the rise plays only on the first page load.
  - 6. The comment is edited to say what is true.
  - 7. A test moves a half-width widget and expects no new `ClayIn` mounts.
- **Data:** none.
- **API and events:** none.
- **UI:** the widget rows.
- **Repo placement:** `apps/web/app/page.tsx`.
- **Dependencies:** DSG-41100.
- **Acceptance:**
  - [ ] A reorder does not replay the rise.
  - [ ] The first load still animates.
  - [ ] The comment matches the code.
  - [ ] Reduced motion is unchanged.
  - [ ] A test counts mounts.
- **Test plan:** component test (reorder two widgets and count mounts of the row wrapper), manual script (move a half-width widget with motion on).
- **Sources:** `apps/web/app/page.tsx`.
- **Baseline:** `[x]` the ref for the slot, the joined id key and the comment as read; `[ ]` a stable key. The replay is a reading of React's key rules, not seen.
- **Arabic and RTL:** None. The motion is vertical.

### DSG-41102 A lone half-width widget that grows to the full width

- **Parent / sub-features:** child of DSG-41100, children DSG-41102.1 (the pairing), DSG-41102.2 (the class), DSG-41102.3 (the order)
- **What it does:** Sets how widgets of two sizes share rows.
- **Rules and edge cases:**
  - 1. The loop collects half-width widgets two at a time. A full-width widget closes a half-width row that holds only one cell and then takes its own row. At the end, a leftover half-width cell becomes a row.
  - 2. A row with one cell gets an empty class name, and a row with two gets the two column grid. So a single half-width widget is drawn at the full width: the quote card (a half-width widget) can stretch across the page when the agenda widget is hidden or moved away.
  - 3. Half-width widgets are designed for about half the width (the quote text and the agenda list). At full width the text lines become long, and the layout differs between days and between people.
  - 4. The built-in order has half-width pairs (quote and agenda, then others). A plugin widget that is half-width and placed between two full-width widgets is always alone, and fills the row.
  - 5. A single cell below `md` is always full width in any case, because the grid has one column there, so the difference shows on wide screens only.
  - 6. The proposal: a lone half-width cell keeps a half-width column with an empty second column (or a maximum width), so the look does not depend on the neighbour. The rule is stated in the registry's type comment for plugin authors.
  - 7. A test renders one half-width widget alone and expects the half-width class.
- **Data:** none.
- **API and events:** none.
- **UI:** the widget grid.
- **Repo placement:** `apps/web/app/page.tsx`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-41101.
- **Acceptance:**
  - [ ] A lone half-width cell stays narrow.
  - [ ] The rule is in the type comment.
  - [ ] Plugin authors see the rule.
  - [ ] Mobile is unchanged.
  - [ ] A test covers one cell.
- **Test plan:** component test (a registry with one half-width widget between two full-width ones), manual script (hide the agenda widget on a wide screen).
- **Sources:** `apps/web/app/page.tsx`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` the pairing loop, the empty class for one cell and the two column grid for two as read; `[ ]` the narrow lone cell. The wide look is a reading of the class names.
- **Arabic and RTL:** The grid mirrors, so the first widget of a pair sits at the right in RTL.

### DSG-41103 A skeleton that does not match the loaded page

- **Parent / sub-features:** child of DSG-41100, children DSG-41103.1 (the blocks), DSG-41103.2 (the heights), DSG-41103.3 (the label)
- **What it does:** Sets how closely the loading view matches the loaded one.
- **Rules and edge cases:**
  - 1. The skeleton has a title block, a button block, a bento of five blocks and one block of 12 rem. The comment says it has the same geometry as the loaded page so that data arriving does not reflow it.
  - 2. The loaded page adds blocks the skeleton does not have: the fresh start banner (on Mondays and the 1st), the nudge line, the profile banner, the next up card, and then one section per widget row (about six to eight rows at the default order). The single 12 rem block stands for all of them. So the page grows by several screens when data arrives, and the content under the bento jumps (a reading of the components, not measured).
  - 3. The loaded header has a reset button (44 px) and the skeleton has a 44 px by 176 px button block, which is wider than the real button. The bento part does match, by its design.
  - 4. The wrapper says `aria-busy` and has a label, and the skeleton blocks inside carry no text. A reader gets the label once, which is right.
  - 5. A person with a slow connection sees the skeleton for as long as the request takes, and the error branch comes only after the request library gives up (its retry policy was not opened for this file).
  - 6. The proposal: the skeleton shows the next up block and two rows of widget blocks, with the heights of the real ones, and the reset button block has the real width.
  - 7. A test measures the layout shift score of the load with a mocked slow response (proposal: no such test exists).
- **Data:** none.
- **API and events:** none.
- **UI:** the loading view.
- **Repo placement:** `apps/web/app/page.tsx`.
- **Dependencies:** DSG-41102.
- **Acceptance:**
  - [ ] The skeleton has the next up block.
  - [ ] It shows two widget rows.
  - [ ] The button block has the real width.
  - [ ] The shift score is measured.
  - [ ] The label stays.
- **Test plan:** manual script (throttle the network and watch the shift), unit (the block count of the skeleton).
- **Sources:** `apps/web/app/page.tsx`.
- **Baseline:** `[x]` the five bento blocks, the one 12 rem block and the missing banner and next up blocks as read; `[ ]` a matching skeleton. The jump size is a reading, not measured.
- **Arabic and RTL:** The skeleton mirrors with the page.

### DSG-41104 A crash container that never heals and never reports

- **Parent / sub-features:** child of DSG-41100, children DSG-41104.1 (the reset), DSG-41104.2 (the counter), DSG-41104.3 (the report)
- **What it does:** Sets how a crashed widget recovers.
- **Rules and edge cases:**
  - 1. Each widget sits in an `ErrorBoundary` with its title as the label. A crash shows a danger callout and, when the error can be retried and fewer than two resets have been used, a "Try again" button.
  - 2. The reset count never goes down. The comment says "after 2 quick resets", but the counter is not tied to time. A widget that crashes on a bad payload on Monday and again on Tuesday has used its two resets by Wednesday, and then shows no button for the rest of the visit.
  - 3. The boundary has no reset keys. A crashed widget stays crashed while the page polls new data every 30 seconds, even when the new data would render fine. The person must press the button, or reload.
  - 4. The page passes no `onError` callback, so the telemetry seam in the boundary is unused on this page. The only trace of a crash is a console message.
  - 5. The boundary's retry only clears its own state. When the cause is bad data in the dashboard payload, the retry renders the same data and crashes again, which uses a reset for nothing.
  - 6. The proposal: reset the boundary when the data changes (a reset key from `dataUpdatedAt`), reset the counter after a successful render of 60 seconds, and send crash reports through the observability channel of lane 22 with the widget id and the error class (no payload).
  - 7. A test makes a widget throw once and then gets a new payload that renders, and expects the widget to come back without a click.
- **Data:** none.
- **API and events:** a crash event as a proposal.
- **UI:** the widget crash callout.
- **Repo placement:** `apps/web/src/ui/ErrorBoundary.tsx`, `apps/web/app/page.tsx`.
- **Dependencies:** DSG-41103.
- **Acceptance:**
  - [ ] A new payload resets the boundary.
  - [ ] The counter decays.
  - [ ] A crash is reported with the widget id.
  - [ ] No payload is sent.
  - [ ] A test covers the recovery.
- **Test plan:** component test (throw, then a new payload), manual script (a plugin widget that throws on one payload).
- **Sources:** `apps/web/src/ui/ErrorBoundary.tsx`, `apps/web/app/page.tsx`.
- **Baseline:** `[x]` the two reset limit, the missing reset keys, the unused `onError` and the console-only log as read; `[ ]` a reset key and a decay. Whether lane 22 has a crash channel was not checked, so the report path is a proposal.
- **Arabic and RTL:** The callout text comes from the error taxonomy and is translated there. The button sits at the end side.
