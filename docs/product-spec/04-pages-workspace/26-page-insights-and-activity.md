# 04.26 Page insights and activity

Local, privacy respecting facts about a page: who viewed and edited it, word counts, reading time, and an activity feed. There is no third party tracking. Public page counts are covered in PGS-290; this file owns the in-app insight panel and the feed.

Research: `../research/notion-inventory-04-sharing.md` (page analytics and updates), `../research/obsidian-inventory-03-plugins.md` (word count and stats plugins), `../research/craft-inventory-01-documents-sharing-dailynotes.md` (document activity). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No page statistics or activity feed exist. `notes` rows carry created and updated times only.

### PGS-370 [ ] Word, character and reading time counts

- **Parent / sub-features:** parent PGS-370. Children .1 counting, .2 selection, .3 reading time.
- **What it does:** The page shows exact counts for words, characters and blocks, and a reading time.
- **Rules and edge cases:**
  1. Words are counted by Unicode word segmentation, so Arabic, Chinese and Latin text each count by their script rules.
  2. Characters count code points, with and without spaces as two figures.
  3. Code blocks are counted in characters but excluded from words and reading time, and the panel says so.
  4. A selection shows its own counts in place of the page counts until it is cleared.
  5. Reading time is words divided by a rate of 200 words per minute for Latin text and 180 for Arabic, rounded up to the next minute, and shown as under 1 minute when under 30 words.
  6. The rate is a workspace setting between 100 and 400.
  7. Counts update within 500 ms after typing stops.
  8. Counts are computed on the client and never sent to the server.
- **Data:** none.
- **API and events:** none.
- **UI:** a status bar item and a panel.
- **Repo placement:** `packages/core/src/pages/counts.ts` (new).
- **Dependencies:** PGS-370.
- **Acceptance:**
  - [ ] Arabic words count by segmentation.
  - [ ] A selection overrides the page counts.
  - [ ] Code is excluded from words.
- **Test plan:** segmentation fixtures in three scripts; rate test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our privacy rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic words are segmented by spaces and by the ICU word rules; digits follow the digit setting.

### PGS-371 [ ] Activity feed for a page

- **Parent / sub-features:** parent PGS-370. Children .1 events, .2 grouping, .3 filter.
- **What it does:** A feed lists what happened on a page, with who and when.
- **Rules and edge cases:**
  1. Events are created, edited, renamed, moved, shared, commented, restored, published and locked.
  2. Edits are grouped into one entry per person per 10 minutes.
  3. Each entry shows the person, the kind, the time and a link to the version or comment.
  4. The feed loads 30 entries and then loads more on request.
  5. A filter chip set selects event kinds.
  6. The feed is visible to people with comment rights and above.
  7. Entries older than the plan retention are removed from the feed but versions follow lane 12.
  8. The feed never shows event text for private blocks.
- **Data:** `page_events(page_id, kind, actor_id, payload_json, created_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/events`; emits none.
- **UI:** a feed panel with chips.
- **Repo placement:** `apps/web/src/components/pages/PageActivity.tsx` (new).
- **Dependencies:** PGS-370.
- **Acceptance:**
  - [ ] Edits group by 10 minutes.
  - [ ] Private block text is never shown.
  - [ ] Filter works.
- **Test plan:** grouping test; privacy test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our privacy rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Times use the user calendar; names isolate bidi.

### PGS-372 [ ] Viewers list

- **Parent / sub-features:** parent PGS-370. Children .1 who, .2 when, .3 privacy.
- **What it does:** People with edit rights can see who viewed a page and when.
- **Rules and edge cases:**
  1. The list shows the last 20 viewers with the last view time, and a view counts after 3 seconds on the page.
  2. A person can turn off being listed in their profile settings; they then show as Someone.
  3. Only members are listed; public and guest views appear as counts.
  4. The list is hidden from commenters and viewers.
  5. A person's own views are not listed to themselves.
  6. Views are kept for 90 days and then aggregated to counts only.
  7. The list is off by default for workspaces and turned on by an admin setting.
  8. The panel states in one sentence who can see this list.
