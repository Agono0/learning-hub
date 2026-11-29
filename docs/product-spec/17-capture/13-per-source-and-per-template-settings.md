# 17.13 Settings per source and per template

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how capture settings resolve when more than one place sets the same thing: a site rule, a template, a surface, and the account default. Capture settings as a whole are 17.7 (CST-001 to CST-010); this file is the resolution order and the per source layer. Research: `research/gap5-templates-clipping-capture-v2.md` (verified), `research/obsidian-inventory-13-templates.md` (verified).

### CPS-001 Resolution order, stated once

- **Parent / sub-features:** CPS-000 settings layers. Children CPS-002 site rules, CPS-003 template settings, CPS-004 surface settings, CPS-005 preview, CPS-006 sync, CPS-007 reset, CPS-008 conflicts.
- **What it does:** When several layers set the same value, the most specific one wins, and the item shows which layer set it.
- **Rules and edge cases:**
  1. The order is site rule, then template, then surface, then account default.
  2. A layer that does not set a value does not override the layer below it; absence is not a value.
  3. The winning layer is shown in the capture preview next to the value.
  4. A site rule applies to the origin, not the full url, and a more specific path rule wins over the origin rule when both exist.
  5. The order is the same for the extension, the web inbox and the mobile sheet.
  6. The resolved settings for one capture are stored with the item so a later settings change does not rewrite history.
  7. The resolution is one function, tested against a table of cases.
- **Data:** `capture_items.resolved_settings` JSON, migration `051` (placeholder).
- **API and events:** `resolveCaptureSettings(input)` in core; no route.
- **UI:** the preview shows each resolved value with its source layer.
- **Repo placement:** `packages/core/src/capture/settings-resolve.ts` (new), tests `packages/core/tests/capture-settings-resolve.test.ts` (new).
- **Dependencies:** CST-001, CPS-002, CPS-003.
- **Acceptance:**
  - [ ] The four layers resolve in the stated order.
  - [ ] An unset value does not override.
  - [ ] The source layer is shown per value.
  - [ ] Resolved settings are stored with the item.
- **Test plan:** unit on a twelve case table, manual capture from a site with a rule and a template.
- **Sources:** `research/gap5-templates-clipping-capture-v2.md` (verified).
- **Baseline:** `[ ]` no layered resolution exists.
- **Arabic and RTL:** the preview follows interface direction and Arabic tag values show as given.

### CPS-002 Site rules

- **Parent / sub-features:** CPS-001.
- **What it does:** A user can set a default destination, tags and template for one site, so clips from that site file themselves.
- **Rules and edge cases:**
  1. A rule is created from the clip panel with remember this site or from settings, and both edit the same rule.
  2. A rule sets destination, tags, template and whether to include images.
  3. A path specific rule can override the origin rule for one section of a site.
  4. A rule is listed with its origin, its last use and a count of items it produced.
  5. Deleting a rule affects future captures only.
  6. A rule that points at a deleted destination is marked broken and the clip falls back to the default with a line.
  7. Rules are per account and sync across devices.
- **Data:** `capture_site_rules` (id, origin, path prefix, destination, tags, template, include images), migration `051` (placeholder).
- **API and events:** `POST /api/capture/site-rules`; events `capture.site_rule_saved`, `capture.site_rule_broken`.
- **UI:** a rules list in settings and a remember this site action in the panel.
- **Repo placement:** `packages/core/src/capture/site-rules.ts` (new), tests `packages/core/tests/site-rules.test.ts` (new).
- **Dependencies:** CPS-001, CST-002, CST-003.
- **Acceptance:**
  - [ ] A rule applies on the next clip from that origin.
  - [ ] A path rule wins over the origin rule.
  - [ ] A broken rule falls back with a line.
  - [ ] Deleting a rule does not change past items.
- **Test plan:** unit on resolution between origin and path rules, manual create and clip, check after deleting the destination.
- **Sources:** `research/obsidian-inventory-14-web-clipper.md` (verified).
- **Baseline:** `[ ]` no site rules exist.
- **Arabic and RTL:** origins are Latin; rule labels accept Arabic and the list follows interface direction.

### CPS-003 What a template can set

- **Parent / sub-features:** CPS-001.
- **What it does:** A template sets the body shape and may set a destination, tags and a title pattern, and the item shows what the template added.
- **Rules and edge cases:**
  1. A template can set fields and can set defaults for destination, tags and title pattern.
  2. A template value beats the surface and the account default but loses to a site rule.
  3. The preview lists the fields the template filled and the values it set, so the user sees the effect before saving.
  4. A template with a required field that cannot be filled from the page asks for it and blocks saving until it is filled.
  5. A template never overwrites a value the user typed in the panel.
  6. A template can declare that it wants the full page rather than the selection, and the panel states that choice.
  7. Changing a template after an item exists does not change that item.
