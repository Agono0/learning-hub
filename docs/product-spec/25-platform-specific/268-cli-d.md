# Platform Spec Entries - CLI D

Platform-specific entries for the platform-specific lane. Batch 158, file 1 of 3: CLI commands (advanced-learning, cognitive-load, cognitive, community, context-variability). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1750 CLI advanced learning commands contract

What it does: Advanced Learning Science and Cognitive Expansion CLI commands. Recorded command families: skills (the file cites the Matt Pocock agent skills catalog and autonomous code audit, recorded descriptively), relearning (Rawson and Dunlosky 2011, 2012 successive relearning and Ebbinghaus savings, recorded descriptively), srl (Zimmerman 2000 self-regulated learning and metacognitive matrix, recorded descriptively), epistemic (Shaffer 2016 epistemic network analysis and quantitative ethnography, recorded descriptively), causal (Judea Pearl 2000, 2009 structural causal modeling and counterfactuals, recorded descriptively). The largest CLI command file at 2,074 lines.

Repo placement: `apps/cli/src/commands/advanced-learning.ts` (2,074 lines).

Rules:

- Five recorded families: skills, relearning, srl, epistemic, causal.
- Citations recorded descriptively.

Acceptance:

- [x] Five advanced-learning command families present

Baseline: Implemented. Advanced learning CLI commands shipped.

Dependencies: MCP advanced-learning tools DISC-1216 (same core engines); skills DISC-1146, srl DISC-1150 cores.

Notes: CLI and MCP expose the same engine set; this file is the terminal grammar for it.

### PLAT-1751 CLI cognitive load command contract

What it does: Cognitive Load Theory CLI command. Recorded subcommands: benchmarks (list the calibrated benchmark scenarios - the file cites Sweller 1988/2011 element-interactivity calibration and the Cowan 2001 4-chunk working-memory capacity limit, recorded descriptively) and evaluate (run the comprehensive engine on session telemetry from explicit flags, printing the tripartite decomposition with the Paas 1992 citation, recorded descriptively).

Repo placement: `apps/cli/src/commands/cognitive-load.ts` (272 lines).

Rules:

- benchmarks lists calibrated scenarios; evaluate runs the engine from explicit flags.
- Same comprehensive engine as web and MCP.

Acceptance:

- [x] benchmarks and evaluate subcommands
- [x] Telemetry supplied via explicit flags

Baseline: Implemented. Cognitive load CLI command shipped.

Dependencies: cognitive-load core DISC-1097; MCP cognitive-load DISC-1218.

Notes: Flag-fed telemetry keeps the CLI evaluation reproducible: no hidden session state.

### PLAT-1752 CLI cognitive commands contract

What it does: Cognitive science CLI commands. Recorded families: generation (Slamecka and Graf 1978 Generation Effect ladder and evaluation, recorded descriptively), feynman (Rozenblit and Keil 2002 IOED and Feynman teach-back diagnostic, recorded descriptively), metacognition (Koriat and Bjork 2005 calibration and Brier score, recorded descriptively), invariance (Rohrer and Taylor 2007 interleaved structural invariance planning, recorded descriptively).

Repo placement: `apps/cli/src/commands/cognitive.ts` (766 lines).

Rules:

- Four recorded families: generation, feynman, metacognition, invariance.
- Citations recorded descriptively.

Acceptance:

- [x] Four cognitive command families present

Baseline: Implemented. Cognitive CLI commands shipped.

Dependencies: generation DISC-1122, feynman DISC-1112, metacognition DISC-1130, interleaving PLAT-1641 cores; MCP cognitive DISC-1219 (partial overlap).

Notes: Terminal diagnostics for the teach-back and calibration surfaces mirror their web handlers.

### PLAT-1753 CLI community commands contract

What it does: Dialectic Debate, Spatial Memory Palace, 3D Virtual World and Study Guilds CLI commands. Uses core `DebateTurn` typing and the flags module.

Repo placement: `apps/cli/src/commands/community.ts` (351 lines).

Rules:

- Four domains: debate, palace, world, guilds.
- Debate turns typed from core; numeric flags via the flags module.

Acceptance:

- [x] Community command families over shared repos with core typing

Baseline: Implemented. Community CLI commands shipped.

Dependencies: MCP community DISC-1220 (same repo set: dialectic DISC-1160, palace3d DISC-1171, world DISC-1186, guilds DISC-1170).

Notes: Same four domains as the MCP community group, terminal-flavored.

### PLAT-1754 CLI context variability command contract

What it does: Context Variability CLI command (`ctxv`). Recorded grammar: `ctxv status [--json]` (open session and recent sessions), `ctxv start <place> [--noise quiet|moderate|loud]`, `ctxv end`, `ctxv log <place> <startISO> <endISO>` (record a past session).

Repo placement: `apps/cli/src/commands/context-variability.ts` (156 lines).

Rules:

- Session lifecycle from the terminal: status, start (with noise level), end, retroactive log.
- Noise levels constrained to quiet/moderate/loud.

Acceptance:

- [x] Recorded ctxv grammar with noise-level constraint
- [x] Retroactive session logging

Baseline: Implemented. ctxv command shipped.

Dependencies: context-variability repo DISC-1157; MCP context-variability DISC-1221.

Notes: `log` for past sessions is the terminal-only convenience; the audit stays observational.

---

_Batch 158, file 1 of 3. Entries PLAT-1750 through PLAT-1754. Sources: apps/cli/src/commands heads (advanced-learning.ts, cognitive-load.ts, cognitive.ts, community.ts, context-variability.ts), 2026-11-29._
