> CAUTION: docs only. The author worker had no original Notion chunks, so its claim that the whole surface is distinct has no authority. Compare against notion-inventory-01-databases.md (automation notifications, recipient cap, date reminders) and notion-inventory-04-sharing.md (mention notifications, inbox requests). Calendar settings partly overlap gap3. Learning reminder and cadence repeats get zero credit. Delivery times and caps are source-described, not tested.

# Learning Hub research: Gap 6 chunk 1 — Notifications, reminders, calendar sync, time zones

Scope: gap 6 for my lane (Logseq, Anytype, Notion, Anki, Quizlet, Mochi, Readwise Highlights/Reader, Duolingo, Brainscape, Khan, Coursera/edX, Memrise, Busuu). Deltas only; mechanics already delivered are credited, not repeated.

## 1. Provenance and source state

- Official sources only: Notion Help (5 pages), plus re-inspection of already-fetched official pages held locally (Duolingo help, Coursera help, Brainscape help, Mochi docs, Logseq docs repo page index, Anytype docs).
- Hosted pages: no version pin available; retrieved 2026-11-29. Logseq docs repo page list is at commit pin db1d242dfb09b56013bfd8c16d55fba0788c48de (immutable pin; authored 2026-11-27T10:33:48Z). [V][D]
- Measured fetch time (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (5 Notion Help pages): 01:23:08.602–01:23:08.772 (0.17 s). [V]
- No page returned an error. All five Notion pages rendered in full.

## 2. Notion reminders and notifications (official Help)

### 2.1 Reminder creation and semantics

- Inline reminder: type `@remind` plus a time, date, or both (`@remind tomorrow`, `@remind 7pm`, `@remind Wednesday at 1pm`); renders as a blue tag. Clicking it opens a calendar window to edit date/time, lead time (e.g. 30 minutes before), date format, and timezone. Inline reminders turn red at @Today or when past due. [V — reminders]
- Reminding another person: mention the person in the same block as the reminder (`@Alyssa @remind next Monday 9am...`). Works in pages, not in databases. [V — reminders]
- Database reminders: available on any database with a `Date` property; the date cell's calendar window carries the same reminder, lead-time, and timezone controls. [V — reminders]
- Delivery when a reminder fires: red badge on `Inbox` in the sidebar; desktop push; mobile push within five minutes of the reminder time; if Notion is not open, both a mobile push and an email are sent. Reminders appear in the inbox only under the `Updates` filter. [V — reminders]
- Recurring reminders: the page states "Not at the moment" and names recurring tasks/reminders as roadmap items. [V][D — reminders, retrieved 2026-11-29]

### 2.2 Notification triggers, channels, and controls

- Triggers documented: @-mention or comment reply; page notification level set to `All comments`; being added to a `Person` property in a database; self-set reminders. Person-property notifications cannot be unsubscribed, only hidden via inbox filters. [V — notification-settings]
- Channels: sidebar badge with count; desktop push (app installed and open); desktop "meeting detection" prompt to start meeting notes when audio activity matches a calendar event; email only when Notion is not open (or mobile notifications off and notification unseen for five minutes); optional `Always send email notifications` override; optional workspace-activity emails (page suggestions, trending pages). [V — notification-settings]
- External channel relays: Slack notifications and Microsoft Teams notifications (a Notion bot DMs the user in Teams; connection via a 6-digit code). [V — notification-settings]
- Suppression rules: no notification while actively viewing the page that triggered it; if Notion is open on any device, reminder delivery is badge-only (no push, no email). [V — notification-settings]
- Documented gap: notification sound or vibration is "Not at the moment... On our to-do list". [V][D — notification-settings, retrieved 2026-11-29]

### 2.3 Notion Calendar: sync and administration

- Connects Google, Apple iCloud (requires an app-specific password), and Microsoft Outlook/365 calendar accounts; multiple accounts, collapsible and reorderable in the sidebar. [V — manage-your-calendars-and-events]
- Documented cap: adding more than five calendars is blocked because "performance can be affected past this number." [V — manage-your-calendars-and-events]
- No in-app calendar subscription: subscribing to a new calendar must happen in Google Calendar; it then appears in Notion Calendar. [V — manage-your-calendars-and-events]
- Default calendar for new events can be a Notion database, not only a calendar. Per-calendar controls: hide, color, menu-bar inclusion, event blocking, default conferencing. [V — manage-your-calendars-and-events, notion-calendar-settings]
- Notification routing: default event reminders are adjusted in Google Calendar's own notification settings per connected calendar (Notion Calendar defers to them); Notion Calendar itself adds event-invite notifications (new or updated invitation) and upcoming-meeting notifications with configurable lead time and sound. Hiding a calendar from the menu bar also turns off its upcoming-meeting notifications. Mobile cannot mark Notion Calendar notifications as time-sensitive ("technical limitations... looking to improve"). [V][D — notion-calendar-settings]
- Platform asymmetry: on mobile, event details can only be edited for events created on mobile where the user is the organizer; other edits require desktop/web. [V — manage-your-calendars-and-events]

### 2.4 Time zones (Notion Calendar)

- Time zones are first-class: a primary zone (imported from Google Calendar at first setup; later changes do not sync back either way) plus addable secondary zones with custom labels, reorderable by drag (right-most becomes primary), more than four total via a linked flow. [V — time-zones]
- "Travel to a time zone" (shortcut `Z`) temporarily makes another zone primary, with one-click permanent adoption as primary or secondary. [V — time-zones]
- Optional prompt: a setting asks whether to change the time zone when the user is in a different location. [V — notion-calendar-settings]

## 3. Learning-app deltas (small)

- Duolingo: practice reminders can be turned on in notification settings with a user-chosen time of day (duolingo-01 line 20 said only "configurable"; the set-the-time detail is the delta). Leaderboard-standing notifications are a separately toggleable category in notification settings. [V — help/what-is-a-streak, help/leaderboards-and-league, both already fetched]
- Coursera: deadline-calendar sync remediation is documented: after a deadline reset, synced deadlines update automatically within 12-48 hours depending on the calendar app; if still out of sync after 48 hours, manually refresh (Apple, Google/Android instructions linked) or remove the deadlines and re-sync. coursera-edx-01 covered the 12-48h resync but not the manual-refresh/remove-re-add remediation. [V — Coursera deadlines article, already fetched]
- Brainscape: the only notification statement on the fetched official page is that Brainscape "is continuing to expand notification features across web and mobile" — no concrete mechanics documented. No delta. [V — scoped to pages fetched]

## 4. Products with nothing distinct in the pages fetched (scoped, not global)

- Logseq: the docs repo page index (pinned) contains no notification, reminder, calendar, or alarm page; journal-day anchoring is covered in logseq-03. [V — page index, pinned]
- Anytype: no notification or calendar system appears in the fetched docs; membership-request notifications are covered in anytype-03. [V — scoped]
- Anki: no notification, reminder, or calendar feature appears in the fetched manual pages, apps.ankiweb.net, or the AnkiMobile listing. [V — scoped]
- Mochi: no notification or reminder mechanics in the fetched docs (mochi-02's due-cards endpoint is a design proposal, not a product feature). [V — scoped]
- Quizlet: daily 10 a.m. local reminder covered in quizlet-01. Busuu: Study Plan reminders covered in busuu-01. Readwise: review cadence and email toggles covered in readwise-01. Khan, Memrise, edX: no notification/calendar mechanics found in the pages fetched. [V — scoped]

## 5. Design ideas for Learning Hub (proposal, not product behavior)

- Reminder as an inline token in content (`@remind <when>`) with a shared editing surface for time, lead time, and timezone, plus a database-property variant so dated items carry reminders without extra syntax. [I — informed by 2.1]
- Channel-fallback delivery: badge in-app, push when closed, email as the unreachable fallback, with an activity check so an open app suppresses redundant push/email. [I — informed by 2.1, 2.2]
- First-class multi-timezone display with a temporary "travel" mode and an optional location-change prompt, keeping a stored primary zone independent of the OS calendar. [I — informed by 2.4]

## 6. Overlap with the delivered-chunk index

- Duolingo streak/league timezone mechanics: owned by duolingo-01 (league restart Sunday in device timezone, cohort matching by timezone). Only the reminder-time and notification-category deltas in section 3 are new.
- Coursera deadline calendar sync (12-48h resync): owned by coursera-edx-01; only the manual remediation steps are new.
- Readwise review cadence/email toggles: owned by readwise-01. Quizlet reminder: quizlet-01. Busuu Study Plan reminders: busuu-01.
- RemNote and other PKM products' reminder/notification coverage lives outside my partition (Obsidian expansion worker); I did not inspect those chunks. If a RemNote chunk covers exam-date reminders, credit stays there per the gap-8 correction.
- Distinct in this chunk: the entire Notion surface (2.1-2.4 — Notion had no prior chunk in my partition) and the two small learning-app deltas in section 3.

## 7. Source ledger (exact URLs)

Fetched this chunk (no version pin available; retrieved 2026-11-29):

1. https://www.notion.com/help/reminders
2. https://www.notion.com/help/notification-settings
3. https://www.notion.com/help/time-zones
4. https://www.notion.com/help/notion-calendar-settings
5. https://www.notion.com/help/manage-your-calendars-and-events

Already fetched, re-inspected for deltas (original fetch times recorded in their own chunks): 6. https://www.duolingo.com/help/what-is-a-streak 7. https://www.duolingo.com/help/leaderboards-and-league 8. Coursera deadlines help article (ledger entry in coursera-edx-01) 9. Brainscape help article (ledger entry in brainscape-01) 10. Logseq docs repo page index at commit db1d242dfb09b56013bfd8c16d55fba0788c48de (immutable pin)
