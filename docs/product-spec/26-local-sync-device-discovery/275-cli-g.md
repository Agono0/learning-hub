# Device & Sync Spec Entries - CLI G

Device-sync lane entries for local-sync and device-discovery concerns. Batch 159, file 1 of 3: CLI commands (lifestyle, notes, prototype-exemplar, readiness, retrieval-forgetting). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1246 CLI lifestyle commands contract

What it does: Habits, Journal and Physio CLI commands. Uses the flags module (`numFlag`, `optNumFlag`) and core `dayKey`.

Repo placement: `apps/cli/src/commands/lifestyle.ts` (238 lines).

Rules:

- Three families: habits, journal, physio.
- Day bucketing via core `dayKey`; numeric flags via the flags module.

Acceptance:

- [x] Three lifestyle command families over shared repos

Baseline: Implemented. Lifestyle CLI commands shipped.

Dependencies: habits PLAT-1675, journal PLAT-1680, physio DISC-1172 repos; MCP lifestyle PLAT-1739.

Notes: Terminal habit check-ins inherit idempotency from the shared repo.

### DISC-1247 CLI notes command contract

What it does: `notes` CLI command - Zettelkasten note CRUD over the shared notes repository (repos/notes), the same functions the web /api/notes handlers run ([[wikilinks]] become note_links, bullet outlines are parsed). Recorded grammar begins `notes list [--limit 20]` and continues across the CRUD surface.

Repo placement: `apps/cli/src/commands/notes.ts` (182 lines).

Rules:

- Same repo functions as the web /api/notes handlers.
- Wikilinks become note_links; bullet outlines parsed.

Acceptance:

- [x] Note CRUD over the shared repo with wikilink and outline handling

Baseline: Implemented. Notes CLI command shipped.

Dependencies: notes repo PLAT-1687; MCP notes PLAT-1740.

Notes: Terminal-authored notes join the same backlink graph as web-authored ones.

### DISC-1248 CLI prototype exemplar command contract

What it does: Prototype and Exemplar Categorization CLI command. Recorded subcommands: scenarios (list the canonical category sets; the file cites Rosch 1975, Medin and Schaffer 1978, Nosofsky 1986, Ashby and Gott 1988, recorded descriptively) and evaluate (run the engine on a submission from --data, --file or stdin, printing the TSC/CTS/MCD/CRI telemetry, or JSON with --json).

Repo placement: `apps/cli/src/commands/prototype-exemplar.ts` (238 lines).

Rules:

- scenarios lists canonical sets; evaluate runs the engine from bounded inputs.
- Telemetry printed as TSC/CTS/MCD/CRI (or JSON).

Acceptance:

- [x] scenarios/evaluate subcommands with bounded inputs
- [x] Four-metric telemetry output

Baseline: Implemented. Prototype-exemplar CLI command shipped.

Dependencies: prototype-exemplar core PLAT-1651; MCP prototype-exemplar PLAT-1741.

Notes: The four telemetry metrics match the web handler's output shape.

### DISC-1249 CLI readiness command contract

What it does: `readiness` CLI command: how much of the card memory the FSRS model expects the learner to recall on an exam date, with and without a hypothetical review plan. Read-only. Uses the same pipeline as GET /api/readiness and the MCP readiness_report tool (repos/readiness.runReadiness). Figures are model estimates, so the assumptions print under the numbers and ride along in JSON output.

Repo placement: `apps/cli/src/commands/readiness.ts` (134 lines).

Rules:

- Read-only; shared runReadiness pipeline.
- Assumptions print under the numbers and are carried in JSON.

Acceptance:

- [x] Shared readiness pipeline with assumptions in text and JSON
- [x] Hypothetical-plan comparison output

Baseline: Implemented. Readiness CLI command shipped.

Dependencies: readiness repo DISC-1177; MCP readiness PLAT-1742.

Notes: The with/without-plan comparison is the CLI's framing of the forecast.

### DISC-1250 CLI rif command contract

What it does: `rif` CLI command: retrieval-induced forgetting guard. Same repository functions as the web handler (/api/retrieval-forgetting) and the MCP tools. Recorded grammar: `rif audit [--deck N] [--days N] [--save] [--json]` (find cards crowded out by practised siblings), `rif rescue [--deck N] [--limit N] [--json]` (the rescue queue with reverse probes), and the dismissal surface continuing from there.

Repo placement: `apps/cli/src/commands/retrieval-forgetting.ts` (151 lines).

Rules:

- audit and rescue subcommands with deck/days/limit bounds.
- Same repo functions as web and MCP; writes limited to summaries and dismissals.

Acceptance:

- [x] Recorded rif grammar over shared repo functions
- [x] Rescue queue with reverse probes

Baseline: Implemented. rif command shipped.

Dependencies: retrieval-forgetting repo DISC-1181; MCP rif PLAT-1743.

Notes: The rescue queue's reverse probes are the remediation path the guard recommends.

---

_Batch 159, file 1 of 3. Entries DISC-1246 through DISC-1250. Sources: apps/cli/src/commands heads (lifestyle.ts, notes.ts, prototype-exemplar.ts, readiness.ts, retrieval-forgetting.ts), 2026-11-29._
