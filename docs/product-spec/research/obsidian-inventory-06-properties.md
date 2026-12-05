# Obsidian Properties — docs-only research chunk

Area: Obsidian → Properties. Order per assignment: Properties (this chunk), then Bases, Search, Daily notes, Publish.

Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

| #   | URL                                                        | Status                                                                             | Fetch time (measured)                                                                                  |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| S1  | https://help.obsidian.md/properties                        | Fetched, full page body                                                            | 198 ms wall clock (`date +%s%3N` before/after `web_fetch`), 2026-11-29 ~00:45:14 EET; body 9,613 bytes |
| S2  | https://help.obsidian.md/Editing+and+formatting/Properties | Resolves to the same "Properties - Obsidian Help" page as S1 (metadata probe only) | 875 ms wall clock for a two-URL metadata probe (S1+S2), 2026-11-29 ~00:45:13 EET                       |
| S3  | https://help.obsidian.md/plugins/properties                | Fetched, full page body ("Properties view - Obsidian Help")                        | 810 ms wall clock for a two-URL fetch (failed S4 + S3), 2026-11-29 ~00:45:16 EET                       |
| S4  | https://help.obsidian.md/plugins/properties-view           | INACCESSIBLE: fetch failed, CRAWL_NOT_FOUND. The working URL for that page is S3.  | same call as S3                                                                                        |

All measured with the shell `date` command around the fetch call; not estimated.

## 2. What Obsidian documents

### 2.1 What properties are

- Properties organize information about a note; they contain structured data such as text, links, dates, checkboxes, and numbers. [V S1]
- Community plugins can do useful things with properties' structured data. [V S1]

### 2.2 Ways to add a property [V S1]

- "Add file property" via the Command palette.
- `Cmd/Ctrl+;` hotkey.
- "Add file property" from the More options menu (three-dots icon or right-clicking the tab).
- Typing `---` at the very beginning of a file.
- After adding, a row appears at the top of the file with two inputs: property name and property value. [V S1]
- Default property names offered: `tags`, `cssclasses`, `aliases`. [V S1]

### 2.3 Property types [V S1]

Obsidian supports exactly these types per the docs: Text, List, Number, Checkbox, Date, Date & time, Tags.

- Changing type: click the type icon next to the property name; types can also be managed via the Properties view core plugin. [V S1]
- Once a type is assigned to a property NAME, all properties with that name across the whole vault share that type. [V S1]

Per-type rules documented in S1:

- Text: single line; Markdown is NOT rendered in text properties; hashtags do not create tags; may contain URLs and internal links in `[[Link]]` syntax, and internal links must be surrounded with quotes (auto-added on manual entry, but "be careful" with templating plugins). [V S1]
- List: multiple values, each on its own line with hyphen + space in YAML; values can be text, numbers, internal links (links quoted). [V S1]
- Number: must be a literal number, not an expression; integers and decimals allowed. [V S1]
- Checkbox: `true` or `false`; displays as a checkbox in Live Preview; docs show a blank value as "Indeterminate value; often treated as false". [V S1]
- Date: stored as `YYYY-MM-DD` (example `2020-08-21`); the date picker follows the OS default date/time format, changeable in system preferences (docs give Windows and macOS paths). With the Daily notes plugin enabled, the `date` property additionally functions as an internal link to the corresponding daily note. [V S1]
- Date & time: stored as ISO-like `2020-08-21T10:30:00`; picker also follows OS format. [V S1]
- Tags: a special type used exclusively by the `tags` property; cannot be assigned to other properties; formatted as a YAML list. [V S1]

### 2.4 Storage format [V S1]

- Stored in YAML frontmatter delimited by `---` at the top of the file. [V S1]
- Name separated from value by colon + space; each name must be unique within a note (e.g., not more than one `tags`); order of pairs does not matter. [V S1]
- JSON is also accepted inside the frontmatter block; the JSON block is read, interpreted, and SAVED as YAML. [V S1]

### 2.5 Default, Publish, and deprecated properties

