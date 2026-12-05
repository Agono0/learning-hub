# 14.36 Searching responses

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns finding one response among ten thousand: search and filter inside a form's inbox. The inbox is `03-form-publishing-and-responses.md` (FRS-002's family); the export is FRS-007's family; response analytics are `09-form-analytics-and-custom-domains.md`. Search here is a lookup tool, not an analysis one, and RSE-002 keeps that line.

Read in the tree before writing:

- Submissions are rows with JSON answers; search filters over field values server-side, and no search index table is added, because the inbox volume per form does not justify one at this reading.
- The inbox already paginates by the shared cursor contract (PAPI-006's family); a search result set is the same list with a filter, not a new surface.
- RDR's file owns respondent rights; searching never narrows who can ask for their own data, stated in RSE-003.

### RSE-001 The owner can search the inbox by any field's value and by the row's own facts

- **Parent / sub-features:** root of 14.36. Children RSE-002 (what search never becomes), RSE-003 (search inside the respondent-rights flow).
- **What it does:** The inbox offers a search field and per-field filters; the owner finds responses by answer text, by field value, by date range, or by the row's state.
- **Rules and edge cases:**
  - 1. Search covers the answers and the row facts: any text answer by substring, choice and date fields by exact filter, the submission date by range, and the row states (edited, kiosk-marked, slot-cancelled) by filter.
  - 2. Matching is case-folded and diacritic-insensitive, following the same normalization the card browser uses (LCL-002's family), so an Arabic search behaves like an Arabic sort.
  - 3. The active filters are visible as chips on the inbox, and the result count names itself, so a narrow result never reads as a small form.
  - 4. Search composes with the inbox's existing sort and pagination, because a result set you cannot page is a result set you cannot use.
  - 5. Search runs server-side over the form's own rows only; there is no cross-form search, stated in RSE-002.
  - 6. A test seeds responses and asserts substring, choice, date-range and state filters, each alone and composed.
  - 7. A test asserts diacritic-insensitive matching on Arabic answers.
  - 8. A test pages a filtered set and asserts cursor stability.
- **Data:** no new tables; queries over the submissions rows.
- **API and events:** the inbox route takes filter parameters (`new` parameters). No events.
- **UI:** the search field and the filter chips.
- **Repo placement:** core `packages/core/src/forms/response-search.ts` (`new`), inbox (exists, touched), tests (`new`).
- **Dependencies:** FRS-002, LCL-002, PAPI-006.
- **Acceptance:**
  - [ ] Substring, choice, date-range and state filters, composable.
  - [ ] Case-folded, diacritic-insensitive matching.
  - [ ] Visible chips and a named result count.
  - [ ] Cursor-stable pagination over results.
- **Test plan:** a per-filter test; a composition test; an Arabic matching test.
- **Sources:** our design; the normalization rule follows LCL-002's family.
- **Baseline:** `[ ]` no inbox search exists.
- **Arabic and RTL:** The chips and labels are translated; matching honors Arabic letter forms.

### RSE-002 Search is a lookup tool: no analytics, no cross-form reach, no saved audiences

- **Parent / sub-features:** RSE-001. Children RSE-002.1 (the boundaries), RSE-002.2 (the export interaction).
- **What it does:** Search answers "find me that response"; it never aggregates, never crosses forms, and never saves a filter set as a named audience.
- **Rules and edge cases:**
  - 1. No aggregation in search: no counts-by-answer, no charts, no trends, because analytics have their own file (09) with its own rules, and search that computes becomes surveillance with a find box.
  - 2. No cross-form search: each form's inbox is its own boundary, because a form owner's reach across forms they own is a different question, and it is not answered by a search box.
  - 3. No saved filter sets: a filter is ephemeral, because a named saved slice of respondents is a list, and lists of people are a responsibility this file refuses to create.
  - 4. Exporting a filtered view exports exactly the visible filter's results under FRS-007's own rules, with the filter stated in the export summary, so a partial export is never mistaken for a full one.
  - 5. Search access is the inbox's own access; there is no narrower "search but not read" role, because searching is reading.
  - 6. A test asserts no aggregate appears in search results.
  - 7. A test exports a filtered set and asserts the summary names the filter.
- **Data:** no new data.
- **API and events:** part of RSE-001's route and the export route. No new events.
- **UI:** the export summary's filter line.
- **Repo placement:** core `packages/core/src/forms/response-search.ts` (`new`), tests (`new`).
- **Dependencies:** RSE-001, FRS-007.
- **Acceptance:**
  - [ ] No aggregation in search.
  - [ ] No cross-form reach.
  - [ ] No saved audiences.
  - [ ] Filtered exports name their filter.
  - [ ] Search access equals inbox access.
- **Test plan:** a no-aggregation test; a filtered-export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no search exists to bound.
- **Arabic and RTL:** The export summary line is translated.

### RSE-003 A respondent's data request can be served from search, and search serves nothing else quietly

- **Parent / sub-features:** RSE-001. Children RSE-003.1 (the rights flow), RSE-003.2 (the audit).
- **What it does:** When a respondent asks for their answers (RDR-001's family), the owner finds the response through search; the rights flow records that a search served it, and search itself leaves no other trace.
- **Rules and edge cases:**
  - 1. The rights flow starts from search: the owner filters by the identity the respondent gave, and the found rows feed RDR's export or deletion path unchanged.
  - 2. The rights case records which search located the rows, as part of its own record (RDR's family), so the handling of a request is reconstructable.
  - 3. Outside a rights case, searches are not logged per query, because logging what an owner looks for in their own inbox is a watcher watching the watcher.
  - 4. A respondent's identity used in a rights search is never autocomplete-suggested elsewhere, because the search box has no memory.
  - 5. A test runs a rights case from search and asserts the case records the locating filter.
  - 6. A test asserts no per-query log exists outside rights cases.
- **Data:** the rights case record (RDR's family); no new search tables.
- **API and events:** part of RSE-001's route. No new events.
- **UI:** the rights flow's locate step.
- **Repo placement:** core `packages/core/src/forms/response-search.ts` (`new`), rights flow (exists, touched), tests (`new`).
- **Dependencies:** RSE-001, RDR-001.
- **Acceptance:**
  - [ ] Rights cases start from search.
  - [ ] The case records the locating filter.
  - [ ] No query logging otherwise.
  - [ ] No identity autocomplete memory.
- **Test plan:** a rights-flow test; a no-log test.
- **Sources:** our design.
- **Baseline:** `[ ]` no rights-search integration exists.
- **Arabic and RTL:** The locate step is translated.