- **Data:** `page_views(page_id, user_id, last_viewed_at, view_count)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/view`; emits none.
- **UI:** a viewers list with a privacy line.
- **Repo placement:** `apps/web/src/components/pages/Viewers.tsx` (new).
- **Dependencies:** PGS-370.
- **Acceptance:**
  - [ ] Opt out shows Someone.
  - [ ] Default is off.
  - [ ] 90 day aggregate.
- **Test plan:** opt out test; retention test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our privacy rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The privacy sentence is translated.

### PGS-373 [ ] Edit heat and last editor

- **Parent / sub-features:** parent PGS-370. Children .1 last editor, .2 heat, .3 blame.
- **What it does:** Each block can show who edited it last and when, on demand.
- **Rules and edge cases:**
  1. A toggle in the page menu shows a thin margin mark per block with the last editor color.
  2. Hover or focus on a mark shows the editor name and the time.
  3. The marks are computed from block level metadata and never from the full history.
  4. A block edited by a bot shows its source name.
  5. Heat shows recency as three steps: today, this week and older, with labels and not only color.
  6. The toggle is per person and per session.
  7. Marks are hidden in print and in exports.
  8. Marks are hidden on mobile under 768 px, with a menu item that shows a list of recent edits instead.
- **Data:** `blocks.last_edited_by`, `blocks.last_edited_at`. New migration, number assigned at implementation.
- **API and events:** part of block payload.
- **UI:** margin marks and a tooltip.
- **Repo placement:** `apps/web/src/components/pages/BlockBlame.tsx` (new).
- **Dependencies:** PGS-370, PGS-371.
- **Acceptance:**
  - [ ] Marks use metadata only.
  - [ ] Heat has three labelled steps.
  - [ ] Hidden in print.
- **Test plan:** mark test; label test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our privacy rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Marks sit on the leading margin and mirror.

### PGS-374 [ ] Page health checks

- **Parent / sub-features:** parent PGS-370. Children .1 broken links, .2 empty, .3 stale.
- **What it does:** A page can run local checks for broken links, empty headings and stale dates.
- **Rules and edge cases:**
  1. Broken links lists links to pages that are deleted or not readable, with a count.
  2. Empty headings lists headings with no content before the next heading of the same level.
  3. Stale dates lists date properties and text dates older than a threshold set by the person, default 365 days.
  4. Checks run on demand and not automatically.
  5. Each finding has a jump action and a dismiss action, and dismissals are remembered per page.
  6. A check never edits the page.
  7. Findings are limited to 200 per check with a note when more exist.
  8. The check list is exported only if the person copies it.
- **Data:** `page_check_dismissals(page_id, key)`. New migration, number assigned at implementation.
- **API and events:** client side with `GET /api/pages/[id]/link-status`.
- **UI:** a health panel.
- **Repo placement:** `packages/core/src/pages/health.ts` (new).
- **Dependencies:** PGS-370.
- **Acceptance:**
  - [ ] Checks never edit.
  - [ ] Dismissals persist.
  - [ ] The cap is 200.
- **Test plan:** finding fixtures; dismissal test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our privacy rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates in Arabic text and Hijri dates are parsed only when written in a supported format.

### PGS-375 [ ] Insight privacy rules

- **Parent / sub-features:** parent PGS-370. Children .1 local first, .2 retention, .3 export.
- **What it does:** A single list of rules says what is recorded and for how long.
- **Rules and edge cases:**
  1. No page insight is sent to a third party.
  2. Counts are computed on the device where possible.
  3. View records are kept 90 days; activity is kept per the plan retention.
  4. A person can see their own recorded views and delete them.
  5. Deleting an account removes its view records and makes events show Someone.
  6. A workspace admin can turn off views and the viewers list for the whole workspace.
  7. Insights are excluded from the backup unless the person selects them.
  8. The settings page has one sentence per rule.
- **Data:** none new.
- **API and events:** `DELETE /api/me/views`; emits `privacy.views.deleted`.
- **UI:** a privacy section in settings.
- **Repo placement:** `apps/web/src/components/settings/InsightPrivacy.tsx` (new).
- **Dependencies:** PGS-370 to PGS-373.
- **Acceptance:**
  - [ ] A person can delete their views.
  - [ ] Account delete anonymizes events.
  - [ ] Admin can turn off views.
- **Test plan:** delete test; anonymize test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our privacy rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sentences are translated and checked by a native reader.
