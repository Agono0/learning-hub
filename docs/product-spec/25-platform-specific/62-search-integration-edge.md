# 25. Platform specific: platform search integration edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per search-integration failure mode. Platform search basics live in 27-platform-search-integration; these entries cover corruption, privacy, locks and opt-outs.

### PLAT-626 Search index corruption recovery

- **Parent / sub-features:** 27-platform-search-integration.
- **What it does:** When the platform search index breaks.
- **Rules and edge cases:**
  1. Corruption detected by failed queries or integrity checks triggers a rebuild, not repeated errors (new rule).
  2. Rebuild happens in the background within power budgets (aligns with LSYN-065) (new rule).
  3. In-app search keeps working during rebuild; platform search degrades (new rule).
  4. Rebuilds log start and end for diagnostics (new rule).
- **Data:** Index state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform search layers (`unknown`).
- **Dependencies:** 27-platform-search-integration entries.
- **Acceptance:**
  - [ ] Corruption self-heals without user action.
- **Test plan:** Index corruption injection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-627 Search privacy in platform indexes

- **Parent / sub-features:** PLAT-626.
- **What it does:** What leaves the vault into OS search indexes.
- **Rules and edge cases:**
  1. Only items the user marked searchable enter OS indexes (aligns with 27-platform-search-integration) (new rule).
  2. Locked-app content is removed or hidden from OS indexes per PLAT-628 (new rule).
  3. Index entries contain the minimum needed for a result: title, snippet bounds, deep link (new rule).
  4. Uninstall removes all index contributions (new rule).
- **Data:** Index contribution records.
- **API and events:** None.
- **UI:** Per-item searchable marking.
- **Repo placement:** Platform search layers (`unknown`).
- **Dependencies:** PLAT-626, PLAT-628.
- **Acceptance:**
  - [ ] Unmarked content never appears in OS search.
- **Test plan:** Index content audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Marking UI localized.

### PLAT-628 Search while locked

- **Parent / sub-features:** 17-app-lock-and-protection, PLAT-627.
- **What it does:** OS search results while the app is locked.
- **Rules and edge cases:**
  1. Tapping a result while locked routes through unlock per PLAT-540 rules (new rule).
  2. Result previews respect the lock: content snippets hide, titles follow the privacy setting (PLAT-520) (new rule).
  3. Lock engagement purges sensitive index entries where the platform API allows (unverified per platform) (new rule).
  4. Unlock re-contributes index entries on the next index pass (new rule).
- **Data:** Index state.
- **API and events:** None.
- **UI:** Result previews.
- **Repo placement:** Platform search layers (`unknown`).
- **Dependencies:** PLAT-520, PLAT-540, PLAT-627.
- **Acceptance:**
  - [ ] Locked state leaks nothing through OS search.
- **Test plan:** Lock-state search inspection.
- **Sources:** Purge APIs unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-629 Index storage pressure

- **Parent / sub-features:** PLAT-626.
- **What it does:** The index under storage pressure.
- **Rules and edge cases:**
  1. The app-side index evicts per LSYN-096; OS-managed indexes follow OS rules (new rule).
  2. Index eviction degrades search to title-only, never to broken (new rule).
  3. Rebuild after eviction is incremental (new rule).
  4. Index size counts in the storage indicator (LSYN-126) (new rule).
- **Data:** Index size records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform search layers (`unknown`).
- **Dependencies:** LSYN-096, LSYN-126, PLAT-626.
- **Acceptance:**
  - [ ] Pressure degrades search gracefully.
- **Test plan:** Storage pressure with active index.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-630 Search ranking sanity

- **Parent / sub-features:** PLAT-626.
- **What it does:** Keeping result ordering sensible.
- **Rules and edge cases:**
  1. Ranking combines recency, relevance and pin state; the weights are documented (proposal) (new rule).
  2. Exact title matches always outrank fuzzy body matches (new rule).
  3. Ranking never uses engagement tracking or behavioral profiling (new rule).
  4. Ranking changes ship with test-suite updates to known query fixtures (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Results list.
- **Repo placement:** `packages/core/src/` search (`unknown`).
- **Dependencies:** PLAT-626.
- **Acceptance:**
  - [ ] Fixture queries return stable, sensible order.
- **Test plan:** Query fixture suite.
- **Sources:** Weights are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic queries rank per PLAT-528 rules.

### PLAT-631 Search localization quality

- **Parent / sub-features:** PLAT-528, PLAT-630.
- **What it does:** Search quality in every supported language.
- **Rules and edge cases:**
  1. Tokenization and stemming per language use the platform or ICU (unverified per platform) (new rule).
  2. Arabic search follows PLAT-528 normalization (new rule).
  3. CJK search works without spaces via the platform tokenizer (new rule).
  4. Per-language quality fixtures cover the supported set (new rule).
- **Data:** Language fixtures.
- **API and events:** None.
- **UI:** Search.
- **Repo placement:** `packages/core/src/` search (`unknown`).
- **Dependencies:** PLAT-528, PLAT-630.
- **Acceptance:**
  - [ ] Per-language fixtures pass.
- **Test plan:** Language fixture suite.
- **Sources:** Tokenizer availability unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic fixtures reviewed natively.

### PLAT-632 Search opt-out per item

- **Parent / sub-features:** PLAT-627.
- **What it does:** Excluding sensitive items from search.
- **Rules and edge cases:**
  1. Items can opt out of both OS and in-app search indexing (new rule).
  2. Opted-out items are findable by navigation only (new rule).
  3. Opt-out state syncs per LSYN-136 marking (new rule).
  4. Bulk opt-out is available per folder (new rule).
- **Data:** Opt-out flags.
- **API and events:** None.
- **UI:** Per-item and per-folder toggles.
- **Repo placement:** `packages/core/src/` search (`unknown`).
- **Dependencies:** LSYN-136, PLAT-627.
- **Acceptance:**
  - [ ] Opted-out content never appears in any search.
- **Test plan:** Opt-out propagation test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toggle strings localized.

### PLAT-633 Search performance bounds

- **Parent / sub-features:** PLAT-630.
- **What it does:** Search speed at vault scale.
- **Rules and edge cases:**
  1. Queries return first results within 150 ms (proposal) on reference devices at the tested vault size (new rule).
  2. Typing debounces at 150 ms (proposal) and cancels stale queries (new rule).
  3. Index updates batch to keep query latency stable during sync (new rule).
  4. Performance is regression-tested at the tested vault size in CI (new rule).
- **Data:** Latency benchmarks.
- **API and events:** None.
- **UI:** Search.
- **Repo placement:** `packages/core/src/` search (`unknown`).
- **Dependencies:** PLAT-630.
- **Acceptance:**
  - [ ] Latency budget holds at scale.
- **Test plan:** Large-vault search benchmark.
- **Sources:** Budgets are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic query latency included.
