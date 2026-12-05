# Chunk 29 — Capacities: core model (objects, types, properties, blocks, collections)

Scope: the object-based data model of Capacities. Source: official docs (docs.capacities.io, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown. Several docs pages carry JSON-LD `dateModified` 2026-11-27 (content-types, blocks, properties) and 2026-11-09 (collections). [D]

## 1. Objects and object types

- The object is the fundamental unit of content; every object has exactly one object type; every object is found within its type in the left sidebar. [V]
- Basic object types are built in and get tailored design/functionality: Page, Whiteboard, Tag, Image, Weblink, Audio, PDF, Files, Tweet, AI Chat, Query, Table. They are not added via "Add new object type"; they appear in the sidebar the first time that kind of content is created (paste a URL, drop a file, + New). [V]
- The full Twitter/X integration is disabled "until further notice due to API changes"; pasted tweet URLs still become Tweet objects. [D as of retrieval]
- Custom object types are user-defined with configurable properties, page layouts, object dashboards, card view, and default link view; ready-made templates exist (Person, Meeting, Book, Project, Atomic Note, Area, Organization, Definition, Day/Week/Month, Film, TV Series, Podcast, etc.). [V]
- Object dashboards: per-type landing page with built-in sections (recently opened, untagged, not in a collection, no backlinks, collections) plus recommended ready-made queries; Pro users can pin their own queries as dashboard sections. [V]
- "All" view per type with filter/sort/group; filters and sorts can be saved as queries (Pro). [V]
- Type conversion: change an object's type from the label above its title; a comparison dialog maps properties between old and new types; also works on collections (moves a collection to another type). [V]
- Merge: two objects of the same type can be merged; kept object retains its properties, empty properties fill from the removed one, list values (e.g. tags) union, content appends, inbound links repoint to the kept object; a merge can be refused as "too large" when the object has too many references. Tags merge the same way. [V]

## 2. Properties

- Properties define an object type's structure: name, optional description, icon, type. Split into default (system) properties existing on all types and normal properties added per custom type. [V]
- Default/system properties: Title (plain text, search-relevant; AI "Generate title" exists), Aliases (multiple names per object; searchable everywhere; selecting an alias in linking search inserts it as the link text; enables unlinked-mention detection), Description (AI autofill option), Icon (emoji library for all; full icon library Pro/Believer), Created at (drives the "created on this day" calendar view), Tags. [V]
- Normal property types: Text (also serves as URL property — pasted URLs auto-format; tel:/mailto: links via Insert link; AI auto-fill with custom instructions), Cover Image (upload/URL/Unsplash/existing images), Number, Checkbox (unchecked counts as a value, not empty), Content (block-based body; multiple Content properties per type allowed after a confirmation prompt), Datetime (optional time and/or date range; date-links appear in calendar), Label (single- or multi-select dropdown, predefined options), Object Select (link to objects of a type; single/multi, two-way linked properties, fixed sets; can reference tags as options). [V]
- Property editing happens in Settings > Object Types (not from the object page alone); per-property visibility: Hidden / Hide When Empty / Always Show; deleting a property removes it from every object of the type and cannot be undone; bulk edit via bulk actions. [V]
- Property type change: supported conversions create a new property and best-effort map values; the original is kept for review to avoid silent data loss. [V]
- Basic types have fixed special properties (e.g. file resource on media) that cannot be edited or extended. [V]
- Guidance: labels categorize within one type; tags connect across types; a "Topic" label on Book is explicitly discouraged in favor of a cross-type tag. [V]

## 3. Blocks

- Blocks live in a Content property; on media objects the Content property is labeled NOTES. [V]
- Text blocks compose from independent interfaces: hierarchy (Standard, Small, H1-H4), toggle, list (Bullet, Numerical, Alphabetical, Roman), quote, emoji, to-do. A to-do block is only a checkbox line, not a Task object; a button converts it to a Task; to-do blocks cannot be queried globally ("Can I fetch all to-do blocks? No"). [V]
- Other blocks: highlight blocks (from Readwise/Kindle/Web Highlights imports), code (syntax highlighting, copy/download, Mermaid support), math (TeX; inline math Cmd/Ctrl+Shift+M), table, layout (two-column with Standard/Wide/Full width and Columns/Grid modes, group block, horizontal line). [V]
- Object blocks reference an object (create via + or /, reuse via @) with views: inline, small card, wide card, embed (in-place editing = transclusion); some types add views (image squares, full-width). [V]
- Slash-command shorthand: `/bullet`, `+1` for H1, `/blue` for background, `/code`; block selection via drag-rectangle or Cmd/Ctrl+Shift+Click; block menu via six-dot handle. [V]
- Headings: `/heading 1` or markdown `##`; custom heading sizes/fonts not supported. [V]

## 4. Collections, tags, labels (organization triad)

- Collections: manual groups within a single object type; an object can be in multiple collections; collections cannot nest; not for cross-type grouping (use tags) and not for rule-based membership (use queries). Deep nesting urges are a documented smell pointing to properties/queries or a new type. [V]
- Tags: cross-type topic keywords; tag pages are views (list/table/wall/gallery/embed), not writable notes; tags cannot link to each other; "related tags" are computed from shared context; tag views embeddable with independent local filter/sort; tags have searchable aliases; merge tags re-points all uses. Docs advise against tags that duplicate types (#meeting) or entities (#acme-corp → use an object). [V]
- Guidance summary: object types = what it is; labels = fixed categories within a type; collections = hand-built lists within a type; tags = themes across types; queries = rule-based auto-updating lists. [V]

## 5. Proposal-marked Learning Hub hints

- (proposal) Typed objects with per-type dashboards and built-in hygiene sections (untagged, no backlinks, not in a collection) make knowledge-base maintenance a first-class UI concern.
- (proposal) Composable block interfaces (a block is text + toggle + list + checkbox, not a distinct block type per combination) reduce block-type explosion.
- (proposal) The types/labels/collections/tags/queries decision guidance is a teachable, opinionated organizing taxonomy worth adapting.
- (proposal) Property type conversion that keeps the original property for review is a safe-migration pattern.

## 6. Proposed acceptance checks

- [ ] Converting an object to another type shows a property-mapping comparison before committing.
- [ ] Merging two objects repoints inbound links and unions list properties.
- [ ] A to-do block is not a Task and does not appear in the task dashboard until converted.
- [ ] A collection refuses objects of a different type and refuses nesting.

## 7. Overlap with delivered chunks

- Duplicates: object blocks with embed/transclusion overlap Tana references (chunk 24) and Roam block refs (chunk 19) conceptually — counted as Capacities-distinct semantics (views per block, NOTES content property). Properties/labels overlap Tana fields (chunk 24) and Obsidian properties conceptually; distinct here: default-vs-normal split, conversion-with-review, no URL type. Tags overlap every prior product's tag chunk; distinct here: tag pages as non-writable views, computed related tags. Distinct semantics counted: object-type system with dashboards, basic-type auto-surfacing, merge semantics, block interface composition, organization-triad guidance.

## 8. Sources

- https://docs.capacities.io/reference/content-types [V]
- https://docs.capacities.io/reference/blocks [V]
- https://docs.capacities.io/reference/collections [V]
- https://docs.capacities.io/reference/properties [V]
- https://docs.capacities.io/raw/reference/tags.md [V]
