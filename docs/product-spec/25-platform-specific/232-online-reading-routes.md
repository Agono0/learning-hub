# Platform: online proxy and reading root routes

**Status:** reachable - `apps/web/src/server/handlers/online/library/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{online/library,online/raids,online/rooms,palace,reading}/route.ts` (read this session).

### PLAT-1570 Online library route contract

- **What it does:** online/library/route.ts (151 lines) is the community deck and course library proxy.
- **Repo placement:** `apps/web/src/server/handlers/online/library/route.ts`.
- **Rules:**
  - Outbound calls go through `remoteFetch` and are signed via `signWorkerRequest`; items validate against core `communityItemSchema`; identity and server come from the db.
- **Acceptance:**
  - [ ] Worker requests are signed.
  - [ ] Items validate before returning.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/online/library/route.ts` shipped.
- **Dependencies:** `@/server/online-signing`; `@/server/net`.
- **Notes:** Identity setup is DISC-1065.

### PLAT-1571 Online raids route contract

- **What it does:** online/raids/route.ts (51 lines) runs party boss raids against the real Cloudflare worker (Durable Object).
- **Repo placement:** `apps/web/src/server/handlers/online/raids/route.ts`.
- **Rules:**
  - Proxies create to the worker and returns the Durable Object WebSocket URL; falls back to an explicit offline flag so the UI can label its local simulation honestly.
- **Acceptance:**
  - [ ] Offline fallback is flagged, never silent.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/online/raids/route.ts` shipped.
- **Dependencies:** `@/server/net`; `@learning-hub/db` online repos.
- **Notes:** Honest labeling of simulation is the recorded rule.

### PLAT-1572 Online rooms route contract

- **What it does:** online/rooms/route.ts (126 lines) is the study room proxy and room code generator.
- **Repo placement:** `apps/web/src/server/handlers/online/rooms/route.ts`.
- **Rules:**
  - Room codes come from core `makeRoomCode`; joins carry a `makeJoinAssertion` signature.
- **Acceptance:**
  - [ ] Joins are signed assertions.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/online/rooms/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/online`; `@/server/online-signing`.
- **Notes:** Buddies route is DISC-960's cohort.

### PLAT-1573 Palace route contract

- **What it does:** palace/route.ts (28 lines) lists memory palaces with their loci and creates them.
- **Repo placement:** `apps/web/src/server/handlers/palace/route.ts`.
- **Rules:**
  - Create validates a trimmed name; the layout shape is rooms arrays with name plus emoji, per the schema.
- **Acceptance:**
  - [ ] Layout follows the rooms shape.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/palace/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` palace repos.
- **Notes:** Palace [id] and 3D variants are earlier entries.

### PLAT-1574 Reading sources route contract

- **What it does:** reading/route.ts (122 lines) is the source library plus file and text ingest.
- **Repo placement:** `apps/web/src/server/handlers/reading/route.ts`.
- **Rules:**
  - POST accepts multipart (PDF through unpdf, EPUB through core `extractEpubBytes`, Markdown/TXT as UTF-8 text) or JSON with title, kind, content, url; HTML limits surface through `htmlLimitError`.
- **Acceptance:**
  - [ ] All three file kinds extract.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reading/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` EPUB extraction; `@learning-hub/db` sources.
- **Notes:** Reading [id] detail is DISC-960's cohort.
