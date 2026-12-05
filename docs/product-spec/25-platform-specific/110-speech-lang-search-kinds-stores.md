# Speech language, search kinds, and device-local stores

**Status:** reachable - `apps/web/src/lib/channel-subscriptions-storage.ts` exists and the import graph reaches it; `apps/web/tests/channel-subscriptions-storage.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/{speech-text,search-kinds,task-trash,recent-searches,channel-subscriptions-storage}.ts` (read this session).

### PLAT-966 Script-aware speech language detection

- **What it does:** speech-text.ts picks the BCP-47 language for the hands-free audio studios from the script a card is actually written in, because speaking Arabic, Hebrew, Chinese, or other non-Latin text with an English voice, or scoring a spoken answer with an ASCII-only filter, both break.
- **Repo placement:** `apps/web/src/lib/speech-text.ts`.
- **Rules:**
  - Detection counts characters by Unicode range: Arabic (including presentation forms), Hebrew, Japanese kana, CJK ideographs, Korean hangul, Cyrillic, Devanagari, and Latin; the majority script wins.
  - The result maps to concrete BCP-47 tags (for example `ar`, `he-IL`, `ja-JP`); Latin or empty text falls back to the caller's fallback, default `en-US`.
  - Detection is majority-vote over the whole text, so a mostly Arabic card with an embedded English term still speaks Arabic.
  - Ranges live in exactly one function; features must not grow per-feature regexes for script detection.
  - The same detected language drives both synthesis voice selection and the spoken-answer scoring filter, so the two never disagree about what language a card is.
  - The function is pure and synchronous; it never loads language data or calls a service.
- **Acceptance:**
  - [ ] An Arabic card detects as `ar` and a Japanese one as `ja-JP`.
  - [ ] An empty string returns the caller's fallback.
  - [ ] A card with 80% Arabic and 20% Latin characters returns `ar`.
  - [ ] Synthesis and scoring receive the same tag for the same card.
- **Baseline:** [x] Implemented: `apps/web/src/lib/speech-text.ts` shipped.
- **Dependencies:** PLAT-958, PLAT-959.
- **Notes:** New scripts extend the count table and tag map together; a range without a tag (or vice versa) is a bug.

### PLAT-967 Search kind union client mirror

- **What it does:** search-kinds.ts is the client-side single source of truth for search result kinds and their display labels across the command palette, the /search page, and tests, restated because apps/web never imports the db package at runtime.
- **Repo placement:** `apps/web/src/lib/search-kinds.ts`.
- **Rules:**
  - The union is restated rather than imported: importing `packages/db` would pull better-sqlite3 into the client bundle, so the literal union lives here and honesty is enforced by `apps/web/tests/search-palette.test.ts`.
  - Every kind has exactly one display label in the complete label map; an unlabeled kind is a compile error, not a silent fallback.
  - The client union carries 18 kinds: the db repo's 17 (note, card, lesson, highlight, idea, journal, quote, source, project, mindmap, canvas, palace, goal, habit, capture, sq3r, chat) plus `task`, which the API's task search adds. This is a real, intentional superset today; when the db repo's `SearchKind` grows task coverage, the counts realign and this entry updates.
  - Palette chips, page chips, and tests all read labels from this map; no inline label strings elsewhere.
  - Kind ordering in the label map is the display order; reordering is a product decision, not an incidental edit.
- **Acceptance:**
  - [ ] The palette test fails if the db repo's union and this one drift beyond the documented task superset.
  - [ ] Every union member has a non-empty label.
  - [ ] No other file in apps/web declares search kind labels (code audit).
- **Baseline:** [x] Implemented: `apps/web/src/lib/search-kinds.ts` shipped with the palette test.
- **Dependencies:** DISC-386 (the server-side search whose kinds this mirrors).
- **Notes:** The restated-union pattern exists solely because of the native-addon import problem; if the db package ever splits its client-safe types, revisit this mirror.

### PLAT-968 Device-local task trash contract

