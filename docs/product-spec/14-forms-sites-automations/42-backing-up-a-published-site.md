# 14.42 Backing up a published site

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the site owner sleeping at night: a restorable snapshot of a site's pages and settings. Workspace export is `05-export-and-archive.md` in area 15 (XAR-001); sites are `04-public-sites-and-wikis.md` (SIT-001's family); drafts are `41-draft-pages-and-unpublished-changes.md` (DRX-001).

Read in the tree before writing:

- XAR-001's manifest and job rules bind: a site backup is a scoped export with its own manifest, and nothing here invents a second export discipline.
- The site's content is its page set and settings (SIT's stated shape); media referenced by pages follows the media rules of the workspace export.
- Restore writes into the same site, and the public is unaffected until the next publish, per DRX-003's working-copy rule, stated in SBA-002.

### SBA-001 The owner can snapshot a site on demand, with a manifest like any export

- **Parent / sub-features:** root of 14.42. Children SBA-002 (restoring), SBA-003 (what a backup is not).
- **What it does:** Site settings offer backup; the snapshot carries the site's pages, their content, the site settings and the theme, with a manifest listing what is inside.
- **Rules and edge cases:**
  - 1. The snapshot includes every page in any state, published and draft, with the state marked, because a backup that drops drafts is a backup that loses work.
  - 2. The manifest follows XAR-001's rule: first entry, readable alone, listing what is included and what is not, including the note that responses, analytics and link reports are not site content.
  - 3. Media the pages reference is included under the same size rules as a workspace export, with an over-cap refusal naming the file, per DKC-007's media rule applied here.
  - 4. The backup runs as a background job with progress for large sites, like XAR-001's family, and the result is a downloadable archive with an expiring link under the export rules.
  - 5. Snapshots are taken on demand; no schedule exists, and SBA-003 says why.
  - 6. A test snapshots a site with drafts and asserts every page and its state in the manifest.
  - 7. A test snapshots a media-heavy site and asserts inclusion under the cap rules.
- **Data:** the backup job record (`new`, following the export job shape), migration number placeholder.
- **API and events:** `POST /api/sites/:id/backup` (`new`). Events `site.backup.completed`, `site.backup.failed`.
- **UI:** the backup action and the job progress.
- **Repo placement:** core `packages/core/src/sites/backup.ts` (`new`), tests (`new`).
- **Dependencies:** SIT-001, XAR-001, DRX-001.
- **Acceptance:**
  - [ ] All pages with states, drafts included.
  - [ ] A manifest per the export rule.
  - [ ] Media under the cap rules.
  - [ ] A background job with an expiring link.
  - [ ] On demand only.
- **Test plan:** a manifest test; a media test.
- **Sources:** our design; the export envelope was read in area 15's file.
- **Baseline:** `[ ]` no site backup exists.
- **Arabic and RTL:** The manifest's notes are translated; page titles keep their direction.

### SBA-002 Restoring replaces the working copy, and the public site changes only on publish

- **Parent / sub-features:** SBA-001. Children SBA-002.1 (the restore), SBA-002.2 (the safety rails).
- **What it does:** Restoring a snapshot loads its pages and settings as the site's working state; the public site keeps serving the last published version until the owner publishes, and the restore is confirmed with the counts it will replace.
- **Rules and edge cases:**
  - 1. The restore confirm names what will be replaced: page count, settings and theme, because a restore that lands silently is a trap.
  - 2. Restored pages land as working state per DRX-003: published pages' content goes to the working copy, so the public site does not flicker mid-restore.
  - 3. A page present now and absent in the snapshot is not deleted by the restore; it is listed in the confirm as untouched, because a snapshot is a past, not an instruction about the future.
  - 4. Restoring into a different workspace's site is refused, because a site's pages reference workspace pages by id, and ids do not travel.
  - 5. The restore validates the archive's manifest and version before touching anything, per the restoreAll discipline, and a mismatch refuses with the version named.
  - 6. A test restores and asserts the public site is unchanged until publish.
  - 7. A test restores a snapshot missing a current page and asserts the page survives, listed in the confirm.
  - 8. A test restores into another workspace and asserts refusal.
- **Data:** the job record (SBA-001).
- **API and events:** `POST /api/sites/:id/restore` (`new`). Events `site.restored`.
- **UI:** the restore confirm with counts and the untouched list.
- **Repo placement:** core `packages/core/src/sites/backup.ts` (`new`), tests (`new`).
- **Dependencies:** SBA-001, DRX-003, XAR-001.
- **Acceptance:**
  - [ ] The confirm names the counts being replaced.
  - [ ] Restore lands in working state; the public waits for publish.
  - [ ] Absent-in-snapshot pages survive, listed.
  - [ ] Cross-workspace restore is refused.
  - [ ] Manifest and version are validated first.
- **Test plan:** a working-state test; a survival test; a cross-workspace test.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore exists.
- **Arabic and RTL:** The confirm is translated.

### SBA-003 A backup is not version history, not autosave, and not a schedule

- **Parent / sub-features:** SBA-001. Children SBA-003.1 (the distinctions), SBA-003.2 (the snapshot's life).
- **What it does:** The backup feature states what it is not: the page-level version history is its own surface, autosave is the editor's own, and no scheduled backups exist, with the reason stated.
- **Rules and edge cases:**
  - 1. The snapshot is a whole-site moment for safekeeping; rolling back one paragraph belongs to the page's history, and the backup screen links that surface rather than pretending to be it.
  - 2. There is no scheduled backup: the workspace-level export covers disaster, and this screen says so, because two half-trusted safety nets are worse than one understood one.
  - 3. Snapshot archives live under the export storage rules and expire with their links; the settings screen lists recent snapshots with their ages.
  - 4. A failed snapshot leaves the job record with the phase it failed in and no partial archive, per the export file's own failure rule.
  - 5. Deleting the site deletes its snapshots and job records with it (cascade).
  - 6. A test asserts the screen's not-version-history and not-scheduled statements.
  - 7. A test fails a snapshot and asserts the record without a partial archive.
  - 8. A test deletes the site and asserts the cascade.
- **Data:** the job records (SBA-001).
- **API and events:** part of SBA-001's routes. No new events.
- **UI:** the settings screen's statements and the snapshot list.
- **Repo placement:** core `packages/core/src/sites/backup.ts` (`new`), tests (`new`).
- **Dependencies:** SBA-001, XAR-001.
- **Acceptance:**
  - [ ] The distinctions are stated on the screen.
  - [ ] No schedule, with the reason given.
  - [ ] Snapshots age out with their links.
  - [ ] Failures leave records, not partial archives.
  - [ ] Deletion cascades.
- **Test plan:** a statement test; a failure test; a cascade test.
- **Sources:** our design.
- **Baseline:** `[ ]` no snapshot lifecycle exists.
- **Arabic and RTL:** The statements are translated.
