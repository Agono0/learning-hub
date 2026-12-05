# Platform Spec Entries - Hub B

Platform-specific entries for the platform-specific lane. Batch 162, file 2 of 3: the hub worker vein (protocol, worker, net-bridge, handlers-registry) plus the SelfExplanationStudio and StatusLineView components. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1785 Hub protocol contract

What it does: Hub worker protocol - the message contract between the UI (main thread) and the in-webview worker that hosts the whole backend (sqlite-wasm plus handlers). Design rules: everything is structured-cloneable; binary payloads ride as ArrayBuffer and are listed by `takeTransferables` so postMessage can transfer them (zero-copy) instead of cloning.

Repo placement: `apps/web/src/hub/protocol.ts` (268 lines).

Rules:

- All messages structured-cloneable.
- Binary payloads as ArrayBuffer, transferred zero-copy via `takeTransferables`.

Acceptance:

- [x] Structured-cloneable message contract
- [x] Zero-copy binary transfer via takeTransferables

Baseline: Implemented. Hub protocol shipped.

Dependencies: hub worker PLAT-1786; net-bridge (its network leg) and net-host DISC-1198 (the main-thread side).

Notes: Zero-copy transfer matters for sqlite pages and backup payloads moving between threads.

### PLAT-1786 Hub worker contract

What it does: Hub worker - the whole backend running inside a dedicated webview worker: sqlite-wasm (OPFS-persisted) plus the runtime-neutral handlers, speaking the hub protocol message contract. Spawned from the main thread via `new Worker(new URL('./worker.ts', import.meta.url))` (see lib/transport.ts). The header records the Tauri webview DB recipe: packages/db's initDb cannot opt into a VFS, so the worker wires the wasm database itself.

Repo placement: `apps/web/src/hub/worker.ts` (280 lines).

Rules:

- Backend-in-worker: sqlite-wasm persisted to OPFS plus runtime-neutral handlers.
- Spawned from the transport seam via the recorded Worker construction.
- DB wiring handles the VFS limitation recorded in the header.

Acceptance:

- [x] OPFS-persisted sqlite-wasm backend in a worker
- [x] Runtime-neutral handlers hosted in-worker
- [x] Protocol-conformant messaging

Baseline: Implemented. Hub worker shipped.

Dependencies: hub protocol PLAT-1785; handlers registry (the eager import set); driver/sqlite-wasm PLAT-1614 family.

Notes: This is the offline heart of the Tauri app: the whole backend runs beside the UI, not on a server.

### PLAT-1787 Platform haptics contract

What it does: Haptic feedback (native shells and mobile web). The Tauri haptics plugin is wired in Rust; on web browsers supporting the HTML5 Vibration API, navigator.vibrate provides instant tactile feedback for card grading, hypercorrections and milestones.

Repo placement: `apps/web/src/platform/haptics.ts` (115 lines, 'use client').

Rules:

- Native shells use the Rust-wired Tauri haptics plugin.
- Web falls back to navigator.vibrate where supported.
- Feedback moments: card grading, hypercorrections, milestones.

Acceptance:

- [x] Dual-path haptics (Tauri plugin, Vibration API)
- [x] Recorded feedback moments

Baseline: Implemented. Platform haptics shipped.

Dependencies: ThemeSync PLAT-1782 (the enable toggle).

Notes: Haptics are a grading-feedback channel, so the toggle rides with theme settings.

### PLAT-1788 SelfExplanationStudio contract

What it does: Generative Self-Explanation and Schema Inversion Studio. Implements (citation recorded descriptively): Michelene T. H. Chi et al. (1989) principle-based self-explanation versus paraphrasing.

Repo placement: `apps/web/src/components/SelfExplanationStudio.tsx` (779 lines, 'use client').

Rules:

- Studio over the self-explanation engine with the recorded research framing.

Acceptance:

- [x] Self-explanation studio with schema inversion surface

Baseline: Implemented. SelfExplanationStudio shipped.

Dependencies: elaborative/self-explanation core family PLAT-1622; SelfExplanationHUD (the kit HUD).

Notes: Display-side entry; the engine entries carry the grading rules.

### PLAT-1789 StatusLineView contract

What it does: Status line view - a typed status line (`StatusLine`: kind 'ok' | 'warn' | 'error' | 'info' plus text) with a tone map per kind. `warn` is defined as a completed action that did not fully succeed, such as a partial import.

Repo placement: `apps/web/src/components/StatusLineView.tsx` (26 lines).

Rules:

- Four kinds: ok, warn, error, info.
- warn semantics: completed but not fully successful (partial import is the recorded example).
- Tone styling keyed by kind.

Acceptance:

- [x] Four-kind status line with tone map
- [x] warn semantics as recorded

Baseline: Implemented. StatusLineView shipped.

Dependencies: import-summary PLAT-1718 (a producer of warn states).

Notes: The warn definition keeps partial successes from rendering as either full success or failure.

---

_Batch 162, file 2 of 3. Entries PLAT-1785 through PLAT-1789. Sources: apps/web/src/hub heads (protocol.ts, worker.ts), apps/web/src/platform/haptics.ts, apps/web/src/components heads (SelfExplanationStudio.tsx, StatusLineView.tsx), 2026-11-29._
