# Core contracts: schema migrations D (016 forest world through 020 push subscriptions)

Grounded in `packages/db/src/migrations/0{16,17,18,19,20}-*.ts` (read this session). Shipped migrations are described as-is and never renumbered.

### DISC-863 Migration 016 forest world economy contract

- **What it does:** 016-forest-world-economy.ts (119 lines) creates the 3D world and verified study coin economy tables.
- **Repo placement:** `packages/db/src/migrations/016-forest-world-economy.ts` importing DEFAULT_MARKET_CATALOG, computeLedgerSignature, and GENESIS_LEDGER_HASH from core world.
- **Rules:**
  - Creates user_avatars (unique user_id defaulting to default, character char_apprentice, equipped gear, unlocked items), forest_plots (trees planted from verified focus sessions), study_coin_ledger (the append-only cryptographic transaction ledger), market_items, and user_world_settings (camera mode, timer theme, integration mode).
  - The ledger's hash chain seeds from GENESIS_LEDGER_HASH with signatures computed by the same core computeLedgerSignature the world repo verifies with (DISC-831): migration and runtime share one crypto definition.
  - The market catalog seeds from the core DEFAULT_MARKET_CATALOG constant, not a migration-local copy.
- **Acceptance:**
  - [ ] The seeded ledger chain verifies from the genesis hash.
  - [ ] The seeded market items equal the core catalog.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/016-forest-world-economy.ts` shipped.
- **Dependencies:** DISC-831, DISC-848.
- **Notes:** A migration importing core constants is unusual and deliberate: the economy's crypto and catalog have exactly one definition.

### DISC-864 Migration 017 companion decor contract

- **What it does:** 017-companion-decor.ts (30 lines) adds the equipped_companion column and seeds the new companion and decor catalog entries into existing databases.
- **Repo placement:** `packages/db/src/migrations/017-companion-decor.ts`.
- **Rules:**
  - Adds user_avatars.equipped_companion for the pet that follows the scholar in the 3D world.
  - Seeds only the new entries: 016 already seeded the original catalog; INSERT OR IGNORE keeps the seed idempotent and preserves purchased rows.
  - Companion and decor purchases reuse the existing unlocked_items JSON array: no new table.
  - previewProps JSON escapes single quotes for the SQL literal.
- **Acceptance:**
  - [ ] Re-running adds no duplicate market rows.
  - [ ] A purchased item row survives reseeding untouched.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/017-companion-decor.ts` shipped.
- **Dependencies:** DISC-863, DISC-831.
- **Notes:** INSERT OR IGNORE is the whole compatibility story: new content lands, owned content never moves.

### DISC-865 Migration 018 FTS omniverse contract

- **What it does:** 018-fts-omni.ts (122 lines) extends the 003 shadow-table pattern to twelve more stores: journal entries, quotes, reading sources, projects, mindmaps, canvases, memory palaces, WOOP goals, habits, quick captures, SQ3R sessions, and tutor and feynman chat sessions.
- **Repo placement:** `packages/db/src/migrations/018-fts-omni.ts` driven by a SPECS table of FtsSpec entries.
- **Rules:**
  - Same contract as 003 (DISC-850): standalone FTS5 shadow tables kept in sync by triggers, backfilled once with DELETE plus INSERT, IF NOT EXISTS everywhere, and a graceful bail-out when the build lacks FTS5 (search degrades to LIKE).
  - Each spec declares the source table, the FTS table name, and the searchable text expression parameterized by prefix (empty for backfill, new. and old. for triggers).
  - The twelve new kinds plus 003's five are exactly the 17 SEARCH_KINDS of PLAT-1320.
- **Acceptance:**
  - [ ] Every one of the 17 search kinds has a shadow table after 003 plus 018.
  - [ ] A build without FTS5 skips cleanly.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/018-fts-omni.ts` shipped.
- **Dependencies:** DISC-850, PLAT-1320, DISC-848.
- **Notes:** The spec-table structure is what keeps twelve surfaces consistent: one loop, one trigger shape, one backfill shape.

### DISC-866 Migration 019 embeddings omniverse contract

- **What it does:** 019-embeddings-omni.ts (33 lines) creates the generic embeddings table indexing any knowledge surface for cosine related-content and semantic search.
- **Repo placement:** `packages/db/src/migrations/019-embeddings-omni.ts`.
- **Rules:**
  - Rows carry kind, ref_id, dim, and vector (a JSON number array), so one table serves notes, cards, lessons, highlights, journal entries, sources, ideas, and every future surface.
  - card_embeddings predates this table and stays untouched for compatibility; new writers use this table.
  - Vectors are produced on-device by MiniLM (apps/web/src/lib/embeddings-client.ts); nothing leaves the machine.
- **Acceptance:**
  - [ ] card_embeddings survives the migration byte for byte.
  - [ ] One embeddings row records its kind, ref, dimension, and vector.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/019-embeddings-omni.ts` shipped.
- **Dependencies:** PLAT-1365, PLAT-960, DISC-848.
- **Notes:** The on-device rule is stated in the migration header because the table is the privacy boundary: vectors of everything you know, stored nowhere else.

### DISC-867 Migration 020 push subscriptions contract

- **What it does:** 020-push-subscriptions.ts (19 lines) creates push_subscriptions so reminders arrive even when the app is closed.
- **Repo placement:** `packages/db/src/migrations/020-push-subscriptions.ts`.
- **Rules:**
  - endpoint is unique: one row per browser push endpoint.
  - keys_json holds the subscription keys; VAPID keys come out of band (environment or settings), never from this table.
  - The table pairs with the service worker; rows are this browser's endpoints and stay device-local (PLAT-1331 device-local list).
- **Acceptance:**
  - [ ] A duplicate endpoint is rejected by the unique constraint.
  - [ ] A restore never overwrites this device's subscriptions.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/020-push-subscriptions.ts` shipped.
- **Dependencies:** PLAT-1316, DISC-852, DISC-848.
- **Notes:** Endpoints and auth keys are per-browser secrets, which is why the backup contract lists the table as device-local.
