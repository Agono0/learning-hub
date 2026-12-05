# Board views, query keys, strict query params and remote league web helpers

**Status:** reachable - `apps/web/src/lib/board-views.ts` exists and the import graph reaches it; `apps/web/tests/query-params.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/{board-views,query-keys,query-params,remote-roster,remote-leagues-actions}.ts` (headers and bodies read this session).

### PLAT-976 Board views store contract

- **What it does:** lib/board-views.ts stores S3-24's saved custom board views device-local, because the synced `task_views` shape cannot express a multi-column board.
- **Repo placement:** `apps/web/src/lib/board-views.ts`.
- **Rules:**
  - Why device-local: a `task_views` row persists a single filter per view, enough for filtered lists but not for a multi-column board whose columns each carry a filter and an apply chip; the full shape lives here until the schema gains a columns column.
  - Views validate through core's `boardViewSchema` (kind `custom`) so the page and the engine share one contract; no web-local view shape.
  - Storage is one localStorage key (`lh-board-views`), zod-validated at every read; a corrupted record degrades to "no custom views", never a crash.
  - The store caps saved views at 20; the cap is enforced at save time, not at render.
  - Restoring sync later is a schema change the store's shape already anticipates; the device-local choice is documented as temporary.
- **Acceptance:**
  - [ ] A saved view validates against core's `boardViewSchema` and reloads intact.
  - [ ] Corrupting the stored JSON leaves the board functional with no custom views.
  - [ ] Saving a 21st view respects the 20-view cap.
- **Baseline:** [x] Implemented: `apps/web/src/lib/board-views.ts` shipped, device-local.
- **Dependencies:** PLAT-974, DISC-385, PLAT-969.
- **Cross-references:** PLAT-1708 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The header references the repo's own shared-changes doc as the process for requesting the schema column; that is recorded as a description of the repo's convention, and the store works without it.

### PLAT-977 Typed query key factory

- **What it does:** lib/query-keys.ts is the typed TanStack Query key factory: one place for the hot query keys so pages stop re-declaring ad-hoc string literals.
- **Repo placement:** `apps/web/src/lib/query-keys.ts`.
- **Rules:**
  - Every entry produces exactly the key literals or arrays already in use across the app, bit-identical strings; swapping `['decks']` for `queryKeys.decks` is a pure refactor with no behavior change.
  - Only shapes that already exist in the codebase are modeled here; the factory never invents a key a query does not already use.
  - Entries are grouped readonly tuples (`as const`); mutation of a key array is a type error, not a runtime surprise.
  - After any write, invalidate the root key (for example `decks` after any deck create, edit, delete, or mined-cards write).
  - Style follows `curriculumKeys`: grouped object, one key per domain, comments naming the invalidation trigger.
- **Acceptance:**
  - [ ] A script comparing factory output to the literals previously in components finds zero diffs.
  - [ ] Adding a key for a query shape not present in the app is rejected in review.
  - [ ] A deck write invalidates the `decks` root key.
- **Baseline:** [x] Implemented: `apps/web/src/lib/query-keys.ts` shipped.
- **Dependencies:** none beyond TanStack Query.
- **Notes:** The bit-identical rule is what makes adoption safe file by file; a "cleaner" key that differs breaks cache sharing.

### PLAT-978 Strict query-string parameter readers

- **What it does:** lib/query-params.ts provides strict integer readers for GET and DELETE handlers, because `Number(param)` is unsafe on its own.
- **Repo placement:** `apps/web/src/lib/query-params.ts`.
- **Rules:**
  - The failure modes being defended: `-1` is SQLite's "no limit", `NaN` binds as NULL, `1.5` and `Infinity` pass a bare truthiness check, and an empty string becomes `0`.
  - `parseIntStrict` accepts only base-10 integers matching up to 15 digits with an optional sign; it rejects empty, whitespace, decimals, exponents, hex, and Infinity, returning null.
  - Higher-level readers take a fallback plus explicit min and max; a missing, empty, non-numeric, or out-of-range parameter returns the fallback.
  - The helpers never throw and never return a non-finite or out-of-range number, whatever the raw string.
  - Handlers must use these readers for every numeric query parameter; a bare `Number()` in a handler is a defect.
- **Acceptance:**
  - [ ] `-1`, `1.5`, `1e3`, `0x10`, `Infinity`, `''`, and `' '` all fail strict parsing.
  - [ ] An out-of-range limit returns the fallback, not the raw value.
  - [ ] No handler path can bind NaN to a SQL parameter.
- **Baseline:** [x] Implemented: `apps/web/src/lib/query-params.ts` shipped.
- **Dependencies:** PLAT-955 (handler-side guard family).
- **Notes:** The 15-digit cap keeps values inside JavaScript's safe-integer range with room to spare.

### PLAT-979 Remote roster read model

- **What it does:** lib/remote-roster.ts is the web read model for a remote league's public state; the parser lives in core so the CLI shows exactly what the panel shows.
- **Repo placement:** `apps/web/src/lib/remote-roster.ts`.
- **Rules:**
  - The file is a pure re-export: `parseRemoteRoster`, `cleanName`, the row caps (`MAX_MOD_ROWS`, `MAX_ROSTER_ROWS`), and the types come from `@learning-hub/core/leagues`; this file keeps the web import path stable.
  - One parser, two surfaces: the CLI and the web panel render identical rosters because they share the core parser.
  - Display names pass through core's `cleanName`; no web-local name normalization.
  - Row caps bound what the panel renders; over-cap remote state truncates at the core constants, not at a UI guess.
  - Any parsing change lands in core; editing the re-export to add logic is a defect.
- **Acceptance:**
  - [ ] The CLI and the web panel render identical member lists for the same remote payload.
  - [ ] The file contains re-exports only (a lint-able shape).
  - [ ] Over-cap payloads truncate at the core row caps.
- **Baseline:** [x] Implemented: `apps/web/src/lib/remote-roster.ts` shipped.
- **Dependencies:** DISC-430 (the remote league groundwork this reads).
- **Notes:** Stable import paths let web code move without churning every consumer when core reorganizes.

### PLAT-980 Remote leagues request builders

- **What it does:** lib/remote-leagues-actions.ts builds request bodies for the Remote leagues panel: pure, browser-safe functions turning form fields into bodies for POST /api/leagues/remote.
- **Repo placement:** `apps/web/src/lib/remote-leagues-actions.ts`.
- **Rules:**
  - Nothing here sends a request or stores a secret: builders return `{ ok, body }` results, and the component owns the fetch.
  - Every membership change is queued first (action `enqueue`) and then pushed with action `sync`, so an offline device keeps the change instead of losing it.
  - Mutations validate against core's `LeagueMutationSchema`; a builder never emits a mutation core would reject.
  - Invite codes generate and digest through core (`generateInviteCode`, `digestInviteCode`); only the digest crosses the wire, never the raw code after setup.
  - A link target is a server URL plus remote league id; builders keep the two together so a mutation can never be queued against the wrong league.
- **Acceptance:**
  - [ ] An enqueue body for a join validates against `LeagueMutationSchema`.
  - [ ] The panel's offline flow stores an enqueue, and a later sync pushes it unchanged.
  - [ ] No builder performs network I/O (verifiable by import graph).
- **Baseline:** [x] Implemented: `apps/web/src/lib/remote-leagues-actions.ts` shipped.
- **Dependencies:** DISC-430, DISC-431, PLAT-979.
- **Notes:** Enqueue-then-sync is the offline contract; a direct sync without enqueue would lose changes made offline.
