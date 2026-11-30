# Core contracts: schema migrations C (011 online through 015 guilds and seasons)

Grounded in `packages/db/src/migrations/01{1,2,3,4,5}-*.ts` (read this session). Shipped migrations are described as-is and never renumbered.

### DISC-858 Migration 011 online contract

- **What it does:** 011-online.ts (51 lines) creates the four online engagement tables.
- **Repo placement:** `packages/db/src/migrations/011-online.ts`.
- **Rules:**
  - online_servers registers worker endpoints with an is_default flag.
  - online_identity holds the local device keypair and mode (default offline): the row whose secrets never leave the device (DISC-845, PLAT-1331).
  - online_prefs stores the opt-in online preferences; online_inbox is the append-only nudge and room-notification ledger (DISC-815).
- **Acceptance:**
  - [ ] A fresh identity row reads mode offline.
  - [ ] All four tables exist after the run.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/011-online.ts` shipped.
- **Dependencies:** DISC-815, PLAT-1126, DISC-848.
- **Notes:** Default offline is the privacy posture encoded in DDL: online is opt-in from the schema up.

### DISC-859 Migration 012 audio voice contract

- **What it does:** 012-audio-voice.ts (21 lines) creates audio_sessions for hands-free voice review and commute podcast sessions.
- **Repo placement:** `packages/db/src/migrations/012-audio-voice.ts`.
- **Rules:**
  - audio_sessions stores an optional deck_id, mode (default handsfree_review), card_count, duration_seconds, speech_engine (default webspeech), and created_at.
- **Acceptance:**
  - [ ] A session row without an explicit mode reads handsfree_review.
  - [ ] The table supports a null deck_id for deck-independent sessions.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/012-audio-voice.ts` shipped.
- **Dependencies:** DISC-795, DISC-848.
- **Notes:** One table serves both audio modes; the mode column, not the table set, distinguishes them.

### DISC-860 Migration 013 power tools contract

- **What it does:** 013-power-tools.ts (31 lines) creates quick_captures and card_embeddings.
- **Repo placement:** `packages/db/src/migrations/013-power-tools.ts`.
- **Rules:**
  - quick_captures stores text, optional source_url and source_title, tags, processed (default 0), and created_at, with an index on processed for the inbox query (PLAT-1318).
  - card_embeddings keys on card_id with ON DELETE CASCADE: deleting a card deletes its vector.
- **Acceptance:**
  - [ ] The processed index exists for the unprocessed-inbox query.
  - [ ] Deleting a card cascades to its embedding row.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/013-power-tools.ts` shipped.
- **Dependencies:** PLAT-1318, PLAT-1310, DISC-848.
- **Notes:** Cascade-by-schema keeps the embeddings index from ever pointing at a dead card.

### DISC-861 Migration 014 knowledge graph contract

- **What it does:** 014-knowledge-graph.ts (31 lines) creates concept_dependencies and anki_sync_mappings.
- **Repo placement:** `packages/db/src/migrations/014-knowledge-graph.ts`.
- **Rules:**
  - concept_dependencies stores source_concept, target_concept, strength (default 1.0), and created_at, with indexes on both endpoints for cycle checks and traversal (PLAT-1314).
  - anki_sync_mappings keys on card_id with ON DELETE CASCADE, mapping cards to Anki note and card ids per sync mode (DISC-838).
- **Acceptance:**
  - [ ] Both endpoint indexes exist for the dependency table.
  - [ ] Deleting a card cascades to its Anki mapping.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/014-knowledge-graph.ts` shipped.
- **Dependencies:** PLAT-1314, DISC-838, DISC-848.
- **Notes:** The two tables in one migration are the two halves of the same feature: where knowledge sits and where it mirrors.

### DISC-862 Migration 015 guilds and seasons contract

- **What it does:** 015-guilds-seasons.ts (57 lines) creates guilds, guild_members, seasonal_progress, and review_duels.
- **Repo placement:** `packages/db/src/migrations/015-guilds-seasons.ts`.
- **Rules:**
  - guilds stores a unique name, tag, optional description, total_xp (default 0), level (default 1), avatar_emoji, and created_at, with an index on total_xp for leaderboards.
  - guild_members, seasonal_progress (the 30-tier pass), and review_duels (1v1 rapid-recall match history) complete the multiplayer surface (DISC-810).
- **Acceptance:**
  - [ ] Duplicate guild names are rejected by the unique constraint.
  - [ ] The total_xp leaderboard index exists.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/015-guilds-seasons.ts` shipped.
- **Dependencies:** DISC-810, PLAT-1307, DISC-848.
- **Cross-references:** PLAT-1838 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Unique guild names are enforced in DDL, so the createGuild transaction never races into a duplicate.
