# Device & Sync Spec Entries - MCP Tools A

Device-sync lane entries for local-sync and device-discovery concerns. Batch 155, file 1 of 3: MCP tool groups (advanced-learning, cards, cognitive-load, cognitive, community). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1216 MCP advanced learning tools contract

What it does: Advanced Learning Science and Cognitive Expansion MCP tools - exposes core research-backed learning engines to external AI agents (Claude Desktop, Cursor, Antigravity CLI, IDE sidecars). The recorded engine list begins: skills (the file cites Matt Pocock Agent Skills and autonomous engineering, recorded descriptively), successive_relearning (Rawson and Dunlosky 2011, 2012, Ebbinghaus savings, recorded descriptively), srl (Zimmerman 2000 self-regulated learning and metacognitive matrix, recorded descriptively). The largest tool file at 2,150 lines.

Repo placement: `apps/mcp/src/tools/advanced-learning.ts` (2,150 lines).

Rules:

- Tools are exposures of core engines to external agents.
- Research citations recorded descriptively.

Acceptance:

- [x] Advanced learning engine exposures exist including skills, successive_relearning, srl
- [x] Citations recorded descriptively

Baseline: Implemented. Advanced learning MCP tools shipped.

Dependencies: skills DISC-1146, successive-relearning DISC-1152, srl DISC-1150 (core engines).

Notes: Exposure-only group: the engines stay in core; the tools are adapters.

### DISC-1217 MCP cards tools contract

What it does: Cards MCP tools - AI-free basic card generation ("Q:/A:" line pairs, "front :: back" and "front | back" per line) through the shared cards repository, which owns the parser and the deck upsert. Calls `createBasicCards` and `findOrCreateDeck` from @learning-hub/db.

Repo placement: `apps/mcp/src/tools/cards.ts` (24 lines).

Rules:

- All parsing and deck upsert via the shared cards repository; no inline logic.
- Tool declaration via the tool-kit (`tool`, `json`, `RegisteredTool`).

Acceptance:

- [x] Basic card tools delegate to `createBasicCards`/`findOrCreateDeck`
- [x] Tool-kit declarations used

Baseline: Implemented. Cards MCP tools shipped.

Dependencies: cards repo PLAT-1671 (parser and upsert owner).

Notes: A 24-line tool file is the parity pattern at its cleanest: declare, delegate, return.

### DISC-1218 MCP cognitive load tools contract

What it does: Cognitive Load Theory (CLT) and Flow State MCP tools. Exposes the comprehensive CLT engine (packages/core/cognitive-load) to external agents - the SAME `evaluateComprehensiveCognitiveLoad` call the web handler (apps/web/src/server/handlers/cognitive-load/route.ts) and the headless server (POST /cognitive/load/evaluate) make, with the SAME result shape (the host-parity contract). Pure engine surface.

Repo placement: `apps/mcp/src/tools/cognitive-load.ts` (184 lines).

Rules:

- Same core call and same result shape as the web handler and headless server.
- Pure engine surface over the CLT engine.

Acceptance:

- [x] `evaluateComprehensiveCognitiveLoad` exposed with host-identical results
- [x] Parity call sites recorded (web handler, headless server route)

Baseline: Implemented. Cognitive load MCP tools shipped.

Dependencies: cognitive-load core DISC-1097.

Notes: The header names the exact parity call sites, recorded here as the parity evidence.

### DISC-1219 MCP cognitive tools contract

What it does: Cognitive and evidence-based learning tools for MCP: weakness_radar (interference/confusion pairs, the file cites Underwood 1957, plus leech decomposition), workload_balance (forecast, fuzz-smoothed review scheduling, backlog recovery), exposure_ledger (the file cites Krashen i+1 natural lexical exposure tracking and spaced SRS promotion). All card/revlog reads and due-date writes go through the shared repos (repos/cards, repos/workload, repos/cognitive-trials) - the same queries the other hosts run.

Repo placement: `apps/mcp/src/tools/cognitive.ts` (777 lines).

Rules:

- weakness_radar, workload_balance and exposure_ledger tools present.
- All reads/writes via shared repos (cards, workload, cognitive-trials).
- Research citations recorded descriptively.

Acceptance:

- [x] Three tool families present
- [x] Shared-repo reads and due-date writes only

Baseline: Implemented. Cognitive MCP tools shipped.

Dependencies: cards PLAT-1671, workload PLAT-1704, cognitive-trials PLAT-1674 repos; weakness radar PLAT-1664 and exposure core PLAT-1629.

Notes: workload_balance here is the MCP consumer the workload repo's header names.

### DISC-1220 MCP community tools contract

What it does: Community and experiential MCP tools - dialectic arena, spatial palaces, virtual world and study guilds. Recorded tool list: dialectic_arena (multi-agent debate arena: list, propose, contribute turns, submit verdicts); palace_list (query spatial memory palaces with loci sequence and attached flashcards); palace_add_locus (attach new loci stations with vivid sensory imagery); world_state (inspect the 3D low-poly world: user avatar, coin balance, forest trees); world_market_buy (purchase customizer items and world decor with cryptographically signed study coins); guild_list (query active guilds with member counts, levels, team XP progression).

Repo placement: `apps/mcp/src/tools/community.ts` (349 lines).

Rules:

- Six recorded tools: dialectic_arena, palace_list, palace_add_locus, world_state, world_market_buy, guild_list.
- Marketplace purchases use the signed study-coin economy.

Acceptance:

- [x] Six community/experiential tools present
- [x] world_market_buy routes through the signed coin ledger

Baseline: Implemented. Community MCP tools shipped.

Dependencies: dialectic DISC-1160, palace3d DISC-1171, world DISC-1186, guilds DISC-1170 repos.

Notes: world_market_buy is a spending-adjacent tool over the in-app coin economy; the ledger signature chain is the integrity mechanism.

---

_Batch 155, file 1 of 3. Entries DISC-1216 through DISC-1220. Sources: apps/mcp/src/tools heads (advanced-learning.ts, cards.ts, cognitive-load.ts, cognitive.ts, community.ts), 2026-11-29._
