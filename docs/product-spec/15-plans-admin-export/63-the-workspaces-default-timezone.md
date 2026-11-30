# 15.63 The workspace's default timezone

Header: repo read at branch head `420ecfe8` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the workspace's one default clock: the timezone scheduled things fall back to when nothing more specific is set. The billing timezone is BIL-003 in `07-billing-hygiene-and-support.md` (a separate, stricter clock for money); the day boundary for studying is 10's `27-timezones-and-the-day-boundary.md` (TZP-001's family, per learner); the digest's hour is `14-forms-sites-automations/56-a-daily-digest-of-responses.md` (DDG-001's family), which cites this file's default.

Read in the tree before writing:

- BIL-003's billing timezone is deliberately separate: money has its own clock with its own change rules, and this file never touches it, because merging the two clocks is how invoices change days.
- TZP-001's family keeps the learner's day boundary per learner; the workspace default never overrides a person's own zone, because people travel and the workspace does not.
- WCR-003's first-run defaults come from one place; the workspace default timezone is one of those defaults, set at creation from the creator's zone, changeable after, with the change rules this file states.

### WTZ-001 The workspace has one default timezone, set at creation from the creator, changeable by an owner, shown wherever it applies

- **Parent / sub-features:** root of 15.63. Children WTZ-002 (what reads it), WTZ-003 (changing it).
- **What it does:** The workspace carries a default timezone; it is set at creation from the creator's zone, shown in the workspace settings, and used by every workspace-level schedule that has no more specific zone.
- **Rules and edge cases:**
  - 1. The default is set at creation from the creator's own zone, stated on the creation screen (WCR-001's family), because a guessed zone corrected later is better than a demanded answer at the wrong moment, and the screen says which it guessed.
  - 2. The zone is a named IANA zone, never an offset, per the same rule every file in this repo follows, because "+2" does not know when Cairo changes its clocks and "Africa/Cairo" does.
  - 3. Every surface that relies on the default names it where it applies: the digest's hour (DDG-001's family), workspace automations (AUE-001's family's scheduled triggers), and any workspace-level schedule, because a schedule whose zone is implicit is a schedule nobody can audit.
  - 4. The default never overrides a person's own zone: members see times in their own zone with the workspace's zone named where it matters, per TZP-001's per-person rule, because "9 AM workspace time" is a fact and "9 AM" is an argument.
  - 5. The billing timezone (BIL-003) is untouched by this setting and the settings screen says so in one line, because the two clocks serve different laws.
  - 6. A test creates a workspace and asserts the guessed zone with its note.
  - 7. A test asserts a member's own zone wins on their screens.
  - 8. A test asserts the billing line.
- **Data:** `workspaces.default_tz` (`new` column), migration number placeholder.
- **API and events:** the workspace settings write path. Events `workspace.timezone_changed`.
- **UI:** the timezone field in workspace settings with the billing note.
- **Repo placement:** core `packages/core/src/workspaces/timezone.ts` (`new`), tests (`new`).
- **Dependencies:** WCR-001, WCR-003, BIL-003, TZP-001.
- **Acceptance:**
  - [ ] A named zone, guessed at creation with a note.
  - [ ] Named wherever it applies.
  - [ ] Personal zones always win for people.
  - [ ] The billing clock is separate, stated.
- **Test plan:** a creation test; a personal-zone test; a billing test.
- **Sources:** our design.
- **Baseline:** `[ ]` no workspace default zone exists; BIL-003 covers billing only.
- **Arabic and RTL:** The field and notes are translated; zone names stay canonical.

### WTZ-002 Scheduled workspace things read the default when they have no zone of their own, and each says which it uses

- **Parent / sub-features:** WTZ-001. Children WTZ-002.1 (the readers), WTZ-002.2 (the display rule).
- **What it does:** The digest hour, scheduled automations and any workspace-level schedule fall back to the default when they carry no zone of their own; each such surface names the zone it uses.
- **Rules and edge cases:**
  - 1. A schedule with its own stated zone keeps it, always: the default is a fallback, never an override, per the fallback rule of WCR-003's defaults, because a specific choice outranks a general one everywhere in this product.
  - 2. Each scheduled surface names the zone it will use at display time, per DDG-001's rule that the hour and its zone travel together, because a schedule that hides its zone hides its meaning.
  - 3. Daylight-saving transitions follow the named zone's rules: a schedule at 9 AM in a zone that springs forward still fires at 9 AM local, and nonexistent or repeated local times resolve by a stated rule, because a schedule that fires an hour off twice a year is a schedule that lies twice a year.
  - 4. Member-facing scheduled things that belong to a person (their own digest, their own reminders) use the person's zone, per TZP-001, and this file's default never reaches them, because the workspace's clock is for the workspace's things.
  - 5. A test sets a schedule with and without its own zone and asserts the fallback and the override.
  - 6. A test crosses a DST boundary with a fixed clock and asserts the stated resolution.
- **Data:** none beyond WTZ-001.
- **API and events:** none.
- **UI:** the zone label on each scheduled surface.
- **Repo placement:** core `packages/core/src/workspaces/timezone.ts` (`new`), tests (`new`).
- **Dependencies:** WTZ-001, DDG-001, AUE-001, WCR-003.
- **Acceptance:**
  - [ ] Fallback only, never an override.
  - [ ] Every schedule names its zone.
  - [ ] A stated DST resolution rule.
  - [ ] Personal schedules use personal zones.
- **Test plan:** a fallback test; a DST test.
- **Sources:** our design.
- **Baseline:** `[ ]` no fallback rule exists.
- **Arabic and RTL:** The zone labels are translated.

### WTZ-003 Changing the default states what shifts and what does not, and existing schedules keep their behavior

- **Parent / sub-features:** WTZ-001. Children WTZ-003.1 (the change screen), WTZ-003.2 (the record).
- **What it does:** An owner can change the default; the change screen states which schedules will shift (those reading the default) and which will not (those with their own zone, and the billing clock), before saving.
- **Rules and edge cases:**
  - 1. The change screen lists, live, what reads the default and will shift: the digest hour, each scheduled automation without its own zone, because a zone change is a schedule change for everything that reads it, and the owner should meet that list before saving it.
  - 2. Schedules with their own zone are listed as unaffected, and the billing timezone is named as unaffected (BIL-003's separate clock), because the two lists together are the whole truth of the change.
  - 3. The change writes the audit view (PRM-040) with actor, time, the old zone and the new zone, because a clock change that moves a hundred schedules is an admin event with a blast radius.
  - 4. Schedules that shift do so from the next fire: nothing retro-fires for times that passed in the old zone's reading, stated on the screen, because catching up missed fires after a zone change is how a digest sends six times in a morning.
  - 5. A test changes the zone and asserts the two lists, the audit entry and the no-catch-up rule.
  - 6. A test asserts the billing clock is untouched.
- **Data:** the zone column (WTZ-001).
- **API and events:** the workspace settings write path. Events covered by `workspace.timezone_changed`.
- **UI:** the change screen with its two lists.
- **Repo placement:** core `packages/core/src/workspaces/timezone.ts` (`new`), tests (`new`).
- **Dependencies:** WTZ-001, WTZ-002, PRM-040, BIL-003.
- **Acceptance:**
  - [ ] A live list of what shifts.
  - [ ] The unaffected are listed too.
  - [ ] Audited with old and new zones.
  - [ ] No retro-firing.
- **Test plan:** a change test; a no-catch-up test.
- **Sources:** our design.
- **Baseline:** `[ ]` no change behavior exists.
- **Arabic and RTL:** The lists are translated.
