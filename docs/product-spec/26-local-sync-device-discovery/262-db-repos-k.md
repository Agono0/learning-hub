# Device & Sync Spec Entries - DB Repositories K

**Status:** reachable - `packages/db/src/repos/retrieval-forgetting.ts` exists and the import graph reaches it; `packages/db/tests/search-scoped.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 149, file 3 of 3: packages/db repositories (retrieval-forgetting, retrieval, search, share-channel-analytics, share-channel-collections). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1181 Retrieval forgetting repository contract

What it does: Retrieval-induced forgetting guard repository: reads cards and recent reviews, runs the pure audit in core, and stores audit summaries and dismissals. Cards, schedules and reviews are never written. Defaults from core `RIF_DEFAULTS`.

Repo placement: `packages/db/src/repos/retrieval-forgetting.ts` (227 lines).

Rules:

- Reads cards and recent reviews; runs the core pure audit.
- Persists only audit summaries and dismissals.
- Never writes cards, schedules or reviews.
- Defaults from core `RIF_DEFAULTS`.

Acceptance:

- [x] Core pure audit over cards plus recent reviews
- [x] Audit summaries and dismissals persist
- [x] No writes to cards, schedules or reviews
- [x] `RIF_DEFAULTS` sourced from core

Baseline: Implemented. Retrieval-forgetting repository shipped in packages/db.

Dependencies: retrieval-forgetting core PLAT-1659.

Notes: Dismissals persist so a user-reviewed risk does not resurface as new.

### DISC-1182 Retrieval coverage repository contract

What it does: Retrieval-coverage repository - the read-only query behind the "Read but never tested" panel (the fluency-illusion guard; the header cites Roediger and Karpicke 2006, recorded descriptively). Lists reading sources and notes that HAVE content but ZERO linked cards. Link-back columns per surface: note to card via `cards.note_id` (direct) or a minted `note_bullets.card_id`.

Repo placement: `packages/db/src/repos/retrieval.ts` (97 lines).

Rules:

- Read-only coverage query: content-bearing sources/notes with zero linked cards.
- Link-back is `cards.note_id` for notes (direct) or `note_bullets.card_id` when minted per bullet.
- Powers the "Read but never tested" panel.

Acceptance:

- [x] Coverage query lists content with zero linked cards
- [x] Link-back columns per surface as documented
- [x] Read-only

Baseline: Implemented. Retrieval coverage repository shipped in packages/db.

Dependencies: retrieval core PLAT-1592; notes PLAT-1687 and reading DISC-1178 as the covered surfaces.

Cross-references: DISC-527 pins the test file.

Notes: The fluency-illusion framing is the repo's own note, recorded descriptively.

### DISC-1183 Global search repository contract

What it does: Global search - FTS5 across the whole knowledge base: notes, cards, lessons, highlights and ideas (migration 003) plus journal entries, quotes, reading sources, projects, mindmaps, canvases, memory palaces, WOOP goals, habits, quick captures, SQ3R sessions and tutor/feynman chats (migration 018), with a graceful LIKE fallback when FTS5 is unavailable (for example a wasm build compiled without it). Read-only; the shadow tables are maintained by migrations.

Repo placement: `packages/db/src/repos/search.ts` (301 lines).

Rules:

- FTS5 over the full knowledge-base surface list recorded above.
- Graceful LIKE fallback when FTS5 is unavailable.
- Read-only; FTS shadow tables are migration-maintained, never written by queries.
- Migrations 003 and 018 are the recorded expansion points (described as-is, never renumbered).

Acceptance:

- [x] FTS5 global search over the documented surface list
- [x] LIKE fallback when FTS5 unavailable
- [x] Read-only with migration-maintained shadow tables

Baseline: Implemented. Global search shipped in packages/db.

Dependencies: migrations 003 and 018 (search surface expansion); search route PLAT-1242.

Cross-references: PLAT-1320 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The LIKE fallback keeps search working on minimal wasm builds at reduced quality, never broken.

### DISC-1184 Share channel analytics repository contract

What it does: Channel analytics - manifest-derived stats from core (`manifestAnalytics`, `ChannelManifestAnalytics`), composed with this instance's tables: proposal activity for hosted channels and sync outcomes for subscriptions.

Repo placement: `packages/db/src/repos/share-channel-analytics.ts` (95 lines).

Rules:

- Base stats come from core `manifestAnalytics` over the channel manifest.
- Instance tables add proposal activity (hosted channels) and sync outcomes (subscriptions).
- Composition is additive: core stats plus local instance facts.

Acceptance:

- [x] Core manifest analytics composed with local proposal/sync tables
- [x] Hosted-channel proposal activity and subscription sync outcomes covered

Baseline: Implemented. Share channel analytics shipped in packages/db.

Dependencies: share-channels core DISC-1145.

Notes: Analytics split matches ownership: the manifest describes the channel, the instance describes its local activity.

### DISC-1185 Share channel collections repository contract

What it does: Local persistence for channel collections. Persists `channelCollections` rows validated against the core `ChannelCollectionSchema` with the core `ChannelCollection` type.

Repo placement: `packages/db/src/repos/share-channel-collections.ts` (65 lines).

Rules:

- Persistence target is the `channelCollections` table.
- Rows validated against core `ChannelCollectionSchema`; typing via core `ChannelCollection`.

Acceptance:

- [x] Channel collections persist with core schema validation

Baseline: Implemented. Share channel collections shipped in packages/db.

Dependencies: share-channels core DISC-1145 (schema owner).

Notes: Small repo: schema-validated CRUD over one table.

---

_Batch 149, file 3 of 3. Entries DISC-1181 through DISC-1185. Sources: packages/db/src/repos heads (retrieval-forgetting.ts, retrieval.ts, search.ts, share-channel-analytics.ts, share-channel-collections.ts), 2026-11-29._
