# Platform contracts: first-party plugins

Grounded in `plugins/{anki-bridge,card-linter,example-echo,pomodoro-soundscape,streak-guardian,study-blueprints}/index.ts` (read this session).

### PLAT-1270 Anki bridge plugin contract

- **What it does:** plugins/anki-bridge/index.ts (49 lines) is a first-party, core-only plugin: MCP tool anki_format_tsv turns a deck name and card list into Anki-importable TSV.
- **Repo placement:** `plugins/anki-bridge/index.ts` over core's definePlugin, formatAnkiTxt, and DeckExportInput.
- **Rules:**
  - Cloze syntax is restored in the TSV output; the plugin pairs with the app's own export for full-deck dumps.
  - Core-only by the plugin dependency rule: no host-specific imports.
- **Acceptance:**
  - [ ] A card list produces valid Anki TSV with clozes intact.
- **Baseline:** [x] Implemented: `plugins/anki-bridge/index.ts` shipped.
- **Dependencies:** DISC-736, DISC-777.
- **Notes:** Agent-supplied cards become importable without the agent ever touching Anki's format itself.

### PLAT-1271 Card linter plugin contract

- **What it does:** plugins/card-linter/index.ts (55 lines) exposes the card linter as MCP tool lint_card and CLI twin lint-card, so an agent can self-check cards it writes.
- **Repo placement:** `plugins/card-linter/index.ts` over core's lintCard (the header names the Wozniak 20-rules linter as the repo's own reference).
- **Rules:**
  - The tool takes a pasted question/answer pair and returns lint findings.
  - CLI and MCP surfaces share the same core lintCard (DISC-732).
- **Acceptance:**
  - [ ] A known-bad card returns its pinned findings through the tool.
- **Baseline:** [x] Implemented: `plugins/card-linter/index.ts` shipped.
- **Dependencies:** DISC-732, DISC-736.
- **Notes:** The self-check loop is the point: an agent writes better cards when the linter is one tool call away.

### PLAT-1272 Example echo plugin contract

- **What it does:** plugins/example-echo/index.ts (36 lines) proves the whole plugin chain end to end with the smallest possible surface.
- **Repo placement:** `plugins/example-echo/index.ts` (see docs/plugins.md for the full contract).
- **Rules:**
  - It subscribes to the platform event bus: every completed review logs through the namespaced logger.
  - It contributes one CLI command (hub-echo) that appears after loadPlugins(['plugins']).
  - It is the documented starting point for new plugins.
- **Acceptance:**
  - [ ] After loadPlugins, hub-echo exists and review events log.
- **Baseline:** [x] Implemented: `plugins/example-echo/index.ts` shipped.
- **Dependencies:** DISC-736.
- **Notes:** A working skeleton is the real plugin documentation: 36 lines that exercise events and CLI contribution.

### PLAT-1273 Pomodoro soundscape plugin contract

- **What it does:** plugins/pomodoro-soundscape/index.ts (41 lines) is a terminal pomodoro with procedural phase chimes (no assets), contributing the pomodoro CLI command.
- **Repo placement:** `plugins/pomodoro-soundscape/index.ts`.
- **Rules:**
  - Chimes are procedural: start, break, and done each have a pinned frequency cue; Node hosts print a bell since the CLI lacks WebAudio.
  - The web app has its own 3D timers; this plugin serves the terminal host.
- **Acceptance:**
  - [ ] Each phase prints its pinned cue.
- **Baseline:** [x] Implemented: `plugins/pomodoro-soundscape/index.ts` shipped.
- **Dependencies:** PLAT-1272.
- **Notes:** Host-appropriate UX: the terminal gets bells, the web app gets 3D timers, and neither pretends to be the other.

### PLAT-1274 Streak guardian plugin contract

- **What it does:** plugins/streak-guardian/index.ts (34 lines) watches the streak.broken event and contributes a streak CLI command exposing what the plugin saw.
- **Repo placement:** `plugins/streak-guardian/index.ts` (the header notes streak.broken was a dead event until the repo's own M18 event engine work).
- **Rules:**
  - The plugin counts streak.broken events from the bus.
  - The streak CLI command reports the observed state.
- **Acceptance:**
  - [ ] Emitted streak.broken events increment the plugin's counter.
- **Baseline:** [x] Implemented: `plugins/streak-guardian/index.ts` shipped.
- **Dependencies:** PLAT-1272.
- **Notes:** A dead event becoming live is a platform change; the plugin is the canary that proves the bus now emits it.

### PLAT-1275 Study blueprints plugin contract

- **What it does:** plugins/study-blueprints/index.ts (34 lines) registers study blueprints at host boot: bundled samples plus every valid *.json blueprint in the blueprints directory.
- **Repo placement:** `plugins/study-blueprints/index.ts` (LEARNING_HUB_BLUEPRINTS_DIR, default ./blueprints).
- **Rules:**
  - Each blueprint becomes a blueprint-<id> plugin with a palette action, dashboard widget, MCP tool, and CLI command.
  - Loading happens once at boot on every host (web server, MCP, CLI, headless server); no hot reload.
  - Disk blueprints are separate from browser-installed ones on /blueprints and are not synced; bad files skip with a log line and never stop the host.
- **Acceptance:**
  - [ ] A bad blueprint file logs and skips without stopping the host.
- **Baseline:** [x] Implemented: `plugins/study-blueprints/index.ts` shipped.
- **Dependencies:** DISC-736, PLAT-994.
- **Notes:** One blueprint file becoming four host surfaces is the plugin system's full multiplication on display.
