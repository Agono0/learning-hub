# 07.24 Design marketplace: preview and trying before install

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `packages/core/src/plugin.ts` and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise.

### MKT-2300 Previewing a theme on your own content

- **Parent / sub-features:** child of MKT-300, children MKT-2300.1 (content), MKT-2300.2 (isolation), MKT-2300.3 (exit)
- **What it does:** Shows a theme applied to the user's own page rather than a canned screenshot, without changing anything until they choose to apply it.
- **Rules and edge cases:**
  - 1. The preview renders the current page in place, with tokens swapped at render time only.
  - 2. Nothing is written to the page, its history or the workspace while previewing.
  - 3. Leaving the preview restores the previous appearance exactly, including any page level overrides.
  - 4. The preview bar is always visible while previewing and names the theme, with apply and exit actions.
  - 5. Preview uses the page the user opened it from; if that page is empty, a sample page from the theme's own listing is used and labelled as a sample.
  - 6. A preview never applies a theme's plugin code, only its tokens and styles, so nothing can run from a preview.
  - 7. Preview works offline for an installed theme and for a cached catalog item (MKT-900).
- **Data:** none persisted during preview.
- **API and events:** none.
- **UI:** a preview bar with theme name, apply and exit.
- **Repo placement:** theme preview layer, listing page.
- **Dependencies:** MKT-300, MKT-700.
- **Acceptance:**
  - [ ] Own page previewed.
  - [ ] Nothing written during preview.
  - [ ] Exit restores exactly.
  - [ ] No plugin code runs in preview.
- **Test plan:** integration (preview then exit, diff the page), review (no code execution path in preview).
- **Sources:** our design.
- **Baseline:** `[~]` `globals.css` and design tokens support swapping; a preview flow is not confirmed.
- **Arabic and RTL:** Preview renders in the page's own direction; the bar is mirrored.

### MKT-2301 Previewing on a phone and in both directions

- **Parent / sub-features:** child of MKT-2300, children MKT-2301.1 (widths), MKT-2301.2 (direction), MKT-2301.3 (limits)
- **What it does:** Lets a preview switch width and direction without leaving the page, because a theme that looks right on desktop often breaks at phone width or in RTL.
- **Rules and edge cases:**
  - 1. The preview bar offers three widths: phone, tablet, desktop, and the current window size as a fourth option.
  - 2. A direction switch renders the page in RTL or LTR without changing the page's saved language settings.
  - 3. Switching direction is available on every preview, not only for Arabic themes, because any theme can be used on an Arabic page.
  - 4. The width switch does not change the saved layout; it changes the viewport used to render.
  - 5. A theme that fails a width check shows a small note naming the failing element, without blocking the preview.
  - 6. Direction switching is one control with two states and a clear current state label.
  - 7. Exiting the preview restores the real viewport and direction.
- **Data:** none persisted.
- **API and events:** none.
- **UI:** width and direction controls in the preview bar.
- **Repo placement:** theme preview layer.
- **Dependencies:** MKT-2300.
- **Acceptance:**
  - [ ] Four width options.
  - [ ] Direction switch available on every preview.
  - [ ] Saved settings untouched.
  - [ ] Failure note without blocking.
- **Test plan:** UI (switch widths and direction), unit (settings unchanged after exit).
- **Sources:** our design.
- **Baseline:** `[ ]` no width or direction preview.
- **Arabic and RTL:** The direction control labels both states in the user's language; the preview bar mirrors.

### MKT-2302 Trying an item without installing it

- **Parent / sub-features:** child of MKT-2300, children MKT-2302.1 (trial), MKT-2302.2 (scope), MKT-2302.3 (cleanup)
- **What it does:** Runs a marketplace item for one session in a sandboxed scope, so a user can see whether a widget or plugin does what they need before adding it to their workspace.
- **Rules and edge cases:**
  - 1. A trial is limited to one page chosen by the user and lasts until the page is closed or 30 minutes pass.
  - 2. Trial code runs with the same permission checks as an installed item, not more.
  - 3. A trial item cannot write to the user's data outside the trial page; a write attempt is refused and reported in the trial panel.
  - 4. The trial panel lists what the item tried to access, in plain words, so the user can judge it.
  - 5. Ending a trial removes the item and everything it wrote to the trial page.
  - 6. A trial that crashes shows the error in the panel and does not affect the rest of the page.
  - 7. Trial is available only for items that pass review (MKT-1200) and never for an item on hold.
- **Data:** trial session record, access log for the panel.
- **API and events:** trial start and end.
- **UI:** a trial panel with an access list.
- **Repo placement:** plugin loader, sandbox.
- **Dependencies:** MKT-300, MKT-1200, MKT-2000.
- **Acceptance:**
  - [ ] One page, 30 minute limit.
  - [ ] Same permission checks as installed.
  - [ ] Writes outside the trial page refused.
  - [ ] Access list shown in plain words.
- **Test plan:** integration (trial an item and attempt an outside write), failure test (crash in trial), permission test (item on hold cannot be tried).
- **Sources:** our design.
- **Baseline:** `[~]` `plugin-loader.ts` loads plugins; a trial scope is not confirmed.
- **Arabic and RTL:** The access list is translated; the panel mirrors.

### MKT-2303 Preview of a widget inside a page

