# Device & Sync Spec Entries - Web Lib G

**Status:** reachable - `apps/web/src/lib/remote-leagues-actions.ts` exists and the import graph reaches it; `apps/web/tests/remote-leagues-actions.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 153, file 2 of 3: apps/web/src/lib modules (remote-leagues-actions, remote-roster, search-kinds, shortcut-overrides, speech-text). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1206 Remote leagues actions contract

What it does: Request builders for the Remote leagues panel. Pure and browser-safe: they turn form fields into a body for POST /api/leagues/remote. Nothing here sends a request or stores a secret. Every membership change is queued first (action "enqueue") and then pushed with "sync", so an offline device keeps the change instead of losing it.

Repo placement: `apps/web/src/lib/remote-leagues-actions.ts` (165 lines).

Rules:

- Pure request builders; no sending, no secret storage.
- Membership changes enqueue first, then sync - offline changes are kept.

Acceptance:

- [x] Pure body builders for /api/leagues/remote
- [x] Enqueue-then-sync ordering for membership changes
- [x] No requests sent and no secrets stored here

Baseline: Implemented. Remote leagues actions shipped in apps/web.

Dependencies: league-remote-sync repo PLAT-1682 (the enqueue/sync consumer); remote leagues route.

Notes: Enqueue-first is the offline-safety rule: the queue survives until a sync can push it.

### DISC-1207 Remote roster read model contract

What it does: Read model for a remote league's public state. The parser lives in core so the CLI shows exactly what the panel shows; this file keeps the web import path stable. Re-exports the core bounds (`MAX_MOD_ROWS`, `MAX_ROSTER_ROWS`) and helpers.

Repo placement: `apps/web/src/lib/remote-roster.ts` (14 lines).

Rules:

- Parsing is core's; this module is a stable re-export path for the web app.
- Roster bounds (`MAX_MOD_ROWS`, `MAX_ROSTER_ROWS`) come from core.

Acceptance:

- [x] Re-export shim keeping the web import path stable
- [x] Core parser shared with the CLI

Baseline: Implemented. Remote roster read model shipped in apps/web.

Dependencies: league-remote repo PLAT-1683 family (core parser).

Notes: One parser, two surfaces: CLI and panel can never disagree about a roster.

### DISC-1208 Search kinds contract

What it does: Search result kinds and their display labels - the single source of truth for every face of /api/search (command palette, /search page, tests). Mirrors `SearchKind` in packages/db/src/repos/search.ts (17 surfaces) as a literal union plus a complete label map; apps/web never imports the db package at runtime (it pulls better-sqlite3), so the union is restated here and kept honest by apps/web/tests/search-palette.test.ts.

Repo placement: `apps/web/src/lib/search-kinds.ts` (50 lines).

Rules:

- Literal union plus complete label map mirroring the db `SearchKind` (17 surfaces).
- No runtime import of the db package (better-sqlite3 is native).
- Honesty enforced by the search-palette test, recorded descriptively.

Acceptance:

- [x] SearchKind union and label map restated for the client
- [x] Test-pinned parity with the db union

Baseline: Implemented. Search kinds shipped in apps/web.

Dependencies: global search repo DISC-1183 (union source).

Notes: The test is the contract keeper: a new db kind fails the palette test until the union is updated.

### DISC-1209 Shortcut overrides store contract

What it does: Shortcut overrides (the file cites S3-35, recorded descriptively) - device-local persistence for the settings section. No `user_settings` column: keyboard bindings are per-device preferences (the audit L7a family, recorded descriptively). Zod-validated on every read via core `shortcutOverridesSchema`; conflicts surface in the UI via core `detectConflicts`.

Repo placement: `apps/web/src/lib/shortcut-overrides.ts` (41 lines).

Rules:

- Device-local: bindings are per-device, no server column.
- Every read validates against core `shortcutOverridesSchema`.
- Conflict detection via core `detectConflicts`.

Acceptance:

- [x] Device-local zod-validated shortcut overrides
- [x] Core schema and conflict detection used

Baseline: Implemented. Shortcut overrides store shipped in apps/web.

Dependencies: core shortcut schema/conflicts; settings surface.

Cross-references: Duplicate of PLAT-973 (canonical) for the same subject.

Notes: Per-device bindings are deliberate: a desktop and a tablet legitimately want different keys.

### DISC-1210 Speech text helpers contract

What it does: Language-aware helpers for the hands-free audio studios. Cards are often Arabic (or Hebrew, Chinese, and others): speaking them with an English voice and scoring a spoken answer against the card with an ASCII-only filter both break for any non-Latin text. `detectSpeechLang(text, fallback)` returns the BCP-47 tag for the script the text is mostly written in, with `fallback` (default 'en-US') for Latin or empty text.

Repo placement: `apps/web/src/lib/speech-text.ts` (67 lines).

Rules:

- `detectSpeechLang` detects the dominant script and returns its BCP-47 tag.
- Latin or empty text returns the fallback ('en-US' default).
- Helpers exist because English-voice and ASCII-only scoring break on non-Latin text (recorded rationale).

Acceptance:

- [x] Script-dominant BCP-47 detection with fallback
- [x] Non-Latin card text supported for speak and score paths

Baseline: Implemented. Speech text helpers shipped in apps/web.

Dependencies: audio-engine PLAT-1706 (the consumer); stt-client DISC-1212.

Notes: Script detection is heuristic (majority script) and that is sufficient for voice selection.

---

_Batch 153, file 2 of 3. Entries DISC-1206 through DISC-1210. Sources: apps/web/src/lib heads (remote-leagues-actions.ts, remote-roster.ts, search-kinds.ts, shortcut-overrides.ts, speech-text.ts), 2026-11-29._
