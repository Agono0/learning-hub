# 05.57 Link counters on notes

**Status:** reachable - `packages/core/src/knowledge/counts.ts` exists and the import graph reaches it; `packages/core/tests/link-counts.test.ts` imports it; not driven in a browser.

Small counts of incoming and outgoing links shown in lists and headers.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Counts exist only inside the backlinks panel.

### KNW-700 [ ] Counter definitions

- **Parent / sub-features:** parent KNW-700. Children .1 rules, .2 states, .3 errors.
- **What it does:** Incoming counts distinct source notes, not link occurrences.
- **Rules and edge cases:**
  1. Incoming counts distinct source notes, not link occurrences.
  2. Outgoing counts distinct target notes.
  3. Embeds and relations are counted by kind and in a total.
  4. Trashed notes are excluded.
  5. Unreadable sources are excluded.
  6. Self links are excluded.
  7. Counts equal the backlinks panel.
  8. Counts are exact.
- **Data:** `note_link_counts(note_id, in_n, out_n)` is a cache. New migration, number assigned at implementation.
- **API and events:** `GET /api/notes/[id]/counts`.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge/counts.ts` (new).
- **Dependencies:** relation edges (05.40), link index pipeline (05.12)
- **Acceptance:**
  - [ ] Self links excluded.
  - [ ] Matches panel.
  - [ ] Trashed excluded.
- **Test plan:** count tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1 to 6 and 8 in `packages/core/src/knowledge/counts.ts` (`computeLinkCounts`) and `GET /api/links/counts?workspaceId=&ids=` (up to 200 ids, no titles). Rule 7 holds by construction: the same link rows feed the backlinks panel. [ ] the `note_link_counts` cache is not built; counts are exact reads of the link index. [ ] relation edges (05.40) do not exist, so only link, embed and mention kinds are counted. The route is `/api/links/counts`, not `/api/notes/[id]/counts`.
- **Arabic and RTL:** Digits follow the digit setting.

### KNW-701 [ ] Display in lists

- **Parent / sub-features:** parent KNW-700. Children .1 rules, .2 states, .3 errors.
- **What it does:** Lists can show an optional links column.
- **Rules and edge cases:**
  1. Lists can show an optional links column.
  2. The column shows incoming and outgoing as two numbers.
  3. Zero shows a dash.
  4. Numbers over 999 show as 999+.
  5. The column sorts by incoming.
  6. The column is off by default.
  7. Screen readers hear incoming and outgoing labels.
  8. Counts load with the row.
- **Data:** none.
- **API and events:** list queries include counts.
- **UI:** list column.
- **Repo placement:** `apps/web/src/components/knowledge/LinkColumn.tsx` (new).
- **Dependencies:** manual collections (05.39)
- **Acceptance:**
  - [ ] 999+ cap shows.
  - [ ] Sort works.
  - [ ] Default is off.
- **Test plan:** column tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] cell text (dash for zero, 999+) and sort by incoming in `countCell` and `sortByIncoming`; the route loads counts for a page of rows in one call. [ ] no list column UI yet.
- **Arabic and RTL:** Column order mirrors.

### KNW-702 [ ] Header badge

- **Parent / sub-features:** parent KNW-700. Children .1 rules, .2 states, .3 errors.
- **What it does:** The note header shows a badge with the incoming count.
- **Rules and edge cases:**
  1. The note header shows a badge with the incoming count.
  2. Click opens the backlinks panel.
  3. Zero hides the badge.
  4. Badge is text for screen readers.
  5. Counts update within 5 seconds of a change.
  6. Offline shows the last known count with a stale mark.
  7. Badge can be hidden per person.
  8. Badge never reveals titles.
- **Data:** none.
- **API and events:** same counts route.
- **UI:** header badge.
- **Repo placement:** `apps/web/src/components/knowledge/LinkBadge.tsx` (new).
- **Dependencies:** backlink analytics (05.07)
- **Acceptance:**
  - [ ] Update within 5 seconds.
  - [ ] Zero hides badge.
  - [ ] Offline shows stale mark.
- **Test plan:** badge tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] `badgeText` hides the badge at zero; the route returns counts only, never titles. [ ] no header badge UI yet.
- **Arabic and RTL:** Badge sits on the inline end.

### KNW-703 [ ] Cache and consistency

- **Parent / sub-features:** parent KNW-700. Children .1 rules, .2 states, .3 errors.
- **What it does:** Counts are updated in the same transaction as link changes.
- **Rules and edge cases:**
  1. Counts are updated in the same transaction as link changes.
  2. A rebuild job recomputes all counts.
  3. Rebuild reports differences found.
  4. Drift above 0 is a defect to fix.
  5. Counts are cached for 60 seconds on the client.
  6. Large rebuilds run in batches of 1000 notes.
  7. Rebuild is admin only.
  8. Rebuild is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/knowledge/counts/rebuild`.
- **UI:** admin button.
- **Repo placement:** `packages/core/src/knowledge/counts-rebuild.ts` (new).
- **Dependencies:** knowledge integrity (05.28), audit log (PGS-540)
- **Acceptance:**
  - [ ] Same transaction.
  - [ ] Rebuild reports drift.
  - [ ] Admin only.
- **Test plan:** consistency tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report translated.

### KNW-704 [ ] Counters in export

- **Parent / sub-features:** parent KNW-700. Children .1 rules, .2 states, .3 errors.
- **What it does:** Export does not include counters, only links.
- **Rules and edge cases:**
  1. Export does not include counters, only links.
  2. Index files list counts only when chosen.
  3. Counts in an index are as of export time and say so.
  4. Private notes are excluded from counts for the exporter.
  5. Counts match the app at export time.
  6. Round trip recomputes counts.
  7. Report shows the number of notes counted.
  8. No counts appear in published pages.
- **Data:** none.
- **API and events:** export routes.
- **UI:** export option.
- **Repo placement:** `packages/core/src/knowledge/counts-export.ts` (new).
- **Dependencies:** link round trip (05.35)
- **Acceptance:**
  - [ ] Not in published pages.
  - [ ] Round trip recomputes.
  - [ ] As of time stated.
- **Test plan:** export tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Index keeps direction.
