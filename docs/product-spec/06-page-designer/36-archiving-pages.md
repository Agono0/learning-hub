# 06.36 Page designer: archiving and read only pages

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-3600 Archiving a page

- **Parent / sub-features:** child of DSG-100, children DSG-3600.1 (action), DSG-3600.2 (effect), DSG-3600.3 (limits)
- **What it does:** Lets a page owner put a page away without deleting it, so finished work stops competing with live work in navigation and search.
- **Rules and edge cases:**
  - 1. Archiving is an owner action, available from the page menu, with one confirmation that names the page.
  - 2. An archived page is removed from navigation and from default search results, and appears in an archive list instead.
  - 3. An archived page keeps its content, anchors, comments and history, and its links keep working.
  - 4. Archiving a page with child pages asks once whether to archive the children too, and does nothing to them by default.
  - 5. An archived page is read only until it is unarchived.
  - 6. Unarchiving returns the page to its former location and restores edit access, and is recorded in page history.
  - 7. Archiving never affects a page's permissions or its guest links, which keep working until revoked.
- **Data:** archived flag with time and actor.
- **API and events:** archive and unarchive events.
- **UI:** an archive action and an archive list.
- **Repo placement:** page service, navigation.
- **Dependencies:** DSG-100, DSG-3104.
- **Acceptance:**
  - [ ] Owner action with one confirmation.
  - [ ] Out of navigation and default search.
  - [ ] Content, anchors and links kept.
  - [ ] Read only until unarchived.
- **Test plan:** integration (archive, follow a link, unarchive), permission test (non owner).
- **Sources:** our design.
- **Baseline:** `[ ]` no archive state.
- **Arabic and RTL:** Archive list translated and mirrored; dates locale formatted.

### DSG-3601 A page that is read only on purpose

- **Parent / sub-features:** child of DSG-3600, children DSG-3601.1 (state), DSG-3601.2 (exceptions), DSG-3601.3 (limits)
- **What it does:** Lets an owner lock a page's content while leaving comments open, for a page that is agreed and should not drift.
- **Rules and edge cases:**
  - 1. Read only is a page setting, distinct from permissions, and available to the owner and admins.
  - 2. In read only state, content, layout, properties and language settings cannot change; comments can still be added.
  - 3. A read only page shows one line at the top saying it is read only, visible to everyone who can read the page.
  - 4. Duplicating a read only page produces an editable copy, because the lock belongs to the original.
  - 5. Read only does not stop a guest link from working, and guests see the same line.
  - 6. Turning read only off is one action and is recorded in page history with the actor.
  - 7. A read only page cannot be a template source, and the option is absent rather than failing later.
- **Data:** read only flag.
- **API and events:** none.
- **UI:** a read only control and a page banner.
- **Repo placement:** page settings, permission checks.
- **Dependencies:** DSG-3600, DSG-2000.
- **Acceptance:**
  - [ ] Comments stay open.
  - [ ] Content and properties locked.
  - [ ] Duplicate produces an editable copy.
  - [ ] Not usable as a template source.
- **Test plan:** permission test (edit attempts), integration (duplicate and edit the copy), UI (banner).
- **Sources:** our design.
- **Baseline:** `[ ]` no read only state.
- **Arabic and RTL:** The banner is translated; the lock control mirrors.

### DSG-3602 Archiving a whole location

- **Parent / sub-features:** child of DSG-3600, children DSG-3602.1 (bulk), DSG-3602.2 (counts), DSG-3602.3 (limits)
- **What it does:** Lets an owner or admin archive a location and everything under it in one action, with the count stated before it happens.
- **Rules and edge cases:**
  - 1. Archiving a location archives its pages and its child locations, up to 500 pages.
  - 2. The confirmation states the page count and the child location count before it applies.
  - 3. Pages inside that are owned by other people are archived too, and each owner is told once that their page was archived with the location.
  - 4. A page that was already archived keeps its original archive time.
  - 5. Unarchiving a location returns its pages to their former places, and pages archived separately before stay archived.
  - 6. Archiving a location never deletes anything and never changes permissions.
  - 7. Above 500 pages the action is refused with the count, and the user is told to archive in parts.
- **Data:** archive records per page and per location.
- **API and events:** archive events.
- **UI:** a location level archive action with counts.
- **Repo placement:** page service, navigation.
- **Dependencies:** DSG-3600.
- **Acceptance:**
  - [ ] 500 page cap with a clear refusal.
  - [ ] Counts stated before applying.
  - [ ] Other owners told once.
  - [ ] Separately archived pages stay archived.
