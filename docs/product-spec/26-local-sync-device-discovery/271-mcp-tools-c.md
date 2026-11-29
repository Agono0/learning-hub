# Device & Sync Spec Entries - MCP Tools C

Device-sync lane entries for local-sync and device-discovery concerns. Batch 155, file 3 of 3: MCP tool groups (exam-prep, feedback, focus, goals, ideas). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1226 MCP exam prep tool contract

What it does: MCP exam prep tool. Read-only, and the same pipeline as GET /api/exam-prep and the CLI, via `runExamPrep` from @learning-hub/db. The result carries `plan.assumptions` and a `note`: the figures are model estimates, the schedule is a greedy heuristic, and nothing is scheduled or reviewed for the learner.

Repo placement: `apps/mcp/src/tools/exam-prep.ts` (32 lines).

Rules:

- Read-only; same pipeline as the API and CLI via `runExamPrep`.
- Results must carry `plan.assumptions` and the estimate/heuristic note.
- Nothing is scheduled or reviewed on the learner's behalf.

Acceptance:

- [x] Shared `runExamPrep` pipeline
- [x] Assumptions and heuristic note in results
- [x] No scheduling side effects

Baseline: Implemented. Exam prep MCP tool shipped.

Dependencies: exam-prep repo DISC-1163.

Notes: The note-and-assumptions requirement keeps model estimates from being read as guarantees.

### DISC-1227 MCP feedback tools contract

What it does: Feedback Literacy and Formative Assessment MCP tools - exposes the Feedback Studio engine. Recorded tools: feedback_list_scenarios (canonical misconception-tagged scenarios) and feedback_classify (Hattie and Timperley 2007 level classification plus Kluger and DeNisi 1996 FIT risk detection with FL metrics, recorded descriptively).

Repo placement: `apps/mcp/src/tools/feedback.ts` (119 lines).

Rules:

- Two tools: feedback_list_scenarios, feedback_classify.
- Engine exposure; citations recorded descriptively.

Acceptance:

- [x] Scenario listing and feedback classification tools present

Baseline: Implemented. Feedback MCP tools shipped.

Dependencies: feedback-studio core DISC-1111.

Notes: FIT risk detection flags feedback that can backfire; the metric output is part of the tool's value.

### DISC-1228 MCP focus tools contract

What it does: Focus MCP tools - the focus summary (recent sessions, completion rate, leaks, friction-by-trigger) built on the shared focus-lock repository. Calls `frictionByTrigger` and `listRecentFocusSessions` from @learning-hub/db.

Repo placement: `apps/mcp/src/tools/focus.ts` (33 lines).

Rules:

- Summary covers recent sessions, completion rate, leaks and friction-by-trigger.
- All data via the shared focus-lock repository functions.

Acceptance:

- [x] Focus summary tool over shared repo functions
- [x] Tool-kit declarations used

Baseline: Implemented. Focus MCP tools shipped.

Dependencies: focus-lock repo DISC-1166.

Notes: Another thin parity adapter: declare, delegate, return.

### DISC-1229 MCP goals tools contract

What it does: Goals MCP tools - WOOP goal creation and listing through the shared goals repository. Calls `createGoal` and `listGoals` from @learning-hub/db.

Repo placement: `apps/mcp/src/tools/goals.ts` (28 lines).

Rules:

- Create and list via the shared goals repository only.

Acceptance:

- [x] WOOP create/list via shared repo
- [x] Tool-kit declarations used

Baseline: Implemented. Goals MCP tools shipped.

Dependencies: goals repo DISC-1169.

Notes: WOOP structure is enforced by the repo/core, not the tool.

### DISC-1230 MCP ideas tools contract

What it does: Ideas MCP tools - Zettelkasten inbox capture, keyword search, linking, evolutionary hybrids and the inbox listing. All persistence goes through the shared ideas repository so MCP, web handlers and the CLI share one set of queries and one XP semantics. Recorded behavior fix (host parity, descriptive): idea_evolve previously inserted the offspring plus parent-of links inline, which bypassed the transactional repo path; it now goes through the shared repository.

Repo placement: `apps/mcp/src/tools/ideas.ts` (130 lines).

Rules:

- Capture, search, link, evolve and inbox-list tools.
- All persistence via the shared ideas repository (one query set, one XP semantics).
- The idea_evolve transactional fix recorded descriptively.

Acceptance:

- [x] Five ideas tools over the shared repo
- [x] idea_evolve transactional path via the repo

Baseline: Implemented. Ideas MCP tools shipped.

Dependencies: ideas repo PLAT-1676.

Notes: The idea_evolve fix is the recorded example of why inline writes are banned: they bypass transactional integrity.

---

_Batch 155, file 3 of 3. Entries DISC-1226 through DISC-1230. Sources: apps/mcp/src/tools heads (exam-prep.ts, feedback.ts, focus.ts, goals.ts, ideas.ts), 2026-11-29._
