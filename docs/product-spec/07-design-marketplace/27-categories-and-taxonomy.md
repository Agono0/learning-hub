# 07.27 Design marketplace: categories and taxonomy

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `packages/core/src/plugin.ts` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise.

### MKT-2600 A small fixed category set

- **Parent / sub-features:** child of MKT-300, children MKT-2600.1 (list), MKT-2600.2 (change), MKT-2600.3 (limits)
- **What it does:** Keeps the category list short and fixed, so browsing is predictable and an item is not buried under a category nobody chose deliberately.
- **Rules and edge cases:**
  - 1. Categories are fixed: themes, widget packs, layout packs, sound packs, and tools. No subcategories.
  - 2. An item belongs to exactly one category, chosen at submission and checked at review.
  - 3. Adding or removing a category is a product decision recorded in the repo, not a runtime admin action.
  - 4. An item that does not fit is refused at submission rather than given a catch all category.
  - 5. A category with fewer than 3 published items is shown in browse as empty with a note, rather than hidden, so the set stays honest.
  - 6. Category names appear in the same form everywhere: browse, listing, filters and search (MKT-2202).
  - 7. Categories are never used for ranking (MKT-2201 rules apply).
- **Data:** fixed category list, category per item.
- **API and events:** none.
- **UI:** category navigation in browse.
- **Repo placement:** marketplace catalog.
- **Dependencies:** MKT-300.
- **Acceptance:**
  - [ ] Five categories, no subcategories.
  - [ ] Exactly one category per item.
  - [ ] Empty categories shown with a note.
  - [ ] Not used in ranking.
- **Test plan:** unit (submission validation), UI (browse each category).
- **Sources:** our design.
- **Baseline:** `[ ]` no category field.
- **Arabic and RTL:** Category names translated and used consistently; navigation mirrors.

### MKT-2601 Tags that come from a controlled list

- **Parent / sub-features:** child of MKT-2600, children MKT-2601.1 (list), MKT-2601.2 (free text), MKT-2601.3 (limits)
- **What it does:** Uses a controlled tag list for discovery, with a small allowance for free tags that cannot fragment search into near duplicates.
- **Rules and edge cases:**
  - 1. Each item picks up to 5 tags from a controlled list of about 40, covering things like minimal, dense, dark, print friendly, high contrast, low motion.
  - 2. A publisher may add up to 2 free tags of their own, each 24 characters or fewer.
  - 3. A free tag is normalised: lowercased, trimmed, and matched against existing free tags before a new one is created.
  - 4. A free tag used by fewer than 3 items is not offered in browse filters, but stays on the item's listing.
  - 5. A tag that duplicates a controlled tag is merged into it, with a note in the review outcome.
  - 6. Tags are never used to imply a benefit or a health effect (AMB-2806 rules applied here), and a tag that does is rejected.
  - 7. The controlled list lives in one file, and a change to it requires review.
- **Data:** controlled tag list, free tags per item.
- **API and events:** none.
- **UI:** a tag picker at submission and a tag filter in browse.
- **Repo placement:** marketplace catalog, review.
- **Dependencies:** MKT-2600.
- **Acceptance:**
  - [ ] 5 controlled plus 2 free tags.
  - [ ] Free tags normalised and deduplicated.
  - [ ] Under 3 uses is not a filter.
  - [ ] Benefit implying tags rejected.
