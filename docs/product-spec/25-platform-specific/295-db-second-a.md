# Platform Spec Entries - DB Second Pass A

Platform-specific entries for the platform-specific lane. Batch 170, file 1 of 3: the db second pass - the sqlite-wasm drizzle driver and the first unspecced migrations. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1837 sqlite-wasm drizzle driver contract

What it does: De-risk spike that became the driver: a drizzle instance on top of the sqlite-wasm shim. PROVEN APPROACH (the header's term, recorded descriptively), no custom session needed: drizzle-orm/better-sqlite3 consumes ONLY two members of the client - client.prepare(sql) (statements used as .run/.all/.get and .raw().get/.all, with savepoints in nested transactions going through session.run(sql.raw(...)) to prepare plus run) and client.transaction(fn) (wrapped fn with .deferred/.immediate/.exclusive variants).

Repo placement: `packages/db/src/driver/sqlite-wasm-drizzle.ts`.

Rules:

- The shim must implement exactly the two-member surface drizzle consumes: prepare and transaction.
- Nested transactions ride savepoints through prepare plus run.

Acceptance:

- [x] Two-member drizzle-compatible client surface
- [x] Recorded savepoint path for nested transactions

Baseline: Implemented. sqlite-wasm drizzle driver shipped.

Dependencies: sqlite-wasm shim PLAT-1809; hub worker PLAT-1786 (the host).

Notes: Knowing drizzle's real consumption surface is what makes a tiny shim sufficient.

### PLAT-1838 Migration 015 guilds and seasons contract

What it does: Migration 015 - Multiplayer Guilds, 1v1 Duels and Seasonal Progression: guilds and guild_members tables for collaborative study clans and pooled XP; seasonal_progress for 30-tier season pass tracking; review_duels for 1v1 rapid-recall duel match history.

Repo placement: `packages/db/src/migrations/015-guilds-seasons.ts`.

Rules:

- Shipped migration: described as-is, never renumbered.
- Three table families: guilds/members, seasonal progress, duels.

Acceptance:

- [x] Recorded table set for guilds, seasons, duels

Baseline: Implemented. Migration 015 shipped.

Dependencies: league vein entries (the consumers); DISC-1323 tournaments.

Cross-references: Duplicate of DISC-862 (canonical) for the same subject.

Notes: Migration numbers are append-only history; new migrations take fresh numbers at implementation time.

### PLAT-1839 Migration 022 goal if-then contract

What it does: Migration 022 - structured implementation intentions on goals: two optional free-text columns splitting the if-then plan into its halves (cue plus action), so the goals editor can coach the "If ... then ..." frame (the header cites the Gollwitzer and Sheeran 2006 meta-analysis with d = 0.65, recorded descriptively). The free-text if_then_plan stays as-is - purely additive, existing goals untouched.

Repo placement: `packages/db/src/migrations/022-goal-if-then.ts`.

Rules:

- Purely additive: existing goals are untouched.
- Two optional columns: cue half and action half.

Acceptance:

- [x] Additive if-then column split

Baseline: Implemented. Migration 022 shipped.

Dependencies: PLAT-1831 Implementation intentions engine contract (the consumer).

Cross-references: DISC-869 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Additive-only is the migration discipline: old data never needs rewriting for a coaching feature.

---

_Batch 170, file 1 of 3. Entries PLAT-1837 through PLAT-1839. Sources: packages/db/src/driver/sqlite-wasm-drizzle.ts, migrations/015-guilds-seasons.ts, migrations/022-goal-if-then.ts heads, 2026-11-29._
