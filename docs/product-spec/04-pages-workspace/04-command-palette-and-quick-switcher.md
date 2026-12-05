# 04.04 Command palette and quick switcher

**Status:** reachable - `apps/web/app/search/page.tsx` exists and the import graph reaches it; `apps/web/tests/dom/search-page-marks.test.tsx` imports it; not driven in a browser.

The command palette is the fastest way to reach anything: a page, a saved action, or a search result. This file specifies its modes, its ranking, its keyboard model and its states. Workspace search itself is PGS-040 and PGS-041; this file specifies the surface that calls it.

Research: `../research/obsidian-inventory-16-commands-hotkeys.md` (command palette and hotkeys, fetched 2026-11-29) and `../research/obsidian-inventory-08-search.md` (search, for ranking and operators). Both are behavior sources, and no code is copied.

## What exists

- `apps/web/src/components/CommandPalette.tsx` (381 lines) mounted once in `AppShell`, built on `cmdk`. It opens with Cmd or Ctrl K, has a debounced query, groups hits by kind through `SEARCH_KIND_LABELS` (`apps/web/src/lib/search-kinds.ts`), calls `/api/search`, keeps five recent searches in local storage (`apps/web/src/lib/recent-searches.ts`), and dispatches `lh:open-command-palette` for other buttons to open it.
- Quick actions in the palette come from a fixed icon list in the same component. Navigation entries come from `NAV` in `apps/web/src/components/nav.ts`.
- The full screen face is `apps/web/app/search/page.tsx`, which adds kind chips and an AI keyword planner at `/api/search/nl`.
- There is no page jump by title, no create from the palette, no preview pane, no result count per kind beyond the group header, and no explicit engine mode disclosure in the palette.

### PGS-060 [~] Palette shell and modes

- **Parent / sub-features:** parent PGS-040. Children PGS-060.1 to PGS-060.3.
- **What it does:** One overlay holds three modes: Search (default when the query has two or more characters), Commands (when the query starts with `>`), and Jump (when the query starts with `@`). The mode chip above the input names the active mode and clicking it cycles modes.
- **Rules and edge cases:**
  1. A bare query searches. Typing `>` switches to commands and strips the character from the query. Typing `@` switches to jump and strips it.
  2. Deleting the prefix returns to the previous mode with the query intact, so a mistaken prefix costs one keystroke.
  3. Escape closes the palette when the input is empty and clears the input when it is not, and a second Escape closes.
  4. The palette opens with the previous query cleared, never with a stale query from the last session, because a stale query looks like a result set the user did not ask for.
  5. Opening the palette from another surface with a seeded query (a selected word, a tag chip) fills the input and selects the text.
  6. The palette never opens over a blocking dialog and never opens twice; a second open request focuses the existing instance.
  7. The overlay traps focus while open and restores focus to the previously focused element on close.
