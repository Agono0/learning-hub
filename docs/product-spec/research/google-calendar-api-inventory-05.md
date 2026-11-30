> EVIDENCE: Google Calendar API, docs only. Correction copy that replaces all earlier planning copies, no added credit. Broad closed-source and no-repository claims removed, license unknown where not established.

# Chunk 05 — Google Calendar API: recurrence, instances, time zones, reminders, sync

Research lane: learning-hub planning/scheduling (peer-requested, relayed by main).
Product surface: Google Calendar API v3, developers.google.com/workspace/calendar/api.
Retrieval date: **2026-11-29** (Africa/Cairo).
Status: documentation research only. No API key, no project, no request made, nothing tested.

**Candidate, unverified against the peer's earlier chunks.** This is the implementation-facing half of Google Calendar; chunk 04 is the product half.

## License check (done first)

License: **unknown**. No license text was observed in this run and I did not fetch any terms page for this chunk, so I assert nothing about the terms. Source availability: **not verified**. The API reference is documentation; using it means writing our own client against the documented contract.

## Coverage by type (13-type matrix, chunk 05)

| Type                      | Covered here?   | Where                                                                |
| ------------------------- | --------------- | -------------------------------------------------------------------- |
| 1 admin/billing           | no              | quota/billing not read [U]                                           |
| 2 accessibility           | no              | n/a for an API                                                       |
| 3 offline                 | yes, indirectly | §7 (sync tokens, cancelled events, local copies)                     |
| 4 security/privacy        | partial         | §6 (visibility, transparency, private vs shared extended properties) |
| 5 integrations            | yes             | §1 to §7                                                             |
| 6 analytics               | no              | none                                                                 |
| 7 gamification            | no              | none                                                                 |
| 8 social/collaboration    | partial         | §5 (attendees, organizer, guestsCanInviteOthers)                     |
| 9 content authoring       | yes             | §2, §3, §4 (event resource fields)                                   |
| 10 moderation             | n/a             | none                                                                 |
| 11 support                | no              | none                                                                 |
| 12 onboarding             | no              | none                                                                 |
| 13 product bilingual/i18n | partial         | §8 (all-day events and timeZone; no i18n API)                        |

## Sources (per-file `wc -l`; 1,145 lines of fetched source text, not researched lines)

| File | Page                              | URL                                                                              | Lines |
| ---- | --------------------------------- | -------------------------------------------------------------------------------- | ----- |
| a01  | Recurring events (guide)          | https://developers.google.com/workspace/calendar/api/guides/recurringevents      | 332   |
| a02  | Calendars and events (concepts)   | https://developers.google.com/workspace/calendar/api/concepts/events-calendars   | 185   |
| a03  | Event types                       | https://developers.google.com/workspace/calendar/api/guides/event-types          | 139   |
| a04  | Freebusy: query (page body empty) | https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query | 124   |
| a05  | Events resource                   | https://developers.google.com/workspace/calendar/api/v3/reference/events         | 365   |

---

## 1. Core object model

- A **calendar** is identified by an ID that is an email address, and carries a summary, default time zone and location. `primary` is a keyword for the authenticated user's primary calendar.
- An **event** has a unique ID plus start/end, summary, description, location, status, reminders and attachments.
- **Timed events** use `start.dateTime` / `end.dateTime`; **all-day events** use `start.date` / `end.date` (`yyyy-mm-dd`), and "the timezone field has no significance for all-day events". An all-day event's end date is exclusive in the usual iCalendar sense (not restated on this page [U]).
- `start.dateTime` requires an RFC3339 offset **unless** `timeZone` is explicitly set.
- **`start.timeZone` is required for recurring events and "specifies the time zone in which the recurrence is expanded."** For single events it is optional and only labels a custom zone. This one sentence is the whole time-zone contract for recurrence, and it is the sentence to copy into our design.

## 2. Creating a recurring event

Set `recurrence` to a list of **RRULE, EXRULE, RDATE and EXDATE** lines as specified in RFC5545. Stated restrictions:

- **DTSTART and DTEND are not allowed in `recurrence`**; start and end come from the `start` and `end` fields.
- `recurrence` is **omitted for single events and for instances** of a recurring event.
- The `start` of a recurring event is the start of its **first instance**.
- The documented example: `"RRULE:FREQ=WEEKLY;UNTIL=20110701T170000Z"` with `start.timeZone: "America/Los_Angeles"`.

Note the tension visible in that example: `UNTIL` is given in UTC (`Z`) while the expansion zone is local. The page does not discuss how UNTIL is interpreted across a DST change [U]. That is exactly the class of bug worth testing in our implementation.

The full RRULE grammar (BYSETPOS, WKST, BYDAY with ordinal prefixes, COUNT vs UNTIL precedence) is RFC5545, which I did not fetch; only the two rules this page shows are verified here: `FREQ=WEEKLY;UNTIL=<utc>` and, for leap-day birthdays, `FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1`.

