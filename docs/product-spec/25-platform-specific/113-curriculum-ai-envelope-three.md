# Curriculum clients, AI registration, the route envelope and the 3D world layer

**Status:** reachable - `apps/web/src/lib/ai.ts` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/{curriculum-api,curriculum-server,ai,api}.ts` and `apps/web/src/lib/three/{SceneManager,Timer3DEngine,WorldAtmosphere}.ts` (headers and bodies read this session).

### PLAT-981 Curriculum API typed client

- **What it does:** lib/curriculum-api.ts is the typed client for the curriculum API: one place for paths, response types, and TanStack Query keys, so pages never re-declare interfaces.
- **Repo placement:** `apps/web/src/lib/curriculum-api.ts`.
- **Rules:**
  - Response types come from the repositories as type-only imports, erased at build time; nothing server-side reaches the client bundle through this file.
  - Query keys root at `curriculumKeys.all` (`['curriculum-v2']`), with derived keys for courses, lessons, and so on; invalidate `curriculumKeys.all` after any curriculum write.
  - All calls go through the shared transport (`apiGet` / `apiSend`); no page builds its own fetch for curriculum.
  - The client re-exports the repository types (`CatalogCourse`, `CourseOverview`, `LessonView`, `CurriculumImportReport`) so consumers import from one place.
  - Core curriculum types (`Issue`, `LhcfStats`, `LhcfSourceFormat`, `Fix`) and practice types (`Exercise`, `GradeResult`) come from core, never re-declared in the web app.
- **Acceptance:**
  - [ ] The client bundle contains no repository runtime code from this file's imports.
  - [ ] A curriculum write invalidates the `curriculum-v2` root key.
  - [ ] A page needing a curriculum type imports it from this module, not from the db package.
- **Baseline:** [x] Implemented: `apps/web/src/lib/curriculum-api.ts` shipped.
- **Dependencies:** PLAT-941, PLAT-977, DISC-391.
- **Notes:** Type-only imports are the enforcement mechanism; a value import from the db package here would leak better-sqlite3 into the client.

### PLAT-982 Curriculum server persistence

- **What it does:** lib/curriculum-server.ts is the server-side persistence for generated courses, shared by /api/ai/generate (kind 'course') and /api/curriculum (POST generate).
- **Repo placement:** `apps/web/src/lib/curriculum-server.ts`.
- **Rules:**
  - Both generation routes call the same `insertGeneratedCourse`; two write paths for a generated course are a defect.
  - The insert persists the full hierarchy, track, course, units, lessons, skills, and skill edges, in one `withTransaction`; a partial course never exists.
  - The function returns the created ids (`InsertedCourseIds`: trackId, courseId, unitIds, lesson and skill ids) so callers can link or redirect without re-querying by name.
  - Input is core's `GeneratedCourse` shape; generation happens upstream, this module only persists.
  - Mastery rows initialize alongside the course so a new course is immediately trackable (DISC-388 family).
- **Acceptance:**
  - [ ] Both generation routes produce identical stored structures for the same `GeneratedCourse`.
  - [ ] A failure mid-insert rolls back the entire course.
  - [ ] Returned ids resolve to the inserted rows.
- **Baseline:** [x] Implemented: `apps/web/src/lib/curriculum-server.ts` shipped.
- **Dependencies:** DISC-391, DISC-388, PLAT-983.
- **Notes:** Sharing one inserter is what keeps the AI path and the manual path from drifting apart.

### PLAT-983 AI provider registration contract

- **What it does:** lib/ai.ts is the server-side AI accessor whose import registers the five built-in providers into core's registry as a side effect, guaranteeing providers exist before any AI route runs.
- **Repo placement:** `apps/web/src/lib/ai.ts`.
- **Rules:**
  - Importing `@learning-hub/ai-adapters` registers anthropic, openai, openai-compatible, ollama, and custom-endpoint into core's provider registry; every AI route must go through this module so registration always happens first.
  - Core itself never imports the adapters; the web server is the composition root that wires them.
  - With no provider configured ('none', the default), every AI surface shows its manual mode instead; absence of AI is a supported state, not an error.
  - `requireAI` throws `AIUnavailableError` when no provider is configured, and routes map it to a clear response rather than a 500.
  - Client resolution reads settings from the database (`getActiveAIClientFromDb`, `getAISettingsFromDb`); the AI client interface is pinned from core.
- **Acceptance:**
  - [ ] A fresh install with default settings renders manual mode on every AI surface, with no provider errors.
  - [ ] Every AI route imports through this module (no direct adapter imports elsewhere).
  - [ ] `requireAI` without configuration surfaces the "pick a provider and model in Settings" message.
- **Baseline:** [x] Implemented: `apps/web/src/lib/ai.ts` shipped.
- **Dependencies:** PLAT-940 (settings), DISC-370.
- **Notes:** The side-effect registration is deliberate and documented; tree-shaking the import would silently break every AI route.

### PLAT-984 API route envelope contract

- **What it does:** lib/api.ts provides the server route helpers: zod body parsing, tagged errors, and the `withRoute` wrapper mapping every thrown error to one consistent JSON shape.
- **Repo placement:** `apps/web/src/lib/api.ts`.
- **Rules:**
  - A route opts in with `export const POST = withRoute(async (req) => { ... })`; the wrapper maps failures to the shared `{ error: string, detail?: unknown }` envelope.
  - The module is server-only: importing it drags in better-sqlite3, so client code must never touch it.
  - One deliberate exception (TD-08): the image route streams raw bytes with the content type from the row, because an envelope would corrupt the binary body; it is the only unwrapped route, and everything else goes through `withRoute`.
  - Body parsing is zod-first; a body failing its schema returns a validation error, not a handler crash.
  - Timezone offsets follow `Date#getTimezoneOffset()` semantics: minutes to ADD to local time to get UTC (negative east of UTC), optional with 0 as the UTC default, passed straight to core's `dayKey`.
  - Known domain errors (`CardNotFoundError`, `ValidationError`) map to their statuses; unknown errors map to the generic envelope without leaking internals.