- **Data:** no storage. Mode is client state.
- **API and events:** listens for `lh:open-command-palette` (exists) with an optional `detail: {query, mode}` payload.
- **UI:** centered overlay at 40 percent viewport height minimum, a mode chip, an input with a search icon, a result list, and a footer with key hints.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx` (exists, extend), mode parser in `apps/web/src/lib/palette-modes.ts` (new), tests `apps/web/tests/palette-modes.test.ts` (new).
- **Dependencies:** PGS-040.
- **Acceptance:**
  - [ ] `>` and `@` switch modes and are stripped from the query.
  - [ ] Escape clears a non-empty query and closes an empty one.
  - [ ] The palette opens with an empty input unless a query was seeded.
  - [ ] A second open request focuses the existing palette instead of stacking.
- **Test plan:** unit test for the mode parser including a query that contains `>` in the middle; UI test for the two step Escape; focus restoration test.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (command palette behavior; verified), `../research/obsidian-inventory-08-search.md` (search surface; verified).
- **Baseline:** [~] the palette has one mode and no prefix handling.
- **Arabic and RTL:** The overlay follows the interface direction, the mode chip sits at the reading start, and a query that starts with an Arabic letter is never mistaken for a prefix, because the prefixes are ASCII.

### PGS-061 [ ] Query input and debounce

- **Parent / sub-features:** parent PGS-060. Children PGS-061.1 to PGS-061.2.
- **What it does:** The input debounces typing before searching, trims whitespace, ignores queries shorter than two characters, and shows what it is doing while it waits.
- **Rules and edge cases:**
  1. The debounce is 180 ms. A query shorter than two characters after trimming shows no search and no spinner.
  2. A request in flight is cancelled when the query changes, so an older response never replaces a newer one. The latest query always wins.
  3. Leading and trailing whitespace is trimmed for the request but preserved in the input, so a user typing a phrase is not interrupted.
  4. A query over 200 characters is truncated for the request with a counter shown, matching the server cap in `/api/search`.
  5. Pasting a long text into the palette shows the truncated query and a hint that the full text can be searched on the search page.
  6. The input keeps the caret at the end when the query is seeded programmatically.
  7. IME composition (Arabic, Japanese) does not fire a search mid composition; the search runs after composition ends.
- **Data:** no storage.
- **API and events:** `GET /api/search?q=...` with an abort signal per request.
- **UI:** input with a subtle inline spinner at the trailing edge while a request is pending, and a character counter only when the cap is reached.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx` (extend), debounce hook `apps/web/src/lib/use-debounced-value.ts` (new if absent), tests `apps/web/tests/palette-query.test.ts` (new).
- **Dependencies:** PGS-040.
- **Acceptance:**
  - [ ] A one character query performs no request.
  - [ ] A superseded response never replaces a newer one.
  - [ ] IME composition does not trigger a search mid composition.
  - [ ] A query over 200 characters is truncated with a visible counter.
- **Test plan:** unit test with fake timers for debounce and cancellation; IME test by dispatching composition events; long query test.
- **Sources:** `../research/obsidian-inventory-08-search.md` (search as you type; verified at the claim level).
- **Baseline:** [~] the palette debounces but has no cancellation guard, no length cap and no IME handling.
- **Arabic and RTL:** Composition aware handling is required for Arabic diacritic entry. The counter and spinner positions mirror in RTL, and Arabic-Indic digits in the counter follow the user's numeral setting.

### PGS-062 [ ] Result grouping and ordering

- **Parent / sub-features:** parent PGS-060. Children PGS-062.1 to PGS-062.3.
- **What it does:** Results are grouped by kind with a header per kind and a count, ordered by a fixed kind priority, and within a kind by match quality then recency. The first result is selected so Enter acts immediately.
- **Rules and edge cases:**
  1. Kind priority is: pages and notes, then cards, then tasks, then lessons and courses, then everything else alphabetically by kind label. The order is a constant in one module so the palette and the search page agree.
  2. Within a kind, an exact title match ranks above a title prefix match, which ranks above a title substring, which ranks above a body match. Ties break by most recently updated.
  3. Each group header shows its total count even when only the first five rows are rendered, and "show all N" expands that group in place.
  4. Task hits keep the done marker from the API so a done task is visibly done, and done tasks never outrank open tasks with the same score.
  5. A kind with zero hits is omitted from the palette, while the search page shows it dimmed with a zero count, because the palette is a quick surface and the page is a full one.
  6. Grouping never mixes kinds inside a group, even when scores would interleave.
  7. Reordering the kind priority is a setting with a reset, and the setting affects both surfaces.
- **Data:** kind priority order in the settings store.
- **API and events:** none beyond `/api/search`.
- **UI:** sticky group headers with label and count, five rows per group in the palette, a highlight of the matched text in the title and snippet.
- **Repo placement:** ordering in `packages/core/src/search/rank.ts` (new), shared labels in `apps/web/src/lib/search-kinds.ts` (exists, extend with priority), tests `packages/core/tests/search-rank.test.ts` (new).
- **Dependencies:** PGS-040, PGS-061.
- **Acceptance:**
  - [ ] Exact title match outranks prefix, which outranks substring, which outranks body.
  - [ ] A done task never outranks an open task with the same score.
  - [ ] A zero hit kind is omitted in the palette and dimmed on the search page.
  - [ ] Kind priority changes apply to both surfaces.
