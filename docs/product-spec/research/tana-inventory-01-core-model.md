# Tana core model (nodes, references, supertags, fields) — docs-only research chunk

Area: Tana → supertags, fields (chunk 24). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown. Sources are Tana's own documentation domain (outliner.tana.inc) — primary source. Retrieval date 2026-11-29 is freshness metadata, not a version pin.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the calls on 2026-11-29 ~01:02 EET; not estimated.

| #   | URL                                                           | Status    | Measured time                                                      |
| --- | ------------------------------------------------------------- | --------- | ------------------------------------------------------------------ |
| T1  | https://outliner.tana.inc/learn/features/supertags            | Fetched   | 198 ms wall clock, 2-URL batch with T2                             |
| T2  | https://outliner.tana.inc/learn/features/nodes-and-references | Fetched   | same batch                                                         |
| T3  | https://outliner.tana.inc/learn/features/fields               | Fetched   | 198 ms wall clock, 3-URL batch with T4/T5 (search pages, chunk 25) |
| —   | one `web_search` call to locate docs                          | succeeded | 274 ms                                                             |

## 2. Nodes and references [V T2]

- Every bullet is a node; "everything is a node" — fields, views, commands, settings, workspaces, the daily page. [V T2]
- Every node gets a unique ID at creation (visible in copied links, e.g. `aXvnZWOpXAsU`); two same-text nodes with different IDs are different nodes. A node cannot appear twice as a child of the same list. [V T2]
- Single ownership: every node has exactly one owner (its parent in the outline) — a single source of truth. Mirror copies elsewhere are References: same ID, same data; editing any reference edits the original and all other references. Deleting a reference never deletes the original; if the original is trashed, references show a trashcan and can restore it. Ownership can move: `Bring referenced node here` (same workspace) or `Move to`/cut-paste across workspaces. [V T2]
- Nodes do not accept soft line breaks (atomicity principle). Text formatting: bold, italics, underline, strikethrough, code, highlight. Files (images/audio/video/PDF) attach to nodes. Nodes can be locked (`Lock node`). [V T2]
- Checkboxes are node metadata (Done + Done time system fields): three states (no checkbox / not done / done), toggled with `toggle-done`; special search keywords exist (chunk 25). [V T2]
- `/` on an empty node offers: search node, field, reference, image/file, heading, checkbox, live transcription (paid), more commands. `@` on an empty node creates a reference. [V T2]

## 3. Supertags [V T1]

