# 04.38 Progress and rollups in pages

Showing progress inside a page from checklists, tasks and child pages: progress bars, counts, and rollups over a section or a subtree. TSK lanes own tasks; this file owns display and rollup rules on pages.

Research: `../research/notion-inventory-01-databases.md` (rollups), `../research/appflowy-inventory-02-databases-views.md` (progress fields), `../research/logseq-inventory-02-queries.md` (task counts in queries). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/core/src/tasks` holds the task model. Checklists in text are blocks. No progress display or rollup exists on pages.

### PGS-490 [ ] Checklist progress bar

- **Parent / sub-features:** parent PGS-490. Children .1 count, .2 bar, .3 sections.
- **What it does:** A page or a section shows done over total for its checkboxes.
- **Rules and edge cases:**
  1. Progress counts checkbox blocks as done over total, nested ones included.
  2. A section is the content under a heading up to the next heading of the same or higher level.
  3. The bar shows a word and numbers such as 3 of 8, not only fill.
  4. A page with no checkboxes shows no bar.
  5. The count updates within 300 ms of a checkbox change.
  6. Checkboxes in code and quotes are not counted.
  7. A person can turn the bar off per page.
  8. Done items can be counted as cancelled with a strike style and are excluded from the total.
- **Data:** none; computed.
- **API and events:** none.
- **UI:** a progress bar.
- **Repo placement:** `packages/core/src/pages/progress.ts` (new).
- **Dependencies:** PGS-011.
- **Acceptance:**
  - [ ] Bar shows numbers.
  - [ ] Sections follow headings.
  - [ ] Cancelled are excluded.
- **Test plan:** count fixtures.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The bar fills from the inline start side.

### PGS-491 [ ] Task rollup on a page

- **Parent / sub-features:** parent PGS-490. Children .1 sources, .2 totals, .3 overdue.
- **What it does:** A page can roll up tasks linked to it.
- **Rules and edge cases:**
  1. Sources are tasks that link to the page and tasks inside it.
  2. Totals are open, done and overdue counts.
  3. Overdue means open with a due date before today in the person's timezone.
  4. A task shown twice, linked and inside, counts once.
  5. The rollup lists the first 10 open tasks sorted by due date.
  6. A person can filter by assignee.
  7. Counts exclude tasks the viewer cannot read.
  8. Clicking a count opens the task list filtered to the page.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/task-rollup`.
- **UI:** a rollup card.
- **Repo placement:** `apps/web/src/components/pages/TaskRollup.tsx` (new).
- **Dependencies:** PGS-490, TSK-001.
- **Acceptance:**
  - [ ] Duplicates count once.
  - [ ] Unreadable tasks are excluded.
  - [ ] Overdue uses person timezone.
- **Test plan:** dedupe test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting.

### PGS-492 [ ] Subtree rollup

- **Parent / sub-features:** parent PGS-490. Children .1 children, .2 weights, .3 depth.
- **What it does:** A parent page shows progress across child pages.
- **Rules and edge cases:**
  1. Child progress is the mean of child page progress values, weighted equally by default.
  2. A weight by number of checkboxes can be chosen.
  3. Depth of the rollup is chosen from 1 to 5, default all.
  4. Pages with no checkboxes are excluded from the mean.
  5. Archived and trashed children are excluded.
  6. The display lists the lowest 5 children.
  7. Rollup is computed on demand and cached for 60 seconds.
  8. A subtree over 2000 pages shows the cap and uses a sample of the first 2000 by order.
- **Data:** none.
- **API and events:** `GET /api/pages/[id]/subtree-progress`.
- **UI:** a subtree card.
- **Repo placement:** `packages/core/src/pages/subtree-progress.ts` (new).
- **Dependencies:** PGS-490, PGS-491.
- **Acceptance:**
  - [ ] Empty pages are excluded.
  - [ ] Cap at 2000.
  - [ ] Cache 60 seconds.
- **Test plan:** mean test; cap test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Digits follow the setting.

### PGS-493 [ ] Goal and target on a page

- **Parent / sub-features:** parent PGS-490. Children .1 target, .2 words, .3 date.
- **What it does:** A page can have a target such as a word count or a done date.
- **Rules and edge cases:**
  1. A word target is a number from 1 to 1000000 and shows words over target.
  2. A done target is a date, and the bar compares progress to the elapsed share of time.
  3. A page ahead, on track or behind shows a word, with thresholds of 10 percent.
  4. Reaching a target shows a quiet confirmation and no sound.
  5. Targets can be cleared.
  6. Targets are private to the person unless set at page level, which needs edit rights.
  7. A target never blocks editing.
  8. History keeps target changes.
- **Data:** `pages.target_words`, `target_date`. New migration, number assigned at implementation.
- **API and events:** page patch.
- **UI:** a target control.
- **Repo placement:** `apps/web/src/components/pages/Target.tsx` (new).
- **Dependencies:** PGS-490, PGS-370.
- **Acceptance:**
  - [ ] Thresholds are 10 percent.
  - [ ] No sound.
  - [ ] Targets are clearable.
- **Test plan:** threshold test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Numbers use the digit setting.

### PGS-494 [ ] Progress in the tree and lists

- **Parent / sub-features:** parent PGS-490. Children .1 ring, .2 list, .3 sort.
- **What it does:** Progress shows next to pages in the tree and lists.
- **Rules and edge cases:**
  1. A small ring shows progress for pages with checkboxes, off by default.
  2. The ring has a text alternative with numbers.
  3. Lists can sort by progress and filter by under 25, 25 to 75 and over 75.
  4. Progress in lists is computed server side and cached 60 seconds.
  5. A page with no data shows no ring.
  6. The ring never replaces the status chip.
  7. Rings are hidden in compact density.
  8. The setting is per person.
- **Data:** `user_settings.tree_progress`.
- **API and events:** list routes.
- **UI:** a ring.
- **Repo placement:** `apps/web/src/components/sidebar/ProgressRing.tsx` (new).
- **Dependencies:** PGS-490.
- **Acceptance:**
  - [ ] Ring has numbers in text.
  - [ ] Hidden in compact.
  - [ ] Cache 60 seconds.
- **Test plan:** ring test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The ring sweeps in the direction of the interface.

### PGS-495 [ ] Progress export and sharing

- **Parent / sub-features:** parent PGS-490. Children .1 export, .2 public, .3 snapshot.
- **What it does:** Progress appears in exports and public pages in a plain way.
- **Rules and edge cases:**
  1. Exports write progress as text such as 3 of 8.
  2. Public pages show page progress only if the owner turns it on.
  3. A public page never shows task rollups or assignees.
  4. A progress snapshot can be saved as a named version.
  5. Exports of a subtree include a summary table of child progress.
  6. The table exports as CSV.
  7. Progress in print uses text, not only a bar.
  8. Snapshots show their time.
- **Data:** none.
- **API and events:** export routes.
- **UI:** export options.
- **Repo placement:** `packages/core/src/pages/progress-export.ts` (new).
- **Dependencies:** PGS-490.
- **Acceptance:**
  - [ ] Public hides task rollups.
  - [ ] Print has text.
  - [ ] Subtree table exports.
- **Test plan:** export test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV has a byte order mark.
