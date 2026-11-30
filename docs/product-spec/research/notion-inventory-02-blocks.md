# Notion research — Chunk 2: Blocks, page content, rich text, content API

Docs-only feature research for the Learning Hub feature spec. No repo, branch or PR touched. No Notion source code copied.

**Sources observed:** 2026-11-29. **Primary sources:** Notion Help and the Notion developer docs; exact URLs in §14.
**Tags:** **[SV]** source-verified, **[DC]** dated claim (version, plan or date anchor), **[INF]** inferred design idea (proposal only), **[UNK]** unknown (listed in §13).
**Checkboxes** are proposed acceptance tests derived from documented behavior. None was executed against Notion.

### Overlap notes with chunk 1 and with an AppFlowy inventory

- Chunk 1 owns databases, properties, views, relations, formulas, automations, forms, dashboards. This chunk owns the page body: block model, block types, nesting, rich text, links/backlinks, content lifecycle, and the content API. Where a block type is database-adjacent (`child_database`, `child_page`), only the block-level behavior is covered here.
- Generic rich-text editors cover bold/italic/lists; the Notion-specific parts here are the uniform block model, `Turn into` conversion, synced blocks, the column list/column pair, the tab block's paragraph-as-label convention, and the block-level API contract.

---

## 1. Area map

```
Page content
├── Block model
│   ├── Everything is a block (page = stack of blocks; page is itself a block)
│   ├── Block object fields (id, parent, type, has_children, in_trash, created/last-edited)
│   ├── Type enum (~40 documented types) + `unsupported` passthrough
│   └── Turn into (any block to any other), drag reorder
├── Nesting
│   ├── Types that accept children
│   ├── Read: has_children + recursive retrieve
│   ├── Write: two levels per request
│   └── Column list / column, tab, synced block special cases
├── Rich text
│   ├── Annotations (bold, italic, strike, underline, code, color)
│   ├── Links, mentions, equations
│   └── Per-object character limits
├── Structural blocks
│   ├── Headings (h1-h3 in help, h1-h4 in API) and toggle headings
│   ├── Table of contents (block + page-level)
│   ├── Dividers, breadcrumb, callout, quote
│   └── Simple tables (merge/unmerge, convert to database)
├── Content blocks
│   ├── Lists (bulleted, numbered), to-do, toggle
│   ├── Code (language, wrap, caption, copy)
│   ├── Media (image, video, audio, file, PDF), embeds, bookmarks, link previews
│   ├── Child page, child database
│   └── Synced block, template block (deprecated creation), tab, meeting notes/transcription
├── Links & references
│   ├── @mention, [[ and + inline commands, /link block
│   ├── Block anchor links
│   ├── Backlinks (automatic, permission-aware, private labels)
│   └── Link mentions / previews for web URLs
├── Lifecycle
│   ├── Delete block, move to trash (30 + 30 days)
│   ├── Archive (Business/Enterprise beta)
│   ├── Version history (recording cadence, retention by plan, restore semantics)
│   └── Duplicate
└── Content API
    ├── Retrieve block children (pagination 100)
    ├── Append block children (100 elements, 500 KB, 2 levels)
    ├── Update / delete block
    ├── Markdown read/write (v1/v2, 5,000-block cap, truncation)
    └── Workspace block limits (Free plan) and their API error shape
```

---

## 2. The block model

### 2.1 Everything is a block

**[SV]** "Every piece of content you add is counted as a new block." A page is a stack of blocks. A page is itself a block (the API treats the page ID as a block ID when listing children). Any block can be converted to another type with `⋮⋮ → Turn into`, and any block can be dragged with `⋮⋮` to reorder.

**Behavior / UX**

- A new page starts with one empty text (paragraph) block.
- The `/` menu (or `+` in the left margin, or the mobile `+` above the keyboard) is the universal insert surface.
- `Turn into` is lossless where the target type can represent the content (e.g. paragraph → heading keeps text); where it cannot, the content is preserved as plain text — **[UNK-11]** for exact conversion matrix.

**Testable detail**

- Block identity is stable across reorder and type change (the block ID persists; content and metadata update).
- Every block carries created/last-edited metadata and a creator/editor.

**Data-model hint (proposal)**

```
block { id, parent{page|block|database|data_source}, type,
        <type>payload, has_children, in_trash,
        created_time, created_by, last_edited_time, last_edited_by }
```

Store the payload under a key named after `type` (as the API does) so unknown types round-trip as `unsupported` with `block_type` recorded, instead of being dropped.

**Acceptance checks (proposed tests)**

- [ ] Inserting content from `/`, from the margin `+`, and from the mobile `+` produces the same block kinds.
- [ ] `Turn into` preserves block ID and text content for every supported pair.
- [ ] Reordering blocks does not change their IDs or child relationships.
- [ ] An unrecognized block type survives read/write as `unsupported` with its original `block_type` intact.

### 2.2 Block object fields

**[SV]** Documented fields: `object` (`"block"`), `id` (UUIDv4), `parent` (`page_id`, `block_id`, `database_id`, `data_source_id`, `workspace`), `type`, `created_time`, `created_by`, `last_edited_time`, `last_edited_by`, `in_trash`, `has_children`, and a `{type}` payload object.

