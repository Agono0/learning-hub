# On-device speech, embeddings, and calendar feed contracts

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `apps/web/tests/stt-client.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/{speech,audio-engine,stt-client,embeddings-client,calendar-feeds}.ts` (read this session).

### PLAT-958 Speech synthesis graceful-degradation contract

- **What it does:** Two browser speech modules (speech.ts for per-card read-aloud, audio-engine.ts for the hands-free engine) share one rule: speech is a nicety, never a dependency, and every call degrades to a silent no-op when the platform cannot speak.
- **Repo placement:** `apps/web/src/lib/speech.ts` and `apps/web/src/lib/audio-engine.ts`.
- **Rules:**
  - When `speechSynthesis` is missing (or any call throws), every entry point succeeds silently: `speak` returns, `speakText` resolves; no caller ever catches a speech error because none escapes.
  - Any new utterance cancels the in-flight one first (`speechSynthesis.cancel()`), so rapid card flips never queue overlapping audio.
  - The read-aloud path caps text at 600 characters before speaking, keeping one utterance bounded on cards with long content.
  - Default language is the UI language (`navigator.language`) unless the caller passes one; audio-engine exposes rate and pitch, the read-aloud path fixes rate at 1.
  - Nothing is persisted and nothing is sent anywhere: synthesis is entirely the browser's local engine.
  - The wake-lock and feedback-beep helpers in audio-engine follow the same rule: best-effort, and never a reason a session fails.
- **Acceptance:**
  - [ ] With speechSynthesis removed from window, `speak` and `speakText` both return normally.
  - [ ] Calling speak twice quickly produces only the second utterance.
  - [ ] A 2,000-character card reads at most 600 characters.
  - [ ] No network request fires from either module (code audit).
- **Baseline:** [x] Implemented: both modules shipped in `apps/web/src/lib/`.
- **Dependencies:** PLAT-022 (platform notification/speech differences at the OS level).
- **Notes:** The two modules stay separate (fire-and-forget vs promise-based engine); merge them only with a caller-by-caller migration.

### PLAT-959 On-device speech-to-text fallback ladder

- **What it does:** stt-client.ts provides browser speech-to-text with a strict fallback ladder, running 100% on-device when the user consents to the local model: nothing ever leaves the machine for transcription.
- **Repo placement:** `apps/web/src/lib/stt-client.ts`.
- **Rules:**
  - The fallback priority is fixed: on-device Whisper-tiny.en via transformers.js (WebGPU with WASM fallback), then the Web Speech API (`SpeechRecognition`/`webkitSpeechRecognition`), then graceful text input.
  - The Whisper engine loads once and is cached as a shared promise; concurrent callers join the same load, and progress listeners attach without triggering reloads.
  - Audio is resampled to 16 kHz with core's `resampleTo16k` before transcription; the engine contract takes `Float32Array` at the model's expected rate.
  - Loading the local model is consent-gated: the user opts into the download, and the ladder falls through rather than fetching the model unasked.
  - The engine reports `ready`; a non-ready engine (no WebGPU/WASM, or load failure) means the caller moves down the ladder, never an error state.
  - Model identity is explicit (`Whisper-tiny.en`, English-only); other languages fall to the Web Speech API rung.
- **Acceptance:**
  - [ ] With the model consented and WebGPU available, transcription completes with no network traffic after the initial model fetch.
  - [ ] Without consent, no model download starts and the Web Speech rung is used when available.
  - [ ] Two simultaneous `getWhisperEngine` calls share one model load.
  - [ ] A load failure leaves a non-ready engine and a working text-input fallback.
- **Baseline:** [x] Implemented: `apps/web/src/lib/stt-client.ts` shipped.
- **Dependencies:** PLAT-958 (the sibling speech capability), DISC-410 (hands-free grading consuming transcripts).
- **Notes:** The nothing-leaves-the-machine rule excludes any cloud STT endpoint; adding one would be a product decision with a privacy review.

### PLAT-960 On-device embeddings engine contract

- **What it does:** embeddings-client.ts runs MiniLM-L6-v2 in-page via transformers.js (WASM) for semantic search, deliberately kept out of packages/core so the core stays dependency-free.
- **Repo placement:** `apps/web/src/lib/embeddings-client.ts`.
- **Rules:**
  - Inference runs entirely in-page: the model is fetched once (HF CDN, then served from cache) and nothing the user embeds leaves the machine.
  - The engine loads once behind a cached promise with attachable progress listeners; the load is shared, never per-call.
  - The engine contract is `embed(texts) -> number[][]` with an explicit `dim` and `model` id; callers never assume a dimension from memory.
  - Where WebAssembly or Workers are unavailable, the loader returns a non-ready stub carrying the model id; callers check `ready` and degrade to FTS-only search (DISC-386's LIKE/FTS layers) instead of failing.
  - The module is a web-app capability behind a runtime-neutral port shape; core must not gain a transformers.js dependency.
  - Embedding writes and index storage are separate concerns; this module only computes vectors.
- **Acceptance:**
  - [ ] After the first model load, semantic search works with the network offline.
  - [ ] A browser without WASM gets a non-ready stub and working FTS search.
  - [ ] `embed` returns arrays whose length matches the declared `dim`.
  - [ ] packages/core's dependency list contains no transformers.js (lockfile audit).
- **Baseline:** [x] Implemented: `apps/web/src/lib/embeddings-client.ts` shipped.
- **Dependencies:** DISC-386 (the FTS fallback), PLAT-930.
- **Notes:** The model id and dimension are part of stored index compatibility; a model change is an index rebuild, not a config edit.

### PLAT-961 Calendar subscription device-local store

- **What it does:** calendar-feeds.ts manages the planner's iCal/CalDAV subscription list and last-imported snapshot cache in localStorage, a deliberate device-local home chosen by the audit (L7a family) until a subscriptions schema batch ships.
- **Repo placement:** `apps/web/src/lib/calendar-feeds.ts`.
- **Rules:**
  - The store is device-local on purpose: a subscription controls this device's planner overlay and carries a user-chosen color and visibility, so it does not travel in sync snapshots.
  - Every read is zod-validated: a corrupted record degrades to an empty list, never a planner crash; the schema is the single definition of a subscription row.
  - Subscription ids are stable local ids generated at add time (1 to 64 characters); they are roster keys, not secrets.
  - Fetching lives in the /api/calendar/import handler; this module contains no raw fetch, it manages the list and the per-subscription snapshot cache that lets the planner render events offline between refreshes.
  - Event and todo payloads validate against the core ics schemas before caching.
  - When the LEAD schema batch for subscriptions lands, this store migrates wholesale; entries must not grow new localStorage keys for adjacent features meanwhile.
- **Acceptance:**
  - [ ] Corrupting the localStorage record yields an empty subscription list and a working planner.
  - [ ] With the network down, the planner still renders the last imported snapshot per feed.
  - [ ] Adding a feed assigns a fresh stable id and persists immediately.
  - [ ] The module's source contains no `fetch(` call.
- **Baseline:** [x] Implemented: `apps/web/src/lib/calendar-feeds.ts` shipped.
- **Dependencies:** PLAT-956 (the same device-local philosophy), DISC-401 (the planner consuming the overlay).
- **Notes:** docs/SHARED_CHANGES.md tracks the future subscriptions table; the migration note belongs there when it happens.
