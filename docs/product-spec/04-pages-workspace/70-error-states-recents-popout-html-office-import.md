# 04.70 Error and state detail for recent items, pop-out windows, HTML paste import and Office import

Per state and per error detail that deepens PGS-091, PGS-092, PGS-101 and PGS-102. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-03-templates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-091, 092, 101 and 102 give the main rules; failure, limit and rejection states are not written out.

### PGS-840 [ ] Recents recording rules

- **Parent / sub-features:** deepens PGS-091. Children .1 rules, .2 states, .3 errors.
- **What it does:** Only successful opens are recorded, per PGS-091 rule 1.
- **Rules and edge cases:**
  1. Only successful opens are recorded, per PGS-091 rule 1.
  2. Opening again moves the entry to the front, per rule 2.
  3. The cap is 20 and entries older than 30 days drop on read, per rule 5.
  4. A trashed page leaves recents at once, per rule 4.
  5. Recents are per device and never sync, per rule 3.
  6. A corrupt stored array resets to empty.
  7. Titles are refreshed from the page on read when available.
  8. A restored page does not return to recents on its own.
- **Data:** none new.
- **API and events:** none; local storage.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/recents.ts` (new).
- **Dependencies:** PGS-091
- **Acceptance:**
  - [ ] Duplicate moves front.
  - [ ] 30 day entry dropped.
  - [ ] Corrupt resets.
- **Test plan:** recents tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-841 [ ] Recents display and clear

- **Parent / sub-features:** deepens PGS-091. Children .1 rules, .2 states, .3 errors.
- **What it does:** The sidebar shows the last five and the full list has its own surface, per PGS-091 description.
- **Rules and edge cases:**
  1. The sidebar shows the last five and the full list has its own surface, per PGS-091 description.
  2. The list filters by workspace, per rule 6.
  3. Clearing needs no confirmation and is undoable for ten seconds, per rule 7.
  4. An empty list shows an empty state with no actions.
  5. A recent page the viewer lost access to is dropped on read.
  6. Entries show kind icons and a text kind label.
  7. The list updates when another tab opens a page on the same device.
  8. Keyboard users open an entry with Enter.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/RecentList.tsx` (new).
- **Dependencies:** PGS-091
- **Acceptance:**
  - [ ] Undo for 10 seconds.
  - [ ] Per workspace list.
  - [ ] No access dropped.
- **Test plan:** display tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-842 [ ] Pop-out window rules

- **Parent / sub-features:** deepens PGS-092. Children .1 rules, .2 states, .3 errors.
- **What it does:** A pop-out carries the page id in its URL so it restores after restart, per PGS-092 rule 1.
- **Rules and edge cases:**
  1. A pop-out carries the page id in its URL so it restores after restart, per PGS-092 rule 1.
  2. A pop-out has no sidebar and keeps the breadcrumb and title bar, per rule 4.
  3. Closing the last window closes the app and a pop-out never closes the main window, per rule 3.
  4. The browser form is a normal page load with the same URL, per rule 5.
  5. Pop-outs are limited to ten per app instance with a message, per rule 7.
  6. The eleventh request focuses the most recent pop-out.
  7. A pop-out of an unreadable page shows not found.
  8. Window position and size are restored per page id.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/desktop/src/windows.ts` (new).
- **Dependencies:** PGS-092
- **Acceptance:**
  - [ ] 11th refused with message.
  - [ ] Restores after restart.
  - [ ] Main never closed.
- **Test plan:** window tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-843 [ ] Pop-out edit and delete states

- **Parent / sub-features:** deepens PGS-092. Children .1 rules, .2 states, .3 errors.
- **What it does:** Two windows editing the same page follow last writer with a notice that names the other window, per PGS-092 rule 2.
- **Rules and edge cases:**
  1. Two windows editing the same page follow last writer with a notice that names the other window, per PGS-092 rule 2.
  2. A pop-out of a deleted page shows not found and offers to close, per rule 6.
  3. An edit in one window shows in the other without reload.
  4. Undo history is per window.
  5. A page locked in one window is locked in all.
  6. A pop-out of a trashed page shows the trash state with restore.
  7. Closing a pop-out with unsaved offline edits keeps them queued.
  8. The conflict notice links to the history version.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/window-sync.ts` (new).
- **Dependencies:** PGS-092
- **Acceptance:**
  - [ ] Notice names window.
  - [ ] Deleted offers close.
  - [ ] Edits mirror.
