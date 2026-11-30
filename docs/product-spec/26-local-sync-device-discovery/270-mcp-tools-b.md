# Device & Sync Spec Entries - MCP Tools B

Device-sync lane entries for local-sync and device-discovery concerns. Batch 155, file 2 of 3: MCP tool groups (context-variability, curriculum, dualcoding, elaborative-interrogation, embodied-learning). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1221 MCP context variability tools contract

What it does: Context Variability MCP tools. Same repository functions as the web handler and the CLI `ctxv` command. Learning-science basis recorded descriptively: recall is better when study and test contexts match (Godden and Baddeley 1975) and studying in more than one context helps (Smith, Glenberg and Bjork 1978), though the effect is modest (Smith and Vela 2001). The audit is observational: present it as such.

Repo placement: `apps/mcp/src/tools/context-variability.ts` (100 lines).

Rules:

- Same repo functions as the web handler and CLI `ctxv`.
- The audit is observational and must be presented as such.
- Citations recorded descriptively.

Acceptance:

- [x] Repo-shared context variability tools
- [x] Observational framing rule recorded

Baseline: Implemented. Context variability MCP tools shipped.

Dependencies: context-variability repo DISC-1157.

Notes: "Present as observational" is a user-facing honesty rule the tool description carries.

### DISC-1222 MCP curriculum tools contract

What it does: Curriculum tools - let an AI agent design a course, import it, track the learner's progress and tutor the next lesson. Same repositories as the web app, so results are identical everywhere. Uses core `buildCurriculumPrompt` for the design step.

Repo placement: `apps/mcp/src/tools/curriculum.ts` (99 lines).

Rules:

- Design, import, progress tracking and next-lesson tutoring tools.
- Same repos as the web app (identical results).
- Course design prompt via core `buildCurriculumPrompt`.

Acceptance:

- [x] Four curriculum capabilities exposed
- [x] Repo-shared implementation; core prompt builder used

Baseline: Implemented. Curriculum MCP tools shipped.

Dependencies: curriculum repo DISC-1158; learning repo PLAT-1685.

Notes: The design step is prompt-building only; persistence still flows through the shared import.

### DISC-1223 MCP dual coding tools contract

What it does: Dual Coding Theory MCP tools. Exposes the Paivio dual-coding engine (the file cites Paivio 1971, 1986; Clark and Paivio 1991; Mayer 2001 multimedia principle, recorded descriptively) - the SAME `analyzeDualCoding` call the web handler makes, with the SAME result shape (host-parity contract with the web dual-coding route). No DB access: a pure engine surface.

Repo placement: `apps/mcp/src/tools/dualcoding.ts` (85 lines).

Rules:

- Same `analyzeDualCoding` call and result shape as the web handler.
- No DB access; pure engine surface.

Acceptance:

- [x] Host-parity `analyzeDualCoding` exposure
- [x] No DB access in the tool

Baseline: Implemented. Dual coding MCP tools shipped.

Dependencies: dualcoding core PLAT-1619.

Notes: Pure engine surfaces carry no persistence risk; parity is the only contract.

### DISC-1224 MCP elaborative interrogation tools contract

What it does: Elaborative Interrogation MCP tools. Stateless surfaces over packages/core/elaborative-interrogation, the SAME functions the web handler and the CLI `ei` command call. Learning-science basis recorded descriptively: explaining WHY a fact is true improves recall (Pressley et al. 1987; Dunlosky et al. 2013). Grades are transparent heuristics, not truth checks: agents should present them as coaching.

Repo placement: `apps/mcp/src/tools/elaborative-interrogation.ts` (119 lines).

Rules:

- Stateless surfaces over the core engine, same functions as web and CLI `ei`.
- Grades are heuristics to be presented as coaching, not truth checks.

Acceptance:

- [x] Stateless EI surfaces with host parity
- [x] Grades-as-coaching presentation rule recorded

Baseline: Implemented. EI MCP tools shipped.

Dependencies: elaborative-interrogation core PLAT-1622 and repo DISC-1162.

Notes: The coaching framing is a standing presentation rule for heuristic graders.

### DISC-1225 MCP embodied learning tools contract

What it does: Embodied Learning and Gesture MCP tools - exposes the embodied-cognition practice engine to external agents. Recorded tools: scenarios (canonical embodied practice scenarios), gesture plans (Goldin-Meadow 2003 gesture coverage evaluation, recorded descriptively), mismatch (gesture-speech mismatch analysis, Church and Goldin-Meadow 1986, recorded descriptively).

Repo placement: `apps/mcp/src/tools/embodied-learning.ts` (107 lines).

Rules:

- Three tools: scenarios, gesture plans, mismatch.
- Engine exposure only; citations recorded descriptively.

Acceptance:

- [x] Three embodied-learning tools present

Baseline: Implemented. Embodied learning MCP tools shipped.

Dependencies: embodied-learning core PLAT-1624.

Notes: Exposure-only group over the core engine.

---

_Batch 155, file 2 of 3. Entries DISC-1221 through DISC-1225. Sources: apps/mcp/src/tools heads (context-variability.ts, curriculum.ts, dualcoding.ts, elaborative-interrogation.ts, embodied-learning.ts), 2026-11-29._