## 3. Instances and exceptions (the part most implementations get wrong)

- `events.list` **by default returns single events, recurring events, and exceptions**; ordinary instances are not returned.
- With `singleEvents=true`, **all individual instances appear and the parent recurring events do not**.
- A user with free/busy permission querying `events.list` gets behaviour **as if `singleEvents` were true**.
- Instances are like single events except they have **no `recurrence` field**.
- Two instance-only fields:
  - **`recurringEventId`**: the parent series ID.
  - **`originalStartTime`**: "the time this instance starts according to the recurrence data in the parent recurring event. This can be different from the actual `start` time if the instance was rescheduled. It **uniquely identifies the instance** within the recurring event series even if the instance was moved." Immutable.
- To modify one instance you first retrieve it, then PUT the full updated instance to `.../events/instanceId`. Cancelling an instance is a PUT with `"status": "cancelled"`.
- **Explicit warning in the docs:** do not modify instances individually when you mean to change the whole series or "this and following". Doing so "creates lots of exceptions that clutter the calendar, slowing down access and sending a high number of change notifications to users." The supported path for "this and following" is to update the parent and then re-add exceptions; the page does not spell that algorithm out [U].

## 4. Event resource fields that matter for a planner

| Field                                              | Stated behaviour                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`                                           | `confirmed` (default), `tentative`, `cancelled`. `list` returns cancelled events **only** on incremental sync (`syncToken`/`updatedMin`) or with `showDeleted=true`; `get` always returns them.                                                                                                             |
| cancelled exceptions                               | A cancelled instance of a live series means "do not show this instance". Clients **must store these for the lifetime of the parent series**. Only `id`, `recurringEventId`, `originalStartTime` are guaranteed. All other cancelled events are deletions: remove the local copy, they disappear eventually. |
| `transparency`                                     | `opaque` (blocks time, = Busy, the default) or `transparent` (does not block, = Available).                                                                                                                                                                                                                 |
| `visibility`                                       | `default`, `public`, `private`, `confidential`. **Changing visibility on one instance of a series can affect all instances**: a more restrictive setting propagates to the whole series; a less restrictive one is **ignored** and you must update the parent to loosen it.                                 |
| `reminders.overrides[]`                            | Max **5** overrides. `minutes` between **0 and 40320** (4 weeks). `method` is `email` or `popup`. `useDefault` decides whether calendar defaults apply.                                                                                                                                                     |
| `updated`                                          | Changing reminders does **not** change `updated`. (Consequence: a reminder edit is invisible to sync heuristics that watch `updated`.)                                                                                                                                                                      |
| `locked`                                           | Read-only flag: a locked copy cannot have summary, description, location, start, end or recurrence changed.                                                                                                                                                                                                 |
| `eventType`                                        | `default`, `birthday`, `focusTime`, `fromGmail`, `outOfOffice`, `workingLocation`. **Cannot be modified after creation.**                                                                                                                                                                                   |
| `privateCopy`                                      | If true, event propagation is disabled. Not the same as private properties. Immutable.                                                                                                                                                                                                                      |
| `extendedProperties.private` / `.shared`           | Private to this copy, or shared between copies on attendees' calendars.                                                                                                                                                                                                                                     |
| `guestsCanInviteOthers`, `guestsCanSeeOtherGuests` | Guest permission flags on the event.                                                                                                                                                                                                                                                                        |

## 5. Event types with hard creation rules

- **Birthday:** all-day, annual. Creation requires `eventType: "birthday"`, an all-day span of **exactly one day**, `visibility: "private"`, `transparency: "transparent"`, and `recurrence: ["RRULE:FREQ=YEARLY"]`. **Leap-day birthdays must use `RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1`.** It may carry `colorId`, `summary`, `reminders`, `birthdayProperties`, and nothing else. Import downgrades a birthday to `default`.
- **fromGmail:** cannot be created via `insert`; only certain fields are updatable.
- **focusTime / outOfOffice / workingLocation:** "only available on primary calendars, and to some Google Calendar users". Out-of-office carries `autoDeclineMode` (`declineNone`, `declineAllConflictingInvitations`, `declineOnlyNewConflictingInvitations`) and `declineMessage`, which is the API face of the product behaviour in chunk 04 §5 and §7.

## 6. What this means for correctness

Three rules combine into a non-obvious requirement set:

1. `start.timeZone` on the parent controls expansion, so a series is stored as local wall-clock time in a named zone, not as a fixed UTC cadence.
2. `originalStartTime` is the stable identity of an instance, so any local mirror must key instances on `(recurringEventId, originalStartTime)`, never on the instance's own `id` alone or on its current start.
3. Cancelled exceptions must persist for the series' lifetime, so a local cache that deletes cancelled rows will resurrect deleted instances on the next full sync.

## 7. Sync model (as documented)

- Incremental sync uses `syncToken` (or `updatedMin`), and cancelled events only show up in incremental results, which is why deletions are detectable there and not in a plain list.
- `showDeleted=true` forces cancelled events into a list response.
- A deleted event is guaranteed to carry only `id`; a cancelled exception carries `id`, `recurringEventId`, `originalStartTime`. Code that reads `summary` off a cancelled event will hit empty fields.
- The organizer's calendar keeps details on cancelled events so they can be restored; attendees who removed an event keep details too, but incremental sync with `showDeleted=false` will not return them.

## 8. Time zones and all-day events

- Timed events: RFC3339 with offset, or a `timeZone` IANA name (example given: `Europe/Zurich`).
- All-day events: date only; `timeZone` is explicitly meaningless there.
- Recurrence expansion zone: the parent's `start.timeZone`.
- No i18n or locale API exists; formatting is the client's job. Nothing here addresses RTL, Hijri or locale-specific date formatting [U].

## 9. Gaps

1. Freebusy reference page returned an empty body, so the freebusy request/response schema is not documented here [U].
2. The API pages do not state the **730-occurrence cap** that the Calendar UI documents (chunk 04 §3). Whether the API enforces the same cap, and what error it returns past it, is unknown [U].
3. Quotas, rate limits and billing were not read [U].
4. DST behaviour for `UNTIL` in UTC against a local expansion zone is not discussed [U].
5. The documented "this and following" update algorithm is not spelled out [U].
6. RFC5545 itself was not fetched; only the two RRULE forms Google shows are verified here.

---

## Proposed place in our app (design only, nothing built)

**Data model (proposed, and this is where chunk 05 earns its place)**

- `recur_series(id, dtstart_local, tz_id, rrule, exrule, rdate, exdate, until_utc)` — `tz_id` is mandatory and is the expansion zone, mirroring `start.timeZone`. Storing a UTC cadence plus a zone is the mistake this design avoids.
- `recur_instance(id, series_id, original_start_local, original_start_tz, current_start_utc, current_end_utc, status, moved BOOLEAN)` — identity is `(series_id, original_start_local, original_start_tz)`, never the row id and never the current start.
- `recur_exception(series_id, original_start_local, kind, payload_json)` for cancelled or edited instances, with a **lifetime equal to the parent series**, so cancellations cannot be resurrected by a rebuild.
- `event_reminder(event_id, method, minutes)` with a check constraint `minutes BETWEEN 0 AND 40320` and a cap of 5 rows per event, both taken from the API's stated limits.
- `block.blocks_time` maps to `transparency` (`opaque`/`transparent`), and `block.visibility` maps to `default|public|private`, with the propagation rule enforced: a more restrictive per-instance change propagates to the series, a less restrictive one is rejected unless applied to the parent.

**API**

- `GET /plan/instances?from=&to=&expand=true` returns expanded instances and no parents; `expand=false` returns parents and exceptions only. That mirrors `singleEvents` and makes the two views explicit instead of accidental.
- `PATCH /plan/series/:id` for the parent; `PATCH /plan/instance/:id` accepts only status, times, and a per-instance title; any other field returns 422 with a pointer to the series endpoint.
- `POST /plan/series/:id/cancel-instance` writes a cancelled exception rather than deleting a row.
- `GET /plan/sync?since=` returns changes plus a cursor, and always includes cancellations.

**Acceptance criteria (unexecuted)**

- [ ] A weekly series at 09:00 `Africa/Cairo` produces 09:00 local instances across a DST change (Egypt observes DST), and the stored UTC offsets differ between the two instances.
- [ ] `UNTIL` given in UTC stops the series at the correct local occurrence across a DST boundary (this is the case Google's docs leave undefined, so we define it: UNTIL is compared in UTC against the instance's UTC start).
- [ ] Moving one instance leaves `original_start_local` unchanged and sets `moved = true`; the instance is still findable by its original identity after the move.
- [ ] A cancelled instance survives a full rebuild of the series and never reappears.
- [ ] `expand=true` returns no parent rows; `expand=false` returns no ordinary instances.
- [ ] Setting a reminder at 40,320 minutes is accepted; 40,321 is rejected; a sixth override is rejected.
- [ ] Changing reminders does not touch the event's `updated_at` (mirroring Google's stated behaviour, and a deliberate choice we make explicit).
- [ ] A leap-day yearly routine recurs on Feb 28 in non-leap years only if the rule says `BYMONTHDAY=-1`; the default yearly rule skips the year, and the UI says which behaviour is in effect.
- [ ] Per-instance visibility can only tighten; loosening is rejected with a message pointing to the series.

**What I would not copy:** the instance-editing PUT model. Requiring a client to fetch a whole instance and PUT it back to cancel one occurrence is exactly the pattern that generates exception sprawl, which Google's own docs warn about.