- **Test plan:** sync tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-844 [ ] HTML paste sanitizing

- **Parent / sub-features:** deepens PGS-101. Children .1 rules, .2 states, .3 errors.
- **What it does:** Pasted HTML is sanitized first removing scripts, event handlers, iframes and remote styles, with a notice, per PGS-101 rule 1.
- **Rules and edge cases:**
  1. Pasted HTML is sanitized first removing scripts, event handlers, iframes and remote styles, with a notice, per PGS-101 rule 1.
  2. A style attribute reduces to alignment and color token, per rule 2.
  3. Plain text paste yields paragraphs only and never Markdown blocks, per rule 6.
  4. Links with javascript or data schemes are dropped to text.
  5. Form elements are dropped.
  6. Pasted content over 5 MB is refused with the size.
  7. Sanitizing never changes visible text.
  8. The notice states how many elements were removed.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/paste-sanitize.ts` (new).
- **Dependencies:** PGS-101
- **Acceptance:**
  - [ ] Script removed with notice.
  - [ ] Plain stays literal.
  - [ ] javascript link dropped.
- **Test plan:** sanitize tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-845 [ ] HTML paste conversion

- **Parent / sub-features:** deepens PGS-101. Children .1 rules, .2 states, .3 errors.
- **What it does:** Lists deeper than six levels flatten at six with a notice, per PGS-101 rule 3.
- **Rules and edge cases:**
  1. Lists deeper than six levels flatten at six with a notice, per PGS-101 rule 3.
  2. A data URL image becomes an asset and a remote image is downloaded once, and a failed download keeps a link, per rule 4.
  3. A table with merged cells keeps the merge or gets a notice, per rule 5.
  4. An HTML file title becomes the page title and the h1 the first heading without duplication, per rule 7.
  5. A download over 8 MB is skipped and kept as a link.
  6. Remote image fetches refuse private network addresses.
  7. Bold and italic map to marks.
  8. Conversion is one undo entry.
- **Data:** none new.
- **API and events:** asset upload.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/html.ts` (new).
- **Dependencies:** PGS-101
- **Acceptance:**
  - [ ] Seven deep list flattened.
  - [ ] Failed image keeps link.
  - [ ] Title not duplicated.
- **Test plan:** conversion tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-846 [ ] Office import limits

- **Parent / sub-features:** deepens PGS-102. Children .1 rules, .2 states, .3 errors.
- **What it does:** A document over 25 MB or 500 pages is refused before parsing with the measured size and page count, per PGS-102 rule 5.
- **Rules and edge cases:**
  1. A document over 25 MB or 500 pages is refused before parsing with the measured size and page count, per PGS-102 rule 5.
  2. A password protected file is refused saying it is encrypted, per rule 6.
  3. The parser is open source and its name and version are in the report, per rule 1.
  4. A corrupt file is refused with the parse step that failed.
  5. An unsupported format names the supported ones.
  6. A refusal creates no pages.
  7. Parsing runs in a background job with progress.
  8. Cancel leaves no pages.
- **Data:** none new.
- **API and events:** import job.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/office.ts` (new).
- **Dependencies:** PGS-102
- **Acceptance:**
  - [ ] Over limit refused before parse.
  - [ ] Encrypted refused.
  - [ ] Cancel leaves nothing.
- **Test plan:** limit tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-847 [ ] Office import conversion

- **Parent / sub-features:** deepens PGS-102. Children .1 rules, .2 states, .3 errors.
- **What it does:** A slide becomes a page named by its title or Slide N, per PGS-102 rule 2.
- **Rules and edge cases:**
  1. A slide becomes a page named by its title or Slide N, per PGS-102 rule 2.
  2. A sheet becomes a database with types inferred from the first 20 rows and a report of the inference, per rule 3.
  3. Footnotes become a Notes section with numbered links, per rule 4.
  4. Tracked changes import as accepted text and the report says so, per rule 7.
  5. Images become assets.
  6. Empty sheets are skipped and listed in the report.
  7. Sheets over 10,000 rows are imported in the first 10,000 with a notice.
  8. Slide order is kept.
- **Data:** none new.
- **API and events:** import job.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/office-convert.ts` (new).
- **Dependencies:** PGS-102
- **Acceptance:**
  - [ ] Untitled slide named N.
  - [ ] Inference reported.
  - [ ] Row cap noticed.
- **Test plan:** convert tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
