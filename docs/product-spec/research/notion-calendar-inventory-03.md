> EVIDENCE: Notion Calendar, docs only. Not an automatic scheduler. Arabic and RTL facts belong to the Notion workspace app, not the calendar client. License unknown.

# Chunk 03 — Notion Calendar: calendar client, availability links, time zones, i18n

Research lane: learning-hub planning/scheduling (peer-requested, relayed by main).
Product: Notion Calendar (formerly Cron), notion.com/product/calendar.
Retrieval date for every source: **2026-11-29** (Africa/Cairo).
Status: documentation research only. No account, no install, no purchase, no UI opened, nothing tested.

**Candidate, unverified against the peer's files.** The peer already holds earlier chunks covering Notion Calendar and Google Calendar. Nothing here claims to be new or distinct; it is my own reading, and where it overlaps the peer's material that overlap is unverified.

## License check (done first)

Notion Calendar is a proprietary product. I tried `https://www.notion.com/terms` and the fetch returned no readable license text, so I am recording the license as **unknown: no license text observed in this run**. What I can state from the sources: it is a closed desktop/mobile app with no public source repository in any page I read, and the only programmatic surface documented is a local `cron://` URL scheme (§12), not an open API.

## Coverage by type (13-type matrix, chunk 03)

| Type                      | Covered here? | Where                                                |
| ------------------------- | ------------- | ---------------------------------------------------- |
| 1 admin/billing           | light         | §11 (account settings, disconnect, delete account)   |
| 2 accessibility           | no            | nothing documented in the pages read [U]             |
| 3 offline                 | partial       | §13 (desktop app exists; no offline mode documented) |
| 4 security/privacy        | light         | §9 (reschedule links rotate), §11 (event privacy)    |
| 5 integrations            | yes           | §10, §12 (conferencing, Notion, local URL scheme)    |
| 6 analytics               | no            | nothing found                                        |
| 7 gamification            | no            | nothing found                                        |
| 8 social/collaboration    | yes           | §7, §8, §9 (participants, rooms, availability links) |
| 9 content authoring       | partial       | §2, §3 (event fields, database property editing)     |
| 10 moderation             | n/a           | no public user content                               |
| 11 support                | light         | §13                                                  |
| 12 onboarding             | light         | §1 (five-step setup)                                 |
| 13 product bilingual/i18n | yes           | §14 (the strongest i18n evidence in this lane)       |

## Sources (per-file `wc -l` of the fetched page text; 1,314 lines total, fetched source text, not researched lines)

| File | Page                                                        | URL                                                                     | Lines |
| ---- | ----------------------------------------------------------- | ----------------------------------------------------------------------- | ----- |
| a01  | Getting started with Notion Calendar                        | https://www.notion.com/help/guides/getting-started-with-notion-calendar | 168   |
| a02  | Notion Calendar settings                                    | https://www.notion.com/help/notion-calendar-settings                    | 120   |
| a03  | Scheduling & availability                                   | https://www.notion.com/help/availability-blocking-and-time-zones        | 72    |
| a04  | Manage calendars & events                                   | https://www.notion.com/help/manage-your-calendars-and-events            | 209   |
| a05  | Time zones in Notion Calendar                               | https://www.notion.com/help/time-zones                                  | 49    |
| b01  | (same scheduling page, second fetch)                        | https://www.notion.com/help/availability-blocking-and-time-zones        | 72    |
| b02  | Notion Calendar connections & API                           | https://www.notion.com/help/notion-calendar-connections                 | 85    |
| b03  | Use Notion Calendar with Notion                             | https://www.notion.com/help/use-notion-calendar-with-notion             | 174   |
| b04  | Calendar view databases in Notion                           | https://www.notion.com/help/calendars                                   | 112   |
| c01  | Change your language in Notion                              | https://www.notion.com/help/change-your-language                        | 76    |
| c02  | تغيير لغتك في Notion (Arabic help version of the same page) | https://www.notion.com/ar/help/change-your-language                     | 75    |
| —    | Notion Calendar product page                                | https://www.notion.com/product/calendar                                 | 102   |

---

## 1. What the product actually is (and is not)

Notion Calendar is a **calendar client plus availability tool**, not a task scheduler. There is no auto-scheduling engine, no task duration, no priority, and no planner that places work for you. The product page describes the value as seeing "deadlines and project timelines alongside your calendar events so you know where to focus your efforts", and drag-and-drop to edit Notion database items from the calendar.

The setup is five steps: download the desktop app (Mac or Windows; it is separate from Notion), enable notifications, connect calendar accounts, link a Notion workspace, add Notion databases.

