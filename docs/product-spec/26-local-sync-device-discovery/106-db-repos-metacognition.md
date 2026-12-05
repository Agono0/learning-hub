# Database repositories: exam prep, circadian, commitments, dialectic, GKT

**Status:** reachable - `packages/db/src/repos/circadian.ts` exists and the import graph reaches it; `packages/db/tests/natural-key-goals-commitments.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{exam-prep,circadian,commitments,dialectic,gkt}.ts` (headers and interfaces read this session).

### DISC-409 Exam prep planning pipeline

- **What it does:** repos/exam-prep.ts is the read-only exam-prep pipeline shared by API, CLI, and MCP: it loads cards, runs core's pure planner, and labels the result, without ever writing a review, a schedule, or a card.
- **Repo placement:** `packages/db/src/repos/exam-prep.ts`.
- **Rules:**
  - Planning is core's `planExamPrep` over a typed `ExamPrepQuery`; exam dates parse through core's `parseExamDate`, never per-host date parsing.
  - The query contract names its knobs explicitly: `target`, `perDay`, `minGain`, `maxReviewsPerCard`, optional `restWeekdays`, and optional `deckIds`; defaults are not invented per host.
  - The pipeline is read-only: it loads card rows and readiness inputs and returns a labeled `PrepPlan`; persistence of any follow-up is a separate explicit action.
  - Readiness integration goes through the readiness repo (`getReadinessExam`, `loadReadinessInputs`); exam prep never re-reads readiness tables itself.
  - Labels attach after planning (the same columns-not-content discipline as the study-session pipeline), so planning cost does not scale with card content size.
  - An exam is addressable by `examId`, by `date`, or by `title`; the resolver must fail clearly when none matches, not plan against the wrong exam.
- **Acceptance:**
  - [ ] All three hosts produce the same plan for the same query and database.
  - [ ] The pipeline performs zero writes (transaction audit).
  - [ ] A query naming a nonexistent exam fails with a not-found error before planning.
  - [ ] Rest weekdays in the query yield a plan with zero scheduled load on those days.
- **Baseline:** [x] Implemented: `packages/db/src/repos/exam-prep.ts` shipped.
- **Dependencies:** DISC-397 (the sibling read-only pipeline), DISC-401 (exam dates shared with study plans).
- **Notes:** This and study-session.ts share the one-pipeline-many-hosts pattern; keep their option types aligned.

### DISC-410 Circadian and passive learning repository

- **What it does:** repos/circadian.ts records passive-learning sessions (commute listening, sleep-time targeted memory reactivation, wind-down) and manages the TMR cue schedule, with all audio-cue generation in core.
- **Repo placement:** `packages/db/src/repos/circadian.ts`.
- **Rules:**
  - Session modes are the closed set commute, sleep_tmr, wind_down; a session row records its mode, optional deck, cards reviewed, duration, optional binaural mode, and any hands-free grade events.
  - TMR earcons come from core's `generateTmrEarcon`; the repo persists cue rows (`tmr_cues`) and never synthesizes audio parameters itself.
  - Hands-free grades arrive as core's `HandsFreeGradeEvent` items attached to the session; they are recorded with the session, not turned into reviews here (grading remains the review engine's job).
  - Binaural modes come from core's `BinauralMode`; the stored value is the mode name, not raw audio settings.
  - Session and cue writes run inside `withTransaction`; cue reads apply `rowLimit`.
  - TMR cue scheduling reads cards and revlog to pick cues, but never writes card state.
- **Acceptance:**
  - [ ] A session recorded with hands-free grades round-trips the events intact.
  - [ ] An invalid session mode is rejected at the input boundary.
  - [ ] Cue generation for the same cards and time yields the same earcon parameters as core called directly.
  - [ ] Recording a sleep session writes no card or revlog rows.
- **Baseline:** [x] Implemented: `packages/db/src/repos/circadian.ts` shipped.
- **Dependencies:** DISC-376 (the real grading path), DISC-369.
- **Notes:** Sleep TMR is the feature with the strongest evidence-sensitivity; keep cue parameters traceable to core's generator.

### DISC-411 Commitments repository: precommitment contracts