- **Data:** `templates.defaults` JSON (destination, tags, title pattern), migration `051` (placeholder).
- **API and events:** resolution reads template defaults; event `capture.template_applied`.
- **UI:** the preview lists template effects, and the template picker shows what each template will set.
- **Repo placement:** `packages/core/src/capture/template-settings.ts` (new), tests `packages/core/tests/template-settings.test.ts` (new).
- **Dependencies:** TPL-001, CPS-001, CST-003.
- **Acceptance:**
  - [ ] Template values beat surface and default and lose to a site rule.
  - [ ] A required field blocks saving with a clear prompt.
  - [ ] A typed value is never overwritten.
  - [ ] Past items are unchanged by a template edit.
- **Test plan:** unit on the order against a site rule, manual apply with a required field, check of an old item.
- **Sources:** `research/obsidian-inventory-13-templates.md` (verified).
- **Baseline:** `[~]` templates exist per TPL-001; they cannot set defaults.
- **Arabic and RTL:** a title pattern with Arabic text fills as written and never reorders the surrounding Latin parts.

### CPS-004 Surface settings

- **Parent / sub-features:** CPS-001.
- **What it does:** Each capture surface can carry its own small set of defaults, so the mobile sheet can differ from the extension without a separate account.
- **Rules and edge cases:**
  1. A surface sets destination, tags and whether to save immediately or open the preview.
  2. The extension, the web inbox, the mobile sheet, the share target and email-in are five surfaces.
  3. A surface setting beats the account default and loses to a template and a site rule.
  4. A surface setting is visible in one settings page with a row per surface.
  5. A surface that is not installed on this device still shows its row, marked as not in use here.
  6. Changing a surface setting takes effect on the next capture, not on an open panel.
  7. A surface can be set to ask every time, which means no default at all.
- **Data:** `capture_surface_settings` (surface, destination, tags, mode), migration `051` (placeholder).
- **API and events:** resolution reads surface settings; event `capture.surface_setting_changed`.
- **UI:** a settings page with one row per surface and an ask every time option.
- **Repo placement:** `packages/core/src/capture/surface-settings.ts` (new), tests `packages/core/tests/surface-settings.test.ts` (new).
- **Dependencies:** CPS-001, CST-001.
- **Acceptance:**
  - [ ] Five surfaces are configurable and one row each.
  - [ ] A surface loses to a template and a site rule.
  - [ ] Ask every time is available and behaves as no default.
  - [ ] Changes apply on the next capture.
- **Test plan:** unit on the resolution with a surface set, manual change and capture from two surfaces.
- **Sources:** our design.
- **Baseline:** `[ ]` no surface settings exist.
- **Arabic and RTL:** the settings page follows interface direction.

### CPS-005 Preview of what will happen

- **Parent / sub-features:** CPS-001.
- **What it does:** Before saving, the panel shows the resolved destination, tags, template and title with the layer that set each, so a surprising result is caught before it exists.
- **Rules and edge cases:**
  1. The preview shows resolved values, not the raw layers.
  2. Each value shows its source as a short word, for example site rule, template, this device, default.
  3. Changing a value in the panel marks it as set here and that mark beats every layer for this capture only.
  4. A resolved destination that no longer exists is shown as broken with the fallback applied.
  5. The preview is available in every surface that shows a panel, and the share target shows the same block when it asks.
  6. The preview never blocks saving; it is information, not a form.
  7. The block is collapsed after the first ten captures from the same site, and one tap opens it.
- **Data:** reads resolved settings; nothing stored.
- **API and events:** `resolveCaptureSettings` is called on panel open.
- **UI:** a compact block with values and source words, expandable.
- **Repo placement:** `apps/web/src/components/capture/SettingsPreview.tsx` (new), tests `apps/web/tests/settings-preview.test.ts` (new).
- **Dependencies:** CPS-001, CPS-002, CPS-003.
- **Acceptance:**
  - [ ] Each value shows its source.
  - [ ] A panel edit beats every layer for that capture.
  - [ ] A broken destination shows the fallback.
  - [ ] The block collapses after ten captures and reopens on tap.
- **Test plan:** UI test with four layers set, manual capture and check of the source words.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview exists.
- **Arabic and RTL:** the block follows interface direction and shows Arabic tags as given.

### CPS-006 Which settings sync and which stay on the device

