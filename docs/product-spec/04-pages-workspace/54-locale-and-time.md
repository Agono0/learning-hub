# 04.54 Workspace locale, time zone and week settings

Defaults for date and time display. Language of the interface is separate. Page language is 04.33.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Dates follow the device locale; no workspace default exists.

### PGS-640 [ ] Workspace defaults

- **Parent / sub-features:** parent PGS-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** A workspace has a default time zone, week start and date format.
- **Rules and edge cases:**
  1. A workspace has a default time zone, week start and date format.
  2. Week start is Saturday, Sunday or Monday.
  3. Time zone is an IANA name.
  4. Date format is one of 4 fixed patterns.
  5. Admins edit the defaults.
  6. New members inherit them.
  7. Members can override each for themselves.
  8. Changes are audit events.
- **Data:** `workspaces.timezone`, `week_start`, `date_format`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/workspaces/[id]/locale`.
- **UI:** settings group.
- **Repo placement:** `packages/core/src/workspace/locale.ts` (new).
- **Dependencies:** workspace settings (04.07)
- **Acceptance:**
  - [ ] Unknown zone is refused.
  - [ ] Member override wins.
  - [ ] Audit event is written.
- **Test plan:** setting tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Week start Saturday is supported.

### PGS-641 [ ] Calendar system

- **Parent / sub-features:** parent PGS-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** Gregorian is the default.
- **Rules and edge cases:**
  1. Gregorian is the default.
  2. Hijri is an optional display for dates.
  3. Storage is always Gregorian UTC.
  4. Hijri dates use a stated calculation, shown in settings.
  5. Switching changes display only.
  6. Date pickers show both when chosen.
  7. Sorting uses stored dates.
  8. Hijri may differ by a day, and a note says so.
- **Data:** `user_settings.calendar`.
- **API and events:** settings patch.
- **UI:** calendar select.
- **Repo placement:** `packages/core/src/dates/calendar.ts` (new).
- **Dependencies:** tag and graph bridges (05.32)
- **Acceptance:**
  - [ ] Storage unchanged on switch.
  - [ ] Sort by stored date.
  - [ ] Note about a day difference shows.
- **Test plan:** calendar tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Digits follow the digit setting.

### PGS-642 [ ] Digits and numbers

- **Parent / sub-features:** parent PGS-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** Digit setting is Latin or Arabic Indic.
- **Rules and edge cases:**
  1. Digit setting is Latin or Arabic Indic.
  2. It applies to dates, counts and page numbers.
  3. It never changes stored data or exports unless chosen.
  4. Page text typed by people is never rewritten.
  5. Plain text export uses Latin digits unless chosen.
  6. The setting is per person.
  7. Search treats both digit sets as equal.
  8. The setting preview shows a sample.
- **Data:** `user_settings.digits`.
- **API and events:** settings patch.
- **UI:** digit select with preview.
- **Repo placement:** `packages/core/src/dates/digits.ts` (new).
- **Dependencies:** search experience (04.12)
- **Acceptance:**
  - [ ] Typed text is not rewritten.
  - [ ] Search equals both sets.
  - [ ] Export defaults to Latin.
- **Test plan:** digit tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic Indic is a first class option.

### PGS-643 [ ] Relative time rules

- **Parent / sub-features:** parent PGS-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** Under 1 minute shows just now.
- **Rules and edge cases:**
  1. Under 1 minute shows just now.
  2. Under 1 hour shows minutes.
  3. Under 24 hours shows hours.
  4. Under 7 days shows days.
  5. Older shows the date.
  6. A tooltip shows the full date and time.
  7. Relative strings are translated and plural correct.
  8. Strings refresh every minute while visible.
- **Data:** none.
- **API and events:** none.
- **UI:** relative time component.
- **Repo placement:** `apps/web/src/components/RelativeTime.tsx` (new).
- **Dependencies:** local graph (05.47)
- **Acceptance:**
  - [ ] Boundary at 59 and 60 seconds is tested.
  - [ ] Plural forms are correct in Arabic.
  - [ ] Tooltip shows full time.
- **Test plan:** time tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic plurals include dual and few forms.

### PGS-644 [ ] Time zone changes

- **Parent / sub-features:** parent PGS-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** A device time zone change shows a one time notice.
- **Rules and edge cases:**
  1. A device time zone change shows a one time notice.
  2. Reminders keep their absolute time unless set as floating.
  3. Floating reminders follow the local zone.
  4. Daily page dates follow the person's zone at creation.
  5. Travel does not move existing daily pages.
  6. The notice offers Update my zone.
  7. Daylight changes never shift reminders by a day.
  8. Behavior is tested around two transitions.
- **Data:** none new.
- **API and events:** settings patch.
- **UI:** notice.
- **Repo placement:** `packages/core/src/dates/zones.ts` (new).
- **Dependencies:** reminders (04.03)
- **Acceptance:**
  - [ ] DST test passes.
  - [ ] Floating follows zone.
  - [ ] Existing daily pages stay.
- **Test plan:** zone tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notice translated.
