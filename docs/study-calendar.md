# Study calendar

What one day holds, in the learner's own day: the cards due, the work that was
scheduled at an hour, the sessions that collide, and the ones that did not
happen. The model is `packages/core/src/study-calendar/`; the timeline on
`/schedule` renders it.

## The day is the learner's day

A day key comes from the learner's zone and day-start hour, never from a UTC
prefix. `studyDayKey(at, zone, dayStartHour)` wraps `dayKeyInZone`, and
`studyDayKeys(today, count)` steps one calendar day at a time, so a daylight
change cannot skip or repeat a day.

Two surfaces used a UTC prefix before this:

- `/schedule` set `today` from `new Date().toISOString().slice(0, 10)`. For a
  learner at UTC+2 at 00:30 that is yesterday, so the first row was yesterday's
  work labelled "today" and work missed yesterday was not flagged. West of UTC
  the error runs the other way and today's work is already overdue.
- The `tasks-schedule` read built its 30 day rows the same way.

Both now take `zone` and `dayStartHour` from `useCalendarPrefs` (the one reader
of the calendar settings) and pass them to the read.

A minute of the study day counts from the day-start hour: with a 04:00 boundary,
01:00 is minute 21:00 of the previous study day.

## A session exists only when the task carries a time

A task with `dueWithTime` becomes a session with a start and an end; its length
is its estimate. A date-only due stays a day block: it has no hour, and inventing
one would be a lie in a grid. A task with no estimate is a zero-length point that
can be missed but can never overlap.

An overlap is a shared minute or more on the same day. Touching blocks
(10:00-11:00 and 11:00-12:00) are not an overlap. A read never reschedules
anything: the calendar reports the pair and the learner decides. The one move it
offers is the smallest that separates them, and it keeps the hour:
`moveSessionToNextDay` puts the later session on the next day at the same
wall-clock time, so a 10:00 session stays a 10:00 session across a daylight
change instead of drifting by an hour.

## What became of a session

| State      | Meaning                                                           |
| ---------- | ----------------------------------------------------------------- |
| `done`     | A past day with tracked time, or today's session after its end.   |
| `running`  | Today, inside its own window.                                     |
| `missed`   | A past day with nothing tracked, or today's session after its end |
|            | with nothing tracked.                                             |
| `upcoming` | Today before its start, or any later day.                         |

A past day is never "running", whatever the clock says.

## Where missed work goes

`planBacklog` proposes a day for each session that did not happen. The budget is
the learner's study hours (`userSettings.studyHours`): a day takes what its
window still holds after the minutes already booked on it, a weekday with no
study hours takes nothing, and two sessions moved in one plan never land on the
same free minutes. The hour is kept, so a 10:00 session stays 10:00. Nothing is
dropped silently: a session with no room inside the horizon comes back as
left-over with the sentence that says so.

The read returns the plan; the page shows the sentence and a button that applies
the moves through the existing task update. A read never writes.

## Cards due

Due counts are bucketed by the learner's study day, so a card due at 23:30Z
belongs to the next day for a learner at UTC+2. A card that is three days
overdue keeps its own day rather than being folded into today: the point of the
count is to show how far behind the pile is.

## API

```
GET /api/tasks-schedule?days=31&lookback=1&zone=Africa/Cairo&dayStartHour=4
GET /api/tasks-schedule?days=30&from=2026-12-01&zone=Africa/Cairo
```

The response keeps the fields it had (`today`, `days[].blocks`, `days[].trackedMs`,
`overdue`) and adds `zone`, `dayStartHour`, `nowMinute`, `totals`, and per day
`dueCount`, `sessions`, `overlaps`, `missedCount`, `states`, `plannedMinutes`,
`past`. An overdue row gains `day` and `daysLate`.

`from`, or `lookback` for the relative form, opens the range on a day before
today, so work missed yesterday is shown on the day it was missed. The page asks
for `lookback=1`, which is why it shows yesterday above today.

## What the timeline shows

- A header line with the zone, the day-start hour, cards due today, missed
  sessions and overlaps, so a wrong zone is visible instead of silently
  shifting every row.
- Per day: due, missed and overlap badges, and each timed session with its own
  wall time, length and state.
- Yesterday is the first row when it has anything on it, so missed work is
  visible in place.
- An overlapping pair is named with the minutes it shares and a "Move to
  tomorrow" action that keeps the session's own hour.
- The overdue chips carry how many days late they are and a "Move to today"
  action, which uses the existing task update.
- Above the timeline, one line and one button move the missed sessions to the
  days that still have room, when the plan found any.

## Not covered

- No automatic repair of an overlap: the badge names the pair, and the offered
  move is one click the learner takes, not something a read does for them.
- Only the later session can be moved from the page; moving the earlier one means
  editing the task's due time directly.
- No hour for a date-only task, and no all-day row.
- The page is not typechecked on this box: the `@/ui` barrel and the
  `@learning-hub/core` barrel it reaches through `use-calendar-prefs` do not fit
  in 2 GB (a one-line probe importing `Badge` from `@/ui` is killed at 1677 MB
  peak). The core module and the handler are typechecked; the page is linted.
