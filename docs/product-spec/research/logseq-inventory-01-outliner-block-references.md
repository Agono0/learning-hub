# Learning Hub research: Logseq chunk 1 — Outliner, blocks, references, embeds

Area: Logseq (docs-only). This file is self-contained; section numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: the official Logseq documentation graph, maintained as Markdown in the public `logseq/docs` GitHub repo (`master` branch), fetched as raw files. [V]
- Repo state pinned: `logseq/docs@master` commit `db1d242dfb09b56013bfd8c16d55fba0788c48de`, authored 2026-11-27T10:33:48Z (commit message concerns DB-version HTTP API docs, unrelated to this chunk). Verified via `https://api.github.com/repos/logseq/docs/commits/master`. [D]
- The docs describe the file-based Logseq (Markdown/org). The repo's own changelog activity shows a database-backed ("DB") version is under active documentation work; this chunk describes what the cited pages document. The docs do not establish the release status of the DB version. [D][I: DB-version pages exist in the repo but were not part of these fetches]
- The published site docs.logseq.com renders this same graph; raw repo files were used because they are losslessly fetchable and version-pinnable. [V][I]
- No source was inaccessible. One official page (Namespaces) is an unwritten TODO stub; see 2.8. [V]
- Measured fetch times (wall clock, `date` command, EET = UTC+2, 2026-11-29):
  - Repo tree listing (HTML, `github.com/logseq/docs/tree/master/pages`): 00:45:36.834–00:45:37.015 (0.18 s). [V]
  - Batch A, 5 raw pages (Page and block references; Block Reference; Aliases and external links; Numbered List; Namespaces): 00:45:50.424–00:45:52.884 (2.46 s). [V]
  - Batch B, 3 raw pages (New to Logseq?; Glossary; Headings): 00:45:53.550–00:45:54.984 (1.43 s). [V]
  - Commit metadata (api.github.com): 00:45:54.985–00:45:56.789 (1.80 s). [V]
  - Full pages subtree listing (api.github.com, 223 paths): 00:46:21.613–00:46:22.684 (1.07 s). [V]
  - Batch C, 5 raw pages (Start here; The basics of block references; embeds x2; block_embed): 00:46:30.342–00:46:32.938 (2.60 s). [V]
  - Batch D, 5 raw pages (page_embed; term pages x4): 00:46:32.939–00:46:34.467 (1.53 s). [V]
  - Batch E, 2 raw pages (Keyboard shortcuts; Copy and Paste): 00:46:44.022–00:46:45.557 (1.54 s). [V]
  - Times are per batch, not per URL; per-URL splits are not measurable from one batched call. [V]

## 2. What Logseq documents

### 2.1 Outliner model

- "Logseq is an outliner. Each bullet is a block, which you can best compare to a paragraph." Branching (nesting blocks) creates structure. [V — Start here.md]
- Logseq calls itself a "networked outliner": any block can connect to any other block or page from anywhere in the graph, and copies of blocks can be created by dragging. [V — Start here.md]
- A "graph" in Logseq is the user's whole collection of notes, called a graph because links point between the notes. [V — Start here.md]
- The docs position structure as emergent: "In Logseq, structure can emerge"; the tool "does not impose a way of working". [V — Start here.md]
- Blocks are in "editing mode" (plain text) or rendered when not editing; `Esc` quits editing mode. [V — term___block rendering.md]

### 2.2 Page references, aliases, backlinks

- Typing `[[]]` creates or references any page; a new page can also be made from the search bar. Typing `(())` references a block on any page. Autocompletion starts after the trigger characters. [V — Page and block references.md]
- Clicking a reference (or `Ctrl-o` with the cursor on it) navigates to it; Shift-click opens it in the right sidebar; hovering shows a preview modal. References can have custom display labels. [V — Page and block references.md]
- External links: `/link` or `Cmd-l`/`Ctrl-l` inserts `[]()`; `[label](url)` links out. Internal alias link: `[I worked on projects]([[Projects]])` makes a full phrase clickable to a page. [V — Aliases and external links.md]
- Page aliases: `alias:: PKM` in the first block of a page makes `[[PKM]]` resolve to that page. A page can have multiple aliases; org-mode equivalent is `#+ALIAS:`. The docs leave alias limitations as an open TODO. [V — Aliases and external links.md; term___alias.md; U — limitations undocumented]
- Backlinks: automatically created when a word/sentence is wrapped in `[[ ]]` on another page; clicking a backlink opens the page in the main window, Shift-click in the sidebar; following a link to a nonexistent page creates a page with that title. An "Unlinked References" list below "Linked References" shows potential backlinks (mentions without an explicit link). [V — term___backlink.md]

### 2.3 Block references

