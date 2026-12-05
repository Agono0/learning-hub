# 07.16 Design marketplace: moving pages between theme versions

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` (token parsing and contrast helpers), `apps/web/app/globals.css` (palette families) and the theme update rules in MKT-702. Everything below is our design unless a Sources line says otherwise.

### MKT-1500 Which theme a page uses

- **Parent / sub-features:** child of MKT-702, children MKT-1500.1 (resolution), MKT-1500.2 (inherit), MKT-1500.3 (explicit)
- **What it does:** Every page resolves to exactly one theme version, either inherited from the space or set explicitly, and the editor shows which it is.
- **Rules and edge cases:**
  - 1. Resolution order: page explicit theme, then the space default, then the app default.
  - 2. A page that inherits shows "from space default" with a link to change the space default if the user has permission.
  - 3. Setting an explicit theme on a page pins the version the user chose, not "latest".
  - 4. Removing the explicit theme returns the page to inheritance.
  - 5. Resolution is stored as a reference with a version, so a later update never changes an existing page silently.
  - 6. A page whose theme version is no longer installed renders with neutral tokens and a note in the editor only.
  - 7. The resolved theme is included in the page export (DSG-1100) as a name and version, not as tokens.
- **Data:** page `themeRef` or null for inherit.
- **API and events:** none.
- **UI:** a theme row in page settings showing resolved and inherited state.
- **Repo placement:** page settings, theme resolution module.
- **Dependencies:** MKT-702, DSG-1100.
- **Acceptance:**
  - [ ] Order of resolution enforced.
  - [ ] Explicit pins the version.
  - [ ] Missing version falls back visibly.
  - [ ] Export carries name and version only.
- **Test plan:** unit (resolution matrix), UI (inherit, pin, unpin).
- **Sources:** our design.
- **Baseline:** `[~]` a theme is chosen in settings; per page resolution is not confirmed.
- **Arabic and RTL:** The row is translated; theme names keep their own direction.

### MKT-1501 Updating many pages to a new theme version

- **Parent / sub-features:** child of MKT-1500, children MKT-1501.1 (selection), MKT-1501.2 (preview), MKT-1501.3 (batch)
- **What it does:** A user can move a set of pages from one theme version to another in one action, with a preview of the affected pages and a report.
- **Rules and edge cases:**
  - 1. The selection is by current theme version, with counts shown per page before applying.
  - 2. The preview renders three sample pages from the selection in the new version, chosen as the smallest, the largest and one with images.
  - 3. Pages with an explicit theme are only changed if the user includes them explicitly; inherited pages are never pinned by the batch.
  - 4. The batch runs in groups of 20 with progress and a per page result.
  - 5. A page that fails to render in the new version is left on the old version and listed in the report.
  - 6. The whole batch is undoable within 30 minutes as one action.
  - 7. The batch never changes page content, only the theme reference.
- **Data:** batch job with per page results.
- **API and events:** events `theme.migrated` with counts.
- **UI:** a migration screen with selection, preview and report.
- **Repo placement:** theme migration module, page settings.
- **Dependencies:** MKT-1500.
- **Acceptance:**
  - [ ] Explicit pages only when included.
  - [ ] Inherited pages never pinned.
  - [ ] Failures left on the old version.
  - [ ] Undo within 30 minutes.
- **Test plan:** handler (partial failure), UI (preview samples), manual script (undo a batch).
- **Sources:** our design.
- **Baseline:** `[ ]` no batch migration.
- **Arabic and RTL:** Preview samples include an Arabic page so direction and shaping are checked.

### MKT-1502 Checking a version change before migrating

- **Parent / sub-features:** child of MKT-1501, children MKT-1502.1 (diff), MKT-1502.2 (risk), MKT-1502.3 (blockers)
- **What it does:** Before a migration the user sees the token diff between versions and a short risk list for the pages involved.
- **Rules and edge cases:**
  - 1. The diff is the token level diff from MKT-1101, summarised as counts of changed, added and removed tokens.
  - 2. Risk items: pages using a token the new version removes, pages with images whose scrim depends on luminance, pages with more than 200 blocks, and pages with an explicit theme.
  - 3. Each risk item lists the affected pages by name with a count, capped at 20 names.
  - 4. A migration with any blocker (a removed token used by a page) requires an explicit acknowledgement per blocker group.
  - 5. The check reads current page data, so it is accurate at the moment it runs and stale after edits; the screen says when it was computed.
  - 6. No risk item is advisory only in wording; each one says what will happen.
  - 7. The check runs locally from cached page data and never uploads page content.
- **Data:** risk report.
- **API and events:** none.
- **UI:** a risk list with acknowledgement checkboxes.
- **Repo placement:** theme migration module.
- **Dependencies:** MKT-1501, MKT-1101.
- **Acceptance:**
  - [ ] Four risk kinds computed.
  - [ ] Blockers need acknowledgement.
  - [ ] Staleness stated.
  - [ ] Runs locally.
- **Test plan:** unit (risk computation fixtures), UI (acknowledge blockers).
- **Sources:** our design.
- **Baseline:** `[ ]` no pre migration risk check.
- **Arabic and RTL:** Risk text is translated; page names keep their own direction.

### MKT-1503 Rolling back a migration

- **Parent / sub-features:** child of MKT-1501, children MKT-1503.1 (undo), MKT-1503.2 (partial), MKT-1503.3 (expiry)
- **What it does:** A migration can be undone as a whole or per page within 30 minutes, and after that each page can still be moved back individually.
- **Rules and edge cases:**
  - 1. Undo restores the previous theme reference for every page in the batch, including pages that failed and were never changed.
  - 2. Per page undo is available from the page settings at any time by choosing the previous version.
  - 3. The batch record keeps the previous references for 90 days for reference, then drops them.
  - 4. Undo never touches page content or the theme itself.
  - 5. An undo after a page was edited in between keeps the edits and only changes the theme reference.
  - 6. Undo is itself recorded as an event so the history is complete.
  - 7. A page moved by a later batch cannot be undone by an older batch; the older undo skips it and says so.
- **Data:** batch record with previous references.
- **API and events:** events `theme.migration.undone`.
- **UI:** an undo action in the migration report and per page in settings.
- **Repo placement:** theme migration module.
- **Dependencies:** MKT-1501.
- **Acceptance:**
  - [ ] Whole and per page undo.
  - [ ] Edits preserved.
  - [ ] Older batch skips newer moves.
  - [ ] Undo is recorded.
- **Test plan:** handler (overlapping batches), UI (undo within and after 30 minutes).
- **Sources:** our design.
- **Baseline:** `[ ]` no rollback path.
- **Arabic and RTL:** Report text is translated; the list mirrors.

### MKT-1504 Migrating when the new version is not installed

- **Parent / sub-features:** child of MKT-1502, children MKT-1504.1 (offline), MKT-1504.2 (queue), MKT-1504.3 (order)
- **What it does:** A migration to a version the device does not have cached is queued and applied after the package is fetched, with the pages untouched until then.
- **Rules and edge cases:**
  - 1. The migration screen states that the version must be fetched and offers to fetch it now if online.
  - 2. Offline, the migration is queued with the batch definition and applied on next online open.
  - 3. Pages keep their current theme until the package is present and verified (MKT-904).
  - 4. A queued migration that references a version removed in the meantime is dropped with a notice.
  - 5. Queue order is the order the batches were created, and each batch is idempotent.
  - 6. The user can cancel a queued migration before it applies.
  - 7. A queued migration never blocks app start.
- **Data:** migration queue.
- **API and events:** events `theme.migration.queued`.
- **UI:** a queued state in the migration report.
- **Repo placement:** theme migration module, package cache.
- **Dependencies:** MKT-1502, MKT-904.
- **Acceptance:**
  - [ ] Pages unchanged until verified.
  - [ ] Idempotent batches.
  - [ ] Cancellable before apply.
  - [ ] Never blocks start.
- **Test plan:** handler (queue, cancel, removed version), manual script (migrate offline then reconnect).
- **Sources:** our design.
- **Baseline:** `[ ]` no migration queue.
- **Arabic and RTL:** Queue states are translated.

### MKT-1505 Telling readers about a visual change

- **Parent / sub-features:** child of MKT-1501, children MKT-1505.1 (notice), MKT-1505.2 (scope), MKT-1505.3 (no notice)
- **What it does:** When a shared page changes theme version, the page shows a small note that its appearance changed, for readers who saw the earlier version.
- **Rules and edge cases:**
  - 1. The note appears once per reader per page version, on the next visit, and is dismissible.
  - 2. It states only that the appearance changed and when, never who changed it.
  - 3. It is suppressed for pages the reader has never seen before.
  - 4. It never appears on a page whose theme change was only a patch that altered no visible token.
  - 5. The note is one line, does not cover content and disappears after 10 seconds if ignored.
  - 6. It is off for private pages, where the owner is the only reader and already knows.
  - 7. The reader's dismissal is stored locally and never synced.
- **Data:** page theme version per reader.
- **API and events:** none.
- **UI:** a one line note at the top of the page.
- **Repo placement:** public page renderer.
- **Dependencies:** MKT-1501, DSG-806.
- **Acceptance:**
  - [ ] Once per reader per version.
  - [ ] Patch with no visible change suppresses it.
  - [ ] Never names a person.
  - [ ] Dismissal local only.
- **Test plan:** UI (return visit, first visit), unit (visible change detection).
- **Sources:** our design.
- **Baseline:** `[ ]` no reader notice.
- **Arabic and RTL:** The note is translated and mirrors; dates use the locale calendar.

### MKT-1506 Migration and accessibility disclosure

- **Parent / sub-features:** child of MKT-1502, children MKT-1506.1 (checks), MKT-1506.2 (block), MKT-1506.3 (record)
- **What it does:** A migration is blocked when the new version fails the accessibility checks the old one passed, and the record says which check regressed.
- **Rules and edge cases:**
  - 1. Before applying, the contrast and focus ring results of both versions are compared.
  - 2. A migration that would take a page from passing to failing on any pair is blocked with the pair named.
  - 3. The user can override once per batch with an explicit acknowledgement that the page will fail that check.
  - 4. The page's accessibility disclosure (MKT-1300) updates to the new version's results after migration.
  - 5. A migration that improves results is allowed without a prompt and noted in the report.
  - 6. The comparison uses stored results from each version, not a fresh measurement.
  - 7. The batch record keeps the comparison so a later review can see what was known.
- **Data:** comparison result per batch.
- **API and events:** events `theme.migration.blocked` with the failing pair.
- **UI:** a blocked state with the pair and an override checkbox.
- **Repo placement:** theme migration module.
- **Dependencies:** MKT-1502, MKT-1301.
- **Acceptance:**
  - [ ] Regression blocks by default.
  - [ ] Override is per batch and explicit.
  - [ ] Disclosure updates after migration.
  - [ ] Comparison stored.
- **Test plan:** handler (regressing version), UI (override), unit (comparison).
- **Sources:** our design.
- **Baseline:** `[ ]` no accessibility gating for migration.
- **Arabic and RTL:** The failing pair is named with its token names; the message is translated.
