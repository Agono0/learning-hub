# 61 Planned Obsidian-core surfaces (PR-A live preview, PR-B links)

Header: written against `origin/main` `ada9df660bd5523b1b1ab20bf23e788acc38651b` and the spec branch tip `bbc9d5bcf65bdd2e4e5213ca285fcba2457b4193`. Template: `../00-entry-template.md`. Code paths are verified against that main commit, because the spec branch tree is an older snapshot of the code. Nothing in this folder is shipped. Every entry here describes a surface that does not exist on main yet, so it is marked PLANNED and its baseline mark is `[ ]` unless a rule names a line of code that does exist.

## Why this folder exists

The Obsidian-core work is split into two code PRs. Bundle A is the live-preview editing surface. Bundle B is the wikilink bundle (fragments, embeds, unlinked mentions, rename, link graph), opened as draft PR #319 on branch `feat/links-graph`. The product target for links lives in `05-linking-knowledge` and the editor target in `02-editor-blocks`, written by their own lanes. This folder holds the delivery shape of the two bundles only: what each one changes in real files, which rules it must keep, and what it leaves open. It is a handoff for the implementer, not a second copy of the product spec.

The folder is numbered 61 because 50 to 60 hold the as-built handler folders and the page folders that grew out of them, and a planned stub inside an as-built folder would be misread as shipped.

## Status legend

| Mark                 | Meaning                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------ |
| PLANNED, not shipped | No code on main. The entry says whether a branch exists.                                                     |
| Branch only          | Code exists on the named branch at the named commit and is not on main. The entry says so in its first line. |
| Shipped              | Moved out of this folder. The id stays and the entry moves to its area folder or to `50-handlers-as-built`.  |

A branch commit is evidence of a shape, not of a shipped feature. Nothing in this folder was run. Every rule was read in code or is marked `proposal`.

## What exists on main today, so the gap is plain

- The page body editor is one Markdown textarea: `apps/web/src/components/pages/PageWorkspace.tsx` lines 476 to 489, saved by one button through `PATCH /api/pages/[id]` at lines 491 to 506. There is no preview mode, no block surface and no inline rendering in that editor.
- The notes screen is a second Markdown textarea with a toolbar: `apps/web/app/notes/page.tsx` line 356.
- A read-only renderer exists but the editor never uses it: `apps/web/src/ui/Markdown.tsx` (react-markdown, GFM, KaTeX math, raw HTML not rendered, per-block `dir="auto"`).
- The inline tokenizer reads and writes `[[Title]]` and `[[Title|alias]]` only: `packages/core/src/blocks/markdown-inline.ts` lines 149 to 157 (write) and 367 to 381 (read).
- The link index stores one row per inline occurrence with `kind` `page` or `block` and a `rawTarget`, and has no heading, block-anchor or embed column: `packages/core/src/pages/links.ts` lines 6 to 16, `packages/db/src/schema.ts` lines 3355 to 3372.
- Backlinks are read from that index and shown on the page: `packages/db/src/repos/page-links.ts` lines 41 to 59, `PageWorkspace.tsx` lines 612 to 635.
- A page title change rebuilds the index but rewrites no other page's text: `packages/db/src/repos/pages.ts` lines 154 to 215 (rebuild at line 209).
- `/api/graph` is the learning knowledge graph of notes, ideas, skills and cards (`apps/web/src/server/handlers/graph/route.ts`), not a page-link graph.

## Evidence for the two bundles

| Bundle            | Evidence                                                                                                                   | State                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| PR-B links        | Branch `feat/links-graph` at `13612dd2614bb5d9f17b19a8b7c1621f7b4b4f09`, draft PR #319, 14 files, +547 / -22 against main. | Branch only. Its own PR body lists the missing API routes and UI.              |
| PR-A live preview | No branch, no PR and no commit on main. Checked: no branch among the remote heads and no open PR holds a preview branch.   | Planned. No code to read, so its rules are proposals built on the files above. |

## Entries

| Id      | Title                                                         | Bundle | Status               |
| ------- | ------------------------------------------------------------- | ------ | -------------------- |
| OBX-101 | The editing surface: source mode and live preview             | PR-A   | PLANNED, not shipped |
| OBX-102 | What renders and what stays source                            | PR-A   | PLANNED, not shipped |
| OBX-103 | Caret, selection, composition and undo in a rendering surface | PR-A   | PLANNED, not shipped |
| OBX-201 | Fragment links: `[[Page#Heading]]` and `[[Page#^ID]]`         | PR-B   | Branch only          |
| OBX-202 | Embeds: `![[Page]]`                                           | PR-B   | Branch only          |
| OBX-203 | Unlinked mentions and the rename refactor                     | PR-B   | Branch only          |
| OBX-204 | Page link graph, local graph and orphans                      | PR-B   | Branch only          |

## Cross-references

- Editor target and its rules: `02-editor-blocks/17-editor-core-details.md` (BLK-278 document model, BLK-283 IME composition, BLK-284 autosave and dirty tracking, BLK-287 windowing), `02-editor-blocks/05-editing-operations.md` (today paste is a plain textarea insert).
- Link product target: `05-linking-knowledge/01-links-graph-canvas.md` (KNW-001 link index, KNW-002 backlinks, KNW-004 rename safety, KNW-005 transclusion, KNW-010 note graph), `05-linking-knowledge/14-wiki-link-syntax-and-autocomplete.md` (KNW-280 to KNW-287).
- As-built handlers for other areas: `50-handlers-as-built/`. No entry there covers pages or links.

## Rules for this folder

1. One bundle per file. A rule that the branch code already enforces is quoted from the file and line; a rule we add is marked `proposal`.
2. Do not tick a box here. The tick belongs to the entry in the area folder once the code is on main, and the note in this folder then says where it moved.
3. Keep the branch commit in the entry. A later commit on the branch makes a rule here stale, so the reader can tell which commit was read.
4. No numbers from a competitor are adopted. Any limit that is ours is marked `proposal`.
