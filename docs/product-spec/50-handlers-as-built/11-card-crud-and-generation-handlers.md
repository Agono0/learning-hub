# 50.11 Card CRUD and generation handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/cards/route.ts`, `cards/[id]/route.ts`, `cards/{bullet,from-text,occlusion}/route.ts`, `packages/core/src/{cards,linter,sentence-mining}.ts` and `packages/db/src/repos/visual.ts`. The inventory entry for `/api/cards` is `26-local-sync-device-discovery/217-api-handlers-c.md`; these entries add the behavior that entry does not state. `/api/cards/bullet`, `/api/cards/from-text` and `/api/cards/occlusion` have no inventory entry (checked 215 to 226), so this file is their first spec coverage. Nothing here was run; every rule was read in code.

### CDK-101 Browsing cards: deck, state and tag filters with a clamped limit

- **Parent / sub-features:** CDK (card CRUD and generation handlers). Children: CDK-102..108.
- **What it does:** `GET /api/cards` lists cards newest first, optionally narrowed by deck, FSRS state and a set of tags the card must all carry.
- **Rules and edge cases:**
  1. `deckId` and `state` (0 new, 1 learning, 2 review, 3 relearning) filter in SQL when present. A non-numeric `deckId` becomes `Number(...)` = NaN, binds as NULL and matches nothing, so the response is an empty list, not an error.
  2. `limit` defaults to 200 and caps at 500. A negative value is SQLite's "no limit" and NaN binds as NULL, so both fall back to 200 by explicit guard (`route.ts` lines 58 to 61); fractional values are floored.
  3. `tags` is comma-separated; empty parts after trimming are dropped. The all-tags match runs in JS after the SQL fetch (`rows.filter`), so the SQL `limit` applies BEFORE tag filtering: a request for 200 tagged cards can return fewer even when more matches exist.
  4. Ordering is `createdAt` descending; there is no pagination cursor or offset, so browsing a deck beyond the cap is not possible through this route.
  5. The response is the bare shape `{ cards: rows }` with no `ok` field, unlike most routes. The route is not wrapped in `withRoute`, so an unexpected throw is not the shared error envelope.
- **Data:** reads `cards` only.
- **API and events:** `GET /api/cards?deckId=&state=&tags=&limit=`. No events.
- **UI:** the decks page browser composes the query at `apps/web/app/decks/page.tsx` line 199.
- **Repo placement:** `apps/web/src/server/handlers/cards/route.ts` GET.
- **Dependencies:** CDK-104 (bulk delete feeds this browser).
- **Acceptance:**
  - [ ] `limit=-1` and `limit=abc` both return at most 200 rows.
  - [ ] `tags=a,b` returns only cards carrying both a and b.
  - [ ] A deck with 600 cards and `limit=600` returns 500.
- **Test plan:** `apps/web/tests/cards-limit.test.ts` covers the clamp; add a test pinning the tags-after-limit interaction.
- **Sources:** `cards/route.ts` (read); `cards-limit.test.ts` by name (read).
- **Baseline:** [x] works as described; the limit-before-tags ordering is a behavioral quirk the browser view lives with.
- **Arabic and RTL:** no direction-specific behavior; tag matching is exact string equality, case and script sensitive.

### CDK-102 Creating one card: validation, defaults and the Wozniak lint

- **Parent / sub-features:** CDK. Parent CDK-101.
- **What it does:** `POST /api/cards` creates one card in one of the eight formats and returns it with an informational lint report against its deck siblings.
- **Rules and edge cases:**
  1. The schema requires `deckId` (positive int) and `type` (one of basic, cloze, mcq, typein, occlusion, proof_step, grammar, matching). `content` is optional in the schema but `validateCardContent(type, content)` rejects what the format needs; failures answer 400 with `{ error: 'invalid content', issues }`.
  2. Defaults on insert: `tags` [], `source`, `noteId`, `bulletId`, `skillId` null, `due` now. A `due` in the past is accepted (documented for bulk imports that backdate).
  3. After insert the route emits `card.created` on the core `eventBus` with `{ deckId, count: 1 }`.
  4. The lint (`lintCard` in `packages/core/src/linter.ts`) runs against up to 100 other cards in the same deck, newest schema rows first by no explicit order (a plain select with a limit). Lint results are returned under `lint` and never block the create.
  5. The response is 201 with `{ ok: true, card, lint }`.
