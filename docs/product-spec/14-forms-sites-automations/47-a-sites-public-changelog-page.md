# 14.47 A site's public changelog page

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a page kind a published site can add: a dated, ordered list of what changed on the site, written for readers. Publishing pages is `04-public-sites-and-wikis.md` (SIT-001's family); drafts and the publish record are `41-draft-pages-and-unpublished-changes.md` (DRX-001's family); the API's own changelog is `07-public-api-and-keys.md`, a different audience and not this file.

Read in the tree before writing:

- SIT-001's family owns page kinds and what "published" means; a changelog entry is content like any other page and obeys the same draft and publish rules (DRX-001).
- NAV-001 owns the navigation tree; the changelog is a page in that tree, ordered by date rather than by hand.
- DRX-001's publish record is internal; the changelog is the public, curated face of change, written by a person, and never an automatic dump of the record.

### SCL-001 A site can keep a changelog page: dated entries, newest first, written by a person

- **Parent / sub-features:** root of 14.47. Children SCL-002 (what an entry is), SCL-003 (what the page never does).
- **What it does:** The owner can add a changelog page to a site; entries are dated notes the owner writes, shown newest first, published and drafted like any other content.
- **Rules and edge cases:**
  - 1. Entries are written by a person and published through the same draft and publish path as any page (DRX-001's family), because an auto-generated list of edits is the publish record wearing a reader's clothes, and readers deserve a person's summary.
  - 2. Each entry carries its date and its text; grouping by month or version is a page setting with a stated default, because different sites tell time differently.
  - 3. Entries are ordered newest first by their stated date, and the date is shown exactly as the owner wrote it, in the site's locale, because a changelog that re-dates its entries destroys the trust it exists to build.
  - 4. The changelog page is a page in the site's navigation (NAV-001) with no special placement privilege; the owner puts it where readers expect it.
  - 5. An entry can link to the pages it describes, and those links are checked by the same broken-link scan as the rest of the site (BLR-001's family), because a changelog of dead links announces carelessness.
  - 6. A test adds entries and asserts order, dates and grouping.
  - 7. A test drafts an entry and asserts it never appears on the published page.
  - 8. A test breaks a link in an entry and asserts the scan reports it.
- **Data:** entries are page content (SIT-001's tables); `site_pages.changelog_grouping` (`new` column), migration number placeholder.
- **API and events:** the page write path (DRX-001's family). No new events.
- **UI:** a "changelog" page kind in the page picker, with its grouping setting.
- **Repo placement:** `apps/flutter` page editor surface (`existing`), core `packages/core/src/sites/changelog.ts` (`new`), tests (`new`).
- **Dependencies:** SIT-001, DRX-001, NAV-001, BLR-001.
- **Acceptance:**
  - [ ] Entries are person-written and drafted like any page.
  - [ ] Newest first, dates as written.
  - [ ] Ordinary placement in navigation.
  - [ ] Entry links join the broken-link scan.
- **Test plan:** an order test; a draft test; a link test.
- **Sources:** our design.
- **Baseline:** `[ ]` no changelog page kind exists.
- **Arabic and RTL:** Dates and grouping use the site's locale; the page mirrors.

### SCL-002 An entry is a date, a summary and optional detail, kept short by the shape

- **Parent / sub-features:** SCL-001. Children SCL-002.1 (the shape), SCL-002.2 (editing history).
- **What it does:** An entry has a stated shape: the date, a one-line summary, and an optional longer note, so the page stays scannable and the writer stays honest.
- **Rules and edge cases:**
  - 1. The shape is a date, a summary line and an optional detail section; the editor enforces the shape, because a changelog that grows into essays stops being read.
  - 2. Editing a published entry goes through the same draft-then-publish path as any page change (DRX-001), and the entry keeps its original date unless the owner changes it deliberately, because silent re-dating is the one edit a changelog must not make easy.
  - 3. An entry's detail can carry images under the same published-asset rules as any page (SIT-001's family); a private asset never renders.
  - 4. Entries can be removed, and the removal is a publish event like any other, because a changelog that cannot forget becomes a liability list.
  - 5. A test edits an entry and asserts the date holds unless deliberately changed.
  - 6. A test removes an entry and asserts the publish event records it.
- **Data:** entry content lives in page content; no new tables.
- **API and events:** the page write path. No new events.
- **UI:** the entry editor with its three parts.
- **Repo placement:** `apps/flutter` page editor (`existing`), core `packages/core/src/sites/changelog.ts` (`new`), tests (`new`).
- **Dependencies:** SCL-001, DRX-001, SIT-001.
- **Acceptance:**
  - [ ] The shape is enforced.
  - [ ] Edits keep the date unless it is deliberately changed.
  - [ ] Removal is a recorded publish event.
- **Test plan:** an edit test; a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no entry shape exists.
- **Arabic and RTL:** The editor labels are translated.

### SCL-003 The changelog never writes itself, and it never promises a schedule

- **Parent / sub-features:** SCL-001. Children SCL-003.1 (no automation), SCL-003.2 (no promises).
- **What it does:** The page carries no automatic entries and no cadence commitments; it is a record the owner maintains, and it says nothing about the future.
- **Rules and edge cases:**
  - 1. Nothing auto-populates the changelog: not publishes, not edits, not the automation engine (AUE-001's family), because an entry a person did not write is a claim a person did not make.
  - 2. An automation may remind the owner to write an entry after a publish, using the ordinary reminder actions (AUE-005's retry and failure discipline), but the words remain the owner's.
  - 3. The page never carries a roadmap or a "coming soon" section, because a public promise has a different weight than a record, and this page is a record.
  - 4. A site whose changelog has no entries shows the page's empty state honestly, rather than hiding the page from navigation, because a changelog that vanishes when quiet teaches readers that quiet means hidden.
  - 5. A test publishes and asserts no automatic entry appears.
  - 6. A test empties the changelog and asserts the honest empty state.
- **Data:** none beyond SCL-001.
- **API and events:** no new events; the reminder uses AUE's existing actions.
- **UI:** the empty state and the reminder automation template.
- **Repo placement:** core `packages/core/src/sites/changelog.ts` (`new`), tests (`new`).
- **Dependencies:** SCL-001, AUE-001.
- **Acceptance:**
  - [ ] No automatic entries.
  - [ ] Reminders are allowed; words stay the owner's.
  - [ ] No roadmap section.
  - [ ] An empty changelog says so.
- **Test plan:** a no-auto-entry test; an empty-state test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such constraints exist.
- **Arabic and RTL:** The empty state is translated.
