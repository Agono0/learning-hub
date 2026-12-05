# 25. Platform-specific: browser extension, CLI and MCP

**Status:** reachable - `packages/db/src/repos/share-channels.ts` exists and the import graph reaches it; `packages/db/tests/share-channels-repo.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Three non-app surfaces ship real functionality: the Chrome MV3 extension (`apps/extension`), the CLI (`apps/cli`), and the MCP server (`apps/mcp`). Existing code is cited per entry.

### PLAT-100 Chrome MV3 extension: purpose and permissions

- **Parent / sub-features:** PLAT-000. Children: PLAT-101 to PLAT-103.
- **What it does:** The extension enforces website allowlists and friction gates during Max Focus sessions and feeds capture, paired with the desktop shell over loopback.
- **Rules and edge cases:**
  1. Manifest V3, named Learning HUB Max Focus Enforcer (existing `apps/extension/src/manifest.json`).
  2. Permissions (existing): `declarativeNetRequest`, `declarativeNetRequestWithHostAccess`, `storage`, `alarms`, `tabs`, `contextMenus`, `webNavigation`; host permissions are loopback plus `<all_urls>` (needed to enforce rules on arbitrary sites).
  3. Blocking uses declarativeNetRequest (rule-based, no page content read), not content-script scraping (architecture rule from the permission set).
  4. The extension works only with a paired shell (PLAT-047); unpaired it shows the pairing state, not a broken gate.
  5. Permission review before each release re-justifies every entry in the manifest (new checklist item).
- **Data:** Local state in `apps/extension/src/state.ts` (existing).
- **API and events:** Talks to the loopback server (PLAT-047).
- **UI:** Popup (`popup.html`), blocked page (`blocked.html`).
- **Repo placement:** `apps/extension` (existing: `manifest.json`, `service-worker.ts`, `popup.ts`, `friction.ts`, `capture.ts`, `state.ts`, `sync.ts`, `blocked.html`).
- **Dependencies:** PLAT-047, PLAT-045.
- **Acceptance:**
  - [ ] The permission set matches the manifest above at review time.
  - [ ] Unpaired state renders in the popup.
- **Test plan:** Extension e2e with a test profile; permission audit.
- **Sources:** `apps/extension/src/manifest.json` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Popup and blocked page localized, RTL-correct.

### PLAT-101 Extension enforcement and friction gates

- **Parent / sub-features:** PLAT-100.
- **What it does:** During a session, non-allowlisted sites hit the blocked page or a friction gate; the extension mirrors the desktop watchdog for the browser.
- **Rules and edge cases:**
  1. `friction.ts` implements the friction gate flow (existing); the gate copy and delay are shared with the web-layer gates so the message is consistent.
  2. `blocked.html` shows why the site is blocked and how to end or adjust the session (existing page); it never shames.
  3. Rule changes apply through declarativeNetRequest session rules and clear fully at session end (new verification rule: no stale rules after end).
  4. The extension never records browsing history; allowlist decisions happen against the current navigation only (design rule, consistent with the no-content model).
  5. Capture (`capture.ts`) from the context menu works outside sessions too, into quick capture (existing module; queue rule from PLAT-009 applies during sessions).
- **Data:** Session allowlist from the shell over loopback.
- **API and events:** Loopback routes (PLAT-047).
- **UI:** Blocked page, friction gate, popup state.
- **Repo placement:** `apps/extension/src/friction.ts`, `blocked.html`, `capture.ts` (existing).
- **Dependencies:** PLAT-100.
- **Acceptance:**
  - [ ] Session end removes every session rule (verified in test).
  - [ ] The extension writes no history log.
- **Test plan:** Rule-lifecycle e2e; storage audit.
- **Sources:** `apps/extension/` modules (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Gate and blocked copy localized.

### PLAT-102 Extension sync and state safety

- **Parent / sub-features:** PLAT-100.
- **What it does:** Extension state (allowlist cache, session mirror) stays consistent with the shell across reloads, updates and browser restarts.
- **Rules and edge cases:**
  1. The MV3 service worker can be killed at any time; all state lives in `chrome.storage` or is refetched from the shell on wake (existing architecture with `state.ts` and `sync.ts`).
  2. `alarms` drive periodic revalidation instead of kept-alive timers (manifest permission, existing).
  3. An extension update mid-session re-syncs state from the shell before enforcing (new rule).
  4. A shell that is unreachable (closed laptop lid, app quit) puts the extension in a defined passive mode: no new blocks, existing session rules expire by alarm (new rule, avoids trapping the user).
- **Data:** `chrome.storage.local` keys (existing modules).
- **API and events:** Alarm handlers in `service-worker.ts` (existing).
- **UI:** Popup shows shell connectivity.
- **Repo placement:** `apps/extension/src/state.ts`, `sync.ts`, `service-worker.ts` (existing).
- **Dependencies:** PLAT-100, PLAT-047.
- **Acceptance:**
  - [ ] Killing the service worker mid-session loses no enforcement state.
  - [ ] An unreachable shell leads to passive mode, not a lockout.
- **Test plan:** Service worker kill and restart tests; shell-down test.
- **Sources:** `apps/extension/` modules and manifest (existing code).
- **Baseline:** [x] Exists; passive-mode rule is [ ] to verify in code.
- **Arabic and RTL:** Popup copy localized.

### PLAT-103 Extension stores, sideload and honest distribution

- **Parent / sub-features:** PLAT-100.
- **What it does:** The extension is distributed through a listed, reviewable channel, with a developer-mode path for contributors.
- **Rules and edge cases:**
  1. Chrome Web Store listing is the default path (distribution decision, `unknown` status today; no paid dependency is required by the store itself for users).
  2. Developer-mode load of the built `apps/extension` output is documented for contributors (`new` doc).
  3. The build is reproducible from `apps/extension/build.mjs` (existing); store uploads come from CI artifacts, not local builds (new rule).
  4. Other Chromium browsers (Edge, Brave) load the same package; Firefox MV3 differences are tracked as a gap (`unknown`, not promised).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/extension/build.mjs` (existing), `docs/extension-distribution.md` (`new`).
