# 06.23 Page designer: properties and metadata

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the pages area (page model in DSG-001) and the block model in DSG-020. Everything below is our design unless a Sources line says otherwise.

### DSG-2300 The property set on a page

- **Parent / sub-features:** child of DSG-001, children DSG-2300.1 (built in), DSG-2300.2 (custom), DSG-2300.3 (types)
- **What it does:** Every page has a small built in property set and can add up to 12 custom properties with a typed value, so pages can be filtered and sorted without a database view.
- **Rules and edge cases:**
  - 1. Built in properties: title, created, updated, owner, surface, direction, language, tags, template source.
  - 2. Custom property types: text, number, date, select, multi select, person, checkbox, url.
  - 3. At most 12 custom properties per space, shared across its pages, so filtering means the same thing everywhere.
  - 4. A property name is unique per space, case insensitive, and cannot shadow a built in name.
  - 5. Renaming a property keeps its values; changing its type is allowed only when every value converts cleanly, otherwise the change is refused with the count of unconvertible values.
  - 6. Deleting a property asks once and is undoable for 30 days from a space level trash.
  - 7. Built in properties cannot be deleted or retyped, only displayed or hidden in the properties panel.
- **Data:** property definitions per space; values per page.
- **API and events:** events `property.created`, `property.retyped`.
- **UI:** a properties panel with inline editing and a definitions screen.
- **Repo placement:** pages module, core property types.
- **Dependencies:** DSG-001, DSG-020.
- **Acceptance:**
  - [ ] Eight built in properties.
  - [ ] Eight custom types.
  - [ ] 12 property cap per space.
  - [ ] Retype only with clean conversion.
- **Test plan:** unit (type conversion checks), UI (rename, delete and restore a property).
- **Sources:** our design.
- **Baseline:** `[~]` pages have a title and timestamps; a property system is not confirmed.
- **Arabic and RTL:** Property names and values keep their own direction; the panel mirrors.

### DSG-2301 Editing property values

- **Parent / sub-features:** child of DSG-2300, children DSG-2301.1 (editors), DSG-2301.2 (validation), DSG-2301.3 (bulk)
- **What it does:** Each property type gets a fitting editor, with validation on the type and a bulk set action on a filtered page list.
- **Rules and edge cases:**
  - 1. Editors: a text field with a length limit, a number field with optional bounds, a date picker using the user's calendar, a select with the defined options, a person picker limited to members who can read the page, a checkbox and a url field with a scheme check.
  - 2. Invalid input is refused at the field with a specific message, never silently coerced.
  - 3. A date property stores an ISO date and displays it in the user's calendar and numerals.
  - 4. Bulk set works on the filtered page list with a count confirmation and per page results, and never clears values unless the action says so.
  - 5. A person property is cleared when that person leaves the space, with a note in the page history.
  - 6. A url property accepts http and https only; other schemes are refused with the scheme named.
  - 7. Editing a property value is one history entry per page.
- **Data:** property values with type metadata.
- **API and events:** events `page.property.changed`.
- **UI:** typed editors in the panel and a bulk set dialog.
- **Repo placement:** pages module, property editors.
- **Dependencies:** DSG-2300.
- **Acceptance:**
  - [ ] Type specific editors and messages.
  - [ ] Dates stored ISO, displayed per locale.
  - [ ] Bulk set never clears silently.
  - [ ] Person property cleared on leaving.
- **Test plan:** unit (validation per type), UI (bulk set on a filter), manual script (remove a member).
- **Sources:** our design.
- **Baseline:** `[ ]` no property editors.
- **Arabic and RTL:** Date pickers use the locale calendar; text values keep their own direction inside the field.

### DSG-2302 Properties in the page list and filters

- **Parent / sub-features:** child of DSG-2301, children DSG-2302.1 (columns), DSG-2302.2 (filters), DSG-2302.3 (sort)
- **What it does:** Custom properties can be shown as columns and used as filters and sort keys on the page list, with the same semantics everywhere.
- **Rules and edge cases:**
  - 1. Up to 5 property columns can be shown at once, chosen per saved view.
  - 2. Filters support equals, not equals, contains, is empty, is not empty, greater and less for numbers and dates.
  - 3. Sorting by a property puts empty values last in both directions, so they do not flood the top.
  - 4. A select filter lists its defined options with counts.
  - 5. Filtering by a person property matches the current member list, so a former member's pages are found under a former member option.
  - 6. Column values truncate with a tooltip and never expand the row height.
  - 7. Everything here is part of a saved view (DSG-1302) and never stored per user outside it.
- **Data:** view column and filter settings.
- **API and events:** none.
- **UI:** a column picker and property filters.
- **Repo placement:** page list component.
- **Dependencies:** DSG-2301, DSG-1302.
- **Acceptance:**
  - [ ] Five column cap.
  - [ ] Empty values last.
  - [ ] Select options with counts.
  - [ ] Former member option.
- **Test plan:** UI (columns, filters, sort), unit (empty value ordering).
- **Sources:** our design.
- **Baseline:** `[ ]` no property columns.
- **Arabic and RTL:** Columns mirror; dates and numbers use locale formats.

### DSG-2303 Page tags

- **Parent / sub-features:** child of DSG-2300, children DSG-2303.1 (tags), DSG-2303.2 (limits), DSG-2303.3 (rename)
- **What it does:** Pages carry free tags for quick grouping, separate from the typed custom properties, with a cap and a rename that applies everywhere.
- **Rules and edge cases:**
  - 1. A page can have up to 10 tags; each tag is 1 to 24 characters, lowercased for matching and stored as typed for display.
  - 2. Tags are per space and shared; adding a new tag creates it for the space.
  - 3. Renaming a tag updates every page in the space in one action, with a count shown first.
  - 4. Deleting a tag removes it from pages without touching the pages.
  - 5. Tag matching ignores case and diacritics for Arabic so variants do not split.
  - 6. A space can have at most 200 tags; beyond that new tags are refused with the limit.
  - 7. Tags appear in search results and as filters, and are never used for ranking.
