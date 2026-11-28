> EVIDENCE: Google Calendar, docs only. Correction copy that replaces all earlier planning copies, no added credit. Broad closed-source and no-repository claims removed, license unknown where not established.

# Chunk 04 — Google Calendar: product mechanics (focus time, working hours, booking pages, recurrence, offline, accessibility)

Research lane: learning-hub planning/scheduling (peer-requested, relayed by main).
Product: Google Calendar, calendar.google.com (consumer and Workspace).
Retrieval date for every source: **2026-11-29** (Africa/Cairo).
Status: documentation research only. No account, no install, no purchase, no UI opened, nothing tested.

**Candidate, unverified against the peer's earlier chunks** covering Notion Calendar and Google Calendar. No new/distinct claims.

## License check (done first)

License: **unknown**. No license text was observed in this run and I did not fetch any terms page for this chunk, so I assert nothing about the terms. Source availability: **not verified**. The programmatic surface referenced here is the Calendar API v3, documented at developers.google.com. Everything below is from Google's own help center.

## Coverage by type (13-type matrix, chunk 04)

| Type                      | Covered here? | Where                                                                           |
| ------------------------- | ------------- | ------------------------------------------------------------------------------- |
| 1 admin/billing           | partial       | §8 (Workspace plan gating for booking pages)                                    |
| 2 accessibility           | **yes**       | §11 (screen reader support, the only real accessibility doc in this lane)       |
| 3 offline                 | **yes**       | §10 (offline mode and its exact limits)                                         |
| 4 security/privacy        | light         | §2 (visibility, free/busy), §8 (email verification, payments)                   |
| 5 integrations            | light         | §2, §8 (conferencing, add-ons, Stripe)                                          |
| 6 analytics               | no            | nothing in these pages (Calendar has "Time insights" but I did not read it) [U] |
| 7 gamification            | no            | none                                                                            |
| 8 social/collaboration    | yes           | §2, §6, §7, §8, §9                                                              |
| 9 content authoring       | partial       | §2, §4 (event and task fields)                                                  |
| 10 moderation             | n/a           | none                                                                            |
| 11 support                | light         | help center only                                                                |
| 12 onboarding             | light         | §1                                                                              |
| 13 product bilingual/i18n | yes           | §12 (language + region, alternate calendars)                                    |

## Sources (per-file `wc -l` of the fetched page text; 2,034 lines, fetched source text, not researched lines)

| File | Page                                                                   | URL                                                      | Lines |
| ---- | ---------------------------------------------------------------------- | -------------------------------------------------------- | ----- |
| a01  | Use focus time                                                         | https://support.google.com/calendar/answer/11190973      | 172   |
| a02  | Set your working hours (Android page; desktop-only instruction inside) | https://support.google.com/calendar/answer/7638168       | 46    |
| a03  | Create an appointment schedule                                         | https://support.google.com/calendar/answer/10729749      | 74    |
| a04  | Update your availability for appointments (page body empty)            | https://support.google.com/calendar/answer/11423292      | 74    |
| a05  | Share your appointment schedule                                        | https://support.google.com/calendar/answer/10733297      | 71    |
| b01  | Set your working hours (retry, same Android page)                      | https://support.google.com/calendar/answer/7638168?hl=en | 46    |
| b02  | (fetch failed: CRAWL_NOT_FOUND)                                        | https://support.google.com/calendar/answer/3718891       | 2     |
| b03  | Compare premium features for appointment schedules                     | https://support.google.com/calendar/answer/16287038      | 26    |
| c01  | Add or remove alternate calendars                                      | https://support.google.com/calendar/answer/13748650      | 44    |
| c02  | Change your language setting                                           | https://support.google.com/calendar/answer/50640         | 15    |
| c03  | Create a recurring event                                               | https://support.google.com/calendar/answer/37115         | 41    |
| c04  | Use Google Calendar with a screen reader                               | https://support.google.com/calendar/answer/6101541       | 626   |
| c05  | Manage repeating tasks in Google Tasks & Calendar                      | https://support.google.com/calendar/answer/12132599      | 93    |
| d01  | Change Google Calendar settings                                        | https://support.google.com/calendar/answer/6084644       | 33    |
| d02  | (screen reader page, second fetch)                                     | https://support.google.com/calendar/answer/6101541       | 625   |
| e01  | Change your language on the web (Google Account)                       | https://support.google.com/accounts/answer/32047         | 46    |

