# 06.05 Page designer: templates, offline, permissions and limits

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `apps/web/tests/offline-queue-bounds.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/public/sw.js` (service worker exists), `apps/web/src/lib/transport.ts` (API transport), `packages/core/src/share/index.ts` (share envelope). Entries below are our design unless a Sources line says otherwise.

## Templates

### DSG-400 Template packs and versioning

- **Parent / sub-features:** child of DSG-021, children DSG-400.1 (pack format), DSG-400.2 (version chain), DSG-400.3 (built-in packs)
- **What it does:** A template pack is a versioned file that can contain page templates, layouts, a design system reference and sample data flags. Packs install as new items and never overwrite what the user already has.
- **Rules and edge cases:**
  - 1. A pack declares `v`, `id`, `name`, `items[]` and `requires[]`; each item is a page template (DSG-021) or a layout (DSG-001).
  - 2. Installing always creates new ids locally and records `originPack` and `originVersion` for update checks.
  - 3. An update to a pack lists which installed items changed and applies only on confirmation; items the user edited since install are skipped with a note.
  - 4. A pack that references a design system the user lacks installs its items with the default theme and lists the missing reference.
  - 5. Built-in packs ship with the app and are read-only; they can be duplicated but not edited in place.
  - 6. Pack size cap is 2 MB compressed; sample data is capped at 200 rows per database.
  - 7. Removing a pack removes only items it created and still owns, never user-created items.
- **Data:** `template_packs(id, pack_id, version, installed_at)` and `pages.pack_ref`, migration `041`.
- **API and events:** `POST /api/templates/install`, `POST /api/templates/:id/update`; events `template.installed`, `template.updated`.
- **UI:** install dialog listing items, size and requirements; an "Update available" badge on the pack in the template gallery.
- **Repo placement:** core `packages/core/src/templates/pack.ts` (new), repo `packages/db/src/repos/templates.ts` (new), handler `apps/web/src/server/handlers/templates/install/route.ts` (new).
- **Dependencies:** DSG-021, DSG-060, MKT-020.
- **Acceptance:**
  - [ ] Install never overwrites existing ids.
  - [ ] Update skips user-edited items.
  - [ ] Pack caps are enforced before any write.
  - [ ] Removing a pack leaves user items intact.
- **Test plan:** unit (pack validation and id remapping), handler (install twice), UI (update flow with one edited item).
- **Sources:** our design; `../research/appflowy-inventory-05-templates.md` (template gallery copies content into a workspace, idea input only).
- **Baseline:** `[ ]` no template system for pages.
- **Arabic and RTL:** Packs declare a direction per item; installing an RTL pack sets item direction to RTL and keeps sample text in Arabic where the pack provides it.

### DSG-401 Template variables and filling rules

- **Parent / sub-features:** child of DSG-021, children DSG-401.1 (variable set), DSG-401.2 (escaping), DSG-401.3 (prompt flow)
- **What it does:** Templates can contain placeholders that fill on creation: date, time, title, course, week number, and values the user is prompted for once. Unknown placeholders stay visible as text.
- **Rules and edge cases:**
  - 1. Supported placeholders are a fixed list; any other `{{...}}` is left as literal text and flagged in the preview.
  - 2. Date placeholders respect the locale calendar and digit preferences.
  - 3. A placeholder used in a database property fills with the property's type, and a type mismatch leaves the property empty with a warning.
  - 4. Placeholders inside code blocks are never filled.
  - 5. Prompted values are trimmed, capped at 200 characters, and escaped as text, never as markup.
  - 6. Filling is a single pass; a value that itself contains `{{` is not re-expanded.
  - 7. Creating a page from a template that needs prompts shows the prompt form before the page exists, with Cancel creating nothing.
- **Data:** template body JSON with placeholders in text leaves; no new table.
- **API and events:** `POST /api/templates/:id/apply` with `values` map; event `page.created.from_template`.
- **UI:** prompt form with one field per unknown placeholder, showing a live preview of the first three affected blocks.
- **Repo placement:** core `packages/core/src/templates/variables.ts` (new), test `packages/core/tests/templates-variables.test.ts` (new).
- **Dependencies:** DSG-400, DBS-003.
- **Acceptance:**
  - [ ] Unknown placeholders stay literal and are flagged.
  - [ ] Code blocks are never filled.
  - [ ] Single pass, no recursive expansion.
  - [ ] Cancel creates nothing.
