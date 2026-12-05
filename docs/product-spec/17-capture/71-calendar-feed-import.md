# 17.71 Calendar feed import

**Status:** reachable - `apps/web/src/lib/calendar-feeds.ts` exists and the import graph reaches it; `packages/core/tests/ics-parse.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the existing calendar parser, subscriptions and the capture mapping, grounded in `packages/core/src/ics.ts`, `packages/core/tests/ics-parse.test.ts`, `apps/web/src/lib/calendar-feeds.ts` and `apps/web/src/server/handlers/calendar/import/route.ts` (read). SPT-004 in 17.43 proposed a new parser file; this read shows a parser exists.

### ICL-001 Calendar feed parser behavior

- **Parent / sub-features:** ICL-000 calendar import. Children ICL-002, ICL-003.
- **What it does:** A calendar parser already exists; capture import of calendar files (SPT-004) reuses it and must not build a second one.
- **Rules and edge cases:**
  1. Verified in `parseCalendarFeed(text)` (`packages/core/src/ics.ts`): it is total, it never throws; junk gives empty lists; it reads VEVENT and VTODO; folded lines (a line starting with a space or tab continues the previous one, on CRLF and LF) are unfolded; quoted parameter values containing colons are handled; a nested component such as VALARM cannot leak its DESCRIPTION into the event.
  2. Verified event shape `{uid, title, description|null, start, end|null, allDay, status|null}`: all day events carry `YYYY-MM-DD` in `start` with `allDay: true` (end exclusive, as in RFC 5545); UTC times end with `Z`; times without a zone are naive ISO text; status is lowercased.
  3. Verified todo shape `{uid, title, description, status, due, priority 0..9}`; priority defaults to 0.
  4. Verified: text values are unescaped for `\n`, `\,`, `\;` and `\\`; an event missing UID or DTSTART is dropped and valid siblings are kept; a malformed timestamp drops only that property.
  5. Verified gap: the parser reads the time value but ignores the `TZID` parameter (`normalizeStamp(value, params)` only tests for VALUE=DATE), so `DTSTART;TZID=Africa/Cairo:20261201T090000` becomes the naive text `2026-12-01T09:00:00` with no zone; the zone is lost, and a feed in another zone shows at the wrong hour for the user. Fix (proposal): keep `tzid` on the event and convert with the platform time zone database (TZN rows).
  6. Verified: recurrence (RRULE) is not expanded; only the master event is imported and shown once (stated in the file comment).
  7. Rule: capture import maps an event to a dated item: `start` day becomes the due day; all day events stay all day; a cancelled status is skipped and counted.
  8. Rule: unsupported properties (RRULE, ATTENDEE, ATTACH, VTIMEZONE) are listed in the import result as names with counts, never silently dropped (SPT-004 rule).
- **Data:** Types `CalendarFeedEvent`, `CalendarFeedTodo`, `ParsedCalendarFeed` (verified); proposed `tzid?: string`, `rrule?: string`, `unsupported: {name, count}[]`.
- **API and events:** `parseCalendarFeed`, `parseCalendarResponseBody` (also extracts the VCALENDAR from a CalDAV multistatus body, handling XML escaped data), `extractVCalendarSegments`, `toICS` (exist).
- **UI:** Import result lists 'Imported 14 events, 2 todos. Skipped 1 cancelled. Not supported: repeats (3), attendees (14).'
- **Repo placement:** `parseCalendarFeed` in `packages/core/src/ics.ts` (existing, as placed). The unsupported-feature report already exists: `scanUnsupportedFeatures` and `buildFeedImportReport` in `packages/core/src/time-prefs/feeds.ts`, surfaced by the calendar-feeds refresh route. Not built: zone keeping (the `TZID` is read and dropped), the RRULE text on the event, and the cancelled count.
- **Dependencies:** SPT-004, TZN-001
- **Acceptance:**
  - [ ] A feed with TZID Africa/Cairo at 09:00 keeps 09:00 Cairo after the fix.
  - [ ] An all day event keeps its day.
  - [ ] An event with RRULE imports once and the result lists repeats.
  - [ ] A cancelled event is skipped and counted.
  - [ ] A junk file gives zero items and no crash.
- **Test plan:** Existing tests in `packages/core/tests/ics-parse.test.ts` (16, read): 'parses a minimal all-day event (VALUE=DATE)', 'parses timed UTC events (Z) and floating local times', 'unfolds folded lines on CRLF and LF', 'the writer's folds round-trip losslessly through the parser', 'skips VALARM sub-components', 'unescapes TEXT and lowercases STATUS', 'handles quoted parameter values containing colons', 'parses summary, status, due, priority, description', 'defaults priority to 0 and accepts all-day dues', 'mixes events and todos in one calendar', 'never throws on junk', 'drops malformed events but keeps valid siblings', 'ignores malformed timestamps instead of rejecting the event', 'extracts the embedded VCALENDAR from a multistatus body', 'handles XML-escaped calendar-data bodies', 'a plain iCal document parses through the same entry point'. New: `tzid_cairo_kept` (expected fail today), `tzid_new_york_to_cairo_hour`, `rrule_listed_unsupported`, `cancelled_skipped_counted`, `unsupported_names_counted`.
- **Sources:** `packages/core/src/ics.ts`, `packages/core/tests/ics-parse.test.ts`, `apps/web/src/lib/calendar-feeds.ts` and `apps/web/src/server/handlers/calendar/import/route.ts` (read).
- **Baseline:** `[x]` the parser, writer and 16 tests exist (verified). Zone keeping, RRULE listing and the unsupported report are `[ ]`.
- **Arabic and RTL:** Event titles in Arabic keep their direction; dates show in the user's calendar setting.

### ICL-002 Subscriptions and the fetch route

- **Parent / sub-features:** ICL-001.
- **What it does:** Calendar subscriptions are a device local list with a safe server fetch; the limits matter for any capture feature that reads URLs.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/lib/calendar-feeds.ts`: each subscription is `{id (1 to 64), name (1 to 80), url (https, up to 2048), kind 'ical'|'caldav' (default ical), color (indigo, teal, amber, rose, lime; default indigo), visible (default true), lastImportedAt?}`; the list is in `localStorage` key `lh-calendar-subscriptions` and the last snapshot in `lh-calendar-feed-cache`; both are validated on every read and a corrupt record reads as empty.
  2. Verified: the snapshot cache holds at most 1000 events and 1000 todos per subscription (zod max), with `fetchedAt`, so the planner can render offline between refreshes.
  3. Verified: subscriptions are device local on purpose (the file says a table would need a lead schema change), so they do not sync between devices; the id is `sub-<base36 time>-<random>`.
  4. Verified in `/api/calendar/import`: the URL must be https (the schema `startsWith('https://')`, max 2048); the server fetch is bounded: 10485760 bytes, 15000 ms timeout; blocked hosts (private, loopback, link local) give 400; too large gives 413 'The calendar feed is too large to import'; unreachable gives 502 'The calendar feed could not be reached'.
  5. Gap: a feed over 1000 events is silently cut by the cache limit; the planner must say 'Showing the first 1000 of N' (proposal).
  6. Gap: no refresh interval is defined in these files; proposal: manual refresh plus at most once per hour per feed on open, never in the background.
  7. Rule: a feed URL may carry a secret token; it is shown masked in lists (first 20 characters then dots) and never written to logs or events.
  8. Rule: removing a subscription also removes its cached snapshot.