**[DC]** `archived` was an alias for `in_trash` before API version 2026-03-11 and was removed in that version.

**Data-model hint (proposal)**
`has_children` is a cached boolean, not a derived count; it exists so a reader knows whether to recurse without a second query. Keep it maintained on insert/delete of children, and treat a mismatch as a repairable inconsistency rather than a source of truth.

**Acceptance checks (proposed tests)**

- [ ] Deleting all children sets `has_children` back to false.
- [ ] A trashed block keeps its `id`, `parent` and type payload and reports `in_trash: true`.
- [ ] Restoring a trashed block restores it to its original parent and position, or reports why not.

### 2.3 Type catalog

**[SV]** Types named in the API reference (the enum) plus those described only in help pages:

| Type                               | Behavior / UX notes                                                                                          | API type                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| Paragraph                          | Default text block; can hold children (indented content)                                                     | `paragraph`                              |
| Heading 1-3                        | Three levels in help; `is_toggleable` turns any heading into a collapsible one                               | `heading_1..3`                           |
| Heading 4                          | Present in the API reference (children support listed) but not in the help page's three-level description    | `heading_4`                              |
| Bulleted list item                 | Can hold children (nested list)                                                                              | `bulleted_list_item`                     |
| Numbered list item                 | Can hold children                                                                                            | `numbered_list_item`                     |
| To-do                              | Checkbox + text; can hold children                                                                           | `to_do`                                  |
| Toggle                             | Collapsible container; holds children                                                                        | `toggle`                                 |
| Quote                              | Styled quote; can hold children                                                                              | `quote`                                  |
| Callout                            | Icon + rich text + one of ~19 colors including `_background` variants; holds children                        | `callout`                                |
| Divider                            | Horizontal rule; `---` shortcut                                                                              | `divider`                                |
| Code                               | Language, wrap, caption, copy; see §6.2                                                                      | `code`                                   |
| Equation                           | Inline/block math from an expression                                                                         | `equation`                               |
| Image / Video / Audio / File / PDF | Media blocks with captions and supported-type lists                                                          | `image`, `video`, `audio`, `file`, `pdf` |
| Bookmark                           | URL rendered as a card                                                                                       | `bookmark`                               |
| Embed                              | Arbitrary URL embed; HTML blocks are a documented embed flavor                                               | `embed`                                  |
| Link preview                       | Rendered from unfurl attributes; created when a URL is pasted as a preview                                   | `link_preview`                           |
| Mention                            | Inline reference to a page, person, date, or database                                                        | `mention` (inside rich text)             |
| Child page                         | Reference to a sub-page; "does not have children" — it is a pointer to the page block                        | `child_page`                             |
| Child database                     | Reference to an inline database                                                                              | `child_database`                         |
| Column list / Column               | Layout pair; `width_ratio` per column                                                                        | `column_list`, `column`                  |
| Table / Table row                  | Structured grid with `table_width`, header toggles; rows are children                                        | `table`, `table_row`                     |
| Table of contents                  | Single unit listing the page's headings                                                                      | `table_of_contents`                      |
| Synced block                       | Original + duplicates referencing the original                                                               | `synced_block`                           |
| Template                           | Template button; creation deprecated 2023-03-27 **[DC]**                                                     | `template`                               |
| Tab                                | Tabbed container; paragraphs are tab labels and content holders                                              | `tab`                                    |
| Meeting notes / Transcription      | Renamed from Transcription in 2026-03-11 **[DC]**; holds children                                            | `transcription`                          |
| Breadcrumb                         | Navigation trail of ancestor pages                                                                           | `breadcrumb`                             |
| Unsupported                        | Passthrough for types the API does not model, with `block_type` naming the real type (e.g. `form`, `button`) | `unsupported`                            |

**Testable detail**

- Types that support children: bulleted/numbered list item, callout, child database, child page, column, toggleable heading 1-4, meeting notes, paragraph, quote, synced block, table, template, to-do, toggle.
- `child_page` blocks are references; their content lives in the page, not under the block.
- `column` blocks can only be appended to a `column_list`.

**Acceptance checks (proposed tests)**

- [ ] Every listed type can be inserted, rendered, and read back with its payload intact.
- [ ] A block type with no API model round-trips as `unsupported` without losing its children.
- [ ] Appending a `column` outside a `column_list` is rejected.
- [ ] A `child_page` block exposes no children of its own; opening it navigates to the page.

---

## 3. Nesting and hierarchy

### 3.1 Reading nested content

**[SV]** Retrieve block children returns one page of children (max 100). Blocks with children come back with `has_children: true` but **without** their children; a complete read requires recursing on every such block.

**Testable detail**

- Pagination: `page_size` up to 100; `next_cursor` continues.
- Recursion is depth-first and must terminate on cycles introduced by synced blocks (a duplicate synced block points at the original; naive recursion revisits).

**Data-model hint (proposal)**
Expose a single "read subtree" operation with an explicit depth cap and a visited-set, and have the UI fetch lazily per expanded block instead of walking the whole page. A 20,000-block page cannot be read eagerly.

