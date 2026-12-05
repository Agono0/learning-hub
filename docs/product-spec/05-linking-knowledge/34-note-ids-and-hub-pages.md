# 05.34 Note ids, hub pages and maps of content

**Status:** reachable - `packages/core/src/pages/hub-starters/index.ts` exists and the import graph reaches it; `packages/core/tests/hub-starters.test.ts` imports it; not driven in a browser.

Stable ids for notes and hub pages that gather links on a topic. Aliases and titles name pages (KNW-290); this file owns optional numbered ids and the hub page pattern, including hub pages that build part of their list automatically.

Research: `../research/obsidian-inventory-01-links.md` (links by name), `../research/roam-inventory-01-core-model.md` (page uids), `../research/logseq-inventory-03-journals-graph-search.md` (hub pages). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Pages have internal ids. No human readable id and no hub page kind exist.

### KNW-480 [ ] Optional human readable id

- **Parent / sub-features:** parent KNW-480. Children .1 format, .2 assign, .3 lock.
- **What it does:** A page can carry a short id that a person can type in a link.
- **Rules and edge cases:**
  1. The id format is a prefix of up to 6 letters and a number, such as ZK-0042, or a timestamp id of 12 digits.
  2. A workspace chooses the format once; changing it does not renumber existing ids.
  3. Ids are unique per workspace.
  4. A new page gets the next number when the setting is on.
  5. An id can be typed in a link as `[[ZK-0042]]` and resolves to the page.
  6. An id is never reused after a page is purged.
  7. An id is shown in the page info panel and can be copied.
  8. An id is not part of the title unless the person adds it.
- **Data:** `pages.human_id`; `workspace_counters(workspace_id, key, value)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/by-id/[humanId]`.
- **UI:** an id field and a setting.
- **Repo placement:** `packages/core/src/pages/human-id.ts` (new).
- **Dependencies:** KNW-280.
- **Acceptance:**
  - [x] Ids are unique.
  - [x] Typed ids resolve.
  - [x] Ids are never reused.
- **Test plan:** counter concurrency test.
- **Sources:** `../research/roam-inventory-01-core-model.md` (behavior only); our id and hub rules.
- **Baseline:** [x] rules 1, 2, 3, 4, 5, 6 and 8 as pure rules in `packages/core/src/pages/human-id.ts`: `isValidPrefix` (1 to 6 Latin letters), `formatHumanId` (padded to four digits, growing rather than truncating, or a twelve digit timestamp), `parseHumanId` and `isValidHumanId`, `humanIdFromLink` (plain, aliased, anchored and embedded links), `nextHumanIdValue` and `allocateHumanIds` (the counter moves forward, so a purged number is never reused), `planFormatChange` (existing ids keep their format and a mixed workspace is reported rather than rewritten) and `resolveHumanId` (a typed id finds the stored one, whatever its case or padding). Rule 7, the page info panel and its copy action, and the storage (`pages.human_id`, `workspace_counters`) are not built; this head adds no table.
- **Arabic and RTL:** Prefix letters are Latin; digits display per setting.

### KNW-481 [ ] Hub page kind

- **Parent / sub-features:** parent KNW-480. Children .1 create, .2 sections, .3 listing.
- **What it does:** A hub page gathers links to pages on one topic.
- **Rules and edge cases:**
  1. A hub is a page with the Hub flag set from the page menu.
  2. A hub has manual sections of links and an optional automatic section that lists pages by a saved search.
  3. The automatic section shows up to 100 pages sorted by title or updated.
  4. A page can be in several hubs.
  5. Hubs show a count of pages and of sections.
  6. A hub appears in the graph with a larger node.
  7. A hub cannot be linked to itself.
  8. The Hub flag is removable and keeps the content.
- **Data:** `pages.is_hub`. New migration, number assigned at implementation.
- **API and events:** page patch.
- **UI:** a hub badge.
- **Repo placement:** `apps/web/src/components/pages/Hub.tsx` (new).
- **Dependencies:** KNW-480.
- **Acceptance:**
  - [x] Pages can be in several hubs.
  - [x] Automatic list is capped at 100.
  - [x] Flag is removable.
- **Test plan:** hub tests.
- **Sources:** `../research/roam-inventory-01-core-model.md` (behavior only); our id and hub rules.
- **Baseline:** [x] rules 3, 5, 7 and 8 as pure rules in `packages/core/src/pages/hub.ts`: `autoSectionPages` sorts an automatic section by title or by most recent edit and caps it at 100, `hubCounts` counts distinct pages across manual and automatic sections plus the section count, `canLinkHubTo` refuses a hub linking to itself, and `clearHubFlag` turns the flag off while keeping every section and link. Rules 1, 2, 4 and 6 (the flag, the sections, a page in several hubs, the larger graph node) are the write and the graph, not this module.
- **Arabic and RTL:** Badge sits at the inline end.

### KNW-482 [ ] Hub membership view