- **Data:** localStorage keys above; subscription and cache records as listed.
- **API and events:** POST `/api/calendar/import {url, kind}` (exists); `loadSubscriptions`, `saveSubscriptions`, `addSubscription`, `loadFeedCache`, `putFeedCache` (exist).
- **UI:** Subscription list with color dot, visibility toggle, last imported time, Refresh, Remove; masked URL.
- **Repo placement:** apps/web/src/lib/calendar-feeds.ts, apps/web/src/server/handlers/calendar/import/route.ts (exist)
- **Dependencies:** ICL-001
- **Acceptance:**
  - [ ] An http URL is refused by the schema.
  - [ ] A feed of 10485761 bytes gives 413.
  - [ ] A loopback URL gives 400.
  - [ ] A corrupt stored list loads as empty.
  - [ ] A 1200 event feed shows the cut notice.
  - [ ] Removing a subscription removes its cache.
- **Test plan:** Tests (new, `apps/web/src/lib/calendar-feeds.test.ts` and route tests): `http_url_refused`, `feed_10mb_plus_1_413`, `loopback_blocked_400`, `unreachable_502_text`, `corrupt_list_loads_empty`, `cache_cut_at_1000_notice`, `remove_clears_cache`, `url_masked_in_list`, `url_not_in_logs`.
- **Sources:** `packages/core/src/ics.ts`, `packages/core/tests/ics-parse.test.ts`, `apps/web/src/lib/calendar-feeds.ts` and `apps/web/src/server/handlers/calendar/import/route.ts` (read).
- **Baseline:** `[x]` the local store and the bounded fetch route exist (verified); the cut notice, refresh rule and URL masking are `[ ]`.
- **Arabic and RTL:** List and notices exist in Arabic.

