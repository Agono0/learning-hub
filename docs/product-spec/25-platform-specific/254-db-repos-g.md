# Platform Spec Entries - DB Repositories G

**Status:** reachable - `packages/db/src/repos/journal.ts` exists and the import graph reaches it; `packages/db/tests/journal-written-days.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 148, file 2 of 3: packages/db repositories (journal, knowledge-graph, league-remote-sync, league-remote, leagues). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1680 Journal repository contract

What it does: Journal repository - daily reflection logging, mood tracking, small wins and AI insights. The header records the research basis descriptively (expressive writing and metacognitive reflection; Pennebaker 1997, Emmons and McCullough 2003) and notes canonical XP awards via the file's "Rule 7" citation (recorded descriptively). XP awards use core `XP_REWARDS`.

Repo placement: `packages/db/src/repos/journal.ts` (173 lines).

Rules:

- Persists daily reflections, mood, small wins and AI insights.
- XP awards come from core `XP_REWARDS`.
- Rule-7 citation recorded descriptively as the file's own note.

Acceptance:

- [x] Daily reflection, mood, small wins and AI insights persist
- [x] XP awards via core `XP_REWARDS`

Baseline: Implemented. Journal repository shipped in packages/db.

Dependencies: journal core PLAT-1642; XP system PLAT-1582.

Cross-references: Duplicate of PLAT-1313 (canonical) for the same subject.

Notes: Journal AI insights are persisted alongside the entries they derive from.

### PLAT-1681 Knowledge graph repository contract

What it does: Knowledge-graph repository covering two Milestone-13 families (the milestone label is the file's own note, recorded descriptively): curriculum concept dependencies (the prerequisite graph) and Anki note/card synchronization mappings. Anki sync mode typing (`AnkiSyncMode`) comes from core anki-connect. Bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/knowledge-graph.ts` (229 lines).

Rules:

- Two families: concept prerequisite graph and Anki sync mappings.
- `AnkiSyncMode` typing sourced from core anki-connect.
- Bounded reads via `rowLimit`.

Acceptance:

- [x] Concept dependency (prerequisite) graph persists
- [x] Anki note/card sync mappings persist
- [x] `AnkiSyncMode` from core; bounded reads

Baseline: Implemented. Knowledge-graph repository shipped in packages/db.

Dependencies: knowledge-graph core PLAT-1643; anki-connect core PLAT-1609.

Notes: Anki mappings live with the graph because note identity is keyed to concepts.

### PLAT-1682 League remote sync repository contract

What it does: The one place that pushes a linked remote league's queue and reads its state, shared by the web route and the CLI so both sign, flush and record outcomes the same way. Marked INACTIVE GROUNDWORK in the header: nothing calls it unless the owner enables remote leagues. The caller supplies the fetch, so the web server can route through its guarded fetch and tests can wire straight into a room.

Repo placement: `packages/db/src/repos/league-remote-sync.ts` (201 lines).

Rules:

- Shared sign/flush/record implementation for web route and CLI.
- INACTIVE GROUNDWORK: no caller until the owner enables remote leagues (recorded descriptively as the file's status note).
- Fetch is caller-supplied (guarded fetch on the web server; direct room in tests).

Acceptance:

- [x] Single sign/flush/record implementation shared by web route and CLI
- [x] Inactive-groundwork status recorded from the header
- [x] Caller-supplied fetch seam

Baseline: Implemented (inactive groundwork). Remote-league sync shipped but unwired until remote leagues are enabled.

Dependencies: league-remote bookkeeping PLAT-1683; online-signing server internals (worker LeagueRoom).

Notes: The caller-supplied fetch is the testability seam and the web server's guard point.

### PLAT-1683 League remote repository contract

What it does: Local bookkeeping for remote league authority links. Also marked INACTIVE GROUNDWORK (see the apps/worker LeagueRoom). A link records which remote league this device talks to and the next signing sequence number. It holds no keys and no scores: the authority owns standings; the local database only remembers where it stopped signing.

Repo placement: `packages/db/src/repos/league-remote.ts` (220 lines).

Rules:

- A link records the remote league identity and the next signing sequence number.
- No keys and no scores stored locally.
- Standings belong to the remote authority; local state is only the signing position.
- INACTIVE GROUNDWORK status recorded descriptively.

Acceptance:

- [x] Authority links persist remote identity plus next signing sequence
- [x] No keys or scores stored locally
- [x] Inactive-groundwork status recorded from the header

Baseline: Implemented (inactive groundwork). League remote bookkeeping shipped but unwired.

Dependencies: league-remote-sync PLAT-1682 (its queue pusher/reader).

Notes: Holding only the signing position keeps compromise surface minimal: there is nothing secret in this table.

### PLAT-1684 Leagues repository contract

What it does: Competitive Study Leagues repository (lh-leagues/v1): seasonal leagues with divisions, promotion/relegation rounds, head-to-head duels with Elo exchange, and seeded single-elimination tournaments. The pure rules live in `@learning-hub/core/leagues`; this module persists and reconstructs that state. Every function takes an optional trailing database handle so tests and transactions can share a connection. The largest repo file at 2,132 lines.

Repo placement: `packages/db/src/repos/leagues.ts` (2,132 lines).

Rules:

- Schema/version tag: lh-leagues/v1.
- Pure rules in core leagues; the repo persists and reconstructs state only.
- Every function accepts an optional trailing DB handle for shared connections in tests and transactions.
- Covers divisions, promotion/relegation, Elo-exchanging duels and seeded single-elimination tournaments.

Acceptance:

- [x] Seasonal leagues with divisions and promotion/relegation persist
- [x] Duels with Elo exchange and seeded single-elimination tournaments persist
- [x] Pure rules sourced from core leagues
- [x] Optional trailing DB handle on every function

Baseline: Implemented. Leagues repository shipped in packages/db.

Dependencies: leagues core DISC-1127; elo core PLAT-1581.

Notes: The trailing-handle convention is what lets league settlement join wider transactions without nested connections.

---

_Batch 148, file 2 of 3. Entries PLAT-1680 through PLAT-1684. Sources: packages/db/src/repos heads (journal.ts, knowledge-graph.ts, league-remote-sync.ts, league-remote.ts, leagues.ts), 2026-11-29._
