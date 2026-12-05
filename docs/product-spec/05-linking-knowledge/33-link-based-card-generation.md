# 05.33 Link based card generation rules

Deriving review material from linked notes in a predictable way: cards from a link and its context, from backlinks, and from a page and its neighbors. KNW-101 owns node to card extraction and KNW-260 page to card links. This file owns the link driven rules and their limits. Generation is rule based and optional; no model is required.

Research: `../research/audit-learning-ink.md` (links as study structure), `../research/logseq-inventory-04-flashcards-whiteboards.md` (cards from blocks), `../research/obsidian-inventory-01-links.md` (link context). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `cards` (line 120) exist with a note link field. Extraction from mind map nodes is specified in KNW-101. No rule turns links into cards.

### KNW-470 [ ] Card from a link with context

- **Parent / sub-features:** parent KNW-470. Children .1 front, .2 back, .3 source.
- **What it does:** A link and its sentence can become a card.
- **Rules and edge cases:**
  1. The front is the sentence with the link text replaced by a blank, and the back is the link text.
  2. A sentence is the text between sentence ends around the link, capped at 300 characters.
  3. A link with fewer than 4 words of context is skipped and listed.
  4. The card stores the source page and block.
  5. Several links in one sentence make one card with several blanks up to 3.
  6. Preview shows each card before saving.
  7. A link with an alias uses the alias as the answer.
  8. Duplicate cards by front text are skipped.
- **Data:** uses `cards.source_block_id`.
- **API and events:** `POST /api/pages/[id]/cards-from-links`; emits `cards.generated`.
- **UI:** a generate dialog.
- **Repo placement:** `packages/core/src/links/cards-from-links.ts` (new).
- **Dependencies:** KNW-101, KNW-260.
- **Acceptance:**
  - [ ] Short contexts are skipped.
  - [ ] Preview before save.
  - [ ] Duplicates are skipped.
- **Test plan:** sentence split fixtures.
- **Sources:** `../research/logseq-inventory-04-flashcards-whiteboards.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sentence splitting handles Arabic punctuation including the Arabic question mark and comma.

### KNW-471 [ ] Card from relation pairs

- **Parent / sub-features:** parent KNW-470. Children .1 typed links, .2 direction, .3 labels.
- **What it does:** Typed links with inverse labels become question cards.
- **Rules and edge cases:**
  1. A typed link such as prerequisite of yields the card What is a prerequisite of B with answer A.
  2. The question text uses the label of the link type from KNW-182.
  3. Both directions can be generated and are separate cards.
  4. A relation with an unclear type is skipped.
  5. A page can make at most 50 relation cards per run.
  6. Cards keep a reference to the link and are marked stale if the link is removed.
  7. Stale cards are listed and not deleted automatically.
  8. Labels are translated.
- **Data:** uses `cards.source_link_id`.
- **API and events:** `POST /api/pages/[id]/cards-from-relations`.
- **UI:** a relation card dialog.
- **Repo placement:** `packages/core/src/links/cards-from-relations.ts` (new).
- **Dependencies:** KNW-470, KNW-182.
- **Acceptance:**
  - [ ] Stale cards are listed.
  - [ ] 50 per run.
  - [ ] Both directions are separate.
- **Test plan:** relation fixtures.
- **Sources:** `../research/logseq-inventory-04-flashcards-whiteboards.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Question templates exist in Arabic with correct agreement for each label.

### KNW-472 [ ] Cards from backlinks of a concept page

- **Parent / sub-features:** parent KNW-470. Children .1 list, .2 pick, .3 caps.
- **What it does:** A concept page can generate cards from the sentences that link to it.
- **Rules and edge cases:**
  1. Candidates are sentences in other pages that link to the concept page.
  2. Each candidate shows the source page and a score by sentence length and link position.
  3. The person picks which to keep; none are saved automatically.
  4. At most 30 candidates are shown, with Load more.
  5. A sentence from a page the person cannot read is never shown.
  6. A cap of 20 cards per concept per run applies.
  7. Cards link to the concept and the source.
  8. The concept page lists its generated cards.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/card-candidates`.
- **UI:** a candidate list.
- **Repo placement:** `apps/web/src/components/cards/Candidates.tsx` (new).
- **Dependencies:** KNW-470.
- **Acceptance:**
  - [ ] Nothing saves automatically.
  - [ ] Unreadable sentences are hidden.
  - [ ] Cap 20 per run.
- **Test plan:** candidate fixtures.
- **Sources:** `../research/logseq-inventory-04-flashcards-whiteboards.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sentences keep direction.

