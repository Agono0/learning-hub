# Database repositories: audio, canvas, duel internals, round closing and time logs

**Status:** reachable - `packages/db/src/repos/audio.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{audio,canvas}.ts` and in the duel, round-closing and time-log internals of `repos/{leagues,tasks}.ts` (bodies read this session).

### DISC-444 Audio sessions repository

- **What it does:** repos/audio.ts records audio and voice activity: due-card audio scripts and hands-free commute session logs.
- **Repo placement:** `packages/db/src/repos/audio.ts`.
- **Rules:**
  - `recordAudioSession` stores an optional deck link, a mode from the closed set `handsfree_review` or `audio_digest`, the card count, the duration in seconds, and the speech engine used.
  - Card spoken text comes from core's `cardFrontText` and `cardAnswerText` over `CardContent`; the audio layer never re-serializes card formats itself.
  - Sessions append with a server timestamp; there is no session update path.
  - Due-card selection for audio respects `rowLimit` and due ordering (`lte` on due, ascending).
  - The speech engine is recorded per session so quality comparisons across engines use facts, not memory.
- **Acceptance:**
  - [ ] A recorded session round-trips mode, counts, duration, and engine.
  - [ ] The spoken script for a card equals core's front/answer text for that content.
  - [ ] A mode outside the closed set is rejected at the type boundary.
- **Baseline:** [x] Implemented: `packages/db/src/repos/audio.ts` shipped.
- **Dependencies:** DISC-381, DISC-360; PLAT-962 (the audio engine producing the sessions).
- **Notes:** The commute mode is the design center: every field exists to answer "what did this hands-free session cover".

### DISC-445 Canvas and chat sessions repository

- **What it does:** repos/canvas.ts persists spatial infinite-canvas boards (items plus edges) and AI multi-turn dialogue transcripts with hint tracking.
- **Repo placement:** `packages/db/src/repos/canvas.ts`.
- **Rules:**
  - Canvas items carry a kind from note, card, or excerpt, plus text and geometry (x, y, width); the board is a spatial document, not a list.
  - Edges link item ids; an edge referencing a deleted item is removed with the item, not left dangling.
  - Chat sessions cover the AI dialogue modes (tutor, feynman, council, brainwrite) with the transcript and hint tracking stored on the session.
  - Transcripts append; the session row holds the dialogue so any host can resume the same conversation state.
  - Deletes across canvases and sessions register `pendingTombstone` rows.
  - List reads apply `rowLimit`, newest first.
- **Acceptance:**
  - [ ] A canvas round-trips items with geometry and every edge.
  - [ ] Deleting an item removes its edges.
  - [ ] A chat session resumes with transcript and hint state intact after reload.
- **Baseline:** [x] Implemented: `packages/db/src/repos/canvas.ts` shipped.
- **Dependencies:** DISC-358, DISC-369; PLAT-983 (the AI surfaces writing sessions).
- **Notes:** Hint tracking on the session is what lets the tutor modes measure unaided vs aided recall later.

### DISC-446 Duel answer submission and redaction

- **What it does:** repos/leagues.ts protects open duels: rows leaving the process are redacted to questions only, and answer submission is a transaction that decides the duel through core when both sides are in.
- **Repo placement:** `packages/db/src/repos/leagues.ts` (`redactLeagueDuelRow`, `submitDuelAnswers`).
- **Rules:**
  - Read/export redaction applies everywhere a duel row leaves the process (web views, CLI, MCP, transfer export): an open duel exposes only prompt ids and questions, with answer lists emptied; correct answers and both sides' submissions stay hidden until completion, protecting the recall value of the duel.
  - Completed duels return unchanged so players can review what they missed.
  - Submission rejects any answer naming a prompt id not in the duel, and rejects outright when the duel is already complete.
  - A one-sided submission stores that side's answers and returns `decided: false`; when core's `isDuelComplete` holds, core's `decideDuel` picks the winner and the row completes atomically in the same transaction.
  - League effects (Elo exchange and duel points) apply only to league duels whose players are both league members; ad-hoc deck duels never touch league standings.
- **Acceptance:**
  - [ ] An open duel viewed over any surface shows questions with empty answer lists.
  - [ ] A submission containing an unknown prompt id fails and writes nothing.
  - [ ] The second side's submission completes the duel with core's winner, in one transaction.
- **Baseline:** [x] Implemented: `packages/db/src/repos/leagues.ts` shipped.
- **Dependencies:** DISC-429, DISC-381.
- **Notes:** Redaction at the repo boundary beats per-endpoint discipline: a new surface cannot leak answers by forgetting to hide them.

### DISC-447 Due-round closing sweep

- **What it does:** repos/leagues.ts `closeDueRounds` scans every league and closes any rounds whose window has ended, returning what it closed.
- **Repo placement:** `packages/db/src/repos/leagues.ts` (`closeDueRounds`).
- **Rules:**
  - The sweep checks core's `isRoundDue` per league against the supplied `now`, which defaults to the current time; callers pass an explicit clock in tests.
  - Closing delegates to `closeLeagueRound`, so promotion, relegation, and point outcomes follow the single round-closing path.
  - A league can close several overdue rounds in one sweep (catch-up after downtime); the loop re-reads the league after each close.
  - A guard caps the catch-up loop at 104 iterations per league (two years of weekly rounds), so a corrupt schedule cannot spin forever.
  - The return lists each closed round as `{ slug, roundClosed }`, so callers report exactly what happened.
- **Acceptance:**
  - [ ] A league three rounds behind closes all three in one sweep, in order.
  - [ ] A league with no due round is untouched.
  - [ ] The guard terminates a league whose round never stops being due.
- **Baseline:** [x] Implemented: `packages/db/src/repos/leagues.ts` shipped.
- **Dependencies:** DISC-429.
- **Notes:** The sweep is pull-based; hosts call it on a timer or on read, and idempotent closing makes both safe.

### DISC-448 Task time logs

- **What it does:** repos/tasks.ts time-log functions record tracked work sessions against tasks and days, and feed the rollup layer (DISC-432).
- **Repo placement:** `packages/db/src/repos/tasks.ts` (`insertTimeLog`, `trackTaskTime`, `listTimeLogs`).
- **Rules:**
  - Every log passes core's `normalizeSession` before insert; an invalid session returns null and writes nothing.
  - `trackTaskTime` is the convenience tick: it logs `sessionMs` on the calendar day of `startedAt` (or now), with the day taken from the ISO date prefix.
  - A tick that quantizes to nothing returns null; zero-length sessions never create rows.
  - The log source defaults to `manual`; automated tickers pass their own source so the worklog shows where time came from.
  - After any insert, `recomputeTaskMap` refreshes the task's derived time fields in the same transaction, so task rows never disagree with their logs.
  - `listTimeLogs` reads newest first for worklog and history queries.
- **Acceptance:**
  - [ ] A zero-length tick returns null and inserts nothing.
  - [ ] A session crossing midnight logs to the day of `startedAt`.
  - [ ] A task's derived time equals the sum of its logs immediately after logging.
- **Baseline:** [x] Implemented: `packages/db/src/repos/tasks.ts` shipped.
- **Dependencies:** DISC-385, DISC-432, DISC-369.
- **Notes:** Day assignment by `startedAt` (not completion) keeps a midnight-crossing session on the day the work began.
