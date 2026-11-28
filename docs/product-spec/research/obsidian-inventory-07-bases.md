# Obsidian Bases — docs-only research chunk

Area: Obsidian → Bases (second chunk in the Obsidian series; Properties was chunk 1). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the fetch/search call on 2026-11-29 ~00:45–00:46 EET; not estimated.

| #   | URL                                                                                                                   | Status                                                                                                                                                    | Measured time                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| B1  | https://help.obsidian.md/bases                                                                                        | Fetched (Introduction to Bases)                                                                                                                           | 907 ms wall clock, one 5-URL batch call (B1–B4 + failed guess) |
| B2  | https://help.obsidian.md/bases/syntax                                                                                 | Fetched (Bases syntax)                                                                                                                                    | same batch as B1                                               |
| B3  | https://help.obsidian.md/bases/functions                                                                              | Fetched (Functions)                                                                                                                                       | same batch as B1                                               |
| B4  | https://help.obsidian.md/bases/views                                                                                  | Fetched (Views)                                                                                                                                           | same batch as B1                                               |
| B5  | https://help.obsidian.md/bases/create-base                                                                            | Fetched (Create a base)                                                                                                                                   | 797 ms wall clock, one 5-URL batch call (B5–B9)                |
| B6  | https://help.obsidian.md/formulas                                                                                     | Fetched (Formulas)                                                                                                                                        | same batch as B5                                               |
| B7  | https://help.obsidian.md/bases/views/table                                                                            | Fetched (Table view)                                                                                                                                      | same batch as B5                                               |
| B8  | https://help.obsidian.md/bases/views/kanban                                                                           | Fetched (Kanban view)                                                                                                                                     | same batch as B5                                               |
| B9  | https://help.obsidian.md/bases/views/map                                                                              | Fetched (Map view)                                                                                                                                        | same batch as B5                                               |
| B10 | https://help.obsidian.md/bases/views/cards                                                                            | Fetched (Cards view)                                                                                                                                      | 730 ms wall clock, two-URL call with failed list-view fetch    |
| —   | https://help.obsidian.md/plugins/bases                                                                                | INACCESSIBLE: CRAWL_NOT_FOUND                                                                                                                             | part of B1 batch                                               |
| —   | https://help.obsidian.md/bases/create-a-base, /bases/formulas, /bases/table-view, /bases/kanban-view, /bases/map-view | INACCESSIBLE: CRAWL_NOT_FOUND (wrong path guesses; correct paths are B5–B9)                                                                               | 871 ms wall clock for the failed 5-URL probe                   |
| —   | https://help.obsidian.md/bases/views/list                                                                             | INACCESSIBLE: CRAWL_EMPTY_CONTENT on two attempts (730 ms batch and 171 ms solo retry). List view is covered here only by the one-line description in B4. | see left                                                       |
| —   | URL resolution assist: two `web_search` calls limited to help.obsidian.md                                             | succeeded                                                                                                                                                 | 264 ms and 316 ms                                              |

## 2. What Bases is [V B1]

- Bases is a core plugin that creates database-like views of notes: view, edit, sort, and filter files and their properties. [V B1]
- Each base can have several views with different layouts (table, cards, etc.). In table view each row is a file and each column a property of that file. [V B1]
- All data is stored in local Markdown files and their properties; the views are described by the Bases syntax, saved as a `.base` file or embedded in code blocks inside Markdown files. [V B1]

## 3. Creating and embedding [V B5]

- Create via Command palette: "Bases: Create new base" (same folder as active file) or "Bases: Insert new base" (creates and embeds in current file); or File explorer: right-click a folder → "New base". [V B5]
- Embed a base file in any other file with `![[File.base]]`; embed a specific default view with `![[File.base#View]]`. [V B5, B4]
- Embed inline as a `base` fenced code block containing Bases syntax (example shows a `filters:` + `views:` YAML block). [V B5]
- For embeds, the first view in the list is used by default; view order is changed by dragging in the view menu. [V B4]

## 4. Views

### 4.1 Toolbar and view management [V B4]

- Toolbar: View menu (create/edit/switch views), Results (limit, copy, export), Sort, Group, Filter, Properties (choose displayed properties and create formulas), Search (search items using displayed properties), New (create a file in the current view). On phones, Results/Sort/Group/Properties sit inside a Display menu. [V B4]
- Add a view via the view-name menu ("Add view") or Command palette "Bases: Add view"; the first view loads by default; drag view icons to reorder. Edit view settings via the arrow next to a view name or right-click the view name. [V B4]

### 4.2 Layouts and app versions [D B4]

