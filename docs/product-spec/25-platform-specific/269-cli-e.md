# Platform Spec Entries - CLI E

Platform-specific entries for the platform-specific lane. Batch 158, file 2 of 3: CLI commands (curriculum, dualcoding, elaborative-interrogation, embodied-learning, exam-prep). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1755 CLI curriculum command contract

What it does: `learning-hub curriculum ...` - manage courses from the terminal. Recorded grammar: `curriculum import <file> [--dry-run]` (import/update an LHCF course: .json/.yaml/.md), `curriculum list` (courses with progress), `curriculum prompt "<topic>"` (print the any-AI course prompt).

Repo placement: `apps/cli/src/commands/curriculum.ts` (100 lines).

Rules:

- Import accepts .json/.yaml/.md LHCF files with a --dry-run mode.
- List shows progress; prompt prints the any-AI course prompt.

Acceptance:

- [x] Recorded import/list/prompt grammar
- [x] --dry-run import mode

Baseline: Implemented. Curriculum CLI command shipped.

Dependencies: curriculum repo DISC-1158; MCP curriculum DISC-1222.

Notes: --dry-run is the safe-inspection path before committing a course import.

### PLAT-1756 CLI dual coding command contract

What it does: Dual Coding Theory CLI command. Recorded subcommands: analyze (quick viability scan of a text snippet or card - is it dual-coded, which non-verbal modality fits, what to draw; mirrors GET /api/cognitive/dual-coding) and evaluate (full evaluation with explicit image/diagram flags and per-channel retention estimates - composite retrieval probability).

Repo placement: `apps/cli/src/commands/dualcoding.ts` (175 lines).

Rules:

- analyze mirrors the web GET route; evaluate runs the full engine with explicit flags.
- Retention estimates per channel compose into a retrieval probability.

Acceptance:

- [x] analyze/evaluate subcommands with web-route parity
- [x] Per-channel retention estimates in evaluate

Baseline: Implemented. Dual coding CLI command shipped.

Dependencies: dualcoding core PLAT-1619; MCP dualcoding DISC-1223.

Notes: Explicit parity with the named GET route is recorded in the header.

### PLAT-1757 CLI elaborative interrogation command contract

What it does: Elaborative Interrogation CLI command (`ei`). Recorded grammar: `ei prompt "<fact>" [--style why-true|...] [--json]` (print a "why" prompt for a fact), `ei grade "<fact>" "<your explanation>" [--json]` (score an explanation with the rubric), `ei lint <file.txt> [--json]` (extract facts from a text file and lint them), `ei recall <passage.txt> <recall.txt> [--json]` (score a free-recall attempt against a passage).

Repo placement: `apps/cli/src/commands/elaborative-interrogation.ts` (170 lines).

Rules:

- Four subcommands: prompt, grade, lint, recall.
- File inputs flow through the bounded-input helpers (per house convention).

Acceptance:

- [x] Recorded ei grammar with four subcommands
- [x] File-based lint and recall paths

Baseline: Implemented. ei command shipped.

Dependencies: elaborative-interrogation core PLAT-1622; MCP EI DISC-1224.

Notes: lint-from-file is a CLI-only surface: bulk fact checking without a web session.

### PLAT-1758 CLI embodied learning command contract

What it does: Embodied Learning and Gesture CLI command. Recorded subcommands: scenarios (list the canonical embodied practice scenarios; the file cites Goldin-Meadow 2003, Bruner 1966, Fyfe et al. 2014, recorded descriptively), scenario --id (print one full scenario: gesture plan, ladder, tracing, enactment, reflection), evaluate-plan (evaluate a gesture plan from --data, --file or stdin).

Repo placement: `apps/cli/src/commands/embodied-learning.ts` (219 lines).

Rules:

- Three subcommands: scenarios, scenario --id, evaluate-plan.
- evaluate-plan accepts --data, --file or stdin (bounded input applies).

Acceptance:

- [x] Recorded scenario listing/detail and plan evaluation grammar
- [x] Bounded-input sources for plan evaluation

Baseline: Implemented. Embodied learning CLI command shipped.

Dependencies: embodied-learning core PLAT-1624; MCP embodied DISC-1225; bounded input DISC-1232.

Notes: Full-scenario printing makes the terminal a usable coach for gesture practice.

### PLAT-1759 CLI exam prep command contract

What it does: `exam-prep` CLI command: a day-by-day review schedule toward an exam date, from the same model as `readiness`. Read-only: it never schedules or reviews anything. Uses the same pipeline as GET /api/exam-prep and the MCP exam_prep_plan tool (repos/exam-prep.runExamPrep). The assumptions print under the numbers and ride along in --json.

Repo placement: `apps/cli/src/commands/exam-prep.ts` (121 lines).

Rules:

- Read-only; shared runExamPrep pipeline with the API and MCP.
- Assumptions print under the numbers and are included in --json output.

Acceptance:

- [x] Shared pipeline with assumptions in text and JSON output
- [x] No scheduling or review side effects

Baseline: Implemented. Exam-prep CLI command shipped.

Dependencies: exam-prep repo DISC-1163; MCP exam prep DISC-1226.

Notes: Assumptions in --json keeps machine consumers as honest as human readers.

---

_Batch 158, file 2 of 3. Entries PLAT-1755 through PLAT-1759. Sources: apps/cli/src/commands heads (curriculum.ts, dualcoding.ts, elaborative-interrogation.ts, embodied-learning.ts, exam-prep.ts), 2026-11-29._