**Acceptance checks (proposed tests)**

- [ ] A page with more than 100 top-level blocks is fully readable through cursor pagination.
- [ ] A nested structure three levels deep is fully returned only after recursion.
- [ ] Recursion over a page containing duplicate synced blocks terminates and does not duplicate content.
- [ ] Lazy expansion of a collapsed toggle performs no child fetch until it is opened.

### 3.2 Writing nested content

**[SV]** "For blocks that allow children, we allow up to two levels of nesting in a single request." A `column_list` created through the API must contain at least two `column` blocks, and each column must have at least one child. Tab blocks accept only `paragraph` children, whose `rich_text` is the tab label, whose `icon` is the tab icon, and whose own children are the tab's content.

**Testable detail**

- Deeper structures are built by successive appends, each targeting the newly created block ID.
- A `column`'s `width_ratio` is a number between 0 and 1; ratios should sum to 1; omitted means equal widths.

**Acceptance checks (proposed tests)**

- [ ] A three-level append in one request is rejected with a nesting error, and a two-step equivalent succeeds.
- [ ] A `column_list` with one column is rejected.
- [ ] A column with no children is rejected.
- [ ] `width_ratio` values that do not sum to 1 are either normalized or rejected with a clear message (choose one, test it).
- [ ] Tab children that are not paragraphs are rejected.

### 3.3 Layout blocks: columns, headings, TOC, dividers

**[SV] Columns** — created by dragging content sideways until blue guides appear; resizable by dragging shared edges; removed by dragging content back to full width or by `Delete` on an empty column. Not available on phones: right-hand column content is shown stacked under the left column.

**[SV] Headings** — h1/h2/h3 via margin `+`, `/h1`, markdown `#`, or `cmd/ctrl + /` conversion. Any heading can become a toggle heading through `Turn into`. Toggles open and close manually; there is no "expand all" and no default-open setting.

**[SV] Table of contents** — two forms:

- A block inserted at the top of a page; H2/H3 entries indent; indented headings are excluded; the block moves/duplicates/deletes as a unit; its text cannot be edited directly (edit the headings); color applies to the whole block.
- A page-level panel on the right that appears by default when a page has two or more headings, follows the scroll, and can be turned off in `••• → Appearance & layout → Table of contents`. Wiki home pages do not offer the toggle.

**[SV] Dividers** — insert via margin `+`, `/div`, or `---`; draggable like any block.

**Acceptance checks (proposed tests)**

- [ ] Dragging a block sideways creates a column list with two columns and preserves the block's content.
- [ ] Dragging the last block out of a column removes the column formatting rather than leaving an empty column.
- [ ] On a phone-width viewport, column content renders stacked in reading order.
- [ ] A toggle heading starts collapsed or expanded consistently and never auto-expands on load.
- [ ] The TOC block lists only top-level headings; indented headings are omitted.
- [ ] The page-level TOC appears at two or more headings and disappears when disabled.

### 3.4 Simple tables

**[SV]** A simple table is a non-database grid block:

- Add rows/columns from the edges or by dragging the bottom-right corner; resize columns by dragging; `Fit to page width`.
- Header row/column via the six-dot handle on the first cell, shown with a shaded background.
- Cell text and background colors via the cell's three-dot menu; `Clear` empties a cell.
- Merge cells: select a rectangle → `Merge cells`; the top-left anchor keeps content and other cells are cleared. Unmerge restores empty cells, anchor keeps its text.
- Cannot paste into multiple cells at once.
- `Turn into database` converts the table to a database.

**Acceptance checks (proposed tests)**

- [ ] Merging a rectangle preserves only the anchor's content and unmerging restores empty cells.
- [ ] Header row/column styling is visual only and does not change data semantics.
- [ ] `Turn into database` produces a database whose rows match the table's rows and whose cells become text properties.
- [ ] A multi-cell paste is refused or applied to the focused cell only, never silently scattered.

---

## 4. Synced blocks

**[SV]** A synced block is one original plus any number of duplicates that mirror it.

- Create: select blocks → `⋮⋮ → Turn into → Synced block`; then copy the block and paste it elsewhere (same page, another page, another workspace).
- Edit anywhere → all copies update. Editing shows a border and a header: `Editing in ↙ # other pages` (with `ORIGINAL` marking the source page) plus a copy icon.
- Unsync one copy: `••• → Unsync`. Unsync all: `••• → Unsync all`. After unsync, copies are independent; page links inside them still work.
- **Permissions:** a reader without access to the original page cannot see the synced content and is offered a request-access flow. Editing a copy requires edit access to the original.
- **>10 copies rule:** if a synced block has more than 10 copies, `Unsync all` or deleting the original removes all copies, and undo does not bring them back.

**Data-model hint (proposal)**

```
synced_block { synced_from: null | {block_id} , children: [block] }   // original holds content
```

Resolve duplicates by reference at read time; render the original's children under the duplicate's position. Never copy content into the duplicate, or edits diverge. Access checks must run against the original's page.

**Acceptance checks (proposed tests)**

