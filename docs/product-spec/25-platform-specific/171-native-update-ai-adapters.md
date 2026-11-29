# Platform contracts: native update, loopback hardening, and AI adapters

Grounded in `apps/native/src-tauri/src/{update.rs,loopback_http.rs}` and `packages/ai-adapters/src/{index.ts,providers.ts,custom-endpoint.ts,network.ts,sdk-client.ts}` (read this session).

### PLAT-1259 Delta-OTA update contract

- **What it does:** apps/native/src-tauri/src/update.rs (3008 lines) implements delta over-the-air updates: channel pointer and build manifest contracts, minisign (Ed25519) signature verification, and sha256 per-file verification.
- **Repo placement:** `apps/native/src-tauri/src/update.rs`, mirroring `packages/core/src/update/index.ts` as the single source of truth (see docs/updates.md).
- **Rules:**
  - Verification never degrades to a warning: a manifest whose signature does not verify, or a file whose sha256 mismatches, is hostile input and aborts the update, never installs anyway.
  - Fetching uses ureq (blocking, std-only); https is enforced before every request.
  - Contracts mirror the core update module exactly.
- **Acceptance:**
  - [ ] Bad signature or hash aborts the flow.
  - [ ] Non-https URLs refuse before the request.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/update.rs` shipped.
- **Dependencies:** PLAT-1234, DISC-454.
- **Cross-references:** Duplicate of DISC-1080 (canonical) for the same subject under a spelling variant.
- **Notes:** The Play channel gate (PLAT-1234) decides whether this path is even visible; when visible, it is strict.

### PLAT-1260 Loopback server hardening contract

- **What it does:** apps/native/src-tauri/src/loopback_http.rs (443 lines) provides std-only hardening helpers for the Max Focus loopback server, kept Tauri-free so it compiles and tests on its own.
- **Repo placement:** `apps/native/src-tauri/src/loopback_http.rs` (ct_eq, read_request_head, ConnGuard).
- **Rules:**
  - ct_eq compares tokens in constant time: no early return on mismatch or length difference.
  - read_request_head bounds each request: a total deadline, a byte cap, and read/write timeouts, so an idle or slow client frees its thread.
  - ConnGuard caps connections so a flood of idle connections cannot grow threads without limit.
  - The file's own scope note: local resource and timing hardening only; it does not authenticate who owns the port.
- **Acceptance:**
  - [ ] Oversized or stalled requests release their threads.
  - [ ] The connection cap refuses excess idle connections.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/loopback_http.rs` shipped.
- **Dependencies:** PLAT-1255, LSYN-001.
- **Notes:** The honest scope note matches the extension's own limitation (PLAT-1243): loopback proves locality, not identity.

### PLAT-1261 AI adapters registration contract

- **What it does:** packages/ai-adapters/src/index.ts (31 lines) makes importing the package the registration step: side effects register the five built-in providers into core's registry.
- **Repo placement:** `packages/ai-adapters/src/index.ts` (contract documented in docs/ai-providers.md).
- **Rules:**
  - Server apps that can talk to AI import the package exactly once (apps/web does it in src/lib/ai.ts).
  - Core never imports this package: with no adapters imported, only the 'none' provider exists and every surface shows manual mode.
  - Custom providers register with registerAIProvider(name, factory).
- **Acceptance:**
  - [ ] Without the import, only the none provider exists.
- **Baseline:** [x] Implemented: `packages/ai-adapters/src/index.ts` shipped.
- **Dependencies:** PLAT-982.
- **Notes:** The none-provider default is why the app fully works offline with no AI configured.

### PLAT-1262 AI provider factories contract

- **What it does:** packages/ai-adapters/src/providers.ts (83 lines) holds the four built-in SDK provider factories, moved verbatim from core's old getAIModel switch.
- **Repo placement:** `packages/ai-adapters/src/providers.ts` over the AI SDK packages (anthropic, google, openai, openai-compatible) and core's registry (defaultModelFor, registerAIProvider).
- **Rules:**
  - Core sees only the registry; it no longer knows these providers exist.
  - Each factory takes AISettings and returns the pinned AIClient shape via makeSdkClient.
  - defaultModelFor pins each provider's default model.
- **Acceptance:**
  - [ ] Each factory registers under its pinned provider name.
- **Baseline:** [x] Implemented: `packages/ai-adapters/src/providers.ts` shipped.
- **Dependencies:** PLAT-1261, PLAT-983.
- **Cross-references:** Duplicate of DISC-1189 (canonical) for the same subject.
- **Notes:** The verbatim-move note matters: the refactor changed ownership, not behavior.

### PLAT-1263 Custom endpoint and network seam contract

- **What it does:** packages/ai-adapters/src/custom-endpoint.ts (136 lines) and network.ts (18 lines) pin the bring-your-own-endpoint provider and the single network seam for all providers.
- **Repo placement:** `packages/ai-adapters/src/custom-endpoint.ts` (the custom-endpoint provider) and `packages/ai-adapters/src/network.ts` (networkFetch, setNetworkFetch).
- **Rules:**
  - The custom-endpoint provider POSTs the AI envelope JSON (v, feature, system, prompt, schema) to the configured URL and expects a result field back, the same envelope the prompt-transport copy-paste mode serves.
  - All outbound AI traffic goes through networkFetch; runtimes where global fetch is unsuitable (the Tauri hub worker, where webview CORS would block provider APIs) install their own with setNetworkFetch before the first AI call.
  - Providers pick up the seam lazily, so registration order does not matter.
- **Acceptance:**
  - [ ] A swapped networkFetch receives all provider traffic.
- **Baseline:** [x] Implemented: `packages/ai-adapters/src/{custom-endpoint,network}.ts` shipped.
- **Dependencies:** PLAT-1261, PLAT-1030.
- **Notes:** One seam means one place to enforce policy for every provider, present and future.

### PLAT-1264 AI SDK client wrapper contract

- **What it does:** packages/ai-adapters/src/sdk-client.ts (75 lines) is the shared AI SDK to AIClient wrapper: the only place in the monorepo besides the factories that touches the ai package.
- **Repo placement:** `packages/ai-adapters/src/sdk-client.ts` (makeSdkClient over generateObject, generateText, streamText).
- **Rules:**
  - Wraps the SDK calls into the pinned AIClient port from core, including the one-retry JSON reminder behavior of the original core ai.ts.
  - Error text extraction is uniform (errText).
- **Acceptance:**
  - [ ] The retry-once JSON behavior reproduces on malformed model output.
- **Baseline:** [x] Implemented: `packages/ai-adapters/src/sdk-client.ts` shipped.
- **Dependencies:** PLAT-1262.
- **Cross-references:** Duplicate of DISC-1190 (canonical) for the same subject.
- **Notes:** Containing the SDK to one file is what keeps a provider-SDK upgrade from becoming a monorepo-wide diff.
