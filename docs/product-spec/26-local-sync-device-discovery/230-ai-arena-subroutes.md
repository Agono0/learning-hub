# Device sync: AI and arena sub-routes (feynman grade, transport, arena card/export/history)

Grounded in `apps/web/src/server/handlers/{ai/feynman/grade,ai/transport,arena/card/[id],arena/export,arena/history}/route.ts` (read this session).

### DISC-1021 Feynman grade route contract

- **What it does:** ai/feynman/grade/route.ts (94 lines) is `POST /api/ai/feynman/grade`: grades a teach-back session, saves the score on the chat session, creates gap-cards, and awards teachback XP.
- **Repo placement:** `apps/web/src/server/handlers/ai/feynman/grade/route.ts`.
- **Rules:**
  - Body takes sessionId plus optional deckId; grading uses FEYNMAN_GRADER with `feynmanGradeSchema`; provider none returns 400 plus needsSetup plus manualHint so the page shows the self-assessment rubric instead of dead-ending.
- **Acceptance:**
  - [ ] Scores persist on the chat session.
  - [ ] needsSetup carries manualHint.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ai/feynman/grade/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` Feynman grader; `@learning-hub/db`.
- **Notes:** Teach-back UI family is DISC-908's kin.

### DISC-1022 AI transport route contract

- **What it does:** ai/transport/route.ts (284 lines) is the prompt transport: the fully offline bring-your-own-AI path.
- **Repo placement:** `apps/web/src/server/handlers/ai/transport/route.ts`.
- **Rules:**
  - GET with a feature returns the AI envelope (v, feature, system, prompt, schema) for that feature plus its manual mode; without a feature it returns discovery (provider, configured, features); POST takes feature plus result and validates the pasted reply with the same zod schema an in-process provider would satisfy.
  - This is the non-AI path for every AI surface: the user copies the envelope into any chatbot and pastes the reply back.
- **Acceptance:**
  - [ ] Pasted replies validate against the feature's schema.
  - [ ] Discovery lists every AI feature.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ai/transport/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/ai` envelope builders.
- **Notes:** The manual-mode sink referenced by PLAT-1514 and PLAT-1518.

### DISC-1023 Arena card history route contract

- **What it does:** arena/card/[id]/route.ts (42 lines) returns one card's arena history: attempt timeline across settled runs, speed trend, and streaks.
- **Repo placement:** `apps/web/src/server/handlers/arena/card/[id]/route.ts`.
- **Rules:**
  - Built by the same core analysis as the nemesis ranking; a card never seen in the arena is a 404; card fronts resolve best-effort with a placeholder for deleted cards; read-only.
- **Acceptance:**
  - [ ] Unseen cards 404.
  - [ ] Deleted cards render placeholders.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/arena/card/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` performance analysis; `@learning-hub/db`.
- **Notes:** Practice insight over self-reported grades.

### DISC-1024 Arena export route contract

- **What it does:** arena/export/route.ts (54 lines) downloads the arena record book as CSV or JSON.
- **Repo placement:** `apps/web/src/server/handlers/arena/export/route.ts`.
- **Rules:**
  - Default format csv; every settled run, oldest first, capped at 2000; the JSON form is versioned and flagged selfReported because arena grades are client-controlled; read-only and touches neither coins, SRS, nor settlement.
- **Acceptance:**
  - [ ] JSON exports carry the selfReported flag.
  - [ ] Exports never mutate state.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/arena/export/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` export builders; `@learning-hub/db`.
- **Notes:** The selfReported flag keeps downstream consumers honest.

### DISC-1025 Arena history route contract

- **What it does:** arena/history/route.ts (176 lines) is the arena record book: aggregate stats plus recent runs plus a per-deck record.
- **Repo placement:** `apps/web/src/server/handlers/arena/history/route.ts`.
- **Rules:**
  - Aggregates cover runs, win rate, accuracy, best combo/score, totals, and current win streak; a run counts toward every deck it touched; everything derives from the append-only arena_runs table with no mutable counters that could drift.
- **Acceptance:**
  - [ ] All stats derive from arena_runs.
  - [ ] Multi-deck runs count per deck.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/arena/history/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` arena repos.
- **Notes:** Append-only derivation matches the ledger discipline in PLAT-1523.