- [ ] Editing a duplicate updates the original and all other duplicates.
- [ ] A user without access to the original sees a request-access state, never the content and never an empty block that looks editable.
- [ ] Unsync on one copy leaves the others mirrored.
- [ ] `Unsync all` on a block with more than 10 copies removes the copies and this is stated in the confirmation.
- [ ] The API cannot update synced content and says so, rather than silently ignoring the write.

---

## 5. Rich text

### 5.1 Structure

**[SV]** Any block type that supports text carries a `rich_text` array. Each element has:

| Field         | Meaning                                                         |
| ------------- | --------------------------------------------------------------- |
| `type`        | `text`, `mention`, or `equation`                                |
| `<type>`      | Type-specific payload                                           |
| `annotations` | `bold`, `italic`, `strikethrough`, `underline`, `code`, `color` |
| `plain_text`  | Unformatted text, always present                                |
| `href`        | URL for a link or Notion mention, else null                     |

**Colors** are the same ~19-value enum as callouts: nine colors plus nine `_background` variants plus `default`.

**Mentions** cover `database`, `date`, `link_preview`, `page`, `template_mention`, `user`. If the reader lacks access to a mentioned database, the mention returns only the ID, `plain_text` becomes `"Untitled"`, and annotations revert to defaults — a deliberate leak-prevention behavior worth copying.

**Equations** are inline LaTeX stored as an `expression` string; `plain_text` carries a rendered approximation (`E = mc^2` for `E = mc^2`).

**Character limits [SV]** — `text.content` 2000 characters; `text.link.url` 2000; `equation.expression` 1000; any URL 2000; any email 200; any phone number 200; any array of block or rich text objects 100 elements; whole payload 1000 block elements and 500 KB.

**Data-model hint (proposal)**

```
rich_text := [ { type, payload, annotations{b,i,s,u,code,color}, plain_text, href } ]
```

Store `plain_text` denormalized for search and export, and recompute it on write. Keep access-controlled references (mentions, synced blocks) resolved at read time so permissions apply per viewer.

**Acceptance checks (proposed tests)**

- [ ] Every annotation round-trips through write → read → render.
- [ ] A mention of an inaccessible page returns an ID-only reference and a non-revealing label.
- [ ] Text longer than 2000 characters is split into multiple rich text objects on write, or rejected with a clear error (choose one and test it).
- [ ] An equation renders identically after a round-trip and its plain-text fallback is stable.
- [ ] A payload of 1001 block elements or over 500 KB is rejected before any partial write.

### 5.2 Where rich text appears

**[SV]** Block-level `rich_text` on paragraphs, headings, lists, to-dos, toggles, quotes, callouts, code (content plus `caption`), template titles; `caption` arrays on media blocks; `title` and `description` arrays on pages, databases and data sources; property values of text-bearing types.

**Acceptance checks (proposed tests)**

- [ ] Captions on media blocks accept the same annotations as body text.
- [ ] Page titles and property text use the same rich text model as block content, so styling survives a move between them.

---

## 6. Content blocks

### 6.1 Lists, to-dos, toggles

**[SV]** Bulleted and numbered list items hold children, so nesting is structural rather than indentation-only. To-dos are a checkbox plus rich text and also hold children. Toggles are collapsible containers whose children can be any block type.

**Testable detail**

- Numbering is derived from sibling order within a list level, not stored per item.
- Toggle state is per user per view in Notion's UI — **[UNK-12]** whether collapsed state is persisted per user or per block; the help page only says toggles are opened and closed manually.

**Acceptance checks (proposed tests)**

- [ ] Inserting an item mid-list renumbers subsequent siblings without touching their content.
- [ ] Nesting a list item under another item changes its level, and un-nesting restores it.
- [ ] A to-do's checked state is independent of its children's states.
- [ ] Toggle collapse state does not change document content or exports.

### 6.2 Code blocks

**[SV]** Language picker with search; a documented language list of roughly 70 identifiers (including `plain text`, `mermaid`, `latex`, `graphql`, `webassembly`); `Wrap code` toggle for long lines; `Copy` button; optional `Caption`; the hover buttons are invisible to users with only `Can view` permission.

**Acceptance checks (proposed tests)**

- [ ] Selecting a language applies syntax highlighting and persists per block.
- [ ] `Wrap code` changes only rendering, not stored text.
- [ ] `Copy` copies the exact stored text including whitespace.
- [ ] A view-only reader gets no copy/caption controls but still sees the code.

### 6.3 Media, embeds and previews

**[SV]** Media blocks: image, video, audio, file, PDF, each with a supported-type list and a caption. `bookmark` renders a URL as a card. `embed` embeds a URL (with a documented HTML-block flavor). `link_preview` renders from unfurl attributes and is produced when a pasted URL is chosen as a preview.

**Behavior / UX**

- Media can be uploaded or referenced by external URL; file-based blocks return pre-signed URLs from the markdown endpoint that expire after a short period.
- Pasting a URL offers `Paste as mention` (icon + source + title) in addition to a plain link; previews work best for public pages, and links requiring authentication degrade to a plain link.

**Acceptance checks (proposed tests)**