- **Parent / sub-features:** CPS-001.
- **What it does:** Account level settings and rules sync across devices, while surface settings that depend on the device stay local, and the settings pages say which is which.
- **Rules and edge cases:**
  1. Synced: account defaults, site rules, templates, tags and destinations.
  2. Local: surface settings, panel collapse state and the last used destination on that device.
  3. Every setting row carries a small mark saying synced or this device.
  4. A sync conflict on a site rule resolves by last write with both versions kept in the history.
  5. A local setting is never overwritten by a sync.
  6. Turning sync off leaves synced settings in place on every device and stops further changes.
  7. The export includes synced settings and, on request, the local ones for that device.
- **Data:** synced rows in the account tables; local rows in device storage.
- **API and events:** sync through the existing sync path; event `capture.settings_synced`.
- **UI:** a mark on each settings row and a sync section explaining the split.
- **Repo placement:** `packages/core/src/capture/settings-scope.ts` (new), `packages/db/src/sync.ts` (extend), tests `packages/core/tests/settings-scope.test.ts` (new).
- **Dependencies:** CPS-001, CPS-004, `packages/db/src/sync.ts`.
- **Acceptance:**
  - [ ] Synced and local settings are marked.
  - [ ] A conflict keeps both versions.
  - [ ] A local setting survives a sync.
  - [ ] Export splits the two kinds.
- **Test plan:** unit on the scope table, manual two device test with a conflicting rule.
- **Sources:** `packages/db/src/sync.ts` (verified sync model).
- **Baseline:** `[~]` sync exists for some tables; capture settings have no scope rule.
- **Arabic and RTL:** the marks follow interface direction.

### CPS-007 Reset one layer, not everything

- **Parent / sub-features:** CPS-001.
- **What it does:** A user can reset a site rule, a template's defaults, a surface or the account defaults on its own, with a preview of what will change.
- **Rules and edge cases:**
  1. Reset is available per rule, per template, per surface and per account.
  2. The confirmation lists the values that will change and their new resolved value.
  3. Reset never deletes items or tags, only settings.
  4. A reset of the account defaults leaves site rules, templates and surfaces untouched.
  5. A reset is undoable for the session through a toast.
  6. Resetting a layer that sets nothing is refused with a line saying it is already empty.
  7. Reset all is a separate action with a stronger confirmation naming every layer.
- **Data:** none beyond the settings rows.
- **API and events:** `DELETE` on the layer endpoint; event `capture.settings_reset`.
- **UI:** a reset action per layer and a reset all in the account section.
- **Repo placement:** `apps/web/src/components/capture/SettingsReset.tsx` (new), tests `apps/web/tests/settings-reset.test.ts` (new).
- **Dependencies:** CPS-001, CPS-002, CPS-004.
- **Acceptance:**
  - [ ] Each layer resets alone.
  - [ ] The confirmation lists the changes.
  - [ ] Reset deletes no content.
  - [ ] An empty layer is refused with a line.
- **Test plan:** UI test on the four scopes, manual reset and undo.
- **Sources:** our design.
- **Baseline:** `[ ]` no per layer reset exists.
- **Arabic and RTL:** the confirmation follows interface direction.

### CPS-008 When two layers disagree about a tag

- **Parent / sub-features:** CPS-001.
- **What it does:** Tags from several layers combine by union instead of one layer replacing another, and the panel shows which layer added each tag.
- **Rules and edge cases:**
  1. Tags are unioned across layers, with duplicates removed after the shared Arabic fold.
  2. A destination, a template and a title pattern are replaced by the most specific layer, not unioned.
  3. The panel shows each tag once with the layer that added it, and removing a tag in the panel removes it for that capture only.
  4. A tag that no longer exists is dropped at capture time with a line, not silently.
  5. A site rule that adds five tags and a template that adds two produces seven or fewer, never fifteen.
  6. The union order is stable so the stored tag order does not churn between captures.
  7. A tag limit is enforced once, after the union, with a line when it trims.
- **Data:** none beyond the resolved settings.
- **API and events:** resolution returns tags with their source layer.
- **UI:** tag chips in the preview with a source label on hover or focus.
- **Repo placement:** `packages/core/src/capture/tag-union.ts` (new), tests `packages/core/tests/tag-union.test.ts` (new).
- **Dependencies:** CPS-001, CST-003.
- **Acceptance:**
  - [ ] Tags union across layers and duplicates collapse after folding.
  - [ ] Single valued settings are replaced, not unioned.
  - [ ] A missing tag is dropped with a line.
  - [ ] The tag limit applies once, after the union.
- **Test plan:** unit on the union with Arabic duplicates, manual capture with three layers adding tags.
- **Sources:** our design; folding per ARS-001.
- **Baseline:** `[ ]` no tag union exists.
- **Arabic and RTL:** two spellings of the same Arabic tag collapse into one, displayed as the first one entered.