Three event sources coexist on one grid:

1. connected calendar accounts (Google, iCloud, Microsoft Outlook/M365),
2. Notion databases with a date property,
3. events created in Notion Calendar itself.

## 2. Event creation and fields — T9

- Click a time slot, or drag across days to create a multi-day event, then set start and end times.
- Event types, from a dropdown next to `Event`: **Event, Focus time, Out of office, Birthday, Availability**. Focus time and OOO are only available to Notion Calendar users "with work or school accounts managed by Google Workspace". "Only certain types of Google accounts can be used to create Focus events."
- Naming an event with the word "birthday" automatically makes it a Birthday event: all-day and repeating every year.
- Fields: title, date/time, participants and rooms, conferencing, location, docs and links (link a Notion page or create one), description (supports headers, hyperlinks, numbered and bulleted lists).
- An event can be **converted to Availability** ("you might want to turn a focus block into an open slot for a meeting").
- Status is `Busy` or `Free`; visibility is `Public` (details visible to others) or `Private` (only you and participants).
- Rooms: if a room becomes unavailable, the organizer sees a warning sign next to the event name.

## 3. Notion databases as calendar sources — T9

This is the closest thing to a study plan surface in the product, and its rules are specific:

- A database must have a **date property** to be connected. With multiple date properties, the user picks a **primary** one.
- Dated items with no start/end time appear as **all-day events at the top** of the day; all-day items "don't block off any time on the calendar".
- Dragging an item to a specific time **writes back** to the database ("your Notion database will automatically update to mirror your calendar").
- Access rules: `Can view` on the database is enough to connect it; `Can edit content` is required to edit or add pages from the calendar.
- Up to **20 databases** per account. Only on desktop or web (not mobile). Database items are visible only in Notion Calendar, not in Google or iCloud calendars.
- Editable from the calendar: title, date, status, select and multi-select, page icon, text (rich text formatting works; functions and mentions do not), checkboxes. **Read-only: ID and Person.** Dates generated by Formula, Created time, or Last edited time are read-only.
- Duplicating an item creates a new page with the same title and date only. Moving an item to another workspace creates a new page there and archives the original.
- A database can be the **default calendar**, so every new event created in Notion Calendar becomes a row in it.

## 4. Event blocking between calendars — T8

Enable event blocking on a personal calendar in the sidebar and it "will create 'busy' blocks on your work calendar for all personal events". This is the product's answer to work/personal double-booking without merging the calendars: the block is one-way and one-directional per calendar.

## 5. All-day events, tasks, and time blocking

The docs are explicit that all-day items do not occupy time. The recommended time-blocking pattern is a personal task database where "items in your database include a start and end time", which then render as real timed blocks. There is no duration field, no chunking, and no automatic placement: the user drags.

## 6. Time zones — core, and the best-documented part of the product

- **Primary zone** is imported from Google Calendar **at first setup only**. After that, "any changes you make to your time zones in Notion Calendar won't be reflected in Google Calendar, and vice versa."
- Events are displayed in the primary zone, shown to the left of the calendar.
- **Secondary zones**: add with `+` next to the primary zone, or `cmd/ctrl+K` > "time zone". Right-click a zone to `Change`, `Rename`, `Make time zone primary`, or `Remove time zone from list`. Drag to reorder; **the right-most zone becomes the primary zone**.
- **Travel**: `Z` travels to another zone, which temporarily becomes primary; right-click to `Add as primary time zone` or `Add as secondary time zone`.
- More than four zones requires a separate set of instructions [U: those instructions not read].
- A setting controls whether Notion Calendar asks before changing the zone when the device is in a different location.
- Mobile has the same actions behind a tap on the zone.

## 7. Availability and scheduling links — T8

Two link types: **recurring** (office hours, interviews, "anything that happens often, but with different people") and **one-off** (a specific person, a specific time).

- Recurring: enter available times per day; `+` adds a second range on the same day; `•••` > `Clear day` removes a day.
- One-off: drag on the calendar to create availability, or type times; `•••` > `Delete` removes a range.
- Link options: **expiration date, locations, video conferencing links, phone numbers, a booking window with a minimum and maximum time limit, a description**, and a custom URL (`Customize link`).
- Multiple bookings are allowed from one link "as long as some of your calendar holds remain available".
- **Conflict avoidance** (toggle at the bottom of availability settings): the link shows only slots that do not conflict with busy events on chosen calendars. What counts as busy, exactly as stated:
  1. a focus time or out of office event,
  2. a meeting the user responded `accepted` or `tentative` to,
  3. an event the user created or organized.
