# 06.12 Page designer: widget data, refresh and caching

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/designer-refresh.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx` (widget registry and per widget data hooks), `apps/web/src/lib/plugins.ts` (declarative plugin widgets) and `packages/core/src/designer` (layout document types from DSG-002). Everything below is our design unless a Sources line says otherwise.

### DSG-1200 Refresh policy per widget

- **Parent / sub-features:** child of DSG-005, children DSG-1200.1 (modes), DSG-1200.2 (defaults), DSG-1200.3 (caps)
- **What it does:** Each widget type declares how its data refreshes (live, interval or on open), and a layout cannot ask for a faster cadence than the type allows.
- **Rules and edge cases:**
  - 1. Modes: `live` (updates from a local event), `interval` (refetch on a fixed period) and `onOpen` (fetch when the page is opened and on manual refresh only).
  - 2. The type declares a minimum interval; a layout setting below it is clamped and says so in the settings panel.
  - 3. Live mode is only allowed for widgets reading local state, such as the session timer, never for a network query.
  - 4. Defaults: local state widgets live, counters on open, charts on a 5 minute interval.
  - 5. A page never has more than 3 widgets on an interval under 60 seconds, and the designer warns when a layout reaches that limit.
  - 6. Refresh pauses when the page is hidden and resumes on visibility with one fetch, not a burst of missed intervals.
  - 7. Every widget shows the time of its last successful fetch in its settings panel.
- **Data:** registry fields `refreshMode`, `minIntervalMs`; placement `intervalMs`.
- **API and events:** none.
- **UI:** an interval control in the widget settings panel with the minimum shown.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx` (registry extended), core `packages/core/src/designer/refresh.ts` (new).
- **Dependencies:** DSG-005, DSG-600.
- **Acceptance:**
  - [ ] Clamping is applied and explained.
  - [ ] Live mode is refused for network widgets.
  - [ ] The three widget cap is warned.
  - [ ] Hidden pages do not fetch.
- **Test plan:** unit (clamping, visibility resume), UI (set an interval below the minimum), handler (count fetches while hidden).
- **Sources:** our design.
- **Baseline:** `[~]` `widgets.tsx` defines widget types with data hooks; a refresh policy model is not confirmed.
- **Arabic and RTL:** Interval labels use locale digits; the panel mirrors.

### DSG-1201 Cached snapshots

- **Parent / sub-features:** child of DSG-1200, children DSG-1201.1 (write), DSG-1201.2 (read), DSG-1201.3 (invalidation)
- **What it does:** Widget data is cached as a small snapshot per widget, so a page opens with last known values instead of empty boxes, and the cache is invalidated by the events that change the data.
- **Rules and edge cases:**
  - 1. A snapshot holds the widget's last result, the fetch time and a schema version, under 8 KB per widget.
  - 2. Snapshots are written after a successful fetch only; a failed fetch never overwrites a good snapshot.
  - 3. On open, a widget renders its snapshot immediately and fetches in the background; the snapshot is replaced only when the fetch succeeds.
  - 4. Invalidation: a local mutation event clears the snapshots of widgets that read the affected source, matched by source id.
  - 5. Snapshots are stored per user per device and never synced, because they are disposable.
  - 6. A snapshot older than 7 days is deleted at start and the widget shows its loading state.
  - 7. The cache key includes the widget type, the placement id and the source ids, so two placements never share a snapshot.
- **Data:** `widget_snapshot` store with key, value, fetchedAt, schemaVersion.
- **API and events:** events `widget.snapshot.invalidated` with source id.
- **UI:** no new UI; the stale indicator (DSG-1202) covers presentation.
- **Repo placement:** core `packages/core/src/designer/snapshots.ts` (new), local storage layer.
- **Dependencies:** DSG-1200.
- **Acceptance:**
  - [ ] Failed fetches never overwrite a snapshot.
  - [ ] Snapshot renders before the fetch resolves.
  - [ ] Invalidation matches by source id.
  - [ ] Snapshots never sync.
- **Test plan:** unit (cache key, invalidation), UI (open a page with a warm cache, then offline).
- **Sources:** our design.
- **Baseline:** `[ ]` no widget snapshot cache.
- **Arabic and RTL:** Snapshot content keeps its stored direction; dates inside snapshots are stored as ISO and formatted at render.

