# 04.50 Stale page reminders

Reminders that a page has not been reviewed. This is separate from review status (04.35) and from the change digest (04.39).

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No staleness concept exists.

### PGS-600 [ ] Review interval

- **Parent / sub-features:** parent PGS-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page can have a review interval of 30, 90, 180 or 365 days.
- **Rules and edge cases:**
  1. A page can have a review interval of 30, 90, 180 or 365 days.
  2. Default is none.
  3. The interval counts from last review, not last edit.
  4. Marking reviewed resets the clock.
  5. The next review date shows in the properties panel.
  6. Templates can set a default interval.
  7. Intervals are per page, not inherited.
  8. Setting an interval is a history entry.
- **Data:** `pages.review_every_days`, `pages.reviewed_at`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]` {reviewEveryDays}.
- **UI:** interval select and Mark reviewed button.
- **Repo placement:** `packages/core/src/pages/review.ts` (new).
- **Dependencies:** page properties panel (PGS-010)
- **Acceptance:**
  - [ ] Only the four intervals are accepted.
  - [ ] Marking reviewed updates the date.
  - [ ] Template default applies to new pages only.
- **Test plan:** interval tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels translated.

### PGS-601 [ ] Who is reminded

- **Parent / sub-features:** parent PGS-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** The page owner is reminded by default.
- **Rules and edge cases:**
  1. The page owner is reminded by default.
  2. A different reviewer can be chosen from members with edit access.
  3. If the owner left, the reminder goes to workspace admins.
  4. One reminder per due page per 7 days.
  5. A person can snooze for 7 days.
  6. Reminders are batched into one daily digest.
  7. A reminder shows page id count only in push.
  8. Turning the interval off removes pending reminders.
- **Data:** `pages.reviewer_id`. New migration, number assigned at implementation.
- **API and events:** job `page.review.remind`.
- **UI:** digest card on home (PGS-550).
- **Repo placement:** `packages/core/src/pages/review-remind.ts` (new).
- **Dependencies:** ownership transfer (04.34)
- **Acceptance:**
  - [ ] Left owner routes to admins.
  - [ ] Snooze lasts 7 days.
  - [ ] Push has no title.
- **Test plan:** routing tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Digest translated.

### PGS-602 [ ] Stale list

- **Parent / sub-features:** parent PGS-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** A list shows pages past due by days late.
- **Rules and edge cases:**
  1. A list shows pages past due by days late.
  2. Sort is most late first.
  3. Filter by space, owner and interval.
  4. Archived and trashed pages are excluded.
  5. A row has Mark reviewed and Snooze.
  6. Bulk mark reviewed acts on 50 pages.
  7. Counts show on the workspace home.
  8. The list loads 50 at a time.
- **Data:** none new.
- **API and events:** `GET /api/pages/stale?space=&owner=`.
- **UI:** table with row actions.
- **Repo placement:** `apps/web/src/components/pages/StaleList.tsx` (new).
- **Dependencies:** page lifecycle (04.30)
- **Acceptance:**
  - [ ] Archived pages are excluded.
  - [ ] Bulk of 51 is refused.
  - [ ] Sorted by days late.
- **Test plan:** list tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Table mirrors.

### PGS-603 [ ] Visible stale badge

- **Parent / sub-features:** parent PGS-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page past due shows a small badge reading Review due.
- **Rules and edge cases:**
  1. A page past due shows a small badge reading Review due.
  2. The badge is also text for screen readers.
  3. It is hidden for viewers without edit access unless the workspace allows it.
  4. It never shows on published pages.
  5. It clears on review.
  6. It does not block editing.
  7. It can be hidden per person.
  8. It is not shown on archived pages.
- **Data:** none.
- **API and events:** none.
- **UI:** badge near the title.
- **Repo placement:** `apps/web/src/components/pages/ReviewBadge.tsx` (new).
- **Dependencies:** reading modes (04.14)
- **Acceptance:**
  - [ ] Not on published pages.
  - [ ] Clears on review.
  - [ ] Hidden setting persists.
- **Test plan:** badge tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Badge flips to the inline end.

### PGS-604 [ ] Review history

- **Parent / sub-features:** parent PGS-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each review writes who and when.
- **Rules and edge cases:**
  1. Each review writes who and when.
  2. History holds the last 20 reviews.
  3. History shows on the page info panel.
  4. Review is distinct from edit in history.
  5. A reviewer comment up to 200 characters is optional.
  6. Reviews are included in page export metadata when chosen.
  7. Deleting the page removes its reviews.
  8. Reviews are not shown to guests.
- **Data:** `page_reviews`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/review`.
- **UI:** history list in the info panel.
- **Repo placement:** `packages/core/src/pages/review-history.ts` (new).
- **Dependencies:** page version history (04.22)
- **Acceptance:**
  - [ ] Only 20 reviews are kept.
  - [ ] Comment over 200 characters is refused.
  - [ ] Guests do not see reviews.
- **Test plan:** history tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** List translated.