- [ ] Uploading a file and referencing an external URL both render, with a distinguishable state for each.
- [ ] A caption survives a media source swap.
- [ ] An expired pre-signed URL is refreshed on read rather than left broken.
- [ ] A link that cannot be unfurled falls back to a plain link without an error state.

### 6.4 Child pages, child databases, breadcrumb, tab, meeting notes

**[SV]** `child_page` is a reference block whose content lives in the page; it never has children of its own. `child_database` embeds a database inline. `breadcrumb` renders the ancestor trail. `tab` groups content into tabs, with paragraph children acting as tab labels (rich text = label, icon = tab icon, children = content). Meeting notes (renamed from Transcription in API version 2026-03-11 **[DC]**) is a container block that holds children.

**Acceptance checks (proposed tests)**

- [ ] Creating a child page from a block adds it to the parent's child list and to navigation.
- [ ] Deleting a `child_page` block moves the page to trash rather than orphaning content silently (state which behavior is intended and test it).
- [ ] Tab labels render from paragraph rich text and survive renaming.
- [ ] Breadcrumb reflects the live ancestor chain after a page move.

### 6.5 Template block

**[SV]** A template block is a button that duplicates its children into the page. Creation through the API was deprecated on 2023-03-27 **[DC]**; existing blocks still read as `template`.

**Acceptance checks (proposed tests)**

- [ ] Using a template block inserts a copy of its children and leaves the original untouched.
- [ ] The API refuses to create a template block and returns a clear deprecation error.

---

## 7. Links, mentions and backlinks

### 7.1 Linking to pages

**[SV]** Three inline routes — `@` mention, `[[`, `+` — plus a block-level `/link` → `Link to page`. The semantic difference matters:

- `Link to page` behaves like creating a sub-page: the linked page appears in the sidebar under the page where the block sits.
- `@`-mention behaves like a hyperlink: the page does **not** appear as a subpage of the mentioning page.

**Block anchors:** every block has its own link, copied via `⋮⋮ → Copy link to block`, usable anywhere (Notion, Slack, email).

**Web links:** pasting a URL offers `Paste as mention`, producing an icon + source + title chip with hover preview.

**Acceptance checks (proposed tests)**

- [ ] `Link to page` adds a sidebar child entry; `@`-mention does not.
- [ ] A copied block link opens the page scrolled to that block.
- [ ] Moving the block does not break its anchor link.
- [ ] A link mention to a page the viewer cannot open shows a permission state, not a preview of the title.

### 7.2 Backlinks

**[SV]** Backlinks are created automatically whenever a page is @-mentioned. They are shown as `{#} backlinks` under the page title (or under properties for a database page), and appear on hover when a page has any.

**Permission behavior**

- Only backlinks to pages the viewer can access are shown; other people never see backlinks to a private page.
- Backlinks to pages visible only to the viewer are labelled `Private`.
- Backlinks cannot be used to open pages the viewer lacks access to.

**Data-model hint (proposal)**
Backlinks are a derived index (source page → target page), not stored content. Compute per viewer with an access filter; never precompute a global list and filter in the client.

**Acceptance checks (proposed tests)**

- [ ] @-mentioning a page creates a backlink on the target immediately.
- [ ] Removing the mention removes the backlink.
- [ ] A second user does not see a backlink originating from a page they cannot access.
- [ ] A backlink from a private page is labelled `Private` to its owner.
- [ ] Clicking a backlink the viewer cannot open is blocked with an access message.

---

## 8. Content lifecycle

### 8.1 Delete, trash, restore

**[SV]** Deleting a block: `⋮⋮ → Delete`, the `•••` menu on media/embed/sub-page blocks, right-click, or the delete key. Moving a page to trash: sidebar `••• → Move to Trash`, page `••• → Move to Trash`, `⋮⋮` on a sub-page, dragging into the sidebar's `Trash`, or backspace/delete on a selected page block.

**Staged deletion (defaults)**

1. **In Trash** — still openable and restorable; kept 30 days by default.
2. **Deleted** — after the trash window or a manual permanent delete; kept another 30 days by default.
3. **Permanently deleted** — unrecoverable, including by workspace owners.

Enterprise workspace owners can customize these retention windows. The Trash view supports search and filters by `Last edited by`, `In` (former parent), and `Teamspace`. Pages in trash cannot be edited until restored.

**Acceptance checks (proposed tests)**

- [ ] A trashed page is restorable within the window and returns to its original parent.
- [ ] A trashed page cannot be edited until restored.
- [ ] Trash search and the three filters return the expected subsets.
- [ ] Permanent delete is refused for non-owners where the policy requires, and irreversible everywhere.
- [ ] A restored parent restores its trashed children or reports them as still trashed.

### 8.2 Archive (Business/Enterprise, beta)

**[SV]** Archive marks a page as no longer current without deleting it. `••• → Archive`; a yellow banner shows who archived it and when; `Unarchive` reverses it.

- Hidden from search by default; searchable again via `Content status → All pages (including archived)`.
- Links to the page keep working.
- Archiving a parent archives its descendants.
- Archiving database content filters it out of views; archived rows are reachable via the database's `Settings → View archived pages`.

