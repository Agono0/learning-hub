# 04.35 Page status and review workflow

A light workflow for pages: a status, a review request, and freshness dates for knowledge that goes stale. It uses page properties (PGS-140) and notifications (PGS-390). This is not a project tool; it covers pages only.

Research: `../research/notion-inventory-01-databases.md` (status properties), `../research/capacities-inventory-01-core-model.md` (object properties), `../research/appflowy-inventory-02-databases-views.md` (select fields). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-140 defines property types including select. No page status exists as a built in field and no review flow exists.

### PGS-460 [ ] Built in page status

- **Parent / sub-features:** parent PGS-460. Children .1 values, .2 custom, .3 default.
- **What it does:** A page can carry a status from a short list.
- **Rules and edge cases:**
  1. The default values are none, draft, in review, approved and outdated.
  2. A workspace can rename the labels but not the internal keys.
  3. Up to 8 values may be defined per workspace.
  4. A status shows as a chip in the header strip and the tree on request.
  5. A new page has none unless the space default sets one.
  6. Changing a status writes a page event.
  7. Status is a built in property that can be filtered in search with the key `status:`.
  8. A status chip carries a word as well as color.
- **Data:** `pages.status_key`; `workspace_statuses(workspace_id, key, label, color, position)`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]` with `{status}`; emits `page.status.changed`.
- **UI:** a status chip and menu.
- **Repo placement:** `apps/web/src/components/pages/Status.tsx` (new).
- **Dependencies:** PGS-140.
- **Acceptance:**
  - [ ] Keys are fixed.
  - [ ] 8 values at most.
  - [ ] Chip has a word.
- **Test plan:** label rename test; limit test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our workflow rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and keys stay in English.

### PGS-461 [ ] Request a review

- **Parent / sub-features:** parent PGS-460. Children .1 request, .2 respond, .3 close.
- **What it does:** An author asks named people to review a page.
- **Rules and edge cases:**
  1. A request names 1 to 10 reviewers and an optional due date and note up to 300 characters.
  2. Reviewers are notified and see a review banner on the page.
  3. Each reviewer can approve or request changes with a comment.
  4. The page status moves to in review on request and to approved when all reviewers approve.
  5. A request changes if any reviewer asks for changes, and the author is notified.
  6. Edits to the page after a request show a changed since request mark, and approvals made before are kept but flagged.
  7. A reviewer without access is offered access with the request, as in PGS-323.
  8. The author can cancel the request.
- **Data:** `reviews(id, page_id, requested_by, due_at, state)` and `review_votes(review_id, user_id, vote, comment)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/reviews`; emits `review.requested`.
- **UI:** a review dialog and banner.
- **Repo placement:** `apps/web/src/components/pages/Review.tsx` (new).
- **Dependencies:** PGS-460, PGS-390.
- **Acceptance:**
  - [ ] All approvals set approved.
  - [ ] Edits flag old approvals.
  - [ ] Cancel works.
- **Test plan:** vote tally test; edit flag test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our workflow rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog is translated.

### PGS-462 [ ] Review due dates and reminders

- **Parent / sub-features:** parent PGS-460. Children .1 due, .2 reminder, .3 overdue.
- **What it does:** A review can have a due date with reminders.
- **Rules and edge cases:**
  1. A due date is a date with no time, in the workspace timezone.
  2. A reminder goes to pending reviewers 1 day before and on the due date at 09:00 local.
  3. Overdue reviews show a word Overdue and the number of days.
  4. A reviewer can snooze one reminder for 1 day.
  5. Overdue reviews are listed in a Reviews view for the author and reviewers.
  6. A review overdue for 14 days tells the author once.
  7. Due dates are shown in the user calendar.
  8. Completed reviews drop from the view.
- **Data:** uses `reviews.due_at`.
- **API and events:** part of review routes.
- **UI:** a reviews list.
- **Repo placement:** `apps/web/src/components/pages/ReviewList.tsx` (new).
- **Dependencies:** PGS-461.
- **Acceptance:**
  - [ ] Reminders at 1 day and due date.
  - [ ] Overdue is a word.
  - [ ] Completed drops.
- **Test plan:** reminder test with a fake clock.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our workflow rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates use the user calendar and digits.

### PGS-463 [ ] Freshness and review by date

- **Parent / sub-features:** parent PGS-460. Children .1 interval, .2 stale, .3 renew.
- **What it does:** A page can ask to be reviewed again after a period.
- **Rules and edge cases:**
  1. A page can set a review interval of 30, 90, 180 or 365 days from the last review.
  2. When the interval ends the status becomes outdated and the owner is notified.
  3. A renew action sets the last reviewed date to today and clears outdated.
  4. An edit does not renew a page; only the renew action does.
  5. A list shows outdated pages by how long overdue.
  6. Pages without an interval are never marked outdated.
  7. A space can set a default interval for new pages.
  8. The last reviewed date and reviewer show in the info panel.
- **Data:** `pages.review_interval_days`, `last_reviewed_at`, `last_reviewed_by`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/renew`; emits `page.renewed`.
- **UI:** a renew button and a list.
- **Repo placement:** `packages/core/src/pages/freshness.ts` (new).
- **Dependencies:** PGS-460.
- **Acceptance:**
  - [ ] Edit does not renew.
  - [ ] Renew clears outdated.
  - [ ] Defaults come from the space.
