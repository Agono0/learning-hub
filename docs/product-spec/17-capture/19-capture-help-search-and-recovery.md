# 17.19 Capture help, search and recovery

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover first run help, states, storage, trash, search and bulk actions for capture. Core capture is 17.1 to 17.16.

### CHR-001 First capture walkthrough
- **Parent / sub-features:** CHR-000 capture help. Children CHR-002 to CHR-008.
- **What it does:** A first run walkthrough guides a new user through one capture, one tag and one find.
- **Rules and edge cases:**
  1. It has three steps and can be skipped.
  2. It uses a sample item, not the user's data.
  3. The sample is removed when the walkthrough ends.
  4. Completion is stored locally.
  5. It runs again only on request.
  6. It is keyboard and screen reader usable.
- **Data:** local flag.
- **API and events:** none.
- **UI:** a short guided sheet.
- **Repo placement:** `packages/core/src/capture/walkthrough.ts` (new), tests `packages/core/tests/walkthrough.test.ts` (new)
- **Dependencies:** ['ONB-001']
- **Acceptance:**
  - [ ] Three steps run.
  - [ ] Sample is removed.
  - [ ] Skip works.
  - [ ] Accessible.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHR-002 Empty and error states
- **Parent / sub-features:** CHR-001.
- **What it does:** Every capture screen has an empty state that says what to do and an error state that says what failed.
- **Rules and edge cases:**
  1. Empty states name the next action.
  2. Errors name the cause in plain words and offer retry.
  3. No raw codes are shown without a copy detail option.
  4. Offline state is distinct from error.
  5. Messages are translated.
  6. A list of states lives in the spec table.
- **Data:** none.
- **API and events:** none.
- **UI:** states.
- **Repo placement:** `packages/core/src/capture/states.ts` (new), tests `packages/core/tests/states.test.ts` (new)
- **Dependencies:** ['CHR-001']
- **Acceptance:**
  - [ ] Each screen has both states.
  - [ ] Offline is distinct.
  - [ ] Plain words.
  - [ ] Table complete.
- **Test plan:** visual review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHR-003 Storage and quota view
- **Parent / sub-features:** CHR-001.
- **What it does:** A page shows how much space captures use and the largest items.
- **Rules and edge cases:**
  1. Totals are by type: text, files, audio.
  2. The largest 20 items are listed.
  3. Delete from the list asks first.
  4. The unit is megabytes with one decimal.
  5. Offline cache size is shown separately.
  6. Numbers update within a minute of a change.
- **Data:** computed.
- **API and events:** none.
- **UI:** a usage page.
- **Repo placement:** `packages/core/src/capture/usage.ts` (new), tests `packages/core/tests/usage.test.ts` (new)
- **Dependencies:** ['CAP-005']
- **Acceptance:**
  - [ ] Totals by type show.
  - [ ] Largest 20 listed.
  - [ ] Delete asks first.
  - [ ] Offline size separate.
- **Test plan:** unit.
- **Sources:** no analytics are sent; the numbers are computed locally.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHR-004 Undo and recover deleted captures
- **Parent / sub-features:** CHR-001.
- **What it does:** Deleted captures stay in a trash for 30 days and can be restored.
- **Rules and edge cases:**
  1. Delete moves to trash.
  2. Restore returns the item with tags.
  3. Empty trash needs confirm.
  4. Items past 30 days are purged by a job.
  5. The count shows in the trash view.
  6. Attachments follow the same rule.
- **Data:** `deleted_at`.
- **API and events:** event `capture.restored`.
- **UI:** a trash view.
- **Repo placement:** `packages/core/src/capture/trash.ts` (new), tests `packages/core/tests/trash.test.ts` (new)
- **Dependencies:** ['CHR-001']
- **Acceptance:**
  - [ ] Restore works with tags.
  - [ ] Purge at 30 days.
  - [ ] Empty needs confirm.
  - [ ] Attachments follow.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHR-005 Search inside captures
- **Parent / sub-features:** CHR-001.
- **What it does:** Search finds text in captures, OCR and notes with highlights in results.
- **Rules and edge cases:**
  1. Search is local first.
  2. Arabic search uses the shared fold.
  3. Results show where the match is.
  4. Filters by source and date exist.
  5. Empty search shows recent items.
  6. Result count is the true total.
- **Data:** search index.
- **API and events:** none.
- **UI:** a search box.
- **Repo placement:** `packages/core/src/capture/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** ['OCR-001']
- **Acceptance:**
  - [ ] Local search works.
  - [ ] Arabic fold applies.
  - [ ] Filters work.
  - [ ] Count is true.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic search ignores diacritics and normalizes alef and yeh forms by the shared fold.

### CHR-006 Tag and move many captures
- **Parent / sub-features:** CHR-001.
- **What it does:** Bulk select lets the user tag, move or delete many captures with a count in the confirm.
- **Rules and edge cases:**
  1. Select all means all matching the filter and says the number.
  2. Tag adds, never replaces, unless chosen.
  3. Move changes the course or topic.
  4. A bulk delete goes to trash.
  5. Progress shows for over 100 items.
  6. Undo is offered for 10 seconds.
- **Data:** batch update.
- **API and events:** `POST /api/capture/batch`.
- **UI:** a selection bar.
- **Repo placement:** `packages/core/src/capture/batch.ts` (new), tests `packages/core/tests/batch.test.ts` (new)
- **Dependencies:** ['CHR-004']
- **Acceptance:**
  - [ ] Count is stated.
  - [ ] Tag adds by default.
  - [ ] Delete goes to trash.
  - [ ] Undo is offered.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHR-007 Capture privacy summary
- **Parent / sub-features:** CHR-001.
- **What it does:** A page states where each capture is stored, who can see it and what leaves the device.
- **Rules and edge cases:**
  1. It lists local, synced and shared states.
  2. It names the server calls capture makes.
  3. It states that no analytics are sent.
  4. It is generated from the real route table.
  5. It updates when routes change.
  6. It is readable by screen readers.
- **Data:** generated.
- **API and events:** none.
- **UI:** a privacy page.
- **Repo placement:** `packages/core/src/capture/privacy.ts` (new), tests `packages/core/tests/privacy.test.ts` (new)
- **Dependencies:** ['CHR-001']
- **Acceptance:**
  - [ ] Generated from the route table.
  - [ ] States no analytics.
  - [ ] Updates with routes.
  - [ ] Accessible.
- **Test plan:** snapshot test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHR-008 Capture support bundle
- **Parent / sub-features:** CHR-001.
- **What it does:** A user can create a local text bundle of capture log lines, with no content, to send to support.
- **Rules and edge cases:**
  1. It includes statuses, times, error codes and app version.
  2. It excludes captured text and URLs.
  3. The user reads it before sharing.
  4. It is created on device.
  5. It is under 200 KB.
  6. Nothing is sent automatically.
- **Data:** file.
- **API and events:** none.
- **UI:** a create bundle action.
- **Repo placement:** `packages/core/src/capture/support-bundle.ts` (new), tests `packages/core/tests/support-bundle.test.ts` (new)
- **Dependencies:** ['BKL-007']
- **Acceptance:**
  - [ ] Content excluded.
  - [ ] User previews.
  - [ ] Under 200 KB.
  - [ ] Nothing is sent automatically.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