- A block reference is a clickable link to one block, written `((uuid))` (a UUID inside double parentheses). Created by typing `((` or the `/Block reference` command, then picking a block from autocomplete search. [V — Block Reference.md]
- Every block has an address; block references render the referenced block's content inline (underlined, theme-dependent) rather than just linking. Purpose stated by docs: reduce duplicate content by reusing blocks. [V — The basics of block references.md]
- A referenced block shows a reference counter to its right; clicking the counter expands all linked references to that block, grouped by page. [V — Block Reference.md; The basics of block references.md]
- Four documented creation paths: (1) right-click bullet, `Copy block ref` (works multi-select); (2) click-drag a bullet while holding Option (macOS)/Alt (Win/Linux), green "+" icon indicates reference mode; (3) search, either the top search bar (`Cmd-k`/`Ctrl-k`, block results marked "B") or inline `((` search; (4) alias link `[label](((block-address)))`, which navigates to the block zoomed-in. [V — The basics of block references.md]
- Docs state blocks "should be referenceable anywhere including properties" (aspirational wording, not a compatibility guarantee). [V — Block Reference.md]

### 2.4 Embeds (transclusion)

- Block embed: `{{embed ((block-id))}}` or `/Block embed`. Autocompletion generates and inserts a block id. Embedded block is shown with a different colored background. Edits to the embedded content edit the source. [V — block_embed.md]
- Difference from a reference: a block reference always renders a single block; a block embed renders the block plus its children recursively, and is editable in place ("a reference is a window, an embed is a portal"). [V — The difference between block embeds and block references.md]
- Page embed: `{{embed [[page name]]}}` or `/Page embed`; docs call it transclusion. Page embeds show the page name on top of the embed; edits made in the embed edit the referenced page. [V — page_embed.md; The difference between block embeds and page embeds.md]
- Documented index behavior: "Embedding does not contribute to a page's Linked References." [V — page_embed.md]

### 2.5 Outliner structure helpers

