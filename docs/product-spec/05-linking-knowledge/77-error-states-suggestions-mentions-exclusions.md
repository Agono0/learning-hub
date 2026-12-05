# 05.77 Error and state detail for link suggestions, accept and undo, mention detection, conversion and exclusions

Per state and per error detail that deepens KNW-162, KNW-163, KNW-164, KNW-165 and KNW-166. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-02-linking-graph-dates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-162 to KNW-166 give the main rules; stale, locked, capped and exclusion states are not written out.

### KNW-930 [ ] Suggestion candidate rules

- **Parent / sub-features:** deepens KNW-162. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each suggestion carries its signal and score, per KNW-162 rule 1.
- **Rules and edge cases:**
  1. Each suggestion carries its signal and score, per KNW-162 rule 1.
  2. Title in text matches the exact title and aliases case insensitively and ignores titles under three characters, per rule 2.
  3. Two hop candidates exclude pages already linked and show the connecting path count once, per rule 3.
  4. Suggestions exclude the page, its ancestors and descendants, per rule 5.
  5. Unreadable pages are never suggested, per rule 6.
  6. A page with no candidates shows an empty state naming the signals tried.
  7. The list is capped at 20 with a show more action.
  8. Signals are text labels and not color only.
- **Data:** none new.
- **API and events:** suggestion endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/suggest.ts` (new).
- **Dependencies:** KNW-162
- **Acceptance:**
  - [ ] Signal shown.
  - [ ] Ancestors excluded.
  - [ ] Short titles ignored.
- **Test plan:** candidate tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-931 [ ] Suggestion scoring and local mode

- **Parent / sub-features:** deepens KNW-162. Children .1 rules, .2 states, .3 errors.
- **What it does:** Text similarity uses a local index with no network call and a capped score, per KNW-162 rule 4.
- **Rules and edge cases:**
  1. Text similarity uses a local index with no network call and a capped score, per KNW-162 rule 4.
  2. The local only option turns off text similarity, keeps the three structural signals and is per workspace, per rule 7.
  3. Private pages are excluded in every mode, per rule 6.
  4. A page over 50,000 words uses its first 50,000 for similarity.
  5. Scores are rounded to two decimals for display.
  6. Ties order by title.
  7. A rebuild of the local index shows progress.
  8. Changing the setting recomputes the list at once.
- **Data:** none new.
- **API and events:** suggestion endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/suggest-score.ts` (new).
- **Dependencies:** KNW-162
- **Acceptance:**
  - [ ] No network call.
  - [ ] Local mode drops similarity.
  - [ ] Ties stable.
- **Test plan:** scoring tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-932 [ ] Accept rules

- **Parent / sub-features:** deepens KNW-163. Children .1 rules, .2 states, .3 errors.
- **What it does:** Accept inserts a wikilink around the first match keeping casing and scrolls to it, per KNW-163 rule 1.
- **Rules and edge cases:**
  1. Accept inserts a wikilink around the first match keeping casing and scrolls to it, per KNW-163 rule 1.
  2. More than one occurrence asks which to link with all occurrences as one undo step, per rule 2.
  3. Only a heading or code occurrence offers the next one outside and never edits a code block, per rule 3.
  4. A stale page recomputes before accept, per rule 7.
  5. A link is never inserted at a stale offset.
  6. Accept is one undo step.
  7. A title with no remaining occurrence says so and removes the suggestion.
  8. Accept on a read only board or page shows the action absent.
- **Data:** none new.
- **API and events:** editor patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/accept.ts` (new).
- **Dependencies:** KNW-163
- **Acceptance:**
  - [ ] Casing kept.
  - [ ] Code never edited.
  - [ ] Stale recomputes.
- **Test plan:** accept tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-933 [ ] Batch accept and undo

- **Parent / sub-features:** deepens KNW-163. Children .1 rules, .2 states, .3 errors.
- **What it does:** Accepting several links the first occurrence in each and reports linked, skipped and failed, per KNW-163 rule 4.
- **Rules and edge cases:**
  1. Accepting several links the first occurrence in each and reports linked, skipped and failed, per KNW-163 rule 4.
  2. A batch never ends without a report.
  3. Undo restores the body exactly and the suggestion returns, per rule 5.
  4. A content locked page refuses with the lock reason and the action is absent, per rule 6.
  5. A dismissed suggestion is remembered per page.
  6. Dismissal can be cleared from the panel.
  7. A batch over 50 suggestions asks for confirmation with the count.
  8. A failure midway keeps the done links and reports the rest.
- **Data:** none new.
- **API and events:** editor patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/accept-batch.ts` (new).
- **Dependencies:** KNW-163
- **Acceptance:**
  - [ ] Report always shown.
  - [ ] Undo exact.
  - [ ] Dismissal remembered.
- **Test plan:** batch tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-934 [ ] Mention detection rules

- **Parent / sub-features:** deepens KNW-164. Children .1 rules, .2 states, .3 errors.
- **What it does:** Detection matches exact title and aliases case insensitively with Arabic diacritics and tatweel normalized, per KNW-164 rule 1.
- **Rules and edge cases:**
  1. Detection matches exact title and aliases case insensitively with Arabic diacritics and tatweel normalized, per KNW-164 rule 1.
  2. Existing links, code spans, code blocks, URLs and frontmatter are not listed, per rule 2.
  3. Embeds and transclusions are not listed, per rule 3.
  4. Titles of two characters or fewer are not detected and common words need exact word boundaries, per rule 5.
  5. A source the viewer cannot read is never listed, per rule 7.
  6. Detection runs in the background after a page save.
  7. A detection failure shows the last list marked stale.
  8. Detection never edits any page.
