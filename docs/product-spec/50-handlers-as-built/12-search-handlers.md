# 50.12 Search handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/search/route.ts`, `apps/web/src/server/handlers/search/nl/route.ts`, `packages/db/src/repos/search.ts` and `packages/core/src/tasks/search.ts`. Neither route has an inventory entry in `26-local-sync-device-discovery/` (checked 215 to 226), so this file is their first spec coverage; the planned search experience entries live in `04-pages-workspace/12-search-experience-detail.md` and `66-error-states-semantic-bookmarks-query-planner.md` (cross-owner, referenced only). Nothing here was run; every rule was read in code.

### SRV-101 Global search: one box over knowledge surfaces and tasks

- **Parent / sub-features:** SRV (search handlers). Children: SRV-102, SRV-103.
- **What it does:** `GET /api/search?q=` answers the ⌘K palette and the /search page: FTS5 hits across 17 knowledge kinds plus open and done tasks in the same envelope.
- **Rules and edge cases:**
  1. `q` is truncated to 200 characters. An empty q still runs (knowledge search returns nothing; task search returns nothing on a blank query by core rule).
  2. `kind` must be `all`, `task` or one of the 17 `SEARCH_KINDS` (note, card, lesson, highlight, idea, journal, quote, source, project, mindmap, canvas, palace, goal, habit, capture, sq3r, chat), else 400 `unknown search kind`.
  3. `limit` (default 24, 1..50) and `offset` (default 0, 0..5000) must be bare digit strings; anything else, and any nonzero offset with kind `all` or `task`, answers 400 `invalid search bounds`. Knowledge paging exists only for a scoped kind.
  4. Knowledge hits come from `searchAll` (`packages/db/src/repos/search.ts` line 246). Unscoped, each kind contributes up to 8 hits (`PER_KIND`) and the overall list is capped at `limit`; scoped, the kind pages with `hasMore` and `nextOffset` (capped so offset + limit never exceeds 5000).
  5. FTS match expression: tokens are stripped of `"*()` characters, capped at 6 tokens, each quoted and suffixed with `*` joined by OR. Control characters in the query are replaced with spaces before anything runs (a NUL used to 500 SQLite with "unterminated string").
  6. bm25 orders inside one kind only; kinds stay grouped in SPECS order and scores are never compared across kinds. Each kind's shadow table is probed in `sqlite_master` before querying, so a database mid-migration just skips the missing kinds.
  7. When `fts_notes` is missing the whole search degrades to LIKE substring matching with `%` and `_` stripped from the term, snippet equal to the title, and the response `mode: 'like'` surfaces that in the UI for honesty.
  8. Task hits ride the same envelope with `kind: 'task'`: the handler loads up to 1000 task items (`includeDone: true`, `includeWontdo: false`), maps them through `taskToSearchDoc` (won't-do tasks return null and drop out per S3-66), ranks with core `searchTasks` (`includeDone: true`, limit 8) and maps each hit to `{ kind: 'task', id, title, snippet: notes ?? '', href: '/tasks', done }`. The cap of 8 keeps a task pile from drowning knowledge surfaces.
  9. With kind `task`, knowledge hits are an empty array and `mode` is reported as `fts5` unconditionally.
  10. The response gains `scope`, `hasMore`, `nextOffset`, `limitedOverview` and `taskCap` only when the request carried any of `kind`, `limit` or `offset`; bare callers keep the original `{ ok, hits, mode }` envelope.
- **Data:** reads the FTS shadow tables and their source tables; `listTaskItems` reads the tasks store. Nothing is written.
- **API and events:** `GET /api/search?q=&kind=&limit=&offset=`. No events.
- **UI:** the /search page composes the scoped request at `apps/web/app/search/page.tsx` line 402; the ⌘K palette consumes the same route (palette coverage in `apps/web/tests/search-palette.test.ts`).
- **Repo placement:** `apps/web/src/server/handlers/search/route.ts`; `searchAll`, `SEARCH_KINDS`, `SPECS` in `packages/db/src/repos/search.ts`; `searchTasks`, `taskToSearchDoc` in `packages/core/src/tasks/search.ts` lines 93 and 131.
- **Dependencies:** SRV-102 (task ranking); migrations 003 and 018 (the shadow tables).
- **Acceptance:**
  - [ ] `kind=bogus` answers 400.
  - [ ] `kind=all&offset=24` answers 400.
  - [ ] A query with a NUL byte answers 200 instead of 500.
  - [ ] A won't-do task matching the query never appears.
- **Test plan:** `apps/web/tests/search-scoped-api.test.ts`, `search-tasks-unified.test.ts` and `scoped-search-state.test.ts` cover the bounds, the unified tasks and the scope state; add a NUL regression test at handler level.
- **Sources:** the header files (read); test files by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** FTS5 tokenization is Unicode based and Arabic text indexes; the LIKE fallback is byte substring, so Arabic substring search still works; task folding in core lowercases but does not normalize Arabic presentation forms.

### SRV-102 Task ranking inside the unified search

- **Parent / sub-features:** SRV. Parent SRV-101.
- **What it does:** Core `searchTasks` ranks task hits deterministically: title-prefix beats title-substring beats notes, with stable tie breaks.
- **Rules and edge cases:**
  1. Folding lowercases title, notes and query before matching; there is no diacritic or presentation-form normalization.
  2. The score scans title words left to right: the first word containing the query scores `100 - wordsAfter * 3 - position`, plus 2 when the word starts with the query. A notes-only match scores 40, below any title match.
  3. The total order is score descending, then `updatedAt` descending, then longer title first, then id ascending, so equal hits sort identically on every host.
  4. An empty or whitespace query returns no hits; there is no "search everything" mode.
  5. `includeDone` and `includeArchived` are explicit options; the route passes done in and archived out (the adapter defaults `isArchived` false, so trash membership never reaches this route's ranking).
- **Data:** pure function over caller-supplied docs.
- **API and events:** reached through `GET /api/search` task hits. No events.
- **UI:** same as SRV-101.
- **Repo placement:** `packages/core/src/tasks/search.ts` `scoreDoc`, `inScope`, `searchTasks`.
- **Dependencies:** SRV-101.
- **Acceptance:**
  - [ ] A title-prefix hit ranks above a title-substring hit.
  - [ ] Any title hit ranks above any notes-only hit.
  - [ ] Two equal hits order by recency, then title length, then id.
- **Test plan:** core unit tests for the scoring tiers and tie breaks (the deterministic order is the testable contract).
- **Sources:** `packages/core/src/tasks/search.ts` lines 60 to 160 (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** matching is case-folded substring; Arabic has no case, so folding is a no-op for Arabic titles and matching stays substring based.

### SRV-103 Natural-language search: the AI plans, local FTS executes

- **Parent / sub-features:** SRV. Parent SRV-101.
- **What it does:** `POST /api/search/nl` takes a question in plain words. The AI only plans the search (1 to 4 keyword queries plus which collections to search); execution is always local FTS over the learner's own data.
- **Rules and edge cases:**
  1. `question` is 1 to 800 characters; `mode` is `ai` (default) or `manual`.
  2. With no provider configured, `AIUnavailableError` degrades to the manual plan with 200 `{ ok, usedAI: false, needsSetup: true, plan, hits, mode }`. Other AI errors go through `aiErrorResponse`.
  3. The AI plan is validated against `nlSearchPlanSchema` with the system prompt `NL_SEARCH_SYSTEM` and prompt `nlSearchPrompt(question)` from core. The plan is echoed in the response, so the learner sees what was searched.
  4. `executePlan` filters planned kinds against `SEARCH_KINDS`; unknown kinds drop out, and a plan with only unknown kinds searches every kind (the allowed list falls back to all).
  5. At most 4 queries run, each through `searchAll` with limit 12. Hits outside the planned kinds are discarded; duplicates across queries are removed by `kind:id`, first occurrence wins (so earlier queries take priority).
  6. The merged list caps at 40 hits. If any query fell back to LIKE, the response `mode` is `like`.
  7. Manual mode is the raw question as the single query across every kind (`manualPlan`), and reports `usedAI: false, needsSetup: false`.
  8. The AI never sees library content: the prompt carries only the question, and the plan is executed locally. Results are identical in shape with and without a provider.
- **Data:** reads the same FTS surfaces as SRV-101. Nothing is written.
- **API and events:** `POST /api/search/nl` returns `{ ok, usedAI, needsSetup, plan, hits, mode }`. No events.
- **UI:** the /search page posts at `apps/web/app/search/page.tsx` line 147.
- **Repo placement:** `apps/web/src/server/handlers/search/nl/route.ts`; `NL_SEARCH_SYSTEM`, `nlSearchPlanSchema`, `nlSearchPrompt` in `packages/core/src`; `requireAI` in `apps/web/src/lib/ai`.
- **Dependencies:** SRV-101 (execution); the AI transport handler (not yet specced as-built).
- **Acceptance:**
  - [ ] With no provider, mode `ai` answers 200 with `needsSetup: true` and the manual plan.
  - [ ] A plan naming a bogus kind executes against every kind.
  - [ ] Six planned queries run only four.
  - [ ] The same hit from two queries appears once.
- **Test plan:** `apps/web/tests/search-nl-api.test.ts` covers the route; add a stubbed-plan test for the unknown-kind fallback and the 4-query cap.
- **Sources:** `search/nl/route.ts` (read); `search-nl-api.test.ts` by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** the question passes to the planner unchanged; keyword quality for Arabic questions is a model question, and manual mode keeps Arabic questions working without a provider.