- **Test plan:** unit test with a fixed fixture covering the four match classes and the done tie; UI test for expand in place; consistency test that palette and page use the same constant.
- **Sources:** `../research/obsidian-inventory-08-search.md` (result ordering; verified at the claim level), repo `apps/web/src/lib/search-kinds.ts` (verified).
- **Baseline:** [~] the palette groups by kind and shows counts, with no explicit match class ranking and no shared priority constant.
- **Arabic and RTL:** Arabic titles match with letter variant folding, so a query without diacritics finds a title with them. Group headers follow the interface direction and the match highlight covers the folded span in the original text.

### PGS-063 [ ] Jump mode: page by title and alias

- **Parent / sub-features:** parent PGS-060. Children PGS-063.1 to PGS-063.2.
- **What it does:** Jump mode searches page titles and aliases only, with fuzzy matching, and ranks recently opened pages first when scores are close. It is the "go to" surface, distinct from content search.
- **Rules and edge cases:**
  1. Fuzzy matching tolerates one transposition and one dropped character per term of four or more characters, and exact prefix always wins over fuzzy.
  2. An alias hit shows the page title with the alias as a secondary line, so the user sees which name matched.
  3. Recently opened pages get a recency bonus that decays over seven days and never overrides an exact title match.
  4. Pages in the trash are excluded, and a jump to a trashed page is impossible until it is restored.
  5. A title in another workspace is never suggested, even when the names are identical, because a jump that switches workspace silently is disorienting.
  6. Jump mode is capped at 50 results, and the footer states the cap when it is reached.
  7. An empty jump query lists the ten most recent pages, so the mode is useful with no typing.
- **Data:** recent page opens per device in local storage with timestamps.
- **API and events:** `GET /api/search/pages?q=...&limit=50` returning id, title, alias matched and last opened.
- **UI:** single flat list with the page icon, title, alias line and a kind hint when the target is a database row.
- **Repo placement:** handler `apps/web/src/server/handlers/search/pages/route.ts` (new), ranking in `packages/core/src/search/pages.ts` (new), tests `packages/core/tests/search-pages.test.ts` (new).
- **Dependencies:** PGS-040, PGS-060.
- **Acceptance:**
  - [ ] An alias hit shows the title and the matched alias.
  - [ ] A trashed page never appears in jump.
  - [ ] Identical titles in another workspace never appear.
  - [ ] An empty query lists ten recent pages.
- **Test plan:** unit test for fuzzy tolerance at the stated term length; handler test for trash exclusion and workspace isolation; UI test for the alias secondary line.
- **Sources:** `../research/obsidian-inventory-08-search.md` (quick switcher behavior; verified at the claim level), `../research/obsidian-inventory-01-links.md` (aliases in suggestions; verified).
- **Baseline:** [ ] there is no page jump; the palette has no title index.
- **Arabic and RTL:** Fuzzy matching runs on the folded form, so alef and ya variants match. The alias line renders in its own direction under a title that may have the other direction.

### PGS-064 [ ] Create from the palette

- **Parent / sub-features:** parent PGS-060. Children PGS-064.1 to PGS-064.2.
- **What it does:** When a query matches no page title exactly, the palette offers a create row that makes a page with that title in the current location and opens it. In jump mode it is the last row; in search mode it appears only when there are no results at all.
- **Rules and edge cases:**
  1. The create row is never selected by default, so Enter on a fresh query cannot create a page by accident.
  2. Creating from the palette uses the workspace's default new page parent, and the row states that parent ("Create in Inbox").
  3. A title that already exists as an alias of another page offers "open the aliased page" instead of creating a duplicate, with the create option still available under a secondary row.
  4. A title over 200 characters is refused with a message, and the input keeps the text.
  5. Creating a page is one write with a success toast that carries an undo action for ten seconds.
  6. In offline mode the create row is disabled with an explanation, because the palette cannot confirm the title is free without the server.
  7. A created page is added to recents immediately, so a second jump finds it.