- **What it does:** task-trash.ts keeps deleted tasks recoverable for a TTL window on this device only, a deliberate design so the snapshot-sync merge never resurrects deleted rows on other devices.
- **Repo placement:** `apps/web/src/lib/task-trash.ts` (wiring of the S3-12 core trash model, S3-76).
- **Rules:**
  - The trash is device-local by design: it does not sync, and a restore can only happen on the device where the delete happened.
  - The DELETE /api/tasks/[id] handler returns the trash entry and the client stores it here under the `lh:task-trash` key, capped at 200 entries.
  - Expiry uses the core TTL math (`isExpired`, `trashList`); reads purge expired entries rather than merely hiding them.
  - Every stored record validates against the full `trashEntrySchema`; corruption degrades to fewer rows, never a crash, and `deletedAt` is the stored TTL anchor that must survive the round-trip, never re-stamped.
  - Restoring re-creates the task through the normal write path; the trash entry is consumed on restore, not kept as a second copy.
  - Storage failures (private mode, quota) behave like an empty trash.
- **Acceptance:**
  - [ ] A deleted task appears in trash on the same device and nowhere else.
  - [ ] An entry past its TTL is gone from the next read.
  - [ ] A record with a re-stamped `deletedAt` fails validation (schema pins the field).
  - [ ] Entry 201 evicts according to the core list rule.
- **Baseline:** [x] Implemented: `apps/web/src/lib/task-trash.ts` shipped.
- **Dependencies:** DISC-358 (the merge semantics this design protects), DISC-388.
- **Notes:** The no-sync rule is the whole point; "sync the trash" requests need an ADR against snapshot resurrection.

### PLAT-969 Recent searches store contract

- **What it does:** recent-searches.ts remembers the last few command-palette queries on this device, deliberately capped and calm rather than a full history wall.
- **Repo placement:** `apps/web/src/lib/recent-searches.ts`.
- **Rules:**
  - The list caps at 5 entries; older queries fall off rather than accumulating a scrollable history.
  - Only queries of 2 or more trimmed characters are stored; single-character noise never lands.
  - Re-searching a term moves it to the front (case-insensitive dedupe), so the list reads most-recent-first with no duplicates.
  - Storage failures (private mode, quota) and corrupt JSON degrade to an empty list and never throw into the palette.
  - The pure helpers (`pushRecentSearch` and peers) are exported for tests; the storage wrappers stay thin.
  - Recents are device-local and never sync; they are a convenience, not data.
- **Acceptance:**
  - [ ] Pushing a 6th distinct query drops the oldest.
  - [ ] Pushing "Bio" then "bio" leaves one entry at the front.
  - [ ] A one-character query changes nothing.
  - [ ] Corrupt localStorage yields an empty list and a working palette.
- **Baseline:** [x] Implemented: `apps/web/src/lib/recent-searches.ts` shipped.
- **Dependencies:** PLAT-967 (the search UI it feeds).
- **Cross-references:** DISC-1205 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The 5-entry cap is a design choice for calm UI; raising it is a product decision.

### PLAT-970 Tolerant channel subscription parsing

- **What it does:** channel-subscriptions-storage.ts reads the stored channel subscriptions defensively, because a wrong-shape stored value previously crashed the share panel and update banner on every load, unrecoverable short of clearing site data.
- **Repo placement:** `apps/web/src/lib/channel-subscriptions-storage.ts`.
- **Rules:**
  - Parsing never throws: invalid JSON, a non-array root, or wrong-shaped entries all degrade to a filtered list, worst case empty.
  - An entry is kept only when it has an object `manifest`, an array `localItems`, and a numeric `localVersion`; anything else is dropped silently.
  - The crash history is documented in the module header (raw casts died on `.map`/`.find`); the tolerant parse is the fix and must not be "simplified" back to a cast.
  - Both consumers (share panel and update banner) read through this parser; new consumers of the same key must too.
  - Dropped entries are not repaired or written back: the store is rewritten only by the normal save path, so a one-off corruption does not silently destroy valid sibling entries.
- **Acceptance:**
  - [ ] A stored object instead of an array yields an empty list, not a crash.
  - [ ] An array with one valid and one malformed entry yields exactly the valid one.
  - [ ] The share panel renders with fully corrupt storage.
- **Baseline:** [x] Implemented: `apps/web/src/lib/channel-subscriptions-storage.ts` shipped.
- **Dependencies:** PLAT-949 (the update banner consuming it).
- **Notes:** The shape check is structural, not schema-deep; deeper validation belongs to the sync code that owns the manifest semantics.
