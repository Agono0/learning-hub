# Chunk 30 — Capacities: linking, graph view, dates and daily notes

Scope: backlinks, block-based linking/transclusion, graph view, calendar and daily notes. Source: official docs (docs.capacities.io, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Backlinks and mentions

- Backlinks group at the bottom of each object in a "Backlinks" section (absent when empty); shown with surrounding context; default expanded/collapsed configurable in Settings > Editor. [V]
- Unlinked mentions (text matches of the object title without an explicit link) are a Pro/Believer feature; docs advise promoting a mention to a link only when the backlink would aid understanding ("link for meaning, not for volume"). [V]
- A filtered backlinks view can be saved as a query (+ Query) and embedded on the same page or in templates. [V]
- "Objects inside" section in the side panel browses linked/contained objects and jumps to exact positions. [V]
- Context is a task-only property linking a task to another object; it is the backbone of backlink-filtered task queries (e.g. open tasks linked to a person). [V]

## 2. Block-based linking and transclusion

- `((` opens block search anywhere in content; results show the containing object; Enter creates a block link. [V]
- Block menu > Copy > Copy block reference; pasting into an empty block embeds the block; pasting inside text creates a simple link. [V]
- Embedded blocks are transclusions: edits propagate to every instance; the original block shows a reference counter listing all referencing objects with exact-position navigation (bottom sheet on mobile). [V]
- After a subscription ends, existing block references keep working but new ones cannot be created. [V] (from subscriptions doc — block references are a paid feature)

## 3. Graph view

- Scopes: full space (left sidebar Graph on desktop/tablet; no full-space graph on phone), or scoped to a collection, tag, query, object-type dashboard, extended search, or single object (right panel follows left-side content). Full-space graph plays an expansion animation on desktop. [V]
- Semantics: nodes = objects, lines = explicit links; unlinked mentions are not drawn; property-based links can carry the property name as an edge label; body links appear unlabelled; tags and untitled objects render as "Untitled". [V]
- Single-object graphs center on the object with Show more/Show less expansion. [V]
- Controls: zoom, filter/display menu (show tag network, filter or exclude object types, show completed tasks, hide hub objects with many links, hide dates, hide indirect links, simplified graph — forced on above 24 objects except single-object graphs), PNG export. [V]
- In-graph topic search (narrow the space graph by term) is a Pro feature. [V]
- No graph exists for space home, dates, or templates ("Graph view not available"). [V]

## 4. Calendar and daily notes

- Calendar views: Month, Week, Three days, Day. Day view desktop tabs: the daily note, Date references (objects with a date property set to that day + mentions of the day in writing), Created today. Mobile uses a Timeline mode with per-category filters and time-positioned entries. [V]
- Calendar sidebar mini-month colors each day by daily-note state: white = none, grey = exists unreviewed, green = Reviewed. [V]
- Daily notes: one note per day, created on first open; Reviewed checkbox drives calendar colors and an "Unreviewed" dashboard section (can be turned off); per-day Wide layout; input integrations (WhatsApp, Raycast, email) append to today's daily note. Day/Week/Month are optional separate object types and do not replace the daily note. [V]
- Date links: `@`/`[[` > date picker inserts a reference to any date with optional time; these surface in the Day view Date references tab / mobile Timeline but deliberately do not appear as backlinks on the daily note. [V]
- Object types with a date property get a quick-add button in the calendar; creating from a calendar event with a template fills `{date:...}` placeholders. [V]
- Date picker: natural-language input (`in one month`, `next Wednesday`; `next week` = upcoming Monday, `next month` = the 1st); suggestions relative to today; `$start`/`$end` (or `$s`/`$e`) variables re-anchor relative phrases to a selected date; times via NLP (`now`, `in 1 hour`); ranges via End Date toggle (Cmd/Ctrl+R) with shift+click end adjustment; objects with ranges appear on every covered day; per-property settings can disallow time or range or make time required. [V]
- iOS tip: link to a past date from today's note to jump there (scrolling back is slow); the note is created if missing. [V]

## 5. Proposal-marked Learning Hub hints

- (proposal) Date references that surface in calendar views but stay out of the backlink list is a deliberate noise-reduction split worth copying.
- (proposal) A Reviewed checkbox on daily notes feeding calendar color-coding turns journaling into a lightweight review loop.
- (proposal) "Link for meaning, not for volume" as written product guidance shapes healthier graphs than raw backlink counts.
- (proposal) Reference counters on transcluded blocks with exact-position jump-backs make transclusion trustworthy.

## 6. Proposed acceptance checks

- [ ] An embedded block edit propagates to all instances and the counter lists every referrer.
- [ ] A date mention appears in the Day view but not in the daily note's backlinks.
- [ ] Graph view hides unlinked mentions and can label property edges.
- [ ] Simplified graph is forced above 24 objects on a scoped graph.

## 7. Overlap with delivered chunks

- Duplicates: backlinks/graph/transclusion overlap Obsidian (chunks 1, graph), Roam (chunk 19), Tana (chunk 24), Logseq; daily notes overlap Obsidian daily notes, Logseq journals, Roam daily notes. Distinct semantics counted: context-as-task-property, backlinks-to-query saving, calendar day-state color workflow, date references excluded from backlinks, NLP date picker with $start/$end re-anchoring, per-scope graph availability rules. Only those are counted as new.

## 8. Sources

- https://docs.capacities.io/raw/reference/backlinks.md [V]
- https://docs.capacities.io/raw/reference/block-based-linking.md [V]
- https://docs.capacities.io/raw/reference/graph-view.md [V]
- https://docs.capacities.io/raw/reference/dates-and-daily-notes.md [V]
- https://docs.capacities.io/raw/reference/subscriptions.md [V] (post-subscription block-ref behavior)