- Reschedule/cancel: participants use a link in the event description; they can pick a new time or cancel, optionally with a reason. **Every use of a reschedule or cancel link generates a new link** in the event description, for security. Rescheduling is unavailable when a one-off link is `Single-use`.

## 8. Participants and RSVP — T8

- Invite participants and rooms; `Send invite` notifies them.
- RSVP from the event (right-click on desktop, tap on mobile); an organizer's status is automatically `Yes`.
- RSVP notes can be added and sent with or without an email (`Send update` vs `Send update without email`).
- Participants can be marked **optional** from `•••` next to their name.
- **Duplicate merging:** if the same event appears on several calendars with the same event ID, Notion Calendar merges them automatically. To RSVP from a specific calendar, hide the others.
- Bulk actions: shift-select multiple events to recolor, block, or drag them together.

## 9. Recurring events

The only explicit statement: "Notion Calendar supports viewing and editing recurring events from Microsoft Outlook calendars. You can edit individual occurrences or all future events in a series." Nothing states the equivalent for Google or iCloud recurring events [U]. For a product whose whole grid is Google-first, that asymmetry is worth flagging.

## 10. Conferencing — T5

Three connection types: **default** (from the calendar provider, e.g. Google Meet), **connected** (OAuth to the tool, e.g. Zoom), **custom** (a stable link for any tool; Notion Calendar detects Around, BlueJeans, Doxy.me, Microsoft Teams, Skype, Webex, Whereby). Default conferencing is set **per calendar**. Zoom specifics: uses the user's Personal Meeting ID and passcode when enabled in Zoom, otherwise a one-time PIN generated to the Zoom admin's complexity rules. FaceTime is not supported. If an event has conferencing links in both the description and the conferencing field, joining uses the description's link.

## 11. Settings surface — T1

General: calendar view (weekends, declined events, week numbers), **start week on**, calendar navigation behaviour for `T`, how far ahead a meeting appears in the context panel, **language**, time format, time zones ask-on-change, maps app for location links (Apple or Google), theme (auto/light/dark), open on system startup.

Profile: photo, full name, username, primary account, delete account.
Notifications: **default event reminders are not managed here** ("Open your Google Calendar notification settings to adjust the reminder settings for each connected calendar"); invite notifications; upcoming-meeting lead time and sound. Browser notifications must be allowed for calendar.notion.com. A stated limitation: notifications cannot be marked time-sensitive on mobile.
Menu bar (desktop only): days of events to show, include/exclude all-day events, events without participants, events without conferencing/location, preview lead time, event title/time toggles; a per-calendar `Events included in menu bar` switch that also disables its meeting notifications.
Calendar accounts: default Notion workspace per account (for attachments and AI Meeting Notes), default conferencing per account, disconnect. Notion workspaces: default database for AI Meeting Notes, auto-add notes to new events, disconnect.

## 12. Local API — T5

A `cron://` URL scheme for opening a specific event from another app. Desktop only (macOS and Windows).

Schema: `cron://<accountEmail>&<iCalUID>&startDate=...&endDate=...&title=...&ref=...`

- `accountEmail` (required): the Google account the event belongs to.
- `iCalUID` (required): the event identifier as defined in RFC 5545.
- `startDate` / `endDate` (required): ISO 8601, date or date-time.
- `title`, `ref` (optional).

That is the entire programmatic surface. There is no public REST API for reading or writing the calendar.

## 13. Limits, gaps and quirks (stated)

- **Maximum five connected calendars** ("performance can be affected past this number").
- Cannot subscribe to a new calendar inside the app; subscribe in Google Calendar and it appears.
- **Travel time is not supported.**
- On mobile you cannot update an event's details "unless they were created on mobile and you're the organizer".
- No offline mode is documented [U]; the desktop app is a client that talks to calendar providers.
- No accessibility documentation in any page read [U].
- No analytics, reporting, gamification or moderation features exist in anything I read.
- Support: Notion help center; no SLA or contact page read [U].

## 14. Product bilingual / i18n mechanics — T13 (strongest evidence in this lane)

**Notion (the workspace app) — official, current:**