- **Parent / sub-features:** parent KNW-480. Children .1 list, .2 add, .3 missing.
- **What it does:** A page shows which hubs list it and a hub shows missing members.
- **Rules and edge cases:**
  1. A page shows Hubs that list this page, from manual links and automatic sections.
  2. A hub shows candidates that match its topic tag but are not listed.
  3. Add to hub appends the page link to a chosen section.
  4. A page in no hub is flagged only if the workspace asks for hubs.
  5. The candidates list shows 20 at a time.
  6. Candidates exclude archived pages.
  7. The view hides unreadable pages.
  8. Adding is one undo step.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/hubs`.
- **UI:** a hub list.
- **Repo placement:** `apps/web/src/components/pages/HubMembership.tsx` (new).
- **Dependencies:** KNW-481.
- **Acceptance:**
  - [x] Candidates exclude archived.
  - [ ] Adds are undoable.
  - [x] Unreadable hidden.
- **Test plan:** membership fixtures.
- **Sources:** `../research/roam-inventory-01-core-model.md` (behavior only); our id and hub rules.
- **Baseline:** [x] rules 1, 2, 5, 6 and 7 in `packages/core/src/pages/hub.ts`: `hubsListing` returns every hub that lists a page from manual links, `hubCandidates` drops pages already listed, archived pages and unreadable pages, and pages twenty at a time with the next offset. Rules 3, 4 and 8 (append to a section, the flagged page, one undo step) are the write.
- **Arabic and RTL:** Lists mirror.

### KNW-483 [ ] Maps of content templates

- **Parent / sub-features:** parent KNW-480. Children .1 built in, .2 sections, .3 order.
- **What it does:** A starter template makes a hub with useful sections.
- **Rules and edge cases:**
  1. Starters are topic map, project map and course map, each with 3 to 6 sections.
  2. Each section has a heading and a one line hint.
  3. The topic map has Overview, Key notes, Open questions, and Sources.
  4. The project map has Goal, Plan, Notes and Decisions.
  5. The course map has Syllabus, Lessons, Cards and Resources.
  6. Starters are static data in English and Arabic.
  7. Applying a starter to a page with content adds sections at the end.
  8. Starters use no external artwork.
- **Data:** starter data files.
- **API and events:** none.
- **UI:** a starter picker.
- **Repo placement:** `packages/core/src/pages/hub-starters/` (new).
- **Dependencies:** KNW-481, PGS-262.
- **Acceptance:**
  - [x] Starters are static.
  - [x] Applying adds at the end.
  - [x] Arabic starters exist.
- **Test plan:** starter schema test.
- **Sources:** `../research/roam-inventory-01-core-model.md` (behavior only); our id and hub rules.
- **Baseline:** [x] rules 1 to 8 in `packages/core/src/pages/hub-starters/index.ts`: the three starters (topic, project, course) with the headings and one line hints the spec names, in English and Arabic, as static data, and `applyStarter` adds them at the end of a hub with ids that do not clash. The picker is UI and is not built.
- **Arabic and RTL:** Arabic starters have Arabic headings and hints.

### KNW-484 [ ] Id and hub in export and import

- **Parent / sub-features:** parent KNW-480. Children .1 front matter, .2 links, .3 restore.
- **What it does:** Ids and hub flags survive export and import.
- **Rules and edge cases:**
  1. Export writes the human id and hub flag as front matter keys.
  2. Import reads them and keeps the id if unused in the target.
  3. A clashing id on import gets the next number and is listed.
  4. Links by id in text are rewritten when the id changes.
  5. Hub automatic sections export as the saved search text and a static list snapshot.
  6. Import restores the saved search if it still parses.
  7. Reports list changed ids.
  8. Round trip tests cover ids and hubs.
- **Data:** none.
- **API and events:** import and export routes.
- **UI:** reports.
- **Repo placement:** `packages/core/src/pages/id-export.ts` (new).
- **Dependencies:** KNW-480, KNW-481.
- **Acceptance:**
  - [ ] Clashing ids are renumbered.
  - [ ] Links are rewritten.
  - [ ] Round trip tests exist.
- **Test plan:** round trip test.
- **Sources:** `../research/roam-inventory-01-core-model.md` (behavior only); our id and hub rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Front matter is UTF-8.

### KNW-485 [ ] Hub health

- **Parent / sub-features:** parent KNW-480. Children .1 size, .2 stale, .3 split.
- **What it does:** A hub shows signs that it needs care.
- **Rules and edge cases:**
  1. A hub over 100 manual links is flagged as large with a split suggestion.
  2. A hub with links to archived or missing pages shows a count and a fix list.
  3. A hub not edited for a year and with newly tagged pages shows a stale note.
  4. A hub with no automatic section and no edits for 180 days shows a note.
  5. Split moves selected sections into a new hub and links it from the old one.
  6. Flags are advice only and can be dismissed for 90 days.
  7. Counts update on view.
  8. The health panel lists hubs by flag.
- **Data:** `hub_dismissals(page_id, kind, until)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/hubs/health`.
- **UI:** a health list.
- **Repo placement:** `packages/core/src/pages/hub-health.ts` (new).
- **Dependencies:** KNW-481.
- **Acceptance:**
  - [ ] Flags are advice.
  - [ ] Dismiss lasts 90 days.
  - [ ] Split links the new hub.
- **Test plan:** flag tests.
- **Sources:** `../research/roam-inventory-01-core-model.md` (behavior only); our id and hub rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notes are translated.