### KNW-473 [ ] Staleness and updates of generated cards

- **Parent / sub-features:** parent KNW-470. Children .1 detect, .2 update, .3 keep.
- **What it does:** Cards follow changes in their source with a person's confirm.
- **Rules and edge cases:**
  1. A card compares a hash of its source sentence with the current text.
  2. A changed source marks the card stale with a diff shown.
  3. Update replaces the card text and keeps its review history.
  4. Keep as is clears the stale mark and remembers the hash.
  5. A deleted source marks the card orphaned, never deleted.
  6. Bulk update is available for selected stale cards with a preview.
  7. Stale marks never alter scheduling.
  8. A page shows a count of stale cards.
- **Data:** `cards.source_hash`. New migration, number assigned at implementation.
- **API and events:** `POST /api/cards/[id]/update-from-source`.
- **UI:** a stale badge.
- **Repo placement:** `packages/core/src/links/card-staleness.ts` (new).
- **Dependencies:** KNW-470.
- **Acceptance:**
  - [ ] History is kept on update.
  - [ ] Orphans are kept.
  - [ ] Stale does not alter scheduling.
- **Test plan:** hash test.
- **Sources:** `../research/logseq-inventory-04-flashcards-whiteboards.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Diffs run in logical order.

### KNW-474 [ ] Neighborhood quiz

- **Parent / sub-features:** parent KNW-470. Children .1 set, .2 questions, .3 grading.
- **What it does:** A short quiz is built from a page and the pages it links to.
- **Rules and edge cases:**
  1. The set is the page and its direct links up to 20 pages.
  2. Questions are made from the cards that exist for the set, never invented.
  3. If the set has fewer than 5 cards the quiz says it needs more cards and offers generation.
  4. Grading uses the normal rating of the card lane and updates schedules as usual.
  5. A person can exclude pages from the set.
  6. The quiz length is 5 to 30 questions.
  7. Results list weak links, meaning pages with the lowest scores.
  8. The quiz is not shared and has no leaderboard.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/quiz`.
- **UI:** a quiz start dialog.
- **Repo placement:** `apps/web/src/components/cards/NeighborhoodQuiz.tsx` (new).
- **Dependencies:** KNW-470.
- **Acceptance:**
  - [ ] No invented questions.
  - [ ] Fewer than 5 cards is stated.
  - [ ] No leaderboard.
- **Test plan:** quiz fixture.
- **Sources:** `../research/logseq-inventory-04-flashcards-whiteboards.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Quiz screens mirror.

### KNW-475 [ ] Limits and privacy for generation

- **Parent / sub-features:** parent KNW-470. Children .1 caps, .2 scope, .3 logs.
- **What it does:** Generation is bounded and private.
- **Rules and edge cases:**
  1. A run creates at most 100 cards and reports counts of created and skipped.
  2. Generation reads only pages the person can read.
  3. No text is sent to a third party.
  4. The run is logged with counts and no text.
  5. Undo removes cards created by the run if they have no reviews, for 24 hours.
  6. Cards created from a shared page belong to the person who generated them.
  7. Generated cards carry a source tag that can be filtered.
  8. Settings can turn generation off for a workspace.
- **Data:** `cards.generated_run_id`. New migration, number assigned at implementation.
- **API and events:** run routes.
- **UI:** a run report.
- **Repo placement:** `packages/core/src/links/generation-limits.ts` (new).
- **Dependencies:** KNW-470 to KNW-474.
- **Acceptance:**
  - [ ] 100 card cap.
  - [ ] Undo only for unreviewed cards.
  - [ ] Workspace can turn off.
- **Test plan:** limit test; undo test.
- **Sources:** `../research/logseq-inventory-04-flashcards-whiteboards.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report is translated.