| Layout                                             | What it shows                                        | App version (as documented) |
| -------------------------------------------------- | ---------------------------------------------------- | --------------------------- |
| Table                                              | files as rows, columns from properties               | 1.9                         |
| Cards                                              | grid of cards, gallery-like with images              | 1.9                         |
| List                                               | files as bulleted or numbered list                   | 1.10                        |
| Kanban                                             | cards in columns by a grouped property               | 1.14                        |
| Map                                                | pins on an interactive map; requires the Maps plugin | 1.10                        |
| Community plugins can add more layouts. [V B1, B4] |

### 4.3 Table view [V B7]

- Settings include row height: short, medium, tall, extra tall. [V B7]
- Summaries per column, tied to the view (not the base): right-click column header → "Summarize…"; built-ins by type — all types: Empty/Filled/Unique; numbers: Average, Max, Median, Min, Range, Stddev, Sum; dates: Earliest, Latest, Range; checkbox: Checked, Unchecked. Custom summaries are formulas over the column's `values` list (e.g. `values.reduce(...)`). Grouped results show each group's summary at the top of the group; summary bar hides when all summaries are removed. [V B7]
- Shortcuts include cell selection (Shift-click), copy/paste cells, undo/redo property changes, `Ctrl+A` select all in group, `Ctrl+Space` select column, `Shift+Space` select row, `Enter` toggles checkbox or opens formula editor, Home/End, PageUp/PageDown, `Esc`, `Backspace` clears cells, Tab/Shift-Tab navigation. [V B7]

### 4.4 Cards view [V B10]

- Settings: card size, image property, image fit, image aspect ratio. Cover image property can be: a link to a local attachment, an external URL, or a hex color code. Image fit: Cover (crops) or Contain (no crop); default aspect ratio 1:1. [V B10]

### 4.5 Kanban view [V B8]

- Requires Obsidian 1.14+. [D B8]
- Columns are values of the grouped property; files without a value appear in a "None" column. [V B8]
- Dragging a card to another column updates the grouped property in that note; only Markdown notes can be moved — except when grouping by `file.folder`, where moving a card moves the file to that folder. [V B8]
- Plus icon in a column heading (or New at the bottom) creates a note with that column's value. Drag column headings to reorder; restore automatic order via Group menu. Properties menu chooses card fields; the first property is the card title. [V B8]
- Restriction: if you group by a formula or a file property other than `file.folder`, you cannot move cards or columns or create notes from columns (group order/visibility still manageable). [V B8]
- Settings: column width, image property/fit/aspect ratio, same image semantics as Cards. [V B8]

### 4.6 Map view [V B9]

- Requires Obsidian 1.10 and the separate official Maps community plugin. [D B9]
- Marker coordinates come from a property containing latitude and longitude, accepted as a text property `"lat, lng"` or a two-item list; separate `latitude`/`longitude` properties can be combined with a formula `[latitude, longitude]`. Coordinates can be copied by right-clicking the map. [V B9]
- Marker icon property uses Lucide icon names; color accepts RGB, HEX, or CSS variables; both can be set dynamically via formula (example: `list(type)[0].asFile().properties.icon`). [V B9]
- Settings: embedded height, center coordinates, zoom constraints, marker coordinates/color/icon, background; map tiles: raster and vector tiles supported, "accepts most tile URLs" (sentence truncated in fetch). [V B9]

## 5. Filters [V B4, B2]

- A base without filters shows all files in the vault; there is no `from`/`source` clause like SQL or Dataview. [V B2]
- Filter UI components: property (note or file property), operator (depends on property type), value (may include math and functions). [V B4]
- Conjunctions: "All the following are true" = and; "Any of the following are true" = or; "None of the following are true" = not; filter groups nest conjunctions. An advanced editor (code button) exposes the raw syntax for functions the point-and-click UI can't express. [V B4]
- Filters exist at global level (apply to all views) and view level; for a given view they are concatenated with AND. A filters section is a single filter statement string or a recursive object with `and`/`or`/`not` keys holding heterogeneous lists of statements or objects. A statement is a line evaluating truthy/falsey: a basic comparison with arithmetic operators, or a function. Filter and formula syntax/functions are the same. [V B2]

## 6. Sort, group, limit, export [V B4]

- Sort by one or more properties (including formulas), each ascending/descending, drag to set priority; ordering labels depend on type (alphabetical for text, smallest-largest for number, old-new for date). [V B4]
- Group by one property per view; group order automatic or Manual (show/hide per group, drag to reorder, "Add group" creates an empty group without creating a note or changing notes). [V B4, B2]
- In table, cards, and list layouts, clicking a group heading collapses/expands it without changing properties. [V B4]
- Results menu: limit number of results; Copy to clipboard (paste into Markdown or spreadsheet apps); Export CSV of the current view. [V B4]
- In syntax, `groupOrder` lists which group values show and in what order; an empty list hides all groups; removing `groupOrder` shows all groups per `groupBy`; `null` includes files with no value. [V B2]