**Acceptance checks (proposed tests)**

- [ ] Archiving a page hides it from default search but not from links.
- [ ] Archiving a parent archives descendants and unarchiving restores only what was archived by that action.
- [ ] Archived database rows disappear from views and appear under `View archived pages`.
- [ ] Archive is unavailable on plans that do not include it.

### 8.3 Version history

**[SV]** Recording cadence: a version every 10 minutes during active editing, plus one more two minutes after the last edit.

**Retention by plan [DC]** — Free 7 days, Plus 30 days, Business 90 days, Enterprise unlimited.

**Behavior**

- Requires at least `Can edit` to open.
- Shows highlighted changes with attribution and a preview of what a restore would affect.
- Change types captured: text edits, blocks added/deleted, some non-text changes (images, to-dos, callouts, colors), some simple table/database changes. Not every change is captured.
- Restore makes a past version current; a named bookmark can mark a version; the URL of a version can be shared; restoring again can return to the later state.
- Restoring a database restores its pages and their properties but **not** the body content of those pages; each page must be restored individually.
- Restoring a page containing an inline database lets you choose whether to restore the database's pages and properties.
- Restoring can change views, since the older version may carry different view settings.
- Property access rules are not versioned: a restore keeps current rules.
- Detailed comparison is not available on mobile.

**Data-model hint (proposal)**
Store version snapshots as content-addressed block trees plus a change log, and keep access rules, view settings and permissions outside the snapshot. Restoring content must never restore permissions.

**Acceptance checks (proposed tests)**

- [ ] Editing for 30 minutes produces roughly three periodic versions plus a trailing version after edits stop.
- [ ] Restoring an older version preserves current property access rules.
- [ ] Restoring a database does not restore page bodies, and the UI says so.
- [ ] A restore is itself reversible by restoring the later version.
- [ ] Versions older than the plan's window are unavailable with an explanatory message.

### 8.4 Duplicate

**[SV]** Blocks, pages and databases can be duplicated; a database offers `Duplicate with content` and `Duplicate without content`. Duplicating a page copies its blocks; duplicating a database copies structure and optionally rows.

**Acceptance checks (proposed tests)**

- [ ] Duplicating a page deep-copies its block tree and leaves the original unchanged.
- [ ] Duplicating a database without content yields zero rows and identical views.
- [ ] Duplicated content gets new block and page IDs, and internal links still resolve within the copy.

---

## 9. Content API

### 9.1 Reading

**[SV]** `Retrieve block children` returns a paginated list (max 100 per page) with `has_children` flags; nested content requires recursion. Pages are a special kind of block: the page ID can be used as a block ID when listing children. A `child_page` block inside another page is a reference and has no children of its own.

**Testable detail**

- `page_size` up to 100; `next_cursor` for continuation.
- A complete representation requires recursing on every block with `has_children: true`.

**Acceptance checks (proposed tests)**

- [ ] Listing children of a page ID returns the same blocks as listing the page's block children.
- [ ] A `child_page` block returns no children and opening it is a navigation, not a fetch.
- [ ] Deep pages are readable by recursion without hitting an unbounded request.

### 9.2 Writing

**[SV]** `Append block children` takes `block_id` + `children`, allows up to **two levels of nesting in a single request**, and is subject to the payload caps in §5.1 (1000 block elements, 500 KB, 100 elements per array). `Update a block` edits a block's payload or toggles `in_trash`. `Delete a block` trashes it. Column lists need at least two columns, each with at least one child.

**Write-recovery detail [SV], corrected**

- A successful append response identifies the parent block (`committed_resource_id`) and lists the created **direct** child IDs in request order (`additional_data.committed_child_ids`), excluding descendants.
- That does not recover IDs from a lost response, and it does not make a retry idempotent. Notion documents no client idempotency key. Any earlier claim here that the IDs prevent duplicates after a timeout is withdrawn.
- After a `503` or timeout, read the parent's children back before retrying. Read-back ambiguity is not certainty: identical pre-existing blocks can look like the lost write.

**Data-model hint (inferred proposal, not documented behavior)**
A client-supplied request key stored with the created block IDs could make our own appends safe to retry. This is our design idea only; Notion does not document one.

**Acceptance checks (proposed tests)**

- [ ] Appending 100 blocks succeeds; appending 101 in one array is rejected.
- [ ] The response lists every direct child created and no descendants.
- [ ] (Proposal for our own API) A retried append with the same request key creates no duplicates. After a simulated lost response, a client that reads back before retrying produces no duplicates in the documented-behavior flow.
- [ ] Updating a block's payload preserves its ID, children and position.
- [ ] Trashing a block via `Update` and via `Delete` produce the same state.

### 9.3 Markdown read/write

**[SV]** Three markdown surfaces: `POST /v1/pages` with `markdown`, `GET /v1/pages/:id/markdown`, and `PATCH /v1/pages/:id/markdown`. A `markdown_version` parameter selects the syntax: `v1` (enhanced markdown, deprecated, default on current versions) or `v2` (Notion-flavored markdown, recommended, default in the next version) **[DC]**.

**Limits and failure modes**

