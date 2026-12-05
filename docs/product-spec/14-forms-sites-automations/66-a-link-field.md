# 14.66 A link field

Header: repo read at branch head `eb818542` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the URL answer type: shape validation, safe rendering, and no fetching of what respondents submit. The field model is FFM-001's family; rendering safety follows the app's link-handling rules.

Read in the tree before writing:

- FFM-002's list has no URL type; a link today is a text field with no validation and a clickable, unvetted render. Both ends need rules.
- No fetching: we never crawl, screenshot or preflight a submitted URL, because that turns every response into our outbound request to a stranger's server.

### ULF-001 A link field accepts a stated set of URL shapes and rejects the rest in its own words

- **Parent / sub-features:** root of 14.66, in FFM-002's field-picker family. Children ULF-002 (safe rendering), ULF-003 (links in tables, export and search).
- **What it does:** The respondent enters a URL; the field checks it parses, uses an allowed scheme, and has a plausible host, and stores the normalized string.
- **Rules and edge cases:**
  - 1. Allowed schemes are `https` and `http` only, stated in the field help, because `javascript:` and `data:` in a stored URL are stored attacks waiting for a click, and `ftp` is not what a form is asking for.
  - 2. The URL must parse with a host; bare words are rejected with the field's own words per FFM-002, because "my website" in a link field is a failed answer either way.
  - 3. The stored value is the typed string trimmed, with no rewriting beyond that, because normalizing away parts of a URL can change where it points, and we store what was said.
  - 4. Length is bounded by a stated limit and the limit is shown when hit, because URLs pasted from trackers run to thousands of characters and the respondent should know the wall is ours, not theirs.
  - 5. The field never fetches the URL to check it resolves, stated in the help, because that check is our outbound request to an arbitrary server at a stranger's say-so, and a dead link is a valid answer anyway.
  - 6. A test validates a spread of shapes and asserts the stated accepts and rejects.
  - 7. A test submits a `javascript:` URL and asserts the refusal.
- **Data:** the response value stores the URL string; no new table.
- **API and events:** the response submit path with the field's error codes.
- **UI:** the input with its help line and inline error.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-001.
- **Acceptance:**
  - [ ] Two schemes only, stated.
  - [ ] Parse-plus-host validation with own words.
  - [ ] Stored as typed.
  - [ ] Never fetched.
- **Test plan:** a validation spread test; a scheme test.
- **Sources:** our design.
- **Baseline:** `[ ]` no URL type exists in FFM-002's list.
- **Arabic and RTL:** The URL input stays left to right inside a mirrored layout, per the mixed-direction rule.

### ULF-002 A submitted link renders as a plainly-marked external link, never auto-followed, never embedded

- **Parent / sub-features:** ULF-001. Children ULF-002.1 (the render), ULF-002.2 (what never happens).
- **What it does:** In the response inbox and tables, the URL renders as a link with an external marker and the raw URL visible, opening in a new tab with no referrer.
- **Rules and edge cases:**
  - 1. The link shows the URL text itself, not a fetched title or preview, per ULF-001's no-fetch rule, because a preview is a fetch and a fetch is an outbound request to an arbitrary server.
  - 2. The link opens in a new tab with `noreferrer`, marked as external, because the owner's session referrer going to a respondent's server leaks which workspace read it.
  - 3. The URL is never embedded as an image, iframe or media source anywhere in the app, because embedding executes the fetch for every viewer without a click.
  - 4. A URL that fails ULF-001's rules at render time (an old stored answer) renders as plain text, not a link, because stored data from before the rule must not inherit trust.
  - 5. A test renders a valid URL and asserts the marker, the visible text and the noreferrer.
  - 6. A test renders a legacy bad URL and asserts plain text.
- **Data:** no new storage.
- **API and events:** the responses read path.
- **UI:** the inbox and table link rendering.
- **Repo placement:** the response views beside FRS-002's family, tests (`new`).
- **Dependencies:** ULF-001, FRS-002.
- **Acceptance:**
  - [ ] Raw URL visible, external marker.
  - [ ] New tab, no referrer.
  - [ ] Never embedded.
  - [ ] Legacy bad data renders as text.
- **Test plan:** a render test; a legacy test.
- **Sources:** our design.
- **Baseline:** `[ ]` no link rendering rules exist.
- **Arabic and RTL:** The marker and chrome mirror; the URL text keeps its direction.

### ULF-003 Links filter and export as text, and "is the link still alive" is nobody's job here

- **Parent / sub-features:** ULF-001. Children ULF-003.1 (table and export), ULF-003.2 (stated limits).
- **What it does:** The response table filters on host or full-text; export carries the URL as one plain column; no liveness checking exists or is promised.
- **Rules and edge cases:**
  - 1. Filtering offers "host contains" and full-text contains, because the real questions are "who linked this domain" and "find this link", and both are string questions.
  - 2. Export writes the URL as one plain-text column with no hyperlink object, per the export family's plain-values rule, because a spreadsheet cell that opens a stranger's URL on click is a foot-gun in a shared file.
  - 3. No liveness checking, stated on the field and the table: we never re-request a stored URL to see if it still resolves, per ULF-001's rule, because link-checking fleets of respondent URLs is an outbound scanning habit we never start (`proposal`).
  - 4. A test filters by host and asserts the matches.
  - 5. A test exports and asserts the plain column.
- **Data:** no new storage.
- **API and events:** the responses and export read paths.
- **UI:** the filter row and the export column.
- **Repo placement:** the response views beside FRS-002's family, export shaping beside FRS-007, tests (`new`).
- **Dependencies:** ULF-001, FRS-002, FRS-007.
- **Acceptance:**
  - [ ] Host and text filters.
  - [ ] Plain-text export column.
  - [ ] No liveness promise.
- **Test plan:** a filter test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no link filtering or export shape exists.
- **Arabic and RTL:** The filter labels are translated; URLs keep their direction everywhere.
