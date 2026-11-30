# 04.78 Error and state detail for page creation entry points, untitled titles, drafts and daily pages

Per state and per error detail that deepens PGS-160, PGS-161, PGS-162 and PGS-163. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-02-linking-graph-dates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-160 to PGS-163 give the main rules; conflict, recovery and recreate states are not written out.

### PGS-920 [ ] Entry point rules

- **Parent / sub-features:** deepens PGS-160. Children .1 rules, .2 states, .3 errors.
- **What it does:** A tree create places a sibling or a child from the expand control and opens the parent, per PGS-160 rule 1.
- **Rules and edge cases:**
  1. A tree create places a sibling or a child from the expand control and opens the parent, per PGS-160 rule 1.
  2. A palette create uses the typed query as title and keeps it selected, per rule 2.
  3. An unresolved link create uses the exact link text with no trimming or case folding, per rule 3.
  4. A create returns the new id and the client navigates by id, per rule 5.
  5. A create in a folder places it there and a root create with a default location uses that, named in the menu, per rule 6.
  6. A template create applies body and properties before the first save and records the template, per rule 4.
  7. All four entry points end with the title focused and selected.
  8. All four go through the one creation function of PGS-122.
- **Data:** none new.
- **API and events:** `POST /api/pages`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/create-entry.ts` (new).
- **Dependencies:** PGS-160
- **Acceptance:**
  - [ ] Link text exact.
  - [ ] Navigate by id.
  - [ ] Same end state.
- **Test plan:** entry tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-921 [ ] Entry point failures

- **Parent / sub-features:** deepens PGS-160. Children .1 rules, .2 states, .3 errors.
- **What it does:** A create offline makes a local page with a pending badge usable at once, per PGS-160 rule 7.
- **Rules and edge cases:**
  1. A create offline makes a local page with a pending badge usable at once, per PGS-160 rule 7.
  2. A create in a parent the user cannot edit is refused with the reason and nothing is created.
  3. A create from an unresolved link whose text is over 200 characters is refused with the limit.
  4. A create whose server write fails keeps the local page with a retry.
  5. A template deleted before the create falls back to a blank page with a notice.
  6. The tree opens the parent only after the page exists.
  7. A failed navigation keeps the page in the tree.
  8. Errors name the entry point that failed.
- **Data:** none new.
- **API and events:** `POST /api/pages`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/create-failure.ts` (new).
- **Dependencies:** PGS-160
- **Acceptance:**
  - [ ] Offline pending badge.
  - [ ] Unwritable parent refused.
  - [ ] Missing template falls back.
- **Test plan:** failure tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-922 [ ] Untitled and promotion rules

- **Parent / sub-features:** deepens PGS-161. Children .1 rules, .2 states, .3 errors.
- **What it does:** An empty title is stored empty and the display word follows the interface language, per PGS-161 rule 1.
- **Rules and edge cases:**
  1. An empty title is stored empty and the display word follows the interface language, per PGS-161 rule 1.
  2. First line promotion happens once on the first save after the first non empty line, per rule 2.
  3. Promotion is skipped when a title exists, a template has a fixed pattern or the first line is a heading marker only, per rule 3.
  4. A promoted title is trimmed, capped at 200 characters and the rest stays in the body, per rule 4.
  5. Promotion is one undo step.
  6. A later edit to the first line never renames the page.
  7. The promoted flag is stored on the page.
  8. A body that starts with an embed or image does not promote.
- **Data:** none new.
- **API and events:** page save.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/promote-title.ts` (new).
- **Dependencies:** PGS-161
- **Acceptance:**
  - [ ] Once only.
  - [ ] Fixed pattern skips.
  - [ ] Cap 200.
- **Test plan:** promotion tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-923 [ ] Rename from the tree

- **Parent / sub-features:** deepens PGS-161. Children .1 rules, .2 states, .3 errors.
- **What it does:** Rename is inline, saves on blur or Enter, cancels on Escape and restores the previous title, per PGS-161 rule 5.
- **Rules and edge cases:**
  1. Rename is inline, saves on blur or Enter, cancels on Escape and restores the previous title, per PGS-161 rule 5.
  2. A title that exists in the same parent asks to keep both and never merges, per rule 6.
  3. A rename updates links that used the old title or an alias and is one undo step restoring both, per rule 7.
  4. A rename failing on the server restores the old title with a toast.
  5. Rename of a locked page is refused with the lock reason.
  6. A title over 200 characters is truncated with a counter shown.
  7. An empty rename stores an empty title.
  8. Rename is announced to screen readers.
- **Data:** none new.
- **API and events:** `PATCH /api/pages/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/InlineRename.tsx` (new).
- **Dependencies:** PGS-161
- **Acceptance:**
  - [ ] Escape restores.
  - [ ] Duplicate asks.
  - [ ] Links updated with undo.
- **Test plan:** rename tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-924 [ ] Draft write and recovery

- **Parent / sub-features:** deepens PGS-162. Children .1 rules, .2 states, .3 errors.
- **What it does:** A new page writes a draft on the first keystroke carrying the page id so recovery never makes a second page, per PGS-162 rule 1.
- **Rules and edge cases:**
  1. A new page writes a draft on the first keystroke carrying the page id so recovery never makes a second page, per PGS-162 rule 1.
  2. Recovery shows a banner with the page and time and two actions and applies nothing without one, per rule 2.
  3. A draft saved by another device shows already saved elsewhere with a comparison before applying, per rule 3.
  4. A draft is per device and never syncs and the banner says so, per rule 7.
  5. Drafts are written at most once per second.
  6. A draft write failure shows a warning that the draft is not protected.
  7. A discard asks for no confirmation and is undoable for ten seconds.
  8. The banner is announced politely.
- **Data:** none new.
- **API and events:** local storage.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/drafts.ts` (new).
- **Dependencies:** PGS-162
- **Acceptance:**
  - [ ] No second page.
  - [ ] Banner needs action.
  - [ ] Per device note.
