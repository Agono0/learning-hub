# 07.20 Design marketplace: names, keywords and fair discovery

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/online/index.ts` (`communityItemSchema`) and the search ranking rules in MKT-804. Everything below is our design unless a Sources line says otherwise.

### MKT-1900 Theme names

- **Parent / sub-features:** child of MKT-002, children MKT-1900.1 (rules), MKT-1900.2 (uniqueness), MKT-1900.3 (renaming)
- **What it does:** Theme names follow a few plain rules so the marketplace stays searchable and nobody can squat on a common word.
- **Rules and edge cases:**
  - 1. A name is 2 to 40 characters, letters, digits, spaces and hyphens only, with no leading or trailing spaces.
  - 2. Names are unique case insensitively within the marketplace; a duplicate is refused with the existing theme named.
  - 3. Generic single words ("dark", "light", "clean", "minimal") are reserved and cannot be used alone; they can be part of a longer name.
  - 4. A name may not impersonate the app, its maintainers or another publisher, and the check is a plain string comparison against a short reserved list plus a report path for the rest.
  - 5. Renaming is allowed once per 30 days and never breaks an install or a link, because links use the id.
  - 6. A rename is recorded in the theme history and shown on the detail page for 90 days.
  - 7. Names are stored as typed; no transliteration or normalization beyond trimming and case folding for the uniqueness check.
- **Data:** `name`, `nameFolded`, rename history.
- **API and events:** events `theme.renamed`.
- **UI:** a name field with live validation and the reserved word note.
- **Repo placement:** theme package module.
- **Dependencies:** MKT-700, MKT-1901.
- **Acceptance:**
  - [ ] Character rules and length enforced.
  - [ ] Case insensitive uniqueness.
  - [ ] Reserved single words refused.
  - [ ] Rename limit and history.
- **Test plan:** unit (validation, folding), handler (duplicate name, rename limit).
- **Sources:** our design.
- **Baseline:** `[x]` `communityItemSchema` defines item fields for community items; name rules for themes do not exist.
- **Arabic and RTL:** Arabic names are allowed and folded for uniqueness without changing their stored form; the field accepts them as typed.

### MKT-1901 Keywords and tags

- **Parent / sub-features:** child of MKT-1900, children MKT-1901.1 (tags), MKT-1901.2 (limits), MKT-1901.3 (no stuffing)
- **What it does:** A theme declares up to 8 tags from a fixed list, and free text keywords are not used, so search stays honest.
- **Rules and edge cases:**
  - 1. Tags come from a fixed list (calm, high contrast, dark, light, warm, cool, minimal, dense, print friendly, Arabic tuned, RTL first, study, night).
  - 2. At most 8 tags per theme; a ninth is refused with the limit.
  - 3. A tag must match an actual property where one exists: "high contrast" requires passing the contrast checks, "print friendly" requires a print set, "Arabic tuned" requires the Arabic stack.
  - 4. A tag that does not match its property is refused at publish with the reason.
  - 5. Free text keywords are not part of the schema at all, so keyword stuffing is impossible.
  - 6. Tags are shown on the detail page and used as filters in browse.
  - 7. Changing a tag is a metadata change and does not require a new review unless it changes a verified tag.
- **Data:** `tags: string[]` validated against the list.
- **API and events:** events `theme.package.rejected` with `invalidTag`.
- **UI:** a tag picker showing only eligible tags with the reason for ineligible ones.
- **Repo placement:** theme package module.
- **Dependencies:** MKT-1900, MKT-1300.
- **Acceptance:**
  - [ ] Fixed list only, 8 max.
  - [ ] Verified tags require the property.
  - [ ] No free text keywords in the schema.
  - [ ] Tags filter browse.
- **Test plan:** unit (tag validation against properties), UI (ineligible tag reasons).
- **Sources:** our design.
- **Baseline:** `[ ]` no tag model.
- **Arabic and RTL:** Tag labels are translated for display; the stored value stays a stable identifier.

### MKT-1902 Descriptions that do not overclaim

- **Parent / sub-features:** child of MKT-1900, children MKT-1902.1 (structure), MKT-1902.2 (checks), MKT-1902.3 (edit)
- **What it does:** A description is short, structured and checked for overclaiming, so a user can tell what a theme does before installing.
- **Rules and edge cases:**
  - 1. Structure: one line summary (up to 120 characters), a short body (up to 800 characters) and an optional "what it changes" list of token families.
  - 2. The "what it changes" list is generated from the manifest, not written by hand.
  - 3. The description is checked for prohibited claims: accessibility certification, performance guarantees and medical or wellbeing claims.
  - 4. A prohibited claim blocks publish and names the phrase.
  - 5. The description is plain text with no links, no markup and no contact details.
  - 6. Editing a description requires no review unless the check flags a prohibited claim.
  - 7. The detail page shows the last edited date of the description.
- **Data:** summary, body, generated change list.
- **API and events:** events `theme.package.rejected` with `prohibitedClaim`.
- **UI:** three fields with a live check.
- **Repo placement:** theme package module.
- **Dependencies:** MKT-1900, MKT-1300.
- **Acceptance:**
  - [ ] Length limits enforced.
  - [ ] Change list generated.
  - [ ] Prohibited claims block with the phrase.
  - [ ] No links or markup.
- **Test plan:** unit (claim detection fixtures), UI (live check).
- **Sources:** our design.
- **Baseline:** `[ ]` no description rules.
- **Arabic and RTL:** Arabic descriptions keep their direction in display; the length limits count characters, not bytes.

### MKT-1903 Browse categories

- **Parent / sub-features:** child of MKT-1901, children MKT-1903.1 (categories), MKT-1903.2 (assignment), MKT-1903.3 (balance)
- **What it does:** Browse has a small set of categories, each theme picks one, and no category can be gamed into a front page slot.
- **Rules and edge cases:**
  - 1. Categories: calm and minimal, high contrast, print and documents, Arabic and RTL, dark themes, playful.
  - 2. Each theme picks exactly one primary category, and a second is not allowed, so the listing is not duplicated.
  - 3. A category page lists themes by the same ranking as search (MKT-804), with no editorial pinning except the starter collection (MKT-1403).
  - 4. No category is "featured" or "trending"; there is no such surface.
  - 5. A theme that fits no category goes to a general list reachable from browse, and the picker explains that.
  - 6. Category counts are shown and computed fresh, not cached for long.
  - 7. A new category requires a doc change and a migration for existing themes, never a silent reassignment.
- **Data:** `category` field.
- **API and events:** none.
- **UI:** a category picker and category pages.
- **Repo placement:** marketplace screens.
- **Dependencies:** MKT-1901, MKT-804.
- **Acceptance:**
  - [ ] Six categories, one per theme.
  - [ ] No featured or trending surface.
  - [ ] Fresh counts.
  - [ ] Category changes need a migration.
- **Test plan:** unit (assignment validation), UI (category pages), manual script (check counts).
- **Sources:** our design.
- **Baseline:** `[ ]` no categories.
- **Arabic and RTL:** Category names are translated; the "Arabic and RTL" category is shown with its Arabic label too.

### MKT-1904 Fair discovery rules

- **Parent / sub-features:** child of MKT-1903, children MKT-1904.1 (fairness), MKT-1904.2 (new themes), MKT-1904.3 (no paid reach)
- **What it does:** Sets the rules that keep discovery fair: new themes get a fair look, big themes do not snowball, and nothing is paid for.
- **Rules and edge cases:**
  - 1. Install counts are banded (MKT-804), so a large theme cannot outrank a relevant small one by volume alone.
  - 2. A theme published in the last 30 days is included in a "new" filter that any user can pick, with no boost applied elsewhere.
  - 3. There is no paid reach, promoted listing, sponsored category or paid review, and no code path for one.
  - 4. Ranking never uses installs from the last 24 hours, so a burst cannot move a theme.
  - 5. A theme from a publisher with more than 10 themes gets no advantage; publisher size is not a signal at all.
  - 6. First party themes follow the same rules and appear in browse like any other, apart from the labelled starter collection.
  - 7. The rules are stated on a public page linked from browse, in plain words.
- **Data:** none new.
- **API and events:** none.
- **UI:** a new filter and a rules page link.
- **Repo placement:** marketplace screens, ranking module.
- **Dependencies:** MKT-1903, MKT-804.
- **Acceptance:**
  - [ ] No paid reach anywhere.
  - [ ] 24 hour burst excluded.
  - [ ] Publisher size not a signal.
  - [ ] Rules page exists.
- **Test plan:** unit (ranking without the burst window), copy review of the rules page.
- **Sources:** our design.
- **Baseline:** `[ ]` no discovery rules.
- **Arabic and RTL:** The rules page is translated; the new filter label is translated.

### MKT-1905 Reporting a misleading listing

- **Parent / sub-features:** child of MKT-1902, children MKT-1905.1 (report), MKT-1905.2 (triage), MKT-1905.3 (fix)
- **What it does:** A user can report a name, tag or description that misrepresents a theme, and the fix is a metadata correction rather than a takedown.
- **Rules and edge cases:**
  - 1. The report preselects which field is misleading: name, tag, description or category.
  - 2. Triage checks the field against the manifest and the checks already run, so a false tag is provable.
  - 3. A confirmed false tag is removed by the maintainer and the publisher is told which tag and why.
  - 4. A confirmed misleading description is returned to the publisher for a rewrite with the specific phrase named.
  - 5. A theme is never removed from browse for a metadata problem unless the publisher refuses to fix it twice.
  - 6. The reporter sees the outcome category.
  - 7. Metadata reports are counted separately from content reports in the triage view, because they are cheaper to resolve.
- **Data:** report with field and phrase.
- **API and events:** events `theme.reported` with `field`.
- **UI:** a report action per field on the detail page.
- **Repo placement:** marketplace screens, moderation queue.
- **Dependencies:** MKT-1902, MKT-805.
- **Acceptance:**
  - [ ] Field preselected.
  - [ ] False tag proven from the manifest.
  - [ ] Removal only after two refusals.
  - [ ] Outcomes shown to the reporter.
- **Test plan:** handler (tag removal path), UI (report per field).
- **Sources:** our design.
- **Baseline:** `[ ]` no metadata reporting.
- **Arabic and RTL:** Report labels are translated; the reported phrase is quoted exactly as written.