- Default properties: `tags` (List), `aliases` (List), `cssclasses` (List, for styling individual notes with CSS snippets). [V S1]
- Publish-related default properties: `publish`, `permalink`, `description`, `image`, `cover` (details belong to the Publish chunk). [V S1]
- Deprecated in Obsidian 1.4, with default-property support dropped in Obsidian 1.9: `tag` → `tags`, `alias` → `aliases`, `cssclass` → `cssclasses`. [D S1] The docs recommend the "Format converter" to migrate a vault en masse. [V S1]

### 2.6 Display modes [V S1]

Settings → Editor → "Properties in document": Visible (default; shown at top of note), Hidden (still visible in the sidebar via Properties view), Source (plain text YAML).

### 2.7 Templates interaction [V S1]

- Properties can be added to templates; inserting a template into the active note adds all of the template's properties, and Obsidian MERGES template properties with properties already in the note. [V S1]

### 2.8 Properties view core plugin [V S3]

- Adds two sidebar views: "File properties" (properties of the active note) and "All properties" (all properties in the vault with their type). [V S3]
- All properties view: sort by name or by frequency (total uses in vault); clicking a property opens Search view with property search syntax pre-filled; right-click a property to rename it globally. [V S3]
- Renaming a property is also documented from the Properties page as right-click in the All properties view. [V S1]

### 2.9 Search integration

- Properties have their own search syntax usable alongside other search terms and operators; the syntax itself is documented on the Search page (deferred to the Search chunk in this series). [V S1]

### 2.10 Hotkeys [V S1]

Documented key tables include: add property `Cmd+;`; navigation between properties (arrows/Tab, `Alt+Down` to jump to editor); selection (`Shift+arrows`, `Cmd+A`); editing (left/right arrows to edit name/value, `Escape` to focus property, `Cmd+Backspace` delete, undo/redo); and a Vim table (`j/k/h/l`, `A`, `i`, `o`). [V S1]

### 2.11 Documented limitations [V S1]

- Nested properties: not supported; docs recommend Source mode to view them.
- Bulk-editing properties beyond the Properties view: not supported; docs recommend external tools (VSCode, scripts, community plugins).
- Markdown in properties: "intentional limitation" — properties are meant for small, atomic, human- and machine-readable bits of information.

## 3. Overlap notes (vs. already delivered chunks)

- Links: internal-link quoting inside text/list properties is new detail not covered by the links chunk; the links chunk owns general `[[Link]]` semantics. [V S1]
- Graph/canvas/sync: no overlap — the Properties page does not describe graph, canvas, or sync behavior for properties. [V S1, absence]
- Plugins chunk: Properties view is a core plugin; this chunk covers only its two documented sidebar views and rename action. [V S3]
- Notion chunk 1 (automations) / AppFlowy inventory: Obsidian's property-types list overlaps conceptually with Notion/AppFlowy property/field types, but this chunk reports only what the Obsidian docs state; no cross-product claim is made here. [I]

## 4. Proposed Learning Hub design (proposal — NOT Obsidian documentation)

The following are design hints for Learning Hub only; each is a proposal, not a documented Obsidian behavior.

- Data model hint (proposal): a per-note key/value metadata table with a vault-wide per-key type registry, mirroring the documented "one type per property name across the vault" rule. [I]
- Data model hint (proposal): a fixed enum of value types (text, list, number, boolean, date, datetime) with literal-number validation. [I]
- Data model hint (proposal): frontmatter-style serialization at the top of the note body, names unique per note, order-insensitive. [I]
- Data model hint (proposal): template-insert merge semantics for metadata. [I]
- Data model hint (proposal): global rename of a metadata key across all notes as a first-class operation. [I]

## 5. Proposed acceptance checks (proposed tests only)

- [ ] Setting a metadata key's type on one note applies to that key on all notes.
- [ ] A number-typed key rejects a non-literal input such as an expression.
- [ ] Duplicate key names in one note are rejected or merged deterministically.
- [ ] Inserting a template merges its metadata with existing note metadata without dropping either side.
- [ ] Renaming a key updates all notes that use it.
- [ ] A date-typed value can link to the matching daily note when a daily-notes feature is enabled.

## 6. Inaccessible / not verified

- S4 URL variant returned CRAWL_NOT_FOUND; content verified via S3 instead.
- Anything beyond what S1/S3 state (e.g., internal index schema, whether properties are queryable offline) is not documented on these pages. [U]
