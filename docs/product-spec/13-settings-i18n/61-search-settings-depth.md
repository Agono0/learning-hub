# 13.61 Search settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SRH-001, SRH-002, SRH-003, SRH-004, SRH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SRH-001 Search scope selection

- **Parent / sub-features:** SRC-001.
- **What it does:** global search scopes: cards, notes, tasks, exams, help; each scope toggles and the bar shows active scopes.
- **Rules and edge cases:**
  1. All scopes default on; at least one must stay on.
  2. Scope toggles persist per device, deliberately not synced, stated on the screen.
  3. The results screen groups by scope with per-scope counts.
  4. Empty scopes never show as zero-result groups; they are absent.
  5. Help scope searches the offline help catalog (HLP block).
- **Data:** Scope flags on device.
- **API and events:** Search routes.
- **UI:** Scope bar.
- **Repo placement:** Search; settings.
- **Dependencies:** HLP-001, SRC-001.
- **Acceptance:**
  - [ ] Disabled scope returns nothing (handler test).
  - [ ] Last-scope-on cannot be turned off (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (tasks search verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scope names are catalog entries.

### SRH-002 Arabic normalization controls in search

- **Parent / sub-features:** SRH-001.
- **What it does:** Arabic search normalizes alef forms, ta marbuta and diacritics by default (extending the verified tasks search approach); each normalizer shows as a toggle.
- **Rules and edge cases:**
  1. Defaults are on; turning one off makes matching stricter and the result count change shows immediately.
  2. The toggles explain their effect with a one-line example pair.
  3. Normalization applies to both query and indexed content, symmetric.
  4. Non-Arabic scripts are unaffected; the screen says so.
  5. The same normalizers power filters (SRH-003) and duplicate detection (DTA-003).
- **Data:** Normalizer flags in settings store.
- **API and events:** Search module.
- **UI:** Normalizer toggles.
- **Repo placement:** Settings; search.
- **Dependencies:** ARB-001, DTA-003, SRH-001, SRH-003.
- **Acceptance:**
  - [ ] Symmetric normalization on fixtures (unit test).
  - [ ] Toggle change alters results live (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (tasks search verified); research (arabic dictionaries, diacritics keyboard).
- **Baseline:** [~] tasks search normalizes; [ ] global settings.
- **Arabic and RTL:** This is the core Arabic search entry.

### SRH-003 Saved filters and filter bar

- **Parent / sub-features:** SRH-001.
- **What it does:** filter combinations (deck, tag, state, date) save by name and pin to the filter bar.
- **Rules and edge cases:**
  1. Saved filters store the query structure, not results; applying one re-runs the search.
  2. A filter that references a deleted deck or tag marks itself broken with a fix action.
  3. The bar pins at most 5 filters (`proposal`); the rest live in the saved list.
  4. Saved filters sync per account.
  5. Filter names are plain text, sanitized like card content (verified validateCardContent).
- **Data:** Saved filter rows.
- **API and events:** Search routes.
- **UI:** Filter bar; saved list.
- **Repo placement:** Search.
- **Dependencies:** DEK-003, SRH-001.
- **Acceptance:**
  - [ ] Broken filter shows fix action (handler test).
  - [ ] Saved filter re-runs (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Filter names render bidi-safe.

### SRH-004 Search index maintenance

- **Parent / sub-features:** SRH-001.
- **What it does:** the local search index reports its size and last build, with a rebuild action for corruption recovery.
- **Rules and edge cases:**
  1. Rebuild runs in the background with progress and never blocks reading old results.
  2. The index respects the archive safety limits (verified openBoundedZip patterns) when indexing imported content.
  3. A failed rebuild keeps the old index and reports the failure reason.
  4. Index size appears in storage settings (STG-001) as its own line.
  5. First launch builds the index incrementally, usable from the first chunks.
- **Data:** Index metadata rows.
- **API and events:** Search module.
- **UI:** Index status; rebuild.
- **Repo placement:** Settings; search; advanced.
- **Dependencies:** SRH-001, STG-001.
- **Acceptance:**
  - [ ] Failed rebuild keeps old index (unit test).
  - [ ] Index size matches storage line (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (archive limits verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SRH-005 Search history and privacy

- **Parent / sub-features:** SRH-001.
- **What it does:** recent searches keep locally with a count cap, one-tap clear, and a do-not-remember toggle.
- **Rules and edge cases:**
  1. History caps at 20 entries (`proposal`), oldest evicted.
  2. The toggle stops recording immediately; existing entries offer clear.
  3. History never syncs and never appears in exports; the screen says so.
  4. Suggestions from history rank below content matches.
  5. Clearing history logs nothing anywhere.
- **Data:** History rows on device.
- **API and events:** Local.
- **UI:** History list; toggle.
- **Repo placement:** Search; settings; privacy.
- **Dependencies:** PER-006, SRH-001.
- **Acceptance:**
  - [ ] Toggle stops recording (unit test).
  - [ ] History absent from exports (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