- **Test plan:** interval test with a fake clock.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our workflow rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Intervals are translated.

### PGS-464 [ ] Verified pages

- **Parent / sub-features:** parent PGS-460. Children .1 verify, .2 expiry, .3 badge.
- **What it does:** An owner can mark a page as verified for a set time.
- **Rules and edge cases:**
  1. Verify records the verifier and an expiry of 30, 90, 180 or 365 days.
  2. A verified badge shows with the verifier and expiry in a tooltip.
  3. An edit by anyone other than the verifier removes the verified state and says so in the activity feed.
  4. A verified page past expiry shows as expired.
  5. Only people with full access can verify.
  6. Verified pages rank slightly higher in search by a fixed boost of 5 percent of score.
  7. The badge is hidden on public pages unless the owner shows it.
  8. A list of verified and expired pages is available per space.
- **Data:** `pages.verified_by`, `verified_until`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/verify`.
- **UI:** a badge.
- **Repo placement:** `apps/web/src/components/pages/VerifiedBadge.tsx` (new).
- **Dependencies:** PGS-460.
- **Acceptance:**
  - [ ] Other edits remove verification.
  - [ ] Boost is 5 percent.
  - [ ] Public hides by default.
- **Test plan:** edit test; boost test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our workflow rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Badge text is translated.

### PGS-465 [ ] Status and workflow in views and search

- **Parent / sub-features:** parent PGS-460. Children .1 filters, .2 board, .3 export.
- **What it does:** Status can be used to find and group pages.
- **Rules and edge cases:**
  1. Search accepts `status:` with the keys and the labels.
  2. A page list view can group by status.
  3. A board view of pages by status can drag a page to change status, subject to review rules.
  4. Moving to approved by drag is refused while a review is open.
  5. Export includes the status label and key.
  6. Counts per status show in the space home.
  7. A saved search on status can be a favorite.
  8. Status changes by automation are logged with the automation name.
- **Data:** none new.
- **API and events:** search and view routes.
- **UI:** a status filter and board.
- **Repo placement:** `apps/web/src/components/pages/StatusBoard.tsx` (new).
- **Dependencies:** PGS-460, PGS-041.
- **Acceptance:**
  - [ ] Approved by drag is refused during review.
  - [ ] Export has both label and key.
  - [ ] Counts show.
- **Test plan:** drag rule test.
- **Sources:** `../research/notion-inventory-01-databases.md` (behavior only); our workflow rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Board columns lay out in reading direction.
