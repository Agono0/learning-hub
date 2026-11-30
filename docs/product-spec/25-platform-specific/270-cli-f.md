# Platform Spec Entries - CLI F

Platform-specific entries for the platform-specific lane. Batch 158, file 3 of 3: CLI commands (feedback, goals, implementation-intentions, interference, learning-path). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1760 CLI feedback commands contract

What it does: Feedback Literacy and Formative Assessment CLI commands. Recorded subcommands: scenarios (list the canonical misconception-tagged formative scenarios), classify (classify feedback statements from --data/--file/stdin JSON array into Hattie and Timperley 2007 levels with FIT risk flags and FL metrics, recorded descriptively), audit (Shute 2008 formative guideline audit for a statement set, recorded descriptively), grade (grade a scenario response and print three-level feedback).

Repo placement: `apps/cli/src/commands/feedback.ts` (237 lines).

Rules:

- Four subcommands: scenarios, classify, audit, grade.
- Statement inputs via --data/--file/stdin (bounded input applies).

Acceptance:

- [x] Four feedback subcommands with bounded-input sources
- [x] Three-level feedback printing in grade

Baseline: Implemented. Feedback CLI commands shipped.

Dependencies: feedback-studio core DISC-1111; MCP feedback DISC-1227.

Notes: classify-in-bulk from a file is the formative-audit workflow the terminal enables.

### PLAT-1761 CLI goals command contract

What it does: `goals` CLI command - WOOP goals and if-then implementation-intention plans over the shared goals repository (repos/goals), the same functions the web /api/goals handlers run. Recorded grammar: `goals list [--status active] [--limit 20]`, `goals create "<wish>" [--outcome s] [--obstacle s] [--plan s]`, and the rest of the management surface.

Repo placement: `apps/cli/src/commands/goals.ts` (214 lines).

Rules:

- Same repo functions as the web /api/goals handlers.
- WOOP fields passed as flags (outcome, obstacle, plan).

Acceptance:

- [x] Recorded list/create grammar over the shared repo
- [x] WOOP flag set

Baseline: Implemented. Goals CLI command shipped.

Dependencies: goals repo DISC-1169; MCP goals DISC-1229.

Notes: WOOP-as-flags keeps terminal creation fast without dropping the structure.

### PLAT-1762 CLI implementation intentions commands contract

What it does: Implementation Intentions and Habit Formation CLI commands. Recorded subcommands: templates (list canonical plan templates plus obstacle library), evaluate (score one if-then plan from --data/--file/stdin JSON), project (Lally-curve automaticity projection with --days/--adherence/--complexity), instantiate (draft a plan from a template with --template/--goal), deck (FSRS-6 bridge cards).

Repo placement: `apps/cli/src/commands/implementation-intentions.ts` (167 lines).

Rules:

- Five subcommands: templates, evaluate, project, instantiate, deck.
- deck bridges plans to FSRS-6 cards.

Acceptance:

- [x] Five ii subcommands including the FSRS bridge deck

Baseline: Implemented. ii CLI commands shipped.

Dependencies: implementation-intentions core PLAT-1634; MCP ii PLAT-1735.

Notes: The deck bridge turns a plan into reviewable cards, closing the plan-to-practice loop.

### PLAT-1763 CLI interference command contract

What it does: Interference CLI command (`interf`). Recorded grammar: `interf audit [--deck N] [--days N] [--json]` (lookalike pairs, worst first), `interf confirm <a> <b> | dismiss <a> <b> | clear <a> <b>`, `interf drill <a> <b> [--json]` (print a discrimination drill), `interf log <a> <b> <correct> <total>` (record drill answers).

Repo placement: `apps/cli/src/commands/interference.ts` (130 lines).

Rules:

- Full decision loop from the terminal: audit, confirm/dismiss/clear, drill, log.
- Pair decisions and drill tallies persist through the shared repo (the only writes).

Acceptance:

- [x] Recorded interf grammar covering audit through drill logging
- [x] Writes limited to decisions and tallies

Baseline: Implemented. interf command shipped.

Dependencies: interference repo PLAT-1679; MCP interference PLAT-1736.

Notes: confirm/dismiss/clear is the decision triad the repo persists as pair decisions.

### PLAT-1764 CLI learning path commands contract

What it does: Reading, Study Plan and GKT CLI commands. Uses the flags module (`numFlag`, `optNumFlag`), writes exports via `writeFileSync`, and reads file inputs through `readBoundedText` from the bounded-input helpers.

Repo placement: `apps/cli/src/commands/learning-path.ts` (276 lines).

Rules:

- Reading, study-plan and GKT command families.
- File inputs bounded via `readBoundedText`; exports via writeFileSync.
- Numeric flags via the flags module.

Acceptance:

- [x] Three command families with bounded file input
- [x] Flags and bounded-input helpers used

Baseline: Implemented. Learning path CLI commands shipped.

Dependencies: reading DISC-1178, study-plan PLAT-1697, gkt DISC-1168 repos; MCP learning-path PLAT-1738; bounded input DISC-1232.

Notes: Export-to-file makes the weekly plan portable out of the terminal.

---

_Batch 158, file 3 of 3. Entries PLAT-1760 through PLAT-1764. Sources: apps/cli/src/commands heads (feedback.ts, goals.ts, implementation-intentions.ts, interference.ts, learning-path.ts), 2026-11-29._