- The help page lists **22 UI languages**: English, English (GB), Japanese, French, German, Spanish (Spain), Spanish (Latin America), Portuguese (Brazil), Chinese (simplified), Chinese (traditional), Dutch, Norwegian, Swedish, Danish, Finnish, Korean, Vietnamese, Thai, Bahasa Indonesia, **Arabic**, **Hebrew**, Italian.
- Set at `Settings > Preferences > Language & Time > Language`. On mobile the app follows the **system language ranking** rather than an in-app choice.
- **RTL:** with display language set to Arabic or Hebrew, "the Notion interface will be mirrored for those languages in your desktop and mobile app", text direction can be set **per block** (`⋮⋮ > Text direction`), and language direction is auto-detected in most text blocks **except simple tables**. A separate toggle, `Always show direction controls`, keeps the direction controls visible even in an LTR language.
- The Arabic help site exists (`notion.com/ar/help/...`) and serves the same article translated, which is observable evidence of a translation workflow rather than machine translation of a single page.

**Notion Calendar — official, current:**

- The product page states **12 languages**: English, Japanese, Korean, French, German, Spanish, Portuguese, Danish, Dutch, Finnish, Norwegian, Swedish, "with more on the way".
- **Arabic is not in that list.** No RTL layout, mirroring, or bidi behavior is documented for Notion Calendar [U].
- A `Language` setting exists in General settings (per user), so the mechanism is per-account, not per-workspace.
- Translation memory, glossaries and the localization pipeline are not published anywhere I read [U].

The split is the useful finding: the same company ships Arabic with full RTL mirroring in the workspace product and does not ship it in the calendar product. RTL is a per-surface decision there, not a company-wide one.

---

## Proposed place in our app (design only, nothing built)

Our app has no calendar surface today, so this chunk is about what to borrow if we add one.

**Screens**

1. `Plan > Week` gets a **time zone column strip**: primary zone plus one secondary, both labeled, with a "travel" action that temporarily re-bases the grid without touching stored data. This is the single most reusable idea here, and it is cheap if timestamps are stored correctly.
2. `Plan > Availability` (optional, later): a shareable study-slot page for a study partner or room, with a booking window (min/max lead time), an expiry date, and conflict avoidance over the user's own blocks. Only relevant once our shared rooms feature grows a scheduling use case.
3. `Plan > Sources`: a per-source list showing what is on the grid (local study blocks, imported calendar, and later an external calendar), each with a switch for whether it blocks time.

**Data model (proposed)**

- Store every block as `start_utc` + `end_utc` + `tz_id` (IANA). Rendering uses the display zone; nothing is stored in local wall-clock.
- `display_zone(user_id, tz_id, label, sort_order, is_primary)` for the zone strip.
- `block.kind` in (`study`, `review`, `break`, `event`, `all_day`) with `blocks_time` boolean, so all-day items never consume capacity (Notion's explicit rule).
- `availability_link(id, kind, slug, expires_at, min_lead_min, max_lead_min, single_use, avoid_conflicts)` plus `availability_slot(link_id, start_utc, end_utc, booked_by)`.
- For i18n: `ui_language(user_id)`, `block.text_direction` (`auto`/`ltr`/`rtl`), `prefs.always_show_direction_controls`.

**API**

- `GET /plan/week?from=&to=&tz=` returns blocks with both UTC and rendered local time, plus the zone list.
- `PATCH /prefs/timezone` never rewrites stored timestamps; it only changes rendering (Notion's behaviour, and the correct one).
- `POST /plan/availability-link`, `GET /availability/:slug` (public read of open slots only), `POST /availability/:slug/book`.

**Acceptance criteria (unexecuted)**

- [ ] Changing the display zone changes only rendering; every stored `start_utc` is unchanged (byte-for-byte check on the DB).
- [ ] An event created in one zone and viewed in another keeps its absolute time and shows the local time in the display zone.
- [ ] All-day items appear in a separate top strip and never reduce the day's capacity number.
- [ ] Dragging a block across midnight keeps a valid single record with `end_utc` on the next day and renders the `+1d` marker.
- [ ] A secondary zone can be added, renamed, reordered, and promoted to primary without touching any block.
- [ ] Travel mode re-bases the grid for the session only and reverts on exit.
- [ ] An availability link with `min_lead_min = 120` never offers a slot less than two hours out; a single-use link refuses a second booking and refuses rescheduling.
- [ ] Conflict avoidance treats accepted and tentative events and self-organized events as busy, and free events as free (Notion's exact list).
- [ ] With UI language Arabic: layout mirrors, `dir="rtl"` on the document, dates and numbers render correctly, and a per-block direction override persists.
- [ ] Auto direction detection works on every text surface except data tables, where the user can still override per block.
- [ ] A "always show direction controls" preference keeps the control visible under an English UI.

**What I would not copy:** five-calendar and twenty-database caps as product limits. They exist for a hosted service's performance; a local-first app has no such excuse, and hitting a silent ceiling is exactly the kind of surprise that costs trust.
