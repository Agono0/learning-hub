# 07.52 Design marketplace: finding items by their author

Repo checked at commit a51a9b1e. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace search code. Everything below is our design unless a Sources line says otherwise. Name search is MKT-3602 and author profiles are MKT-3604; this covers searching by author.

### MKT-5200 Searching for an author's name

- **Parent / sub-features:** child of MKT-3602, children MKT-5200.1 (scope), MKT-5200.2 (results), MKT-5200.3 (limits)
- **What it does:** Lets a reader find items by the display name they saw on an item page, without exposing anything else about the author.
- **Rules and edge cases:**
  - 1. Search matches publisher display names as well as item names and descriptions, using the same substring and normalisation rules (MKT-3602 rules 1 and 2).
  - 2. Results show the matched author with the items that matched, and never a list of everything that author has published.
  - 3. An author with no matching items does not appear as a result on its own.
  - 4. The result row shows the author's display name and the matched items, and no other author field.
  - 5. Selecting an author opens the profile (MKT-3604), which is the one place their full item list appears.
  - 6. A display name that is a common word produces many results, and the search states that it matched an author name so the results are explained.
  - 7. A test asserts an author with no matching items is absent from results.
- **Data:** search index over names and author names.
- **API and events:** none.
- **UI:** author results in the search list.
- **Repo placement:** marketplace pages, search.
- **Dependencies:** MKT-3602, MKT-3604.
- **Acceptance:**
  - [ ] Author names searched.
  - [ ] Only matching items shown.
  - [ ] No other author field in the row.
  - [ ] Match reason stated.
- **Test plan:** unit (search fixtures), integration (search a name).
- **Sources:** our design.
- **Baseline:** `[ ]` no author search.
- **Arabic and RTL:** Author names are matched with the same Arabic normalisation.

### MKT-5201 An author name that is also an item name

- **Parent / sub-features:** child of MKT-5200, children MKT-5201.1 (ambiguity), MKT-5201.2 (order), MKT-5201.3 (limits)
- **What it does:** Keeps a search that matches both a name and an author readable, since the two look alike in a list.
- **Rules and edge cases:**
  - 1. Results are grouped into two labelled groups: items and authors, items first.
  - 2. A row states which group it belongs to in words, not by styling alone.
  - 3. Order inside each group is by name, never by a relevance score, since there is no score.
  - 4. An item row shows its kind, so a name that reads like an author is still identifiable as an item.
  - 5. A search matching only authors shows the items group as empty with a stated line, rather than hiding it.
  - 6. No copy says a result is the best match.
  - 7. A test asserts a query matching both produces two labelled groups.
- **Data:** result groups.
- **API and events:** none.
- **UI:** two labelled groups.
- **Repo placement:** marketplace pages, search.
- **Dependencies:** MKT-5200.
- **Acceptance:**
  - [ ] Two groups, items first.
  - [ ] Group stated in words.
  - [ ] Name order only.
  - [ ] Empty group stated.
- **Test plan:** unit (grouping), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no grouping.
- **Arabic and RTL:** Group labels are translated; rows mirror.

### MKT-5202 What search shows about an author

- **Parent / sub-features:** child of MKT-5200, children MKT-5202.1 (fields), MKT-5202.2 (no contact), MKT-5202.3 (limits)
- **What it does:** Keeps an author result to the one field a reader needs, since a search result is not a profile.
- **Rules and edge cases:**
  - 1. An author result shows the display name and the number of that author's items matching the query.
  - 2. It shows no email, no website, no handle, no location and no join date.
  - 3. It shows no total item count, so a search result does not become a popularity signal.
  - 4. The author's full item list appears only on the profile page (MKT-3604 rule 4).
  - 5. No contact action exists on a result, and the profile states that contact goes through the item help route (MKT-3500).
  - 6. A test asserts the author result payload has two fields and no contact field.
  - 7. A test asserts no total item count is included.
- **Data:** author result fields.
- **API and events:** none.
- **UI:** a minimal author row.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-5200, MKT-3604.
- **Acceptance:**
  - [ ] Two fields only.
  - [ ] No contact, location or join date.
  - [ ] No total item count.
  - [ ] Contact route stated on the profile.
- **Test plan:** unit (payload fields), integration (open a profile).
- **Sources:** our design.
- **Baseline:** `[ ]` no field rules.
- **Arabic and RTL:** Display names keep their own script.

### MKT-5203 An author who has withdrawn everything

- **Parent / sub-features:** child of MKT-5200, children MKT-5203.1 (state), MKT-5203.2 (search), MKT-5203.3 (limits)
- **What it does:** Handles a search that leads to an author with no available items, since that is a dead end otherwise.
- **Rules and edge cases:**
  - 1. An author with no available items does not appear in search results, since the result would lead nowhere useful.
  - 2. Their profile page remains reachable from an installed item's page and lists their withdrawn items as withdrawn (MKT-3604 rule 5).
  - 3. The profile states that the author has no available items, in one line, and offers the categories link.
  - 4. No copy says the author has left, stopped publishing or is inactive, since the app does not know.
  - 5. A withdrawn item's page still names its author, so a reader can reach the profile that way.
  - 6. A test asserts an author with only withdrawn items is absent from search and present on their profile.
- **Data:** author availability.
- **API and events:** none.
- **UI:** a line on the profile.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-5200, MKT-3502.
- **Acceptance:**
  - [ ] Absent from search.
  - [ ] Profile still reachable.
  - [ ] No available items stated.
  - [ ] No claims about the author's status.
- **Test plan:** integration (withdraw all items), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no withdrawn author rule.
- **Arabic and RTL:** The line is translated.

### MKT-5204 What author search does not do

- **Parent / sub-features:** child of MKT-5200, children MKT-5204.1 (no ranking), MKT-5204.2 (wording), MKT-5204.3 (limits)
- **What it does:** Keeps author search from becoming an author directory or a ranking of publishers.
- **Rules and edge cases:**
  - 1. There is no author directory, no list of all publishers and no way to browse authors.
  - 2. Authors are never ranked, ordered by item count or marked as featured.
  - 3. Search never suggests an author whose name is close to the query.
  - 4. No copy calls an author popular, established or verified.
  - 5. The search help states that authors appear only when their items match, in one line.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no author directory route exists.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the search help.
- **Repo placement:** strings.
- **Dependencies:** MKT-5200.
- **Acceptance:**
  - [ ] No directory.
  - [ ] No ranking or featuring.
  - [ ] No suggestions.
  - [ ] Match only, stated.
- **Test plan:** copy review, unit (no directory route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
