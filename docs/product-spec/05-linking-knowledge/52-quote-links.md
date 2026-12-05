# 05.52 Quote and passage links

**Status:** reachable - `packages/core/src/knowledge/passage.ts` exists and the import graph reaches it; `packages/core/tests/passage-forms.test.ts` imports it; not driven in a browser.

Links that point to a passage in a note and keep the quoted text.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Block links exist (05.16). Passage links now have their pure half in `packages/core/src/knowledge/passage.ts`: a selection becomes a passage or a named refusal, and the passage turns into both a wiki form and a URL. Nothing is stored; the passage lives in the link.

### KNW-650 [ ] Create a passage link

- **Parent / sub-features:** parent KNW-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** Selecting text offers Copy link to passage.
- **Rules and edge cases:**
  1. Selecting text offers Copy link to passage.
  2. The link holds the note id, block id and a text range.
  3. Text over 500 characters is refused.
  4. A block id is created on demand.
  5. Copy gives a wiki form and a URL.
  6. Needs read access only.
  7. A selection spanning blocks is refused.
  8. Empty selection is refused.
- **Data:** `passage_links` is not stored; data is in the link.
- **API and events:** none.
- **UI:** selection menu.
- **Repo placement:** `packages/core/src/knowledge/passage.ts` (new).
- **Dependencies:** block references (05.16)
- **Acceptance:**
  - [ ] Cross block selection refused.
  - [ ] Over 500 characters refused.
  - [ ] Link opens the right range.
- **Test plan:** passage tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 2, 3, 4, 5, 6, 7 and 8 in `packages/core/src/knowledge/passage.ts`: a passage holds the note id, the block id and the range (rule 2); `passageFromSelection` refuses text over 500 characters, an empty selection and a selection that spans blocks, each with a named reason and no truncation (rules 3, 7 and 8); `blockIdFor` makes a block id on demand from the note and the range (rule 4); `passageWikiForm` and `passageUrl` are the two forms copy gives, and `parsePassageUrl` reads the URL form back (rule 5); `passageAccess` reports read only (rule 6). Labels are in the lane A4 catalog in EN and AR. [ ] rule 1 (the selection menu itself) is not built, and no route or storage is added.
- **Arabic and RTL:** Ranges use logical order.

### KNW-651 [ ] Opening a passage link

- **Parent / sub-features:** parent KNW-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** The note opens scrolled to the passage with a highlight.
- **Rules and edge cases:**
  1. The note opens scrolled to the passage with a highlight.
  2. The highlight fades after 3 seconds, or not with reduced motion.
  3. If text changed, the block opens and a note says the passage changed.
  4. If the block is gone, the note opens and says passage missing.
  5. Private notes never reveal the passage.
  6. Opening is one navigation history entry.
  7. Keyboard users get focus on the block.
  8. Screen readers hear the passage text.
- **Data:** none.
- **API and events:** none.
- **UI:** highlight style.
- **Repo placement:** `apps/web/src/components/knowledge/PassageHighlight.tsx` (new).
- **Dependencies:** navigation history (04.05)
- **Acceptance:**
  - [ ] Changed text shows a note.
  - [ ] Gone block shows missing.
  - [ ] Highlight fades.
- **Test plan:** open tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Highlight works across text direction.

### KNW-652 [ ] Quote embed

- **Parent / sub-features:** parent KNW-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** Pasting a passage link offers inserting a quote block.
- **Rules and edge cases:**
  1. Pasting a passage link offers inserting a quote block.
  2. The quote shows text, source title and a link.
  3. The quote can be live or frozen.
  4. Frozen text is stored in the quote block.
  5. Live text updates when the source changes.
  6. A live quote of a private source shows a lock.
  7. Frozen quotes record the capture time.
  8. Quotes appear as links in backlinks.
- **Data:** `blocks.quote_mode`. New migration, number assigned at implementation.
- **API and events:** none new.
- **UI:** quote block.
- **Repo placement:** `packages/editor/src/quote-embed.ts` (new).
- **Dependencies:** embeds and transclusion (05.04)
- **Acceptance:**
  - [ ] Frozen does not update.
  - [ ] Live private shows lock.
  - [ ] Backlinks list quotes.
- **Test plan:** quote tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Quote bar on the inline start.

### KNW-653 [ ] Passage links in export

- **Parent / sub-features:** parent KNW-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** Plain markdown export writes the note link and block id.
- **Rules and edge cases:**
  1. Plain markdown export writes the note link and block id.
  2. Text fragment URLs are used for web export.
  3. Frozen quotes export as blockquotes with source.
  4. Live quotes export their current text.
  5. Missing passages are listed in the report.
  6. Round trip keeps block ids.
  7. Private sources export as locked notes.
  8. The report counts passage links.
- **Data:** none.
- **API and events:** export routes.
- **UI:** export options.
- **Repo placement:** `packages/core/src/knowledge/passage-export.ts` (new).
- **Dependencies:** link round trip (05.35)
- **Acceptance:**
  - [ ] Block ids survive round trip.
  - [ ] Private is locked.
  - [ ] Counts exact.
- **Test plan:** export tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Blockquote keeps direction.

### KNW-654 [ ] Passage link limits and safety

- **Parent / sub-features:** parent KNW-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** A note may hold up to 500 passage links.
- **Rules and edge cases:**
  1. A note may hold up to 500 passage links.
  2. A link older than the retention of history still opens the block.
  3. Links never expose text to people without read access.
  4. Copy is audit logged only for private spaces.
  5. Rate limit is 120 per minute per person.
  6. Invalid ranges are rejected on open.
  7. Links are not rewritten on note split.
  8. Limits are labeled proposals.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge/passage-limits.ts` (new).
- **Dependencies:** split notes (05.50)
- **Acceptance:**
  - [ ] 501st is refused.
  - [ ] Invalid range rejected.
  - [ ] No text without access.
- **Test plan:** limit tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.
