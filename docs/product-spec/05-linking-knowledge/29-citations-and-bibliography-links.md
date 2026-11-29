# 05.29 Citations and bibliography links

Citing a source inside a page and building a reference list from those citations. KNW-261 owns the link from a page to a source and a highlight. This file owns the citation syntax, styles, the bibliography block and the checks. Styles are open formats only; no paid style library is used.

Research: `../research/obsidian-inventory-01-links.md` (footnote and reference syntax), `../research/capacities-inventory-02-linking-graph-dates.md` (object references), `../research/roam-inventory-01-core-model.md` (references). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `sources` (line 258) and `highlights` (line 278) exist in `schema.ts`. The source row holds title, author and URL fields. No citation node and no bibliography block exist.

### KNW-430 [ ] Citation syntax in text

- **Parent / sub-features:** parent KNW-430. Children .1 key, .2 locator, .3 grouped.
- **What it does:** A citation is a short typed form that points to a source.
- **Rules and edge cases:**
  1. The form is `[@key]`, `[@key, p. 12]` and `[@key1; @key2]` for a group.
  2. A key is the source citation key of 3 to 40 characters from letters, digits, hyphen, underscore and colon.
  3. The locator after a comma is free text up to 60 characters with the label page, chapter or section from a fixed list.
  4. A key that matches no source shows as a pending citation with a dashed mark.
  5. The citation chip shows author and year in the active style and opens the source on click.
  6. Typing the at sign opens a source picker like the link autocomplete.
  7. A citation inside code is not converted.
  8. A group counts as one citation chip with each member linked.
- **Data:** `sources.citation_key` unique per workspace. New migration, number assigned at implementation.
- **API and events:** `GET /api/sources/suggest?q=`; emits none.
- **UI:** a citation chip and picker.
- **Repo placement:** `packages/core/src/links/citation-grammar.ts` (new).
- **Dependencies:** KNW-261.
- **Acceptance:**
  - [ ] Pending citations are marked.
  - [ ] Groups are one chip.
  - [ ] Keys follow the character rule.
- **Test plan:** grammar tests; key rule tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our citation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Author names in Arabic show in their script; the chip isolates bidi.

### KNW-431 [ ] Citation key generation

- **Parent / sub-features:** parent KNW-430. Children .1 rule, .2 clash, .3 edit.
- **What it does:** Each source gets a stable key built from its data.
- **Rules and edge cases:**
  1. The default key is the first author family name, the year and a letter suffix when needed, in lowercase ASCII where possible.
  2. Non Latin family names are transliterated by a fixed table, with the original kept as display text.
  3. A clash adds the next letter suffix a, b, c.
  4. The key can be edited by a person with edit rights, and a change rewrites citations in a rename job like KNW-291.
  5. A key is never reused after a source is deleted for 90 days.
  6. A source without an author uses the first significant title word.
  7. A source without a year uses nd for no date.
  8. Keys are shown in the source panel with a copy action.
