> ORIGINAL IDEAS (proposals, separate count). Replacement copy, no duplicate credit. Religious and practice features such as Ramadan profiles and prayer-aware blocks are opt-in only, never inferred.

# Original idea lane, chunk 3: Hijri, local time zones, and religiously aware scheduling

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Calendar and time claims are cited with a full URL or marked UNCERTAIN.
- Timezone handling is per learner. Cairo appears only as a worked example of DST behavior, not as a default.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-C1 (original idea) Two calendars, one date type, explicit uncertainty

**Problem.** An Arabic-first study app serves learners who think in both Hijri and Gregorian dates. Holidays, Ramadan, exam seasons and personal goals are often named in Hijri, while classes, work and travel are Gregorian. A single stored date with a hidden conversion produces the classic failure: a goal set for "1 Ramadan" lands on a day the learner does not consider 1 Ramadan, because month starts differ by method and by country.

**Proposed behavior.**

- Store every dated object as an instant plus a display calendar, and store Hijri labels with the method that produced them: a calculation method (for example Umm al-Qura parameters), a local sighting convention, or a user-declared offset.
- Any Hijri-named deadline is stored as a window, not a point: the earliest and latest Gregorian day the label can fall on under the chosen method, with a default of plus or minus one day for sighting-based conventions.
- The UI shows the window when it matters ("1 Ramadan, expected around Feb 18, plus or minus a day"), and collapses to a single date only after the user confirms the month start.
- A conversion service returns all candidate Gregorian dates for a Hijri label, ranked, with the method and the reason for the ranking.
- Deadlines that fall inside a window are scheduled against the earliest candidate by default, so the learner is never late because of a late month start.

**Data.**

- `hijri_profile(user_id, method_id, country, sighting_offset_days, confirmed_month_starts[])`.
- `dated_object(id, instant_utc, display_calendar, hijri_label, window_start, window_end, method_id, confirmed)`.
- A versioned `hijri_method` table with parameters and a citation per method.

**UI.**

- A calendar view with a Gregorian grid and a Hijri overlay, and a small "method" badge that opens the profile.
- A month-start confirmation prompt at the end of each Hijri month, pre-filled with the computed candidate.

**API.**

- `GET /calendar/convert?hijri=1448-09-01&method=umm_al_qura` returns `{candidates[], method, notes}`.
- `PUT /users/{id}/hijri-profile` and `POST /calendar/confirm-month-start`.

**Risks and unresolved choices.**