- **Dependencies:** PLAT-100.
- **Acceptance:**
  - [ ] The contributor doc loads the extension from source.
  - [ ] Store and CI artifacts match (hash check).
- **Test plan:** Reproducible build check.
- **Sources:** `apps/extension/build.mjs` (existing code).
- **Baseline:** [~] Build exists; distribution status `unknown`.
- **Arabic and RTL:** Docs in English and Arabic.

### PLAT-104 CLI: same product, terminal surface

- **Parent / sub-features:** PLAT-000. Children: PLAT-105, PLAT-106.
- **What it does:** The CLI exposes the product's study and review commands in a terminal, reusing the same core packages, for scripting, SSH and accessibility-driven users.
- **Rules and edge cases:**
  1. Commands (existing `apps/cli/src/commands`): tasks, notes, review, study-session, exam-prep, curriculum, goals, habits-adjacent planners, leagues, share-channels, capture, telemetry-audio, ui, system and the learning-science set (dualcoding, cognitive-load, elaborative-interrogation, embodied-learning, interleaving-adjacent cognitive, context-variability, implementation-intentions, interference, prototype-exemplar, retrieval-forgetting, advanced-learning, readiness, workload, feedback, exposure, community, learning-path, focus-pomodoro, today-stats, tasks-organize, tasks-reports).
  2. Every command reads and writes the same local database as the app; the CLI never forks the data model (architecture rule from the shared packages).
  3. Output is scriptable: stable columns, a machine-readable mode where the command supports it (new rule; per-command audit pending).
  4. The CLI honors the same offline-first rules; commands needing network say so and fail with named errors.
  5. Destructive commands confirm unless a `--yes` flag is passed, and every destructive run is logged locally (new rule).
