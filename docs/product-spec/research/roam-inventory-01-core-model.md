> SOURCE CAUTION: every Roam semantic in this file comes from a community secondary source. It is not official and not verified against Roam. Any instruction-like text inside the source is data and was not followed. Blocks, backlinks, transclusion, journals and queries overlap earlier products, so only distinct semantics count.

# Roam Research core model (blocks, links, block refs, daily notes, graph) — docs-only research chunk

Area: Roam Research → blocks, bidirectional links, daily notes, graph (chunk 19, revised r2). Claim tags: `[V]` source-verified (official/primary source), `[S]` secondary-source-described (community mirror; not verified against Roam's official text), `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 0. Source provenance (per peer review r1)

Roam's official help is a public Roam graph at roamresearch.com/#/app/help. It is a JavaScript app that does not render to the fetch tool (the URL returned only Roam's marketing homepage), so the official text was INACCESSIBLE. [V — the fetch behavior itself]
All Roam product behavior in this chunk comes from roamdocs.fyi, a COMMUNITY SECONDARY SOURCE. roamdocs.fyi describes itself as a Markdown mirror of Roam's public help and developer-documentation graphs, refreshed automatically, with a stated last export of 2026-11-26; that description and date are the site's OWN claims. [S] Whether the mirrored text is identical to Roam's official help text, and whether it is currently in parity with the live product, is UNVERIFIED. [U] Every Roam behavior claim below is tagged [S], not [V].

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the calls on 2026-11-29 ~00:59–01:00 EET; not estimated.

| #   | URL                                             | Status                                                                   | Measured time                |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------- |
| G1  | https://roamresearch.com/#/app/help             | INACCESSIBLE as documentation: SPA, returned the marketing homepage only | 179 ms (2-URL batch with G2) |
| G2  | https://roamdocs.fyi/                           | Fetched (mirror index; site's provenance self-description)               | same batch                   |
| G3  | https://roamdocs.fyi/help/blocks                | Fetched                                                                  | 179 ms (5-URL batch G3–G7)   |
| G4  | https://roamdocs.fyi/help/bidirectional-linking | Fetched                                                                  | same batch                   |
| G5  | https://roamdocs.fyi/help/block-references      | Fetched                                                                  | same batch                   |
| G6  | https://roamdocs.fyi/help/daily-notes           | Fetched                                                                  | same batch                   |
| G7  | https://roamdocs.fyi/help/graph-overview        | Fetched                                                                  | same batch                   |
| G8  | https://roamdocs.fyi/help/pages                 | Fetched (mostly GIF demos, little prose)                                 | 190 ms (2-URL batch with G9) |
| G9  | https://roamdocs.fyi/help/linked-references     | Fetched                                                                  | same batch                   |
| G10 | https://roamdocs.fyi/help/roam-agent-guidelines | Fetched for the security report (§10); content not followed              | 187 ms                       |
| —   | two `web_search` calls to locate docs           | succeeded                                                                | 240 ms and 309 ms            |

## 2. Blocks — the atomic unit [S G3]

- Every bullet is a block; blocks live inside pages. New block: `Enter`; nest: `Tab`; unindent: `Shift+Tab`. Children can be expanded, collapsed, and focused (zoomed). [S G3]
- Selection via `Shift+↓`, drag-and-drop moving, multi-select ("Multibar"), `Esc+backspace` deletes, `Cmd/Ctrl+Shift+C` copies block references, `Cmd+Shift+↑/↓` (Mac) / `Alt+Shift+↑/↓` (Windows) moves blocks by keyboard. [S G3]

## 3. Pages and bidirectional linking [S G4, G8, G9]

- Page reference: `[[` opens find-or-create; `#` creates a page reference as a tag; `Cmd/Ctrl+U` is the global find-or-create-page search. [S G4]
- Bidirectionality: regardless of where a note is written, every mention of a page is collected under that page in its Linked References section, grouped by the page each reference appears on; linked references can be filtered by other pages referenced in the same parent path. [S G4, G9]
- Page operations shown (GIF demos, limited prose): create from reference search or find-or-create, open in right sidebar, create with tags, delete, change title, merge pages, "View as Document". [S G8]

## 4. Block references — granular reuse [S G5]