- Markdown too large or too heavily formatted to parse returns `validation_error`; so does markdown that would create **more than 5,000 blocks** counting nested blocks. With `allow_async: true` the request returns an `async_task` that ends `failed` with that error; retrying the same body fails the same way.
- `PATCH` supports targeted edits: an `update_content` edit whose `old_str` matches nothing is skipped while other edits apply, and each skip appears in a `warnings` array with code `no_match` or `indentation_mismatch`.
- Unsupported syntax in a `v2` update still applies; the response's `warnings` array says what was changed or ignored.
- `GET` marks `truncated: true` when the page exceeds the record limit (approximately **20,000 blocks**) or when permissions hide blocks; `unknown_block_ids` lists affected blocks and can be passed back as the page ID to fetch subtrees. The array does not distinguish truncated from inaccessible blocks, so a refetch can return `object_not_found`.
- Media URLs in markdown output are pre-signed and expire.
- `markdown_version` applies to the whole request; sending it without `markdown` on page/comment endpoints returns a `400`.

**Data-model hint (proposal)**
Treat markdown as a lossy interchange format, not storage. Keep the block tree authoritative, emit markdown on demand, and surface a warnings channel on every write. Never claim a markdown write succeeded "fully" when warnings were returned.

**Acceptance checks (proposed tests)**

- [ ] A 5,001-block markdown body is rejected, and the error names the block count.
- [ ] A targeted edit with a non-matching `old_str` leaves other edits applied and reports `no_match`.
- [ ] A page over the record limit returns `truncated: true` plus `unknown_block_ids`, and those IDs can be refetched.
- [ ] An inaccessible block reads as unknown rather than as empty content.
- [ ] Round-tripping a page through markdown and back preserves block types that both formats support.

### 9.4 Rate limits relevant to content work

**[SV]** Per-connection: 600 requests/minute on Business/Enterprise, 180/minute otherwise; data source queries about 3/second per connection; a shared per-workspace limit that can throttle even a compliant connection; `Retry-After` on 429 (up to 60s per connection, longer for the workspace limit) and on 529 `service_overload`. `additional_data.rate_limit_reason` distinguishes connection, workspace, endpoint, MCP tool and query-throttling cases; `public_api_request_blocked` is not retryable.

**Acceptance checks (proposed tests)**

- [ ] A burst above the connection budget receives 429 with `Retry-After` and succeeds after waiting.
- [ ] A 429 with `public_api_request_blocked` is not retried.
- [ ] Retries use the returned `Retry-After` value rather than a fixed delay.

---

## 10. Workspace block limits (Free plan)

**[SV]** Block usage is counted per workspace over its lifetime.

| Plan                         | Workspace size     | Block allowance            |
| ---------------------------- | ------------------ | -------------------------- |
| Free                         | One person         | 5,000 blocks               |
| Free                         | Two or more people | 1,000 blocks per workspace |
| Plus / Business / Enterprise | any                | included, no block limit   |

- Content created through the API and connected tools (including MCP) counts toward the limit.
- Deleting blocks or emptying trash does **not** restore capacity.
- Reaching the limit starts a **three-day grace period** during which creation still works.
- After grace expires: existing content remains viewable, editable, movable, exportable and deletable, but new content cannot be created.
- Teamspaces do not count as blocks.
- Adding a second member to a one-person Free workspace drops the allowance from 5,000 to 1,000; removing members raises it back.

**API enforcement [SV] [DC]** — the REST API enforces this for internal connections and workspace-restricted OAuth connections (not personal access tokens or installable OAuth connections; MCP has its own policy). Blocked writes return HTTP 403 `restricted_resource` with `additional_data.block_limit: "block_creation"`. Create page, create database, append block children, update page markdown and meeting-note creation all fail; creating a data source on an existing database still works because it adds no block. Background template jobs re-check the limit as they run and can stop mid-copy, leaving a partially populated page; there is no template-failure webhook, so clients must verify by reading block children and must not blindly reapply.

**Acceptance checks (proposed tests)**

- [ ] The write that reaches the limit succeeds and starts the grace period.
- [ ] During grace, creation works; after grace, creation returns 403 with `block_limit: block_creation`.
- [ ] Deleting content after the limit does not re-enable creation.
- [ ] A partially applied template is detectable by reading children and is not re-applied automatically.
- [ ] Reads, edits and deletes continue to work while creation is blocked.

---

## 11. Limits summary

| Limit                            | Value                                                  | Source                 |
| -------------------------------- | ------------------------------------------------------ | ---------------------- |
| Rich text content                | 2,000 characters                                       | request limits         |
| Link URL / any URL               | 2,000 characters                                       | request limits         |
| Equation expression              | 1,000 characters                                       | request limits         |
| Email / phone                    | 200 characters                                         | request limits         |
| Any array of blocks or rich text | 100 elements                                           | request limits         |
| Request payload                  | 1,000 block elements, 500 KB                           | request limits         |
| Nesting per append request       | 2 levels                                               | append reference       |
| Paginated response               | 100 results                                            | page content guide     |
| Markdown write                   | 5,000 blocks max                                       | markdown guide         |
| Markdown read truncation         | ~20,000 blocks                                         | retrieve page markdown |
| Free plan blocks                 | 5,000 (one person) / 1,000 (2+)                        | block usage help       |
| Trash retention                  | 30 days, then 30 days deleted                          | delete/restore help    |
| Version recording                | every 10 min while editing, +1 two min after last edit | delete/restore help    |
| Version retention                | 7 / 30 / 90 / unlimited days by plan                   | delete/restore help    |