- **What it does:** repos/commitments.ts stores precommitment contracts (Ariely and Wertenbroch 2002; Bryan et al. 2010) and measures them honestly against recorded activity.
- **Repo placement:** `packages/db/src/repos/commitments.ts`.
- **Rules:**
  - The measurable metrics are the closed set `COMMITMENT_METRICS`: reviews, focus_minutes, lessons; a commitment must name one of them, because honesty requires a metric the database can actually count.
  - A contract carries `title`, `metric`, `threshold`, optional `stakes` text, and optional `endsAt`; stakes are descriptive text, never an enforced penalty mechanism.
  - Progress is computed from the real tables (focusSessions, lessons, revlog via review data) using core's `dayKey` for day boundaries; a commitment never maintains a hand-incremented counter.
  - Missed commitments are recorded as missed: the repo never deletes or rewrites history to make a record look better ("honest accountability" is the module's stated purpose).
  - Deletes register a `pendingTombstone` so a removed contract stays removed across devices.
- **Acceptance:**
  - [ ] A commitment on focus_minutes reflects a logged focus session on the next read with no manual progress write.
  - [ ] A metric outside the closed set is rejected.
  - [ ] A missed day remains visible in the commitment's history.
  - [ ] A deleted commitment does not reappear after sync.
- **Baseline:** [x] Implemented: `packages/db/src/repos/commitments.ts` shipped.
- **Dependencies:** DISC-358, DISC-393 (focus session source), DISC-384.
- **Notes:** The no-enforcement stance on stakes is deliberate product policy; penalties are social/personal, not app-executed.

### DISC-412 Dialectic arena repository

- **What it does:** repos/dialectic.ts persists multi-agent dialectic debates: a thesis agent and an antithesis agent argue a topic, and the learner's verdict and score are recorded with the transcript.
- **Repo placement:** `packages/db/src/repos/dialectic.ts`.
- **Rules:**
  - A debate row stores the topic, both agent roles, the full transcript as core's `DebateTurn[]`, and the learner's optional verdict and score.
  - Transcripts are stored as structured turn arrays, not flattened text, so turns remain addressable and re-renderable.
  - Recording a debate awards XP through the canonical `awardXp` path inside the same transaction as the debate row.
  - Debate rows are append-only history; verdicts are recorded at settlement and not edited afterward.
  - `learnerScore` is a number recorded as given; interpretation (what a good score means) belongs to core or the UI, not this repo.
  - Reads of debate history apply `rowLimit` and order newest first.
- **Acceptance:**
  - [ ] A recorded debate round-trips its transcript turn-for-turn.
  - [ ] Recording commits the debate row and its XP event together or neither.
  - [ ] No update path exists for a settled debate (code audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/dialectic.ts` shipped.
- **Dependencies:** DISC-380, DISC-374.
- **Notes:** The agent roles are stored as strings today; a future role registry would migrate these values, not reinterpret them.

### DISC-413 Graph knowledge tracing repository

- **What it does:** repos/gkt.ts maintains the concept DAG used by graph knowledge tracing: nodes carry learning-model probabilities, and edges express prerequisites within the graph.
- **Repo placement:** `packages/db/src/repos/gkt.ts`.
- **Rules:**
  - Node rows carry the GKT parameters `masteryProb`, `slipProb`, `guessProb`, and `transitProb`; all four are optional on write but must come from a model update path, not hand-entered values in production flows.
  - `upsertConceptDagNode` keys on the node id: same id updates in place, preserving edges that reference it.
  - Edges are queried with core's `edgesWithinNodes` when a subgraph is needed; the repo never hand-builds edge filters per call site.
  - Nodes may attach to a course (`courseId`); a course-scoped query must not leak nodes from other courses.
  - Graph writes run inside `withTransaction`, so a node batch and its edges land together.
  - Node ids are caller-supplied strings (stable across sync), not auto-increment integers.
- **Acceptance:**
  - [ ] Re-upserting a node id keeps its existing edges.
  - [ ] `edgesWithinNodes` for a subgraph returns exactly the edges with both ends in the subgraph.
  - [ ] A probability outside [0, 1] is rejected at the model layer before reaching a write (core contract).
- **Baseline:** [x] Implemented: `packages/db/src/repos/gkt.ts` shipped.
- **Dependencies:** DISC-375 (BKT mastery the GKT parameters complement), DISC-374.
- **Notes:** GKT and BKT coexist deliberately: BKT drives per-skill mastery, the DAG models concept transfer; do not merge the two parameter sets.