- **Parent / sub-features:** child of MKT-2300, children MKT-2303.1 (placement), MKT-2303.2 (data), MKT-2303.3 (removal)
- **What it does:** Lets a user drop a marketplace widget into a page as a preview block, seeing it in their own layout before installing.
- **Rules and edge cases:**
  - 1. The preview block is inserted where the user drops it and is clearly marked as a preview in its frame.
  - 2. A preview block uses sample data from the item's listing unless the user picks one of their own sources, which requires the item's declared permissions.
  - 3. A preview block is not counted in page statistics or exports, and it is removed on export.
  - 4. Closing the preview removes the block and leaves the layout otherwise untouched.
  - 5. Installing from a preview block converts it in place, keeping position and settings.
  - 6. A preview block cannot be published in a shared page; the share action offers to remove it or install the item first.
  - 7. Only one preview block per item per page, so a page does not fill with trials.
- **Data:** preview block record.
- **API and events:** none.
- **UI:** a preview block frame with install and remove actions.
- **Repo placement:** designer canvas, widget registry.
- **Dependencies:** MKT-2302, DSG-500.
- **Acceptance:**
  - [ ] Preview block marked in its frame.
  - [ ] Sample data by default.
  - [ ] Excluded from export and stats.
  - [ ] One per item per page.
- **Test plan:** UI (insert, install in place, remove), export test (preview block absent), share test.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview block.
- **Arabic and RTL:** Frame labels translated; the block renders in the page direction.

### MKT-2304 Preview without the network

- **Parent / sub-features:** child of MKT-2300, children MKT-2304.1 (cached), MKT-2304.2 (stale), MKT-2304.3 (limits)
- **What it does:** Keeps previews working from the cached catalog, with an honest note about how old the preview is.
- **Rules and edge cases:**
  - 1. A cached item can be previewed offline when its assets were cached with it (MKT-900).
  - 2. The preview bar shows the cache date when the item came from cache.
  - 3. A cached item older than 30 days is previewable but marked as possibly out of date, and the apply action is disabled until it refreshes.
  - 4. Assets that were not cached make the preview fall back to the item's sample page, with a note naming the missing assets.
  - 5. Offline preview never attempts a network call and never blocks on a timeout.
  - 6. Fonts declared by a theme but not cached fall back to the workspace font, and the fallback is listed.
  - 7. The cache date shown is the fetch date of the catalog entry, not the file modification date.
- **Data:** cache metadata per item.
- **API and events:** none.
- **UI:** cache date note and disabled apply.
- **Repo placement:** theme preview, offline cache.
- **Dependencies:** MKT-2300, MKT-900.
- **Acceptance:**
  - [ ] Offline preview from cache.
  - [ ] Cache date shown.
  - [ ] Apply disabled past 30 days.
  - [ ] Font fallbacks listed.
- **Test plan:** offline test (preview a cached item), time travel test (stale entry), unit (fallback listing).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline preview.
- **Arabic and RTL:** Cache note translated; dates locale formatted.

### MKT-2305 What a preview does not promise

- **Parent / sub-features:** child of MKT-2300, children MKT-2305.1 (scope), MKT-2305.2 (wording), MKT-2305.3 (review)
- **What it does:** States that a preview shows appearance on the user's current page, not a guarantee about every page, every width or every data source.
- **Rules and edge cases:**
  - 1. The preview bar's help text says the preview uses the current page and current data.
  - 2. No preview screen claims a theme works on all pages or with all content.
  - 3. Where a preview used sample data, the bar says so plainly.
  - 4. A preview never implies the item has been installed, updated or endorsed by the marketplace team.
  - 5. Accessibility conformance claims come only from the item's own record (MKT-1300) and are never asserted by the preview.
  - 6. The wording is checked against the prohibited claims list, including any claim about speed or performance.
  - 7. A preview of an item whose conformance record is absent shows the conformance field as unknown, not as passing.
- **Data:** help text.
- **API and events:** none.
- **UI:** help text on the preview bar.
- **Repo placement:** theme preview, strings file.
- **Dependencies:** MKT-2300, MKT-1300.
- **Acceptance:**
  - [ ] Help text names the scope.
  - [ ] Sample data stated when used.
  - [ ] No conformance claim from preview.
  - [ ] Unknown conformance shown as unknown.
- **Test plan:** copy review, UI (item without conformance record).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Help text translated with the same scope; no claim is strengthened in translation.

### MKT-2306 Preview and the workspace theme in use

- **Parent / sub-features:** child of MKT-2300, children MKT-2306.1 (baseline), MKT-2306.2 (compare), MKT-2306.3 (limits)
- **What it does:** Offers a side by side compare against the theme currently in use, so the user judges a change rather than a theme in isolation.
- **Rules and edge cases:**
  - 1. A compare mode splits the page between the current theme and the previewed one, with a draggable divider.
  - 2. Both sides render the same page and the same data at the same scroll position.
  - 3. Compare is available only when a theme is currently in use; otherwise the control is absent, not disabled with an explanation about nothing.
  - 4. On a narrow screen compare becomes a toggle between the two, since a split at phone width shows nothing useful.
  - 5. The divider is keyboard adjustable and its position is announced as a percentage.
  - 6. Compare never writes anything and ends when the preview ends.
  - 7. A theme with page level overrides shows those overrides on both sides so the comparison is honest.
- **Data:** none persisted.
- **API and events:** none.
- **UI:** compare mode with a draggable divider.
- **Repo placement:** theme preview layer.
- **Dependencies:** MKT-2300, MKT-2301.
- **Acceptance:**
  - [ ] Split compare with a divider.
  - [ ] Same page, data and scroll on both sides.
  - [ ] Toggle at phone width.
  - [ ] Keyboard adjustable divider.
- **Test plan:** UI (compare at desktop and phone width), a11y (divider keyboard and announcement).
- **Sources:** our design.
- **Baseline:** `[ ]` no compare mode.
- **Arabic and RTL:** The divider position and percentage are direction neutral; the split mirrors with the page.
