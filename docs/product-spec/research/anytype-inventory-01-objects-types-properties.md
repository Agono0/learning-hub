# Learning Hub research: Anytype chunk 1 — Objects, Types, Properties, Links, Templates

Area: Anytype (docs-only). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Anytype documentation at doc.anytype.io (GitBook), English. No version pin is available on GitBook; each page shows a relative "Last updated" label, recorded below as displayed at fetch time. [V][D]
- Freshness as displayed: Overview, Objects, Types, Properties, Links, Templates pages: "Last updated 3 months ago" (approx. 2026-08 relative to fetch date 2026-11-29). [D — relative label, approximate]
- Terminology note: current English docs use "Properties" for the attribute system (older docs/community called them Relations) and "Queries" for rule-based groupings (older materials say Sets). The fetched pages themselves use only the new terms and do not document the rename. [V — current terms; I — equivalence to older terms; U — no official rename note in these pages]
- No source was inaccessible.
- Measured fetch times (wall clock, `date` command, EET = UTC+2, 2026-11-29):
  - Batch K, 5 pages (Overview, Objects, Types, Properties, Queries): 00:50:42.391–00:50:43.769 (1.38 s). [V]
  - Batch L, 4 pages (Collections, Graph, Links, Views): 00:50:44.136–00:50:44.583 (0.45 s). [V]
  - Batch M, 3 pages (Advanced Filters, Templates, Inline Views): 00:51:10.382–00:51:10.807 (0.42 s). [V]
  - URL discovery via 2 web searches: 0.82 s and 0.43 s (tool timing). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Anytype documents

### 2.1 Concept map (Overview page)

- Vault: the account container, end-to-end encrypted, accessed only with the user's Key. [V — Overview]
- Channels (also called Spaces): isolated work areas inside a Vault; separable per life area; private or shared with invited members. [V]
- Objects: all content; "a recipe is an object, a meeting note is an object, and a photo is an object"; objects connect by links instead of sitting in a folder tree. [V]
- Types: categories every Object belongs to (Note, Task, Person, Book; even images/videos/files are their own Type). [V]
- Properties: attributes that define Objects and link them (task: Due Date, Priority; person: Birthday, Email). [V]
- Views: the find/organize/visualize layer; examples given: calendar of upcoming events, gallery filtered by favorites, kanban grouped by assignee; any View can become a sidebar Widget. [V]

### 2.2 Objects

- Objects replace folders: a folder asks "where does this go?", an Object asks "what does this relate to?"; one Object connects to many contexts with no duplication. [V — Objects]
- Every Object has: one Type (categorizes it), Properties (details), and Links to other Objects. [V — Objects]
- Creation paths: Create button/dropdown in the Sidebar (default Type from Channel Settings, factory default 'Page'; dropdown also offers create-from-clipboard and upload-from-computer); Types section of the Sidebar (only Types with at least one Object display there); editor command menu `/` (creates the Object and leaves a block link on the page with a backlink to the new Object); shortcut `Cmd/Ctrl+N` (and `Cmd/Ctrl+Opt/Alt+N` for the dropdown); "Turn into object" on an existing block via its 3-dots menu. [V]
- Locating objects: Sidebar grouped by Type; search via sidebar button or `Cmd/Ctrl+K`; the Graph icon near the back/forward buttons; removed objects land in the Bin (restorable unless permanently deleted). [V]
- Default Object Type is settable from the Create dropdown (three dots > Set as default) or Channel Settings. [V]
- Bulk editing of Objects (types, properties) is done through Views. [V]

### 2.3 Types

