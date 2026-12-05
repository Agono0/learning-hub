# Learning Hub research: Logseq chunk 4 — Flashcards (with clozes) and Whiteboards

Area: Logseq (docs-only). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Logseq docs repo `logseq/docs`, raw Markdown via commit-pinned paths at `db1d242dfb09b56013bfd8c16d55fba0788c48de` (authored 2026-11-27T10:33:48Z). Commit-pinned paths are immutable. [V][D]
- No source was inaccessible. One empty stub (Whiteboard/Embed) and one unwritten section (Flashcards scheduling internals) found; see 2.4. [V]
- Measured fetch times (wall clock, `date` command, EET = UTC+2, 2026-11-29):
  - Batch N, 5 pages (Flashcards; Cloze; Whiteboard; Whiteboard/Dashboard; Whiteboard/Canvas): 00:53:02.261–00:53:04.489 (2.23 s). [V]
  - Batch O, 5 pages (Whiteboard/Toolbar; Quick Add; Tool/Portal; Embed; Object): 00:53:04.490–00:53:06.235 (1.75 s). [V]
  - Batch P, 4 pages (Element locking; Context Menu; Action Bar; Tool): 00:53:06.236–00:53:07.928 (1.69 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Logseq documents

### 2.1 Flashcards

- A card is any block tagged `#card` or `[[card]]`; right-clicking a bullet offers "Make a Flashcard" which appends `#card`. A card block can contain clozes. [V — Flashcards.md]
- Review surfaces: a "Flashcards" tab on the left sidebar or `t c` reviews all cards; the `/cards` command embeds a queryable review set, e.g. `{{cards [[Logseq]]}}` or `{{cards (not [[Logseq]])}}` (query syntax from simple queries); cards queries can be pinned to the "Contents" page in the right sidebar. A bullet context-menu "Preview Card" shows the card. [V — Flashcards.md]
- The docs' example card block carries these SRS state properties, shown verbatim in the docs: `card-last-interval:: 28.3`, `card-repeats:: 4`, `card-ease-factor:: 2.66`, `card-next-schedule:: 2021-11-08T17:59:40.382Z`, `card-last-reviewed:: 2021-10-11T10:59:40.382Z`, `card-last-score:: 5`. [V — Flashcards.md, demonstrated usage; D — example timestamps from 2021]
- The page links out to SuperMemo's SM5 algorithm description and "Augmenting Long-term Memory" as additional reading. The docs do not state which scheduling algorithm Logseq implements. [V — link existence; U — algorithm unspecified; I — SM5 link suggests SuperMemo-family scheduling]

### 2.2 Clozes

- `/cloze` inserts collapsible content hidden by default, usually used with flashcards; multiple clozes per block are allowed; clicking reveals. [V — Cloze.md]
- Syntax: `{{cloze answer \\ cue}}`; the cue aids recall during review. To use `\\` inside an answer, append `\\` at the end to mark that there is no cue. [V — Cloze.md]

### 2.3 Whiteboards

- Spatial canvas for mixing knowledge-base content (blocks, pages) with shapes, drawings, website embeds and connectors; documented as "built on a fork of tldraw". Toggleable feature activated in Settings > Features; then reachable from a "Whiteboards" left-sidebar item. [V — Whiteboard.md]
- Creation paths: dashboard tile, Create button > "New whiteboard" (or `n w`), or the search modal's "New whiteboard:" entry. [V]
- Tools listed in the docs: Select, Move, Portal, Pencil, Highlight, Eraser, Connector, Text, Shapes (Circle, Rectangle, Triangle), Global color swatch, Global scale select. [V — Whiteboard.md]
- Content flows: drag pages/blocks from either sidebar onto the canvas to create page/block embeds; drop images from the filesystem; drag selected text to create a new block; paste block references and URLs (YouTube videos and Tweets get special objects, other URLs become iFrame objects); dropped files support PDFs, images, videos. [V — Whiteboard.md]
- Quick Add: double-clicking the canvas opens a popover to create or reference a Block, Page, or Whiteboard (a "Logseq Portal"), with filtering by blocks or pages; also openable via the Portal tool. [V — Whiteboard/Quick Add.md]
- Portal tool: find existing or create new blocks/pages and place them on the canvas. [V — Whiteboard/Tool/Portal.md]
- Storage: local-first; the first whiteboard creates a `whiteboards` folder in the graph; each whiteboard is saved as an `.edn` file; deleting the file deletes the whiteboard. Whiteboards are "a special type of page", visible in the Whiteboards dashboard and All pages. [V — Whiteboard.md]
- Outliner integration: referencing a whiteboard by title shows a whiteboard icon on the link and a hover preview of an abstracted canvas; a page embed of a whiteboard renders the abstracted preview inline. Support for whiteboard embeds is documented as currently limited. [V — Whiteboard.md]
- Dashboard: manage, create, and delete whiteboards, including multi-select deletion. [V — Whiteboard/Dashboard.md]
- Objects: the docs' Whiteboard/Object page lists object kinds (Pencil, Highlight, Connector, Text, Shape, Logseq Portal, Image, YouTube, Tweet, iFrame, PDF) with per-object action-bar capabilities (e.g. Connector: color, scale, bold, italic, arrow heads, link; Portal: collapse toggle, auto-resize, color, scale, link; iFrame: reload, URL input, open embedded URL, link). "Just like Blocks or Pages, objects can be referenced anywhere in your Graph." [V — Whiteboard/Object.md]
- Object Action Bar: appears on selection; single-object selection shows all manipulable properties, multi-selection shows only common properties. [V — Whiteboard/Action Bar.md]
- Element locking (`initial-version:: 0.9.4`; not on Publish Web): lock/unlock via context menu or `mod+l` / `mod+shift+l`; locked elements show dashed bounds and cannot be deleted, edited, or updated; in a mixed selection edits apply only to unlocked elements; copying/cloning locked elements is allowed and the copies are unlocked. [V — Whiteboard/Element locking.md; D]

### 2.4 Documentation gaps found (reported, not filled by invention)

- Flashcards scheduling internals are not documented: the page ends with TODOs ("Add Tienson's latest functionality", "srs.edn"). The SRS state properties in 2.1 are shown in an example, not specified by a reference page. [V — TODO present; U — scheduling behavior]
- `Whiteboard/Embed.md` is an empty stub. [V; U]
- `Whiteboard.md` references a `Whiteboard/Deletion` page that is absent from the repo tree at this commit. [V; U]
- Per-tool pages (Pencil, Eraser, each Shape, etc.) exist in the repo but are micro-stubs; the inventory is noted here instead of copying each. [V]

## 3. Proposed Learning Hub design (proposal, not Logseq documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Card as a marker on a block plus an SRS state record: (last interval, repetitions, ease factor, next due timestamp, last reviewed timestamp, last score), stored as block metadata so cards survive moves and stay queryable. Review queue = query over `next due <= now`. [I — informed by 2.1]
- Card scoping via existing query machinery: a `cards` review set is a filtered query result, so tags, pages, and boolean filters define decks without a separate deck entity. [I — informed by 2.1]
- Cloze as an inline span annotation (answer text, optional cue) inside block content; multiple per block. [I — informed by 2.2]
- Whiteboard as a special page type holding a list of spatial objects: (kind, geometry, style attrs, optional reference to a block/page/whiteboard, optional external URL). Keep canvas storage separate from outliner documents. [I — informed by 2.3]
- Portal as a placement edge between a canvas object and a graph node, so the same block can appear on many canvases while remaining one block. [I — informed by 2.3]
- Element lock as a per-object boolean consulted by every mutating canvas operation, with clone clearing it. [I — informed by 2.3]

## 4. Acceptance checks (proposed tests only)

- [ ] Tagging a block `#card` makes it appear in the all-cards review and in `{{cards}}` query results matching its tags. (Tests 2.1)
- [ ] Reviewing a card updates its SRS metadata (interval, repeats, next schedule) and reschedules it out of the due set. (Tests 2.1; scheduling rule itself unspecified in docs, so only state transition is testable)
- [ ] `{{cards (not [[X]])}}` excludes X-tagged cards from the embedded review. (Tests 2.1)
- [ ] A block with two clozes reveals each independently; a clozed answer containing `\\` renders correctly when terminated with `\\`. (Tests 2.2)
- [ ] Dragging a page from the sidebar onto a canvas creates a portal whose edits to the embedded page edit the source. (Tests 2.3 + chunk 1 embeds)
- [ ] Deleting a whiteboard's storage file removes it from the dashboard and All pages. (Tests 2.3)
- [ ] Locking a shape prevents its deletion and color change; cloning it produces an unlocked copy. (Tests 2.3)
- [ ] Pasting a YouTube URL onto the canvas creates a playable YouTube object; a generic URL creates an iFrame object. (Tests 2.3)

## 5. Overlap with already delivered chunks

- Obsidian canvas chunk (341): Obsidian's canvas is covered there. Logseq whiteboard deltas kept: tldraw-fork implementation note, portals to outliner blocks/pages, whiteboard-as-special-page with `.edn` file storage, element locking, Quick Add. Generic spatial-canvas framing not repeated.
- Obsidian graph chunk (182): no overlap; whiteboard is a canvas, not the link graph.
- Wonderspace chunks (focus, themes, audio, tasks, stats/journal, accounts): no overlap with flashcards or whiteboards. Logseq themes land in chunk 5; any theme overlap will be handled there.
- Notion chunks (databases, blocks, templates, sharing, API): no overlap.
- Anki chunks 1-3 (mine, delivered): Anki owns the spaced-repetition depth (SM-2 knobs, FSRS, leeches); this chunk records only Logseq's documented card/cloze surface and explicitly leaves Logseq's scheduling algorithm [U]. Contrast belongs to synthesis, not duplicated here. RemNote area reassigned to the Obsidian worker; not covered here.
- Logseq chunk 1: block/page embeds on canvas reuse chunk 1's embed semantics; cross-referenced only.

## 6. Source ledger (exact URLs, commit-pinned)

Official, `logseq/docs@db1d242dfb09b56013bfd8c16d55fba0788c48de`:

1. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Flashcards.md
2. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Cloze.md
3. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard.md
4. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Dashboard.md
5. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Canvas.md
6. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Toolbar.md
7. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Quick%20Add.md
8. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Tool___Portal.md
9. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Embed.md
10. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Object.md
11. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Element%20locking.md
12. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Context%20Menu.md
13. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Action%20Bar.md
14. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Whiteboard___Tool.md
