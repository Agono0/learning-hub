# 14.113 Finding a form in the list

Header: repo read at branch head `413b93d6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the forms list as a place you search: a box that finds a form by its name, and the sorts that keep a long list readable. The list itself and its rows are `03-form-publishing-and-responses.md`'s family (FRS-001's surfaces); the published-site search a visitor uses is `11-site-navigation-search-and-redirects.md` (NAV-002), a different surface with a different corpus.

Read in the tree before writing:

- `11-site-navigation-search-and-redirects.md` (NAV-002) for the normalization rule this reuses

### FLS-001 The forms list searches names with the workspace's own normalization, and sorts by the states an owner actually hunts

- **Parent / sub-features:** FRS-001's surfaces. Children FLS-001.1 (the search), FLS-001.2 (the sorts).
- **What it does:** A search box over the workspace's forms matches on the form's name; the list sorts by last activity, name, creation date, or response count.
- **Rules and edge cases:**
  - 1. Matching follows NAV-002 rule 6's normalization: Arabic text matches without requiring diacritics, stated once here by reference, because the person searching Arabic names is the same person the site search rule was written for.
  - 2. The search covers the name only, not response contents, stated in the box's placeholder, because a list search that quietly reads respondent data is a permission question wearing a find box.
  - 3. Closed and archived forms stay in the corpus under their state, and the result row carries the state badge, because "did we ever have a form for that" is a search question too.
  - 4. The default sort is last activity, where activity means the latest of: last response, last edit, last publish, because an owner's list is a work queue before it is an archive.
  - 5. The response-count sort counts submitted responses only (junk excluded, per 81's family), because a sort by a number that includes spam sorts by the spam.
  - 6. The search and sort compose: searching inside a sort order keeps the order, and the empty state names the query with a one-tap clear (the same pattern as 10/04's filter empty state).
  - 7. The box filters as the member types, scoped to the forms their role may see, with no server round-trip per keystroke beyond the ordinary debounce, because the corpus is bounded by a workspace.
  - 8. A test searches an Arabic name without diacritics and asserts the match.
- **Data:** none; the search is a query over the forms table's name column.
- **API and events:** the list route gains `q` and `sort` parameters (`new` parameters, existing route). No events.
- **UI:** the box above the list; the sort menu; the state badges.
- **Repo placement:** the query in the list handler (`new` where-clause); the box in `apps/web` (`new` component).
- **Dependencies:** FRS-001's surfaces; NAV-002 rule 6; 81's family.
- **Acceptance:**
  - [ ] Name-only search with the stated normalization; closed and archived forms included with badges.
  - [ ] Sorts compose with search; junk never counts.
- **Test plan:** the normalization test; a state-badge test; a junk-exclusion test.
- **Sources:** our design.
- **Baseline:** [ ] verify the list route's current parameters before adding `q`.
- **Arabic and RTL:** the box mirrors; the placeholder is a translated sentence; matching follows the stated normalization.

### FLS-002 The list never gains folders or tags; the search is the organization

- **Parent / sub-features:** FLS-001.
- **What it does:** The forms list deliberately has no folder layer and no tagging; this entry states the refusal and its reason.
- **Rules and edge cases:**
  - 1. A folder tree over forms duplicates the workspace's own page hierarchy, where forms already live as children of pages (FFM-001's family), and two hierarchies is one too many.
  - 2. The search covers the form's page's name too, so "the form on the onboarding page" is findable by the page's words, because that is how owners actually remember forms.
  - 3. If the list ever outgrows search, the answer is a stated filter (by state, by owner), not a folder tree, and this entry names that as the only sanctioned growth.
- **Data:** none.
- **API and events:** none.
- **UI:** none new.
- **Repo placement:** with FLS-001.
- **Dependencies:** FLS-001; FFM-001's family.
- **Acceptance:**
  - [ ] No folder or tag UI exists on the list; page names are searchable.
- **Test plan:** a page-name search test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.
