# 08.02 Study stats and journal

**Status:** reachable - `packages/core/src/focus/session-integrity.ts` exists and the import graph reaches it; `packages/core/tests/focus-session-integrity.test.ts` imports it; not driven in a browser.

Research: `../research/wonderspace-inventory-05-stats-journal.md` (account-gated, Journal mostly undocumented, Today chart a dated vendor description). The reporting and integrity ideas below are shared design proposals for Learning HUB, not WonderSpace parity. Sync and plan semantics there are unknown and are not assumed.

## What exists

Analytics page with retention, heatmap and forecast (`apps/web/app/analytics`), focus sessions, streaks and leagues (`packages/core/src/gamification`), weekly learning score, and a dashboard analytics glimpse widget.

### STS-001 [ ] Focus time stats with honest data

Source: WonderSpace (stats and Today chart, dated), Learning HUB (focus sessions)
Priority: P1 Effort: M Depends on: LRN-006
Summary: Today, week, month and all-time focus minutes with a breakdown by page, tag, course and time of day, computed from stored sessions.
Acceptance:

- Totals equal the sum of stored sessions exactly (tested with fixtures including midnight-spanning sessions split by local day).
- Sessions shorter than a configurable minimum (default 5 minutes) are shown but flagged "not counted" for streaks, never silently dropped.
- The chart has a text table alternative and meets contrast rules in both modes.
  Sub-features:
- [ ] STS-001.1 Aggregation functions in core with tests.
- [~] STS-001.2 Breakdown by page, tag, course, hour. Built in
  `packages/core/src/focus/stats-breakdown.ts`: `breakdownByPage`, `breakdownByCourse` and
  `breakdownByTag` sum stored seconds and round once per bucket, so a breakdown cannot disagree
  with the header above it; a session with no page or course lands in a named `none` bucket instead
  of disappearing; a session under the minimum (five minutes by default) is counted and flagged
  with `isShortSession`, never silently dropped; a tag bucket counts a session once per distinct
  tag, so tag buckets can add up to more than the total and page and course buckets cannot. Hours
  are already served by `bestHours` in `stats.ts`. Tests:
  `packages/core/tests/focus-stats-breakdown.test.ts`. Open: the chart components and their data
  table toggle (STS-001.3).
- [ ] STS-001.3 Chart components with a data table toggle.
- [ ] STS-001.4 Hijri and Gregorian month boundaries (Hijri optional).

### STS-002 [ ] Reports and exports

Source: general design proposal
Priority: P2 Effort: M Depends on: STS-001, COL-051
Summary: Weekly and monthly reports as a page the learner owns (a normal page with blocks and charts), exportable as PDF, CSV or Markdown. Nothing is sent to a server.
Acceptance:

- A report is generated from local data only and can be regenerated deterministically for a past week.
- CSV export contains raw rows and a header with units; no personally identifying data beyond what the learner sees.
  Sub-features:
- [ ] STS-002.1 Report generator.
- [ ] STS-002.2 Export formats.
- [ ] STS-002.3 Scheduled weekly report (opt-in) with a local notification.

### STS-003 [ ] Integrity of stats and goals

Source: general design proposal
Priority: P2 Effort: S Depends on: STS-001
Summary: Goals (minutes per day, reviews per day) with fair streak rules: a rest day token, timezone-change handling and no retroactive edits without an audit entry.
Acceptance:

- Changing timezone never breaks a streak by itself (day boundaries are evaluated in the timezone each session was recorded in).
- Manual session edits are logged with before and after values and are excluded from league points.
- **Baseline:** `[x]` `packages/core/src/focus/audit/edit-audit.ts` holds the append-only log (a duplicate id is refused, so an earlier entry cannot be rewritten), the before and after value of every field that actually changed with an unchanged edit producing no entry, the chain check that catches an edit made off the log, the league exclusion for a hand edit and for a correction while an import does not exclude, the summary of count, fields and edit window, and the notice carrying a count and field names rather than a sentence so the copy stays in the catalog; the note is referenced by id and never copied into the log. The record screen, the league read and the strings are not built.
  Sub-features:
- [ ] STS-003.1 Rest day tokens.
- [~] STS-003.2 Timezone-aware day boundaries. Core rules are built in
  `packages/core/src/focus/session-integrity.ts`: `recordedDayKeys` reads each session's day in
  the zone it was recorded in and leaves out a record whose zone cannot be known, so a move
  between zones cannot break a streak by itself, and `streakLength` counts the run back from a
  given day. Open: the timezone-change prompt and the streak card that reads it.
- [~] STS-003.3 Audit log for manual edits. `manualEditAudit` builds the audit row with the
  before and after values and marks the session `excludedFromLeague`, and `leagueSeconds` leaves
  those sessions out of league points. Open: the stored audit table and the edit screen that
  writes it.
- [ ] STS-003.2 Timezone-aware day boundaries.
- [x] STS-003.3 Audit log for manual edits.

### STS-004 [ ] Study journal

Source: WonderSpace (Journal, mostly undocumented), Obsidian and Logseq (daily notes and journals)
Priority: P2 Effort: M Depends on: PGS-001, daily pages
Summary: A daily journal page created from a template with prompts (what did I learn, what was hard, what next), linked to that day's focus sessions and reviewed cards. Entries are ordinary pages, so search, tags and export work unchanged.
Acceptance:

- The day's page is created lazily at first open and is never created twice for one local date (deterministic id from the date).
- Prompts are editable; deleting all prompts is allowed.
- Privacy: journal pages are excluded from AI features and shared materials unless the learner opts a page in.
  Sub-features:
- [ ] STS-004.1 Daily page and template.
- [ ] STS-004.2 Session and review links.
- [ ] STS-004.3 Privacy defaults.
- [ ] STS-004.4 Mood and energy optional properties feeding CircadianAlertness (existing studio).

Research input: `../research/quarantine/duolingo-inventory-01-mechanics.md` (QUARANTINED, no credit). Only the distinct mechanics (freeze, repair, cohorts, tournaments) are relevant to us, and its XP examples are not a universal rate table.

Research input (QUARANTINED Khan-derived file, no credit, not relied on): `../research/quarantine/khan-inventory-01-mastery-progress.md`. Keep effort rewards separate from mastery evidence in our own stats. Its percentages and country revisions are dated observations, not policy.

Research input: `../research/coursera-edx-inventory-01-progress-certificates.md` (progress and certificates; deadline, payment and certificate-hours exceptions apply).
