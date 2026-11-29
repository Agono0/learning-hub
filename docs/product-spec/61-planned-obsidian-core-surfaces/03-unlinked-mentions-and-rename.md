# 61.3 Unlinked mentions and the rename refactor (PLANNED, PR-B)

Header: rules read on branch `feat/links-graph` at `13612dd2614bb5d9f17b19a8b7c1621f7b4b4f09`. Neither function is on main, so both baselines are `[ ]`. Product target: KNW-164 to KNW-166 (mentions) and KNW-290 to KNW-295 (aliases and rename) in `05-linking-knowledge`.

### OBX-203 Unlinked mentions and the rename refactor

- **Status:** branch only. `findUnlinkedMentions` and `rewriteLinksForRename` exist at `13612dd`; no route, no panel and no hook on the page save path.
- **Parent / sub-features:** OBX. Children: none. Siblings: OBX-201, OBX-202, OBX-204.
- **What it does:** Two pure functions. The first lists the places in other pages that name this page without linking to it. The second rewrites the links that were written by title when a page is renamed, so a rename does not quietly break them.
- **Rules and edge cases:**
  1. Mention names. A page answers to its title plus its aliases, folded with `normalizePageTarget` and deduplicated (`pageNames` in `packages/core/src/pages/mentions.ts`). A name shorter than two characters is dropped, so a page titled "AI" or "ب" is not scanned.
  2. Mention matching. Matching is whole word and case-insensitive. A match fails when the character before or after it is a letter, a digit or an underscore, so "note" does not match inside "notebook".
  3. Mention exclusions. A run that is a link, an embed or another ref is masked, and so is an inline code run, so text already linked or quoted as code is never offered as a mention. A page never mentions itself.
  4. Mention order and limit. Names are tried longest first, so the longest name wins when two overlap, and overlapping matches are dropped. The scan stops at the limit, which defaults to 200.
  5. Mention result. Each hit carries the source page id, the block id, the matched text as written and its character offset in the block's plain text, which is what a panel needs to show a snippet and to convert the mention into a link.
  6. Rename scope. A rename rewrites only refs of kind `page` that carry no `pageId` and whose title folds to one of the old names. A link bound to a page id already follows the page and is left alone.
  7. Rename text. The title in the ref becomes the new title. An alias is kept, because it is a name the author chose, so the visible text of an aliased link does not change. A link with no alias shows the new title, which is the point of the rewrite.
  8. Rename result. The function returns the new blocks, the ids of the blocks whose text changed, and the number of links rewritten, and it stamps `updatedAt` on each changed block. It does not write to the database.
  9. What breaks today without it. A page save rebuilds the link index but rewrites no other page's text (`packages/db/src/repos/pages.ts` lines 154 to 215, rebuild at line 209). After a title change, a link written by the old title resolves as unresolved, unless the page keeps an alias holding the old title, which `resolvePageTarget` also matches (`packages/core/src/pages/links.ts` lines 30 to 57).
  10. Nothing calls either function yet. No route serves mentions, the page update path does not call the rename rewrite, and no screen shows a mention panel. The branch's PR body lists both as next commits.
- **Data:** none new. Both functions work on blocks and refs that already exist; the mention result is computed, not stored.
- **API and events:** none. A planned route would read mentions for one page and return page, block, match and offset; nothing like it exists in `apps/web/src/server/handlers/pages/` on either branch.
- **UI:** none. The page screen shows backlinks only (`apps/web/src/components/pages/PageWorkspace.tsx` lines 612 to 635) and has no mentions section.
- **Repo placement:** `packages/core/src/pages/mentions.ts` (`findUnlinkedMentions`, `pageNames`, `blockPlainText`) and `packages/core/src/pages/rename.ts` (`rewriteLinksForRename`), both exported from `packages/core/src/pages/index.ts`; tests in `packages/core/tests/obsidian-links.test.ts`; the page write path they must join is `packages/db/src/repos/pages.ts` `updateStoredPage`.
- **Dependencies:** KNW-164, KNW-165, KNW-166, KNW-291 (rename job), KNW-290 (aliases); OBX-201 for the link forms a rename must keep.
- **Acceptance:**
  - [ ] A whole-word mention in another page is found; the same word inside a longer word is not.
  - [ ] A mention inside a link or an inline code run is not reported.
  - [ ] A page never lists itself, and two overlapping names produce one hit, the longer one.
  - [ ] A scan stops at 200 hits.
  - [ ] Renaming a page rewrites `[[Old]]` and `![[Old]]` and keeps `[[Old|shown]]` showing `shown`.
  - [ ] A link bound by page id is untouched by the rename.
  - [ ] The rename result names every changed block and stamps its update time.
- **Test plan:** the branch test `packages/core/tests/obsidian-links.test.ts` covers whole-word mentions, exclusions and the rename rewrite. Add: an Arabic title with diacritics matching its undiacritized mention, a limit test at 200, and a repo test that a title change through `updateStoredPage` rewrites other pages once the hook lands.
- **Sources:** `packages/core/src/pages/mentions.ts` and `packages/core/src/pages/rename.ts` on `feat/links-graph` (read); `packages/core/src/pages/links.ts` on main (read); `packages/db/src/repos/pages.ts` lines 154 to 215 (read); PR #319 body (read).
- **Baseline:** [ ] on main. No mention finder and no rename rewrite exist; `rg 'unlinkedMention|rewriteLinksForRename' packages apps` matches nothing on main.
- **Arabic and RTL:** the mention match is a plain lower-case substring test with word boundaries, so an Arabic name matches inside Arabic text without needing a tokenizer; the boundary test uses Unicode letter and digit classes, so an Arabic letter before or after a match blocks it. `normalizePageTarget` strips Arabic combining marks, so a mention written without harakat matches a title written with them. Offsets are character offsets in logical order, which is what a panel needs to highlight a range in an RTL line.