- **Data:** page row created through the existing page repository.
- **API and events:** `POST /api/pages` with `{title, parent_id}`; emits `page.created`.
- **UI:** a distinct create row with a plus icon and the parent path, and a disabled state with a reason when offline.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx` (extend), creation handler `apps/web/src/server/handlers/pages/route.ts` (new per PGS-001), tests `apps/web/tests/palette-create.test.ts` (new).
- **Dependencies:** PGS-001, PGS-063, PGS-030.
- **Acceptance:**
  - [ ] Enter on a fresh query never creates a page.
  - [ ] The create row names the parent page.
  - [ ] An alias match offers open instead of duplicate create.
  - [ ] Offline disables create with an explanation.
- **Test plan:** UI test for default selection; test for alias duplicate prevention; offline test for the disabled state.
- **Sources:** `../research/obsidian-inventory-08-search.md` (create from search; verified at the claim level).
- **Baseline:** [ ] the palette cannot create a page.
- **Arabic and RTL:** The title typed in Arabic is stored as typed and displayed in its own direction in the row. The parent path renders with bidi isolation so an Arabic title inside a Latin path does not reorder the path separators.

### PGS-065 [~] Recent searches

- **Parent / sub-features:** parent PGS-060. Children PGS-065.1 to PGS-065.2.
- **What it does:** The palette remembers the last five executed searches on this device and shows them when the input is empty, with a clear action. Selecting one runs it again.
- **Rules and edge cases:**
  1. Only executed searches are stored: opening the palette and typing without choosing a result stores nothing.
  2. A query shorter than two characters is never stored, matching the existing rule in `recent-searches.ts`.
  3. Duplicates are case insensitive and move to the front rather than being added twice.
  4. The list is capped at five and the oldest drops off, and the clear action removes all entries for the device.
  5. Recents are device local and never sync, so a shared device does not leak a search from another person's session.
  6. Storage failures (private mode, quota) degrade to an empty list and never throw into the palette.
  7. A stored query is displayed exactly as typed, and a query that contains only a mode prefix is never stored.
- **Data:** `localStorage` key `lh-palette-recent-searches`, an array of strings, max five.
- **API and events:** none.
- **UI:** a "Recent searches" group at the top of an empty palette with a trash icon per row and a clear all action.
- **Repo placement:** `apps/web/src/lib/recent-searches.ts` (exists), palette rendering in `CommandPalette.tsx`, tests `apps/web/tests/recent-searches.test.ts` (exists or extend).
- **Dependencies:** PGS-060.
- **Acceptance:**
  - [ ] Only executed searches are stored.
  - [ ] Case insensitive dedupe moves an entry to the front.
  - [ ] The list caps at five and clear removes all.
  - [ ] A storage failure yields an empty list without an error.
- **Test plan:** unit tests already exist for the pure helpers; add a UI test for execution only storage and for the clear action.
- **Sources:** repo `apps/web/src/lib/recent-searches.ts` (verified), `../research/obsidian-inventory-08-search.md` (recent searches; verified at the claim level).
- **Baseline:** [~] implemented for the palette, with no per row delete and no test that typing without executing stores nothing.
- **Arabic and RTL:** Stored queries keep their exact characters, including Arabic diacritics, and render in their own direction inside the list.

### PGS-066 [ ] Quick actions catalog

- **Parent / sub-features:** parent PGS-060. Children PGS-066.1 to PGS-066.2.
- **What it does:** Command mode lists every action the app can perform that has a command, filtered by fuzzy match on the label and on a set of keywords. Each action shows its shortcut when it has one and is disabled with a reason when it cannot run.
- **Rules and edge cases:**
  1. Every action declares a stable id, a label, an optional shortcut, keywords, an availability function and a run function, in one registry that both the palette and the shortcuts settings read.
  2. An action whose availability function returns false is listed but disabled with its reason, rather than hidden, so a user can see why an action is unavailable.
  3. Running an action closes the palette unless the action declares `keepOpen`, which is used for toggles such as theme and sidebar.
  4. A shortcut shown in a row is the effective binding after user overrides, not the default, and a conflict is marked.
  5. Actions are grouped by area (navigation, page, study, appearance, data) with headers, and the order inside a group is alphabetical by label.
  6. The registry is the single source for the shortcut editor (PGS-034.4), so a new action appears in both places with no second registration.
  7. An action that throws shows a toast with the failure and keeps the palette open with the query, so the user can retry.
- **Data:** action registry in code; user bindings in the shortcut override store.
- **API and events:** none; actions call their own handlers.
- **UI:** grouped command list with label, area header, shortcut chip, and a disabled reason line.
- **Repo placement:** `apps/web/src/lib/commands.ts` (new registry), palette rendering in `CommandPalette.tsx`, tests `apps/web/tests/commands.test.ts` (new).
- **Dependencies:** PGS-034, PGS-060.
- **Acceptance:**
  - [ ] A disabled action appears with its reason and cannot be run.
  - [ ] A `keepOpen` action leaves the palette open.
  - [ ] A shortcut chip shows the effective binding after an override.
  - [ ] A throwing action shows a toast and keeps the query.
- **Test plan:** unit test for registry shape and uniqueness of ids; UI test for disabled reasons and keep open; conflict test with an overridden binding.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (command list and hotkey display; verified).
- **Baseline:** [ ] quick actions are a hardcoded icon list with no registry, keywords, availability or shortcut display.
- **Arabic and RTL:** Labels are localized and sorted by the localized label within a group, and shortcut chips keep Latin key names in both directions.

### PGS-067 [ ] Palette keyboard model

- **Parent / sub-features:** parent PGS-060. Children PGS-067.1 to PGS-067.2.
- **What it does:** The palette is fully operable from the keyboard: arrows move the selection, Enter runs it, Tab moves between the input and the result list, Cmd or Ctrl Enter opens a result in a side peek, and Alt Enter opens it in a new tab.
- **Rules and edge cases:**
  1. The selected row scrolls into view and the selection wraps at the ends of the list.
  2. Moving the selection with arrows never rewrites the query, and typing resets the selection to the first row.
  3. Cmd or Ctrl Enter is available only for results that have a side peek target, and the footer hint appears only when it applies.
  4. Escape follows PGS-060 rule 3, and Cmd or Ctrl K toggles the palette closed when it is already open.
  5. The footer lists three hints for the current mode and updates when the mode changes.
  6. A screen reader hears the selected row announced as "result 3 of 12, notes, title" through a live region that updates on selection change only.
  7. Keyboard focus never leaves the palette while it is open, and Tab cycles within the palette.
- **Data:** none.
- **API and events:** none.
- **UI:** visible selection highlight, footer key hints, and a live region for announcements.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx` (extend), tests `apps/web/tests/palette-keyboard.test.ts` (new).
- **Dependencies:** PGS-060, PGS-008.
- **Acceptance:**
  - [ ] Arrow selection wraps at both ends.
  - [ ] Typing resets selection to the first row.
  - [ ] Tab cycles inside the palette only.
  - [ ] Selection changes are announced once each.
