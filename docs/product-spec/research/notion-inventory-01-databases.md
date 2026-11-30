# Notion research — Chunk 1: Databases, data model, properties, views

Docs-only feature research for the Learning Hub feature spec. No repo, branch or PR was touched. No Notion source code was copied; everything below is prose description of observed behavior, plus clearly marked design proposals.

**Sources observed:** 2026-11-29 (all pages fetched that day; treat every limit and UI label as "as observed on that date").
**Primary sources:** Notion Help (`https://www.notion.com/help/...`) and the Notion developer docs (`https://developers.notion.com/reference/...`, `/guides/data-apis/...`). Exact URLs are listed per section and again in §14.
**Out of scope for this chunk:** blocks and page body content (chunk 2), templates (chunk 3), sharing/permissions outside property access (chunk 4), API platform mechanics beyond database objects (chunk 5).

### Reading conventions

| Tag       | Meaning                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------- |
| **[SV]**  | Source-verified: the behavior is stated by the cited Notion page, fetched on the date above.          |
| **[DC]**  | Dated claim: true of a named version, plan, or date, and liable to change. Carries its anchor inline. |
| **[INF]** | Inferred design idea. Not a Notion behavior. Marked as proposal, never as implementation.             |
| **[UNK]** | Unknown: not established by the sources I read; listed in §13 rather than guessed.                    |

Acceptance checkboxes are **proposed tests**, written against documented behavior. None of them were executed against Notion; they are candidate acceptance criteria for a reimplementation, not verification results.

### Duplication boundary

