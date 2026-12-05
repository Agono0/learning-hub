# 05.35 Link round trip in export and import

What happens to links when pages leave and re-enter the app as Markdown or JSON. PGS-106 and PGS-380 to 385 own export and import generally; this file owns link forms, ids and the checks that prove a round trip.

Research: `../research/obsidian-inventory-01-links.md` (wikilink and Markdown link forms), `../research/appflowy-inventory-10-import-export.md` (link handling in export), `../research/logseq-inventory-06-publishing-export.md` (exported references). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Single note Markdown export exists. Link handling there writes titles as plain text.

### KNW-490 [ ] Export link forms

- **Parent / sub-features:** parent KNW-490. Children .1 wiki, .2 markdown, .3 plain.
- **What it does:** A person picks how links are written in exported files.
- **Rules and edge cases:**
  1. Forms are wiki links, relative Markdown links and plain text with titles.
  2. Wiki form writes `[[Title]]` and heading and block targets as in KNW-280.
  3. Relative form writes `[Title](path/to/file.md)` using the exported file path.
  4. Plain form writes the title with no link syntax.
  5. The default is wiki form for folder exports and relative form for single page exports.
  6. A link to a page not in the export is written as plain text with the title in all forms, and listed.
  7. Link forms are the same for every page in one export.
  8. The chosen form is recorded in the manifest.
- **Data:** none.
- **API and events:** export routes with `linkForm`.
- **UI:** an export option.
- **Repo placement:** `packages/core/src/export/link-forms.ts` (new).
- **Dependencies:** PGS-106.
- **Acceptance:**
  - [ ] Outside links are plain and listed.
  - [ ] Form is in the manifest.
  - [ ] Same form for all pages.
- **Test plan:** form tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our link forms.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Titles keep script; paths are percent coded in relative links.

### KNW-491 [ ] File names and path rules for links

- **Parent / sub-features:** parent KNW-490. Children .1 names, .2 clashes, .3 encoding.
- **What it does:** Exported file names are safe and predictable so links resolve.
- **Rules and edge cases:**
  1. A file name is the title with characters not allowed on common systems replaced by a hyphen: slash, backslash, colon, asterisk, question mark, quotes, angle brackets and pipe.
  2. A name is limited to 120 characters before the extension and cut at a character boundary.
  3. A clash gets a numeric suffix in order of page position.
  4. Names are NFC normalized.
  5. Folders follow the page tree, with a page that has children written as a folder and an index file.
  6. Links use the final names after clash resolution.
  7. Names keep Arabic and other scripts and are never transliterated.
  8. A reserved name on Windows such as CON gets an underscore.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/export/file-names.ts` (new).
- **Dependencies:** KNW-490.
- **Acceptance:**
  - [ ] Clashes get suffixes.
  - [ ] NFC applied.
  - [ ] Reserved names handled.
- **Test plan:** name fixtures.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our link forms.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic names are kept and NFC normalized.

### KNW-492 [ ] Import link resolution

- **Parent / sub-features:** parent KNW-490. Children .1 match, .2 ambiguity, .3 unresolved.
- **What it does:** Imported links are matched to imported pages.
- **Rules and edge cases:**
  1. Wiki links match by normalized title or alias or path.
  2. A relative link matches by resolved path.
  3. Ambiguous titles are resolved by the shortest path rule, with ties listed.
  4. An unmatched link becomes a pending link (KNW-286).
  5. Heading and block targets are checked after pages are created.
  6. A missing heading leaves the page link and lists the heading.
  7. Matching is done in one pass after all pages exist.
  8. Counts of resolved, ambiguous and pending links are in the report.
- **Data:** none.
- **API and events:** import routes.
- **UI:** report.
- **Repo placement:** `packages/core/src/import/link-resolution.ts` (new).
- **Dependencies:** KNW-490, PGS-385.
- **Acceptance:**
  - [ ] One pass after creation.
  - [ ] Ambiguous listed.
  - [ ] Pending links created.
- **Test plan:** resolution fixtures.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our link forms.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Matching normalizes Arabic.

### KNW-493 [ ] Round trip test suite

- **Parent / sub-features:** parent KNW-490. Children .1 fixtures, .2 assertions, .3 CI.
- **What it does:** A fixed suite proves that export then import keeps links.
- **Rules and edge cases:**
  1. The suite has 40 fixture pages including aliases, headings, blocks, embeds and cross space links.
  2. After export and import the set of link edges equals the original set by title, up to ids.
  3. Heading and block links survive.
  4. Embeds survive as embeds or as documented fallbacks.
  5. Cross workspace links become pending with their labels, as specified in KNW-453.
  6. The suite runs for each link form.
  7. A mismatch prints the first 20 differences.
  8. The suite runs in CI on changes to export, import or link code.
- **Data:** fixtures in `packages/core/tests/fixtures/links/` (new).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/link-roundtrip.test.ts` (new).
- **Dependencies:** KNW-490 to KNW-492.
- **Acceptance:**
  - [ ] 40 fixtures.
  - [ ] Differences are printed.
  - [ ] CI runs it.
- **Test plan:** the suite itself.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our link forms.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Fixtures include Arabic titles and mixed text.

### KNW-494 [ ] Links in JSON and backup formats

- **Parent / sub-features:** parent KNW-490. Children .1 ids, .2 manifests, .3 versions.
- **What it does:** JSON exports keep links by id with a map to titles.
- **Rules and edge cases:**
  1. JSON exports store links as ids with a separate table mapping ids to titles at export time.
  2. The map is for readers and is not used for resolution on import when ids match.
  3. Import of a JSON backup into a different workspace remaps ids and rewrites links.
  4. A schema version number guards the format.
  5. Unknown future fields are ignored and listed.
  6. Links to purged pages are kept as dead ids and shown as broken.
  7. The backup manifest lists link counts.
  8. A verify run compares link counts to the manifest.
- **Data:** none.
- **API and events:** export and backup routes.
- **UI:** none.
- **Repo placement:** `packages/core/src/export/json-links.ts` (new).
- **Dependencies:** KNW-490, PGS-343.
- **Acceptance:**
  - [ ] Ids are authoritative.
  - [ ] Schema version guards.
  - [ ] Verify compares counts.
- **Test plan:** remap test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our link forms.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-495 [ ] Publishing and static export links

- **Parent / sub-features:** parent KNW-490. Children .1 static, .2 external, .3 hidden.
- **What it does:** Static sites and published pages handle links safely.
- **Rules and edge cases:**
  1. In a static export a link to an included page becomes a relative HTML link.
  2. A link to an excluded page becomes plain text with no title if the target is private, and the title if the target is public.
  3. External links open in a new tab with noopener.
  4. Links to private blocks are removed.
  5. Backlinks are not written into static pages by default.
  6. A link report lists dropped links.
  7. Anchors are slugs of headings with collision suffixes.
  8. Slugs keep Arabic letters and use percent coding in addresses.
- **Data:** none.
- **API and events:** export routes.
- **UI:** a report.
- **Repo placement:** `packages/core/src/export/static-links.ts` (new).
- **Dependencies:** KNW-490, PGS-290.
- **Acceptance:**
  - [ ] Private targets show no title.
  - [ ] External links use noopener.
  - [ ] Slugs keep Arabic.
- **Test plan:** static fixtures.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our link forms.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Slugs keep Arabic letters.