## 7. Bases syntax (`.base` files) [V B2]

- A base is saved as a `.base` file; typically edited in the app UI but editable manually and embeddable in a code block; must be valid YAML conforming to the documented schema. Top-level sections: `filters`, `formulas`, `properties`, `summaries`, `views`. [V B2]
- `formulas`: name → expression string; usable across all views. Formula properties support arithmetic and built-in functions; "in the future, plugins will be able to add functions". [V B2]
- Property references: note properties (`note.price` or bare `price`), file properties (`file.size`, `file.ext`), formula properties (`formula.formatted_price`). Formulas may use other formulas if there's no circular reference. Formulas are stored as strings in YAML; output type is determined by underlying data and function return values. Text literals need nested quotes. [V B2]
- `properties`: per-property config (e.g. `displayName`); usage is up to each view (table uses it for column headers); display names are not used in filters or formulas. [V B2]
- `summaries` (base level): custom summary formulas; the `values` keyword is the list of the property's values across every note in the result set; must return a single value. Default summary formulas: Average, Min, Max, Sum, Range, Median, Stddev (Number); Earliest, Latest, Range (Date); Checked, Unchecked (Boolean); Empty, Filled, Unique (Any). [V B2]
- `views`: list of views; per-view keys include `type`, `name`, `limit`, `groupBy` (property + direction), `groupOrder`, `filters`, `order`, `summaries`. Views can carry extra state keys; plugin authors are warned not to reuse keys used by the core Bases plugin; a future API will let views read/write these values. [V B2]
- Three property kinds: note properties (frontmatter, Markdown only), file properties (all file types incl. attachments), formula properties (defined in the `.base` file). [V B2]
- Documented file properties: `file.backlinks` (List; flagged "performance heavy", prefer `file.links`, does not auto-refresh on vault change), `file.ctime`, `file.embeds`, `file.ext`, `file.file`, `file.folder`, `file.links` (incl. frontmatter), `file.mtime`, `file.name`, `file.path`, `file.properties` (does not auto-refresh), `file.size`, `file.tags` (content + frontmatter). [V B2]
- `this` context: in the main content area `this` is the base file itself; embedded, it's the embedding file (note or Canvas); in a sidebar, it's the active file — enabling queries like `file.hasLink(this.file)` to replicate the backlinks pane. [V B2]
- Operators: arithmetic `+ - * / % ()`; comparison `== != > < >= <=` (equality works on any value kind); boolean `! && ||`. Date arithmetic: `+`/`-` with duration strings; units y/year(s), M/month(s), d/day(s), w/week(s), h/hour(s), m/minute(s), s/second(s); examples include `file.mtime > now() - "1 week"` and `date("2024-12-01") + "1M" + "4h" + "3m"` → `2025-01-01 04:03:00`; subtracting two dates yields a duration. [V B2]
- Types: strings (quoted), numbers (bare digits), booleans (`true`/`false`), dates (via `date()`, `today()`, `now()`; fields and functions available), lists (0-based index access), objects (dot or bracket access). Wikilinks in frontmatter are auto-recognized as Link objects and render clickable; `link()` constructs links/URLs; links compare equal if they resolve to the same file, and can be compared to files (`author == this`) and checked with `contains`. URLs in frontmatter are auto-recognized as URL objects. [V B2]

## 8. Formulas page specifics [V B6]

- Create via toolbar Properties → "Add formula"; editor autocompletes function/property names and shows a green checkmark when valid; formula properties are then usable in views, filters, sorts like any property. [V B6]
- Linked-note lookups: turn a link into a file with `asFile()` then read `.properties`, e.g. `project.asFile().properties.status`; wrap possibly-single values in `list()` first. Rollups: `tasks.map(value.asFile().properties.hours).reduce(acc + value, 0)`; counting with `filter(...).length`; dedupe with `.unique()`. [V B6]
- Reverse rollups use `file.backlinks`, with the documented warning that `file.backlinks` is slow in large vaults — store links in the note itself when possible. [V B6]
- Documented caveat: lookups/rollups update when the note in the row changes; editing only a linked note may not update the base until it is reopened. [V B6]
- Circular references (direct or indirect) are disallowed. [V B6]

## 9. Functions (B3) — JavaScript behavior; MDN is the reference [V B3]