This chunk deliberately emphasizes structures that are specific to Notion rather than generic table/board/calendar primitives (which the peer's AppFlowy inventory is assumed to cover): the database → data source split, views as first-class API objects, per-property access control, dashboard views as a view type, and Notion's published size limits. Where a feature is a commodity primitive, it appears once, briefly, with only the Notion-specific twist.

---

## 1. Area map

```
Database
├── Container semantics
│   ├── Database is a collection of pages (each row = a page)
│   ├── Database is itself a page (inline vs full page)
│   └── Database contains 1..n data sources
├── Data sources
│   ├── Owned data source (created in this database)
│   ├── Linked data source (points at a source in another database)
│   ├── Add / link / move / remove source
│   └── Access inheritance from the original database
├── Properties (schema)
│   ├── 25 user-facing types
│   ├── Per-type settings (number format, options, date format/timezone, relation limit, ID prefix, status groups)
│   ├── Auto/computed types (created/last-edited, ID, formula, rollup)
│   ├── Ordering, duplication, deletion, restore
│   ├── Per-view visibility
│   ├── Property comments
│   └── Property access rules (Business/Enterprise)
├── Views
│   ├── 10 view types (table, board, calendar, timeline, gallery, list, form, chart, map, dashboard; feed appears in conditional-color list)
│   ├── View lifecycle (create, rename, duplicate, delete, reorder, display-as, copy link)
│   ├── View settings (layout, property visibility, filter, sort, group, sub-group, conditional color, open pages in)
│   ├── Scope of settings (view vs database; "save for everyone" vs local)
│   └── View object in the API
├── Query surface
│   ├── Filters (simple, advanced, nested up to 3)
│   ├── Sorts (multi-key, type-specific ordering)
│   ├── Groups and sub-groups
│   ├── Database search (title + property match)
│   └── Calculations (column aggregates)
├── Relational features
│   ├── Relation (one-way, two-way, self-relation, limit 1)
│   ├── Rollup (function list)
│   └── Relation display options
├── Formulas
│   ├── Editor (left panel elements, right panel docs, live preview)
│   ├── Usage sites (property, button action, automation action)
│   └── AI assistance
├── Task-database layer
│   ├── Sub-items / sub-tasks
│   ├── Dependencies
│   └── Sprints
├── Interaction layer
│   ├── Database automations (triggers, actions, 3s window, pause on error)
│   ├── Buttons (page-level) and database buttons (property)
│   └── Dashboard view (widgets, edit/view mode, global filters)
├── Forms
├── Limits & performance
└── API objects & endpoints for all of the above
```

---

## 2. Container semantics

### 2.1 A database is a collection of pages

**[SV]** Every item in a database — a table row, a board card, a calendar entry — is a full Notion page. Opening it reveals a normal page body that can hold text, images, nested content, even other databases. Properties sit on top of that page as metadata. Notion's own framing is "filing cabinets or notebooks": one container, many pages, with a bird's-eye view of the collection and per-item depth on demand.

**Behavior / UX**

- The default first property is the title ("Name"). It cannot be deleted, because it is the handle that opens the page; it can be renamed and reordered.
- Adding an item is always "create a page": there is no separate "record" object.
- When a database holds more than 1,000 items, new pages may appear in the middle of the collection rather than at the end (documented consequence of how large collections are sorted and indexed).

**Testable detail**

- Creating an item from `New` and creating a sub-page inside a page produce the same object kind: a page with a parent.
- Title property: deletion rejected, rename accepted, column drag accepted.

**Data-model hint (proposal)**
A single `page` entity with `parent = {page | database | data_source}` and `properties` as a typed map. A database is not a table; it is a parent that carries schema, views, and a page collection.

**Acceptance checks (proposed tests)**

- [ ] Opening any item from table, board, calendar and gallery yields the same page body editor, with the same block capabilities as a non-database page.
- [ ] The title property cannot be deleted but can be renamed; after rename, existing views and relation displays show the new name.
- [ ] Inserting the 1,001st item does not error, and the item is reachable by sort/filter regardless of its display position.

### 2.2 A database is itself a page (inline vs full page)

**[SV]** A database is a page, so it can be nested, moved, and mixed with other content. Two presentations exist:

| Form      | Behavior                                                                                                                                                                                        |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full page | Appears in the sidebar like any page. Has a `•••` menu with `Lock database`, `Duplicate`, `Turn into inline` (after being dragged into another page).                                           |
| Inline    | Controls and menus are hidden until hover. Expand to full page with the `⤡` control. `⋮⋮` menu offers delete, duplicate, move, copy link. Appears in the sidebar as a subpage of its host page. |

**Testable detail**

- Locking a full-page database lets people enter data but prevents changing views or properties.
- Duplicate offers `Duplicate with content` and `Duplicate without content`; the latter copies structure only.
- Inline → full page conversion is by dragging the inline block into the sidebar; full page → inline is `⋮⋮ → Turn into inline` after the database becomes a subpage.

**Data-model hint (proposal)**
`is_inline: boolean` on the database object (Notion exposes exactly this field in the API), plus `in_trash` for deletion state. Lock state is separate from permission state: locking is a schema/view freeze, not an access rule.

**Acceptance checks (proposed tests)**

- [ ] A locked database still accepts new pages and property values, but rejects view creation, view edits and property schema edits for non-owners.
- [ ] `Duplicate without content` produces a database with identical properties and views and zero pages.
- [ ] Inline and full-page forms render the same data and share the same view list.

### 2.3 A database contains one or more data sources

**[SV]** "Every database is made up of at least one data source. A data source is a set of pages in a database." The database holds the views and the page access; the data source holds the schema and the rows. Since API version 2025-09-03 the `properties` schema lives on the data source object, not the database object **[DC: 2025-09-03]**.

Why it exists (Notion's own examples): a CRM database holding contacts, companies, deals and activities as separate sources; a project database holding members, projects, tasks and resources; a recruiting database holding candidates, roles, departments and schedules.

**Testable detail**

- One database can display multiple sources side by side; each source keeps its own properties, its own views, its own rows.
- A database with several sources still behaves as one page with one share menu.
- "Full-page databases with one data source never show the data source title"; the `show_data_source_title` setting controls the label above views when there is more than one.

**Data-model hint (proposal)**

```
database { id, title, icon, cover, parent, is_inline, in_trash,
           data_sources: [{id, name}], show_data_source_title }
data_source { id, parent(database_id), properties: {name -> property}, title, in_trash }
page { id, parent(data_source_id), properties: {name -> value}, blocks }
```

Views hang off the database and reference a `data_source_id` (null for dashboard views).

**Acceptance checks (proposed tests)**

- [ ] Creating a database creates exactly one data source with a title property.
- [ ] Adding a second source to an existing database does not change rows or schema of the first.
- [ ] Retrieving the database returns a `data_sources` array; retrieving a source returns its `properties` schema.
- [ ] With more than one source, the source title is shown above views; with exactly one and a full-page database, it is not.

### 2.4 Adding, linking, moving and removing data sources

**[SV]** `Manage data sources` (slider icon at the top of the database) lists `Sources` (originating here) and `Linked` (coming from another database).

- `Add data source` creates a new source; `Link existing data source` points at a source that already exists elsewhere.
- `•••` next to an owned source offers `Move to` and `Move to Trash`.
- `X` next to a linked source removes it from this database (it is not deleted).
- Moving a source into another database makes it a source of that database; moving it onto a page makes it a database on that page.
- On move you choose whether views travel with the source. Views left behind become linked views; the destination gets a new table view of the source.

**Permissions**

- **[SV]** `Can edit` is enough to add/move sources; `Full access` is required to move a source to another location (both statements appear on the same page, the second under "Manage data sources"). Treat the stricter rule as the governing one for moves and flag the ambiguity as **[UNK-1]**.

**Testable detail**

- Removing a linked source never deletes pages.
- A linked source respects the access level of the original database: linking does not grant data.
- Forms cannot be added to a database whose only relevant source is linked; forms live with the originating database.

**Data-model hint (proposal)**
A source is either owned (`parent = database`) or referenced. Referencing is a many-to-many edge `database <-> data_source`; the page's true parent is the source, so deleting a link is a view-level unlink, not a data delete.

**Acceptance checks (proposed tests)**

- [ ] Linking a source into a second database shows its rows there and leaves row count unchanged in the original.
- [ ] Removing the link removes the source from that database's `Manage data sources` list and leaves the original intact.
- [ ] Moving an owned source into another database relocates its rows; views left behind still display the data as linked views.
- [ ] A user with access to the container but not the original database sees the linked source as inaccessible, not empty.

### 2.5 Linked data sources vs linked views (editing semantics)

**[SV]** On a linked data source, "the views, filters, sorts, and groups you create and delete will not affect the views on the original database. However, when you edit the data source's title, properties, or pages those edits will be reflected in the original data source."

**Testable detail**

- View-level artifacts are local to the container; schema and row edits are global.
- Sharing a page that contains a linked source requires the recipient to have access to the original database; otherwise the recipient sees nothing usable.

**Data-model hint (proposal)**
Views are owned by the database that hosts them, and reference `data_source_id`. Schema and rows are owned by the source. That split is exactly what makes "local views, global data" fall out naturally.

**Acceptance checks (proposed tests)**

- [ ] Creating a filter on a linked source's view does not appear on the original database's views.
- [ ] Renaming a property through the linked source renames it in the original.
- [ ] Editing a page's property value through the linked source changes the value seen in the original.

---

## 3. Properties (the schema)

### 3.1 Type catalog

**[SV]** Notion documents 25 property types in the help center; the API reference exposes the same set plus `verification` (wiki-only). Behavior below is from the help catalog and the property-object reference.

| Type                  | Behavior / UX                                                       | Notable settings                                                                  | API type string    |
| --------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------ |
| Text (title)          | Formattable text; the page handle; cannot be deleted                | Wrap text in cells                                                                | `title`            |
| Text (rich text)      | Formattable text, multiple paragraphs                               | Wrap text                                                                         | `rich_text`        |
| Number                | Numeric value                                                       | 40+ display formats (currency, percent, plain); stored value unaffected by format | `number`           |
| Select                | One tag from a managed option list                                  | Option name, color, order                                                         | `select`           |
| Status                | One option, organized into three progress groups                    | Group membership (`To-do` / `In progress` / `Complete`), default option           | `status`           |
| Multi-select          | Many tags from a managed list                                       | Option name, color, order                                                         | `multi_select`     |
| Date                  | A date, or a date range, optional time                              | `End date`, `Include time`, `Remind`, date format, timezone                       | `date`             |
| Formula               | Computed value from an expression                                   | Expression, output type                                                           | `formula`          |
| Relation              | Link to pages in a target data source                               | Target source, one-way vs two-way, limit 1 page vs no limit                       | `relation`         |
| Rollup                | Aggregate of a property across a relation                           | Relation, target property, function, number format, decimals                      | `rollup`           |
| Person                | Workspace member, guest, or group                                   | —                                                                                 | `people`           |
| Files & media         | Uploaded files or embeds                                            | Multi-file, reorder, delete/download/full screen/view original                    | `files`            |
| Checkbox              | Boolean                                                             | —                                                                                 | `checkbox`         |
| URL                   | Link, opens in a new tab                                            | —                                                                                 | `url`              |
| Email                 | Address, opens the mail client                                      | —                                                                                 | `email`            |
| Phone                 | Number, prompts a call on device                                    | —                                                                                 | `phone_number`     |
| Created time          | Auto timestamp, read-only                                           | —                                                                                 | `created_time`     |
| Created by            | Auto user, read-only                                                | —                                                                                 | `created_by`       |
| Last edited time      | Auto timestamp, read-only                                           | —                                                                                 | `last_edited_time` |
| Last edited by        | Auto user, read-only                                                | —                                                                                 | `last_edited_by`   |
| Button                | One-click action sequence (see §8)                                  | Actions, label                                                                    | `button`           |
| ID                    | Auto-incrementing number, unique, not editable                      | Prefix, e.g. `TASK`                                                               | `unique_id`        |
| Place                 | Location via services, name, or address                             | —                                                                                 | `place`            |
| Verification          | Wiki-only: state, period, verifier                                  | Created by Notion for wikis; API cannot create it via schema write                | `verification`     |
| Formula-in-automation | Formula used inside automation actions and variables (not a column) | —                                                                                 | n/a                |

**Testable detail**

- Formatting a number never changes the stored value; only display.
- `created_time`, `created_by`, `last_edited_time`, `last_edited_by` populate automatically and reject manual edits.
- A unique ID number is assigned by the system and cannot be written; only the prefix is configurable.
- Status schemas always carry three groups; creating `status: {}` yields `Not started` / `In progress` / `Done` inside `To-do` / `In progress` / `Complete`.

**Data-model hint (proposal)**

```
property { id, name, description, type, config }
value(page, property) -> typed payload matching type
```

Keep schema and value strictly separate: Notion's own guide draws this line ("A number format such as `dollar` belongs to the schema; an amount such as `1.49` belongs to the page"). Read-only types (`created_*`, `last_edited_*`, `unique_id`, `formula`, `rollup`) reject writes.

**Acceptance checks (proposed tests)**

- [ ] Every type in the catalog can be created, renamed, reordered and deleted (except title).
- [ ] Writing a value whose shape does not match the property type is rejected with a validation error, not coerced.
- [ ] Changing a number format re-renders existing values without rewriting stored numbers.
- [ ] A status property always exposes three groups and one optional default option; a page with no explicit status reads the default.
- [ ] Unique IDs are monotonic per data source, unique within it, and unaffected by page deletion.

### 3.2 Creating and editing properties

**[SV]** Three entry points: `Add property` on an empty database; `+` to the right of the last property; in table view, click an existing property → `Insert left` / `Insert right`. `Edit properties` (settings menu) gives search, `New property`, per-property settings, duplicate, delete. Clicking a property header also offers rename, filter-by, sort-by, calculate, wrap text.

**Testable detail**

- Insert-left/insert-right is table-only; other views only append.
- Duplicating a property copies its config (options, format), not page values (documented only as "duplicate a property" — value-copy behavior is **[UNK-2]**).
- Deleting a property moves it to `Deleted properties` with a restore action; permanent delete is separate.

**Acceptance checks (proposed tests)**

- [ ] Creating a property from any view appends it; from table view, insert-left/right places it at the requested index.
- [ ] Deleting a property hides its column everywhere and lists it under `Deleted properties`.
- [ ] Restoring a deleted property restores its values for pages that still exist.
- [ ] Permanent delete is irreversible and frees the property's schema budget.

### 3.3 Per-view property visibility and ordering

**[SV]** Each view controls which properties appear (`Property visibility` → eye toggle) and in what order (`⋮⋮` drag). Board, calendar and timeline expose the same control for the properties shown on cards or rows.

**Testable detail**

- Visibility is per view, not global; hiding a property in one view leaves it visible in others.
- Hidden properties remain filterable and sortable in most surfaces (the filter menu lists properties independent of visibility) — **[UNK-3]** for exact behavior in every view type.

**Acceptance checks (proposed tests)**

- [ ] Hiding a property in view A leaves it visible in view B.
- [ ] Reordering properties in a view persists across reload and does not change the schema order used by other views.
- [ ] A hidden property can still be used in a filter in that same view.

### 3.4 Property-level settings worth reimplementing precisely

**[SV] Select / multi-select**

- Typing a new value creates an option; colors are assigned randomly on creation.
- Options can be renamed, recolored, deleted, and reordered by drag.
- Option order defines sort order for that property.

**[SV] Date**

- `End date` toggles a range; `Include time` adds a time; `Remind` attaches a reminder to the date value; `Date format & timezone` sets per-property display; `Clear` empties the value.
- No default date format exists at database level ("Any way to set a default date format for the date property? Not at the moment" — dated FAQ, **[DC]** as of 2026-11-29).

**[SV] Number**

- Format list includes plain, comma-separated, percent, and ~40 currencies plus `bitcoin`; format is display-only.

**[SV] Relation**

- `limit` is `1 page` or `No limit`; read-only in responses, set at creation.
- One-way (`single_property`) vs two-way (`dual_property`); two-way creates a mirrored property on the target with its own name and ID.

**[SV] Unique ID**

- `prefix` is a string or null; the numeric part is system-assigned.

**[SV] Status**

- `default_option` may be null; when set it applies to pages with no explicit value, and it is not necessarily the first option.
- Options belong to exactly one group; group definitions themselves are managed in Notion, not through the API.

**Acceptance checks (proposed tests)**

- [ ] Adding a select option through a cell creates it in the property's option list with a color.
- [ ] Reordering select options changes the sort order of the property in sorted views.
- [ ] A date value with `End date` on renders as a range in calendar and timeline views and as a start date in sort.
- [ ] Setting `limit: 1` on a relation rejects a second linked page in the UI and in writes.
- [ ] A two-way relation created from one side appears on the target side with the mirrored name, and edits propagate both ways.

### 3.5 Computed properties

**[SV] Formula** — an expression over properties, built-ins and functions. Usable as a property, in a button action, in a database button action, and in an automation action. The editor shows available elements on the left, documentation and examples on the right, and a live per-row preview when opened from a row.

**[SV] Rollup** — aggregates a property across a relation. Configuration: relation property, target property, function, number format, decimal placement. Read-only page value.

**[SV] Created/last-edited** — auto-maintained; `created_time` exists on every page even when no Created time property is defined (documented in the API guide on sorting by `created_time`).

**Testable detail**

- Rollups can only be sorted when they output a numeric value.
- A rollup of a rollup is not possible ("could create unintended loops").
- Formula output type matters for downstream use: charts cannot plot formulas that return a list.

**Acceptance checks (proposed tests)**

- [ ] A formula referencing an empty property returns an empty/typed null rather than erroring the whole column (documented only as an AI-assisted pattern, so treat as a design decision — **[INF]**).
- [ ] A rollup over an empty relation returns empty, not `0`, and `Count all` returns `0` while `Sum` returns empty.
- [ ] Sorting a text-output rollup is refused or ignored; sorting a numeric rollup works.
- [ ] Creating a rollup whose target is itself a rollup is rejected.

### 3.6 Property comments

**[SV]** Comments can be attached to a property value, in table view or on an open database page. Not available on `Name`, formula, rollup, button and unique ID properties; the property must already have a value. Checkbox comments require opening the page (no table-view affordance). A `💬` marker appears once a comment exists.

**Acceptance checks (proposed tests)**

- [ ] Commenting on an empty property is refused with an explanatory state.
- [ ] Comments on restricted column types are not offered in the UI.
- [ ] A property with comments shows a persistent indicator in table view and on the page.

### 3.7 Property access rules (Business / Enterprise)

**[SV]** Page access decides which pages a person can open; property access decides which columns they can see and change. Rules are per column, with a default for everyone who can open the database plus per-person/group/person-property/agent exceptions. Max 20 restricted properties. Set up on web or desktop only (rules still apply on mobile).

Access levels, verbatim in spirit:

| Level                        | Effect                                               |
| ---------------------------- | ---------------------------------------------------- |
| `Inherit from database`      | Column behavior follows the person's database access |
| `Can edit property & values` | Edit the schema and the values                       |
| `Can edit values only`       | Edit values, not the schema                          |
| `Can view property only`     | Column exists and is visible; values hidden          |
| `Can view property & values` | Column and values visible                            |
| `No access`                  | Column and values hidden                             |

**Interaction rules (the hard part)**

- `Full access` to the database always wins; column rules never restrict it. Always test with a non-full-access account.
- A column rule never grants page access.
- If a person matches several exceptions, the **least restrictive** applies; the widest access overall wins.
- A view that filters, sorts or groups by a hidden column may fail to open for that person.
- Person-property-driven exceptions are allowed: e.g. `Project Owner` drives who can edit `Cost` for their own project. That grants only their own row's values, not the whole column.
- Agents can hold their own property permissions; Notion AI normally inherits the user's, so a hidden column reads as "does not exist" to the agent.
- Restoring a page or database version keeps current property access rules; older rules are not restored.
- Unrestrictable types: Title, ID, Created by, Created time, Last edited by, Last edited time, certain synced properties, sub-item/parent relation properties.
- Not available in wiki databases; not settable on mobile.
- Many rules can slow loading, especially in views that sort/filter/group by a restricted property.
- First rule on a column can take minutes to save (data migration); longer for larger databases.

**Data-model hint (proposal)**

```
property_rule { property_id, default_level, exceptions: [{subject: user|group|person_property|agent, level}] }
effective_level(person, property) = max(all matching levels, database_access_implied_level)
```

with a resolution order that always widens rather than narrows. Visibility filtering must run in the query layer (server), not the renderer, or hidden values leak through sort/filter/export.

**Acceptance checks (proposed tests)**

- [ ] A user with `Full access` sees every column regardless of rules.
- [ ] A user matching two exceptions gets the less restrictive level.
- [ ] A user without access to a page cannot see its values even if a column rule would allow the column.
- [ ] A view sorted by a column the viewer cannot see either opens without that sort or is blocked with an explanatory state; it never silently leaks ordering information about hidden values.
- [ ] An agent acting for a user cannot read a column the user cannot read, and reports the column as absent rather than empty.
- [ ] Restoring an older version does not revert property access rules.
- [ ] Attempting to set a rule on Title/ID/created/last-edited types is rejected.

### 3.8 Schema limits

**[SV]** Documented, observed 2026-11-29:

| Limit                                             | Value                | Consequence                                         |
| ------------------------------------------------- | -------------------- | --------------------------------------------------- |
| Properties per database                           | 500                  | New property creation errors out                    |
| Recommended schema size (API)                     | 50 KB                | Oversized schema updates blocked                    |
| Total size of all property structure per database | 1.5 MB               | Adding properties or options starts failing         |
| All property data for one page                    | 2.5 MB               | Banner on the page; further saves fail              |
| Deleted-property trash                            | 1.5 MB               | Must permanently delete to free space               |
| Rows per database                                 | 250,000              | Warning near limit; adds rejected at/over           |
| Two-way relation references                       | 10,000 per page pair | Further references stop mirroring to the other side |

Exclusions from the 2.5 MB page-property budget: files and media payload size, formulas, rollups, and page body content.

**Acceptance checks (proposed tests)**

- [ ] Adding the 501st property fails with a clear message and no partial write.
- [ ] At 250,000 rows, row creation is rejected while reads and edits still work.
- [ ] A page whose property payload exceeds 2.5 MB shows a banner and refuses further property saves.
- [ ] File size does not count against the page property budget.
- [ ] Deleted properties are restorable until the trash budget is exceeded.

---

## 4. Views

### 4.1 View types

**[SV]** The help center describes seven database layouts (table, board, timeline, calendar, list, gallery, chart) plus forms and dashboards; conditional color also names a `Feed` view. The API view object enumerates ten types:

| API type    | Help-center description                    | Notion-specific twist                                                                                                       |
| ----------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `table`     | Rows and columns; every property a column  | Inline vs full page; freeze one column; bulk row selection                                                                  |
| `board`     | Grouped by a property, Kanban-style        | Default grouping falls back to status → select → person → multi-select → relation; creates a status property if none exists |
| `calendar`  | Items placed by a date property            | `Show calendar by` picks among multiple date properties; remembers last viewed range                                        |
| `timeline`  | Gantt-style chronology                     | Requires a date range; separate start/end properties supported; load limit                                                  |
| `gallery`   | Card grid emphasizing images               | Image source: files property, else first image in page content                                                              |
| `list`      | Minimal rows                               | —                                                                                                                           |
| `form`      | Data-entry surface writing into the source | Can only be added to the database that owns the source                                                                      |
| `chart`     | Bar / line / donut / number                | Group/subgroup caps; drilldown is a table; PNG/SVG export                                                                   |
| `map`       | Map with location pins                     | Requires a Place property                                                                                                   |
| `dashboard` | Multi-widget layout                        | Business/Enterprise only; 12 widgets max, 4 per row                                                                         |

**Acceptance checks (proposed tests)**

- [ ] Every supported view type can be created on an existing data source and renders the same rows.
- [ ] Board view on a database with no status/select/person/multi-select/relation property creates a status property automatically.
- [ ] Calendar view refuses to render items without a date value but still lists them somewhere accessible.
- [ ] Timeline view with only single dates (no range) plots nothing and says why.
- [ ] Chart view on a free plan is limited to one chart (see §4.10).

### 4.2 View lifecycle

**[SV]** Create with `+` next to the database name or view tabs (or the view-name dropdown on narrow screens); name it; the tab appears. Rename, duplicate, delete, and copy link from the view name menu. Reorder tabs by dragging; overflow collapses into `{#} more...`. `Display as` chooses `Icon only`, `Text only`, or both — a per-user display preference that "only you will see" and applies only to that database.

In the sidebar, views of a full-page database appear as nested items with a `•` marker and are directly clickable.

**Testable detail**

- Duplicating a view copies its configuration, including conditional color settings (explicitly documented).
- `Copy link to view` produces a deep link to that view.
- View display preference is stored per user per database.

**Data-model hint (proposal)**

```
view { id, parent(database_id), data_source_id|null, name, type,
       filter, sorts, configuration, dashboard_view_id|null,
       created_time, created_by, last_edited_time, last_edited_by, url }
user_view_pref { user_id, database_id, view_id, display: icon|text|both }
```

`configuration` is discriminated by `type`; dashboard views use `rows` instead.

**Acceptance checks (proposed tests)**

- [ ] Duplicating a view copies filter, sorts, layout and conditional colors.
- [ ] Changing `Display as` for one user does not change it for another.
- [ ] Deleting a view removes its tab and its sidebar entry but leaves rows untouched.
- [ ] A copied view link opens that exact view, with its filter applied.

### 4.3 View settings surface

**[SV]** Each view has its own settings, opened from the settings (slider) menu at the top of the database, and each setting is scoped to that view only:

- `Layout` (visual organization, plus type-specific layout options)
- `Property visibility`
- `Filter`
- `Sort`
- `Group` and `Sub-group`
- `Conditional color`
- `Copy link to view`
- `Open pages in` (side peek / center peek / full page)

Defaults for `Open pages in`: table, board, list and timeline open in **side peek**; gallery and calendar open in **center peek**.

**Filters and sorts have a sharing switch:** `Save for everyone` applies the change to all viewers; without it, the change is local to the current user. Dashboard view-mode filters behave the same way ("stored locally unless you select Save for everybody").

**Data-model hint (proposal)**
Two layers per view setting: a persisted default (shared) and an optional per-user override. Without this split, "save for everyone" has no coherent meaning.

**Acceptance checks (proposed tests)**

- [ ] A filter saved with `Save for everyone` is visible to a second user; the same filter added without it is not.
- [ ] Changing `Open pages in` affects only the view it was set on.
- [ ] Default peek mode matches the documented per-type default.
- [ ] A local filter survives reload for that user only.

### 4.4 Table view specifics

**[SV]** Beyond rows/columns:

- **Bulk edit:** hover a row → checkbox → edit properties across the selection; hover the `Name` header → checkbox selects all rows.
- **Reorder:** rows by `⋮⋮` drag; columns by dragging headers; also via `Properties` menu.
- **Resize:** drag column edges.
- **Wrap cell content:** property menu → `Wrap text`.
- **Freeze:** click a column name → `Freeze up to column` / `Unfreeze column`.
- **Calculations:** per-column aggregates (see §4.7).
- **Simple tables** exist separately: a non-database table block for plain text layout without filters or properties.

**Acceptance checks (proposed tests)**

- [ ] Selecting N rows and editing a property applies the value to all N, with one undo step.
- [ ] Freezing a column keeps it pinned during horizontal scroll and is reversible.
- [ ] Wrap text changes only the rendering height of cells, not stored content.
- [ ] A simple table block offers no filters, sorts or typed properties.

### 4.5 Board view specifics

**[SV]**

- Grouping defaults: status, else select, person, multi-select, or relation; if none exists, Notion creates a status property.
- `Sub-groups` add a second grouping layer inside each group.
- Cards drag within and between columns; columns drag to reorder.
- Column colors are on by default; `Color columns` toggles them.
- `Card size`: small / medium / large, applied to all cards.
- `Card preview`: `Page cover`, `Page content` (first image), or an image from a Files & media property; `Fit image` toggles cover-fit vs contain, with `Reposition` on hover.
- Property visibility and order apply to card fronts.
- `Hide group` on a column; hidden columns are managed from the `Group` menu.
- Column header shows a count by default; per-column calculations available.

**Dated limitation [DC]:** the help page's FAQ says grouping by relation or formula is "not currently" supported. This conflicts with the general `Group` documentation, which does not restrict property types. Treat relation/formula grouping as **[UNK-4]** and design for it being supported but verify before promising it.

**Acceptance checks (proposed tests)**

- [ ] Dragging a card between columns updates the grouping property value.
- [ ] Creating a sub-group renders a nested structure inside each group without losing the primary grouping.
- [ ] Hiding a group removes its column but keeps its cards reachable via a filter or the hidden list.
- [ ] Card size change applies uniformly, not per card.

### 4.6 Calendar and timeline specifics

**[SV] Calendar**

- Requires a date property; month view by default, `Show calendar as` → `Week`.
- Navigate with `<` / `>` around `Today`, or scroll down (scrolling up does not go back).
- Remembers the last viewed range per view.
- Drag a card to another day; drag either edge to stretch across days.
- `Show calendar by` selects among multiple date properties.
- Week start follows region, overridable in `Settings → Preferences → Language & Time → Start week on Monday`.
- Mobile has a day view reached by tapping a date.

**[SV] Timeline**

- Requires at least one date property containing a range; otherwise nothing plots.
- Time scale from hours to years via the unit dropdown next to `Today`.
- Drag either edge to change duration, with date indicators while dragging.
- Arrows at row ends indicate items outside the visible range; clicking jumps to them.
- Optional table pane on the left (`>>` / `<<`), with its own property visibility (`Layout → Table properties`).
- `Load limit` caps rendered pages.
- `Show timeline by` picks the date property; start and end can be separate properties.
- Calculations available in the table pane.

**Acceptance checks (proposed tests)**

- [ ] Dragging a calendar card changes the date value; stretching changes the end date.
- [ ] A calendar view with two date properties offers both in `Show calendar by`, and switching does not modify data.
- [ ] Week-start preference changes the first column for all calendar views and the date picker.
- [ ] Timeline zoom changes only the visible scale, not the underlying dates.
- [ ] Dragging a timeline edge updates the range end; a single-date item cannot be stretched without creating a range.
- [ ] Items outside the visible window show an affordance and can be jumped to.

### 4.7 Calculations (column aggregates)

**[SV]** Available per column in table, board and timeline-table surfaces. Catalog:

- Counts: `Count all`, `Count values`, `Count unique values`, `Count empty`, `Count not empty`, `Percent empty`, `Percent not empty`.
- Dates: `Earliest date`, `Latest date`, `Date range`.
- Numbers only: `Sum`, `Average`, `Median`, `Min`, `Max`, `Range`.

**Testable detail**

- The set offered depends on the property type.
- `Count all` counts rows; `Count values` counts non-empty values — these differ.
- Aggregates respect the view's filter (they summarize what is displayed).

**Acceptance checks (proposed tests)**

- [ ] `Count all` and `Count values` differ by exactly the number of empty cells.
- [ ] Number-only aggregates are not offered on text columns.
- [ ] Changing a view filter changes the displayed aggregate.
- [ ] Percentages are computed over displayed rows and round-trip consistently with the counts.

### 4.8 Filters, sorts and groups

**[SV] Filters**

- Simple: choose a property, choose a condition, done. Real-time application.
- Advanced: `Add advanced filter`, combine `AND`/`OR` with **filter groups nested up to three layers deep**.
- Convert a simple filter into an advanced one via `•••` → `Add to advanced filter`.
- Delete via `•••` → `Delete filter`.
- Sub-item visibility settings interact with filtered results.

**[SV] Sorts**

- Multiple sorts; drag to reorder priority; `Save for everyone` or local.
- Type-specific ordering: text alphabetically, numbers numerically, select/multi-select by the user-defined option order.
- Delete with `X`.

**[SV] Groups**

- Group by a property; hide/show groups with the eye icon; sort groups manually or by provided orders; `Hide empty groups`; `Remove grouping`.
- Sub-group adds a second layer.

**Data-model hint (proposal)**

```
filter := {op: and|or, children: [filter | condition]}
condition := {property_id, operator, operands}
sort := {property_id|timestamp, direction}
group := {property_id, sort, hide_empty, hidden_groups: [option_id]}
```

Nesting cap of 3 is a UI/persistence constraint; store it as a validation rule rather than a rendering limit.

**Acceptance checks (proposed tests)**

- [ ] An `AND` group containing an `OR` group evaluates with standard precedence and matches a hand-computed expectation.
- [ ] A fourth nesting level is refused in the UI.
- [ ] Multi-sort applies the first sort as primary and later sorts as tie-breakers.
- [ ] Select-property sorting follows option order, not alphabetical order.
- [ ] `Hide empty groups` removes only groups with zero rows; the data is unaffected.
- [ ] Filters and sorts persisted as shared apply to a second viewer.

### 4.9 Database search

**[SV]** Databases with at least three pages are searchable via the `🔍` control at the top. Typing filters the database to matching pages. Search covers **page titles and property values**.

**Acceptance checks (proposed tests)**

- [ ] A database with two pages shows no search control.
- [ ] Searching a property value (not the title) returns the matching page.
- [ ] Clearing the query restores the unfiltered view without disturbing saved filters.

### 4.10 Chart and dashboard specifics

**[SV] Chart**

- Types: vertical bar, horizontal bar, line, donut, number.
- X/Y axes configurable for bar and line; `What to show`, `Sort by`, visible/hidden groups, `Omit zero values`; Y axis can be `Count`, can `Group by`, and offers `Cumulative` when showing count/sum with an ascending X sort.
- Donut: `What to show`, `Each slice represents`, `Sort by`, visible groups, `Show value in center`.
- Style: palette, height, grid lines, axis names, data labels, smooth line, gradient area, color-by-value, legend.
- Caps: **200 groups and 50 subgroups** rendered at once.
- Not plottable on axes: rollups, buttons, unique IDs, files & media, formulas returning lists.
- Cannot edit database entries from chart view.
- Drilldown: click a group → table of its rows; `Save as view in` persists it. In drilldown, no bulk select, no freeze, no calculations, no new pages.
- Export: `Save chart as...` → `Copy as PNG`, `Download PNG`, `Download SVG`; background optional (watermark removed on paid plans); not available on Android.
- Plan limit **[DC]**: Free plan allows one chart; paid plans allow more.

**[SV] Dashboard** (Business and Enterprise only **[DC]**)

- A view type whose widgets each display a database view; widgets can come from one or several databases.
- Caps: 4 widgets per row, **12 widgets total**.
- Two modes: `Edit` (add/remove/rearrange widgets, row heights, choose each widget's view) and `View` (interact, open pages, use widget-level filters/sorts/groups).
- Global filters: `Filter multiple sources` applies a property filter to every widget whose underlying view includes that property; multiple global filters allowed.
- Widget widths and row heights drag-adjustable in Edit mode.
- Duplicate / delete a widget from its context menu.
- Permissions follow the database: edit access to create/edit layout; view access to consume.
- Performance guidance: filter each widget, avoid large unfiltered table widgets, avoid stacking several dashboards on one page.
- Dashboards vs inline views: dashboards for a stable reusable layout; inline views in columns for freeform pages mixing text, images and databases.
- Notion Agent can draft or iterate a dashboard **[DC: observed 2026-11-29]**.

**Data-model hint (proposal)**

```
dashboard_view { ...view, rows: [[widget, widget, ...], ...] }
widget { view_id | new_view_config, span, row_height, position }
global_filter { property_id, condition }  // applied only to widgets whose view exposes that property
```

**Acceptance checks (proposed tests)**

- [ ] A chart with more than 200 distinct X values renders 200 groups and indicates truncation rather than hanging.
- [ ] Attempting to plot a rollup on an axis is refused with an explanation.
- [ ] A drilldown cannot be edited in place and offers `Save as view in`.
- [ ] A 13th widget is refused; a 5th widget in one row wraps or is refused.
- [ ] A global filter on `Status` affects only widgets whose views include a Status property.
- [ ] View-mode filter changes do not persist for other users.
- [ ] Dashboard permissions match the underlying database's permissions.

---

## 5. Relations and rollups

### 5.1 Relation

**[SV]** A relation is a property whose values are pages in another data source (or the same one).

- Creation: add property → `Relation` → search the target database → preview → `Add relation`. Changing the target later means re-selecting the type and picking a new database.
- **One-way by default.** Toggling `Show on [target database]` creates the mirrored property and names it; the preview shows both directions before you commit.
- **Self-relation:** choose `This database`. With one property the relation works in both directions implicitly; with `Two-way relation` on, you get two separate properties (e.g. `Next task` / `Previous task`) that stay in sync.
- **Limit:** `1 page` or `No limit`.
- Cell UX: click a cell → search and pick pages; `–` on hover removes one.
- Related pages open in place: click once to select, again to open.
- **Display options:** per property, `Always show` / `Hide when empty` / `Always hide`.
- **Shown-in-relation properties:** choose which properties of the related pages appear inside the relation field; applies to all pages of the current database.

**Documented consequences**

- Duplicating a database converts its two-way relation into a one-way relation (the copy does not appear as a relation in the original).
- CSV export writes relation values as plain text URLs; re-import does not re-establish relations.
- The API requires sharing the related database with the connection; otherwise relation values can read as empty and formulas/rollups can be incomplete.

**Acceptance checks (proposed tests)**

- [ ] Creating a relation without the toggle leaves the target unchanged; enabling the toggle creates a mirrored property with the chosen name.
- [ ] Editing either side of a two-way relation updates the other side.
- [ ] A self-relation with one property shows both directions; with two properties, each direction is separate.
- [ ] With `limit: 1`, adding a second page replaces or is refused (pick one behavior and test it consistently).
- [ ] Duplicating a database with a two-way relation yields a copy whose relation is one-way.
- [ ] Missing access to the target database surfaces as "no access", not as an empty relation.

### 5.2 Rollup

**[SV]** Configuration: relation property → property to aggregate → function → number format → decimal placement. Aggregates appear per page; in table and board you can also aggregate the rollup column itself for a database-wide figure.

Function catalog as documented in help: `Show original`, `Show unique values`, `Count all`, `Count values`, `Count unique values`, `Count empty`, `Count not empty`, `Percent empty`, `Percent not empty`; number-only `Sum`, `Average`, `Median`, `Min`, `Max`, `Range`; date-only `Earliest date`, `Latest date`, `Date range`.

The API function enum is wider: the above plus `checked`, `unchecked`, `percent_checked`, `percent_unchecked`, `count_per_group`, `percent_per_group`.

**Testable detail**

- Rollups sort only when numeric.
- Rollups cannot roll up rollups.
- Page values are read-only; the function can be configured even when the value cannot be computed.

**Acceptance checks (proposed tests)**

- [ ] `Count all` over an empty relation returns `0`; `Sum` returns empty.
- [ ] Changing the function recomputes all rows without touching related pages.
- [ ] A rollup over a relation with a hidden target property respects property access.
- [ ] Sorting a date-output rollup is refused; sorting a numeric rollup works.

---

## 6. Formulas

**[SV]** A formula is an expression built from properties, built-ins (operators, booleans) and functions.

- Editor: expression field at top with inline validation ("what's missing or expected"), element list on the left, documentation and examples on the right, live preview for the current row when opened from a row, and a `Show types` toggle for the output type.
- Usable in four places: formula property, button action, database button action, automation action.
- Notion AI can write, explain and repair formulas (Business/Enterprise **[DC]**). It cannot do iterative logic (no `for`), has no `random()`, and does not remember previous prompts.
- Function families evidenced in the docs I read: date arithmetic (`dateAdd` with `years|quarters|months|weeks|days|hours|minutes`), conditionals (`if`, ternary `X ? Y : Z`), logic (`and`, `or`, `not`), comparison operators, `now()`, text styling (`style(text, styles..., colors...)` with `b/u/i/c/s` and color names, `_background` suffix for backgrounds), list operations (`length`, `first`, `every` with `current`, `.length()`), arithmetic.
- Automation formulas can reference `Trigger page` and traverse properties (e.g. `Trigger page.Parent item.first()`).

**Data-model hint (proposal)**
Store the expression as source text plus a parsed AST; evaluate per row with a typed result; expose the result type to consumers (charts, filters, conditional color). Reject unknown property references at save time, not at render time.

**Acceptance checks (proposed tests)**

- [ ] A formula referencing a renamed property either follows the rename or fails validation with a clear message (choose and enforce one).
- [ ] `dateAdd` respects the documented unit set and rejects others.
- [ ] Style functions affect rendering only; the underlying text is unchanged for export and search.
- [ ] A formula that returns a list is not offered as a chart axis.
- [ ] Automation formulas can read the trigger page's properties but cannot be used in triggers.

---

## 7. Task-database layer (sub-items, dependencies, sprints)

**[SV]** Database settings include toggles that only exist in this layer:

| Setting                                  | Effect                                                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `Sub-items` / `Sub-tasks`                | Enables a parent/child hierarchy inside the database; also controls how sub-items are shown (`Flattened list` vs nested) |
| `Dependencies`                           | Enables blocking relationships between items                                                                             |
| `Sprints`                                | Task databases only; enables sprint grouping                                                                             |
| `Turn into Tasks` / `Undo Task database` | Converts a regular database into a Task database and back                                                                |

**Interaction with other features (documented)**

- Sub-item visibility settings affect filtered results in a view.
- Charts only reflect sub-items when the database is set to show them as a flattened list.
- Sub-item and parent relation properties cannot be restricted by property access rules.

**Data-model hint (proposal)**
Parent/child is a self-relation with system semantics (one parent, ordered children); dependencies are a separate typed edge with a cycle check. Keep them distinct from user-created relations so they can be excluded from property-access rules and rendered specially.

**Acceptance checks (proposed tests)**

- [ ] Turning sub-items off hides the hierarchy without deleting children.
- [ ] A filter in a view respects the sub-item visibility setting for that database.
- [ ] Chart views show sub-items only in flattened mode.
- [ ] Property access cannot target sub-item/parent relation properties.
- [ ] Converting to a Task database and back preserves rows and properties.

---

## 8. Automations and buttons

### 8.1 Database automations

**[SV]** Trigger + action sequences attached to a database, managed from `⚡` at the top.

**Triggers**

- `Page added`.
- `Property edited`, with sub-conditions for name, person, number, text, select and relation properties (e.g. phone starts with `732`).
- `Every {frequency}`: recurring, daily/weekly/monthly/yearly, with time, start/end dates and timezone.
- Multiple triggers combine as `When any of these occur` or `When all of these occur`.
- Multiple `is edited` triggers must fire within roughly **three seconds** of each other or the automation may not run.
- A recurring trigger cannot be combined with another trigger type, and does not work with `Edit property`.

**Actions**

- `Edit property` (add/remove individual values for multi-select, people, relation).
- `Add page to` a database, with property values.
- `Edit pages in` another database.
- `Send notification to` up to 20 workspace people or the people in a People property, with a message.
- `Send mail to` through the user's Gmail, with To/CC/BCC, subject, message, display name, reply-to; supports `@` mentions and `∑` formulas; delivery may take up to two minutes; subject to Gmail sending limits.
- `Send webhook` (HTTP POST).
- `Send Slack notification to` (Plus/Business/Enterprise **[DC]**).
- `Define variables` (mentions and formulas, reusable across actions).

**Behavior and failure modes**

- Automations do not act on pages whose access is restricted.
- Automations cannot be triggered by other automations; button actions can trigger them.
- Scans happen over a three-second window; changes reverted inside that window can cancel the trigger.
- Can run on the whole database or on a specific view; if the view's filters change, the automation's scope follows the new list. A page that stops matching the view no longer triggers.
- Setup errors block saving; runtime errors pause the automation, sometimes with a notification (missing database/property, expired Gmail/Slack connection) and sometimes silently (formula failures, webhook issues). Fixing requires manually re-enabling `Active`.
- Date functions on empty fields can fail; the documented workaround is a filtered view that excludes empty values.
- Guests with full database access cannot create automations.
- Plan gates **[DC]**: paid plans for most automations; Free plan allows Slack notification automations only and can run but not edit automations that came in a template.

**Acceptance checks (proposed tests)**

- [ ] `Page added` fires exactly once per created page.
- [ ] `When all of these occur` with two property edits fires only when both land inside the scan window.
- [ ] A recurring trigger combined with a property trigger is refused at setup.
- [ ] An action targeting a database the runner cannot edit fails visibly and pauses the automation.
- [ ] After a fix, the automation stays paused until explicitly re-activated.
- [ ] A page that stops matching the automation's view stops triggering it.
- [ ] Notifications cap at 20 explicit recipients and are refused beyond that.

### 8.2 Buttons

**[SV] Page-level button** (`/button`): named, with an emoji, and an ordered action list. Actions: `Insert blocks` (above/below/top/bottom), `Add page to`, `Edit pages in`, `Send notification to`, `Send mail to` (paid), `Send webhook` (paid), `Show confirmation`, `Open page or URL`, `Send Slack notification to` (Plus+), `Define variables`.

**[SV] Database button** (a property of type `Button`): the same action catalog, applied per row, configured through `Edit properties → Button → Edit automation`.

**Permissions**

- Page button: `Full access` or `Can edit` on the page to create, edit, or click. Acting on another database requires editor rights there; opening a page requires view rights on that page.
- Database button: `Full access` or `Can edit` to create/edit; `Full access`, `Can edit` or `Can edit content` to click.

**Testable detail**

- `@` mentions and `∑` formulas are allowed in actions but not in triggers; formulas are not allowed in `Insert blocks`, `Open page or URL`, or Slack notifications.
- A template used inside a button overwrites the button's own naming values (documented naming pitfall).
- Buttons do not run for users without the required permission on the target.

**Acceptance checks (proposed tests)**

- [ ] Clicking a button runs actions in order and stops on the first failure with a visible error.
- [ ] `Show confirmation` blocks execution until confirmed and does nothing on cancel.
- [ ] A user with view-only access sees the button but cannot click it.
- [ ] `Insert blocks` places content at the chosen anchor and is undoable as one step.
- [ ] Button actions can trigger database automations.

---

## 9. Forms (database-adjacent surface)

**[SV]** A form is a view of a database where each question maps to a property.

- Create with `/form`, or add a `Form` view to an existing database (requires `Full access` to the database).
- Creating from scratch auto-creates a `Respondent` property to capture names; forms built on an existing database suggest a `Created by` property instead.
- Builder: title, description, icon, cover; per-question `Required`, `Description`, `Show options as` list/dropdown, `Long answer`, `Question type`, max selections for multi-select/relation/people, `Sync with property name` toggle, `Add conditional logic` (Business/Enterprise), duplicate, delete.
- Question renames sync to property names by default; turning sync off lets the form wording differ from the column name.
- Submit screen: button color and text, confirmation title and body, email copy of each submission.
- Sharing: `Anyone at {workspace} with link`, `Anyone on the web with link`, or `No access` (closes the form). Workspace-only forms can grant respondents `No access` / `Can view` / `Can comment` / `Can edit` / `Full access` to their own submission. Web-shared forms can toggle Notion branding (paid) and are always anonymous.
- Responses land in a table view named `Responses`; filter, sort and chart them like any rows.
- Form-view export is not supported; export from table view instead.
- Enterprise owners can disable web publishing of sites, forms and public links from `Settings → Security`; existing public forms are taken down.
- Creating and customizing forms is desktop/web only.

**Acceptance checks (proposed tests)**

- [ ] A required question blocks submission with an inline error.
- [ ] Renaming a question with sync on renames the property; with sync off it does not.
- [ ] A web-shared form records no respondent identity and cannot be edited by the respondent.
- [ ] Closing a form (`No access`) shows a closed state to anyone with the link.
- [ ] Responses appear as rows in the `Responses` table with the question properties populated.
- [ ] Disabling public publishing takes existing form links offline.

---

## 10. Performance guidance and limits

**[SV]** Documented causes of slow databases: page count, visible property count, and sorts/filters on title, text, formula or rollup properties. Documented remedies, in Notion's own priority order:

1. Do not stack many inline databases on high-traffic pages; house each database on its own page and use `/linked` → `Linked view of a database` so only one view is open and listening at a time.
2. Avoid long reference chains (a formula that depends on formulas that depend on rollups).
3. Minimize filters and sorts on formula and rollup properties.
4. Filter on simple properties (select, multi-select, status, number, date) to shrink the working set before complex logic runs.
5. Hide unnecessary properties in each view.
6. Delete unused pages, or filter out old ones with `Created time`.

Structural limits are tabulated in §3.8. Two additional, less obvious ones:

- Property-access rules slow loading, especially in views that sort/filter/group by a restricted property.
- Many dashboard widgets or large unfiltered widgets slow dashboards; the documented cap is 12 widgets (4 per row).

**Acceptance checks (proposed tests)**

- [ ] A view that filters on a simple select property loads measurably faster than the same view filtering on a formula (relative, not absolute, threshold).
- [ ] Hiding properties reduces payload size for that view.
- [ ] Exceeding any limit in §3.8 produces a specific, actionable error rather than a silent failure.
- [ ] A linked-view page holding several source databases keeps only the active view subscribed.

---

## 11. API surface for this area

**[SV]** Base URL `https://api.notion.com`, `Authorization: Bearer` + `Notion-Version` headers, JSON bodies, snake_case property names, ISO 8601 dates, IDs with or without dashes, `null` clears a URL property.

**Objects**

| Object        | Key fields                                                                                                                                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `database`    | `id`, `data_sources[] {id,name}`, `title`, `description`, `icon`, `cover`, `parent`, `url`, `in_trash`, `is_inline`, `database_type`, `show_data_source_title`, `public_url`, created/last-edited metadata |
| `data_source` | `id`, `properties{name→schema}`, `parent{database_id}`, `database_parent`, `title`, `icon`, `in_trash`, `sync_metadata`                                                                                    |
| `view`        | `id`, `parent{database_id}`, `data_source_id                                                                                                                                                               | null`, `name`, `type`, `filter`, `sorts`, `configuration`, `url`, `dashboard_view_id` |
| `page`        | `id`, `parent{data_source_id, database_id}`, `properties{name→value}`, plus page content as blocks                                                                                                         |

**Endpoints (from the documentation index)**

- Databases: create, retrieve, update, list.
- Data sources: create, retrieve, update, update properties (add/rename/remove/change schema), query.
- Views: create, retrieve, update, delete, list, create view query, get view query results, delete view query.
- Templates: list data source templates; create pages from templates.
- Pages: create (in a data source), retrieve, move, update, trash, retrieve/update as markdown.
- Legacy aliases still documented: post database query, filter/sort database entries, update property schema (through 2022-06-28).

**Version-sensitive facts [DC]**

- 2025-09-03: data source object introduced; `properties` moved off the database.
- 2026-03-11: `archived` removed from requests and responses in favor of `in_trash`.
- Current API responses for a database no longer include a `properties` schema; read the schema from the data source.

**Query semantics**

- `filter` conditions must match the property type; compound `and`/`or` supported; no filter returns non-archived pages.
- `sorts` is an array; first entry wins; sort by `property` or by `timestamp` (`created_time`, `last_edited_time`).
- `result_type: "page"` restricts a query to pages; otherwise inspect `object` per result (wiki queries can return child data sources).
- Pagination by `next_cursor` → `start_cursor`.

**Data-model hints (proposal)**

- Model the database/data-source split even in a single-tenant local store: it is what makes multi-source databases, linked sources and per-source schemas possible without special cases.
- Give views stable IDs and store their `configuration` as a typed blob discriminated by `type`; never derive view state from the data.
- Keep `public_url` separate from the internal `url` so publishing state is observable.

**Acceptance checks (proposed tests)**

- [ ] Creating a database returns one data source with a title property.
- [ ] Querying a data source with a filter whose condition does not match the property type returns a validation error naming the property.
- [ ] Sorting by `created_time` works even when the schema has no Created time property.
- [ ] Updating a data source schema renames a property without orphaning page values.
- [ ] A view's `data_source_id` is null exactly for dashboard views.
- [ ] Pagination returns every row exactly once across pages.

---

## 12. Inferred design ideas (proposal, not Notion behavior)

All items in this section are **[INF]**. They are candidate design directions for the Learning Hub derived from the structures above; none is a claim about Notion, and none is a claim about any implementation.

1. **Separate container from schema.** A "collection" node that owns views and access, plus one or more "source" nodes that own schema and rows. This is the single highest-leverage structural idea in this chunk: it makes multi-source collections, linked sources and local-view/global-data semantics fall out of the data model instead of being patched into the UI.
2. **Views as first-class, addressable objects.** Give each view a stable ID, a type, a serialized configuration, and a shareable link. Then "copy link to view", "save as view in", dashboard widgets and per-user display preferences all become the same primitive.
3. **Two-layer view settings.** Persist a shared default per view and an optional per-user override, with an explicit `Save for everyone` action. Without the two layers, "local vs shared filter" cannot be modeled honestly.
4. **Access resolution that widens, never narrows.** Effective property access = the widest matching grant, with container-level full access always winning. Enforce in the query layer so hidden values cannot leak through sort order, filters, aggregates or exports.
5. **Restricted properties must fail closed for agents.** If a human cannot read a column, an agent acting for them must read "absent", not "empty". That distinction is what prevents silent wrong answers.
6. **Computed-value budget.** Treat formula and rollup evaluation as a cost with a visible budget: cap reference-chain depth, warn before a view sorts on a computed column, and keep computed values out of the 2.5 MB page-property budget (as Notion does).
7. **Explicit hard limits with specific errors.** 500 properties, 250k rows, 2.5 MB per page's property payload, 1.5 MB schema, 200 chart groups, 12 dashboard widgets, 3 filter nesting levels, 20 restricted properties. Each needs its own error string and a documented escape hatch.
8. **Automation honesty.** Document that the change-detection window is coarse (about three seconds), that automations cannot chain, and that a paused automation stays paused until re-enabled. Silent no-ops are the failure mode to design against.
9. **Forms as a write-only view.** A form is a view type with its own sharing surface, not a separate object; responses land in a normal table view. This keeps one source of truth for the data and one place to analyze it.
10. **Snapshot vs live sharing.** Property access, dashboards and view sharing all assume a live, permission-aware read. Any offline or cached mode needs an explicit staleness rule per surface, or hidden data can surface in a cache.

---

## 13. Unknowns

- **[UNK-1]** Whether `Can edit` or `Full access` governs moving a data source between databases. The same help page states both. Verify before encoding a rule.
- **[UNK-2]** Whether duplicating a property copies its page values or only its configuration.
- **[UNK-3]** Whether hidden properties remain usable in filters and sorts in every view type (confirmed in table, unverified elsewhere).
- **[UNK-4]** Whether grouping by relation and formula properties is supported; the board FAQ says no, the general grouping documentation implies yes.
- **[UNK-5]** Exact evaluation order and short-circuit rules for formulas, and the full function catalog. The help page enumerates examples, not the complete list; the full reference was not fetched for this chunk.
- **[UNK-6]** The precise semantics of `Feed` view (appears in the conditional-color list, not in the view-type tables I read).
- **[UNK-7]** How property access interacts with exports, API reads by connections, and search results. The help page covers UI views only.
- **[UNK-8]** Whether the 1,000-item ordering quirk (new pages appearing mid-collection) also affects API query ordering.
- **[UNK-9]** Map view behavior beyond "requires a Place property"; no dedicated help page was fetched.
- **[UNK-10]** Whether dashboard global filters are persisted per user or per view; the page describes behavior, not storage.

---

## 14. Sources (observed 2026-11-29)

Notion Help:

- `https://www.notion.com/help/what-is-a-database`
- `https://www.notion.com/help/intro-to-databases`
- `https://www.notion.com/help/create-a-database`
- `https://www.notion.com/help/customize-your-database`
- `https://www.notion.com/help/data-sources-and-linked-databases`
- `https://www.notion.com/help/views-filters-and-sorts`
- `https://www.notion.com/help/database-properties`
- `https://www.notion.com/help/database-property-access`
- `https://www.notion.com/help/tables`
- `https://www.notion.com/help/boards`
- `https://www.notion.com/help/calendars`
- `https://www.notion.com/help/timelines`
- `https://www.notion.com/help/charts`
- `https://www.notion.com/help/forms`
- `https://www.notion.com/help/dashboards`
- `https://www.notion.com/help/database-automations`
- `https://www.notion.com/help/database-buttons`
- `https://www.notion.com/help/buttons`
- `https://www.notion.com/help/database-templates`
- `https://www.notion.com/help/relations-and-rollups`
- `https://www.notion.com/help/formulas`
- `https://www.notion.com/help/optimize-database-load-times-and-performance`
- `https://www.notion.com/help/understanding-block-usage`
- `https://www.notion.com/help/sitemap.xml` (slug discovery)

Notion developer docs:

- `https://developers.notion.com/llms.txt` (documentation index)
- `https://developers.notion.com/reference/intro`
- `https://developers.notion.com/reference/database`
- `https://developers.notion.com/reference/data-source`
- `https://developers.notion.com/reference/property-object`
- `https://developers.notion.com/reference/view`
- `https://developers.notion.com/reference/sort-data-source-entries`
- `https://developers.notion.com/reference/filter-data-source-entries`
- `https://developers.notion.com/reference/page-property-values`
- `https://developers.notion.com/guides/data-apis/working-with-databases`
- `https://developers.notion.com/guides/data-apis/working-with-views`

Inaccessible or unverified during this pass:

- `https://www.notion.com/help/databases` — crawl returned `CRAWL_NOT_FOUND`.
- `https://www.notion.com/help/templates` — `CRAWL_NOT_FOUND` (templates are covered in chunk 3 via other slugs).
- `https://www.notion.com/help/views-filters-sorts` (old slug) — `CRAWL_NOT_FOUND`; the live slug is `views-filters-and-sorts`.
- `https://www.notion.com/help/databases-faqs`, `https://www.notion.com/help/import-export` — `CRAWL_NOT_FOUND`; no FAQ or export page was read for this chunk.
