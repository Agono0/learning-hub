# 05.76 Error and state detail for SVG import, stylus input, link analytics and link health

Per state and per error detail that deepens KNW-151, KNW-152, KNW-160 and KNW-161. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-151, 152, 160 and 161 give the main rules; strip, fallback, stale and ignore states are not written out.

### KNW-920 [ ] SVG import mapping

- **Parent / sub-features:** deepens KNW-151. Children .1 rules, .2 states, .3 errors.
- **What it does:** Mapped elements are rect, circle, ellipse, line, polyline, polygon, path and text and others fall back to an image node with a notice naming the element, per KNW-151 rule 1.
- **Rules and edge cases:**
  1. Mapped elements are rect, circle, ellipse, line, polyline, polygon, path and text and others fall back to an image node with a notice naming the element, per KNW-151 rule 1.
  2. Scripts, external references and foreign objects are stripped and the report says what was removed, per rule 2.
  3. Text keeps size and alignment with the board font and the report says fonts were replaced, per rule 4.
  4. An SVG with a viewBox maps to board units at 1 to 1.
  5. A transform on a group is applied to its children.
  6. A path with unsupported commands becomes an image of that path.
  7. Gradients map to the first stop color with a report line.
  8. The report lists counts per element type.
- **Data:** none new.
- **API and events:** import endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/svg-import.ts` (new).
- **Dependencies:** KNW-151
- **Acceptance:**
  - [ ] Script stripped with report.
  - [ ] Unknown element falls back.
  - [ ] Fonts replaced reported.
- **Test plan:** mapping tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-921 [ ] Import limits and placement

- **Parent / sub-features:** deepens KNW-151. Children .1 rules, .2 states, .3 errors.
- **What it does:** An SVG over 2 MB or 2,000 elements becomes one image node with the size stated, per KNW-151 rule 3.
- **Rules and edge cases:**
  1. An SVG over 2 MB or 2,000 elements becomes one image node with the size stated, per KNW-151 rule 3.
  2. A raster keeps its pixel size and an image over 8 MB is refused per KNW-064, per rule 5.
  3. Nodes are placed at the viewport center with an offset so multiple imports do not stack, per rule 6.
  4. The import is one undo step, per rule 7.
  5. A malformed SVG is refused with the parse error.
  6. An unsupported image type names the supported ones.
  7. A cancelled import adds nothing.
  8. An import on a read only board is refused with the locked notice.
- **Data:** none new.
- **API and events:** import endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/import-place.ts` (new).
- **Dependencies:** KNW-151
- **Acceptance:**
  - [ ] 2 MB becomes image.
  - [ ] One undo.
  - [ ] Malformed refused.
- **Test plan:** limit tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-922 [ ] Pressure and tilt rules

- **Parent / sub-features:** deepens KNW-152. Children .1 rules, .2 states, .3 errors.
- **What it does:** Pressure maps to 40 to 160 percent of the chosen width and no pressure draws constant width, per KNW-152 rule 1.
- **Rules and edge cases:**
  1. Pressure maps to 40 to 160 percent of the chosen width and no pressure draws constant width, per KNW-152 rule 1.
  2. Tilt applies only when reported, widens up to 200 percent and can be turned off, per rule 2.
  3. The latency budget is 16 ms on the reference tablet and slower devices drop points, per rule 7.
  4. Pressure values outside 0 to 1 are clamped.
  5. A pressure curve setting offers soft, normal and firm presets as proposals.
  6. Width after pressure never exceeds the 24 pixel maximum.
  7. Pressure data is not stored, only the resulting width per point.
  8. The settings are per device.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/pressure.ts` (new).
- **Dependencies:** KNW-152
- **Acceptance:**
  - [ ] 40 to 160 percent range.
  - [ ] Tilt can be off.
  - [ ] Slow device drops points.
- **Test plan:** pressure tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-923 [ ] Palm rejection and touch

- **Parent / sub-features:** deepens KNW-152. Children .1 rules, .2 states, .3 errors.
- **What it does:** Palm rejection ignores touch events while a pen was active in the last two seconds and the board states when active, per KNW-152 rule 3.
- **Rules and edge cases:**
  1. Palm rejection ignores touch events while a pen was active in the last two seconds and the board states when active, per KNW-152 rule 3.
  2. Touch drawing is off by default, one finger pans and two zoom, and a setting enables one finger drawing, per rule 4.
  3. A rejected touch on a node still selects it, per rule 5.
  4. A lost pointer capture ends the stroke cleanly with no line to the last point, per rule 6.
  5. Rejection resets two seconds after the last pen event.
  6. A device with no pen disables rejection.
  7. A mouse always draws.
  8. The state is shown as text in the toolbar.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/palm-rejection.ts` (new).