---

## 12. Inferred design ideas (proposal, not Notion behavior)

All **[INF]**.

1. **One block tree, typed payloads.** A single recursive block entity with a payload discriminated by type keeps every feature (nesting, drag, `Turn into`, markdown export, version history) working uniformly. Special-casing "text vs list vs media" in storage is the change that makes later features expensive.
2. **Reference, don't copy, for shared content.** Synced blocks work because duplicates hold a pointer and the original holds content. The same primitive covers reusable course sections, shared glossaries, and any "edit once, appears everywhere" requirement, with the access rule that the reader needs access to the original.
3. **Children as a lazily loaded tree.** With pages reaching 20,000 blocks, an eager read is a denial of service against yourself. Load one level, expand on demand, and expose a depth-capped subtree read for export.
4. **Idempotent writes with returned IDs.** Return the IDs you created and accept a request key so retries cannot duplicate content. This is the single most valuable API behavior in this chunk for a sync engine.
5. **Warnings, not silence, for lossy writes.** Markdown edits that cannot match, syntax that cannot parse, blocks that cannot be read: each needs an explicit warning channel. Silent partial success is the failure mode users cannot debug.
6. **Access-aware references.** Mentions of inaccessible pages degrade to an ID with a neutral label; backlinks are filtered per viewer; synced content requires access to the original. The rule generalizes: resolve references per viewer, never cache a resolved title across users.
7. **Version history that excludes permissions.** Snapshots should cover content only; access rules, view settings and sharing live outside the snapshot so a restore cannot widen access.
8. **Deletion as a staged pipeline.** Trash, then deleted, then gone, with per-stage retention and a restore path at each stage, plus an explicit archive state that hides from search without breaking links. Four distinct states, four distinct behaviors, all testable.
9. **Plan limits as first-class errors.** Block limits, payload limits and nesting limits each need a specific error code and a documented recovery path, because "it just stopped working" is the worst outcome for a learner mid-session.
10. **Block-level anchors.** Every block addressable by URL makes deep links, citations and "jump to the exact step" possible without a separate anchor system.

---

## 13. Unknowns

- **[UNK-11]** The exact `Turn into` conversion matrix (which pairs preserve what, and what degrades to plain text).
- **[UNK-12]** Whether toggle collapsed state is stored per user, per block, or not at all.
- **[UNK-13]** Whether duplicating a page rewrites internal links to point at the copy or leaves them pointing at the originals.
- **[UNK-14]** The complete block type list beyond the API enum; help pages describe more types than the API models (`button`, `form` appear only as `unsupported`).
- **[UNK-15]** Whether heading 4 is available in the UI (API lists it, the help page describes three heading levels).
- **[UNK-16]** The behavior of `column` resizing ratios when a column is added or removed (renormalization rule).
- **[UNK-17]** Whether backlinks include links created by `Link to page` blocks, or only @-mentions. The help page says mentions create backlinks; the block form is not addressed.
- **[UNK-18]** Storage and quota interaction between synced block content and block counting (does one original plus ten duplicates count as one block tree or eleven blocks).
- **[UNK-19]** Whether `link_preview` unfurls are cached server-side and for how long.

---

## 14. Sources (observed 2026-11-29)

Notion Help:

- `https://www.notion.com/help/what-is-a-block`
- `https://www.notion.com/help/columns-headings-and-dividers`
- `https://www.notion.com/help/code-blocks`
- `https://www.notion.com/help/create-links-and-backlinks`
- `https://www.notion.com/help/link-previews`
- `https://www.notion.com/help/synced-blocks`
- `https://www.notion.com/help/duplicate-delete-and-restore-content`
- `https://www.notion.com/help/understanding-block-usage`
- `https://www.notion.com/help/database-templates` (template-block context)
- `https://www.notion.com/help/search`

Notion developer docs:

- `https://developers.notion.com/reference/block`
- `https://developers.notion.com/reference/rich-text`
- `https://developers.notion.com/reference/patch-block-children`
- `https://developers.notion.com/reference/get-block-children`
- `https://developers.notion.com/reference/retrieve-page-markdown`
- `https://developers.notion.com/reference/update-page-markdown`
- `https://developers.notion.com/reference/request-limits`
- `https://developers.notion.com/reference/workspace-block-limits`
- `https://developers.notion.com/guides/data-apis/working-with-page-content`
- `https://developers.notion.com/guides/data-apis/working-with-markdown-content`
- `https://developers.notion.com/guides/data-apis/notion-flavored-markdown`

Not read for this chunk (deferred, not blocked): the full Notion-flavored Markdown syntax reference, the unfurl attribute object, per-block-type media support matrices, and the complete `unsupported` type list.
