# Platform: world verify and AI sub-routes (sessions, summary, rubric)

Grounded in `apps/web/src/server/handlers/{world/verify/focus,world/verify/review,ai/chat/sessions,ai/chat/summary,ai/rubric}/route.ts` (read this session).

### PLAT-1535 World verify focus route contract

- **What it does:** world/verify/focus/route.ts (45 lines) is anti-cheat validation and study coin minting for completed focus blocks.
- **Repo placement:** `apps/web/src/server/handlers/world/verify/focus/route.ts`.
- **Rules:**
  - Body validates plannedMinutes and actualSeconds as positive ints; verification delegates to core `verifyFocusSessionForCoins` before any `recordCoinTransaction` write, so coins only mint for verified work.
- **Acceptance:**
  - [ ] No coin transaction without core verification.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/world/verify/focus/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/world`; `@learning-hub/db` coin repos.
- **Notes:** The mint gate for PLAT-1531's market.

### PLAT-1536 World verify review route contract

- **What it does:** world/verify/review/route.ts (45 lines) is anti-cheat validation and study coin minting for card reviews.
- **Repo placement:** `apps/web/src/server/handlers/world/verify/review/route.ts`.
- **Rules:**
  - Body validates cardId and nonnegative elapsedMs; verification delegates to core `verifyReviewForCoins`; the route reads recent 5-minute coin earnings, a velocity check against rapid-fire minting.
- **Acceptance:**
  - [ ] Review coins respect the earnings velocity window.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/world/verify/review/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/world`; `@learning-hub/db` coin repos.
- **Notes:** Sibling gate to PLAT-1535.

### PLAT-1537 AI chat sessions route contract

- **What it does:** ai/chat/sessions/route.ts (38 lines) serves tutor session history from chat_sessions rows with kind tutor.
- **Repo placement:** `apps/web/src/server/handlers/ai/chat/sessions/route.ts`.
- **Rules:**
  - GET returns the 20 most recent sessions (id, title, createdAt, score); GET with an id returns one full session with its messages; titles update through `updateChatSessionTitle`.
- **Acceptance:**
  - [ ] The list caps at 20 sessions.
  - [ ] Detail reads include messages.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ai/chat/sessions/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` chat session repos.
- **Notes:** History side of the tutor in PLAT-1512.

### PLAT-1538 AI chat summary route contract

- **What it does:** ai/chat/summary/route.ts (85 lines) summarizes a tutor session into understood/gaps plus 2-5 starter flashcards for the gaps.
- **Repo placement:** `apps/web/src/server/handlers/ai/chat/summary/route.ts`.
- **Rules:**
  - Drafts only: the client saves picked cards via the normal `/api/cards?bulk=1` path, so the learner stays the editor; works with no provider, where manual mode is the raw transcript excerpt; output validates against `tutorSessionSummarySchema`.
- **Acceptance:**
  - [ ] Manual mode returns the transcript excerpt.
  - [ ] No card rows are written here.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ai/chat/summary/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/ai` tutor summary prompts.
- **Notes:** Same preview-then-save editorial rule as PLAT-1520.

### PLAT-1539 AI rubric route contract

- **What it does:** ai/rubric/route.ts (66 lines) is `POST /api/ai/rubric`: the optional AI rubric coach for freetext practice exercises.
- **Repo placement:** `apps/web/src/server/handlers/ai/rubric/route.ts`.
- **Rules:**
  - Evaluates a written response against the exercise's rubric checklist (criteriaMet, score, feedback); never submits the exercise grade directly: the learner reviews the suggested ticks and keeps full manual control; provider none returns needsSetup true plus manualHint.
- **Acceptance:**
  - [ ] The route never writes a grade.
  - [ ] needsSetup carries manualHint.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ai/rubric/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/ai` rubric prompts.
- **Notes:** Advisory by contract; the learner grades.
