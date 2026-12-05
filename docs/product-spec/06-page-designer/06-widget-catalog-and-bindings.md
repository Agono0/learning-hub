# 06.06 Page designer: widget catalog, bindings and data states

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/designer-binding.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx` (registry list, localStorage order, declarative plugin widgets with a data URL), `apps/web/src/lib/query-keys.ts` (query key helpers) and `packages/core/src/plugin.ts` (dashboard widget contribution type). Entries below are our design unless a Sources line says otherwise.

## Catalog

### DSG-500 Catalog metadata and search

- **Parent / sub-features:** child of DSG-004, children DSG-500.1 (metadata), DSG-500.2 (search), DSG-500.3 (groups)
- **What it does:** Every widget declares metadata that the catalog, the search and the settings panel use: id, title, group, keywords, a one line description, a sample data mode and an icon.
- **Rules and edge cases:**
  - 1. Keywords are a list that includes both English and Arabic search terms; a widget with no Arabic keyword fails a build check.
  - 2. Search matches the title, description and keywords with the same simple matching for both languages, without stemming.
  - 3. Groups are fixed: Learning, Focus, Data, Content, Decor, Plugins; a widget belongs to exactly one.
  - 4. The catalog shows a preview built from sample data, never from the user's real data, so a preview cannot leak numbers.
  - 5. A widget that needs data the account lacks shows "needs data" in the catalog rather than a broken preview.
  - 6. Plugin widgets appear under Plugins with the plugin name as a subtitle.
  - 7. Metadata is validated at registration; a duplicate id or a missing field is refused with a console reason.
- **Data:** metadata in each registration object (DSG-005); no table.
- **API and events:** none.
- **UI:** catalog panel with a search field, group headers and cards with a preview, title and description.
- **Repo placement:** core `packages/core/src/designer/catalog.ts` (new), component `apps/web/src/components/designer/WidgetCatalog.tsx` (new), test `packages/core/tests/designer-catalog.test.ts` (new).
- **Dependencies:** DSG-004, DSG-005.
- **Acceptance:**
  - [ ] Every widget has English and Arabic keywords.
  - [ ] Previews never use real account data.
  - [ ] Duplicate ids are refused at registration.
  - [ ] Groups are the fixed six.
- **Test plan:** unit (metadata validation, search both languages), UI (catalog search), visual (cards at three widths).
- **Sources:** our design; the existing registry in `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[~]` a registry list exists with titles and declarative plugin widgets; there is no catalog metadata or search.
- **Arabic and RTL:** Titles, descriptions and keywords exist in Arabic, the panel mirrors, and search accepts Arabic input without a keyboard switch.

### DSG-501 Binding a widget to data

- **Parent / sub-features:** child of DSG-012, children DSG-501.1 (binding kinds), DSG-501.2 (config shape), DSG-501.3 (unbound state)
- **What it does:** A data widget binds to a source: a database, a view, a query or a metric. The binding is stored by id and type, and the widget renders an explicit unbound state until a source is chosen.
- **Rules and edge cases:**
  - 1. Binding kinds are `database`, `view`, `query` and `metric`; each widget declares which kinds it accepts.
  - 2. A binding stores ids only, never a copied schema, so a property rename is picked up on next load.
  - 3. A widget with no binding shows "Choose a source" with a picker, and never renders sample numbers in a real layout.
  - 4. Changing a binding keeps the widget's filters when the new source has the matching properties, and drops the rest with a note.
  - 5. A binding to a source the user cannot read renders a denied state, not an empty state.
  - 6. The picker lists only sources the user can read and marks shared ones.
  - 7. Binding is validated on save; an unknown kind fails with the field path.
- **Data:** `Placement.config.binding { kind, id, viewId?, query? }` inside the layout document.
- **API and events:** none beyond layout save.
- **UI:** a source picker with search, recent sources first, and a preview of the first three rows.
- **Repo placement:** core `packages/core/src/designer/binding.ts` (new), component `apps/web/src/components/designer/SourcePicker.tsx` (new), test `packages/core/tests/designer-binding.test.ts` (new).
- **Dependencies:** DSG-012, DBS-003, DSG-403.
- **Acceptance:**
  - [ ] Unbound widgets never show fake data.
  - [ ] Renames flow through without a rebind.
  - [ ] Denied sources render denied, not empty.
  - [ ] Picker lists only readable sources.
- **Test plan:** unit (binding validation and filter retention), UI (pick, rebind, denied), manual script (rename a property after binding).
- **Sources:** our design.
- **Baseline:** `[ ]` plugin widgets fetch a fixed data URL; there is no binding model.
- **Arabic and RTL:** Source names come from user data and render in their own direction; the picker chrome mirrors.

### DSG-502 Refresh, caching and staleness rules

- **Parent / sub-features:** child of DSG-012, children DSG-502.1 (refresh policy), DSG-502.2 (cache), DSG-502.3 (stale display)
- **What it does:** Each widget declares how fresh its data must be, and the surface fetches accordingly, showing a stale marker when data is older than its policy allows.
- **Rules and edge cases:**
  - 1. Refresh policies are `live` (30 s), `frequent` (5 min), `daily` and `manual`; each widget declares one and the user cannot set a faster one than live.
  - 2. Only visible widgets fetch; a hidden widget keeps its cache and refetches when it becomes visible if the cache is older than the policy.
  - 3. Identical queries from several widgets are deduplicated into one request per tick.
  - 4. Data older than twice the policy shows a stale chip with the age, and manual refresh is offered.
  - 5. A failed refresh keeps the last good data and shows the stale chip plus a retry, instead of blanking the widget.
  - 6. Cached data is keyed by binding, filters and user id, and cleared on sign out.
  - 7. The refresh interval never drops below 30 s per widget, so a layout cannot hammer the API.
- **Data:** client cache with keys from `apps/web/src/lib/query-keys.ts`; no new table.
- **API and events:** none; the request layer is the existing transport.
- **UI:** a stale chip with the age and a refresh control in the widget menu.
- **Repo placement:** `apps/web/src/components/designer/useWidgetData.ts` (new), `packages/core/src/designer/refresh.ts` (new).
- **Dependencies:** DSG-012, DSG-406.
- **Acceptance:**
  - [ ] Hidden widgets do not fetch.
  - [ ] Duplicate queries deduplicate.
  - [ ] Stale data is marked, never blanked.
  - [ ] The floor of 30 s is enforced.
- **Test plan:** unit (policy resolution and dedupe), UI (hide and show, failure path), manual script (offline with cached data).
- **Sources:** our design.
- **Baseline:** `[ ]` no refresh policy model.
- **Arabic and RTL:** Age strings are localized ("3 minutes ago") and the chip mirrors.

### DSG-503 Widget state model

- **Parent / sub-features:** child of DSG-005, children DSG-503.1 (states), DSG-503.2 (transitions), DSG-503.3 (announcements)
- **What it does:** Every widget renders one of a fixed set of states: loading, ready, empty, denied, offline, stale, error and unsupported. Each state has a defined look and a defined next action.
- **Rules and edge cases:**
  - 1. Loading shows a skeleton that matches the final layout height, so nothing jumps.
  - 2. Empty names what is missing and offers the action that fills it ("add your first card").
  - 3. Denied explains that the source is not readable and offers to pick another source, without naming the other account.
  - 4. Offline shows cached data with the age, or an offline empty state when there is no cache.
  - 5. Unsupported appears for an unknown widget id from a newer layout and preserves the original config on save.
  - 6. State transitions never lose the previous good render until the new one is ready, except for denied and error.
  - 7. State changes are announced once in a polite live region only when the widget has announcements enabled (DSG-301).
- **Data:** none.
- **API and events:** none.
- **UI:** one component per state, shared by all widgets, so the app has one empty state style and one error style.
- **Repo placement:** `apps/web/src/components/designer/WidgetStates.tsx` (new), tests `apps/web/tests/designer-states.test.tsx` (new).
- **Dependencies:** DSG-005, DSG-301, DSG-404.
- **Acceptance:**
  - [ ] Every widget uses the shared state components.
  - [ ] Skeletons match final height within 2 px.
  - [ ] Denied never leaks the other account.
  - [ ] Unsupported preserves config.
- **Test plan:** unit (state machine), UI (each state per widget family), visual (skeleton to content transition).
- **Sources:** our design.
- **Baseline:** `[~]` widgets use `Skeleton` and `EmptyState` from the UI kit; there is no shared state model.
- **Arabic and RTL:** State text is translated and mirrors; numbers in empty states use locale digits.

### DSG-504 Config schema versioning for widgets

- **Parent / sub-features:** child of DSG-006, children DSG-504.1 (version), DSG-504.2 (migration), DSG-504.3 (unknown fields)
- **What it does:** A widget's config has a version and a migration chain, so a config saved by an older widget version keeps working after the widget changes.
- **Rules and edge cases:**
  - 1. Each widget declares `configVersion` and a migration from every older version to the current one.
  - 2. Migration runs on load, in memory, and is written back on the next save, never silently during read.
  - 3. Unknown fields are preserved on save so a downgrade does not lose settings.
  - 4. A config from a newer version renders the unsupported state rather than guessing.
  - 5. A migration that fails leaves the widget in error with the version named, and the original config is kept.
  - 6. Every migration has a fixture test from the old shape to the new shape.
  - 7. Removing a config field requires a migration that drops it explicitly, not a silent ignore.
- **Data:** `configVersion` inside `Placement.config`; migration functions in the widget module.
- **API and events:** none.
- **UI:** no visible control; a version mismatch shows the error card with the two versions.
- **Repo placement:** core `packages/core/src/designer/config-migrations.ts` (new), tests per widget.
- **Dependencies:** DSG-005, DSG-006.
- **Acceptance:**
  - [ ] Every widget has a migration chain.
  - [ ] Unknown fields survive a round trip.
  - [ ] Newer configs render unsupported.
  - [ ] Every migration has a fixture.
- **Test plan:** unit (migration fixtures), UI (load an old config), manual script (downgrade the app and open a layout).
- **Sources:** our design.
- **Baseline:** `[ ]` no config versioning.
- **Arabic and RTL:** No direction specific behavior beyond the widget content itself.

### DSG-505 Plugin widget data access

- **Parent / sub-features:** child of DSG-005, children DSG-505.1 (declarative fetch), DSG-505.2 (limits), DSG-505.3 (failure)
- **What it does:** A plugin widget fetches through a declarative data URL that the host calls, with limits on size, time and frequency, and never gets direct database access or HTML rendering.
- **Rules and edge cases:**
  - 1. The widget declares `dataHref`; the host fetches it, applies the refresh policy and passes items as plain text.
  - 2. Responses are capped at 32 KB and 20 items; a larger response is truncated with a note.
  - 3. The request times out at 5 s and is not retried more than twice.
  - 4. The host sends no cookies or credentials to a plugin data URL outside the app origin, and same origin requests carry only the session as the app already does.
  - 5. Item fields are rendered as text nodes; markup in a field is escaped and shown as text.
  - 6. A plugin that fails validation at load is listed as disabled with the reason, and its placements render unsupported.
  - 7. Plugin widgets cannot write data; a write requires a plugin CLI or MCP tool, which is a separate permission surface.
- **Data:** none new; plugin descriptor in `packages/core/src/plugin.ts` (extended).
- **API and events:** host fetch through the existing transport; events `plugin.widget.failed`.
- **UI:** the widget shows plugin name and version in its settings panel, and a disabled reason when relevant.
- **Repo placement:** core `packages/core/src/plugin.ts` (extended), `apps/web/src/lib/plugins.ts` (extended), tests `packages/core/tests/plugin-widget.test.ts` (new).
- **Dependencies:** DSG-005, DSG-502.
- **Acceptance:**
  - [ ] Size, item and time caps are enforced.
  - [ ] No credentials leave the app origin.
  - [ ] Markup is escaped and shown as text.
  - [ ] Plugin widgets never write.
- **Test plan:** unit (caps and escaping), UI (a plugin returning HTML), manual script (a slow plugin endpoint).
- **Sources:** our design; existing declarative plugin widget contract in `widgets.tsx` and `plugin.ts`.
- **Baseline:** `[~]` declarative plugin widgets with a data URL exist; caps and failure states do not.
- **Arabic and RTL:** Plugin supplied text renders in its own detected direction inside a widget that otherwise mirrors.

### DSG-506 Widget presets and quick add

- **Parent / sub-features:** child of DSG-004, children DSG-506.1 (presets), DSG-506.2 (quick add), DSG-506.3 (recent)
- **What it does:** Common widget configurations are available as presets (for example "Due cards, this deck" or "Streak, this week"), and the catalog offers a quick add for the widgets the user uses most.
- **Rules and edge cases:**
  - 1. A preset stores widget id plus config, and is validated with the same schema as a placement.
  - 2. Presets are offered for widgets that have required config (a binding), so adding one never starts unbound.
  - 3. Quick add shows at most four widgets, chosen by the user's own usage counts, and never by a remote recommendation.
  - 4. Recent widgets are listed after quick add with a clear label.
  - 5. A preset that references a deleted database adds the widget unbound with a note instead of failing.
  - 6. Usage counts stay local and are reset by the user in settings.
  - 7. Presets can be saved from an existing widget through "Save as preset" in its menu.
- **Data:** `widget_presets(id, widget, config, name)` synced; usage counts local.
- **API and events:** none.
- **UI:** catalog header with Quick add and Recent, and a Save as preset action in the widget menu.
- **Repo placement:** core `packages/core/src/designer/presets.ts` (new), component `apps/web/src/components/designer/QuickAdd.tsx` (new), repo `packages/db/src/repos/widget-presets.ts` (new).
- **Dependencies:** DSG-004, DSG-501.
- **Acceptance:**
  - [ ] Presets are schema validated.
  - [ ] Quick add uses local usage only.
  - [ ] Deleted sources degrade to unbound with a note.
  - [ ] Usage counts can be reset.
- **Test plan:** unit (preset validation), UI (quick add ordering), manual script (delete a database used by a preset).
- **Sources:** our design.
- **Baseline:** `[ ]` no presets or usage counts.
- **Arabic and RTL:** Preset names accept Arabic and render in their own direction; the catalog header mirrors.