### ICL-003 From calendar events to captured items

- **Parent / sub-features:** ICL-001, ICL-002, SPT-004.
- **What it does:** How one imported event becomes something in the capture inbox without duplicates.
- **Rules and edge cases:**
  1. Rule: the dedupe key is the feed `uid` plus the subscription id (verified: the schema comment says the feed UID is stable across refreshes and is the dedupe key); a refresh updates the item when title or start changed and never makes a second one.
  2. Rule: an event becomes an inbox item of kind 'dated' with `due` set to the start day (or the start instant); a todo becomes a task with its `due` and priority mapped: 1 to 4 high, 5 medium, 6 to 9 low, 0 none (RFC 5545 meaning, verified in the schema comment).
  3. Rule: an event removed from the feed is marked 'no longer in feed' and kept for 30 days before removal; the user's own edits to the item win over the feed on refresh for title and notes.
  4. Rule: all day events in a multi day span show the last day as the day before the exclusive end (verified end rule).
  5. Rule: events whose start is more than 366 days in the past are skipped on first import and counted (proposal).
  6. Rule: the import never links an account: it stores the URL the user pasted and nothing else (SPT-004 rule).
  7. Rule: 100 events import in under 2 seconds on the reference phone (proposal).
- **Data:** Item mapping `{feedUid, subscriptionId, title, due, allDay, status, userEdited}` (proposal).
- **API and events:** Events `calendar.imported {created, updated, skipped, unsupported}` with no titles.
- **UI:** Result line with counts; a 'from calendar' label on items.
- **Repo placement:** packages/core/src/ics.ts (exists), capture mapping (new)
- **Dependencies:** ICL-001, ICL-002, SPT-004
- **Acceptance:**
  - [ ] Refreshing a feed twice creates no duplicates.
  - [ ] A changed title updates the item unless the user edited it.
  - [ ] A removed event is flagged and removed after 30 days.
  - [ ] Todo priority 3 maps to high.
  - [ ] A 3 day all day event ends on the third day.
  - [ ] The event has no titles.
- **Test plan:** Tests (new): `refresh_twice_no_duplicates`, `changed_title_updates_unedited`, `user_edit_wins`, `removed_event_flagged_30_days` (fake clock), `todo_priority_map_0_1_5_9`, `all_day_exclusive_end`, `old_events_skipped_counted`, `event_has_no_titles`, `import_100_events_under_2s`.
- **Sources:** `packages/core/src/ics.ts`, `packages/core/tests/ics-parse.test.ts`, `apps/web/src/lib/calendar-feeds.ts` and `apps/web/src/server/handlers/calendar/import/route.ts` (read) and our design.
- **Baseline:** `[ ]` no mapping from feed events to capture items exists; the feed uid and shapes it relies on exist (verified).
- **Arabic and RTL:** Labels exist in Arabic.