- **Test plan:** draft tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-925 [ ] Draft cleanup and gone pages

- **Parent / sub-features:** deepens PGS-162. Children .1 rules, .2 states, .3 errors.
- **What it does:** Drafts are kept 7 days and cleanup never removes a draft with unsaved changes, per PGS-162 rule 4.
- **Rules and edge cases:**
  1. Drafts are kept 7 days and cleanup never removes a draft with unsaved changes, per PGS-162 rule 4.
  2. A draft of a deleted or trashed page is offered once with a page is gone note and a create new action, per rule 5.
  3. The store keeps the 20 most recent drafts and drops the oldest first with the count in settings, per rule 6.
  4. Dropping a draft because of the cap is logged once in the settings row.
  5. A 21st draft drops the oldest after a notice in settings.
  6. A draft over 1 MB is trimmed to its text with a notice.
  7. Storage full shows a warning and stops drafting.
  8. Cleanup runs at app start.
- **Data:** none new.
- **API and events:** local storage.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/draft-cleanup.ts` (new).
- **Dependencies:** PGS-162
- **Acceptance:**
  - [ ] 7 day cleanup safe.
  - [ ] Cap of 20.
  - [ ] Gone page offered once.
- **Test plan:** cleanup tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-926 [ ] Daily page rules

- **Parent / sub-features:** deepens PGS-163. Children .1 rules, .2 states, .3 errors.
- **What it does:** The title is the formatted date and the ISO date is stored separately, per PGS-163 rule 1.
- **Rules and edge cases:**
  1. The title is the formatted date and the ISO date is stored separately, per PGS-163 rule 1.
  2. The page is created on first open and never by a midnight job, per rule 2.
  3. A past date uses that date in title and template variables, per rule 3.
  4. A second open never makes a second page even from two devices, keyed by ISO date per workspace, per rule 4.
  5. A deleted daily page is not recreated silently and the next open names the deletion date, per rule 5.
  6. An invalid date is refused.
  7. A date outside 1900 to 2200 is refused.
  8. Two devices creating at once keep one page and merge bodies.
- **Data:** none new.
- **API and events:** daily endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/daily.ts` (new).
- **Dependencies:** PGS-163
- **Acceptance:**
  - [ ] Keyed by ISO date.
  - [ ] No midnight job.
  - [ ] Deleted not recreated.
- **Test plan:** daily tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-927 [ ] Daily folder and timezone

- **Parent / sub-features:** deepens PGS-163. Children .1 rules, .2 states, .3 errors.
- **What it does:** The page sits in the daily folder and a folder change moves pages only after confirmation with a count, per PGS-163 rule 6.
- **Rules and edge cases:**
  1. The page sits in the daily folder and a folder change moves pages only after confirmation with a count, per PGS-163 rule 6.
  2. A timezone change never renames pages and the calendar shows the creation timezone when different, per rule 7.
  3. A missing daily folder falls back to the workspace default with a notice.
  4. A move over 500 pages runs as a job with progress.
  5. A failed move leaves pages where they were and reports which.
  6. Hijri titles follow the user calendar and store the ISO date.
  7. The daily template is the workspace default daily template.
  8. A deleted daily template falls back to blank.
- **Data:** none new.
- **API and events:** daily endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/daily-folder.ts` (new).
- **Dependencies:** PGS-163
- **Acceptance:**
  - [ ] Move needs confirm.
  - [ ] Timezone keeps ISO date.
  - [ ] Failed move reported.
- **Test plan:** folder tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