### DSG-1202 Stale data indicators

- **Parent / sub-features:** child of DSG-1201, children DSG-1202.1 (thresholds), DSG-1202.2 (appearance), DSG-1202.3 (offline)
- **What it does:** A widget shows that its data is old after a per type threshold, without shouting, and the indicator never replaces the value.
- **Rules and edge cases:**
  - 1. Thresholds: counters 15 minutes, charts 1 hour, lists 1 hour, session timer never stale.
  - 2. The indicator is a small dot with a text alternative stating the age, not a banner.
  - 3. The value stays visible with reduced contrast no lower than 4.5:1; the stale state is never conveyed by color alone.
  - 4. Hovering or focusing the dot shows the exact fetch time and a refresh action.
  - 5. Offline, every widget with a snapshot shows the stale indicator and the page shows one offline line, not one per widget.
  - 6. A widget that has never fetched shows a loading state, never a stale dot.
  - 7. The indicator is suppressed in the public view (DSG-806), where the visitor cannot refresh anyway.
- **Data:** derived from snapshot `fetchedAt` and type threshold.
- **API and events:** none.
- **UI:** dot plus tooltip and an accessible label.
- **Repo placement:** widget wrapper component.
- **Dependencies:** DSG-1201.
- **Acceptance:**
  - [ ] Thresholds per type.
  - [ ] Not color only.
  - [ ] One offline line per page.
  - [ ] Never fetched shows loading.
- **Test plan:** visual (fresh, stale, offline), a11y (screen reader reads the age).
- **Sources:** our design.
- **Baseline:** `[ ]` no stale indicators.
- **Arabic and RTL:** Age text is translated with locale plural rules; the dot sits at the end edge and mirrors.

### DSG-1203 Manual refresh

- **Parent / sub-features:** child of DSG-1200, children DSG-1203.1 (per widget), DSG-1203.2 (per page), DSG-1203.3 (limits)
- **What it does:** A user can refresh one widget or the whole page, with a short cooldown and honest feedback about what actually refreshed.
- **Rules and edge cases:**
  - 1. Per widget refresh is available from the stale dot menu and the settings panel; per page refresh from the page header.
  - 2. Cooldown is 5 seconds per widget and 10 seconds per page; during cooldown the action is disabled with the remaining seconds.
  - 3. Page refresh runs the widgets in parallel with a concurrency of 4, so a slow widget does not block the rest.
  - 4. The result reports per widget success or failure, and a failure keeps the previous value with the stale indicator.
  - 5. Manual refresh never resets scroll position or collapses an open panel.
  - 6. Live widgets are not refetched by a page refresh; they already reflect local state.
  - 7. Refresh is not available in the public view.
- **Data:** cooldown timestamps local only.
- **API and events:** events `widget.refreshed` with counts by outcome.
- **UI:** refresh buttons with a spinner in place and a per widget result list.
- **Repo placement:** widget wrapper and page header components.
- **Dependencies:** DSG-1200, DSG-1202.
- **Acceptance:**
  - [ ] Cooldowns enforced.
  - [ ] Concurrency limited to 4.
  - [ ] Failures keep the previous value.
  - [ ] Scroll and panels preserved.
- **Test plan:** UI (refresh with one failing widget), unit (cooldown), handler (concurrency).
- **Sources:** our design.
- **Baseline:** `[ ]` no manual refresh.
- **Arabic and RTL:** Result list is translated and mirrors; counts use locale digits.

### DSG-1204 Live versus scheduled updates

- **Parent / sub-features:** child of DSG-1200, children DSG-1204.1 (live events), DSG-1204.2 (batching), DSG-1204.3 (ordering)
- **What it does:** Widgets that can update from local events do so without polling, and events that arrive together are batched into one render.
- **Rules and edge cases:**
  - 1. Live widgets subscribe to a typed local event bus; the timer, the queue and the session chip use it.
  - 2. Events within 50 ms are batched into one render pass.
  - 3. An event that arrives while the page is hidden updates the snapshot and does not render.
  - 4. Out of order events are dropped if their sequence is older than the last applied one.
  - 5. A live widget falls back to interval mode when the event bus is unavailable, and says so in its settings panel.
  - 6. Live updates never trigger a layout change or a reflow.
  - 7. Each widget subscribes only to the event types it reads, never to the whole bus.