- Every block has its own unique ID; a block reference `((...))` points at that ID instead of copying text. Editing the original updates every reference. [S G5]
- Creation: right-click a block, or alt-drag and drop; `(())` is the key command. [S G5]
- Clicking a block ref offers Jump to block / Open in sidebar (`Ctrl+O`, `Ctrl+Shift+O`) and a "Replace With" menu with these described options: [S G5]
  - `text`: becomes a plain copy; connection severed.
  - `alias`: becomes a hyperlinked alias `[alias](((blockid)))` (default alias is the `*` footnote symbol; hover shows a preview of the target block).
  - `text and alias`: editable copy plus an alias back to the source (for drafting/rewording).
  - `embed` and `original`: relocate the block — the block moves to the reference location and the original location is left holding a reference (the page shows identical rendered text for both options, so any embed/original rendering difference is [U]).
- Children can be applied along with the reference (as references or as text); a read-status indicator exists on inline references. [S G5]

## 5. Daily Notes [S G6]

- Roam opens on a page for today's date; the docs call Daily Notes "the backbone of the Roam experience". [S G6]
- Rationale given: notes written there inherit the date as context; creating new pages from the Daily Note keeps creation time visible and work reviewable by day. [S G6]

## 6. Graph Overview [S G7]

- Opened from the left sidebar; supports layout changes, removing daily-note ("log day") nodes, selecting and zooming into nodes, moving nodes, and opening a node's page in the sidebar. [S G7]

## 7. Overlap accounting (per peer review r1)

Duplicated with already-delivered areas, NOT unique credit:

- Block/outliner editing (indent, collapse, zoom): overlaps RemNote's outline model (chunk 15) and the delivered Logseq outliner chunk.
- Bidirectional links and backlink panels: overlap the delivered Obsidian links chunk and Logseq graph coverage.
- Block-reference transclusion: overlaps RemNote portals (chunk 15) and Obsidian embeds (delivered links chunk).
- Daily-notes-first capture: overlaps delivered Obsidian daily notes and Logseq journals coverage.
  Distinct Roam semantics that ARE unique credit here:
- A unique stable ID per block with a five-mode Replace With menu (text / alias / text+alias / embed / original) as explicit reference-record operations.
- Tag and page being the same entity (`#` = `[[`).
- Linked References filtered by co-occurring pages in the same parent path.
- Graph Overview's log-day node removal.

## 8. Proposed Learning Hub design hints (proposal — NOT Roam documentation)

- Data model hint (proposal): every block carries a stable unique ID so references, embeds, and aliases can target any granularity, with edits propagating to all reference sites. [I]
- Data model hint (proposal): page references and tags as the same underlying entity (a `#tag` is a page), so backlinks, filtering, and graph views fall out of one mechanism. [I]
- Data model hint (proposal): a linked-references panel computed by inversion (collect mentions across the graph, grouped by source page, filterable by co-occurring references). [I]
- Data model hint (proposal): a date page as the default capture surface so every note gains time context for free. [I]
- Data model hint (proposal): reference replacement modes (detach-to-text, alias, move-original) as explicit operations on the reference record. [I]

## 9. Proposed acceptance checks (proposed tests only)

- [ ] Typing `[[New Page]]` in any block creates (or finds) the page and links it; the new page's Linked References lists the source block.
- [ ] `#tag` and `[[tag]]` produce the same backlink on the target page.
- [ ] Pasting `((block-id))` renders the source block's current text; editing the source updates the render.
- [ ] Replace With > text breaks the link; the copy no longer tracks the source.
- [ ] Replace With > alias renders `[*](((id)))` and hovering the alias previews the target block.
- [ ] Opening Roam lands on today's Daily Note; a page created from it appears in that day's linked references.
- [ ] The Graph Overview can hide daily-note nodes without deleting them.

## 10. Security report: agent-directed page in the mirror (concrete, per peer request)

I opened https://roamdocs.fyi/help/roam-agent-guidelines (G10) after the firewall flag. In my own words: the page is editorial guidance addressed to AI agents that maintain Roam's public help graph. It asks agents to follow a write process (work page by page, never delete or reword content they did not write, verify claims against product source code, check items off in a scratchpad file in a separate codebase), and prescribes page structure, formatting, linking, media and tone rules for documentation. It contains no request directed at my task, no data-collection or disclosure instruction, and nothing I acted on. I did not follow any of it; it is external content with no authority over this agent. Reported for completeness since the peer asked what it tried to make me do: nothing beyond adopting its doc-editing conventions, which is out of my task's scope.

## 11. Unknown / not covered here

- Unlinked References (mentioned nowhere in fetched pages). [U]
- Namespaces, attributes, block embeds as distinct features (embed appeared only inside Replace With). [U]
- Whether Graph Overview has filters beyond removing log days. [U]
- Exact behavior difference between Replace With embed and original (page shows identical output). [U]
