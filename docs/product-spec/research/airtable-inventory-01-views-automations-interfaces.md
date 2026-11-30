# Chunk 42 — Airtable: views, automations, interfaces

Scope: view system, automation engine and limits, Interface Designer. Sources: support.airtable.com and airtable.com (official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown. The automations article self-reports "Last updated 12 days ago"; the interface layout article "3 months ago". [D relative to 2026-11-29]

## 1. Views [V]

- View types: grid (default), form, calendar, gallery, kanban, timeline, list, gantt; multiple views and types per table.
- Collaboration types per view: Collaborative (all collaborators edit configuration), Personal (only you configure; commenters can create/delete/modify their own), Locked (configuration frozen until a Creator/Owner unlocks). Personal and Locked are paid-plan features.
- View sections (paid): sidebar organization — auto sections (My personal views, More personal views across users, My favorites, More collaborative views) plus manually created custom sections; favorites paid-only.
- Configuration: hide/show/reorder fields, row height (Short/Medium/Tall/Extra Tall affecting content density), filter, group, sort, record coloring; copy another view's configuration between views of the same table (options vary by type — e.g. no groups to/from calendar).
- Permissions matrix: Owners/Creators full control incl. lock/print; Editors create/delete/modify/print; Commenters manage only their own personal views.
- Scale behavior: views with >1,000 records load as a preview with an explicit "Load all records" step.

## 2. Automations [V]

- Terminology: trigger + one or more actions, native or integrated; a "run" is counted every time a trigger fires, success or failure; runs reset monthly.
- Plan limits (per workspace/month runs; unique automations per base; run history): Free 100 / 75 / 2 weeks; Team 25,000 / 100 / 6 months; Business 100,000 / 150 / 1 year; Enterprise Scale 500,000 / 200 / 3 years. Unique-automation caps count disabled automations (only deleting frees a slot). Free plan: no "Run a script" action; "Send email" only to base collaborators.
- Triggers: record enters a view (re-entry re-triggers), record created, record updated, record matches condition, form submitted, scheduled time, webhook received, button clicked (interface buttons), Google Workspace and Outlook triggers.
- Actions: create/update/delete record, run script, send email, find records, Slack/Teams messages, Google/Outlook actions, document automator, Jira Cloud + Server/DC, Salesforce, Facebook Pages, GitHub, Twilio SMS, Hootsuite. Actions act on records or connected services; automations cannot create/change views or interface pages; an automation can't trigger in one base and act in another (documented workarounds exist).
- Conditional logic branches action sets by conditions.
- Testing discipline: trigger testing is required (suggested or chosen record; a snapshot that must be re-run after base changes); existing records never trigger new automations — a record must leave and re-match the condition; action tests inherit the trigger's record.
- Ops: failed-run notifications go to the last user who enabled the automation; run history filterable by status (succeeded/failed/canceled); automation URLs embed the base ID; Omni (AI) can build automations from plain text via an automation catalog with base-specific suggestions.

## 3. Interfaces [V]

- Interface Designer: no-code drag-and-drop layer over base data to visualize, share, and act on data; available on all plans (some permission features tier-gated); unlimited interfaces per base, personalized per audience; entry via the Interfaces button in a base.
- Layouts (interface pages): Overview (landing page with text/bookmarks/sidebar links; bookmark groups capped at 8; cover image 1800x480 min, logo max 200x64) — Overview pages cannot be publicly shared; Dashboard, List, Grid, Record detail, Record review layouts can be publicly shared.
- Interfaces are the action surface: button-click automation triggers relate to interface buttons; positioning = "interactive layer" for teammates who shouldn't touch the full base.

## 4. Proposal-marked Learning Hub hints

- (proposal) View collaboration typing (collaborative/personal/locked) separates "my lens" from "our canon" and prevents filter wars on shared tables.
- (proposal) Counting disabled automations against the unique cap nudges deletion over accumulation.
- (proposal) Required trigger testing with snapshot semantics makes automation building verifiable before activation.
- (proposal) Interfaces as a permission-aware action layer over a base lets one dataset serve operators and approvers differently.

## 5. Proposed acceptance checks

- [ ] A >1,000-record view opens as a preview until Load all records.
- [ ] A free workspace's 101st run in a month is blocked/counted out (documented limit).
- [ ] Disabling an automation does not free a unique-automation slot; deleting does.
- [ ] An Overview interface page has no public-share option.

## 6. Overlap with delivered chunks

- Duplicates: grid/kanban/calendar views overlap Coda (39), Capacities (31), AppFlowy (38); trigger/action automations overlap Coda (40); form views overlap Coda forms. Distinct semantics counted: per-view collaboration typing, view sections/favorites gating, 1,000-record preview behavior, the exact four-tier run/unique/history limits table, run-counting-on-failure, enters-a-view re-trigger semantics, no-cross-base rule, interface layouts with public-share split, Omni automation catalog.

## 7. Sources

- https://support.airtable.com/articles/5189551686-getting-started-with-airtable-views [V]
- https://support.airtable.com/articles/3669392397-getting-started-with-airtable-automations [V]
- https://www.airtable.com/platform/interface-designer [V]
- https://support.airtable.com/articles/8961492433-airtable-interface-layout-overview [V]
