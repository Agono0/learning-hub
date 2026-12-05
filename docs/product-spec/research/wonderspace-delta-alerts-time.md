> ZERO FEATURE CREDIT: bookkeeping and unresolved questions only, not evidence of the behavior of the product.

# Wonderspace gap 6 delta — Alerts, Reminders, Calendar, Time Zones

Single-product finding: WonderSpace only. Docs-only; sources retrieved 29 Nov 2026. This replaces
the 246-line G6 chunk, which is superseded. Labels: `[V]` verified in a cited source, `[U]` unknown,
`[INF]` proposal. Scope of every negative: the 14-post archive, terms, privacy policy, pricing page
and manifest, retrieved 29 Nov 2026.

## 1. Already covered elsewhere — zero credit

| Mechanic                                                                                | Where it is already documented | Gap-6 status                                                |
| --------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------- |
| Bell feed of feature updates, theme additions and fixes, with a "latest viewed" pointer | chunk 01 §8.1, chunk 06 §A-05  | Product news only, not a personal alert channel             |
| Discord post on session start and completion, carrying only duration and handle         | chunk 06 §A-08                 | The only documented outbound event; field-limited by design |
| Todo deadline countdown, made more precise by an optional timeslot                      | chunk 04 §D-01.2               | A display, not a reminder                                   |
| Time-of-day personalised greetings                                                      | chunk 01 §3.9                  | Implies a day rule the vendor never states                  |
| `45 Mins/day Live Background` allowance                                                 | chunk 02 §B-06                 | Implies a day boundary the vendor never states              |
| Today chart fields: total focus, break time, day start and end                          | chunk 05 §E-02                 | Same undefined day boundary                                 |

## 2. New: what is missing, stated against the sources

`[V]` **No reminder mechanic.** The corpus documents a countdown and nothing that fires. Deadline
countdown: "We've got a free minimalist todo on WonderSpace that also comes with a deadline
countdown" (9 Oct 2024, `https://wonderspace.beehiiv.com/p/no-tricks-just-treats-study-smarter-with-these-learning-hacks`)
and "You can now add a timeslot for your task deadline as well for a more accurate countdown"
(5 Jun 2025, `https://wonderspace.beehiiv.com/p/will-you-conquer-the-inaugural-wonderspace-focus-tournament`).
A countdown needs a timestamp and a display; a reminder needs a schedule, a channel, a recipient and
a delivery record. The product documents the first two only.

`[V]` **No calendar integration.** No Google Calendar or Outlook connection, no iCalendar feed, no
`.ics` export, no CalDAV endpoint, no import of external events, across the corpus. The only
time-bearing objects documented are a task deadline and the workspace clock.

`[V]` **Push and email are policy text, not product behaviour.** Privacy Policy, 11 Dec 2023
(`https://www.wonderspace.app/privacy`): the operator may contact a person "by email, telephone
calls, SMS, or other equivalent forms of electronic communication, such as a mobile application's
push notifications regarding updates or informative communications related to the functionalities,
products or contracted services". That is generic template language naming a "mobile application";
it is not evidence that push exists. The same policy separates transactional contact from
"news, special offers and general information", which is the one useful design fact here: two
consent states, not one switch.

`[V]` **Four day boundaries, none defined.** Greetings change "depending on the time of the day you
access the site" (5 Jun 2025); the free tier carries a `45 Mins/day` allowance (pricing page); the
Today chart reports "Total Focus Time Today", "Break Time Today" and "Day Start and End time"
(27 Jan 2025, `https://wonderspace.beehiiv.com/p/feature-update-new-stats-chart-focus-safeguard-and-archiving-options-v3-1-1`);
streaks break by a day rule the vendor never states (chunk 05 §E-03). No time-zone setting appears
anywhere in the corpus. The only locale hint is a functionality cookie that remembers a "language
preference" (privacy policy), which is not a zone setting.
`[INF]` The plausible reading is that all four boundaries follow the device clock; that is untested.

One check that follows from the day-boundary finding, not proposed elsewhere:

- [ ] The day boundary is defined once and used by stats, streaks, greetings and any daily
      allowance, and travelling across zones does not rewrite a past day's totals.

## 3. Unresolved (all `[U]`)

- Whether browser or push alerts exist for session completion; the bell is news, not alerts.
- Whether any deadline reminder exists in the signed-in product.
- Whether the Discord broadcast is still active (one post, 5 Jun 2025, no follow-up).
- Which clock sets each day boundary, and whether any zone or locale setting exists.

## Sources

Retrieved 29 Nov 2026:
`https://wonderspace.beehiiv.com/p/new-notification-system-themes` (3 Jul 2024);
`https://wonderspace.beehiiv.com/p/will-you-conquer-the-inaugural-wonderspace-focus-tournament` (5 Jun 2025);
`https://wonderspace.beehiiv.com/p/no-tricks-just-treats-study-smarter-with-these-learning-hacks` (9 Oct 2024);
`https://wonderspace.beehiiv.com/p/feature-update-new-stats-chart-focus-safeguard-and-archiving-options-v3-1-1` (27 Jan 2025);
`https://www.wonderspace.app/privacy` (11 Dec 2023); `https://www.wonderspace.app/pricing`.
