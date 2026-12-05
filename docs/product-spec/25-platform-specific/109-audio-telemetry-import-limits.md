# Audio graph, cue sequencing, crash telemetry, and import limits

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/{audio-graph,cue-sequencer,telemetry,html-limit}.ts` (read this session).

### PLAT-962 Shared audio graph singleton

- **What it does:** audio-graph.ts provides the app's single AudioContext with a master gain stage, so multiple audio features never clash or leak contexts across navigation.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` (browser-only).
- **Rules:**
  - Exactly one AudioContext exists per page: `getSharedAudioContext` creates it lazily and every consumer shares it; creating additional contexts is a bug this module exists to prevent.
  - The constructor falls back to `webkitAudioContext` where the unprefixed class is missing; the prefix handling stays inside this module.
  - All output routes through the master `GainNode`, which applies soft anti-pop ramps on gain changes; direct destination connections bypass the anti-pop protection and are not allowed.
  - Mobile autoplay policy is handled by gesture-unlock: the context resumes inside a user-gesture call path, never on a timer.
  - Every started source registers a stop callback in `activeSources`; `stopAllAudio()` invokes and clears them, and navigation or feature switches call it so no source keeps sounding after its owner unmounts.
  - Server-side use throws a fixed "browser environments" error rather than returning a stub, because silent no-ops would hide wiring bugs in audio features.
- **Acceptance:**
  - [ ] Starting audio from two features shares one context (context count stays 1).
  - [ ] Navigating away mid-playback silences everything via `stopAllAudio`.
  - [ ] A gain change produces no audible click (ramped, not stepped).
  - [ ] Importing and calling from a server context throws the documented error.
- **Baseline:** [x] Implemented: `apps/web/src/lib/audio-graph.ts` shipped.
- **Dependencies:** PLAT-958 (speech built on the same discipline), DISC-410 (circadian audio features).
- **Notes:** The singleton is why audio features must not construct their own contexts; review any new `new AudioContext` as a defect.

### PLAT-963 Cue sequencer cancellation contract

- **What it does:** cue-sequencer.ts plays a list of spoken cues with pauses between them, and its defining guarantee is that cancellation is total: `stop()` or a new `start()` cancels everything pending, including a cue still waiting out its pause.
- **Repo placement:** `apps/web/src/lib/cue-sequencer.ts`.
- **Rules:**
  - Cancellation covers pending timers, not just current speech: without it, pressing Stop during a pause lets the next cue start speaking anyway (the bug this module's header documents).
  - A new `start()` implicitly cancels the previous sequence; overlapping sequences are impossible.
  - Pauses are capped by `maxPauseMs` (default 4000): a cue asking for a longer pause waits only the cap, keeping sessions moving.
  - The scheduler is injectable (`schedule` returning a cancel function), so tests run the whole sequence deterministically without real timers.
  - `onCursor(index)` reports progress per cue and `onDone` fires exactly once per completed sequence, never after a stop.
  - The sequencer is speak-agnostic: the `speak` function is injected, so the same sequencer serves the speech engine and any future cue renderer.
- **Acceptance:**
  - [ ] Pressing Stop mid-pause results in no further cues spoken.
  - [ ] Starting a new sequence mid-pause prevents the old sequence's remaining cues.
  - [ ] A cue with pauseMs 30000 resumes after 4000 ms.
  - [ ] `onDone` never fires for a stopped sequence.
- **Baseline:** [x] Implemented: `apps/web/src/lib/cue-sequencer.ts` shipped.
- **Dependencies:** PLAT-958 (the speech engine typically injected).
- **Notes:** Keep the injected scheduler pattern; it is what makes the cancellation guarantee testable.

### PLAT-964 Client crash telemetry pipeline

- **What it does:** telemetry.ts collects runtime crashes (window errors, unhandled rejections, React error boundaries), sanitizes them, deduplicates repeats, and reports them to the telemetry proxy, with privacy rules that come before diagnostics value.
- **Repo placement:** `apps/web/src/lib/telemetry.ts`.
- **Rules:**
  - Error messages and stack traces are sanitized before leaving the device to strip secrets and passwords; a report that would carry a secret is worse than no report.
  - A 60-second in-memory deduplication window keys on the error fingerprint: a repeated failure inside the window sends nothing, so a crash loop cannot flood the network.
  - Reports go to the Cloudflare Worker telemetry proxy (`POST /api/v1/telemetry/crash`) through `remoteFetch`: the CORS-free native bridge on Tauri, standard fetch on web.
  - The payload is the fixed `CrashReportPayload` shape (error name/message, optional stack, component, app version, platform, optional device ABI, breadcrumbs, timestamp); device identity attaches via `getDeviceIdentity`, which is not a user identifier.
  - Platform values come from the device module's mapping (`android`, `windows`, `web`, `other`), never free-form strings.
  - Reporting is fire-and-forget: a failed report is dropped, never retried into a loop, and never blocks the app.
- **Acceptance:**
  - [ ] A crash whose message contains a password-shaped token reports with the token stripped.
  - [ ] The same crash 10 times in 30 seconds produces one report.
  - [ ] A report contains no user id, email, or content fields (payload audit).
  - [ ] A failing telemetry endpoint leaves the app unaffected.
- **Baseline:** [x] Implemented: `apps/web/src/lib/telemetry.ts` shipped.
- **Dependencies:** PLAT-956 (device identity), PLAT-953 (the native fetch path on Tauri).
- **Notes:** Breadcrumbs are caller-supplied records; callers must not include user content in them, and reviewers check at call sites.

### PLAT-965 HTML import size refusal mapping

- **What it does:** html-limit.ts maps the HTML/EPUB parser's size refusal to a fixed 422 response whose message never echoes the page, the chapter, or the limit math, and never offers a partial import.
- **Repo placement:** `apps/web/src/lib/html-limit.ts`.
- **Rules:**
  - Only `HtmlTooLargeError` (from core's html-scan) maps here; anything else returns null so the caller's generic error path handles it.
  - The message is fixed text with exactly two variants: chapter-kind refusals advise splitting the book or pasting text in the Markdown tab; page-kind refusals advise pasting the article text instead.
  - The message never includes the page content, the chapter title, the measured size, or the configured limit: echoing attacker-controlled content into an error is an information channel this module closes.
  - No partial import is offered: an oversized document imports nothing, so users never end up with a silently truncated book.
  - The status is always 422; size refusals are not 400 (the request was well-formed) and not 500 (nothing failed unexpectedly).
- **Acceptance:**
  - [ ] An oversized EPUB chapter yields the chapter message with 422.
  - [ ] An oversized pasted page yields the page message with 422.
  - [ ] The response contains no substring of the submitted content.
  - [ ] A non-size parser error does not map to this response.
- **Baseline:** [x] Implemented: `apps/web/src/lib/html-limit.ts` shipped.
- **Dependencies:** DISC-369 (the broader size-limit doctrine).
- **Notes:** The two messages are product copy as much as error text; wording changes go through the same review as UI copy.