- **Test plan:** unit (placeholder matrix, escaping), UI (prompt flow), manual script (Arabic values in an RTL template).
- **Sources:** our design.
- **Baseline:** `[ ]` none.
- **Arabic and RTL:** Placeholder values inherit the page direction; dates use the locale calendar, and Latin values inside Arabic sentences are bidi isolated.

## Offline and sync

### DSG-402 Editing a layout offline

- **Parent / sub-features:** child of DSG-007, children DSG-402.1 (offline read), DSG-402.2 (offline edit queue), DSG-402.3 (conflict on reconnect)
- **What it does:** Layouts and pages open and can be edited with no connection. Changes queue locally, apply optimistically, and sync when the connection returns, with the same conflict rules as online editing.
- **Rules and edge cases:**
  - 1. The last opened 20 layouts and their pages are cached for offline read, with widget data snapshots where the widget declares an offline source.
  - 2. Offline edits are queued in order with a monotonic local sequence and a device id.
  - 3. On reconnect the queue is sent in order; a rejected entry stops the queue and shows a per-entry resolution list, rather than dropping later entries silently.
  - 4. A widget whose data cannot be fetched offline shows its last snapshot with a "from cache" note and the snapshot time.
  - 5. The app never shows an edit as saved while it is only queued; the edit bar shows "Saved on this device" versus "Saved".
  - 6. Deleting a layout offline queues the delete and hides the layout immediately; the delete is reversible until it syncs.
  - 7. Offline mode disables marketplace install and any widget that requires a network call, with an explanation in the widget.
- **Data:** local queue table `sync_queue(id, device_id, seq, kind, payload, created_at)`; no server table.
- **API and events:** `POST /api/sync/layouts` batch; events `layout.queued`, `layout.synced`, `layout.conflict`.
- **UI:** an offline banner with the pending count and a "Review changes" link; per-entry resolution sheet on conflict.
- **Repo placement:** `apps/web/src/lib/offline-queue.ts` (new), `packages/db/src/sync.ts` (extended), worker caching in `apps/web/public/sw.js`.
- **Dependencies:** DSG-106, 12 history and sync area.
- **Acceptance:**
  - [ ] Offline edits survive a reload.
  - [ ] Queue sends in order and stops on rejection.
  - [ ] Cached widget data shows its age.
  - [ ] Queued deletes are reversible before sync.
- **Test plan:** unit (queue ordering and rejection), UI (airplane mode edit and reconnect), manual script (two devices editing offline).
- **Sources:** our design.
- **Baseline:** `[~]` a service worker exists in `apps/web/public/sw.js`; layout editing has no offline queue.
- **Arabic and RTL:** The offline banner and conflict sheet are translated; cached dates render in the locale format with an explicit time zone label.

### DSG-403 Who can edit a shared layout

- **Parent / sub-features:** child of DSG-060, children DSG-403.1 (viewer), DSG-403.2 (editor), DSG-403.3 (per widget locks)
- **What it does:** A shared dashboard or page can be view-only or editable by others, with the same role vocabulary as the rest of the product and an optional per widget lock so a shared header stays fixed.
- **Rules and edge cases:**
  - 1. A layout has one of three access modes: private, view, edit. Edit includes view.
  - 2. Viewers see live data from their own account where the widget is personal (due cards, streak) and shared data where the widget reads a shared database.
  - 3. A widget marked locked cannot be moved, resized or removed by anyone below the layout owner; its settings are read-only for them.
  - 4. Personal widgets on a shared layout always render the viewer's own values, never the owner's, and the widget says whose data it shows.
  - 5. Removing access takes effect on the next request; an open editor keeps working until its next save, which is rejected.
  - 6. A layout inside a shared page inherits the page's access mode unless the layout sets a narrower one.
  - 7. The owner always sees an access badge in the edit bar naming the mode.
- **Data:** `layouts.access text`, `layouts.locked_widgets text[]`; grants use the page grant table from the permissions area.
- **API and events:** `PATCH /api/layouts/:id/access`; events `layout.access.changed`, `layout.save.denied`.
- **UI:** share dialog with the three modes, a note that personal widgets show the viewer's own data, and a lock toggle per widget in edit mode.
- **Repo placement:** core `packages/core/src/designer/access.ts` (new), handler `apps/web/src/server/handlers/layouts/[id]/access/route.ts` (new).
- **Dependencies:** PRM-003, PRM-080, DSG-060.
- **Acceptance:**
  - [ ] Edit access is enforced on the server for every layout write.
  - [ ] Personal widgets never show the owner's data to a viewer.
  - [ ] Locked widgets cannot be changed below owner level.
  - [ ] Revocation blocks the next save.