- **Data:** Shared local database (existing).
- **API and events:** None.
- **UI:** Terminal output.
- **Repo placement:** `apps/cli/src/commands/` (existing), command registry `registry.ts` (existing).
- **Dependencies:** PLAT-105.
- **Acceptance:**
  - [ ] A scripted flow (add task, review cards, report) runs end to end with no app open.
  - [ ] Destructive commands confirm or require `--yes`.
- **Test plan:** CLI e2e scripts; registry audit.
- **Sources:** `apps/cli/src/commands/` listing (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** CLI output is English in v1; Arabic content data is preserved verbatim.

### PLAT-105 CLI and MCP share the channel-sync host behavior

- **Parent / sub-features:** PLAT-104.
- **What it does:** The headless server, the MCP tools and the CLI run the same shared-channel sync helper, so all three hosts behave identically.
- **Rules and edge cases:**
  1. `syncSubscriptionOverHttp` in `packages/db/src/share-channel-sync.ts` (existing) is the single implementation; hosts inject `fetch` so runtimes without a global fetch still work (existing comment).
  2. Transport options default to https only with no loopback; the loopback opt-in comes from an explicit local setting, never from request input (existing comment, adopted as a hard rule).
  3. Every sync attempt writes a record, success or failure (existing `SyncRecord` pattern), and the CLI and MCP surfaces expose the same records.
  4. Error codes are the shared `TransportErrorCode` set (LSYN-009).
- **Data:** Subscription roster and sync records (existing repos under `packages/db/src/repos/share-channels.ts`).
- **API and events:** MCP tool and CLI command for sync (existing `share-channels.ts` in both).
- **UI:** CLI and MCP output.
- **Repo placement:** `packages/db/src/share-channel-sync.ts` (existing), `apps/mcp/src/tools/share-channels.ts` (existing), `apps/cli/src/commands/share-channels.ts` (existing).
- **Dependencies:** LSYN-001, LSYN-009.
- **Acceptance:**
  - [ ] The same channel sync produces the same record from CLI and from MCP.
  - [ ] No host accepts a loopback URL from request input.
- **Test plan:** Cross-host equivalence test.
- **Sources:** `packages/db/src/share-channel-sync.ts` (existing code and comments).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-106 MCP server: tool surface for external agents

- **Parent / sub-features:** PLAT-104.
- **What it does:** The MCP server exposes product capabilities as tools for external agents, with the same data model and the same limits as the CLI.
- **Rules and edge cases:**
  1. Tools (existing `apps/mcp/src/tools`): notes, review, curriculum, goals, habits, planning, focus, feedback, system, share-channels, leagues, ideas, studios and the learning-science set mirroring the CLI.
  2. Every tool validates input against the core schemas; invalid input returns a structured error, never a stack trace (new consistency rule).
  3. MCP tools that mutate follow the same confirm and logging rules as destructive CLI commands (PLAT-104 rule 5).
  4. The MCP server never exposes device-local data (LSYN-011 exclusions apply to tool output).
  5. Tool descriptions are written for agent consumers: what it does, limits, side effects (new doc rule).
- **Data:** Shared local database (existing).
- **API and events:** MCP protocol surface (existing).
- **UI:** None.
- **Repo placement:** `apps/mcp/src/tools/` (existing), `apps/mcp/src/` server setup (existing).
- **Dependencies:** PLAT-104.
- **Acceptance:**
  - [ ] A fuzz pass over tool inputs yields structured errors only.
  - [ ] No device-local table is readable through any tool.
- **Test plan:** Schema fuzz tests; exclusion audit.
- **Sources:** `apps/mcp/src/tools/` listing (existing code).
- **Baseline:** [x] Exists; consistency rules are [ ] to audit.
- **Arabic and RTL:** Tool descriptions in English; content data preserved verbatim.