- Global: `escapeHTML`, `date`, `duration` (needed for arithmetic on durations; duration must be on the left of a scalar op), `file`, `html`, `if` (falseResult defaults to null), `image`, `icon` (Lucide names), `link` (returns Link or URL), `list` (wraps non-lists), `max`, `min`, `now`, `number` (dates → ms since epoch, booleans → 1/0), `today` (midnight), `random` (0–1, refreshes on view load). [V B3]
- Any: `isTruthy`, `isType`, `toString`. [V B3]
- Date: fields year/month(1–12)/day/hour(0–23)/minute/second/millisecond; `date()` strips time; `format()` uses Moment.js format strings; `time()`; `relative()` (e.g. "3 days ago"); `isEmpty()` returns false. [V B3]
- String: `length` field; `contains`, `containsAll`, `containsAny`, `endsWith`, `startsWith`, `isEmpty`, `lower`, `replace` (string or Regexp, `$1` capture groups, `g` flag semantics), `repeat`, `reverse`, `slice`, `split` (optional limit), `title`, `trim`. [V B3]
- Number: `abs`, `ceil`, `floor`, `isEmpty`, `round(digits?)`, `toFixed(precision)`. [V B3]
- List: `length` field; `contains`, `containsAll`, `containsAny`, `filter`, `flat`, `isEmpty`, `join`, `map`, `reduce` (acc/value/index), `reverse` (in place), `slice`, `sort`, `unique`. [V B3]
- Link: `asFile()`, `linksTo(file)`. URL: uses String functions, not Link functions. [V B3]
- File: fields name/basename/path/folder/ext/size/properties/tags/links/ctime/mtime; `asLink(display?)`, `hasLink`, `hasProperty`, `hasTag` (includes nested tags), `inFolder` (includes sub-folders). [V B3]
- Object: `isEmpty`, `keys`, `values`. Regular expression: `matches`. [V B3]

## 10. Overlap notes

- Properties chunk: Bases consumes the same frontmatter properties and the same vault-wide type-per-name rule; this chunk adds only the bases-side reference rules (`note.`/`file.`/`formula.` prefixes). [V B2]
- Links chunk: link resolution/equality here is only what Bases documents for filters/formulas; general wikilink semantics stay with the links chunk. [V B2]
- Canvas chunk: the only canvas tie is that `this` points to the embedding file "the note or Canvas that contains the base". [V B2]
- Plugins chunk: Bases and the Maps plugin are plugins; this chunk covers their documented user-facing behavior only. Community plugins can add layouts and (documented as future) functions. [V B1, B4, B2]
- Sync chunk: nothing about sync of `.base` files is stated on these pages. [U]
- Notion chunk 1: Notion automations were covered there; the analogous Obsidian surface here is formulas/summaries/views, all described above from Obsidian docs only. AppFlowy inventory: grid/board/grouping concepts overlap conceptually, no cross-product claim made. [I]

## 11. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): a "view definition" document (YAML-serializable) holding filters, formulas, per-property display config, summaries, and an ordered list of typed views, separate from the note data itself. [I]
- Data model hint (proposal): three property scopes — note metadata, file/system metadata (name, path, size, ctime, mtime), and computed formula properties — resolved by prefix. [I]
- Data model hint (proposal): a recursive boolean filter tree (`and`/`or`/`not` nodes with leaf statements) applied globally and per view with AND concatenation. [I]
- Data model hint (proposal): formula expressions with a typed value system (string, number, boolean, date, duration, list, object, link) and JS-like semantics; forbid circular references; recompute on row-note change. [I]
- Data model hint (proposal): summary aggregations over the result-set `values` list, bound to a view rather than the dataset. [I]
- Data model hint (proposal): view types as a registry (table, cards, list, kanban, map) so plugins can add layouts. [I]

## 12. Proposed acceptance checks (proposed tests only)

- [ ] A view with no filters returns every item in the vault-equivalent dataset.
- [ ] Global and view-level filters combine with AND.
- [ ] A formula referencing another formula evaluates; a circular reference is rejected.
- [ ] A number summary (e.g. Sum) computes over the visible result set only.
- [ ] Dragging a kanban card updates the grouped property on the underlying note; grouping by a formula disables card moves.
- [ ] Exporting a view produces a CSV of the current (filtered/sorted/limited) results.
- [ ] An embedded view block renders the named default view.
- [ ] A date filter like "modified within the last week" evaluates against the current time.

## 13. Unknown / not covered

- List view page was inaccessible twice; only the B4 one-liner is verified. [U]
- Whether `.base` file watch/sync behavior, performance limits, or an official public API exist is not stated on these pages (the syntax page only says an API is planned). [U]
- The Map view tiles sentence was truncated in the fetch; exact tile-URL support beyond "raster and vector… most tile URLs" is unverified. [U]