- **Test plan:** keyboard only Playwright script across all three modes; live region assertion; wrap test at both ends.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (keyboard behavior; verified at the claim level).
- **Baseline:** [~] `cmdk` provides basic arrows and Enter, with no side peek, no new tab, no wrapping guarantee and no announcements.
- **Arabic and RTL:** Arrow left and right are not used for selection, so direction does not change the model. The footer hints mirror their order in RTL.

### PGS-068 [ ] Palette empty, error and offline states

- **Parent / sub-features:** parent PGS-060. Children PGS-068.1 to PGS-068.2.
- **What it does:** Every non-result state of the palette says what happened and what to do: empty query with recents, no results, request failed, offline, and search unavailable because the index is still building.
- **Rules and edge cases:**
  1. No results shows the query, a suggestion to try fewer words, and a create row when the mode allows it. It never shows a blank list.
  2. A failed request shows "Search is unavailable" with a retry action, and the palette keeps the query and the selection.
  3. Offline shows local matches only (pages already loaded on the device) with a banner that states results are limited to this device, and the retry is disabled.
  4. While the index is building after a fresh import, the state says so with a progress hint and falls back to title matching, so search is never simply broken.
  5. A rate limited response (429) shows a "slow down" message and a retry that is disabled for two seconds.
  6. The engine mode from `/api/search` (`fts5` or `like`) appears in the footer when it is the degraded mode, so a user knows why ranking looks crude.
  7. An error never clears the query, and closing and reopening restores the same state until the user changes the query.