- **Data:** writes `cards`; reads up to 100 sibling `cards` rows for the lint.
- **API and events:** `POST /api/cards`; emits `card.created`.
- **UI:** the decks page editor (`apps/web/app/decks/page.tsx` line 796) and the journal page (`apps/web/app/journal/page.tsx` line 263) post here; the decks editor shows the lint panel.
- **Repo placement:** `cards/route.ts` POST; `validateCardContent` in `packages/core/src/cards.ts` line 380; `lintCard` in `packages/core/src/linter.ts` line 230.
- **Dependencies:** CDK-103 (bulk path shares the validator); CDK-106 (bullet cards reuse the same formats).
- **Acceptance:**
  - [ ] A cloze card without cloze content answers 400 with `issues`.
  - [ ] A valid create emits `card.created` once.
  - [ ] `lint` is present even when empty.
- **Test plan:** handler test per format validation failure; a spy on `eventBus` for the emit; a seeded sibling that trips a lint rule.
- **Sources:** the header files (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** content passes through unchanged; lint rules are language agnostic in the code read.

### CDK-103 Paste import: PUT /api/cards?bulk=1 as one atomic batch

- **Parent / sub-features:** CDK. Parent CDK-102.
- **What it does:** Bulk-creates cards from pasted items. Every valid item lands in a single transaction or none does; invalid items are skipped and reported by index.
- **Rules and edge cases:**
  1. PUT without `?bulk=1` throws `ApiError(400, 'unsupported')`.
  2. `items` must be a non-empty array; each item defaults `type` to `basic` and `source` to `'paste'`.
  3. Each item is validated with the same `validateCardContent` as CDK-102. Failures collect into `rejected: [{ index, issues }]` and do not abort the batch.
  4. All valid items insert inside one `withTransaction`, so a mid-batch db failure rolls back every insert of the batch (the in-code comment states the intent: either every valid item lands or none does).
  5. All created cards share one `due` timestamp captured before the loop.
  6. `card.created` fires once with `count` equal to the number created, and only when at least one card was created.
  7. The response is 201 `{ ok, created, cardIds, rejected }`; a fully invalid batch is still 201 with `created: 0`.
- **Data:** writes `cards` only.
- **API and events:** `PUT /api/cards?bulk=1`; emits `card.created` with a count.
- **UI:** paste import on the decks page (`apps/web/app/decks/page.tsx` lines 1525, 1607) and the feynman page (`apps/web/app/feynman/page.tsx` lines 126, 230).
- **Repo placement:** `cards/route.ts` PUT.
- **Dependencies:** CDK-102 (shared validator and defaults).
- **Acceptance:**
  - [ ] A batch of 3 valid and 2 invalid items creates 3 and reports 2 rejections with their indexes.
  - [ ] A batch that fails mid-transaction leaves no rows behind.
  - [ ] PUT without the query flag answers 400.
- **Test plan:** handler test with mixed valid and invalid items; a forced tx failure asserting zero rows.
- **Sources:** `cards/route.ts` PUT (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### CDK-104 Bulk delete: DELETE /api/cards?ids=

- **Parent / sub-features:** CDK. Parent CDK-101.
- **What it does:** Deletes a comma list of card ids in one statement, used by the browser view's multi-select.
- **Rules and edge cases:**
  1. Id parsing drops junk: non-integers and non-positive numbers are filtered out, and an id named twice is collapsed to one, because only one row can go. Only an effectively empty list throws `ApiError(400, 'ids required')`.
  2. The list is capped at `MAX_CARD_ID_LIST` (500, the same ceiling the read's page clamp uses). A longer list answers 400 with code `too_many_ids` and the ceiling in the message; it is refused, never truncated, because a cut on a delete leaves cards standing that the caller was told were gone.
  3. The delete runs `inArray(cards.id, ids)` with `RETURNING id`, and the answer counts the rows the statement removed. An id that matched no row is reported in `missing`, never counted in `deleted`.
  4. `deleted` stays a number so a reader that only takes it keeps working; `requested`, `deletedIds` and `missing` are additive.
  5. Unlike the single-card delete (CDK-105), this path records no deletion tombstone and does not clear note-bullet card links, so bulk-deleted cards can resurrect through sync as remote rows and a bullet can keep naming a card that is gone. Open questions for the owner, not fixed here.
  6. No event is emitted.
- **Data:** deletes from `cards`.
- **API and events:** `DELETE /api/cards?ids=1,2,3` returns `{ ok: true, deleted, requested, deletedIds, missing }`. No events.
- **UI:** none in the app. The decks page browser view deletes through `POST /api/cards/bulk`, whose apply path already answers with the rows it changed. This endpoint is a public surface with no in-repo caller.
- **Repo placement:** `cards/route.ts` DELETE.
- **Dependencies:** CDK-105 (the tombstoned single delete).
- **Acceptance:**
  - [ ] `ids=abc` answers 400.
  - [ ] `ids=5,abc,7` deletes 5 and 7 and answers `deleted: 2`.
  - [ ] Deleting an id that does not exist does not count it in `deleted`; it is named in `missing`.
  - [ ] A list of 501 ids answers 400 `too_many_ids` and deletes nothing.
- **Test plan:** handler tests for the parse branches; `apps/web/tests/cards-bulk-delete-api.test.ts` pins the honest count (one real id plus one absent id answers `deleted: 1` of `requested: 2`), the all-gone selection, the duplicate collapse and the ceiling refusal.
- **Sources:** `cards/route.ts` DELETE (read); the tombstone path in `cards/[id]/route.ts` DELETE (read).
- **Baseline:** [x] works as described; the missing tombstones and the note-bullet links remain open questions for the owner.
- **Arabic and RTL:** no direction-specific behavior.

### CDK-105 Single card: GET, PATCH and DELETE /api/cards/[id]

- **Parent / sub-features:** CDK. Parent CDK-102.
- **What it does:** Reads one card, edits it (with re-validation and re-lint), or deletes it with a sync tombstone.
- **Rules and edge cases:**
  1. GET converts the param with a bare `Number(id)`; a non-numeric id becomes NaN, matches nothing and answers 404 `not found`. PATCH and DELETE instead use `parseId`, which throws `ApiError(400, 'invalid id')` for non-integers and non-positive values.
  2. PATCH 404s when the card does not exist. `type` and `content` can change independently: new content is validated against the NEXT type (`body.type ?? existing.type`), so a type flip in the same request validates correctly.
  3. Content is re-validated only when `content` is sent; a type-only change keeps the old content unchecked against the new type (a basic card switched to cloze keeps basic content until the next content edit).
  4. Nullable fields (`source`, `buryUntil`, `skillId`) use `!== undefined` semantics, so sending null clears them; `tags`, `suspended` and `deckId` use `??`, so they only change when present.
  5. After the update the lint re-runs against up to 100 same-deck siblings excluding the card itself, and returns with the card.
  6. DELETE removes the row and, only when it existed, computes a natural key (deck id, source key, type, serialized content) and records a deletion tombstone so sync does not resurrect the card. Deleting a missing id still answers `{ ok: true }`.
- **Data:** reads, updates and deletes `cards`; writes a deletion tombstone through `recordDeletionTombstone`.
- **API and events:** `GET/PATCH/DELETE /api/cards/[id]`. No events.
- **UI:** the decks page editor (PATCH at `apps/web/app/decks/page.tsx` line 791, DELETE at line 286).
- **Repo placement:** `apps/web/src/server/handlers/cards/[id]/route.ts`; tombstone helpers in `packages/db` (`computeRecordNaturalKey`, `recordDeletionTombstone`).
- **Dependencies:** CDK-102 (shared validator and lint).
- **Acceptance:**
  - [ ] PATCH `type: 'cloze'` with no content succeeds and keeps the old content (current behavior).
  - [ ] PATCH with `source: null` clears the source.
  - [ ] DELETE of a real card records a tombstone; DELETE of id 999999 answers ok with none.
- **Test plan:** handler tests for the three verbs; a test that the type-only switch defers content validation.
- **Sources:** `cards/[id]/route.ts` (read).
- **Baseline:** [x] works as described; rule 3 is a gap a strict editor could trip on.
- **Arabic and RTL:** no direction-specific behavior.

### CDK-106 Bullet to card: POST /api/cards/bullet, the notes page contract

- **Parent / sub-features:** CDK. Parent CDK-102.
- **What it does:** Turns a note bullet into a card (the RemNote pattern) and links bullet to card. Re-posting an edited bullet regenerates the same card instead of duplicating it.
- **Rules and edge cases:**
  1. The body is `{ noteId, bulletId, deckId, content, format? }`. `format` is accepted for contract compatibility but the derived content shape always wins.
  2. The bullet row must exist or the route answers 404 `bullet not found`. The posted `content` is trusted over the stored bullet text for derivation.
  3. `syncBulletCard(content, 0)` (`packages/core/src/cards.ts` line 576) derives: cloze markers make a cloze card; a `Q:`/`A:` match (multiline or single line) or the first `::` or `|` separator makes a basic card; anything else becomes basic with back `...`.
  4. The derived content goes through `validateCardContent`; a failure answers 400 `invalid derived content` with issues.
  5. When the bullet already has `cardId`, that card is updated in place (type and content only; deck, tags and schedule are untouched). When the update returns no row (the linked card was deleted) or no link exists, a new card is inserted with `source: 'note-bullet'`, `noteId`, `bulletId` and `due` now.
  6. `linkNoteBulletCard(bulletId, cardId)` writes the link after every success, so a regenerated card keeps the bullet pointing at it.
  7. The lint runs exactly as in CDK-102. The response is 201 `{ ok, card, lint }`, even for a regeneration (no 200 distinction).
- **Data:** reads `note_bullets`; writes `cards` and the bullet-card link.
- **API and events:** `POST /api/cards/bullet`. No events.
- **UI:** the notes page owns this contract (its header comment names it at `apps/web/app/notes/page.tsx` line 8, posts at line 157, and shows a specific error when the route is unreachable at line 411).
- **Repo placement:** `apps/web/src/server/handlers/cards/bullet/route.ts`; `syncBulletCard` in `packages/core/src/cards.ts`; `linkNoteBulletCard` in `packages/db`.
- **Dependencies:** CDK-102 (formats and lint); the notes bullet model (BLK entries in `02-editor-blocks`).
- **Acceptance:**
  - [ ] Posting the same bullet twice yields one card, not two.
  - [ ] A bullet with cloze markers produces a cloze card even when `format: 'basic'` is sent.
  - [ ] A bullet whose linked card was deleted gets a fresh card and a fresh link.
- **Test plan:** handler tests for each derivation branch; a regeneration test asserting in-place update; a relink test after manual card deletion.
- **Sources:** `cards/bullet/route.ts` (read); `packages/core/src/cards.ts` `syncBulletCard` (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** derivation matches ASCII separators (`::`, `|`, `Q:`/`A:`), so Arabic bullets need the same ASCII markers to derive a two-sided card; plain text still yields a basic card.

### CDK-107 Sentence mining: POST /api/cards/from-text makes drafts, never cards

- **Parent / sub-features:** CDK. Parent CDK-102.
- **What it does:** Turns free text (a note, a highlight, pasted material) into cloze card DRAFTS for preview. Nothing is saved here; the client saves picked drafts through CDK-102.
- **Rules and edge cases:**
  1. `text` must be 1 to 50,000 characters. `mode` is `ai` (default) or `manual`.
  2. In `ai` mode the route asks `requireAI()` for a configured provider. `AIUnavailableError` is not a failure: the response is 200 `{ ok: true, usedAI: false, needsSetup: true, drafts }` with the manual heuristic drafts. Other AI errors go through `aiErrorResponse`.
  3. The AI call sends at most the first 8,000 characters of the text with a system prompt demanding one deletion per card and the answer verbatim in the sentence, parsed against `{ cards: [{ front, back }] }`. At most 10 drafts are returned, mapped to `{ sentence, answer, text }`.
  4. `manual` mode always runs the heuristic `clozeCandidates(text)` (`packages/core/src/sentence-mining.ts` line 124), which defaults to at most 5 candidates.
  5. Draft shapes differ by path: AI drafts carry `sentence`, `answer` and `text`; heuristic drafts are the `ClozeDraft` shape from core. The client handles both.
  6. No deck id is involved and nothing reads or writes `cards`.
- **Data:** none (AI provider config read through `requireAI`).
- **API and events:** `POST /api/cards/from-text`. No events.
- **UI:** the card miner sheet posts at `apps/web/src/components/CardMinerSheet.tsx` line 57.
- **Repo placement:** `apps/web/src/server/handlers/cards/from-text/route.ts`; `clozeCandidates` in `packages/core/src/sentence-mining.ts`; `requireAI` in `apps/web/src/lib/ai`.
- **Dependencies:** CDK-102 (the save path); the AI transport handler (not yet specced as-built).
- **Acceptance:**
  - [ ] With no AI configured, mode `ai` answers 200 with `needsSetup: true` and heuristic drafts.
  - [ ] A 60,000-character text answers 400.
  - [ ] AI drafts never exceed 10; heuristic drafts never exceed 5.
  - [ ] No row appears in `cards` from this route alone.
- **Test plan:** handler tests with a stubbed `requireAI` for the fallback and the cap; a manual-mode test against fixture text.
- **Sources:** `cards/from-text/route.ts` (read); `sentence-mining.ts` signature (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** the heuristic and the AI prompt are language agnostic in the code read; draft quality for Arabic text is a model question, not enforced here.

### CDK-108 Image occlusion batch: POST /api/cards/occlusion

- **Parent / sub-features:** CDK. Parent CDK-102.
- **What it does:** Expands the occlusion regions drawn on an image into individual review cards, one batch per call.
- **Rules and edge cases:**
  1. The body is `{ deckId, imageId, rects, mode?, groupId? }`. Each rect has an `id` string and normalized `x`, `y`, `w`, `h` between 0 and 1 inclusive, plus optional `label` and `shape` (`rect` or `ellipse`). At least one rect is required.
  2. `mode` is `hide-all-guess-one` or `hide-one-guess-one`; `groupId` links rects that belong to one occlusion group. Both are optional and passed through to the core expander.
  3. `batchCreateOcclusionCards` (`packages/db/src/repos/visual.ts`) calls core `expandOcclusionToCards` and inserts every produced card inside one transaction, so a failed expand leaves no partial batch.
  4. The response is `{ ok: true, count, cards }` with the full created rows.
  5. No existence check ties `imageId` or `deckId` to real rows in this handler; a bad deck id fails at the db layer, a bad image id just gets stored in the card content.
- **Data:** writes `cards` (type `occlusion`).
- **API and events:** `POST /api/cards/occlusion`. No events.
- **UI:** no caller found in `apps/web` at this commit (grep for `cards/occlusion` outside the handler returns nothing); the route serves the occlusion editor flow through the API contract.
- **Repo placement:** `apps/web/src/server/handlers/cards/occlusion/route.ts`; `batchCreateOcclusionCards` in `packages/db/src/repos/visual.ts`; `expandOcclusionToCards` in `packages/core/src/visual`.
- **Dependencies:** CDK-102 (cards land in the same table and review pipeline); the images handlers (not yet specced as-built).
- **Acceptance:**
  - [ ] A rect with `x: 1.2` answers 400.
  - [ ] A batch of 5 rects creates 5 cards atomically.
  - [ ] `mode` omitted stores the core default.
- **Test plan:** handler test for rect validation; a repo test that a forced expand failure inserts nothing.
- **Sources:** `cards/occlusion/route.ts` (read); `packages/db/src/repos/visual.ts` `batchCreateOcclusionCards` (read).
- **Baseline:** [x] works as described; the missing image existence check is an owner note.
- **Arabic and RTL:** rect coordinates are normalized floats, direction agnostic; labels pass through unchanged.
