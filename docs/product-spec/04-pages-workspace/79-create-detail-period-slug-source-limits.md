# 04.79 State and error detail for period pages, slugs, row and card pages, and create limits

Per state and per error detail that deepens PGS-164, PGS-165, PGS-166 and PGS-167. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-09-daily-notes.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-164 to 167 give the main rules; settings change, collision and delete states are not written out.

### PGS-930 [ ] Period key and week start states

- **Parent / sub-features:** deepens PGS-164. Children .1 rules, .2 states, .3 errors.
- **What it does:** A period is keyed by its first day in the week start setting at creation, per PGS-164 rule 1.
- **Rules and edge cases:**
  1. A period is keyed by its first day in the week start setting at creation, per PGS-164 rule 1.
  2. Changing the week start never rekeys an existing week page and the settings page says so before saving.
  3. A week spanning two months lives in the folder of its first day and the header names both months, per rule 8.
  4. A year page is created on request only and never by a midnight job, per rule 5.
  5. A request for a period that already exists opens it.
  6. A date outside 1900 to 2200 is refused with the range.
  7. The key is stored as a date and never as a label.
  8. A second week page for the same first day is refused as a duplicate.
- **Data:** none new.
- **API and events:** GET /api/pages/date.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/period-key.ts` (new).
- **Dependencies:** PGS-164
- **Acceptance:**
  - [ ] Week start change keeps keys.
  - [ ] Two month header.
  - [ ] Duplicate refused.
- **Test plan:** period key tests.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-931 [ ] Generated list and quarter rule

- **Parent / sub-features:** deepens PGS-164. Children .1 rules, .2 states, .3 errors.
- **What it does:** A period page lists its existing children as a generated list that is not editable text, per PGS-164 rule 2.
- **Rules and edge cases:**
  1. A period page lists its existing children as a generated list that is not editable text, per PGS-164 rule 2.
  2. A month page shows days with a page and days with none, per rule 3.
  3. A quarter follows the fiscal setting when set and the header says which rule applies, per rule 4.
  4. Deleting a period page keeps its children and the list is rebuilt on the next open, per rule 6.
  5. Two period kinds sharing a folder and title format are refused with the colliding example, per rule 7.
  6. A child created while the parent is open appears without reload.
  7. A fiscal setting change recomputes quarter headers and never moves pages.
  8. An unreadable child is omitted from the list and counted as hidden.
- **Data:** none new.
- **API and events:** GET /api/pages/date.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/period-list.ts` (new).
- **Dependencies:** PGS-164
- **Acceptance:**
  - [ ] List not editable.
  - [ ] Fiscal rule named.
  - [ ] Collision refused.
- **Test plan:** list tests.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-932 [ ] Slug generation states

- **Parent / sub-features:** deepens PGS-165. Children .1 rules, .2 states, .3 errors.
- **What it does:** The id URL is canonical and the slug URL resolves to the same page, per PGS-165 rule 1.
- **Rules and edge cases:**
  1. The id URL is canonical and the slug URL resolves to the same page, per PGS-165 rule 1.
  2. A slug lowercases, removes diacritics and punctuation and joins words with hyphens and an Arabic title gives no slug and no transliteration, per rule 2.
  3. A collision appends -2, -3 and the suffix is stable, per rule 3.
  4. A slug past 80 characters is cut at a word boundary, per rule 6.
  5. A reserved route word or digits only slug is refused and falls back to the id URL, per rules 7 and 8.
  6. A rename keeps the first slug and offers an update action, per rule 4.
  7. Updating a slug keeps the old slug resolving as a redirect.
  8. A slug request for a trashed page returns the trash state, not a 404.
- **Data:** none new.
- **API and events:** GET /api/pages/by-slug.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/slug-rules.ts` (new).
- **Dependencies:** PGS-165
- **Acceptance:**
  - [ ] Id stays canonical.
  - [ ] Reserved refused.
  - [ ] Old slug redirects.
- **Test plan:** slug table tests.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-933 [ ] Alias errors

- **Parent / sub-features:** deepens PGS-165. Children .1 rules, .2 states, .3 errors.
- **What it does:** An alias declared at creation resolves in links and search, per PGS-165 rule 5.
- **Rules and edge cases:**
  1. An alias declared at creation resolves in links and search, per PGS-165 rule 5.
  2. A duplicate alias across pages is refused naming both titles, per rule 5.
  3. Alias matching normalizes case and diacritics and the normalized value is what must be unique.
  4. A page may hold up to 20 aliases as a labeled proposal.
  5. Removing an alias leaves existing links to it unresolved with a repair offer.
  6. An alias equal to a reserved route word is refused.
  7. An alias is never used as a URL.
  8. Alias events name the page and the actor.
- **Data:** none new.
- **API and events:** POST /api/pages/[id]/aliases.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/aliases.ts` (new).
- **Dependencies:** PGS-165
- **Acceptance:**
  - [ ] Duplicate names both titles.
  - [ ] Limit of 20.
  - [ ] Removal leaves unresolved.