- **Dependencies:** KNW-152
- **Acceptance:**
  - [ ] Touch selects node.
  - [ ] Capture loss ends stroke.
  - [ ] No pen no rejection.
- **Test plan:** palm tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-924 [ ] Analytics counts and states

- **Parent / sub-features:** deepens KNW-160. Children .1 rules, .2 states, .3 errors.
- **What it does:** In-degree counts distinct sources and the raw count is separate with both labelled, per KNW-160 rule 1.
- **Rules and edge cases:**
  1. In-degree counts distinct sources and the raw count is separate with both labelled, per KNW-160 rule 1.
  2. Links to trashed pages are trashed and missing targets unresolved and neither is dropped, per rule 2.
  3. An orphan has no incoming link and no parent, per rule 3.
  4. A workspace with no links shows an explanatory empty state, per rule 6.
  5. A self link counts in the raw count and not in in-degree.
  6. A link inside a trashed source page is not counted.
  7. Counts for pages the viewer cannot read are excluded.
  8. Numbers use the user digit setting.
- **Data:** none new.
- **API and events:** report endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/analytics.ts` (new).
- **Dependencies:** KNW-160
- **Acceptance:**
  - [ ] Distinct versus raw.
  - [ ] Orphan excludes children.
  - [ ] Self link not in-degree.
- **Test plan:** count tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-925 [ ] Analytics freshness and paging

- **Parent / sub-features:** deepens KNW-160. Children .1 rules, .2 states, .3 errors.
- **What it does:** The report shows its computed time and a stale marker with refresh when older than the last index write, per KNW-160 rule 5.
- **Rules and edge cases:**
  1. The report shows its computed time and a stale marker with refresh when older than the last index write, per KNW-160 rule 5.
  2. Context coverage shows count and share, per rule 4.
  3. A page with over 500 backlinks shows the first 500 with load more by source title and the true total, per rule 7.
  4. A refresh failure keeps the old report marked stale.
  5. Load more fetches 500 more per step.
  6. The share rounds to a whole percent.
  7. A zero link page has coverage shown as not applicable.
  8. The report is per workspace.
- **Data:** none new.
- **API and events:** report endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/AnalyticsReport.tsx` (new).
- **Dependencies:** KNW-160
- **Acceptance:**
  - [ ] Stale marker shown.
  - [ ] True total kept.
  - [ ] Coverage shown.
- **Test plan:** freshness tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-926 [ ] Health report rules

- **Parent / sub-features:** deepens KNW-161. Children .1 rules, .2 states, .3 errors.
- **What it does:** An unresolved row offers create, retarget or remove and create uses the exact link text, per KNW-161 rule 1.
- **Rules and edge cases:**
  1. An unresolved row offers create, retarget or remove and create uses the exact link text, per KNW-161 rule 1.
  2. A hub has in-degree over three times the median among pages with a backlink and the threshold is stated, per rule 2.
  3. A page with over 200 outgoing links is listed with its count, per rule 3.
  4. Every row carries its reason, per rule 4.
  5. The median uses pages with at least one backlink only.
  6. With fewer than 10 such pages no hubs are reported and the report says why.
  7. Create of a target needs edit rights on the parent.
  8. A retarget to a trashed page is refused.
- **Data:** none new.
- **API and events:** report endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/health.ts` (new).
- **Dependencies:** KNW-161
- **Acceptance:**
  - [ ] Create uses exact text.
  - [ ] Threshold stated.
  - [ ] Few pages no hubs.
- **Test plan:** health tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-927 [ ] Health report actions

- **Parent / sub-features:** deepens KNW-161. Children .1 rules, .2 states, .3 errors.
- **What it does:** A user marks a row as intentional and it is excluded for 90 days and restorable from the ignored list, per KNW-161 rule 4.
- **Rules and edge cases:**
  1. A user marks a row as intentional and it is excluded for 90 days and restorable from the ignored list, per KNW-161 rule 4.
  2. Groups collapse independently with counts and a total, per rule 5.
  3. A fix applies at once with undo restoring link and row, per rule 6.
  4. A viewer without edit rights sees no fix actions and one line of reason, per rule 7.
  5. After 90 days an ignored row returns.
  6. A fix that fails shows the reason and keeps the row.
  7. Ignored rows count separately.
  8. Undo is available for 30 seconds.
- **Data:** none new.
- **API and events:** report endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/HealthReport.tsx` (new).
- **Dependencies:** KNW-161
- **Acceptance:**
  - [ ] Ignored for 90 days.
  - [ ] Fix undoable.
  - [ ] Viewer has no fix buttons.
- **Test plan:** action tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