- **Data:** none new.
- **API and events:** mention endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/mentions.ts` (new).
- **Dependencies:** KNW-164
- **Acceptance:**
  - [ ] Diacritics normalized.
  - [ ] Code skipped.
  - [ ] Short title not detected.
- **Test plan:** detect tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-935 [ ] Mention list display

- **Parent / sub-features:** deepens KNW-164. Children .1 rules, .2 states, .3 errors.
- **What it does:** The sentence is trimmed to 160 characters with the match marked and links to the exact line, per KNW-164 rule 4.
- **Rules and edge cases:**
  1. The sentence is trimmed to 160 characters with the match marked and links to the exact line, per KNW-164 rule 4.
  2. The list caps at 100 with the true total sorted by most recent source edit, per rule 6.
  3. The count states it is limited to visible pages.
  4. A page with no mentions shows an empty state.
  5. Load more fetches 100 more.
  6. A source deleted since detection disappears on refresh.
  7. Sentences in RTL keep their direction.
  8. Mentions are grouped by source page.
- **Data:** none new.
- **API and events:** mention endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/MentionList.tsx` (new).
- **Dependencies:** KNW-164
- **Acceptance:**
  - [ ] Cap with true total.
  - [ ] Marked match.
  - [ ] Visible only note.
- **Test plan:** list tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-936 [ ] Conversion rules

- **Parent / sub-features:** deepens KNW-165. Children .1 rules, .2 states, .3 errors.
- **What it does:** Link replaces only the matched span with display text equal to the match and leaves the line unchanged, per KNW-165 rule 1.
- **Rules and edge cases:**
  1. Link replaces only the matched span with display text equal to the match and leaves the line unchanged, per KNW-165 rule 1.
  2. A mention that no longer matches reports text changed and refreshes, per rule 2.
  3. The link type is related and context is empty with an optional one line context field, per rule 5.
  4. A content locked source refuses with the lock reason, per rule 6.
  5. A read only source shows the action absent with a reason line, per rule 7.
  6. Context is limited to 200 characters.
  7. Conversion is one undo step.
  8. A mention inside a table cell converts the cell text only.
- **Data:** none new.
- **API and events:** editor patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/convert-mention.ts` (new).
- **Dependencies:** KNW-165
- **Acceptance:**
  - [ ] Line otherwise unchanged.
  - [ ] Stale reports text changed.
  - [ ] Context optional.
- **Test plan:** convert tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-937 [ ] Link all and undo

- **Parent / sub-features:** deepens KNW-165. Children .1 rules, .2 states, .3 errors.
- **What it does:** Link all from one source applies to every occurrence, reports the count and is one undo step, per KNW-165 rule 3.
- **Rules and edge cases:**
  1. Link all from one source applies to every occurrence, reports the count and is one undo step, per KNW-165 rule 3.
  2. Undo restores plain text, re-runs detection for that source and returns the mention with its position, per rule 4.
  3. Link all on a source with over 100 occurrences asks for confirmation with the count.
  4. A failure midway reverts the whole source change.
  5. The report lists skipped occurrences with the reason.
  6. Undo is available for 30 seconds in the panel and later through page history.
  7. Link all never touches other sources.
  8. The count in the toast matches the list.
- **Data:** none new.
- **API and events:** editor patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/convert-all.ts` (new).
- **Dependencies:** KNW-165
- **Acceptance:**
  - [ ] One undo for all.
  - [ ] Detection re-run on undo.
  - [ ] Midway failure reverts.
- **Test plan:** link all tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-938 [ ] Exclusion rules

- **Parent / sub-features:** deepens KNW-166. Children .1 rules, .2 states, .3 errors.
- **What it does:** Ignoring a page keeps its links and stops future detection and is reversible from settings, per KNW-166 rule 1.
- **Rules and edge cases:**
  1. Ignoring a page keeps its links and stops future detection and is reversible from settings, per KNW-166 rule 1.
  2. A folder exclusion covers pages created later and states the current count, per rule 2.
  3. A title exclusion is exact title or alias workspace wide and the page panel shows a line with re-enable, per rule 3.
  4. An exclusion never hides an existing backlink, per rule 4.
  5. A title exclusion over 200 characters is refused.
  6. A duplicate exclusion is refused as already present.
  7. The list of exclusions is capped at 500 per workspace.
  8. The 501st is refused with the limit.
- **Data:** none new.
- **API and events:** exclusion endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/exclusions.ts` (new).
- **Dependencies:** KNW-166
- **Acceptance:**
  - [ ] Backlinks never hidden.
  - [ ] Folder covers new pages.
  - [ ] 501st refused.
- **Test plan:** exclusion tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-939 [ ] Exclusion sources and rename

- **Parent / sub-features:** deepens KNW-166. Children .1 rules, .2 states, .3 errors.
- **What it does:** Removing an exclusion recomputes affected pages and reports how many mentions returned, per KNW-166 rule 5.
- **Rules and edge cases:**
  1. Removing an exclusion recomputes affected pages and reports how many mentions returned, per KNW-166 rule 5.
  2. The list shows each source as user, workspace default or page property, per rule 6.
  3. A member cannot remove a workspace default without settings rights and can only mute it for themselves, per rule 6.
  4. A title exclusion on a renamed page stops applying and the list shows the old title, per rule 7.
  5. A mute is per user and reversible.
  6. A page property source updates when the property changes.
  7. A recompute failure keeps the old results marked stale.
  8. Changes to exclusions write an audit entry.
- **Data:** none new.
- **API and events:** exclusion endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/exclusion-sources.ts` (new).
- **Dependencies:** KNW-166
- **Acceptance:**
  - [ ] Default cannot be removed by member.
  - [ ] Rename stops title exclusion.
  - [ ] Count returned shown.
- **Test plan:** source tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