- **Test plan:** alias tests.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-934 [ ] Row and card page states

- **Parent / sub-features:** deepens PGS-166. Children .1 rules, .2 states, .3 errors.
- **What it does:** A row page copies the title and property names and types, and a card page takes the first line as title and the rest as body, per PGS-166 rules 1 and 2.
- **Rules and edge cases:**
  1. A row page copies the title and property names and types, and a card page takes the first line as title and the rest as body, per PGS-166 rules 1 and 2.
  2. Opening is one click from either side, per rule 3.
  3. Creating for a row that has a page opens it and never makes a second, per rule 7.
  4. A row filtered out of the view still gets its page and the view says it exists, per rule 6.
  5. The page goes to the configured folder and the setting shows its name, per rule 8.
  6. A row with no title gets the title Untitled row and a marker.
  7. A property type with no page equivalent is copied as text with a note.
  8. A failure creates no page and no source link.
- **Data:** none new.
- **API and events:** POST /api/pages/from-row.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/source-create.ts` (new).
- **Dependencies:** PGS-166
- **Acceptance:**
  - [ ] One page per row.
  - [ ] Folder shown.
  - [ ] No half create.
- **Test plan:** source create tests.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-935 [ ] Delete states on each side

- **Parent / sub-features:** deepens PGS-166. Children .1 rules, .2 states, .3 errors.
- **What it does:** Deleting the page leaves the row with a page deleted state and an offer to create a new one, per PGS-166 rule 4.
- **Rules and edge cases:**
  1. Deleting the page leaves the row with a page deleted state and an offer to create a new one, per PGS-166 rule 4.
  2. Deleting the row keeps the page with a source removed property, per rule 5.
  3. Restoring a deleted row clears the source removed property.
  4. Restoring a deleted page relinks it to its row if the row still exists.
  5. A row that gained a new page while the old one was in trash links the new one and the restore shows both.
  6. The source id on a page is read only.
  7. A card moved between boards keeps its page.
  8. Each state is a visible label and never color only.
- **Data:** none new.
- **API and events:** page source endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/source-delete.ts` (new).
- **Dependencies:** PGS-166
- **Acceptance:**
  - [ ] Row keeps deleted state.
  - [ ] Page keeps removed property.
  - [ ] Restore relinks.
- **Test plan:** delete side tests.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-936 [ ] Limit and burst states

- **Parent / sub-features:** deepens PGS-167. Children .1 rules, .2 states, .3 errors.
- **What it does:** Reaching the page limit disables create with the number and a link to the setting, per PGS-167 rule 1.
- **Rules and edge cases:**
  1. Reaching the page limit disables create with the number and a link to the setting, per PGS-167 rule 1.
  2. Trashed pages do not count and the setting says so, per rule 4.
  3. More than 5 creates in 10 seconds group into one progress item, per rule 2.
  4. A create refused by the limit is not retried and keeps the typed title, per rule 5.
  5. The limit error is page_limit_reached with the count and the limit.
  6. Lowering the limit below the current count blocks only new creates.
  7. The reached event fires once per session.
  8. The limit setting is a labeled proposal default of 10,000 pages.
- **Data:** none new.
- **API and events:** POST /api/pages.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/limit-states.ts` (new).
- **Dependencies:** PGS-167
- **Acceptance:**
  - [ ] Disabled create shows count.
  - [ ] Title kept.
  - [ ] Lowering blocks only new.
- **Test plan:** limit tests.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-937 [ ] Duplicate titles, import and links

- **Parent / sub-features:** deepens PGS-167. Children .1 rules, .2 states, .3 errors.
- **What it does:** Duplicate titles are allowed with a hint with count and an open existing action, per PGS-167 rule 3.
- **Rules and edge cases:**
  1. Duplicate titles are allowed with a hint with count and an open existing action, per PGS-167 rule 3.
  2. An import is one job with one limit check and reports pages skipped by the limit, per rule 6.
  3. A link create over the limit leaves the link unresolved with the reason on it, per rule 7.
  4. The hint compares titles after trimming and case folding and never blocks.
  5. Skipped import pages are listed with titles and can be retried after the limit rises.
  6. A duplicate hint for an Arabic title keeps its direction.
  7. The hint is announced once.
  8. A burst of duplicates shows one hint per title.
- **Data:** none new.
- **API and events:** POST /api/pages.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/duplicate-hint.ts` (new).
- **Dependencies:** PGS-167
- **Acceptance:**
  - [ ] Never blocked.
  - [ ] Skip count reported.
  - [ ] Reason on link.
- **Test plan:** duplicate tests.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