- **Data:** uses `sources.citation_key`; `citation_key_history`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/sources/[id]/key`.
- **UI:** a key field.
- **Repo placement:** `packages/core/src/links/citation-key.ts` (new).
- **Dependencies:** KNW-430.
- **Acceptance:**
  - [ ] Clashes get suffixes.
  - [ ] Edits rewrite citations.
  - [ ] Keys are not reused for 90 days.
- **Test plan:** key generation fixtures including Arabic names.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our citation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic names are transliterated by a fixed table and the display name keeps script.

### KNW-432 [ ] Citation styles

- **Parent / sub-features:** parent KNW-430. Children .1 list, .2 select, .3 custom.
- **What it does:** A page chooses how citations and the reference list look.
- **Rules and edge cases:**
  1. Built in styles are author date, numeric and footnote, each defined as plain data in the repo.
  2. The style is set per page with a workspace default.
  3. Numeric style numbers citations in order of first use within the page.
  4. Footnote style puts the entry at the bottom of the page as a footnote.
  5. Changing the style never changes stored citations.
  6. A custom style is a JSON file with templates for each field and is validated on import.
  7. An invalid custom style is refused with the first error.
  8. Each style has a preview using three sample sources.
- **Data:** `pages.citation_style`. New migration, number assigned at implementation.
- **API and events:** page patch.
- **UI:** a style picker.
- **Repo placement:** `packages/core/src/links/citation-styles/` (new).
- **Dependencies:** KNW-430.
- **Acceptance:**
  - [ ] Styles are data.
  - [ ] Numeric order is by first use.
  - [ ] Custom styles validate.
- **Test plan:** render tests per style.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our citation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Styles hold Arabic variants for labels such as page and edition.

### KNW-433 [ ] Bibliography block

- **Parent / sub-features:** parent KNW-430. Children .1 build, .2 sort, .3 update.
- **What it does:** A block lists all cited sources of a page in the page style.
- **Rules and edge cases:**
  1. The block builds from the citations on the page, one entry per source.
  2. Sorting is by author and year for author date, and by number for numeric style.
  3. The block updates within 1 second of a change to citations or source data.
  4. Entries link back to the places that cite them with a count.
  5. An option includes uncited sources of the page's linked sources, off by default.
  6. A source with missing required fields shows an incomplete mark and lists the missing field.
  7. The block can be placed once per page; a second one is refused.
  8. The block is read only and edited through sources.
- **Data:** none new.
- **API and events:** client side with `GET /api/pages/[id]/citations`.
- **UI:** a bibliography block.
- **Repo placement:** `apps/web/src/components/editor/Bibliography.tsx` (new).
- **Dependencies:** KNW-430, KNW-432.
- **Acceptance:**
  - [ ] One block per page.
  - [ ] Incomplete entries are marked.
  - [ ] Entries link back.
- **Test plan:** build test; sort test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our citation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sort uses locale collation for Arabic names; the block direction follows the page.

### KNW-434 [ ] Import and export of bibliographies

- **Parent / sub-features:** parent KNW-430. Children .1 bibtex, .2 csl json, .3 ris.
- **What it does:** Sources can be brought in and out with open formats.
- **Rules and edge cases:**
  1. Import reads BibTeX, CSL JSON and RIS files up to 5 MB.
  2. Each entry maps to a source row with fields title, authors, year, publisher, identifier and URL.
  3. Unknown fields are kept as notes on the source and listed in the report.
  4. A duplicate by identifier or by normalized title and year is offered as merge or skip.
  5. Export writes the same three formats for selected sources.
  6. Export of a page writes only its cited sources.
  7. Import never fetches the network; identifiers are stored as typed.
  8. A malformed entry is skipped and listed with its line number.
- **Data:** none new.
- **API and events:** `POST /api/sources/import`, `GET /api/sources/export`; emits `sources.imported`.
- **UI:** an import dialog with a report.
- **Repo placement:** `packages/core/src/links/bibliography-io.ts` (new).
- **Dependencies:** KNW-430.
- **Acceptance:**
  - [ ] Import never fetches.
  - [ ] Duplicates are offered.
  - [ ] Malformed entries are listed.
- **Test plan:** format fixtures per type.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our citation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Files are UTF-8; Arabic fields round trip.

### KNW-435 [ ] Citation checks

- **Parent / sub-features:** parent KNW-430. Children .1 pending, .2 unused, .3 duplicates.
- **What it does:** A page and a workspace list citation problems.
- **Rules and edge cases:**
  1. Pending citations list keys with no source.
  2. Unused sources are sources linked to a page but not cited.
  3. Duplicate sources are listed by identifier or by title and year.
  4. Each finding has a fix: create the source, choose another, or remove the citation.
  5. The check runs on demand per page and per workspace.
  6. The result counts are shown in the link health panel (KNW-314).
  7. Findings the person cannot read are hidden.
  8. The report exports as CSV.
- **Data:** none new.
- **API and events:** `POST /api/citations/check`.
- **UI:** a findings list.
- **Repo placement:** `packages/core/src/links/citation-check.ts` (new).
- **Dependencies:** KNW-430, KNW-314.
- **Acceptance:**
  - [ ] Each finding has a fix.
  - [ ] Counts feed the health panel.
  - [ ] Unreadable findings are hidden.
- **Test plan:** finding fixtures.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our citation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV is UTF-8 with a byte order mark.