- **Test plan:** handler (each mode against each write route), UI (viewer sees no edit affordances), manual script (revoke while the other user edits).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout sharing or grants exist.
- **Arabic and RTL:** The share dialog mirrors, the access badge is translated, and the "shows your data" note is worded so it reads correctly in Arabic.

## Limits, errors and performance

### DSG-404 Error states in a designed surface

- **Parent / sub-features:** child of DSG-005, children DSG-404.1 (widget error), DSG-404.2 (layout error), DSG-404.3 (data error)
- **What it does:** A widget that fails shows a compact error card with the reason and a retry, without taking down the page; a layout that cannot parse shows a safe recovery view; a data error inside a widget names the missing source.
- **Rules and edge cases:**
  - 1. Widget errors are caught by a per widget boundary; the card shows a short message, an error code, and Retry, plus Details in development builds only.
  - 2. A retry is rate limited to three automatic attempts with backoff, then only manual retry.
  - 3. A layout that fails schema validation renders the last known good revision with a banner, and offers a reset to the default layout.
  - 4. A widget whose database or view was deleted renders an empty state naming what is missing and a link to pick a new source.
  - 5. Errors never expose stack traces, file paths or SQL to the user.
  - 6. The error card keeps the widget's size so the rest of the grid does not jump.
  - 7. Repeated failures of the same widget are grouped in the error log with a count and first and last time.
- **Data:** `error_log(id, surface, widget_id, code, message, count, first_at, last_at)` local only, capped at 200 rows.
- **API and events:** events `widget.error`, `layout.parse.failed`; the error log is exportable for support.
- **UI:** error card with an icon, one sentence, a code and Retry; a page banner for layout level failures.
- **Repo placement:** `apps/web/src/components/designer/WidgetErrorBoundary.tsx` (new), `apps/web/src/lib/error-log.ts` (new), tests `apps/web/tests/designer-errors.test.tsx` (new).
- **Dependencies:** DSG-005, DSG-302.
- **Acceptance:**
  - [ ] One failing widget never blanks the page.
  - [ ] Automatic retries are capped at three.
  - [ ] A broken layout falls back to the last good revision.
  - [ ] No internal details reach the user.
- **Test plan:** unit (retry policy), UI (force each error), visual (error card at three sizes).
- **Sources:** our design.
- **Baseline:** `[~]` a Next.js `error.tsx` exists at the app level; there is no per widget boundary.
- **Arabic and RTL:** Error messages and codes are translated where a translation exists; codes and technical identifiers stay LTR inside the sentence.

### DSG-405 Hard limits for layouts and widgets

- **Parent / sub-features:** child of DSG-001, children DSG-405.1 (document limits), DSG-405.2 (widget limits), DSG-405.3 (surface limits)
- **What it does:** Fixed, published limits keep layouts fast and storage bounded, enforced at save time with a message that names the limit and the current value.
- **Rules and edge cases:**
  - 1. At most 300 placements per layout, 20 layouts per account, 64 KB of config per widget, 1 MB per layout document.
  - 2. At most 40 widgets per page header region and 200 widget blocks per page.
  - 3. At most 12 columns and 500 grid rows per breakpoint.
  - 4. Widget config nesting is capped at 8 levels; deeper JSON is rejected with the path.
  - 5. Limits are checked client side for a fast message and again on the server, which is authoritative.
  - 6. Reaching 90 percent of any limit shows a passive warning in the edit bar, once per session.
  - 7. Raising a limit requires a schema version change, so old clients never silently drop data.
- **Data:** limits in `packages/core/src/designer/limits.ts` as exported constants with tests.
- **API and events:** save route returns 422 with `{ limit, current, max }`; event `layout.limit.reached`.
- **UI:** edit bar warning chip, and a details dialog listing every limit with current usage.
- **Repo placement:** core `packages/core/src/designer/limits.ts` (new), tests `packages/core/tests/designer-limits.test.ts` (new).
- **Dependencies:** DSG-001.
- **Acceptance:**
  - [ ] Each limit is enforced on the server.
  - [ ] Rejection names the limit and current value.
  - [ ] Warnings appear once at 90 percent.
  - [ ] Limits are covered by tests.
