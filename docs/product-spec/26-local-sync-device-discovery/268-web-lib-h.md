# Device & Sync Spec Entries - Web Lib H

**Status:** reachable - `apps/web/src/lib/speech.ts` exists and the import graph reaches it; `apps/web/tests/stt-client.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 153, file 3 of 3: apps/web/src/lib modules (speech, stt-client, task-trash, task-view-settings, telemetry). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1211 Web speech contract

What it does: Text-to-speech (Web Speech API) - per-card read-aloud on the review page. Graceful everywhere: when speechSynthesis is missing every call is a no-op. `isSpeechAvailable()` gates availability (window present and speechSynthesis in window).

Repo placement: `apps/web/src/lib/speech.ts` (32 lines, 'use client').

Rules:

- Availability check: window defined and speechSynthesis present.
- Missing speechSynthesis means every call is a no-op, never an error.

Acceptance:

- [x] `isSpeechAvailable()` gate
- [x] No-op behavior when speech synthesis is unavailable

Baseline: Implemented. Web speech helper shipped.

Dependencies: review page read-aloud surface; audio-engine PLAT-1706 for the heavier studio audio.

Notes: Graceful no-ops keep the review page usable in every embedding, including SSR and unsupported webviews.

### DISC-1212 STT client contract

What it does: On-device speech-to-text engine (browser only): OpenAI Whisper-tiny.en via transformers.js. Runs 100% locally on the device (WebGPU with WASM fallback). Nothing leaves the machine. Fallback priority: 1. on-device Whisper (if loaded/consented by the user), then lower paths per the module's chain.

Repo placement: `apps/web/src/lib/stt-client.ts` (178 lines, 'use client').

Rules:

- Whisper-tiny.en via transformers.js, browser-only.
- Local inference: WebGPU preferred, WASM fallback.
- Nothing leaves the machine.
- Whisper path is behind user load/consent.

Acceptance:

- [x] On-device Whisper-tiny.en with WebGPU/WASM fallback
- [x] Documented fallback priority chain
- [x] No audio leaves the device

Baseline: Implemented. STT client shipped in apps/web.

Dependencies: speech-text DISC-1210 (language helpers); audio-engine PLAT-1706.

Notes: Same on-device stance as embeddings: capability in the app layer, privacy by architecture.

### DISC-1213 Task trash store contract

What it does: Device-local trash store (the file cites S3-76 wiring of the S3-12 core, recorded descriptively) - the DELETE /api/tasks/[id] handler returns the trash entry; the client keeps it here. Device-local by design: the snapshot-sync merge must never resurrect deleted rows on other devices. Reads purge expired entries via the core TTL math and validate every record, so corruption degrades to fewer rows, never a crash.

Repo placement: `apps/web/src/lib/task-trash.ts` (88 lines).

Rules:

- Trash entries are device-local: sync must never resurrect deleted rows elsewhere.
- Reads purge expired entries via core TTL math.
- Every record validated on read; corruption degrades to fewer rows, never a crash.

Acceptance:

- [x] Device-local trash with TTL purge via core math
- [x] Validated reads degrading safely on corruption
- [x] No cross-device resurrection through snapshot sync

Baseline: Implemented. Task trash store shipped in apps/web.

Dependencies: tasks core DISC-1155 (TTL math); tasks repo PLAT-1701 (delete handler returning entries).

Notes: The never-resurrect rule is a sync-integrity property: deletion must be final across the roster.

### DISC-1214 Task view settings store contract

What it does: Task-view settings (the file cites S3-44, recorded descriptively) - the show/hide/sort/group state per view, device-local (audit L7a family: `task_views` rows persist the server-shareable half - name/kind/filter/sort/group - while these row presentation toggles stay on the device, like board-views). Zod-validated at every read: a corrupted record degrades to defaults, never a crash. Keys are per view (`default` for the un-saved list).

Repo placement: `apps/web/src/lib/task-view-settings.ts` (56 lines).

Rules:

- Split of concerns: server holds name/kind/filter/sort/group; device holds presentation toggles.
- Zod-validated reads; corruption degrades to defaults.
- Keys are per view, with `default` for the un-saved list.

Acceptance:

- [x] Per-view presentation settings device-local and validated
- [x] Corruption degrades to defaults, never a crash
- [x] `default` key for the un-saved list

Baseline: Implemented. Task view settings store shipped in apps/web.

Dependencies: board-views PLAT-1708 (same audit family); task_views schema family.

Cross-references: Duplicate of PLAT-974 (canonical) for the same subject under a spelling variant.

Notes: The server/device split mirrors board-views: shareable structure syncs, personal presentation stays put.

### DISC-1215 Web telemetry contract

What it does: Client crash reporting and telemetry service. Collects runtime crashes (window errors, unhandled promise rejections and React Error Boundary crashes), sanitizes error messages and stack traces to strip secrets/passwords, enforces a 60-second in-memory deduplication window so repeated failures do not flood the network, and dispatches crash reports to the Cloudflare Worker telemetry proxy (POST /api/v1/telemetry/crash).

Repo placement: `apps/web/src/lib/telemetry.ts` (273 lines).

Rules:

- Collects window errors, unhandled rejections and Error Boundary crashes.
- Messages and stacks are sanitized to strip secrets/passwords before dispatch.
- 60-second in-memory dedup window against report floods.
- Dispatch target is the telemetry proxy endpoint /api/v1/telemetry/crash.

Acceptance:

- [x] Three crash sources collected
- [x] Secret-stripping sanitization before dispatch
- [x] 60-second dedup window enforced
- [x] Reports go to the telemetry proxy endpoint

Baseline: Implemented. Web telemetry shipped.

Dependencies: worker telemetry proxy (the /api/v1/telemetry/crash receiver).

Notes: Sanitize-then-send is the privacy rule; the dedup window is the network-calm rule.

---

_Batch 153, file 3 of 3. Entries DISC-1211 through DISC-1215. Sources: apps/web/src/lib heads (speech.ts, stt-client.ts, task-trash.ts, task-view-settings.ts, telemetry.ts), 2026-11-29._
