# Device sync: signing, storage, pinned fetch, and the native shell

**Status:** reachable - `apps/web/src/server/online-signing.ts` exists and the import graph reaches it; `apps/web/tests/online-signing.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/{online-signing.ts,storage.ts,pinned-fetch-node.ts}` and `apps/native/src-tauri/src/{main.rs,lib.rs,focus.rs}` (read this session).

### DISC-1071 Online signing contract

- **What it does:** `apps/web/src/server/online-signing.ts` (70 lines) signs requests and room-join assertions for the online worker with the device key.
- **Repo placement:** `apps/web/src/server/online-signing.ts`.
- **Rules:**
  - The private key never leaves the server: the browser only ever receives a finished, short-lived join assertion; a device without a key gets null and stays anonymous.
- **Acceptance:**
  - [ ] No key material reaches the client.
- **Baseline:** [x] Implemented: `apps/web/src/server/online-signing.ts` shipped.
- **Dependencies:** Core signing payload builders.
- **Cross-references:** PLAT-1125 pins the test file.
- **Notes:** Serves the rooms and library proxies (PLAT-1570, PLAT-1572).

### DISC-1072 Image storage port contract

- **What it does:** `apps/web/src/server/storage.ts` (138 lines) is the ImageStore port: binary storage for occlusion-card images.
- **Repo placement:** `apps/web/src/server/storage.ts`.
- **Rules:**
  - Default implementation is DB-backed: bytes are base64-encoded into the images.data column so uploads work identically on Windows, Android, and browser runtimes with no filesystem; the Node-fs implementation is kept as the legacy read fallback for rows written before the DB store existed.
  - Route handlers talk only to the port via `getImageStore`, never to node:fs themselves.
- **Acceptance:**
  - [ ] Handlers never import node:fs for images.
  - [ ] Legacy on-disk rows still read.
- **Baseline:** [x] Implemented: `apps/web/src/server/storage.ts` shipped.
- **Dependencies:** `@learning-hub/db` images table.
- **Cross-references:** Duplicate of DISC-846 (canonical) for the same subject.
- **Notes:** The deliberate seam behind DISC-1056.

### DISC-1073 Pinned Node fetch contract

- **What it does:** `apps/web/src/server/pinned-fetch-node.ts` (165 lines) is connect-time address pinning for outbound fetches on Node hosts.
- **Repo placement:** `apps/web/src/server/pinned-fetch-node.ts`.
- **Rules:**
  - The hostname is resolved by its own lookup, every returned address is checked, and the socket opens to that exact validated address while the original hostname stays in the Host header, TLS SNI, and certificate verification; any private, loopback, or link-local answer refuses the request with no fallback to global fetch; redirects are never followed (the 3xx response returns and callers re-validate each hop).
- **Acceptance:**
  - [ ] TLS validates against the hostname, not the IP.
  - [ ] No silent fallback on refusal.
- **Baseline:** [x] Implemented: `apps/web/src/server/pinned-fetch-node.ts` shipped.
- **Dependencies:** node:http(s) only.
- **Cross-references:** Duplicate of DISC-1291 (canonical) for the same subject.
- **Notes:** DNS-rebinding defense complementing DISC-1070.

### DISC-1074 Native shell contract

- **What it does:** `apps/native/src-tauri/src/main.rs` (6 lines) plus `lib.rs` (385 lines) form the Learning HUB native shell.
- **Repo placement:** `apps/native/src-tauri/src/`.
- **Rules:**
  - Deliberately thin: the entire app, UI and backend (handlers on sqlite-wasm persisted in OPFS), lives in the shared web bundle built from apps/web, so every change there ships to Windows and Android unchanged; Rust provides only what a webview cannot: native dialogs, file writes, notifications, haptics, logging, window management; Windows release builds hide the console window.
- **Acceptance:**
  - [ ] No app logic lives in Rust beyond platform services.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/{main.rs,lib.rs}` shipped.
- **Dependencies:** Tauri; the shared web bundle.
- **Notes:** The thin-shell decision is the repo's recorded architecture.

### DISC-1075 Focus watchdog (Rust) contract

- **What it does:** `apps/native/src-tauri/src/focus.rs` (1080 lines) is the Max Focus watchdog and loopback pairing server on Windows.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`.
- **Rules:**
  - Two-layer enforcement: a local HTTP loopback server on 127.0.0.1:47615 paired with the Chrome MV3 extension, plus a foreground window watchdog minimizing unpermitted desktop applications; protocol helpers come from `loopback_http`.
- **Acceptance:**
  - [ ] Unpermitted foreground apps are minimized.
  - [ ] The loopback server pairs only with the extension.
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/focus.rs` shipped.
- **Dependencies:** `loopback_http`; the MV3 extension.
- **Notes:** Server-side enforcement behind PLAT-1563's lock.
