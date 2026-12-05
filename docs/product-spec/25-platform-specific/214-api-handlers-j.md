# Platform: API handlers J (images by id, implementation intentions, import, ingest multimodal, inquiry)

**Status:** reachable - `apps/web/src/server/handlers/images/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/images-route-envelope.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{images/[id]/route.ts,implementation-intentions/route.ts,import/route.ts,ingest/multimodal/route.ts,inquiry/route.ts}` (read this session).

### PLAT-1480 Image by id route contract

- **What it does:** images/[id]/route.ts (22 lines) serves an image by table id.
- **Repo placement:** `apps/web/src/server/handlers/images/[id]/route.ts`.
- **Rules:**
  - The registry row maps the id to the storage id; bytes come from the ImageStore port (`src/server/storage.ts`, images.data base64) with a legacy data/images fallback for rows stored on disk before the DB store existed.
  - Unknown id and missing bytes each return a plain 404.
- **Acceptance:**
  - [ ] A stored image serves its bytes with the right content type.
  - [ ] Legacy on-disk rows still serve through the fallback.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/images/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` image registry; `@/server/storage` ImageStore.
- **Notes:** The legacy fallback preserves pre-DB images.

### PLAT-1481 Implementation intentions route contract

- **What it does:** implementation-intentions/route.ts (86 lines) is the runtime-neutral handler for the implementation intentions studio.
- **Repo placement:** `apps/web/src/server/handlers/implementation-intentions/route.ts`.
- **Rules:**
  - GET returns plan templates, the obstacle library, and the Lally et al. 2009 reference constants.
  - POST actions: `evaluate_plan` (rubric scores for one if-then plan), `project` (automaticity projection from an adherence record), `instantiate` (draft a plan from a template), `generate_deck` (FSRS-6 bridge cards).
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] Each action validates and returns its core-computed result (DISC-945 engine).
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/implementation-intentions/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/implementation-intentions` (DISC-945).
- **Notes:** Client side is the studio in PLAT-1407.

### PLAT-1482 Import route contract

- **What it does:** import/route.ts (173 lines) is `/api/import`: create a deck plus its cards from an Anki export or the app's own JSON.
- **Repo placement:** `apps/web/src/server/handlers/import/route.ts`.
- **Rules:**
  - Body: kind apkg, txt, or json, a payload string, and optional deckName; apkg is base64-encoded ZIP plus legacy SQLite capped at 50MB of base64; txt is the Anki TSV export with separator/html headers; json matches the export route's format (DISC-964).
  - Always creates a new deck (name gains an "(import N)" suffix on collision) and its cards; invalid card contents are skipped and reported, never half-inserted.
  - Writes run in `withTransaction`.
- **Acceptance:**
  - [ ] A colliding deck name gets the numeric import suffix.
  - [ ] Invalid cards are reported, not partially written.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/import/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; core anki parsers.
- **Notes:** Complements the export route (DISC-964).

### PLAT-1483 Ingest multimodal route contract

- **What it does:** ingest/multimodal/route.ts (77 lines) is `/api/ingest/multimodal`: universal ingestion of YouTube transcripts, papers, and code.
- **Repo placement:** `apps/web/src/server/handlers/ingest/multimodal/route.ts`.
- **Rules:**
  - POST returns a preview of generated cards only; nothing is stored. Each card carries its `{ type, content }` save item, which the page sends through the normal validated bulk path (`PUT /api/cards?bulk=1`) once the learner picks a deck, so ingestion never bypasses card validation or writes cards the learner did not keep, per the header.
  - Generators: `extractMarkdownNotesAndClozes`, `extractPaperFormulasAndDefinitions`, `generateCodeClozeCards`, `generateVideoCards`, `parseTranscriptSegments`, with `ingestedCardToCardItem` shaping save items.
- **Acceptance:**
  - [ ] A preview stores nothing.
  - [ ] Kept cards save only through the validated bulk path.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ingest/multimodal/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` ingest generators; cards bulk path (DISC-957).
- **Notes:** Client side is the universal ingest studio (PLAT-1406).

### PLAT-1484 Inquiry route contract

- **What it does:** inquiry/route.ts (108 lines) is the runtime-neutral handler for the scientific inquiry and discovery studio: GET retrieves canonical inquiry laboratory suites; POST executes simulation trials, evaluates VOTAT variable control, and exports calibrated FSRS-6 flashcards.
- **Repo placement:** `apps/web/src/server/handlers/inquiry/route.ts`.
- **Rules:**
  - Zod boundaries include the `AnomalousDataReactionEnum`.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] Trial submissions validate before evaluation.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/inquiry/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` inquiry engine.
- **Notes:** Server side of the inquiry studio (PLAT-1400).
