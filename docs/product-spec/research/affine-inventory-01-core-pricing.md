# Chunk 37 — AFFiNE: core model and pricing

Scope: block/page/edgeless model, databases-as-views philosophy, licensing/self-hosting, pricing and AI add-on. Sources: docs.affine.pro and affine.pro/pricing (official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown. Docs pages carry a "Last Updated: 2026/11/19" stamp. [D] AFFiNE's editor is MIT-licensed open source; sources are ideas only (no code copying per assignment).

## 1. Blocks and the two page modes

- Everything is a block (text line, shape, etc.); blocks carry content + meta and are abstract data — "what we are dealing with is normally the views of blocks"; the same block can be referenced/embedded/linked into multiple places and views (linked pages, synced notes, two-way links, block references). [V]
- Every doc has Page Mode (linear responsive page) and Edgeless Mode (limitless spatial canvas, any block at any size — mindmaps, presentations, visual collaboration). Blocks are interchangeable across modes. [V]
- Reading order is preserved across both modes (numbered notes in edgeless; order editable in the right sidebar; frames have their own order tab). Visibility controls decide which text blocks appear in which mode (e.g. slide text hidden from page mode). [V]
- Frames and groups: sets of shapes/blocks in edgeless mode; can also be inserted into page mode. [V]
- Basic blocks: text (italic/bold/underline/strikethrough), H1-H6 (not nested; toggleable planned), inline and fenced code with language highlighting, quote, divider, toggleable lists (bullets/numbered/to-do — no separate toggle-list type), cards/links (internal and external links treated equally, bookmarks, files, web pages). Markdown shortcuts throughout; slash menu; drag handles; block-type conversion preserves content/meta. [V]

## 2. Database philosophy

- A database is "a container managing a group of blocks"; a Page is a database (blocks in regular vertical sequence y), Edgeless is a database (blocks in x+y+z), Table view is a database (columns). The database is "a coordinate system" for observing block manifolds. Product-name etymology: AFFiNE = seeing unified blocks in arbitrary ways. [V]
- Create a database by selecting blocks (in doc; edgeless WIP). Views shipped: Table, Kanban; WIP: Card, List; planned: Calendar, Timeline, Map, Gallery, Stack. Page View and Edgeless View count as views; Frame/Group is an edgeless block collection. [V]
- Special transformations (philosophy, partly roadmap): edgeless↔page switching, database→group/frame, database→page/edgeless doc, each database row→its own page/edgeless, group/frame→database; to-do list→kanban conversion already cited in the blocks doc. [V][D: WIP/planned as retrieved 2026-11-29]

## 3. Distribution and licensing [V]

- Local-first design; self-hostable "with full features and no compromises"; MIT-licensed open-source editor with a source-available backend; runs in browser (app.affine.pro) and desktop apps. Docs pages are thin and partly WIP.

## 4. Pricing (affine.pro/pricing, "Pricing 2026") [V]

- Local FOSS: free, unlimited local workspaces/use/editing. Cloud Basic (free hosted): 10 GB storage, 10 MB max file, 3 members/workspace, 7-day Time Machine version history, 3 login devices.
- Pro: $6.75/month (billed annually, saves 15%): 100 GB storage, 100 MB max file, 10 members/workspace, 30-day Time Machine.
- Team: $10/seat/month: 100 GB + 20 GB per seat, 500 MB max file, multiple admin roles, priority support, lifetime personal usage.
- Self-hosted (hosted by you): unlimited local workspaces; the page also lists a Basic-like tier (100 GB, 100 MB, 10 members, 30-day history) — the page's self-host/cloud tier presentation is somewhat interleaved. [V, presentation ambiguity noted]
- AFFiNE AI add-on: $8.90/month billed annually — writing (draft, rewrite, tone, spelling/grammar, action items), "draw with you" (outline→presentation beta, content→structured mind maps), "plan with you"; auto-sort/auto-tag listed as Coming soon; privacy protection claimed. [V][D]

## 5. Proposal-marked Learning Hub hints

- (proposal) One block model with two first-class render modes (linear page ↔ spatial canvas) and preserved cross-mode reading order dissolves the doc-vs-whiteboard split.
- (proposal) "Everything is a database view of the same blocks" (page = y-sequence, edgeless = x+y+z, table = columns) is the most radical unification framing seen in this research line.
- (proposal) Per-mode block visibility controls let one source of truth serve both a document and a slide deck.

## 6. Proposed acceptance checks

- [ ] A block edited in edgeless mode reflects in page mode (same block).
- [ ] A to-do list converts to a kanban database preserving content.
- [ ] A text block hidden from page mode remains visible in edgeless.
- [ ] Self-hosted instance offers feature parity with cloud.

## 7. Overlap with delivered chunks

- Duplicates: blocks/two-way links overlap Roam (19), Tana (24), Capacities (29/30); kanban/table views overlap Capacities and Tana; whiteboard overlaps Heptabase (35) and Obsidian canvas. Distinct semantics counted: page/edgeless duality with preserved reading order and per-mode visibility, database-as-coordinate-system framing, MIT editor + self-host parity, Time Machine versioning tiers, row-to-page transformation concept. Docs are explicitly WIP in places; treated as philosophy statements, not shipped-feature confirmations [I].

## 8. Sources

- https://docs.affine.pro/ [V]
- https://docs.affine.pro/core-concepts/elements-of-affine/page-mode [V]
- https://docs.affine.pro/core-concepts/elements-of-affine/blocks [V]
- https://docs.affine.pro/core-concepts/elements-of-affine/blocks-with-databases [V]
- https://docs.affine.pro/core-concepts/elements-of-affine/frames-and-groups [V]
- https://docs.affine.pro/core-concepts/elements-of-affine/docs [V]
- https://affine.pro/pricing [V]
- Inaccessible: https://docs.affine.pro/core-concepts/elements-of-affine/edgeless-mode (CRAWL_NOT_FOUND; no dedicated edgeless page exists in the docs index)