- A supertag turns a node into a typed object ("is a", vs a field's "has a"). The tag applies to the whole node; the content IS the tag. All nodes with a supertag form a collection viewable as a table (each row a node, each column a field). [V T1]
- Create: `#` in any node (new tag is always the top suggestion), or command line "Convert to supertag" (turns the node + children into a definition). The definition is a node (sent to the Schema by default) holding name, template, commands. [V T1]
- Apply/remove: `#name` + Enter, hover-x, right-click, or "Add tag"/"Remove tag" commands; bulk add/remove across multi-selected nodes. Deleting a used supertag does NOT delete tagged nodes — they show a trash-can icon ("Tana will never delete data indirectly associated with an element you delete"). [V T1]
- Supertag page: clicking a tag opens a page defaulting to a table of all instances, with tabs and configurable views; columns added here can be saved to the template via a suggestion. [V T1]
- Template configuration: default fields and nodes applied on tagging; default field values; pinned fields (shown on top of instances, at the top of filter/sort/group/display menus and in the filter toolbar); search nodes contextual to the instance; per-tag colors (12 + grey); "Used X times" stats. [V T1]
- Extend (inheritance): a supertag can extend another — template items project down, cannot be moved/deleted in the child, but the child can add fields/nodes and override default values (example: Design task extends Task with a preset Project). [V T1]
- Optional fields: kept out of the template but suggested via a button next to the tag, a temporary suggested-fields widget (disappears after 24h), or slash command; adding the same ad-hoc field twice under the same tag auto-adds it as optional; AI suggests fields for new supertags. [V T1]
- Show as checkbox + Done state mapping: two-way binding between the checkbox and one or more field values. [V T1]
- Base tags: a fixed set of semantic object types (Meeting, Task, Organization, Person, Location, Project, Topic, Event, Article, Memo, Reflection, Day, Week) mainly to help AI recognize node types; they unlock type-specific options (audio-enabled meeting tags with one-click botless live transcription, a Meeting agent section, calendar-sync typing). Marked work in progress. [V T1, D]
- AI and Commands on supertags: custom autofill (title/fields/description from a prompt, with field exclusions); audio-enabled supertags (voice memo → transcription on every tagged node, optional post-process command); command buttons on tagged nodes (primary context = the tagged node); event triggers (on capture, on added, on removed, on checked, on unchecked — NOT fired for API-driven tag changes, since API actions aren't recorded as user actions); AI instructions for auto-tagging; voice-chat persona config (iOS Early Access). [V T1, D]
- Build title from fields: title expressions `${field name}`, `${name}` escape for editable title prefix (otherwise locked), `${field|30…}` max length, `${field|?}` empty-placeholder control, list fields include all values, system attributes (`${cdate}`, `${mdate}`, `${sys:owner}`, `${sys:doneTime}`, etc., UTC), simple HTML formatting. [V T1]
- Default child supertag (also settable on any node via Configure node); related-content layout; merging duplicate supertags. [V T1]

## 4. Fields [V T3]

- Fields are named attributes ("has a"); a field has a definition node (name, type, config) plus values; the definition lives where first created unless moved to the Schema (recommended; schema-owned definitions have search priority). Deleting a used field definition leaves trash-icon markers, not data loss. [V T3]
- Nine field types: Plain, Options (preset, sourced from nodes/references/search nodes, auto-collect on by default), Options from supertag (formerly "Instance"; new values are prompted to be tagged), Date (links to Day nodes), Number (min/max validation, table calculations), Tana user, URL, Email, Checkbox (Yes/No output). Validation warns but does not block. [V T3, D — the User→Tana user rename is noted "Week 7 / 2024"]
- Auto-initialize (context-aware fill when a supertag is applied; NOT live-updating, only fires on tagging, not on moving nodes): value from ancestor with this field; ancestor with this supertag; random node with this supertag; current date; date of ancestor day node; current user (stub). [V T3]
- Other per-field config: Required (visual warning only), Hide field (never / when empty / when not empty / when default / always, with a Collapse hidden fields preference and Option-click quick hide), audio-enabled field (realtime transcription into the field), AI instructions, AI-enhanced field, Used-in stats, command buttons, pagination size (default 100). [V T3]
- Semantic function "Part of" (experimental; on Options/Options-from-supertag fields): builds a strict single-parent tree with breadcrumbs; the `COMPONENTS REC` search operator walks it recursively at any depth; docs advise small slow-growing trees (geography, org charts) and warn it slows on large trees; a separate ordinary "use" field points records into the tree. [V T3, D]
- System fields: calculated per-node properties; system-defined Date field (calendar drag) and Due date field. [V T3]

## 5. Overlap accounting (per peer standard)

Duplicated with delivered areas, NOT unique credit: outliner nodes ≈ Roam blocks / RemNote bullets (chunks 15, 19); references ≈ Roam block refs / RemNote portals (transclusion); supertag-page-as-table ≈ Notion databases / Obsidian Bases (delivered); field types ≈ Notion property types / Obsidian property types (delivered properties chunk).
Distinct Tana semantics that ARE unique credit: single-owner + mirror-reference model with ownership transfer commands; supertag extension (template inheritance with projection rules); optional-fields lifecycle (twice-ad-hoc promotion, 24h suggestion widget); done-state↔field two-way mapping; base tags as AI-recognition hints gating features (meeting agent, transcription); title expressions with system attributes; auto-initialize context functions (ancestor inheritance, random-node, ancestor-day-node date); Part of semantic trees with recursive retrieval; field-definition nodes and the Schema.

## 6. Proposed Learning Hub design hints (proposal — NOT Tana documentation)

- Data model hint (proposal): one atomic node type with a unique ID and exactly one owner, reused as notes, fields, views, commands, and settings — references as ID-sharing mirrors. [I]
- Data model hint (proposal): tags as type definitions ("is a") carrying a field template ("has a"), so tagging a node instantiates a typed object; collections and table views fall out of the tag. [I]
- Data model hint (proposal): template inheritance between types with add-and-override-but-never-remove semantics. [I]
- Data model hint (proposal): context-aware field initialization at classification time (inherit from ancestors, sample random instances, bind to enclosing calendar day) rather than live formulas. [I]
- Data model hint (proposal): a declarative title expression computed from fields, with system-attribute access. [I]
- Data model hint (proposal): an explicit typed "part of" relation for recursive roll-up, kept distinct from generic references. [I]

## 7. Proposed acceptance checks (proposed tests only)

- [ ] Applying #task to a node populates its template fields; the same node appears in the #task page's table as a row.
- [ ] Editing a reference updates the original and every other reference; deleting a reference leaves the original intact.
- [ ] A child supertag inheriting from a parent shows the parent's fields; those fields cannot be removed in the child, but their default values can be overridden.
- [ ] Adding the same ad-hoc field under two nodes with the same tag promotes it to an optional field on the tag.
- [ ] Toggling a done-state-mapped checkbox flips the mapped field value, and vice versa.
- [ ] A date field auto-initialized to "date of ancestor day node" takes the enclosing daily note's date on tagging, and does not change when the node is later moved.
- [ ] A Part of search for a top node returns members at every depth of the tree.

## 8. Unknown / not covered

- Full node-properties/system-field table (linked, not fetched). [U]
- Meeting agent configuration detail; calendar sync detail. [U]
- Whether supertag extension is single- or multi-inheritance. [U]
