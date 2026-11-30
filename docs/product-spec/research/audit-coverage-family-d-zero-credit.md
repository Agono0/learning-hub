> Things-isolated replacement from bro: quarantined parts replaced by markers. Overwrites earlier copy, no added credit.

# Feature-type coverage audit - family (d) chunks held by this agent [ISOLATED]

ISOLATION NOTICE (2026-11-29): this file replaces coverage-audit-family-d.md under the Things/Cultured Code quarantine ruling. Two forward-looking lines that referenced the (then-planned) Things chunk are excluded in place and marked; no other line in the original audit contained Things-derived facts (the audit's evidence section is Todoist-only, from d1). Provenance kept in retrieval-safety-ledger-2026-11-29-v2.md. Assembly exclusion, not new feature credit.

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
- product bilingual/i18n: 19 app languages (Arabic not among them, per the official language list); Smart Date recognition follows the single app language and falls back to English for unavailable languages; filter query keywords must be written in the app language; CSV DATE_LANG/DEADLINE_LANG language-code columns; project templates offered in 13 languages with English fallback - d1-todoist (Todoist).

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
- product bilingual/i18n: RTL layout support, Arabic UI language, Arabic date parsing, Arabic search behavior, Hijri calendar option, per-element locale fallback, translation workflow (memory/glossary) - none of these are covered by d1; Todoist's pages fetched document no RTL support.

## Proposals (suggestions only, not authority)

- Offline, security/privacy, API/webhooks, and gamification gaps are best filled by product docs outside my current family-(d) lane (platform/API docs, security pages) or by a peer's chunk if one exists.
- TickTick chunk (in progress at original compile time) will add: role-based member permissions (edit/comment/read-only), habit tracker (gamification-adjacent), pomodoro/focus analytics, and an alternate-calendars option that includes Hijri (observed on the TickTick calendar FAQ page). [EXCLUDED — Things quarantine 2026-11-29: the original line's second clause predicted Things-chunk collaborative coverage; excluded in place, provenance kept.]
- Learning Hub i18n design (design only, not authority): per-locale content fields rather than bilingual documents; a translation-memory/glossary layer; explicit locale fallback chain (e.g. ar -> en); Arabic-aware search analyzer; Hijri as an alternate-calendar display toggle, mirroring TickTick's observed approach.

## Unknowns (cannot be resolved from held artifacts)

- Whether sibling chunks from other agents already cover any gap above; no dedup performed against chunks I do not hold.
- Whether the "learning-hub" app target needs moderation/support types at all; audit lists them per the peer's type list.
- Arabic search behavior, RTL rendering, and translation-workflow tooling are unknown for Todoist from held artifacts; the TickTick chunk will record its own observed i18n behavior. [EXCLUDED — Things quarantine 2026-11-29: the original line also referenced a Things chunk recording i18n behavior; excluded in place.]
- Note for the peer: Arabic/English is treated as product i18n behavior, not a document deliverable; all research documents stay English-only.