- **Data:** last successful result set cached per query in memory for the session.
- **API and events:** uses the `mode` field already returned by `/api/search`.
- **UI:** inline state panel inside the list area with an icon, a one line message and one action.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx` (extend), tests `apps/web/tests/palette-states.test.ts` (new).
- **Dependencies:** PGS-040, PGS-030.
- **Acceptance:**
  - [ ] No results shows the query and at least one action.
  - [ ] A failure keeps the query and offers retry.
  - [ ] Offline limits results to local pages and states the limit.
  - [ ] The degraded engine mode is disclosed in the footer.
- **Test plan:** UI test per state with mocked responses; offline run; check that the query survives a failure.
- **Sources:** `../research/obsidian-inventory-08-search.md` (search states; verified at the claim level), repo `/api/search` (verified).
- **Baseline:** [~] the palette has an honest no results state and surfaces the engine mode, with no offline, 429 or index building state.
- **Arabic and RTL:** State messages follow the interface direction, and the query is quoted back inside bidi isolation so an Arabic query inside an English message keeps its order.

### PGS-069 [ ] Result preview pane

- **Parent / sub-features:** parent PGS-060. Children PGS-069.1 to PGS-069.2.
- **What it does:** On a wide screen, the selected result shows a preview on the right: the page title, the matching snippet with the term highlighted, the path, the last edited time and up to three backlinks. On a narrow screen the preview is a second step after Enter.
- **Rules and edge cases:**
  1. The preview loads after a 120 ms dwell on a selection so fast arrow movement does not fire a request per row.
  2. The preview never executes scripts from page content and renders text only, because a preview of untrusted content is a script injection surface.
  3. A preview of a page the viewer cannot read is never requested, and the row would not exist in that case (PGS-021.4).
  4. The preview shows at most 400 characters of context around the match.
  5. For a task hit the preview shows the task's notes, project, due date and done state instead of a page preview.
  6. A preview failure shows "preview unavailable" inside the pane and never blocks opening the result.
  7. The pane remembers its width per user within the session and collapses below 1,024 pixels of viewport width.
- **Data:** none beyond the page read.
- **API and events:** `GET /api/pages/[id]/preview?q=...` returning a sanitized text excerpt and metadata.
- **UI:** right pane with a header, excerpt, metadata line and backlink chips; a skeleton while loading.
- **Repo placement:** `apps/web/src/components/palette/PreviewPane.tsx` (new), handler `apps/web/src/server/handlers/pages/preview/route.ts` (new), tests `apps/web/tests/palette-preview.test.ts` (new).
- **Dependencies:** PGS-040, KNW-002.
- **Acceptance:**
  - [ ] Fast arrow movement fires at most one preview request per dwell.
  - [ ] Preview text is rendered as text and no script can run from it.
  - [ ] A preview failure does not block opening the result.
  - [ ] The pane collapses below 1,024 pixels.
- **Test plan:** unit test for the dwell debounce; security test with a page containing a script tag and an event handler attribute; responsive visual check.
- **Sources:** `../research/obsidian-inventory-08-search.md` (preview behavior; verified at the claim level).
- **Baseline:** [ ] the palette has no preview pane.
- **Arabic and RTL:** The pane sits on the left in RTL interfaces. Excerpts keep their own direction, and the highlight is drawn on the original characters, not on the folded form.

### PGS-070 [ ] AI keyword planner in the palette

- **Parent / sub-features:** parent PGS-060. Children PGS-070.1 to PGS-070.2.
- **What it does:** For a natural language query, the palette offers one row: "plan this search with AI". Choosing it calls `/api/search/nl` and shows the plan (queries and kinds) before running anything. The AI never answers, it only chooses what to look for.
- **Rules and edge cases:**
  1. The row appears only when the query has five or more words, because a short query is already a good keyword query.
  2. The plan is shown before execution, with each generated query as an editable chip, and nothing runs until the user confirms.
  3. When the planner needs setup (no key configured), the row explains that and links to settings, and it never silently falls back to a plain search that pretends to be planned.
  4. A plan that returns zero queries is treated as a failure with a message, not as an empty result.
  5. The planner never widens the result set beyond the user's own data, and the plan cannot include external sources.
  6. Results from a plan are labeled with the plan chip so the user can tell planned results from typed ones.
  7. The planner has a per minute cap and a visible "try again in N seconds" state when the cap is hit.
- **Data:** none stored; plans are session only unless the user saves the search (PGS-041).
- **API and events:** `POST /api/search/nl` (exists) with `{q}` returning `{queries, kinds, needsSetup}`.
- **UI:** one planner row with a sparkle icon, a plan review panel with editable chips, and a confirm action.
- **Repo placement:** `apps/web/src/components/palette/PlannerRow.tsx` (new), tests `apps/web/tests/palette-planner.test.ts` (new).
- **Dependencies:** PGS-040, PGS-041.
- **Acceptance:**
  - [ ] The row appears only at five or more words.
  - [ ] Nothing runs before the plan is confirmed.
  - [ ] A missing key shows the setup path and no fake plan.
  - [ ] Planned results carry the plan chip.
- **Test plan:** UI test for the word threshold and the confirm step; handler test for the setup case; cap test.
- **Sources:** repo `apps/web/app/api/search/nl` (verified), repo `apps/web/app/search/page.tsx` (verified).
- **Baseline:** [~] the planner exists on the search page and not in the palette, and it runs without a plan review step there.
- **Arabic and RTL:** Arabic natural language queries are accepted, and the plan chips render in their own direction. Generated queries keep the user's language rather than translating.

### PGS-071 [ ] Palette scope and workspace isolation

- **Parent / sub-features:** parent PGS-060. Children PGS-071.1 to PGS-071.2.
- **What it does:** The palette searches only the active workspace, plus anything explicitly shared into it. A user with several workspaces sees no cross contamination, and the footer names the active workspace when there is more than one.
- **Rules and edge cases:**
  1. The workspace id is sent with every search request and enforced server side, not only filtered in the client.
  2. A shared page from another workspace appears only when it is in the active workspace's shared list, and its row carries a "shared" chip.
  3. Switching workspace clears the query and the recents view for the palette, because a query written for one context rarely applies to another.
  4. The footer shows the workspace name only when the user has two or more, to avoid clutter for the common single workspace case.
  5. Jump mode and search mode both honor the workspace scope, and a saved search from another workspace is not listed.
  6. An admin or owner viewing a workspace they do not own sees the same scope rules, with no implicit wider visibility.
  7. A request without a workspace id is refused rather than defaulted, so a client bug cannot search across everything.
- **Data:** active workspace id from the workspace store.
- **API and events:** `/api/search` and `/api/search/pages` require `workspaceId`.
- **UI:** footer workspace name and a shared chip on rows from a shared source.
- **Repo placement:** handler guards in `apps/web/src/server/handlers/search/route.ts` (extend), tests `apps/web/tests/search-scope.test.ts` (new).
- **Dependencies:** PGS-007, PGS-021.
- **Acceptance:**
  - [ ] A request without a workspace id is refused.
  - [ ] A page in another workspace never appears.
  - [ ] A shared page appears with a shared chip.
  - [ ] Switching workspace clears the palette query.
- **Test plan:** handler test for the missing id refusal; two workspace fixture test; UI test for the shared chip.
- **Sources:** `../research/notion-inventory-04-sharing.md` (workspace scope and sharing; dated claims), our design for the refusal rule.
- **Baseline:** [ ] `/api/search` has no workspace parameter.
- **Arabic and RTL:** Workspace names render in their own direction in the footer, and the shared chip label follows the interface language.

### PGS-072 [ ] Palette performance and preloading

- **Parent / sub-features:** parent PGS-060. Children PGS-072.1 to PGS-072.2.
- **What it does:** The palette opens instantly and stays responsive: it is mounted once, its data fetching is lazy, and it preloads nothing until the user types.
- **Rules and edge cases:**
  1. Opening the palette renders the shell in under 50 ms on the reference profile, before any data request.
  2. The result list renders at most 50 rows at a time with a "show more" per group, so a broad query does not build a thousand row DOM.
  3. Icons and labels for kinds are imported statically in a small map, so opening the palette does not pull the whole icon library.
  4. The palette's own code is loaded with the app shell, not on first open, because a delayed open defeats its purpose.
  5. A query repeated within five seconds reuses the cached response for that query instead of requesting again.
  6. Memory for the session cache is capped at 50 queries, dropping the oldest first.
  7. The palette never blocks typing while a request is pending, and the previous results stay visible dimmed until the new ones arrive.
- **Data:** in memory query cache, 50 entries.
- **API and events:** none.
- **UI:** dimmed previous results during a pending request, and a per group "show more" control.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx` (extend), cache in `apps/web/src/lib/palette-cache.ts` (new), tests `apps/web/tests/palette-perf.test.ts` (new).
- **Dependencies:** PGS-061.
- **Acceptance:**
  - [ ] The shell renders in under 50 ms with no request.
  - [ ] At most 50 rows render at once.
  - [ ] A repeated query within five seconds makes no request.
  - [ ] Typing is never blocked by a pending request.