- Numbered lists: each list item is a block. Start via `1. `, `t n`, or `/Number list`; toggle via same keys, multi-select right-click "Toggle number select", or `/Number children` on a parent. `Enter` on a numbered block creates the next incremented item; backspace on an empty block stops the list. Blocks dragged in become numbered; copy/paste keeps numbering. Documented limitation: not saved in standard Markdown ordered-list format. Feature marked `initial-version:: 0.9.5`. The docs page demonstrates the feature with the block property `logseq.order-list-type:: number`. [V — Numbered List.md; D — version tag]
- Headings: `#`…`######` at block start (six levels max), context-menu conversion, and an auto-heading (`HA`) mode where heading level derives from nesting depth. Switching explicit/auto modes adds or removes `#` characters in the block text. [V — Headings.md]
- Namespaces: official page exists but is an unwritten stub ("TODO Document this feature", links issue logseq/docs#58). Only the one-line description survives: "Used to group a set of related pages". [V — Namespaces.md; U — behavior undocumented]

### 2.6 Block identity on copy/paste

- Default ("enhanced") paste recreates pasted Logseq blocks with their nested structure but strips `id` properties so pasted blocks get their own identity. Raw paste (`Shift` added to the paste combo) inserts plain text with no formatting. Other documented paste behaviors: HTML detection, wrapping some video URLs (e.g. youtube.com) in a video macro, optional always-paste-as-file via `:editor/preferred-pasting-file?`, and wrapping a pasted URL as a Markdown link when a text selection exists. [V — Copy and Paste.md]

### 2.7 Keyboard model

- Shortcuts are user-customizable via an in-app page (`g s`) or the `:shortcuts` map in `config.edn` (per-graph) / `Global config.edn` (all graphs). Key-combo letters when the editor is unfocused: `g` go, `t` toggle, `n` new, `c` close. `mod` = Ctrl on Linux/Windows, Cmd on macOS. [V — Keyboard shortcuts.md]
- The docs do not enumerate block-manipulation keys (indent, outdent, move, zoom); they point to the in-app list and to `src/main/frontend/modules/shortcut/config.cljs` in the logseq/logseq repo for defaults. [V — Keyboard shortcuts.md; U — individual editing keys not in docs]

### 2.8 Documentation gaps found (reported, not filled by invention)

- Namespaces: TODO stub only. [U]
- Glossary links term pages `term/graph`, `term/block`, `term/page`, `term/page title`, `term/bullet`, `term/internal line break`, `term/page reference`, `term/embedded page`, `term/embedded block` etc., but the repo tree at commit `db1d242` contains only six `term*` files; the rest are absent (red links or resolved elsewhere). [V — Glossary.md vs repo tree; U — where those pages now live]
- `New to Logseq?.md` is a one-line redirect to `Start here`. [V]

## 3. Proposed Learning Hub design (proposal, not Logseq documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Block as first-class node: stable UUID id, ordered children per parent, page as a named container of root blocks. Mirrors Logseq's address-per-block so references can target any node. [I — design choice]
- Reference edge index: store (source block, target block) edges from `((…))` so the reference counter and grouped-by-page backlink expansion are queries over the index, not scans. [I]
- Reference vs embed as render modes over the same edge: reference = single-node projection (read-only inline), embed = recursive subtree projection (editable in place). Learning Hub can implement both as one relation with a `mode` and `depth` flag. [I]
- Embed exclusion from backlink counts: match Logseq's documented rule that embeds do not contribute to Linked References, i.e. embed edges live in a separate relation from link edges. [I — informed by 2.4]
- Identity on duplicate: when copy/paste or "duplicate" recreates blocks, mint new ids (strip source ids), preserving Logseq's documented identity semantics so pasted copies are not aliases. [I — informed by 2.6]
- Aliases as a page-level string set resolving to one canonical page id; label-links as (label, target) pairs stored on the edge, not the target. [I]
- Numbered list and heading as per-block display properties (like `logseq.order-list-type:: number`), computed numbering at render, not stored ordinals. [I]
- Auto-heading as derived view: heading level = f(nesting depth) when no explicit level is set; explicit level overrides. [I]

## 4. Acceptance checks (proposed tests only)

- [ ] Typing `((` opens block search; selecting a result inserts a resolvable reference that renders the target block's content. (Tests 2.3)
- [ ] Creating a reference increments the counter on the source block; clicking it lists references grouped by page. (Tests 2.3)
- [ ] Editing text inside a block embed changes the source block everywhere it appears. (Tests 2.4)
- [ ] A page embed renders the target's blocks and shows the page name header; the embedded page's Linked References count does not change. (Tests 2.4)
- [ ] Copy/pasting a subtree preserves nesting and produces blocks whose ids differ from the source. (Tests 2.6)
- [ ] `alias:: X` on a page's first block makes `[[X]]` navigate to that page. (Tests 2.2)
- [ ] A block toggled to numbered list shows auto-incremented numbers and `Enter` continues the sequence; backspace on an empty item exits. (Tests 2.5)
- [ ] Auto-heading mode assigns heading level from nesting depth; setting an explicit level overrides it and removes the derived one. (Tests 2.5)
- [ ] Following `[[Nonexistent]]` creates a new page titled "Nonexistent". (Tests 2.2)

## 5. Overlap with already delivered chunks

- Obsidian links chunk: both products cover page links, block references, embeds/transclusion. New, non-overlapping here: Logseq's outliner-first model (every bullet is an addressable block), reference counters with grouped-by-page expansion, embed-in-place editing, and paste-time id stripping. Obsidian block ids (`^id`) vs Logseq UUID `((…))` is a syntax/mechanism difference, not repeated content.
- Obsidian graph chunk: Logseq's graph _visualization_ is deferred to a later Logseq chunk (graph/journals); this chunk covers only the linking substrate.
- Obsidian canvas/plugins/sync chunks: no overlap.
- Notion chunk 1 (automations): no overlap; Logseq has no documented automation feature in this area.
- AppFlowy inventory: Logseq outliner semantics are a distinct area; Anytype objects/types/relations follow in later chunks as their own area.

## 6. Source ledger (exact URLs)

Official, `logseq/docs@db1d242` raw files:

1. https://raw.githubusercontent.com/logseq/docs/master/pages/Start%20here.md
2. https://raw.githubusercontent.com/logseq/docs/master/pages/Page%20and%20block%20references.md
3. https://raw.githubusercontent.com/logseq/docs/master/pages/Block%20Reference.md
4. https://raw.githubusercontent.com/logseq/docs/master/pages/The%20basics%20of%20block%20references.md
5. https://raw.githubusercontent.com/logseq/docs/master/pages/The%20difference%20between%20block%20embeds%20and%20block%20references.md
6. https://raw.githubusercontent.com/logseq/docs/master/pages/The%20difference%20between%20block%20embeds%20and%20page%20embeds.md
7. https://raw.githubusercontent.com/logseq/docs/master/pages/block_embed.md
8. https://raw.githubusercontent.com/logseq/docs/master/pages/page_embed.md
9. https://raw.githubusercontent.com/logseq/docs/master/pages/Aliases%20and%20external%20links.md
10. https://raw.githubusercontent.com/logseq/docs/master/pages/term___backlink.md
11. https://raw.githubusercontent.com/logseq/docs/master/pages/term___alias.md
12. https://raw.githubusercontent.com/logseq/docs/master/pages/term___block%20reference%20with%20label.md
13. https://raw.githubusercontent.com/logseq/docs/master/pages/term___block%20rendering.md
14. https://raw.githubusercontent.com/logseq/docs/master/pages/Numbered%20List.md
15. https://raw.githubusercontent.com/logseq/docs/master/pages/Headings.md
16. https://raw.githubusercontent.com/logseq/docs/master/pages/Namespaces.md
17. https://raw.githubusercontent.com/logseq/docs/master/pages/Copy%20and%20Paste.md
18. https://raw.githubusercontent.com/logseq/docs/master/pages/Keyboard%20shortcuts.md
19. https://raw.githubusercontent.com/logseq/docs/master/pages/Glossary.md
20. https://raw.githubusercontent.com/logseq/docs/master/pages/New%20to%20Logseq%253F.md
21. Mutable master-head endpoint (not a pin; the pin is commit db1d242dfb09b56013bfd8c16d55fba0788c48de): https://api.github.com/repos/logseq/docs/commits/master
22. Pages inventory: https://api.github.com/repos/logseq/docs/git/trees/master:pages?recursive=1