- A Type is a blueprint; every Object has exactly one Type, applied on creation and changeable at any time. Built-in Types exist; custom Types can be created. Every Type has Properties, Views, and Templates. [V — Types]
- Sidebar shows only Types that have at least one Object. All Types are listed under Channel Settings > Content Model. [V]
- Type editing panel: name and icon, content width, add/remove Properties and Templates, Object Header, Object layout. Object Header sits below the title and above content blocks; chosen Properties are dragged into it; header layout options are Line (minimal) and List (structured). [V]
- Changing an Object's Type retains its Properties, so Types can be switched back and forth without losing Property values. [V]
- Deleting a Type moves it to the Bin (restorable); if Objects still use it, a confirmation offers to delete or keep those Objects. [V]
- Types are specific to each Channel and cannot currently be shared between spaces in a synced way "because they are separated with different encryption keys"; the docs point to Import & Export as the workaround. [V]
- Bulk-changing Types across Objects is done in Views. [V]

### 2.4 Properties

- Two documented functions: describe Objects (Status, Priority, Due Date) and connect Objects (a Property referencing another Object, e.g. Assigned To -> a Person Object). [V — Properties]
- Documented Property formats: Text; Number (other number formats "coming soon"); Date (optional time); Select (one option); Multi-select (many, no limit); Email/Phone/URL; Checkbox; File & Media (audio, video, images); Object (reference to another object). [V]
- Properties exist independently of Types and Objects ("they are their own thing"). A Type is "a group of Properties that all get applied to an Object at the same time"; one Property can serve multiple Types (Genre on Books and Movies); an Object can carry a Property not in its Type. [V]
- Creation/management contexts: Type edit menu, Type view settings, the Object editor (`+` or `/` menu; Properties can be inserted as content blocks), and Channel Settings > Content Model > Properties. [V]
- Property blocks: insertable in the content area only for Properties already on the Type or already holding a value on the Object; once inserted they behave like other blocks and suit Template design. [V]
- Header display is set at the Type level (Line or List layout), so all Objects of a Type share it; Properties not in the Header can still be on the Type and used in Views; clicking a Header Property edits it directly. [V]
- Properties Panel (information icon, top right of an Object) shows all of an Object's Properties. [V]
- Deletion has two levels: "Remove from Type" (Property stays in the space, values on Objects retained) vs "Move to Bin" (unlinks from all Types, restorable from Bin). Channel Settings shows per-Property usage (how many Objects connected, which Types use it). [V]

### 2.5 Links

- Three documented link kinds: Block Links (visible cards or text links on a page), Property Links (a Property on the Object, for organizing), Date Links (a date reference, for chronology). [V — Links]
- Creating object links: `/link` (Block Link cards); `@` + name (Inline Links in rich text); highlight text then `Cmd/Ctrl+Shift+K` for a Link Alias (hyperlinked text with an alternative name). [V]
- Property links are added from the Object Header, from a block menu inline property block, or from Views (best for many Objects). [V]
- Date links: type `@date`, `@today`, `@tomorrow`, or `@specific date` in the editor; clicking a date block reveals Objects related to that date. [V]
- External file links use `file:///` URLs added via "Link to website". [V]
- Viewing: a Backlinks property in the Object Header lists Objects linking to the open one (add it to the Header via Type settings if missing); the Knowledge Graph visualizes all connections. [V]

### 2.6 Templates

