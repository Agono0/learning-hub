# 17.13 Settings per source and per template

**Status:** reachable - `apps/web/src/server/handlers/cards/route.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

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
- **What it does:** Reset one layer. The only settings store today is one row for the account with flat columns, so reset has a clear meaning only for the account row; the other layers wait for CPS-001 storage.
- **Rules and edge cases:**
  1. Verified: `user_settings` has one row with id `default` and columns such as `desired_retention` (default 0.9), `session_minutes` (default 25), `theme` (default dark) and `haptics_enabled` (default true), each with a schema default, so an account reset can be defined as writing those defaults back (read, not run).
  2. Verified: some columns hold secrets or connections (`ai_provider`, `ai_api_key`, `ai_base_url`, `ai_headers`); an account reset of capture settings must never touch them, so the reset works on an allow list of capture columns, not on the whole row.
  3. Rule: the confirmation lists each value with its current and its reset value, for example `session_minutes 40 to 25`; a value already equal is not listed; if nothing differs the action is refused with 'already at defaults'.
  4. Rule: a reset of a site rule, template or surface deletes that layer's row, so the resolved value falls to the next layer; the confirmation shows the resolved value after the fall, not the layer default.
  5. Rule: undo keeps the removed values in memory for 30 seconds in the toast (proposal) and writes them back in one transaction; after the toast closes the reset stands.
  6. Rule: reset all runs as one transaction over all capture layers and the confirmation names each layer and its row count; it is refused when the count is 0 in every layer.
  7. Rule: no reset touches cards, decks, tags, notes or captured sources (a test counts rows before and after).
- **Data:** No new column. A reset writes schema defaults or deletes layer rows; the event carries layer, row id and the list of changed keys, not their values.
- **API and events:** `DELETE` on the layer endpoint (layer endpoints are defined by CPS-001), plus a dry run `?preview=1` that returns the change list without writing (proposal).
- **UI:** A per layer reset action, a confirmation with the change list, a toast with undo and a seconds count, 'already at defaults' as an inline line.
- **Repo placement:** `apps/web/src/components/capture/SettingsReset.tsx` (new), tests `apps/web/tests/settings-reset.test.ts` (new).
- **Dependencies:** CPS-001, CPS-002, CPS-004.
- **Acceptance:**
  - [ ] Resetting `session_minutes` from 40 lists `session_minutes 40 to 25` and writes 25.
  - [ ] A row already at defaults is refused with the line.
  - [ ] `ai_api_key` is unchanged after an account reset.
  - [ ] Row counts of cards, decks and sources are equal before and after every reset.
  - [ ] Undo within 30 seconds restores the old values; after 30 seconds it is not offered.
- **Test plan:** Tests (new; none exist): `account_reset_writes_schema_defaults`, `account_reset_skips_ai_columns`, `account_reset_lists_only_changed_values`, `account_reset_refused_when_equal`, `layer_reset_shows_resolved_value_after_fall`, `reset_all_single_transaction_rolls_back_on_error`, `reset_all_refused_when_all_empty`, `reset_leaves_content_row_counts_equal`, `undo_restores_within_30s`, `undo_not_offered_after_30s`, `preview_writes_nothing`; web: `confirmation_lists_changes`.
- **Sources:** `packages/db/src/schema.ts` (`userSettings`, line 1274 onward); everything stated as stored is read from these files, none of it was run.
- **Baseline:** `[ ]` no reset exists; the account settings are one row with schema defaults (read), the other layers have no storage yet, and the same row holds provider keys that a capture reset must skip.
- **Arabic and RTL:** The confirmation follows interface direction and keeps setting names and numbers in left to right runs inside Arabic text (needs a visual test).

### CPS-008 When two layers disagree about a tag

- **Parent / sub-features:** CPS-001.
- **What it does:** Tag union across settings layers. Today a card has a plain list of tag strings with no uniqueness, no folding and no tag table; the layers do not exist yet (one settings row holds account values). The union rule is built on that list.
- **Rules and edge cases:**
  1. Verified: `cards.tags` is a JSON array of strings, not null, default empty. Nothing in the schema stops duplicates in the array or two cards holding `Algebra` and `algebra`.
  2. Verified: the cards list filter splits the `tags` query parameter on commas, and keeps a card only if its tags include every wanted tag by exact string match (`row.tags.includes(t)`), so case, Arabic letter variants and stray spaces make a tag a different tag today. The union must fold or the filter will hide cards the user thinks are tagged.
  3. Verified: the create body takes `tags` as an optional array of strings with no length limit and no per tag limit; the stored default is an empty array.
  4. Verified: `task_tags` is a separate table for tasks only (unique name, color); there is no registry of card tags, so the rule 'a tag that no longer exists is dropped' has nothing to check for cards and applies only to tags registered in a future list (proposal: skip the drop step until a registry exists, and say so in the panel).
  5. Verified: `user_settings` is one row with id `default` and flat columns; there is no site rule, template or surface layer in the schema, so layer names in the panel are labels of the resolver's inputs, not rows (the layer storage is defined by CPS-001).
  6. Rule: union order is layer order from the most specific to the least (title pattern, site rule, template, surface, account) and inside a layer the order the user typed; the first spelling wins on a fold collision and its layer label is shown.
  7. Rule: fold for comparison only: trim, collapse inner whitespace to one space, lowercase, remove the Arabic tatweel and diacritics, and map alef variants and teh marbuta per ARS-001; the stored tag is the first spelling, unfolded (proposal, needs the ARS-001 function).
  8. Rule: limits (proposal): 50 characters per tag, 20 tags per capture; trimming drops the least specific layer's tags first and the panel says how many were dropped and which.
  9. Rule: example: site rule adds `math, algebra, week-3, exam, review`, template adds `review, Algebra`; the union is 5 + 2 minus 2 collisions = 5 tags, not 7 and not 15 (the entry's 'seven or fewer' is the upper bound, here the result is 5).
  10. Rule: removing a chip in the preview removes that tag for this capture only and writes nothing to any layer.
- **Data:** No new column. The resolved tag list is written to `cards.tags` as the existing JSON array; the layer label per tag is returned by the resolver and not stored (proposal).
- **API and events:** Proposed pure `unionTags(layers: {name:string, tags:string[]}[], limits)` returning `{tags:{value,layer}[], dropped:{value,layer,reason}[]}`; the create route is unchanged.
- **UI:** Chips with a layer label on hover and focus, a dropped line ('2 tags dropped: over the limit of 20'), no layer label when only one layer adds tags.
- **Repo placement:** `packages/core/src/capture/tag-union.ts` (new), tests `packages/core/tests/tag-union.test.ts` (new).
- **Dependencies:** CPS-001, CST-003.
- **Acceptance:**
  - [ ] The example above returns exactly 5 tags in the order `math`, `algebra`, `week-3`, `exam`, `review` (site rule first as the more specific layer; the template's `review` and `Algebra` collide and are dropped).
  - [ ] `Algebra` and `algebra` collapse and the first spelling is kept.
  - [ ] Two Arabic spellings differing by tatweel collapse to one.
  - [ ] 21 distinct tags give 20 and a line naming the one dropped from the least specific layer.
  - [ ] Removing a chip changes no layer.
- **Test plan:** Tests (core, new; none exist): `union_example_site5_template2_gives_5`, `union_first_spelling_wins_case`, `union_arabic_tatweel_collapses`, `union_arabic_alef_variants_collapse`, `union_trims_and_collapses_spaces`, `union_order_most_specific_first`, `union_stable_across_two_runs`, `limit_20_drops_least_specific_first`, `tag_over_50_chars_rejected_with_line`, `empty_layers_give_empty`, `no_registry_skips_missing_tag_drop`; integration: `cards_filter_finds_card_after_union_with_folded_tag` (today the filter is an exact match, so this one needs the filter to fold too); web: `chip_removal_is_capture_only`.
- **Sources:** `packages/db/src/schema.ts` (`cards.tags` at line 131, `userSettings` at line 1274, `taskTags` at line 2227) and `apps/web/src/server/handlers/cards/route.ts` (the `tags` filter, lines 55 to 78, and the create body, lines 32 to 97); everything stated as stored is read from these files, none of it was run; the fold per ARS-001 is our design.
- **Baseline:** `[ ]` no union exists; card tags are an unconstrained string list filtered by exact match (read), the layers have no storage, and there is no card tag registry.
- **Arabic and RTL:** The exact match filter means an Arabic tag typed with and without diacritics is two tags today (by reading, not run); the fold fixes the union but the filter needs the same fold to find the cards.
