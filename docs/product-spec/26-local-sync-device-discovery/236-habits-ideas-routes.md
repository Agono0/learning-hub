# Device sync: habits checkin and ideas routes

Grounded in `apps/web/src/server/handlers/{habits/checkin,ideas,ideas/brainwrite,ideas/council,ideas/evolve}/route.ts` (read this session).

### DISC-1051 Habit checkin route contract

- **What it does:** habits/checkin/route.ts (42 lines) records one habit check-in.
- **Repo placement:** `apps/web/src/server/handlers/habits/checkin/route.ts`.
- **Rules:**
  - Body takes habitId, optional note, and tzOffset; the day resolves through core `dayKey`; check-ins emit on the core `eventBus`.
- **Acceptance:**
  - [ ] The check-in day honors the client tzOffset.
  - [ ] An event fires per check-in.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/habits/checkin/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` eventBus and dayKey; `@learning-hub/db`.
- **Notes:** The list side is PLAT-1569.

### DISC-1052 Ideas route contract

- **What it does:** ideas/route.ts (53 lines) lists and creates ideas; create accepts an optional linkedTo to wire a link immediately.
- **Repo placement:** `apps/web/src/server/handlers/ideas/route.ts`.
- **Rules:**
  - Stages validate against seed, growing, validated, project; link types against related, supports, contradicts, refines, parent-of.
- **Acceptance:**
  - [ ] Stages and link types validate against the enums.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ideas/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` idea repos.
- **Notes:** Ideas are the inbox board plus incubator data.

### DISC-1053 Brainwrite route contract

- **What it does:** ideas/brainwrite/route.ts (36 lines) is the AI brainwriting partner: generates new angles, then the merge dedupes anything too similar (over 0.85) to the user's own ideas.
- **Repo placement:** `apps/web/src/server/handlers/ideas/brainwrite/route.ts`.
- **Rules:**
  - Body takes topic plus userIdeas; generation uses BRAINWRITE_SYSTEM and `brainwritePrompt`; dedupe runs through `brainwritingMerge`.
- **Acceptance:**
  - [ ] Near-duplicates above the 0.85 threshold are dropped.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ideas/brainwrite/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` brainwriting; `@/lib/ai`.
- **Notes:** AI-required surface.

### DISC-1054 Idea council route contract

- **What it does:** ideas/council/route.ts (40 lines) runs an idea past 4 personas sequentially: optimist, skeptic, domain expert, devil's advocate.
- **Repo placement:** `apps/web/src/server/handlers/ideas/council/route.ts`.
- **Rules:**
  - Body takes ideaId; personas come from core `COUNCIL_PERSONAS`; the run records a chat session.
- **Acceptance:**
  - [ ] All four personas respond in order.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ideas/council/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` personas; `@/lib/ai`.
- **Notes:** Sequential, not parallel, per the header.

### DISC-1055 Idea evolve route contract

- **What it does:** ideas/evolve/route.ts (64 lines) combines two ideas into a hybrid offspring.
- **Repo placement:** `apps/web/src/server/handlers/ideas/evolve/route.ts`.
- **Rules:**
  - Body takes aId and bId; AI when configured, deterministic `manualHybrid` otherwise; creates the offspring plus parent-of links from both parents.
- **Acceptance:**
  - [ ] Both parents link as parent-of.
  - [ ] Manual mode works with no provider.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ideas/evolve/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` evolution; `@learning-hub/db`.
- **Notes:** Manual fallback keeps the flow offline-capable.
