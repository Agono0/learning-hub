# Loopback hardening and delta-OTA update contracts

Grounded in `apps/native/src-tauri/src/loopback_http.rs` and `apps/native/src-tauri/src/update.rs` (read this session).

### PLAT-938 Loopback connection and read hardening

- **What it does:** loopback_http.rs supplies the std-only resource limits for the Max Focus loopback server on 127.0.0.1:47615, so idle or flooding clients cannot pin threads or memory while the server keeps answering valid clients exactly as before.
- **Repo placement:** `apps/native/src-tauri/src/loopback_http.rs` (no Tauri dependency; compiles and tests standalone).
- **Rules:**
  - At most `MAX_CONNECTIONS` (16) requests are served at once; extra connections get an inline 503 and are closed, never queued.
  - Connection slots are held by `ConnGuard`, an atomic counter guard whose Drop releases the slot, so panics and early returns cannot leak capacity.
  - A request head (request line plus headers) is capped at `MAX_HEAD_BYTES` (8 KiB); a larger head is refused with `ReadError::TooLarge`.
  - The client has `READ_DEADLINE` (5 seconds) in total to deliver a full head, and the server gives up on stalled response writes after `WRITE_TIMEOUT` (5 seconds); the inline 503 reply uses the tighter `BUSY_WRITE_TIMEOUT` (250 ms).
  - Request bodies are never read: no route uses one, and `read_request_head` stops at the blank line.
  - This is local resource and timing hardening only; it does not authenticate who owns the port and does not change the pairing model.
- **Acceptance:**
  - [ ] Opening 17 idle connections results in the 17th receiving a 503 and closure.
  - [ ] A client that sends headers one byte per second is cut off at 5 seconds with a timeout error.
  - [ ] A head larger than 8 KiB is refused before the body is read.
  - [ ] After a burst of dropped connections, the slot counter returns to zero (no leak).
- **Baseline:** [x] Implemented: `apps/native/src-tauri/src/loopback_http.rs` shipped with unit tests.
- **Dependencies:** PLAT-047 (the server these limits protect), PLAT-939.
- **Notes:** Error taxonomy is the three-variant `ReadError` (Timeout, TooLarge, Closed); new failure modes extend the enum, not ad-hoc strings.

### PLAT-939 Constant-time token comparison contract

- **What it does:** `ct_eq` compares the loopback pairing token without early exit, so the position of the first mismatch does not leak through timing; the module also states plainly what the comparison does not hide.
- **Repo placement:** `apps/native/src-tauri/src/loopback_http.rs` (`ct_eq`).
- **Rules:**
  - The comparison always walks `max(len)` bytes and folds a length difference into the result; neither a mismatch nor a length difference returns early.
  - The fold result passes through `std::hint::black_box` so the optimizer cannot turn the comparison back into an early exit.
  - Stated bound: work still grows with the longer input, so token length is not hidden from a caller that can measure it; only byte-by-byte early exit is removed. Specs and reviews must not claim more than this.
  - The presented token is bounded by the 8 KiB request-head cap, which bounds the worst-case comparison work.
  - Token checks anywhere in the native shell must use this helper, not `==` on strings or bytes.
- **Acceptance:**
  - [ ] Tokens differing in the first byte and the last byte take indistinguishable comparison paths (code inspection: single loop, no early return).
  - [ ] A token of the wrong length is rejected without an early return on the length check alone.
  - [ ] No other token comparison exists in the crate (grep for `==` against token fields returns none).
- **Baseline:** [x] Implemented: `ct_eq` in `apps/native/src-tauri/src/loopback_http.rs` shipped.
- **Dependencies:** PLAT-938.
- **Notes:** The honesty about the length bound is deliberate; mirroring it in user-facing or review documentation keeps the security claim accurate.

### PLAT-940 Update fetch agent policy

