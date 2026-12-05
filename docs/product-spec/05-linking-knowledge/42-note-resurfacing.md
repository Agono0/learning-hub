# 05.42 Note resurfacing and review

**Status:** reachable - `packages/core/src/i18n/catalogs/lanes/a4-knowledge-links.ts` exists and the import graph reaches it; `packages/core/tests/resurface-filter.test.ts` imports it; not driven in a browser.

Gently bring older notes back. This is for notes, not cards: card scheduling is lane 06. Nothing here changes a note.

Research: `../research/capacities-inventory-04-ai.md`, `../research/gap2b-obsidian-anki-recovery.md` (review habits), `../research/audit-learning-ink.md` (spacing). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The pick rules, the shown log, the standing answers and the two routes exist, with tests. The card
  itself does not exist yet.

### KNW-550 [ ] Resurface picks

- **Parent / sub-features:** parent KNW-550. Children .1 pool, .2 pick, .3 count.
- **What it does:** A small daily list of older notes.
- **Rules and edge cases:**
  1. The pool is notes not opened in 30 days or more.
  2. 3 notes per day by default, from 0 to 10.
  3. Picks favor notes with many links and notes linked from recent ones.
  4. Archived and trashed notes are never picked.
  5. A note picked is not picked again for 14 days.
  6. Picks are fixed for the day.
  7. The list shows title and last opened date.
  8. Zero turns the feature off.
- **Data:** `resurface_log(user_id, note_id, shown_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/resurface`.
- **UI:** a daily card.
- **Repo placement:** `packages/core/src/knowledge/resurface.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] 14 day gap.
  - [ ] Fixed for the day.
  - [ ] Zero disables.
- **Test plan:** pick tests with a fake clock.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our rules.
- **Baseline:** [x] every pick rule in `packages/core/src/knowledge/resurface.ts` (`pickResurface`, `isResurfaceEligible`, `shownRecently`, `resurfaceCount`, `resurfaceDayKey`): a 30 day pool, archived, trashed and excluded notes out, a 14 day gap, 3 a day by default from 0 to 10 with 0 turning the feature off, ordered by a recent link, then more links, then the oldest, and stable for the day. [x] `resurface_log` and `resurface_prefs` in the migration, and `GET /api/resurface?workspaceId=&count=` records the day's picks so the list cannot change under the person. [ ] the daily card is not built. [ ] the last opened signal is the page's `updated_at`: this build has no open tracking, so the signal is the closest one that exists.
- **Arabic and RTL:** Dates use the user calendar.

### KNW-551 [ ] Responses

- **Parent / sub-features:** parent KNW-550. Children .1 open, .2 later, .3 mute.
- **What it does:** A person can act on each pick.
- **Rules and edge cases:**
  1. Open goes to the note.
  2. Later hides it for 7 days.
  3. Never again excludes it permanently.
  4. A response is one tap.
  5. Mute affects only resurfacing.
  6. Excluded notes are listed in settings with undo.
  7. Responses are private.
  8. Counts of responses are shown only to the person.
- **Data:** `resurface_prefs`. New migration, number assigned at implementation.
- **API and events:** `POST /api/resurface/respond`.
- **UI:** three buttons.
- **Repo placement:** `apps/web/src/components/knowledge/ResurfaceCard.tsx`.
- **Dependencies:** KNW-550.
- **Acceptance:**
  - [ ] Later is 7 days.
  - [ ] Never again is undoable.
  - [ ] Private.
- **Test plan:** response tests.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our rules.
- **Baseline:** [x] every response rule in `POST /api/resurface/respond?workspaceId=` and `packages/db/src/repos/resurface.ts`: `later` hides the note for 7 days, `never` excludes it until undone, `undo` clears both, `open` records the visit, an excluded note is listed with its title for undo, and answers are stored per workspace and device. [ ] the three button card is not built. Rule 8 (counts shown only to the person) holds by construction: the table is device-local and the route answers only the owner session.
- **Arabic and RTL:** Buttons mirror.

### KNW-552 [ ] Scope and filters

- **Parent / sub-features:** parent KNW-550. Children .1 spaces, .2 tags, .3 types.
- **What it does:** A person limits what can resurface.
- **Rules and edge cases:**
  1. Include or exclude spaces.
  2. Include or exclude tags.
  3. Exclude daily notes by default.
  4. Exclude notes with a status of done.
  5. Filters apply before picks.
  6. An empty pool shows a message.
  7. Filters are per person.
  8. Private notes are included only for their owner.
- **Data:** none new.
- **API and events:** settings.
- **UI:** filters.
- **Repo placement:** `packages/core/src/knowledge/resurface-filter.ts`.
- **Dependencies:** KNW-550.
- **Acceptance:**
  - [ ] Daily excluded by default.
  - [ ] Empty pool message.
  - [ ] Private only to owner.
- **Test plan:** filter tests.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our rules.
- **Baseline:** [x] every filter rule in `packages/core/src/knowledge/resurface-filter.ts` (`resurfaceFilterReason`, `filterResurfaceCandidates`, `checkResurfaceFilters`, `parseStoredResurfaceFilters`, `isDoneStatus`): spaces and tags can be included or excluded, daily notes are out by default, notes whose status is done are out by default, filters run before the picks, an empty pool has its own message key, and a candidate only ever comes from what the caller already read for that person. [ ] the settings surface that stores a person's own filters is not built, so the defaults apply; `note_system_settings` is where they will live. [x] the card labels, the three responses, the excluded list title and the empty pool message are in the lane A4 catalog in both locales (packages/core/src/i18n/catalogs/lanes/a4-knowledge-links.ts), EN and AR.
- **Arabic and RTL:** Tag names keep direction.

### KNW-553 [ ] Reminders for resurfacing

- **Parent / sub-features:** parent KNW-550. Children .1 time, .2 channel, .3 quiet.
- **What it does:** An optional reminder.
- **Rules and edge cases:**
  1. Off by default.
  2. One reminder per day at a chosen time.
  3. Channels are in app and push.
  4. Quiet hours are respected.
  5. The reminder shows the count only, not titles.
  6. Skipped on days with zero picks.
  7. No streak is shown.
  8. Turning off removes queued reminders.
- **Data:** none.
- **API and events:** settings.
- **UI:** reminder settings.
- **Repo placement:** `packages/core/src/knowledge/resurface-remind.ts`.
- **Dependencies:** KNW-550.
- **Acceptance:**
  - [ ] No titles in push.
  - [ ] No streaks.
  - [ ] Queued removed on off.
- **Test plan:** reminder tests.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Time uses the user locale.

### KNW-554 [ ] Linking prompts

- **Parent / sub-features:** parent KNW-550. Children .1 suggest, .2 accept, .3 dismiss.
- **What it does:** A resurfaced note may suggest links.
- **Rules and edge cases:**
  1. Up to 3 link suggestions from notes edited in the last 7 days.
  2. Accept inserts a link in the resurfaced note under a Related heading.
  3. Dismiss hides that pair for 90 days.
  4. Suggestions never edit without a tap.
  5. Only readable notes are suggested.
  6. Accepted links are logged in history.
  7. Suggestions are labeled as suggestions.
  8. Turning off hides them.
- **Data:** none new.
- **API and events:** `POST /api/resurface/link`.
- **UI:** suggestion rows.
- **Repo placement:** `packages/core/src/knowledge/resurface-link.ts`.
- **Dependencies:** KNW-550.
- **Acceptance:**
  - [ ] No silent edits.
  - [ ] 90 day dismissal.
  - [ ] Labeled.
- **Test plan:** link tests.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Heading is translated.