- **Test plan:** integration (archive and unarchive a location tree), unit (cap and pre archived pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no location archive.
- **Arabic and RTL:** Counts use locale digits; the confirmation mirrors.

### DSG-3603 Working with archived pages

- **Parent / sub-features:** child of DSG-3600, children DSG-3603.1 (list), DSG-3603.2 (search), DSG-3603.3 (limits)
- **What it does:** Keeps archived pages findable when someone needs them, without putting them back in the way of daily work.
- **Rules and edge cases:**
  - 1. The archive list shows title, location, archiving person and archive date, newest first.
  - 2. Search includes archived pages only when the user turns on an include archived toggle, and the toggle state is shown.
  - 3. An archived page's own links from live pages still work, and a live page linking to an archived page shows no warning.
  - 4. The archive list can be filtered by location and by archiving person.
  - 5. An archived page can be opened, read, copied and commented on, but not edited.
  - 6. The list is capped at 100 rows with a count, and filtered views page through the same cap.
  - 7. Nothing in the archive list is sorted by a score; there is no score.
- **Data:** archive list records.
- **API and events:** none.
- **UI:** an archive list with a search toggle.
- **Repo placement:** archive view, search.
- **Dependencies:** DSG-3600, DSG-3300.
- **Acceptance:**
  - [ ] Four fields, newest first.
  - [ ] Search includes archived only on request.
  - [ ] Read, copy and comment allowed, edit not.
  - [ ] 100 row cap with a count.
- **Test plan:** integration (search with and without the toggle), permission test (edit an archived page).
- **Sources:** our design.
- **Baseline:** `[ ]` no archive list.
- **Arabic and RTL:** The list mirrors; titles keep their own direction.

### DSG-3604 Archive and retention rules

- **Parent / sub-features:** child of DSG-3600, children DSG-3604.1 (retention), DSG-3604.2 (admin), DSG-3604.3 (limits)
- **What it does:** Decides how long archived pages stay and what an admin can do about them, without letting an automatic rule delete someone's work.
- **Rules and edge cases:**
  - 1. Archived pages are kept indefinitely by default, and the workspace may set a retention period of at least 12 months.
  - 2. Reaching the retention period moves a page to the trash, where it keeps the normal 30 day recovery window (DSG-3003).
  - 3. A page moved to the trash this way notifies its owner once, before the trash window starts.
  - 4. An admin can extend the retention period, and the change applies to pages not yet moved.
  - 5. No automatic rule deletes a page without passing through the trash.
  - 6. The retention setting is shown in the archive list header, so nobody is surprised by a date.
  - 7. A test asserts the retention job only ever calls the trash path, never a hard delete.
- **Data:** retention setting, archive dates.
- **API and events:** none.
- **UI:** a retention setting in admin settings and a header line in the archive list.
- **Repo placement:** admin settings, retention job.
- **Dependencies:** DSG-3600, DSG-3003.
- **Acceptance:**
  - [ ] Indefinite by default, minimum 12 months if set.
  - [ ] Expiry goes to the trash, never a hard delete.
  - [ ] Owner told once before the trash window.
  - [ ] Job test enforces the trash path.
- **Test plan:** time travel test (advance past retention), unit (job path test).
- **Sources:** our design.
- **Baseline:** `[ ]` no retention rules.
- **Arabic and RTL:** The header line and setting are translated; dates locale formatted.

### DSG-3605 Archiving and the audit trail

- **Parent / sub-features:** child of DSG-3600, children DSG-3605.1 (record), DSG-3605.2 (visibility), DSG-3605.3 (limits)
- **What it does:** Records who archived what and when, so an archive decision can be traced later without turning the archive into a blame list.
- **Rules and edge cases:**
  - 1. Each archive and unarchive records the actor, the time and the scope: page, location or tree.
  - 2. The record appears in the page's own history and in the workspace audit log for admin actions.
  - 3. The archive list shows the archiving person to anyone who can see the list, and nothing about why.
  - 4. No archive record includes a reason field, and the app never asks for one.
  - 5. Records are kept for 400 days, aligned with page history retention (DSG-2200).
  - 6. Unarchiving does not delete the archive record, so the sequence stays readable.
  - 7. A test asserts no reason or comment field exists on an archive record.
- **Data:** archive audit records.
- **API and events:** audit entries.
- **UI:** history entries and a person column in the archive list.
- **Repo placement:** page history, audit log.
- **Dependencies:** DSG-3600, DSG-2200.
- **Acceptance:**
  - [ ] Actor, time and scope recorded.
  - [ ] In page history and in the audit log for admin actions.
  - [ ] No reason field anywhere.
  - [ ] 400 day retention.
- **Test plan:** integration (archive and read history), unit (record schema test).
- **Sources:** our design.
- **Baseline:** `[ ]` no archive audit.
- **Arabic and RTL:** History entries translated; names keep their own direction.

### DSG-3606 What archiving is not

- **Parent / sub-features:** child of DSG-3600, children DSG-3606.1 (no delete), DSG-3606.2 (no privacy), DSG-3606.3 (review)
- **What it does:** States that archiving tidies a page and does nothing else, so nobody treats it as deletion or as a way to hide content.
- **Rules and edge cases:**
  - 1. Archiving never deletes content, comments or history, and never frees a title.
  - 2. Archiving is not a privacy control: anyone who could read the page before can still read it, and guest links keep working.
  - 3. Archiving never removes a page from the audit log or from a data export.
  - 4. No copy says an archived page is hidden, private or removed.
  - 5. An archived page still appears in a full data export, marked as archived.
  - 6. The help text says what archiving does and does not do, in two sentences.
  - 7. The wording is checked by the prohibited terms test used elsewhere in this folder.
- **Data:** help text.
- **API and events:** none.
- **UI:** two sentences in the archive action help.
- **Repo placement:** archive action, strings file.
- **Dependencies:** DSG-3600.
- **Acceptance:**
  - [ ] Never deletes or frees a title.
  - [ ] Not a privacy control, stated.
  - [ ] Still in exports and audit.
  - [ ] Wording tested.
- **Test plan:** copy review, export test (archived page included and marked), unit (wording test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentences are translated with the same limits.
