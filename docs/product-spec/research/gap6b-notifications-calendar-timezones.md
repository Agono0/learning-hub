> CAUTION: notification edge cases, calendar pull and auth and sync direction, document time zones, reminder lifecycle. Novelty is provisional. Reminder versus deadline distinction is kept. "Never notifies" applies to the documented scope only. Timing is vendor-described. The AppFlowy forum demo is secondary and gets no credit. Shorthand links need full URLs from the roots of the source file. Retrieved 2026-11-29, freshness metadata not a version pin.

# Chunk 46 — Gap 6: notifications, reminders, calendar sync, time zones

Scope: gap 6 deltas for Obsidian, Roam, Tana, Capacities, Heptabase, AFFiNE, AppFlowy, Coda, Craft, Airtable, RemNote. All sources official/primary unless tagged. Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown, [S] vendor-forum secondary. All claims observed on fetched pages; nothing executed (no accounts, no calendars connected).

## 1. Airtable notifications [V]

- Trigger set: base/workspace shares, @mentions, user-field assignments; delivery via email + mobile push + in-app bell. Invite/access-request emails are always on. Notifications auto-delete after 180 days.
- Tray mechanics: Unread/Read tabs, filters by base/type/person (50 values per filter; OR within a filter, AND across filters; persist across reloads; "Shared with me" grouping for interface-only bases), search scoped inside active filters, no desktop sound (visual only; mobile uses OS sound).
- No per-event-type opt-out (filtering changes what the tray shows, not what is sent); custom event notifications are pushed to automations as the documented workaround.
- Mention edge cases: no notification for self-mentions, for @mentions typed during record creation (form submit/duplicate), for base-layer mentions seen by interface-only collaborators, or for repeat tags of the same user in the same long-text cell within 5 minutes; past bounce/spam reports silently suppress all future notification emails (suppression list lifted via Support); per-user unsubscribe links mean a forwarded email can unsubscribe the original recipient; dead notifications for deleted records/comments remain in the tray.

## 2. Airtable calendar sync [V]

- Outbound only via iCal: a shared calendar view generates an iCal subscription link; refresh cadence is entirely the external app's (changes are pulled, not pushed; can take up to 24 hours); ICS snapshot download is a static alternative.
- Restrictions kill the feed: email-domain restrictions, passwords, or Enterprise restricted share links stop iCal authentication. Event titles in the external calendar are always the record's primary field (formula primary field as the workaround for richer titles).
- Inbound: separate Google/Outlook calendar sync and a calendar import extension (referenced, not fetched [U]).

## 3. Coda time zones [V]