---

## 1. Scope of the product

Google Calendar is a calendar with a task list (Google Tasks) and a booking-page feature (appointment schedules) bolted on. It has **no auto-scheduler**: nothing places work for you. Everything below is manual placement plus rules that other systems read (working hours, free/busy, appointment availability).

## 2. The event model — T9

Fields available when creating an event: title, date and time (or all-day), repeat, guests and rooms, conferencing, location, description, attachments, calendar, visibility (`Default`, `Public`, `Private`), availability (`Busy` or `Free`), color, notifications, and event type (`Event`, `Task`, `Out of office`, `Focus time`, `Appointment schedule`).

Rules worth noting:

- Visibility default is per calendar (`Default visibility` setting) and can be overridden per event.
- `Free` events still occupy the grid but do not block availability; `Busy` is the default.
- Rooms: a room can be added as a resource; if it becomes unavailable, the organizer sees a warning next to the event name (stated on the Notion Calendar page, same behaviour observed for Google).
- Notifications are per event, with multiple reminders and custom timing.

## 3. Recurrence in the UI — core

- "Does not repeat" dropdown holds the frequency and the end condition.
- **Hard limit: "Repeating events in Google Calendar have a limit of 730 occurrences."** That is the single most concrete number in this chunk, and it applies to events, not to tasks.
- Editing a series offers three scopes: **This event**, **This and following events**, **All events**. "This and following events" only appears from the second occurrence onward.
- Past occurrences are never changed by "This and following".

## 4. Tasks in Calendar — T9

- A task can be created straight from the grid (create > Task) and can repeat (Daily, Weekly, Monthly, Annually, or Custom with an end date).
- Limits stated: only a limited number of upcoming recurring tasks appear on the grid at once (new ones appear as time passes); **shared tasks and subtasks cannot repeat**; **a recurring task cannot be moved to another task list**; **stopping a series from repeating is permanent** (a new series must be created).
- Editing scope for tasks is only `This task` or `All tasks` (no "this and following").
- Deleting a single task out of a repeating series is only possible in Google Calendar, not in Tasks.

## 5. Focus time — core

This is Google's time-blocking primitive, and its constraints are specific:

- **Work or school account required** (Workspace Nonprofits, Education, Enterprise Standard/Plus, Business Standard/Plus).
- **Can only be created from Day and Week views**, and "the events must have a specific start and end time" (no all-day focus time).
- Options per event: **Automatically decline meetings** (default: declines new and existing; can be set to "Only new meeting invitations"), and **Do not disturb** (mutes Chat notifications).
- Chat muting only works if the block is **less than 24 hours** and the organization has Chat turned on.
- Visual identity: a headphones icon; color choice is saved for future focus events.
- Focus time can repeat (the repeat control is available on the event).

## 6. Working hours and working location — core

- Work or school account required, and an admin can disable it for the organization.
- **"Working hours can only be set as a recurring weekly schedule."** Temporary exceptions are explicitly not supported: the documented workaround is to change the regular hours and revert them later.
- Start time must be before end time.
- **"If you travel, set a working location, or change your time zone, your working hours automatically adjust to the local time in your working location."** This is the cleanest statement of intent in any product I have read: working hours are stored as wall-clock hours in the user's current zone, not as fixed UTC instants.
- Setting them requires a desktop browser ("open calendar.google.com from a web browser on your computer"); the Android page only documents out-of-office.
- Working location is a separate, eligibility-gated feature that tells collaborators the user's local time zone.

## 7. Out of office — core

- Created from the mobile app or web; all-day by default, with a partial-day option; can repeat.
- Decline settings and a custom decline message are set on the event.
- **Gmail status:** if the user shows OOO and the sender has access to the calendar, the OOO status is included in the reply. Requirement: "The 'Out of office' event must last the entire day or extend past your regular working hours."

## 8. Appointment schedules (booking pages) — T8

The fullest booking implementation in this lane. Setup splits into schedule settings and booking-page settings.

**Schedule settings:**

