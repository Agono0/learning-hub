# Platform: API handlers W (workload, avatar, ZPD, AI generate, bullet cards)

Grounded in `apps/web/src/server/handlers/{workload/route.ts,world/avatar/route.ts,zpd/route.ts,ai/generate/route.ts,cards/bullet/route.ts}` (read this session).

### PLAT-1515 Workload balancer route contract

- **What it does:** workload/route.ts (172 lines) is the spaced repetition workload balancer: forecast upcoming review loads, smooth spikes within safe retention fuzz windows, set easy days, and recover from overdue backlogs.
- **Repo placement:** `apps/web/src/server/handlers/workload/route.ts`.
- **Rules:**
  - The recorded invariant: it only modifies due dates, never FSRS memory parameters; compute delegates to `balanceWorkload`, `catchUpBacklog`, `forecastWorkload` in core inside `withTransaction`.
  - The header's AGENTS.md rule citation is recorded descriptively.
- **Acceptance:**
  - [ ] No write touches stability or difficulty.
  - [ ] Multi-card smoothing runs in one transaction.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/workload/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` workload; `@learning-hub/db` cards and settings.
- **Notes:** Fuzz windows keep retention safe while smoothing.

### PLAT-1516 World avatar route contract

- **What it does:** world/avatar/route.ts (69 lines) equips and customizes the 3D low-poly character avatar.
- **Repo placement:** `apps/web/src/server/handlers/world/avatar/route.ts`.
- **Rules:**
  - POST accepts characterId plus nullable equippedHead, equippedHand, equippedCompanion, and equippedSkin; GET returns the current avatar.
- **Acceptance:**
  - [ ] Slots accept null to unequip.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/world/avatar/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` avatar repos.
- **Notes:** The world surface is DISC-929's family.

### PLAT-1517 ZPD route contract

- **What it does:** zpd/route.ts (123 lines) serves the dynamic assessment and zone of proximal development studio: GET retrieves canonical multidisciplinary scenarios and schema definitions; POST evaluates answers, serves graduated prompts (tiers 1-5), computes ZPD metrics (ADL, PDL, ZPD, LPS, CMI), or exports FSRS-calibrated flashcards.
- **Repo placement:** `apps/web/src/server/handlers/zpd/route.ts`.
- **Rules:**
  - Compute delegates to core (`calculateZpdMetrics` and siblings); zod at the boundary.
  - The header's AGENTS.md rule citations are recorded descriptively.
- **Acceptance:**
  - [ ] Graduated prompts follow tiers 1 through 5.
  - [ ] Card exports carry FSRS calibration.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/zpd/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/zpd`.
- **Notes:** Five named metrics define the assessment output.

### PLAT-1518 AI generate route contract

- **What it does:** ai/generate/route.ts (153 lines) is `POST /api/ai/generate`: one entry point for AI content generation with kinds cloze, course, podcast, and summary.
- **Repo placement:** `apps/web/src/server/handlers/ai/generate/route.ts`.
- **Rules:**
  - With no provider configured it degrades to 400 plus needsSetup plus manualHint so the UI shows the prompt-transport flow instead; provider failures return a sanitized 502 and raw upstream messages never reach the client.
  - Cloze output validates against `clozeCardsSchema` and saves inside `withTransaction`.
- **Acceptance:**
  - [ ] Unconfigured state returns needsSetup with manualHint.
  - [ ] Upstream error text never leaks to clients.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ai/generate/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/ai` generators; `@learning-hub/db`.
- **Notes:** Sibling of ai/chat in PLAT-1466's family.

### PLAT-1519 Bullet card route contract

- **What it does:** cards/bullet/route.ts (89 lines) turns a note bullet into a card (the recorded RemNote pattern) and links bullet to card.
- **Repo placement:** `apps/web/src/server/handlers/cards/bullet/route.ts`.
- **Rules:**
  - Body takes noteId, bulletId, content, deckId, optional format; card content derives from the bullet text itself through `syncBulletCard` (cloze markers to cloze, Q:/A: or :: and | separators to basic), so editing the bullet and re-posting regenerates the card; response carries the card plus `lintCard` results.
  - Content validates through `validateCardContent`.
- **Acceptance:**
  - [ ] Re-posting an edited bullet regenerates its card.
  - [ ] The response includes lint output.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cards/bullet/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` card validation; `@learning-hub/db` note bullet link.
- **Notes:** The notes page owns the posting side.