- **Test plan:** unit (boundary values), handler (422 payload shape), UI (warning chip).
- **Sources:** our design.
- **Baseline:** `[ ]` no limits module.
- **Arabic and RTL:** Limit messages use locale number formatting and are translated; the usage dialog mirrors.

### DSG-406 Performance budget for a designed surface

- **Parent / sub-features:** child of DSG-002, children DSG-406.1 (budgets), DSG-406.2 (measurement), DSG-406.3 (degradation)
- **What it does:** A dashboard or designed page meets stated budgets on the reference laptop and a mid range phone, and degrades predictably when it cannot: fewer animations, fewer live updates, no 3D previews.
- **Rules and edge cases:**
  - 1. Budgets: interactive within 1.5 s on the reference laptop and 3 s on the mid range phone for a 30 widget layout; scroll at 55 fps; no long task above 100 ms after first paint.
  - 2. Widgets below the fold mount lazily with a 200 px preload margin and keep their reserved height.
  - 3. Live widgets refresh no more than once per 5 s while visible and pause entirely when hidden.
  - 4. When frame rate stays under 40 fps for 3 s, the surface turns off non essential animation and says so once in the widget menu.
  - 5. A 3D or heavy widget renders a static preview until the user interacts with it.
  - 6. Performance marks are recorded per surface and are available in a diagnostics panel, not sent anywhere by default.
  - 7. A layout that exceeds the budget shows which widgets are slowest in that panel, by render time.
- **Data:** local `perf_marks` ring buffer of 200 entries; no server storage.
- **API and events:** none; diagnostics export to a text file on request.
- **UI:** a diagnostics panel behind a menu entry, with a table of widgets and times.
- **Repo placement:** `apps/web/src/components/designer/DiagnosticsPanel.tsx` (new), `apps/web/src/lib/perf-marks.ts` (new), tests `apps/web/tests/designer-perf.test.tsx` (new).
- **Dependencies:** DSG-002, DSG-005.
- **Acceptance:**
  - [ ] Lazy mount keeps reserved heights.
  - [ ] Hidden widgets stop refreshing.
  - [ ] Degradation triggers only after sustained low frame rate.
  - [ ] Diagnostics stay local unless exported.
- **Test plan:** performance test on a 30 widget fixture, UI (hidden tab behavior), manual script on a mid range Android phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no budgets or diagnostics panel.
- **Arabic and RTL:** Diagnostics labels are translated; the exported file keeps identifiers in Latin script for support.

### DSG-407 Print and PDF export of a designed page

- **Parent / sub-features:** child of DSG-060, children DSG-407.1 (print stylesheet), DSG-407.2 (PDF), DSG-407.3 (fidelity limits)
- **What it does:** A designed page or dashboard prints to paper and exports to PDF with a readable layout, widget values as text, and an honest note about what cannot be kept.
- **Rules and edge cases:**
  - 1. Print layout is single column, ignores density and motion, and expands every collapsed section.
  - 2. Widgets print their title, current values and a small "as of" timestamp; charts print with a caption and their table alternative when one exists.
  - 3. Interactive controls are omitted; empty widgets print as "no data" rather than blank boxes.
  - 4. Page breaks avoid splitting a widget across pages where the widget fits on one page.
  - 5. Colors are adjusted for print with a light background even when the theme is dark, and the choice is shown before export.
  - 6. PDF export runs locally in the browser; no document is uploaded.
  - 7. The export includes a footer with the page title, the date and the app name.
- **Data:** none.
- **API and events:** none; a client event `page.printed` for local diagnostics.
- **UI:** Print preview dialog with options for background, tables and footers.
- **Repo placement:** `apps/web/app/print/[pageId]/page.tsx` (new), print styles in `apps/web/app/globals.css`, tests `apps/web/tests/print-layout.test.tsx` (new).
- **Dependencies:** DSG-301, DSG-205.
- **Acceptance:**
  - [ ] Print output is single column and static.
  - [ ] Widgets print values and timestamps.
  - [ ] No network upload during PDF export.
  - [ ] Page breaks do not split a fitting widget.
- **Test plan:** visual (print preview of a 20 widget page), UI (options), manual script (export in Arabic and RTL).
- **Sources:** our design.
- **Baseline:** `[ ]` no print route.
- **Arabic and RTL:** Print keeps the page direction, mirrors the layout, and uses the locale numerals; the footer is translated.
