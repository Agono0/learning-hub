# Device & Sync Spec Entries - AI Adapters B and Web Lib A

**Status:** reachable - `apps/web/src/lib/ai.ts` exists and the import graph reaches it; `apps/web/tests/transport-retry.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 151, file 2 of 3: the last two ai-adapters modules, then the apps/web/src/lib vein opens. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1191 Custom endpoint provider contract

What it does: The 'custom-endpoint' provider - lets the user plug in ANY HTTP service as their AI. The adapter POSTs the AI envelope JSON ({ v, feature, system, prompt, schema }) to the configured URL and expects { "result": string | object } back. This is the same envelope the prompt-transport copy-paste mode serves, so a tiny script, a self-hosted gateway, a company proxy or any chatbot-with-an-API works. Contract documented in docs/ai-providers.md.

Repo placement: `packages/ai-adapters/src/custom-endpoint.ts` (136 lines).

Rules:

- Request body is the AI envelope JSON with exactly v, feature, system, prompt, schema.
- Expected response shape is { "result": string | object }.
- Envelope matches the prompt-transport copy-paste mode.
- Contract documented in docs/ai-providers.md.

Acceptance:

- [x] POSTs the five-field AI envelope to the configured URL
- [x] Accepts string or object `result` responses
- [x] Envelope parity with prompt-transport mode

Baseline: Implemented. Custom endpoint provider shipped in packages/ai-adapters.

Dependencies: prompt-transport envelope family (copy-paste mode); docs/ai-providers.md.

Notes: Envelope parity is the interoperability guarantee: anything that can serve copy-paste prompts can serve as a provider.

### DISC-1192 AI network seam contract

What it does: The single network seam for every provider. All outbound AI traffic goes through `networkFetch`. On Node it is the global fetch. Runtimes where the global fetch is unsuitable (the Tauri hub worker: webview CORS would block provider APIs) install their own with `setNetworkFetch` before the first AI call - providers pick it up lazily, so registration order does not matter.

Repo placement: `packages/ai-adapters/src/network.ts` (18 lines).

Rules:

- Every provider's outbound traffic goes through `networkFetch`.
- Default implementation is the global fetch (Node).
- `setNetworkFetch` installs an override before the first AI call (Tauri hub worker case: webview CORS).
- Providers resolve the implementation lazily; registration order does not matter.

Acceptance:

- [x] Single `networkFetch` seam for all providers
- [x] `setNetworkFetch` override with lazy pickup
- [x] Order-independent registration

Baseline: Implemented. AI network seam shipped in packages/ai-adapters.

Dependencies: Tauri hub worker's fetch shim (the motivating runtime).

Notes: One seam means one place to audit, mock or guard every AI request the app makes.

### DISC-1193 Web AI lib contract

What it does: apps/web AI lib (`src/lib/ai.ts`) - the server-side import site that registers the ai-adapters providers exactly once for the web app, per the adapters' import-as-registration rule.

Repo placement: `apps/web/src/lib/ai.ts`.

Rules:

- Imports @learning-hub/ai-adapters exactly once so its side effects register providers.
- This is the web app's designated registration site.

Acceptance:

- [x] Web app registers providers through this single import site

Baseline: Implemented. Web AI lib shipped.

Dependencies: ai-adapters entry DISC-1188.

Notes: Centralizing the import keeps accidental double-registration (and its duplicate-provider errors) impossible.

### DISC-1194 Web transport seam contract

What it does: apps/web transport lib (`src/lib/transport.ts`) - the client-side apiGet/apiSend transport seam the HUD/studio family pattern pins (PLAT-1375): core computes, UI displays, and all server traffic flows through this seam.

Repo placement: `apps/web/src/lib/transport.ts` (with `transport-retry.ts` alongside for retry behaviour).

Rules:

- All client-to-server traffic flows through the transport seam (apiGet/apiSend per the pinned pattern).
- Retry behaviour lives in the sibling `transport-retry.ts`.

Acceptance:

- [x] Single transport seam for client server traffic
- [x] Retry logic separated into transport-retry

Baseline: Implemented. Web transport seam shipped.

Dependencies: transport-retry DISC-1195; the pinned HUD/studio pattern PLAT-1375.

Notes: The seam is what makes offline-queueing and retry policy enforceable in one place.

### DISC-1195 Web transport retry contract

What it does: apps/web transport-retry lib (`src/lib/transport-retry.ts`) - the retry policy companion to the transport seam, keeping backoff/retry decisions out of the call sites.

Repo placement: `apps/web/src/lib/transport-retry.ts`.

Rules:

- Retry policy centralized here; call sites do not implement their own retries.

Acceptance:

- [x] Retry policy centralized beside the transport seam

Baseline: Implemented. Transport retry shipped.

Dependencies: transport seam DISC-1194.

Notes: Central retry policy keeps flaky-network behaviour consistent across every surface.

---

_Batch 151, file 2 of 3. Entries DISC-1191 through DISC-1195. Sources: packages/ai-adapters/src heads (custom-endpoint.ts, network.ts), apps/web/src/lib listing and vein conventions, 2026-11-29._