- Methods disagree. The Umm al-Qura calendar is calculation-based, and its rule has changed over time; since AH 1423 it requires the geocentric conjunction to occur before sunset and moonset to occur after sunset at Mecca (https://en.wikipedia.org/wiki/Umm_al-Qura_calendar). A different community may use a different rule. The app cannot pick one silently for a user whose community differs.
- Sighting-based months are inherently uncertain in advance. A study plan that assumes a date is a plan with a known error bar; the product must decide whether to expose that or hide it.
- Storing confirmed month starts creates a per-user fact that can contradict a later correction. Unresolved: keep an append-only confirmation log rather than overwriting.
- Hijri arithmetic is not a simple modular conversion. Any implementation needs a tested library and a version pin, plus a regression suite of known dates.

**Grounding.**

- Umm al-Qura basis and rule changes: https://en.wikipedia.org/wiki/Umm_al-Qura_calendar

---

## OI-C2 (original idea) Goals anchored to a Hijri event, planned backwards with a safety margin

**Problem.** "Finish this juz before Ramadan" or "review the whole deck before the exam" are the goals learners actually set. A scheduler that only knows daily quotas will either pile work at the end or declare the goal met on a date that then moves. When the target date is itself uncertain, the plan inherits the uncertainty and the learner discovers it too late.

**Proposed behavior.**

- A goal can be anchored to a dated object (Hijri or Gregorian), and the planner computes a required daily load against the earliest plausible target date, then shows what the load would be against the latest.
- The plan displays a buffer line: the number of days of slack if the month starts late, and the number of extra items per day needed to keep that buffer.
- When the target moves (confirmed month start, changed method, rescheduled exam), the planner replans from the current progress and states what changed in one sentence.
- If the required load exceeds a learner-set ceiling, the planner proposes scope reduction (fewer new items, deferring optional decks) rather than silently raising the daily load.

**Data.**

- `goal(id, anchor_object_id, scope_query, progress_metric, ceiling_per_day, buffer_days)`.
- `plan_snapshot(goal_id, computed_at, target_window, required_per_day_early, required_per_day_late, slack_days)`.

**UI.**

- A goal card with a progress bar and a two-line forecast: "on the early date" and "on the late date".
- A change log for replans, with the reason and the delta.

**API.**

- `POST /goals/{id}/plan` returns the snapshot; `GET /goals/{id}/forecast` returns both date scenarios.
- `POST /goals/{id}/scope` to accept a proposed reduction.

**Risks and unresolved choices.**

- Progress metrics differ by content type (cards reviewed, verses memorized, pages read). A goal needs a metric that is meaningful and measurable; mixing metrics produces false progress.
- Replanning too often is noise. Unresolved: replan only on anchor change, method change, or a missed week, not daily.
- Buffer policy is a values choice. Some learners want zero slack; the app should default to slack but let them set zero, and then warn once when they hit it.

**Grounding.**

- Uncertainty in Hijri month starts, as in OI-C1: https://en.wikipedia.org/wiki/Umm_al-Qura_calendar

---

## OI-C3 (original idea) Ramadan and exam-season load shaping as an explicit, editable profile

**Problem.** A fixed daily review load ignores the year. During Ramadan, sleep, meals and prayer times move, and many learners study late at night. During exam weeks, the same learner may need the app to get out of the way. A scheduler that keeps pushing the same quota produces a backlog that then produces a guilt-driven cram, which is the opposite of spaced repetition.

**Proposed behavior.**

- The learner has a year profile with named periods (Ramadan, exam weeks, travel, intensive course months), each with a load multiplier, preferred study windows, and a rule for what happens to missed reviews (defer, compress, or drop).
- During a shaping period the scheduler changes introduction rate and review spread, and shows the effect in advance ("this period adds about 6 minutes per day if you keep the current plan").
- Missed reviews during a shaping period are logged as "deferred by profile", not as lapses, so the retention model is not polluted.
- The profile is editable at any time and the change is versioned, so a later analysis can tell which periods were shaped.

**Data.**

- `load_profile(user_id, period_id, start_date, end_date, calendar, multiplier, windows[], missed_policy)`.
- `schedule_event(..., shaped_by_profile_id)`.

**UI.**

- A year strip with the periods marked, and a preview of the next 14 days under the current profile.
- A one-tap "pause shaping" that keeps the profile but disables it for the rest of the period.

**API.**

- `PUT /users/{id}/load-profile/{period}`; `GET /schedule/preview?days=14&profile=current`.

**Risks and unresolved choices.**

- The effect of fasting and shifted sleep on study performance is a real question this file does not answer (UNCERTAIN). The design should be presented as user-controlled shaping, not as an evidence-based optimization.
- Periods are personal. Presets risk being wrong for a learner in a different country or with a different practice; presets should be editable starting points.
- Deferring reviews can create a cliff at the end of the period. Unresolved: ramp back over a week rather than resuming the full backlog on day one.
- Whether a "Ramadan preset" is appropriate at all for non-Muslim learners is a product scoping decision, not a technical one.

**Grounding.**

- No performance claim is made here. The Hijri timing of Ramadan depends on the calendar method, as in OI-C1.

---

## OI-C4 (original idea) Prayer-aware study blocks computed locally

**Problem.** Study blocks collide with prayer times. A reminder that fires at Maghrib, or a session that runs through Isha, is a small but repeated annoyance, and for some learners it is a reason to stop using the app. Hardcoding times does not work because prayer times depend on latitude, longitude and the date, and different communities use different calculation conventions.

**Proposed behavior.**

- The app computes prayer times on the device from the learner's coordinates and a chosen calculation method, with no network dependency, and caches the day's times.
- Study blocks are placed around a configurable exclusion window before and after each prayer, with a default that the learner can shrink to zero.
- The scheduler treats a prayer boundary as a soft break: a session in progress can finish the current card, then pauses.
- When the learner travels, coordinates change and times recompute; the app states the change once rather than silently shifting every block.

**Data.**

- `prayer_settings(user_id, method_id, asr_convention, exclusion_before_min, exclusion_after_min, high_latitude_rule)`.
- `prayer_cache(user_id, local_date, times_json, coords, method_id, computed_at)`.

**UI.**

- A day timeline showing study blocks and prayer markers, with the exclusion window visible as a shaded band.
- A settings page that names the method in plain language and links to what differs between methods.

**API.**

- `GET /prayer-times?date=&lat=&lon=&method=` returns times plus the method used and any high-latitude adjustment.
- `POST /schedule/recompute` after a location or method change.

**Risks and unresolved choices.**

- Calculation methods differ in the twilight angles used for Fajr and Isha, and conventions differ for Asr. The app must expose the method, not choose for the user. This file does not verify any specific angle values (UNCERTAIN); they must come from a cited source or a vetted library at implementation time.
- High-latitude locations have no true twilight on some dates, and different rules produce very different times. Unresolved: offer the common rules and default to "ask me" rather than guessing.
- Location permission and privacy: computing locally avoids sending coordinates, which is the right default, but the app still needs a location permission story.
- Prayer times are religiously meaningful, so a wrong time is worse than no time. Any computed time should be presented as an aid, with the method named.

**Grounding.**

- Prayer times are defined by daily astronomical phenomena and vary with latitude, longitude and local time: https://en.wikipedia.org/wiki/Prayer_times

---

## OI-C5 (original idea) Wall-clock schedules that survive DST and travel

**Problem.** A learner sets "review at 9 PM". If the app stores that as an offset from a fixed instant, the review moves by an hour when daylight saving starts or ends, and it moves again when the learner travels. Egypt, for example, reintroduced DST: in 2026 the clock changes on Apr 24 and Oct 30 (https://www.timeanddate.com/time/zone/egypt/cairo). The learner's timezone is a setting; Cairo is one worked example, not a default.

**Proposed behavior.**

- Every scheduled block stores a local wall time plus an IANA timezone, not a fixed UTC offset. Instants are derived at display and dispatch time from the current timezone database.
- On a spring-forward day, a wall time that does not exist is moved to the next valid time and flagged. On a fall-back day, a wall time that occurs twice uses the first occurrence and flags it.
- When the device timezone changes, the app asks once whether to keep wall times (a 9 PM study habit) or keep instants (a class at a fixed moment), and remembers the choice per schedule.
- A schedule crossing a DST boundary shows a preview of the affected week, so the change is visible before it happens.

**Data.**

- `schedule_block(id, local_time, tzid, keep_mode: 'wall'|'instant', created_tz_version)`.
- `tz_change_log(user_id, from_tz, to_tz, decided_mode, ts)`.

**UI.**

- A schedule editor that shows both the wall time and "your time now", and a DST badge on affected weeks.
- A travel prompt with the two options spelled out in examples.

**API.**

- `POST /schedule/blocks` with `{local_time, tzid, keep_mode}`; `GET /schedule/occurrences?from=&to=` returns resolved instants plus flags (`nonexistent`, `ambiguous`).
- `POST /schedule/relocate` with the chosen mode.

**Risks and unresolved choices.**

- Recurrence rules interact badly with DST. A rule like "every day at 00:30" will hit a nonexistent time on the spring-forward day in Egypt, where the jump is at midnight. The app needs a defined policy, not an exception.
- Timezone database updates ship with the OS or the app bundle. A stale database gives wrong times for countries that change rules. Unresolved: bundle a pinned tzdata with the app and update it on release.
- Learners who travel often may want both behaviors at once (habit for reviews, instant for a live class). The data model allows it per block, but the UI must not become a settings maze.

**Grounding.**

- Cairo DST dates for 2025 to 2029: https://www.timeanddate.com/time/zone/egypt/cairo
