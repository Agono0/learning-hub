# Local Sync Spec Entries - Tasks Tags and Lib Hooks A

Local-sync and device-discovery entries for the local-sync lane. Batch 163, file 3 of 3: the tags routes, then the lib hooks second pass opens (api error, id param, permissions, tracked title). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1286 Tasks tags routes contract

What it does: Tags (the file cites S3-17, recorded descriptively). GET /api/tasks-tags returns every tag in creation order (the file records that the S3-23 tag pages and filter chips read this); POST creates from `{ name, color? }` with names normalized and unique (a duplicate is a 409). By-id: PATCH takes `{ name?, color? }` (renames re-normalize; a name clash is a 409); DELETE unlinks every task, then removes the row.

Repo placement: `apps/web/src/server/handlers/tasks-tags/route.ts` (33 lines) and `apps/web/src/server/handlers/tasks-tags/[id]/route.ts` (39 lines).

Rules:

- Tag names are normalized and unique; duplicates and rename clashes are 409.
- List order is creation order.
- Tag delete unlinks every task first; tasks themselves survive.

Acceptance:

- [x] Normalized-unique names with 409 on clash
- [x] Unlink-then-delete semantics

Baseline: Implemented. Tasks tags routes shipped.

Dependencies: DISC-529 (createTaskTag, listTaskTags, updateTaskTag, deleteTaskTag); PLAT-1705.

Notes: 409-on-clash keeps tag identity stable for the filter chips that key on names.

### DISC-1287 useApiError hook contract

What it does: One hook for presenting request failures to the user. Bridges `@learning-hub/core/errors` classification to the kit's Toast plus Callout: hand it any thrown value (react-query's error, a caught fetch), get a classified AppError back and an optional toast. One voice for every failure; pages stop hand-rolling "Something went wrong" strings.

Repo placement: `apps/web/src/lib/use-api-error.ts` (75 lines, 'use client').

Rules:

- Classification comes from core's classifyError; the hook only binds it to Toast/Callout.
- Accepts any thrown value, not just typed errors.

Acceptance:

- [x] Core classification bridged to kit Toast/Callout
- [x] Any-thrown-value input

Baseline: Implemented. useApiError hook shipped.

Dependencies: errors core (classifyError, AppError); Toast kit.

Cross-references: Duplicate of PLAT-1720 (canonical) for the same subject.

Notes: Centralizing the failure voice is what keeps error copy consistent across pages.

### DISC-1288 useIdParam hook contract

What it does: The positive integer `?id=` of the current page (null when absent/invalid). Course/lesson pages use query params instead of [id] route segments because the native apps ship a STATIC export, which cannot pre-render pages for ids that only exist at runtime. Components using this must render inside a Suspense boundary (Next.js static-export requirement).

Repo placement: `apps/web/src/lib/use-id-param.ts` (17 lines, 'use client').

Rules:

- Returns a positive integer or null; invalid values are null, never throws.
- Query-param ids are a static-export constraint, not a style choice.
- Consumers must render inside Suspense.

Acceptance:

- [x] Null-safe id parsing from search params
- [x] Recorded static-export rationale and Suspense requirement

Baseline: Implemented. useIdParam hook shipped.

Dependencies: next/navigation useSearchParams; PLAT-1238 Tasks readonly routes safety contract (the static-export family).

Notes: This one constraint is why detail pages across the app take ?id= instead of path segments.

### DISC-1289 usePermissions hook contract

What it does: React hooks over the platform permission adapter. All ask/ask-not decision logic is pure code in `@learning-hub/core/permissions` (unit-tested); these hooks only bind it to react-query plus localStorage, exposing PERMISSION_IDS, nextPermissionToAsk and shouldOfferPrompt to components.

Repo placement: `apps/web/src/lib/use-permissions.ts` (114 lines, 'use client').

Rules:

- Decision logic stays in the pure core module; the hook adds no policy.
- Binding is react-query plus localStorage only.

Acceptance:

- [x] Thin react-query/localStorage binding over core permissions
- [x] No policy logic in the hook

Baseline: Implemented. usePermissions hook shipped.

Dependencies: PLAT-1792 Platform permissions adapter contract; permissions core (PERMISSION_IDS, nextPermissionToAsk, shouldOfferPrompt).

Notes: The same core-computes/UI-displays split as the HUD pattern: core decides, hooks wire.

### DISC-1290 useTrackedTitle hook contract

What it does: The SP tracked window title as a hook (the file cites S3-43, recorded descriptively). A thin effect wrapper over core trackedTitle (all logic and formatting unit-tested there): while currentTask is set the tab shows `12m · Task title`; idle days show `Today 1h 5m`; an empty day restores the app default. The write is effect-only (never at render; SSR renders no DOM side effects) and the app default is restored on unmount so leaving a page never leaves a stale task in the chrome. Inputs are injected; day defaults to the client clock inside the effect, the one legitimate place to read it.

Repo placement: `apps/web/src/lib/use-tracked-title.ts` (69 lines, 'use client').

Rules:

- document.title writes happen in effects only, never during render.
- App default title restored on unmount.
- The client clock is read inside the effect, not at render.

Acceptance:

- [x] Effect-only title writes with unmount restore
- [x] Core-trackedTitle delegation with injected inputs

Baseline: Implemented. useTrackedTitle hook shipped.

Dependencies: core trackedTitle; SSR constraints of the static export.

Notes: Unmount restore is what keeps a finished task from haunting the browser tab.

---

_Batch 163, file 3 of 3. Entries DISC-1286 through DISC-1290. Sources: apps/web/src/server/handlers/tasks-tags heads, apps/web/src/lib heads (use-api-error.ts, use-id-param.ts, use-permissions.ts, use-tracked-title.ts), 2026-11-29._