- **What it does:** update.rs fetches update metadata and artifacts through two shared blocking `ureq` agents with deliberately different timeout policies, one tuned for small metadata and one for large packages on slow networks.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (`AGENT`, `AGENT_DOWNLOAD`).
- **Rules:**
  - Metadata fetches (manifests, pointers, signatures) use the agent with a 10-second connect timeout and a 30-second overall timeout; metadata is small, so a slow metadata endpoint fails fast.
  - Artifact downloads (APK/zip packages) use the download agent with a 15-second connect timeout and a 30-second per-read timeout, and no overall transfer timeout, so a multi-megabyte package (the Android APK is around 21 MB) can stream over a slow network for as long as it keeps making progress.
  - A download stalls forever only if the network stops delivering bytes for 30 seconds; a slow-but-progressing transfer is never cut off by a wall-clock budget.
  - Both agents are shared `LazyLock` singletons; commands must not construct per-call agents.
  - HTTPS is enforced before every request, mirroring `assertHttps` in the core contract at `packages/core/src/update/index.ts`; no update fetch may downgrade to plain HTTP, including for local testing without explicit dev wiring.
  - `ureq` (blocking, std-only) is the sanctioned HTTP stack for this module per the O1-02 brief; async HTTP clients are not introduced here.
- **Acceptance:**
  - [ ] A metadata endpoint that accepts connections but never responds fails within about 30 seconds.
  - [ ] A download dripping bytes every 20 seconds completes regardless of total elapsed time.
  - [ ] A download that goes silent for 31 seconds aborts with a read timeout.
  - [ ] Constructing an update URL with an http scheme is rejected before any socket opens.
- **Baseline:** [x] Implemented: agents in `apps/native/src-tauri/src/update.rs` shipped.
- **Dependencies:** PLAT-130 (webview HTTP scope is separate from this native fetch policy).
- **Notes:** The split agents exist because one timeout policy cannot serve both a 2 KB manifest and a 21 MB APK; do not merge them.

### PLAT-941 Delta-OTA verification stance and engine staging

- **What it does:** The native update module owns signature and hash verification for the delta-OTA flow and treats any verification failure as hostile input that aborts the update, while the engine ships in tested-but-partially-wired stages.
- **Repo placement:** `apps/native/src-tauri/src/update.rs`; contracts mirror `packages/core/src/update/index.ts`, the single source of truth (see docs/updates.md).
- **Rules:**
  - A manifest whose minisign (Ed25519) signature does not verify stops the update flow; a file whose sha256 mismatches stops the update flow. Verification is never degraded to a warning, and an unverified update is never installed anyway.
  - The core package owns the contract definitions (channels, pointer files, manifests); the Rust module mirrors them and the two must not diverge. Changes land in core first.
  - Release channels are ordered nightly, beta, stable from most to least volatile, serialized lowercase; a less volatile channel never receives a build its more volatile sibling has not already carried.
  - The fetch/verify/slot/patch engine (O1-02..O1-19) is fully tested but only partially wired to commands; public-but-uncalled functions are an accepted stage pattern (same as lock_win.rs), marked with a module-level allow, not dead code to delete.
  - A/B slot download and the atomic pointer file are milestone O1-03, boot-confirm rollback O1-05; entries must not describe them as wired until the runtime wiring milestone lands.
  - The module's Rust-only dependencies (minisign-verify, sha2, ureq) are tracked through the repo's shared-changes process because Cargo.toml is a shared file; adding a dependency without that record is a review blocker.
- **Acceptance:**
  - [ ] A manifest with a flipped signature byte aborts the flow with no files written.
  - [ ] A single file with a mismatched sha256 aborts the flow even when every other file verifies.
  - [ ] The Rust channel enum serializes to exactly the lowercase strings core produces.
  - [ ] The lib build carries no warnings about the staged uncalled functions (the allow is module-scoped, not crate-wide).
- **Baseline:** [~] Partially shipped: engine and verification in `apps/native/src-tauri/src/update.rs` are implemented and tested; command wiring (O1-08/O1-09) is a later milestone by design.
- **Dependencies:** PLAT-122 (A/B slots), PLAT-940; DISC-370 (the runtime the updated shell hosts).
- **Notes:** The baseline is [~] only because command wiring is pending; the verification stance itself is fully in force for any path that runs it.