- One time zone per doc, applied to everyone (docs state per-user zones are "first step" territory); new docs default to the browser zone if supported, else PST; DST adjusts automatically.
- Changing a doc's zone offers Convert times (rewrite values) vs Keep times (relabel values) — both directions documented with examples; automations follow the doc zone keeping the wall-clock value; row activity and comment timestamps render per viewer's local zone.
- Region settings: date order (MM/DD vs DD/MM disambiguation), default date/time formats applyable to existing content, first day of week; account-level defaults for all future docs; per-calendar/timeline zone override (doc zone or viewer's computer zone); CurrentTimezone() vs DocumentTimezone() formulas with Now()/Today() reflecting the doc zone.

## 4. Coda notifications [V]

- Triggers: @mentions, People-column adds (only if the doc is already shared with the person — no leak via notification), comments on subscribed items, access requests, Notify buttons, Notify automations, plus limit-breach (doc size/automation), share and ownership-transfer notices.
- Surfaces: in-doc bell (All vs This doc toggle; click-through navigates cross-doc via new tab), email (opt-out in account settings), Slack via Coda Bot (aggregates mentions per user). In-doc notifications cannot be fully disabled (page/doc-level comment opt-out only).

## 5. Tana calendar integration and meeting notifications [V]

- One-way Google Calendar sync (Google → Tana only; synced fields overwrite local edits on next sync; event names locked, title-expression override documented), paid-plan only, consumes AI credits for classification; separate Google account usable for sync; one week synced at a time, navigation-triggered, plus a Force calendar sync command.
- Events land as nodes (Library's Google Calendar Events/Contacts nodes) and as a search-node Agenda section on the daily note; full field-mapping table (Summary→name, Start/End→Date field, Attendees, HTML link, Conference link, Description, Status with Tentative/Confirmed/Cancelled/Declined options) and raw config access.
- Built-in event classification (WIP, not customizable, no custom classes): Meeting, Block, Full day, Task, Investor meeting, User interview, Hiring interview, Out of office, Two-person meeting, One-on-one, Standup — each with keyword/attendee-count/recurrence rules; per-class "Tags to set" and "On classified" command hooks.
- Desktop meeting notifications 2 minutes before start; clicking opens the meeting node + meeting link and offers live transcription; toggleable in the desktop app menu. Reset-integration flow with a keep/unmodified-events choice. Only Google Calendar; no multiple-account sync (workaround: consolidate into one Google account).

## 6. Capacities reminders [V] (Capacities Pro [D])

- Any date can carry a reminder: date-time property picker toggle, inline timestamps via `/7pm tomorrow` NLP syntax or `@`, `/Remind me` presets (Now/Today/Tomorrow/in a week), auto-reminders for task dates (time-less dates fire at a configurable default, 09:00).
- Fire offsets: at time, 5/10/15/30/60 min before, 1 day before; all-day dates: chosen time of day, on the day or 1-2 days before.
- Delivery matrix: notification centre (persistent, per space), desktop banner (app open only), browser banner (tab open only), phone push (app closed OK), email fallback when no device reachable; per-device opt-in with test notification; per-space scoping with a red-dot cross-space indicator.
- Lifecycle: completing a task clears its reminder (and retracts an already-fired one); reopening restores it; recurring tasks carry the reminder to the next occurrence; deadlines deliberately never notify (schedule vs deadline vs reminder vs recurrence are four separated concepts, stated in the docs); query filters can find dates with/without reminders.

## 7. Craft reminders and calendar [V]

- Two reminder types: block/task-attached (click-through to content, hover preview on Mac) and standalone from the Reminders panel; creation via block menu, slash/command menu, task date controls; quick times (20 min/1h/3h/tomorrow/next week/custom) plus Save for Later (listed but never notifies); context-aware suggestions reuse the task's scheduled date or the daily note's date.
- Notifications: OS push per platform, optional email per reminder due, and a Daily Email digest of the day's tasks+reminders with configurable delivery time. Deadlines and schedules never notify — a reminder is a separate attachment (same doctrine as Capacities, independently documented).
- Calendar: sidebar Calendar view unifies daily notes + scheduled tasks + events; integration is Apple-Calendar-only (Mac/iPhone/iPad) — Google/Outlook arrive indirectly through Apple Calendar; not available on Windows/Web [V].

## 8. Heptabase Inbox and Remind me [V]

- Mentions/replies land in an Inbox managed to zero: Mark as done (Cmd+Enter) or "Remind me" with a future date (Later section, resurfaces on that date); manual add of any message; when you @mention others, the message also enters YOUR Inbox so you can track who has read/replied/done — outbound-question tracking as a first-class mechanic.

## 9. AppFlowy, Roam, Obsidian, AFFiNE, RemNote (scoped)

- AppFlowy: a staff demo video on the official forum (2024-10-29) shows adding a reminder [S — vendor forum, video not inspectable]; no docs page found [U on details].
- Roam: no notification/reminder mechanics in the fetched mirror pages [U scoped]; the one timezone mechanic in the lane is chunk 23's: Append API daily-note targeting uses America/Chicago for unencrypted graphs (documented skew warning) [S cross-ref].
- Obsidian: no reminder/notification core feature in the official core-docs pages fetched for the series; date mechanics are the Daily notes/Templates chunks' [U scoped, core plugins only].
- AFFiNE: nothing on notifications/reminders/calendar in the fetched docs.affine.pro pages [U scoped].
- RemNote: no official reminders/notifications doc surfaced (search returned a feedback-board feature request and third-party threads); exam/SRS scheduling stays in chunks 14/15 [U scoped].

## 10. Proposal-marked Learning Hub hints

- (proposal) The Capacities/Craft doctrine "deadlines never notify; reminders are a separate attachment" prevents the classic due-date notification surprise — adopt as a rule, not a default.
- (proposal) Coda's Convert-times vs Keep-times choice on timezone change is the two semantics every multi-user doc needs to offer explicitly.
- (proposal) Heptabase's "your own @mentions enter your Inbox" closes the loop on unanswered outbound questions.
- (proposal) Airtable's 24-hour pull-based iCal honesty and Coda's no-notification-if-no-doc-access rule are the two permission/privacy invariants to copy.
- (proposal) Tana's classification table (keywords × attendee count × recurrence → supertag + command hook) is a transparent, inspectable alternative to opaque ML triage.

## 11. Proposed acceptance checks

- [ ] A date-less task deadline produces no notification in Capacities/Craft; an attached reminder does.
- [ ] Changing a Coda doc timezone with Keep times preserves wall-clock values; automations keep their local hour.
- [ ] An Airtable password-protected share link's iCal feed stops authenticating.
- [ ] A Coda People-column add for a user without doc access sends no notification.
- [ ] A completed recurring Capacities task moves its reminder to the next occurrence.
- [ ] A Heptabase "Remind me" message resurfaces in the Inbox on the chosen date.

## 12. Overlap with delivered chunks

- Duplicates: Airtable automation email actions and failed-run notifications are chunk 42's (custom-notification workaround cross-referenced only); Tana meeting capture/transcription is chunk 26's (calendar sync, classification, meeting notifications are new); Coda timezone-setting permission row appeared in chunk 43's roles table (mechanics new here); Tana workspace timezone display appeared in chunk 43 (display rule only); Roam Chicago caveat is chunk 23's [S]; Craft daily notes are chunk 41's (reminders/calendar new).
- Distinct semantics counted: Airtable mention edge-case set + 180-day retention + tray filter algebra + pull-based iCal with auth-failure modes; Coda one-zone-per-doc with convert/keep + per-surface zone rendering; Tana one-way sync with overwrite semantics + classification table + 2-min meeting notifications; Capacities full reminder lifecycle incl. retraction and recurring carry; Craft Save-for-Later + Daily Email + Apple-only calendar bridge; Heptabase Inbox-zero with outbound tracking.

## 13. Sources (measured times, 2026-11-29 ~01:22-01:23 EET)

- https://support.airtable.com/articles/8089803354-managing-airtable-notifications [V] (search 265 ms; fetch batch 179 ms)
- https://support.airtable.com/articles/1230986621-integrating-airtable-with-external-calendar-applications [V, "Last updated 3 months ago" D] (search 256 ms; same batch)
- https://help.coda.io/hc/en-us/articles/39555984795533-Set-date-time-and-time-zones-in-your-doc [V] (search 250 ms; same batch)
- https://help.coda.io/hc/en-us/articles/39555778690317-Notifications-in-Coda [V] (same batch)
- https://outliner.tana.inc/learn/features/calendar-integration [V] (search 259 ms; fetch batch 189 ms)
- https://docs.capacities.io/reference/reminders and /faq/editing/do-you-have-notifications [V] (search 255 ms; same batch)
- https://support.craft.do/en/plan-and-do/reminders and /plan-and-do/calendar [V] (search 286 ms; same batch)
- https://wiki.heptabase.com/collaborate-and-discuss-with-others [V; EN sections used, page is multilingual] (search 281 ms; fetch batch 191 ms)
- https://forum.appflowy.com/t/heres-a-demo-on-how-to-add-a-reminder/2730 [S — official vendor forum, staff post, 2024-10-29; video content not inspectable] (search 241 ms; same batch)

## Full URLs for shorthand in section 13 (added at assembly, no credit)

- https://docs.capacities.io/reference/reminders
- https://docs.capacities.io/faq/editing/do-you-have-notifications
- https://support.craft.do/en/plan-and-do/reminders
- https://support.craft.do/en/plan-and-do/calendar
