> Things-isolated replacement from bro: quarantined parts replaced by markers. Overwrites earlier copy, no added credit.

# Coverage map — held files d1, d2, d4, d5 [ISOLATED] (review artifact, zero feature credit)

ISOLATION NOTICE (2026-11-29): this file replaces coverage-map-family-d-v2.md under the Things/Cultured Code quarantine ruling. d3 and d6 are excluded in full; every Things-derived cell below is replaced in place with an exclusion marker rather than silently removed, so the history of what was excluded stays visible. Provenance is kept in retrieval-safety-ledger-2026-11-29-v2.md (culturedcode.com section). Todoist/TickTick evidence is independently sourced (todoist.com, ticktick.com) and unchanged. This is an assembly exclusion, not new feature credit.

Compiled 2026-11-29 from the files this agent holds and delivered: d1 Todoist task workflow (374 lines), d2 TickTick task workflow (398), d4 Todoist analytics/admin-billing/security-privacy (166), d5 TickTick same (145). [EXCLUDED from this inventory: d3 Things task workflow (223) and d6 Things analytics/admin-billing/security-privacy (115) — quarantine ruling 2026-11-29; provenance kept, no credit or reuse.] Dedup is possible only against held files; sibling agents' chunks are unknown to me. This artifact claims no feature credit; it inventories what is already covered.

## A. Mechanics already covered (do not re-research)

### Task/date model

- Recurrence engines: Todoist NL due-date rules + completion regeneration (d1); TickTick repeat incl. from-completion (d2). [Things cell EXCLUDED — quarantine 2026-11-29]
- Date semantics: Todoist date vs deadline vs duration/time-blocking (d1). [Things cell EXCLUDED — quarantine 2026-11-29]
- Completing recurring tasks; sub-task reset on completion (d1); recurring completion logging semantics (d4).
- Natural-language dates: Todoist Smart Date + per-language behavior (d1); TickTick NLP/smart recognition (d2). [Things cell EXCLUDED — quarantine 2026-11-29]
- Priorities: Todoist P1-P4 (d1); TickTick priority levels (d2). [Things cell EXCLUDED — quarantine 2026-11-29]
- Subtasks/structure: Todoist sub-tasks (d1); TickTick multilevel subtasks (d2). [Things cell EXCLUDED — quarantine 2026-11-29]
- Filters/querying: Todoist filter query language (d1); TickTick smart lists/filters (d2).
- Reminders: Todoist time/location/custom reminders, plan gating (d1); TickTick multiple/constant reminders (d2). [Things cell EXCLUDED — quarantine 2026-11-29]
- Kanban/board, grouping/sorting (d2); Eisenhower Matrix (d2); Timeline/Gantt-lite (d2); calendar layouts/feeds/two-way Google sync (d1, d2). [Things read-only Apple Calendar mirror cell EXCLUDED — quarantine 2026-11-29]
- Focus/pomodoro (d2); habit tracker (d2).
- Capture: Todoist quick add/email (d1); TickTick capture channels (d2). [Things cell EXCLUDED — quarantine 2026-11-29]
- Sharing/assignment: Todoist shared projects, assignees, comments (d1); TickTick shared lists, member roles, 29-member cap (d2). [Things cell EXCLUDED — quarantine 2026-11-29]
- Import/export: Todoist CSV templates + Google Sheets export (d1); TickTick backup/import + calendar subscriptions (d2). [Things cell EXCLUDED — quarantine 2026-11-29]

### Analytics / admin-billing / security-privacy (d4, d5)

- Todoist: Insights widgets, Productivity goals/streaks/Karma, Reporting log + Markdown export; plans/prices/refunds/downgrade profile/dunning/admin roles; TLS+at-rest encryption, TOTP 2FA, SOC2 II, retention/90-day backups, GDPR rights, deletion flow (d4).
- TickTick: Focus Statistics, Habit Review; Premium $49.99/yr, limits table, 14-day refunds, invoice/refund exclusion, gift cards, expiry retention; AWS at-rest encryption, 72h breach notice, two-step verification, 90-day backup retention (d5).
- [Things row EXCLUDED in full — quarantine 2026-11-29]

### i18n / Arabic-RTL observations recorded

- Todoist: 19 app languages, no Arabic; Smart Date follows app language; RTL not found (d1).
- TickTick: alternate calendars incl. Hijri (d2); Arabic otherwise unknown.
- [Things row EXCLUDED in full — quarantine 2026-11-29]

## B. Mechanic classes NOT covered by any non-quarantined held file

- Task dependencies (predecessor/successor, blocking) — absent from Todoist/TickTick as fetched. [The original line also asserted absence from Things as fetched; that assertion relied on quarantined material and is EXCLUDED — quarantine 2026-11-29]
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