- **Data:** tag definitions and page tag lists.
- **API and events:** events `tag.renamed`, `tag.deleted`.
- **UI:** a tag input with suggestions and a tag management screen.
- **Repo placement:** pages module.
- **Dependencies:** DSG-2300.
- **Acceptance:**
  - [ ] Ten tag cap and length rules.
  - [ ] Rename applies everywhere with a count.
  - [ ] Arabic diacritic insensitive matching.
  - [ ] Never used for ranking.
- **Test plan:** unit (matching, limits), UI (rename a tag), manual script (delete a tag).
- **Sources:** our design.
- **Baseline:** `[ ]` no tag system.
- **Arabic and RTL:** Tags keep their own direction; matching normalizes Arabic variants.

### DSG-2304 Required properties

- **Parent / sub-features:** child of DSG-2300, children DSG-2304.1 (requirement), DSG-2304.2 (enforcement), DSG-2304.3 (escape)
- **What it does:** A space admin can mark a property required for new pages, and the page creation flow asks for it once without blocking saving a draft.
- **Rules and edge cases:**
  - 1. Required applies to new pages only; existing pages are never retroactively flagged as invalid.
  - 2. The creation flow shows required properties with a small mark and defaults where a default makes sense.
  - 3. An empty required property does not block saving a page; it shows a marker in the page list instead.
  - 4. The page list can filter to pages missing a required property, so the admin can chase them without nagging.
  - 5. At most 3 properties can be required per space.
  - 6. Turning a requirement off never clears values.
  - 7. Required properties are listed in the space settings with their current fill rate.
- **Data:** `required` flag per property.
- **API and events:** events `property.required.changed`.
- **UI:** a required toggle and a "missing" filter in the page list.
- **Repo placement:** pages module, space settings.
- **Dependencies:** DSG-2300, DSG-2302.
- **Acceptance:**
  - [ ] New pages only.
  - [ ] Never blocks saving.
  - [ ] Missing filter works.
  - [ ] Three property cap.
- **Test plan:** UI (create with and without a required value), handler (fill rate computation).
- **Sources:** our design.
- **Baseline:** `[ ]` no required properties.
- **Arabic and RTL:** Settings text is translated; the fill rate uses locale digits.

### DSG-2305 Properties and templates

- **Parent / sub-features:** child of DSG-2304, children DSG-2305.1 (template defaults), DSG-2305.2 (import), DSG-2305.3 (mismatch)
- **What it does:** A template can carry default property values, and importing one into a space that lacks a property reports the mismatch instead of dropping data silently.
- **Rules and edge cases:**
  - 1. A template stores default values for properties by name and type, not by property id.
  - 2. Applying a template sets those defaults on the new page, and the user can edit them before creating.
  - 3. On import, a property that does not exist in the space is offered as a new property with its type, or skipped with a notice.
  - 4. A property with the same name but a different type is a conflict and is never auto converted; the user chooses.
  - 5. Skipped values are listed in the import report so nothing is silently lost.
  - 6. Tags in a template are applied only if they exist or the user agrees to create them.
  - 7. A template never changes property definitions on its own.
- **Data:** template property defaults.
- **API and events:** events `template.properties.mismatched`.
- **UI:** a property section in the template flow with conflict choices.
- **Repo placement:** template module, property module.
- **Dependencies:** DSG-2304, DSG-1801.
- **Acceptance:**
  - [ ] Defaults by name and type.
  - [ ] No auto conversion on type conflict.
  - [ ] Skipped values reported.
  - [ ] Definitions never changed automatically.
- **Test plan:** unit (conflict matrix), UI (apply a template with a missing property).
- **Sources:** our design.
- **Baseline:** `[ ]` no property support in templates.
- **Arabic and RTL:** Values keep their own direction; the report is translated.

### DSG-2306 Property access and visibility

- **Parent / sub-features:** child of DSG-2300, children DSG-2306.1 (permission), DSG-2306.2 (hidden), DSG-2306.3 (audit)
- **What it does:** A property can be hidden from readers who are not editors, and hidden values are excluded from search, filters and exports.
- **Rules and edge cases:**
  - 1. A property can be visible to everyone with page access or to editors only.
  - 2. An editor only property is hidden entirely from readers: not in the panel, not in columns, not in search.
  - 3. Filtering by a hidden property is not offered to readers, and a saved view with that filter shows a note instead of results.
  - 4. Exports include hidden properties only when the exporter is an editor.
  - 5. Changing visibility is recorded in the space audit log with the property name.
  - 6. A hidden property still counts toward the 12 property cap, so hiding is not a way around the limit.
  - 7. Values are filtered on the server, not hidden in the browser.
- **Data:** `visibility: everyone|editors` per property.
- **API and events:** events `property.visibility.changed`.
- **UI:** a visibility control in the definitions screen.
- **Repo placement:** pages module, permissions.
- **Dependencies:** DSG-2300, PRM-003.
- **Acceptance:**
  - [ ] Hidden everywhere for readers.
  - [ ] Saved view with a hidden filter shows a note.
  - [ ] Server side filtering.
  - [ ] Audit entry written.
- **Test plan:** handler (reader request inspection), UI (saved view note).
- **Sources:** our design.
- **Baseline:** `[ ]` no property visibility.
- **Arabic and RTL:** Labels are translated; the definitions screen mirrors.
