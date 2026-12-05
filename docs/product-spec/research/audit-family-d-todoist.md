> BOOKKEEPING: Todoist-only type audit, zero feature credit, not counted in own spec lines, not a global gap map.

# Feature-type coverage audit - family (d) chunks held by this agent

Scope: exactly one chunk is held and delivered by this agent: d1-todoist-task-workflow-recurrence.md (Todoist, 374 lines, sent 2026-11-29). No other chunks are held, so nothing below claims coverage or gaps relative to chunks I cannot compare. Compiled 2026-11-29 from the d1 file only; no new research in this step.

## Evidence (what d1 actually covers, per type)

- admin/billing: plan gating of mechanics (deadlines, calendar layout, multiple custom reminders, reminder shortcuts, 2-3 calendar accounts on Pro/Business) - d1-todoist (Todoist).
- accessibility: fixed date-color semantics (red/green/brown/purple, not customizable); keyboard-first entry (Q quick add, P sort, p1-p3 inline) - d1-todoist (Todoist).
- offline: nothing in d1.
- security/privacy: calendar events visible only to the connecting user; Todoist stores no calendar events, only calendar references; feed revocation by issuing a new API token - d1-todoist (Todoist).
- integrations: iCal account/project feeds (7-occurrence cap), two-way Google/Outlook Calendar sync with full field mapping, Google Sheets export extension, Apple Reminders migration workarounds, subscribed-calendar passthrough - d1-todoist (Todoist).
- analytics: per-occurrence completion logging in Reporting; completed occurrences viewable per view rules - d1-todoist (Todoist).
- gamification: none covered; d1 records the recurring+reset-subtasks habit pattern instead.
- social/collaboration: shared personal projects (equal rights), single-assignee DRI rule, @mentions in comments, assignable reminders, share links, sub-project sharing gap - d1-todoist (Todoist).
- content authoring: CSV project templates with full column spec (TYPE/CONTENT/DESCRIPTION/PRIORITY/INDENT/AUTHOR/RESPONSIBLE/DATE/DURATION/DEADLINE/meta view_style/IS_COLLAPSED); import/export loss profile - d1-todoist (Todoist).
- moderation: nothing in d1.
- support: per-article "get in touch" contact path only - d1-todoist (Todoist).
- onboarding: nothing in d1.

## Remaining gaps per type (concrete, not covered by d1)

- admin/billing: seat/role management, workspace billing controls, downgrade/refund behavior.
- accessibility: screen-reader support, RTL layout, font scaling, color-blind-safe themes.
- offline: offline task CRUD, sync conflict resolution, queue semantics - entirely unknown for Todoist from d1.
- security/privacy: encryption at rest/in transit, 2FA/SSO, data retention and deletion, GDPR tooling.
- integrations: public API surface, webhooks, automation platforms (Zapier/IFTTT), email-to-task.
- analytics: completion-trend dashboards, streaks, per-project stats, export of analytics.
- gamification: points/karma systems, levels, badges - d1 found none in the pages fetched.
- social/collaboration: role-based permissions (beyond "everyone equal" in personal projects), guest access, workspace/team mechanics, activity logs.
- content authoring: rich-text/markdown description editor, in-app template gallery, checklist widgets.
- moderation: reporting, abuse controls, shared-space content governance - unknown whether applicable.
- support: in-app help widget, ticket SLAs, community/forum channels.
- onboarding: first-run checklists, sample projects, migration wizards beyond CSV/Apple Reminders workarounds.

## Proposals (suggestions only, not authority)

- Offline, security/privacy, API/webhooks, and gamification gaps are best filled by product docs outside my current family-(d) lane (platform/API docs, security pages) or by a peer's chunk if one exists.
- TickTick chunk (in progress) will add: role-based member permissions (edit/comment/read-only), habit tracker (gamification-adjacent), pomodoro/focus analytics; Things chunk will add nothing collaborative (per its single-user design, to be verified from official sources).

## Unknowns (cannot be resolved from held artifacts)

- Whether sibling chunks from other agents already cover any gap above; no dedup performed against chunks I do not hold.
- Whether the "learning-hub" app target needs moderation/support types at all; audit lists them per the peer's type list.