- Title (visible to anyone with the link, and shown on the owner's calendar for the schedule and bookings).
- Duration, with a **Custom** option.
- **General availability** per day, with: mark a slot `Unavailable all day`, `Add another period to this day` (multiple windows per day), and `Copy time to all`.
- **Scheduling window:** the maximum time in advance someone can book, and the **minimum lead time**. "By default, there is a 4-hour minimum lead time" — which is why a freshly created page often shows no availability today.
- **Adjusted availability** for specific dates (holidays).
- **Booked appointment settings:** buffer time between appointments, maximum bookings per day, guest permissions (may guests invite others).
- **Calendars:** primary or secondary calendar, plus `Check calendars for availability`; **resource calendars are not allowed**.
- **Co-hosts:** names, emails, or Google Groups; groups/users outside the domain cannot be added; **co-host availability is not checked by default**.

**Booking page settings:**

- Photo and name come from the Google Account profile; secondary-calendar booking pages show no photo.
- Location and conferencing: Google Meet, in-person, phone call, or "None / to be specified later" (the documented route for a third-party conferencing service, added by editing the booked event).
- Description is shown in three places: booking page, confirmation emails, event descriptions.
- Booking form: First name, Last name, Email are required; more fields can be added; **Require email verification** sends a code to people not signed in to a Google Account, to reduce spam bookings.
- Payments: connect a Stripe account to request payment (eligibility-gated).
- Confirmations and reminders: **up to 5 reminders**, and **the reminder text cannot be edited**.

**Sharing:** booking pages are **always public** ("Anyone with the link can view your booking page, profile photo, account name"); copy link, a website button, or an inline embed; the embed targets are documented per site (Google Sites, Shopify, Squarespace, Unbounce, Weebly, Wix, WordPress.com, WordPress.org).

**Plan gating (stated):** a personal account or Workspace Business Starter can create **a single** booking page; more than one schedule, payments, email verification, secondary-calendar schedules, and up to 20 co-hosts require an eligible paid plan. Workspace Frontline, Essentials, and older plans **cannot create appointment schedules at all**.

## 9. Time zones and world clock — core

- Settings > Time zone sets the main zone and allows **a second time zone** shown alongside.
- **World clock** shows the time in other locations on the grid.
- Language and region is a combined setting that also controls how dates and times look.

## 10. Offline — T3

Stated plainly in the settings table: "When you're offline, you can use your main calendar. But, you can't use other calendars or tasks."

That is the whole documented behaviour: the primary calendar is readable offline, secondary calendars and Tasks are not, and nothing is said about creating or editing events offline, or about conflict resolution on reconnect [U].

## 11. Accessibility — T2

The only real accessibility documentation in this lane. From the screen reader guide:

- Google recommends running Calendar as a **web application** rather than a webpage.
- Recommended browser: **Chrome**. Recommended screen readers: **NVDA or JAWS on Windows, ChromeVox on ChromeOS, VoiceOver on macOS**.
- Per-reader setup: JAWS `JAWS + z` to switch off the virtual cursor; NVDA `NVDA + Space` to switch to focus mode; ChromeVox turn sticky mode off (Search key twice); VoiceOver turn QuickNav off.
- Documented task coverage: navigate the events area, create and manage events, search, respond to invitations, join a video meeting, set availability and out-of-office, open settings, share the calendar, manage multiple calendars.
- Keyboard shortcuts are the navigation backbone (`c` create, `/` search, `t` today, `?` list).

## 12. Product bilingual / i18n mechanics — T13

- **Language:** Settings > Language in Calendar, a per-user dropdown ("You can choose which language you want to use with Google Calendar"). Google's account-level page states "Google services are available in all Google languages" and lets a user list **multiple preferred languages** with an ordering, plus a setting to stop Google from auto-adding languages it thinks the user knows.
- **The pages I read do not enumerate the language list**, so I cannot confirm from an observed source that Arabic UI is offered for Calendar [U]. What I can state: the mechanism is per-account, multi-language, with automatic language detection from usage.
- **Language and region** is a combined Calendar setting controlling the language, "where you live", and date/time formatting.
- **Alternate calendars** (View options > Alternate calendars) add a second calendar system to the grid: the help page names **lunar** ("based on the Moon's phases"), **solar** ("based on the Sun's annual cycles"), **Moon phases**, and **sports** calendars. It does **not** name which lunar calendars are offered, so **Hijri is not confirmed by an observed source** [U]; the mechanism is a single dropdown with `None` to remove.
- **RTL:** no layout mirroring, bidi, or direction control is documented anywhere in the Calendar help pages I read [U]. There is no per-block direction control comparable to Notion's.
- Translation memory, glossaries and the localization pipeline are not published [U].

## 13. Gaps

1. Whether Arabic is an available Calendar UI language, and whether the UI mirrors RTL: not established from an observed source [U].
2. Hijri as an alternate calendar: not confirmed [U].
3. Offline event creation/editing and reconnect conflict behaviour: not documented [U].
4. Time-insights / analytics: not read [U].
5. The "Update your availability for appointments" page returned an empty body, so adjusted-availability details rest on the create-schedule page only.
6. One URL (`answer/3718891`) failed to fetch (CRAWL_NOT_FOUND); no content was used from it.
7. DST behaviour for recurring events is not covered here; it belongs to the API chunk.

---

## Proposed place in our app (design only, nothing built)

**Screens**

1. `Plan > Day/Week` gets a **Focus block** primitive with the three Google properties that matter: it must have a start and end (no all-day focus), it is created only from day/week views, and it can be marked "protect from interruptions" so that any incoming shared-room invite during it is auto-declined with a message. We already have a focus-lock mechanic in the app; this connects it to the calendar.
2. `Plan > Availability` (when shared rooms grow scheduling): per-day availability with multiple windows, a lead-time floor and an advance ceiling, adjusted availability for specific dates, buffer between bookings, and a daily booking cap. Google's defaults are a good starting point (4-hour minimum lead).
3. `Plan > Settings > Working hours`: weekly recurring only, stored as wall-clock hours that re-base to the user's current zone, with an explicit note in the UI that temporary changes are manual.
4. `Plan > Today` shows a **secondary time zone** and an optional world clock row, for study partners abroad.

**Data model (proposed)**

- `working_hours(user_id, weekday, start_min, end_min, tz_id)` — wall-clock, re-based on zone change; no exception rows, matching Google's stated limitation but recorded as a deliberate simplification.
- `focus_block(block_id, protect BOOLEAN, decline_mode TEXT)` with `decline_mode` in (`new_and_existing`, `new_only`).
- `availability_schedule(id, title, duration_min, calendar_id, lead_min DEFAULT 240, advance_days, buffer_min, max_per_day, require_email_verification)`
- `availability_window(schedule_id, weekday, start_min, end_min)` and `availability_exception(schedule_id, date, kind)`.
- `booking(id, schedule_id, start_utc, end_utc, guest_email, verified BOOLEAN, status)`.
- `recur_limit`: enforce a hard 730-occurrence ceiling on any generated series, stored as a real cap rather than a silent truncation.

**API**

- `POST /plan/focus-block` rejects all-day and rejects creation outside day/week contexts (returning a reason, not a silent failure).
- `GET /availability/:schedule` returns only open windows after applying lead time, advance ceiling, buffers, existing bookings, and the daily cap.
- `POST /availability/:schedule/book` verifies the email when `require_email_verification` is on.
- `GET /plan/working-hours` returns wall-clock windows plus the zone they are interpreted in.

**Acceptance criteria (unexecuted)**

- [ ] A focus block cannot be created without both a start and an end time; the request returns `reason: "needs_start_and_end"`.
- [ ] With `protect = true`, a shared-room invite that overlaps the block is auto-declined with the user's message, and the decline is logged.
- [ ] Working hours re-base when the user's time zone changes: 09:00–17:00 stays 09:00–17:00 in the new zone, and no stored row is rewritten to a different wall-clock value.
- [ ] A booking page with `lead_min = 240` never offers a slot less than four hours ahead, including on the day the page is created (Google's documented default and its documented side effect).
- [ ] Buffer time and the daily cap are enforced across all bookings on one schedule.
- [ ] Any recurring series stops at 730 occurrences with a visible notice, and never generates a 731st silently.
- [ ] Editing a series offers this-only, this-and-following, and all; "this and following" is unavailable on the first occurrence.
- [ ] A recurring task series that is stopped cannot be resumed; the UI offers "create a new series" instead.
- [ ] Offline: the plan view and the user's own study blocks render read-only; any edit attempt shows a clear "edits are saved when you're back online" state rather than failing silently.
- [ ] Screen reader pass: every plan control reachable by keyboard, with an accessible name, and the grid usable in "web application" mode with NVDA.
- [ ] With UI language Arabic: full RTL mirroring, correct date/time formatting, and no LTR-only layout assumption (our requirement; Google does not document this).
