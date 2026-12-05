# Platform Spec Entries - Server A

Platform-specific entries for the platform-specific lane. Batch 160, file 2 of 3: the headless server vein opens (entry, config, digest, guard, http). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1770 Headless server entry contract

What it does: Learning HUB headless REST server (Node 22+ native http, no web framework). Exposes the same brain as the web app and MCP server (packages/core plus packages/db) over plain JSON REST. Recorded surface begins `GET /health` (liveness plus resolved DB path) and continues across the route modules.

Repo placement: `apps/server/src/index.ts` (91 lines).

Rules:

- Native node:http, no framework.
- Same core/db brain as web and MCP (host parity).
- /health reports liveness and the resolved DB path.

Acceptance:

- [x] Framework-free REST server
- [x] /health liveness with DB path
- [x] Shared core/db stack

Baseline: Implemented. Headless server shipped in apps/server.

Dependencies: routes composition root PLAT-1775; the route modules.

Notes: This is the fourth host: web, MCP, CLI and now a plain REST server over the same repos.

### PLAT-1771 Server config contract

What it does: Server runtime configuration. Sources in priority order: port from `LEARNING_HUB_PORT` env (default 3300); host from `--host` CLI flag, then `LEARNING_HUB_HOST` env, then `127.0.0.1` (localhost-only by default; pass `--host 0.0.0.0` to widen - there is no auth, so keep it local).

Repo placement: `apps/server/src/config.ts` (65 lines).

Rules:

- Port: LEARNING_HUB_PORT, default 3300.
- Host precedence: CLI flag, env, default 127.0.0.1.
- Localhost-only default because there is no auth (recorded descriptively).

Acceptance:

- [x] Recorded precedence for port and host
- [x] Localhost-only default with explicit widening

Baseline: Implemented. Server config shipped.

Dependencies: server guard PLAT-1773 (the browser-side complement).

Cross-references: PLAT-1251 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The no-auth stance makes the loopback default load-bearing; widening is an explicit act.

### PLAT-1772 Weekly digest job contract

What it does: Weekly digest - one-shot job: builds a compact weekly study summary from the local database and POSTs it to every URL in `LEARNING_HUB_WEBHOOKS` (same env format as webhooks.ts), plus a web-push notification when VAPID keys are configured. Scheduled externally with cron/Task Scheduler: `node --import tsx apps/server/src/digest.ts`.

Repo placement: `apps/server/src/digest.ts` (65 lines).

Rules:

- One-shot job, externally scheduled (cron/Task Scheduler).
- Summary POSTs to every URL in LEARNING_HUB_WEBHOOKS.
- Web-push notification added when VAPID keys exist.

Acceptance:

- [x] One-shot weekly summary build and fan-out
- [x] Webhook env format shared with webhooks.ts
- [x] Optional web-push leg

Baseline: Implemented. Weekly digest job shipped.

Dependencies: webhooks PLAT-1774; push PLAT-1776; weekly report core PLAT-1665 (summary source).

Notes: External scheduling keeps the server itself free of timers.

### PLAT-1773 Server guard contract

What it does: Server browser-origin and bearer-token guard. Why: the headless REST server has no login. A web page the user visits can POST to a local server with a CORS "simple" request (no preflight, for example text/plain), and a DNS rebinding page can re-point its own hostname at 127.0.0.1 and read the data. Browsers always send the real Host and, on cross-origin writes, an Origin, so refusing names and origins the server does not serve closes that route.

Repo placement: `apps/server/src/guard.ts` (257 lines).

Rules:

- Refuse Host/Origin names the server does not serve (CORS-simple and DNS-rebinding defenses).
- Bearer-token guard complements the origin checks.
- The no-login rationale recorded descriptively.

Acceptance:

- [x] Origin/host refusal rules
- [x] Bearer-token guard
- [x] Threat model recorded in the header

Baseline: Implemented. Server guard shipped.

Dependencies: web host-guard DISC-1197 (the sibling guard on the Node web server).

Notes: Same threat model as the web host guard, plus a bearer tier for non-browser clients.

### PLAT-1774 Server webhooks contract

What it does: Outbound webhooks. `LEARNING_HUB_WEBHOOKS="eventName=url,eventName2=url2"` subscribes each named event on the core event bus (packages/core events.ts `eventBus` singleton) and POSTs the event JSON to its URL. Delivery is best-effort: global fetch with a 3-second AbortSignal timeout, failures logged to console and never fatal.

Repo placement: `apps/server/src/webhooks.ts` (249 lines).

Rules:

- Env format eventName=url pairs, comma-separated.
- Subscriptions attach to the core eventBus singleton.
- Best-effort delivery: 3s timeout, console-logged failures, never fatal.

Acceptance:

- [x] Env-declared event subscriptions on the core event bus
- [x] 3-second timeout with non-fatal failure logging

Baseline: Implemented. Server webhooks shipped.

Dependencies: events core PLAT-1587 (eventBus); digest PLAT-1772 (the sibling consumer).

Notes: Best-effort delivery keeps a dead webhook URL from ever stalling the server.

---

_Batch 160, file 2 of 3. Entries PLAT-1770 through PLAT-1774. Sources: apps/server/src heads (index.ts, config.ts, digest.ts, guard.ts, webhooks.ts), 2026-11-29._