- **Test plan:** performance test with a cold cache; cache test with timestamps; DOM row count assertion.
- **Sources:** our design; the numbers are `proposal` values.
- **Baseline:** [ ] no cache and no row cap exist.
- **Arabic and RTL:** No direction specific behavior beyond label rendering.

### PGS-073 [ ] Palette accessibility and RTL

- **Parent / sub-features:** parent PGS-060. Children PGS-073.1 to PGS-073.2.
- **What it does:** The palette is a dialog with a combobox and a listbox, labelled and described, and it works with a screen reader in both directions and in Arabic.
- **Rules and edge cases:**
  1. The overlay has `role="dialog"` with `aria-modal="true"` and an accessible name from the mode label, and the input is a combobox with `aria-expanded` and `aria-controls` pointing at the listbox.
  2. Each option has `aria-selected` on exactly one row, and the active descendant points at it so the screen reader reads the row, not the input.
  3. Group headers are presentational for the listbox and the group name is included in each option's accessible name, so a row is never read without its kind.
  4. Contrast of the selection highlight against text meets 4.5 to 1 in both light and dark themes.
  5. In an RTL interface the overlay mirrors, the icon sits at the reading start, and the shortcut chips sit at the reading end.
  6. Arabic queries are read correctly because the input declares its direction from the first strong character, and a mixed query does not reorder.
  7. Reduced motion removes the overlay's scale animation and keeps a plain fade of at most 100 ms.
- **Data:** none.
- **API and events:** none.
- **UI:** dialog and combobox semantics, selection highlight, mirrored layout in RTL.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx` (extend), tests `apps/web/tests/palette-a11y.test.ts` (new).
- **Dependencies:** PGS-060, PGS-012.
- **Acceptance:**
  - [ ] The active descendant points at the selected row.
  - [ ] Each option's accessible name includes its kind.
  - [ ] Selection contrast passes in both themes.
  - [ ] RTL mirrors the icon and shortcut positions.
- **Test plan:** axe pass; manual screen reader script in both directions; contrast measurement.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (accessibility requirements; verified at the claim level).
- **Baseline:** [~] `cmdk` provides listbox semantics, with no guaranteed active descendant, no kind in the option name and no RTL check.
- **Arabic and RTL:** This entry is the direction authority for the palette: mirrored overlay, reading start icon, reading end shortcuts, per query direction detection, and Arabic labels in the option names.