- **Acceptance:**
  - [ ] A handler throwing any error returns the shared envelope, never an HTML error page.
  - [ ] The images route remains the only unwrapped route.
  - [ ] A UTC+2 client sends offset -120 and day-bucketing matches core's `dayKey` for it.
- **Baseline:** [x] Implemented: `apps/web/src/lib/api.ts` shipped.
- **Dependencies:** DISC-369, PLAT-978.
- **Notes:** The single envelope is what lets the client render every failure the same way; new exceptions need a documented reason like TD-08.

### PLAT-985 3D world rendering layer

- **What it does:** lib/three/ renders the 3D world and arena: procedural terrain, trees, characters, decor, atmosphere, and timer scenes built on three.js, cheap enough to run inside the native webview.
- **Repo placement:** `apps/web/src/lib/three/` (SceneManager.ts, Timer3DEngine.ts, WorldAtmosphere.ts, and the LowPoly builders).
- **Rules:**
  - Everything is procedural: no textures, no loaders; the atmosphere (gradient sky dome, drifting clouds, star dome, fireflies) is generated so the world also runs inside the native webview without asset fetching.
  - Placement and progress math come from core: decor placement via `getDecorPlacement`, hourglass progress via `calculateHourglassProgress`; the renderer consumes numbers, it does not compute game rules.
  - The scene manager composes OrbitControls with an EffectComposer chain (render, bloom, output passes); post-processing stays in this one pipeline.
  - The timer scene grows a low-poly tree from sprout to mature bloom as progress goes 0 to 1, driven by `setProgress`, with per-frame updates in `update(deltaSeconds)`.
  - Every scene object exposes `dispose()`; leaving a page must free GPU resources.
  - World mood presets apply through the atmosphere's `applyMood`, so mood changes are data, not scene rebuilds.
- **Acceptance:**
  - [ ] The world renders in the native webview with zero network asset requests.
  - [ ] Tree growth stages map to core's progress calculation, not a renderer-side curve.
  - [ ] Unmounting the world page disposes all scenes (no GPU memory growth across visits).
- **Baseline:** [x] Implemented: `apps/web/src/lib/three/` shipped.
- **Dependencies:** PLAT-937 (focus scenes), DISC-403 (world state feeding placement).
- **Notes:** Procedural-only is a hard constraint for offline and webview parity; adding a texture pipeline needs an offline story first.
