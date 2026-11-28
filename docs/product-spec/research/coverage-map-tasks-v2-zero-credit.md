> BOOKKEEPING: task coverage map v2 (46 lines), zero credit.

# Coverage map — held files d1-d6 (review artifact, zero feature credit)

Compiled 2026-11-29 from the six files this agent holds and delivered: d1 Todoist task workflow (374 lines), d2 TickTick task workflow (398), d3 Things task workflow (223), d4 Todoist analytics/admin-billing/security-privacy (166), d5 TickTick same (145), d6 Things same (115). Dedup is possible only against these held files; sibling agents' chunks are unknown to me. This artifact claims no feature credit; it inventories what is already covered so that Asana, Linear, and Microsoft To Do research below adds only new mechanics.

## A. Mechanics already covered (do not re-research)

### Task/date model

- Recurrence engines: Todoist NL due-date rules + completion regeneration (d1); TickTick repeat incl. from-completion (d2); Things template+copies, after-completion vs regular, pause/resume/stop, complete-early, Make Exception/Update Rule (d3).
- Date semantics: Todoist date vs deadline vs duration/time-blocking (d1); Things When (start date) vs Deadline, default lists, This Evening, hibernation (d3).
- Completing recurring tasks; sub-task reset on completion (d1); recurring completion logging semantics (d4).
- Natural-language dates: Todoist Smart Date + per-language behavior (d1); TickTick NLP/smart recognition (d2); Things 8-language NL parser with grammar table (d3).
- Priorities: Todoist P1-P4 (d1); TickTick priority levels (d2); Things tags-as-priority workflow incl. inheritance, filter bars, AND multi-tag (d3).
- Subtasks/structure: Todoist sub-tasks (d1); TickTick multilevel subtasks (d2); Things checklists/headings/areas + paste-to-structure with 100-row cap (d3).
- Filters/querying: Todoist filter query language (d1); TickTick smart lists/filters (d2).
- Reminders: Todoist time/location/custom reminders, plan gating (d1); TickTick multiple/constant reminders (d2); Things single start-date reminder, snooze presets, no deadline reminders (d3).
- Kanban/board, grouping/sorting (d2); Eisenhower Matrix (d2); Timeline/Gantt-lite (d2); calendar layouts/feeds/two-way Google sync (d1, d2); read-only Apple Calendar mirror (d3).
- Focus/pomodoro (d2); habit tracker (d2).
- Capture: Todoist quick add/email (d1); TickTick capture channels (d2); Things Quick Entry/Share Sheet/paste/Mail to Things/URL scheme/Shortcuts (d3).
- Sharing/assignment: Todoist shared projects, assignees, comments (d1); TickTick shared lists, member roles, 29-member cap (d2); Things collaboration absence, deprecated Contacts (d3, upgraded to explicit statements in d6).
- Import/export: Todoist CSV templates + Google Sheets export (d1); TickTick backup/import + calendar subscriptions (d2); Things import from Reminders/MS To Do, URL-scheme JSON (d3).

### Analytics / admin-billing / security-privacy (d4-d6, all three products)

- Todoist: Insights widgets, Productivity goals/streaks/Karma, Reporting log + Markdown export; plans/prices/refunds/downgrade profile/dunning/admin roles; TLS+at-rest encryption, TOTP 2FA, SOC2 II, retention/90-day backups, GDPR rights, deletion flow (d4).
- TickTick: Focus Statistics, Habit Review; Premium $49.99/yr, limits table, 14-day refunds, invoice/refund exclusion, gift cards, expiry retention; AWS at-rest encryption, 72h breach notice, two-step verification, 90-day backup retention (d5).
- Things: contractual no-analytics stance; one-time per-platform purchase, App Store exclusivity, trial read-only expiry, Apple-only refunds, Family Sharing; 2048-bit transit + AES-256 at rest, GDPR claim, sync architecture/conflict merge, privacy rights, no 2FA found (d6).

### i18n / Arabic-RTL observations recorded

- Todoist: 19 app languages, no Arabic; Smart Date follows app language; RTL not found (d1).
- TickTick: alternate calendars incl. Hijri (d2); Arabic otherwise unknown.
- Things: NL parser supports 8 languages, no Arabic; RTL unknown (d3).

## B. Mechanic classes NOT covered by any held file (candidates for Asana/Linear/MS To Do)

- Task dependencies (predecessor/successor, blocking) — absent from Todoist/TickTick/Things as fetched.
- Approval-type tasks / review states.
- Milestones as a first-class object.
- Custom fields on tasks.
- Form-based task intake (structured request forms).
- Rules/automation engines (trigger-action workflows inside the product).
- Multi-homing (one task living in multiple projects).
- Workload/capacity views; portfolios/goals layers above projects.
- Sprint/cycle planning; estimates/points; triage inboxes; workflow state machines (custom statuses); auto-close/auto-archive rules; SLA contracts.
- "Planned day" suggestion engines (auto-proposed daily queue); flagged-email-to-task integration; assigned-to-me aggregation across a suite.
- Suite-level identity/admin (SSO, SCIM, org-wide export) for the new products.

Class assignment: raw = facts quoted from official pages; distinct = verified against this map; proposal = design-only; audit = this file. All new chunks will dedup against this map only and say so.
