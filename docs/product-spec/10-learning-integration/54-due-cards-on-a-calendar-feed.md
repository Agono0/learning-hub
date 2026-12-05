# 10.54 Due cards on a calendar feed

**Status:** reachable - `packages/core/src/ics.ts` exists and the import graph reaches it; `packages/core/tests/ics-parse.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns seeing the study load in the learner's own calendar: a read-only feed of due counts per day. The ICS machinery is `packages/core/src/ics.ts` (exists, read in the tree); exam dates are `07-exam-prep-and-mock-exams.md` (XPR-001's family); the day boundary is TZP-001. The feed is a projection of state the app already has, never a second schedule.

Read in the tree before writing:

- `packages/core/src/ics.ts` exists and is the only path that writes calendar files; this file uses it and adds nothing to the format.
- Due counts per day come from `cards.due` grouped by day under TZP-001's boundary; the feed never recomputes scheduling.
- The calendar subscription path used by calendar apps is a plain HTTPS GET of an ICS document; the token rules are DCF-002's.

### DCF-001 A learner can subscribe to a read-only feed of daily due counts

- **Parent / sub-features:** root of 10.54. Children DCF-002 (the token and the leak rules), DCF-003 (what the events say).
- **What it does:** The study settings offer a calendar link; subscribing shows one all-day entry per day with the number of cards due, plus any exam date, in the learner's own calendar app.
- **Rules and edge cases:**
  - 1. The feed carries all-day entries only: a count per day, never times, because cards are due by day (TZP-001) and a fake hour would be a lie in a grid.
  - 2. Exam dates appear as their own all-day entries with the exam's title, from `exam_dates` (exists), because the exam is the day the counts were training for.
  - 3. The feed is a projection at request time: each fetch computes from current `due` values, so a calendar refresh reflects the real pile, not a cached story.
  - 4. The feed is per learner and spans all their decks; per-deck feeds are not offered, because nine subscriptions is how a feature becomes clutter.
  - 5. The horizon is a stated number of days ahead, and days beyond it simply have no entry, stated in the settings.
  - 6. A test subscribes and asserts one all-day entry per day with correct counts against fixture cards.
  - 7. A test asserts exams appear with their titles.
  - 8. A test studies cards and asserts a refetch reflects the new counts.
- **Data:** no new tables; `calendar_feed_tokens(id, learner_id, token_hash, created_at, revoked_at)` (`new`), migration number placeholder.
- **API and events:** `GET /api/calendar/feed.ics` with the token (`new`). No events; fetches are reads.
- **UI:** the calendar section in study settings with the link and its copy action.
- **Repo placement:** core `packages/core/src/ics.ts` (exists, used), feed builder (`new`), handler (`new`), tests (`new`).
- **Dependencies:** TZP-001, XPR-001, SCH-001.
- **Acceptance:**
  - [ ] All-day entries only, counts per day.
  - [ ] Exams appear with titles.
  - [ ] Every fetch projects current state.
  - [ ] One feed per learner, all decks.
  - [ ] A stated horizon, stated in settings.
- **Test plan:** a counts fixture test; an exam test; a freshness test.
- **Sources:** our design; `ics.ts` and `exam_dates` were read in the tree.
- **Baseline:** `[~]` ICS writing exists; the due-count feed is `[ ]`.
- **Arabic and RTL:** Entry titles are in the learner's language; counts use the locale's digits.

### DCF-002 The link is a capability with a revocable token, and it leaks nothing but counts

- **Parent / sub-features:** DCF-001. Children DCF-002.1 (the token), DCF-002.2 (the content discipline).
- **What it does:** The feed URL carries an unguessable token the learner can revoke; the document itself contains counts and exam titles and nothing else about the study data.
- **Rules and edge cases:**
  - 1. The token is random, stored hashed, shown once at creation, and revocable with one action that kills the old URL, because a calendar link lives in the calendar app's sync logs forever.
  - 2. A revoked token's URL returns a plain gone response, never a redirect to a login, because a calendar app cannot log in and should not be teased.
  - 3. The document carries counts, day dates and exam titles only: no card text, no deck names, no streaks, because a feed that syncs to three cloud calendars is a disclosure surface, and counts are all it needs.
  - 4. The settings screen says what the feed contains in one line before the link is created, so enabling it is an informed act.
  - 5. Fetching requires no session and logs nothing per fetch beyond the ordinary request log, because a calendar app polls on its own schedule and polling is not behavior to watch.
  - 6. A test revokes and asserts the old URL is gone and the new one works.
  - 7. A test audits the document and asserts no card text or deck names appear.
- **Data:** the token table (DCF-001).
- **API and events:** `POST /api/calendar/feed-token`, `DELETE` it (`new`). Events `calendar.token.revoked`.
- **UI:** the settings line about content and the revoke action.
- **Repo placement:** core `packages/core/src/ics.ts` (exists, used), token store (`new`), tests (`new`).
- **Dependencies:** DCF-001.
- **Acceptance:**
  - [ ] Random hashed token, shown once, one-click revoke.
  - [ ] Revoked URLs answer plainly gone.
  - [ ] Counts and exam titles only in the document.
  - [ ] The content line precedes creation.
- **Test plan:** a revoke test; a document-content audit.
- **Sources:** our design.
- **Baseline:** `[ ]` no feed token exists.
- **Arabic and RTL:** The settings text is translated.

### DCF-003 The entries are honest projections: pauses, vacations and resets show through

- **Parent / sub-features:** DCF-001. Children DCF-003.1 (state shows through), DCF-003.2 (the empty calendar).
- **What it does:** Because the feed projects current state, a paused deck's cards vanish from the counts, a vacation shows as quiet days, and a reset shows as new work; the calendar never pretends otherwise.
- **Rules and edge cases:**
  - 1. Paused decks (SZN-001's family) and vacations (VAC-001's family) reduce the counts their span covers, because the projection reads `due` and those features move `due`.
  - 2. A vacation's return date appears as an ordinary count day like any other, with no special marker, because the calendar is a load view, not a story.
  - 3. A day with zero due has no entry, so an empty stretch reads as empty, never as a row of zeros.
  - 4. The entry titles say "N cards due" in the learner's language and never editorialize, matching SUM-002's no-judgment rule.
  - 5. A deck created mid-horizon joins the counts on the next fetch, because the projection has no membership list to go stale.
  - 6. A test pauses a deck and vacations, and asserts the counts drop across the spans.
  - 7. A test asserts zero-due days have no entry and titles stay factual.
- **Data:** no new data.
- **API and events:** part of DCF-001's route. No new events.
- **UI:** none beyond DCF-001.
- **Repo placement:** feed builder (`new`), tests (`new`).
- **Dependencies:** DCF-001, SZN-001, VAC-001.
- **Acceptance:**
  - [ ] Pauses and vacations show through as smaller counts.
  - [ ] No special markers, no editorializing.
  - [ ] Zero-due days have no entry.
  - [ ] New decks join on the next fetch.
- **Test plan:** a pause-and-vacation test; a zero-day test.
- **Sources:** our design.
- **Baseline:** `[ ]` no projection exists.
- **Arabic and RTL:** The titles are translated with plural forms.