- **Test plan:** unit (normalisation and merge), review (tag list change), UI (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` no tag system.
- **Arabic and RTL:** Controlled tags translated; free tags keep the publisher's own language and direction.

### MKT-2602 Describing an item without marketing words

- **Parent / sub-features:** child of MKT-2600, children MKT-2602.1 (fields), MKT-2602.2 (prohibited), MKT-2602.3 (review)
- **What it does:** Sets the fields that describe an item and the words that are not allowed in them, so listings read as descriptions rather than claims.
- **Rules and edge cases:**
  - 1. Fields are: a one line summary of 80 characters, a description of up to 1200 characters, and a list of what the item contains.
  - 2. The summary must describe what the item is, not what it will do for the user.
  - 3. Prohibited words are checked at submission: best, fastest, guaranteed, cure, therapy, safe, and superlatives about performance.
  - 4. A description that makes a health, safety or performance claim is rejected at review with the sentence named.
  - 5. Emoji and decorative characters are stripped from the summary, and repeated punctuation is collapsed.
  - 6. A description must not name a competitor product to compare against.
  - 7. The prohibited list lives in one file used by both the submission check and the review checklist.
- **Data:** description fields, prohibited words list.
- **API and events:** none.
- **UI:** a description form with inline guidance.
- **Repo placement:** submission form, review checklist.
- **Dependencies:** MKT-2601, MKT-1200.
- **Acceptance:**
  - [ ] Three description fields with caps.
  - [ ] Prohibited words checked at submission.
  - [ ] Claims rejected with the sentence named.
  - [ ] One shared prohibited list.
- **Test plan:** unit (prohibited word check), copy review of the form guidance.
- **Sources:** our design.
- **Baseline:** `[ ]` no description rules.
- **Arabic and RTL:** Guidance translated; the prohibited list includes Arabic equivalents, not only English words.

### MKT-2603 Categories and language coverage

- **Parent / sub-features:** child of MKT-2600, children MKT-2603.1 (declaration), MKT-2603.2 (direction), MKT-2603.3 (limits)
- **What it does:** Makes an item declare which languages and directions it actually supports, so a user filtering for Arabic finds items that were checked in Arabic.
- **Rules and edge cases:**
  - 1. An item declares language coverage from a list of languages and a direction support flag: LTR only, RTL only, or both.
  - 2. Coverage must be tested by the publisher, and the submission form says what testing means: the item's own strings translated and the layout checked in the declared direction.
  - 3. An item declaring Arabic must declare RTL support; the pair is enforced at submission.
  - 4. A listing shows coverage in plain words, and a language not declared is shown as not covered rather than blank.
  - 5. The filter in browse matches declared coverage only (MKT-2202).
  - 6. A conformance claim about language is not a claim about accessibility, and the two are shown as separate fields.
  - 7. A publisher who declares coverage without any translation present is caught at review by a strings check that lists missing keys.
- **Data:** language coverage per item, direction flag.
- **API and events:** none.
- **UI:** a coverage selector at submission and a coverage row on the listing.
- **Repo placement:** submission form, listing page.
- **Dependencies:** MKT-2602, MKT-1300.
- **Acceptance:**
  - [ ] Language list plus direction flag.
  - [ ] Arabic requires RTL.
  - [ ] Undeclared languages shown as not covered.
  - [ ] Strings check at review.
- **Test plan:** unit (Arabic and RTL pairing), review (strings check), UI (filter by language).
- **Sources:** our design.
- **Baseline:** `[ ]` no coverage field.
- **Arabic and RTL:** Coverage names are written in their own script; the listing row mirrors and lists RTL support explicitly.

### MKT-2604 Re-categorising an existing item

- **Parent / sub-features:** child of MKT-2600, children MKT-2604.1 (change), MKT-2604.2 (installed), MKT-2604.3 (limits)
- **What it does:** Lets a category or tag change happen without breaking a link, a filter saved by a user, or an installed item's identity.
- **Rules and edge cases:**
  - 1. A category change requires review, and the item keeps its id and URL.
  - 2. An installed item is unaffected by a category or tag change; nothing is reinstalled or disabled.
  - 3. A saved filter that references a removed tag simply stops matching, and the filter shows the tag as no longer used.
  - 4. A tag merged into a controlled tag keeps the item matched under the merged tag, so discovery does not regress.
  - 5. Category changes appear in the item's update history with the old and new value.
  - 6. A change that would leave a category with no items is allowed and shows the empty state (MKT-2600 rule 5).
  - 7. Bulk re-categorisation by the marketplace team is possible but recorded per item in the update history.
- **Data:** category and tag history per item.
- **API and events:** none.
- **UI:** update history entries.
- **Repo placement:** marketplace catalog.
- **Dependencies:** MKT-2600, MKT-2601.
- **Acceptance:**
  - [ ] Id and URL stable across a change.
  - [ ] Installed items unaffected.
  - [ ] Merged tags keep matches.
  - [ ] Old and new values in history.
- **Test plan:** integration (re-categorise and check a saved filter), unit (tag merge matching).
- **Sources:** our design.
- **Baseline:** `[ ]` no category history.
- **Arabic and RTL:** History labels translated; values shown as stored.

### MKT-2605 Taxonomy and search synonyms

- **Parent / sub-features:** child of MKT-2600, children MKT-2605.1 (synonyms), MKT-2605.2 (arabic), MKT-2605.3 (limits)
- **What it does:** Lets a user find items with the words they actually use, including Arabic variants, without needing to know the controlled vocabulary.
- **Rules and edge cases:**
  - 1. A small synonym map links everyday words to controlled tags, such as dark and night, or minimal and clean.
  - 2. The map includes Arabic synonyms for every controlled tag, written by a translator, not transliterated.
  - 3. A synonym never overrides an exact tag match; it only widens the result set when the exact match returns fewer than 3 items.
  - 4. The map lives in one file and is reviewed with the tag list.
  - 5. A synonym that maps to two different tags is refused, so a query cannot mean two things at once.
  - 6. Results widened by a synonym show a line naming the tag that matched, so the user can see the connection.
  - 7. Search never applies a synonym silently to a query that already returned results.
- **Data:** synonym map.
- **API and events:** none.
- **UI:** a matched tag line in results.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-2601, MKT-2200.
- **Acceptance:**
  - [ ] Synonyms for every controlled tag in both languages.
  - [ ] Applied only when exact results are thin.
  - [ ] No synonym mapping to two tags.
  - [ ] Matched tag stated.
- **Test plan:** unit (map validation), integration (query with an Arabic synonym).
- **Sources:** our design.
- **Baseline:** `[ ]` no synonyms.
- **Arabic and RTL:** The Arabic side of the map is translated and reviewed; results lines are translated.

### MKT-2606 Who owns the taxonomy

- **Parent / sub-features:** child of MKT-2600, children MKT-2606.1 (ownership), MKT-2606.2 (proposals), MKT-2606.3 (review)
- **What it does:** States who can change the category list, the tag list and the synonym map, and how a publisher proposes a change, so the taxonomy does not drift by accident.
- **Rules and edge cases:**
  - 1. The taxonomy files are owned by the product, changed only through a reviewed change to the repository.
  - 2. A publisher can propose a tag through the submission form, and the proposal is recorded with the item that asked for it.
  - 3. Proposals seen from 3 different publishers are listed for review, so demand is visible without a voting feature.
  - 4. No runtime admin interface edits the taxonomy, and there is no hidden override.
  - 5. Every change records what was added or removed and why, in the change description.
  - 6. A removed tag is kept in the data as retired, so old listings still display it as retired rather than losing the value.
  - 7. A test asserts the taxonomy is loaded from files at build time, not from a writable table.
- **Data:** taxonomy files, proposals, retired tags.
- **API and events:** none.
- **UI:** a proposal field at submission.
- **Repo placement:** taxonomy files, submission form.
- **Dependencies:** MKT-2600, MKT-2601.
- **Acceptance:**
  - [ ] Taxonomy changed only by reviewed file change.
  - [ ] Proposals recorded and listed at 3 publishers.
  - [ ] No runtime editing path.
  - [ ] Retired tags preserved.
- **Test plan:** unit (build time loading test), review (change process).
- **Sources:** our design.
- **Baseline:** `[ ]` no taxonomy ownership.
- **Arabic and RTL:** Proposal labels translated; proposed tags keep the proposer's own language and direction.