- **Data:** event bus with typed topics and sequence numbers.
- **API and events:** internal topics only.
- **UI:** none.
- **Repo placement:** core `packages/core/src/designer/event-bus.ts` (new), widget subscriptions.
- **Dependencies:** DSG-1200.
- **Acceptance:**
  - [ ] Batching window is 50 ms.
  - [ ] Hidden pages do not render.
  - [ ] Stale sequence events are dropped.
  - [ ] Widgets subscribe narrowly.
- **Test plan:** unit (batching, ordering), performance (10 widgets on one event storm).
- **Sources:** our design.
- **Baseline:** `[~]` the dashboard uses a local widget order store; a typed event bus is not confirmed.
- **Arabic and RTL:** Content neutral.

### DSG-1205 Offline widget states

- **Parent / sub-features:** child of DSG-1201, children DSG-1205.1 (cached), DSG-1205.2 (uncached), DSG-1205.3 (actions)
- **What it does:** Offline, widgets show cached data with its age, and actions that need the network are disabled with a plain reason instead of failing after a click.
- **Rules and edge cases:**
  - 1. A widget with a snapshot renders it with the stale indicator and the age in its menu.
  - 2. A widget without a snapshot shows an offline state with the reason and no retry button that would fail.
  - 3. Actions inside widgets that write (mark done, start a session that needs sync) are disabled offline with a tooltip, except actions that queue locally.
  - 4. Queued actions show a "will send when online" chip and are listed in the offline panel.
  - 5. When the connection returns, queued actions flush in order with a single summary notice.
  - 6. A flush failure keeps the queued action and marks it as needing attention, never silently dropping it.
  - 7. Offline state is detected from a real request failure, not only the browser's online flag.
- **Data:** queued action list with idempotency keys.
- **API and events:** events `offline.queue.flushed` with counts.
- **UI:** offline chip, disabled actions with reasons, offline panel listing queued items.
- **Repo placement:** widget wrapper, offline queue module.
- **Dependencies:** DSG-1201, DSG-1202.
- **Acceptance:**
  - [ ] No action fails only after a click when it is known offline.
  - [ ] Queued actions flush in order and are idempotent.
  - [ ] Failures are surfaced, not dropped.
  - [ ] Detection uses real request failures.
- **Test plan:** handler (queue flush, duplicate submit), UI (offline with and without cache).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline queue.
- **Arabic and RTL:** Offline text and reasons are translated; the chip mirrors.

### DSG-1206 Query budget per page

- **Parent / sub-features:** child of DSG-1200, children DSG-1206.1 (budget), DSG-1206.2 (measurement), DSG-1206.3 (degradation)
- **What it does:** A page has a query budget so a layout with many widgets cannot make the app slow, and the designer shows the cost before the layout is saved.
- **Rules and edge cases:**
  - 1. Budget: at most 12 network queries per page open and 30 per minute while open.
  - 2. Each widget type declares its query cost (1 for a simple count, 3 for a chart or a list join).
  - 3. The designer shows total cost per breakpoint and warns above 8 queries on open.
  - 4. Widgets over the budget render from snapshot and are marked as paused, with a one click resume per widget.
  - 5. Queries are deduplicated by source and parameters within a 2 second window.
  - 6. The budget is per page, not per layout, so the same layout on two pages counts twice.
  - 7. Budget numbers are recorded in the page load log so a regression is visible.
- **Data:** registry `queryCost`, page load log entry.
- **API and events:** events `page.budget.exceeded` with counts.
- **UI:** cost meter in the designer and a paused badge on widgets.
- **Repo placement:** core `packages/core/src/designer/budget.ts` (new).
- **Dependencies:** DSG-1200, DSG-1201.
- **Acceptance:**
  - [ ] Budget enforced per page.
  - [ ] Deduplication window works.
  - [ ] Over budget widgets pause with a resume action.
  - [ ] Cost shown in the designer.
- **Test plan:** unit (cost sum, deduplication), performance (12 widget page load), UI (cost meter).
- **Sources:** our design.
- **Baseline:** `[ ]` no query budget.
- **Arabic and RTL:** Cost numbers use locale digits; the meter mirrors.