- A Template is a saved starting layout for new Objects of a Type: title behavior, icon, cover, description, width, preset Property values, and preset blocks/layout. [V — Templates]
- Lifecycle rules: the default Template applies at Object creation; Templates apply only at creation, and later Template edits never propagate to already-created Objects; multiple Templates per Type, exactly one default; switching Templates is possible only before the new Object is first edited; Templates can also be set for Queries, Collections, and per View (a per-View Template overrides the Type default for Objects created from that View's New button). [V]
- Title pre-fill toggle: "Pre-fill name" starts Objects with the Template's name; "Empty name" starts blank. [V]
- Creation: from an existing Object ("Use as template"), from a Type/Query/Collection Templates button, or from Channel Settings; templates auto-save while editing. [V]
- Housekeeping: Lock Template prevents edits but not deletion; Duplicate makes variants; Delete sends the Template to the Bin without affecting Objects created from it. [V]
- Templates can preset Property values including dynamic ones (docs example: Author = "Current User"). [V]

## 3. Proposed Learning Hub design (proposal, not Anytype documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Object as the single entity: every content item (note, task, file, image) is one node type with a mandatory `type_id`, a property-value map, and typed outgoing link edges. No folders; location is purely relational. [I — informed by 2.1-2.2]
- Type as a reusable schema bundle: (property set, view definitions, template set, layout options) applied at creation; changing an Object's type re-labels the bundle without deleting property values (store values keyed by property id, not by type). [I — informed by 2.3]
- Property as a first-class, type-independent definition with a format enum mirroring the documented nine formats; object-valued properties double as link edges so describing and connecting share one mechanism. [I — informed by 2.4]
- Two-level property removal: detach-from-schema (keep values) vs delete-definition (cascade unlink, restorable from trash). [I — informed by 2.4]
- Backlinks as a derived index over all link edges, including property edges and date links. [I — informed by 2.5]
- Templates as creation-time materialization: copy title/icon/cover/blocks/property presets into the new Object, then sever the link, so later Template edits cannot propagate; per-view template = an override keyed by (view, type). [I — informed by 2.6]
- Trash (Bin) as a soft-delete flag on any entity (objects, types, properties, templates, views). [I — informed by 2.2-2.6]

## 4. Acceptance checks (proposed tests only)

- [ ] Creating an Object with `/` from the editor leaves a block link on the source page and a backlink on the new Object. (Tests 2.2)
- [ ] Changing an Object's Type and changing it back preserves all Property values. (Tests 2.3)
- [ ] A Property removed from a Type keeps its values on existing Objects; a Property moved to Bin disappears from all Types and is restorable. (Tests 2.4)
- [ ] An Object-valued Property shows the target as a link and appears in the target's Backlinks. (Tests 2.4, 2.5)
- [ ] A date link inserted with `@tomorrow` resolves to the correct date and the date view lists the linking Object. (Tests 2.5)
- [ ] Editing a Template does not change Objects previously created from it. (Tests 2.6)
- [ ] A View with its own Template creates Objects from that Template while the Type default stays different. (Tests 2.6)
- [ ] Deleting a Type that still has Objects asks whether to delete or keep the Objects. (Tests 2.3)

## 5. Overlap with already delivered chunks

- Obsidian properties chunk (102 lines): Obsidian's property feature is covered there. This chunk keeps only Anytype-distinct facts: typed formats table, type-independent property definitions, two-level removal, header/blocks/panel display model. Generic "properties describe notes" framing not repeated.
- Obsidian links chunk (259): generic linking/backlinks covered there; Anytype adds three link kinds (block/property/date), `@`-date syntax, and backlinks-as-header-property. Deltas only.
- Obsidian daily notes chunk (54): Anytype date links (2.5) are a date-reference mechanism, not a daily-notes feature; noted so nobody re-derives one from the other. [I]
- Notion databases chunk (1001, includes automations) and Notion templates chunk (433): Notion's database/template model lives there. Anytype Types+Properties+Templates are a different model (single-type objects, creation-time template application); no Notion content repeated.
- AppFlowy inventory: Anytype object model is a distinct area; cross-reference only.
- Logseq chunks 1-3: Logseq blocks vs Anytype Objects is the key structural contrast (chunk-internal note, no repeated content). [I]

## 6. Source ledger (exact URLs)

Official Anytype docs (doc.anytype.io, English):

1. https://doc.anytype.io/anytype/basics/overview
2. https://doc.anytype.io/anytype/create/objects
3. https://doc.anytype.io/anytype/organize/types
4. https://doc.anytype.io/anytype/organize/properties
5. https://doc.anytype.io/anytype/create/links
6. https://doc.anytype.io/anytype/organize/templates
