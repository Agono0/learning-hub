# Device & Sync Spec Entries - Web Lib F

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `apps/web/tests/sp-project-bookmarks.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 153, file 1 of 3: apps/web/src/lib modules (plugins, project-bookmarks, query-keys, query-params, recent-searches). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1201 Web plugins bootstrap contract

What it does: Plugin bootstrap for the Next.js server (SERVER-only). API routes call `ensurePluginsLoaded` once before their first event emission, so plugins under `plugins/` are registered before any event can fire. The load promise is cached on globalThis to survive dev hot-reloads (same pattern as lib/db.ts); `loadPlugins` also dedupes by plugin name, so re-running is a no-op, not a double-setup.

Repo placement: `apps/web/src/lib/plugins.ts` (24 lines).

Rules:

- Routes call `ensurePluginsLoaded` before their first event emission.
- Load promise cached on globalThis to survive hot-reloads.
- Re-running is a no-op (name dedupe in the loader).

Acceptance:

- [x] `ensurePluginsLoaded` gates first event emission
- [x] globalThis-cached promise; idempotent re-runs
- [x] Server-only placement

Baseline: Implemented. Web plugins bootstrap shipped.

Dependencies: plugin loader PLAT-1647 and plugin contract PLAT-1646 (core).

Notes: The globalThis cache is the dev-mode correctness trick: without it every hot reload would double-register.

### DISC-1202 Project bookmarks store contract

What it does: Project bookmarks (the file cites S3-74, recorded descriptively) - device-local links/files/commands per project. SP's project notes carry a bookmark row set; the 031/032 schema has no project-attachment table, so the rows persist DEVICE-LOCAL (the same pattern as board views and calendar feed caches - JSON in localStorage, schema-validated, corrupted store reads as empty, never a crash). Restore across devices would need a migration (`project_bookmarks`), recorded as the future path.

Repo placement: `apps/web/src/lib/project-bookmarks.ts` (94 lines).

Rules:

- Device-local JSON in localStorage, schema-validated on read.
- Corrupted store reads as empty, never crashes.
- Device-local because no project-attachment table exists in the schema (recorded descriptively).

Acceptance:

- [x] Device-local schema-validated bookmark rows
- [x] Corruption degrades to empty, never a crash
- [x] Cross-device restore path recorded as future migration

Baseline: Implemented. Project bookmarks store shipped in apps/web.

Dependencies: board-views PLAT-1708 and calendar-feeds PLAT-1709 (same device-local pattern family).

Cross-references: Duplicate of PLAT-972 (canonical) for the same subject.

Notes: The corrupted-reads-as-empty rule is the standing device-local contract across this family.

### DISC-1203 Query keys factory contract

What it does: Typed TanStack Query key factory - one place for the hot query keys, so pages and components stop re-declaring ad-hoc string literals. Every entry produces EXACTLY the key literals/arrays already in use across the app (bit-identical strings), so swapping `['decks']` for `queryKeys.decks` is a pure refactor with no behavior change. Only shapes that already exist in the codebase are modelled here - keys are never invented.

Repo placement: `apps/web/src/lib/query-keys.ts` (42 lines).

Rules:

- Keys produced here are bit-identical to the literals already in use.
- Never invent key shapes that do not exist in the codebase.
- Swapping literals for factory entries is a pure refactor.

Acceptance:

- [x] Bit-identical key factory for the hot queries
- [x] No invented key shapes

Baseline: Implemented. Query keys factory shipped in apps/web.

Dependencies: TanStack Query; curriculum-api client PLAT-1712 (sibling key discipline).

Notes: Bit-identity is what makes adoption safe: cache behavior cannot change from the refactor.

### DISC-1204 Query params readers contract

What it does: Strict query-string readers for GET/DELETE handlers. `Number(param)` is unsafe on its own: `-1` is SQLite's "no limit", `NaN` binds as NULL, `1.5` and `Infinity` pass a bare `!id` check, and an empty string becomes `0`. These helpers never throw and never return a non-finite or out-of-range number. Zod-based.

Repo placement: `apps/web/src/lib/query-params.ts` (77 lines).

Rules:

- Readers never throw and never return non-finite or out-of-range numbers.
- The five recorded `Number(param)` failure modes (-1, NaN, 1.5, Infinity, empty string) are all handled.

Acceptance:

- [x] Strict numeric readers immune to the five documented failure modes
- [x] Never throws; no non-finite outputs

Baseline: Implemented. Query params readers shipped in apps/web.

Dependencies: api helpers PLAT-1705 (the routes using these readers).

Notes: The failure-mode list in the header is the exact contract: each mode maps to a guarded case.

### DISC-1205 Recent searches store contract

What it does: Recent searches - device-local memory of the last few palette queries. Pure helpers are exported for tests; storage failures (private mode, quota) degrade to "no recents" without ever throwing into the palette. Capped at 5 entries (calm, not a history wall); duplicates move to front.

Repo placement: `apps/web/src/lib/recent-searches.ts` (63 lines, 'use client').

Rules:

- Cap is exactly 5 entries.
- Duplicates move to the front.
- Storage failures degrade to no recents; never throw into the palette.
- Pure helpers exported for tests.

Acceptance:

- [x] 5-entry cap with duplicates-to-front
- [x] Storage-failure degradation without throws
- [x] Pure helpers testable in isolation

Baseline: Implemented. Recent searches store shipped in apps/web.

Dependencies: command palette surface; global search DISC-1183.

Cross-references: Duplicate of PLAT-969 (canonical) for the same subject.

Notes: The 5-cap is a calm-design choice recorded in the header: recents are a convenience, not a history.

---

_Batch 153, file 1 of 3. Entries DISC-1201 through DISC-1205. Sources: apps/web/src/lib heads (plugins.ts, project-bookmarks.ts, query-keys.ts, query-params.ts, recent-searches.ts), 2026-11-29._
