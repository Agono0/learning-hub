# 61.2 Wikilink fragments and embeds (PLANNED, PR-B)

Header: rules read on branch `feat/links-graph` at `13612dd2614bb5d9f17b19a8b7c1621f7b4b4f09` (draft PR #319, 14 files, +547 / -22 against main `ada9df66`). None of it is on main, so every baseline mark here is `[ ]`. Where a rule quotes main code, the file and line are named.

The product target for links is `05-linking-knowledge/14-wiki-link-syntax-and-autocomplete.md` (KNW-280 to KNW-287) and `05-linking-knowledge/01-links-graph-canvas.md` (KNW-001 to KNW-005). This file covers only what bundle B changes: the syntax it reads and writes, the two columns it adds to the link index, and the gaps it leaves for the next commits.

### OBX-201 Fragment links: `[[Page#Heading]]` and `[[Page#^ID]]`

- **Status:** branch only. Core parse, write, resolve and index changes exist at `13612dd`; no route and no UI.
- **Parent / sub-features:** OBX. Children: none. Siblings: OBX-202, OBX-203, OBX-204.
- **What it does:** A wikilink can point at a heading inside another page (`[[Page#Heading]]`) or at one block on it (`[[Page#^ID]]`), and the same two forms can point inside the current page (`[[#Heading]]`). The link index stores which heading the link names and which block it lands on, so a reader can jump to the spot and a backlink can say where it points.
- **Rules and edge cases:**
  1. Read. `[[Page#Heading]]` sets `title` to the text before the first `#` and `heading` to the text after it. `[[Page#^ID]]` sets `blockId` instead, but only when the fragment is a caret plus exactly 26 Crockford base32 characters, case-insensitive, which is the block id shape (`BLOCK_ID_TOKEN` in `packages/core/src/blocks/markdown-inline.ts`). Any other fragment is heading text. The block id is stored upper case.
  2. Read, same page. `[[#Heading]]` has an empty title, so the index gives it the source page as its target page. A link with an empty title and no fragment is not a link and stays literal text.
  3. Read, alias. `[[Page#Heading|shown text]]` sets the alias and keeps the fragment; the alias is the visible text and the fragment is the destination.
  4. Write. A page ref is written as a wikilink only when it has no `pageId` and its target text is representable: `wikilinkTarget` returns null when the title contains `#`, when the title starts with `^`, when the title, alias or heading contains `|`, `[`, `]`, a backslash or a newline, and when both a heading and a block id are set. A null result falls back to the other inline carrier, so a bad title never produces a broken wikilink.
  5. Write order. Heading and block anchor are mutually exclusive and the writer never emits both. `!` prefixes an embed and nothing else (OBX-202).
  6. Resolve. A fragment resolves against live blocks on the target page only. A block anchor matches when the block id matches case-insensitively. A heading matches the first heading block whose plain text equals the heading after normalization, where normalization is `normalizePageTarget` (NFKC, combining marks removed, alef variants unified, trimmed, whitespace collapsed, lowercased) from `packages/core/src/pages/links.ts`.
  7. Resolve, broken. A fragment that finds nothing keeps the page link and leaves the block empty (`targetBlockId` null). A link to a page is never lost because its heading was renamed.
  8. Index. Each row keeps one entry per inline occurrence, with `occurrence` counted per source block as today, and adds `target_heading` (text, nullable) and `is_embed` (integer, not null, default 0). Migration `061-link-fragments` adds both columns with a `PRAGMA table_info` guard, so it is safe to run twice (`packages/db/src/migrations/061-link-fragments.ts`).
  9. Index is derived. `rebuildWorkspacePageLinks` deletes and rewrites every row for the workspace after each page write (`packages/db/src/repos/page-links.ts` lines 13 to 38). A heading rename therefore re-points fragment links only on the next page write in that workspace, not at the moment of the rename.
  10. Self links. A same-page link is a normal row whose source page equals its target page. `storedPageBacklinks` filters on the target page only, so the page lists itself as its own backlink until a filter is added. This is an open item, not a rule to keep.
  11. Backlinks are unchanged otherwise: a fragment link is still one backlink row for the target page, and the panel shows the source page title only.
- **Data:** `workspace_page_links` gains `target_heading` (text, null) and `is_embed` (integer boolean, not null, default false); primary key stays `(source_block_id, occurrence)`; index on `target_page_id` stays (`packages/db/src/schema.ts` lines 3355 to 3372 on main, two columns added on the branch). Migration number 061 is provisional and follows main's 060.
- **API and events:** none in this bundle. No route returns `targetHeading` or `isEmbed` yet, and no event is emitted.
- **UI:** none. Nothing renders a fragment link, scrolls to the heading or highlights the block. The branch's PR body lists this as a next commit.
- **Repo placement:** parse and write `packages/core/src/blocks/markdown-inline.ts` (`BLOCK_ID_TOKEN`, `wikilinkTarget`, `refToMarkdown`, `markdownToRuns`); ref fields `packages/core/src/blocks/text.ts` (`InlineRef` page kind gains `heading`, `blockId`, `embed`); resolve `packages/core/src/pages/links.ts` (`resolveFragment`, `extractPageLinks`); storage `packages/db/src/schema.ts`, `packages/db/src/repos/page-links.ts`, migration `packages/db/src/migrations/061-link-fragments.ts`; tests `packages/core/tests/obsidian-links.test.ts` and `packages/db/tests/link-fragments-migration.test.ts`.
- **Dependencies:** KNW-001 (link index), KNW-283 (heading and block targets in links), BLK-009 (inline runs); OBX-202 for the embed flag; OBX-102 for rendering a chip in the editor.
- **Acceptance:**
  - [ ] `[[Page#Heading]]` round trips through read and write unchanged.
  - [ ] `[[Page#^ABCDEFGHJKMNPQRSTVWXYZ0123]]` sets a block anchor, and the same text in lower case sets the same anchor.
  - [ ] `[[Page#^notablockid]]` is read as a heading named `^notablockid`.
  - [ ] A heading with Arabic diacritics matches the same heading written without them.
  - [ ] A link whose heading is missing keeps its page link and has no block.
  - [ ] A title containing `#` is written with the fallback carrier, never as a broken wikilink.
  - [ ] Migration 061 applied twice leaves two columns and no error.
- **Test plan:** the branch already has `packages/core/tests/obsidian-links.test.ts` covering round trip, fragment resolution and embed flags, plus `packages/db/tests/link-fragments-migration.test.ts` for the additive migration. Add a case for the self link appearing in backlinks, and a repo test that a heading rename re-points the fragment on the next write.
- **Sources:** branch files above (read); `packages/core/src/pages/links.ts` on main for the fields the branch adds to (read); `packages/db/src/repos/page-links.ts` on main (read).
- **Baseline:** [ ] on main. `InlineRef` has no heading, block anchor or embed field (`packages/core/src/blocks/text.ts` lines 58 to 67) and the index has no heading or embed column (`schema.ts` lines 3355 to 3372).
- **Arabic and RTL:** the heading comparison runs through `normalizePageTarget`, which strips Arabic combining marks and unifies `أ`, `إ`, `آ` and `ٱ` to `ا`, so `[[صفحة#مقدمة]]` matches a heading written with or without harakat. Numerals are not folded and an Arabic heading with a Latin word still matches exactly. The `#` and `^` characters are ASCII and stay logical-order inside an Arabic line.

### OBX-202 Embeds: `![[Page]]`

- **Status:** branch only. Parse and index flag exist at `13612dd`; no rendering and no route.
- **Parent / sub-features:** OBX. Parent OBX-201.
- **What it does:** `![[Page]]` marks a link as an embed, so the target is shown in place instead of being only a link. This bundle carries the flag and the storage; the rendering is the next commit.
- **Rules and edge cases:**
  1. Read. A `![[` opening reads as an embed; `[[` reads as a link. The alias and the fragment forms work inside an embed, so `![[Page#Heading]]` and `![[Page|shown]]` are both readable.
  2. Write. The writer prefixes `!` only for a page ref whose `embed` is true and only when the target text is representable (OBX-201 rule 4).
  3. Index. An embed is a row with `is_embed` true. It counts as a link for backlinks and for the graph (OBX-204), because the index does not separate the two.
  4. Rendering is not in this bundle. When it lands, an embed shows a card with the target title, icon and a link, and never a recursive inline copy of the body. Transclusion of content is KNW-005, a separate feature.
  5. An embed of a page that does not resolve shows its raw brackets and an unresolved state, the same as an unresolved link (proposal).
  6. A page that embeds itself renders one card and stops; the surface never follows the embed twice (proposal).
  7. Export writes `![[...]]` back exactly as read, which the branch test covers for a page with an alias.
  8. No API, route or screen reads `is_embed` yet. A search of the branch finds the flag in the parser, the ref type, the index and the schema only.
- **Data:** `workspace_page_links.is_embed` (integer boolean, not null, default false), added by migration 061 with `target_heading`.
- **API and events:** none.
- **UI:** none. The next commit owns the card.
- **Repo placement:** parse and write `packages/core/src/blocks/markdown-inline.ts`; ref field `packages/core/src/blocks/text.ts`; index flag `packages/core/src/pages/links.ts` (`extractPageLinks`), `packages/db/src/repos/page-links.ts` (maps `embed` to `isEmbed`), `packages/db/src/schema.ts`; migration `061-link-fragments.ts`; test `packages/core/tests/obsidian-links.test.ts`.
- **Dependencies:** OBX-201; KNW-005 (transclusion, not in this bundle); OBX-102 for how an embed renders inside the editor.
- **Acceptance:**
  - [ ] `![[Page]]` round trips and is stored with `is_embed` true.
  - [ ] `[[Page]]` stays a link and is stored with `is_embed` false.
  - [ ] `![[Page#Heading|shown]]` keeps both the fragment and the alias.
  - [ ] An embed still appears in the target page's backlinks.
  - [ ] The stored flag survives a workspace link rebuild.
- **Test plan:** the branch test covers read, write and the flag; add a repo test that a rebuild keeps `is_embed`, and a UI test when the card lands.
- **Sources:** branch files above (read); PR #319 body for the stated gap (read).
- **Baseline:** [ ] on main. The tokenizer reads `[[` only (`markdown-inline.ts` lines 367 to 381 on main) and the index has no embed column.
- **Arabic and RTL:** an embed card takes its direction from the target title with `dir="auto"` (proposal). The `!` prefix is ASCII and is never rendered on the card, so an Arabic page does not show a stray Latin mark.
