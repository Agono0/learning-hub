# 04.36 Related pages panel

A panel of pages related to the open page, from explicit relations and from signals, with clear reasons. KNW-002 owns backlinks and KNW-315 suggested links. This file owns the panel that merges them on the page and its settings.

Research: `../research/capacities-inventory-02-linking-graph-dates.md` (related objects), `../research/logseq-inventory-03-journals-graph-search.md` (linked and unlinked references), `../research/obsidian-inventory-04-graph.md` (local graph companion). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The backlinks panel (KNW-002) lists incoming links only. No panel merges other signals.

### PGS-470 [ ] Panel sections and order

- **Parent / sub-features:** parent PGS-470. Children .1 sections, .2 order, .3 collapse.
- **What it does:** The panel has fixed sections so a person knows where to look.
- **Rules and edge cases:**
  1. Sections are Linked from, Links to, Same tags, Same space neighbors and Suggested, in that order.
  2. Each section shows a count and can be collapsed, with the state stored per person.
  3. A page appears once in the panel, in the first section that holds it, and the others show a count of duplicates.
  4. An empty section is hidden, and an empty panel shows one sentence.
  5. Each section lists up to 8 pages with a Show all action.
  6. The panel is a right side panel and also a bottom sheet on mobile.
  7. The panel can be hidden for the page and for all pages.
  8. Each row shows icon, title and the reason in a few words.
- **Data:** `user_settings.related_panel` json.
- **API and events:** `GET /api/pages/[id]/related`; emits none.
- **UI:** a related panel.
- **Repo placement:** `apps/web/src/components/pages/RelatedPanel.tsx` (new).
- **Dependencies:** KNW-002, KNW-315.
- **Acceptance:**
  - [ ] A page appears once.
  - [ ] Sections have fixed order.
  - [ ] Rows show a reason.
- **Test plan:** dedupe test; order test.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our merge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The panel docks on the inline end side.

### PGS-471 [ ] Reasons for a relation

- **Parent / sub-features:** parent PGS-470. Children .1 wording, .2 data, .3 hide.
- **What it does:** Every row says why it is shown.
- **Rules and edge cases:**
  1. Reasons come from a fixed catalog: links to this page, linked from this page, shares tags a and b, in the same parent, edited with this page on the same day.
  2. The reason text names at most 2 tags and then a count.
  3. Reasons are translated with variables.
  4. A reason with a private source is shown without the private part.
  5. A person can hide one relation, remembered per page pair.
  6. A hidden relation can be restored from a list in settings.
  7. Reasons never include text from the pages.
  8. The catalog has a test that every reason key exists in two languages.
- **Data:** `related_hidden(user_id, page_id, other_id)`. New migration, number assigned at implementation.
- **API and events:** part of related route.
- **UI:** reason text.
- **Repo placement:** `packages/core/src/pages/related-reasons.ts` (new).
- **Dependencies:** PGS-470.
- **Acceptance:**
  - [ ] Reasons are catalog keys.
  - [ ] Hidden pairs persist.
  - [ ] No page text in reasons.
- **Test plan:** catalog test.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our merge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Reasons are full Arabic sentences.

### PGS-472 [ ] Same day edits signal

- **Parent / sub-features:** parent PGS-470. Children .1 window, .2 weight, .3 privacy.
- **What it does:** Pages edited in the same working session are suggested together.
- **Rules and edge cases:**
  1. Two pages are related by session if the same person edited both within a 2 hour window.
  2. The signal needs at least 3 such coincidences over 30 days to show.
  3. It is computed from edit events and never from text.
  4. It applies only to the person's own edits, so another person's work is not exposed.
  5. It is off by default and enabled in settings.
  6. Its weight is lower than explicit links in ordering.
  7. Edit events older than 30 days are not used for it.
  8. Turning it off deletes its stored counters.
- **Data:** `session_pairs(user_id, page_a, page_b, count, last_at)`. New migration, number assigned at implementation.
- **API and events:** part of related route.
- **UI:** a settings toggle.
- **Repo placement:** `packages/core/src/pages/session-signal.ts` (new).
- **Dependencies:** PGS-470, PGS-371.
- **Acceptance:**
  - [ ] Needs 3 coincidences.
  - [ ] Own edits only.
  - [ ] Off by default.
- **Test plan:** window test.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our merge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### PGS-473 [ ] Manual related pages

- **Parent / sub-features:** parent PGS-470. Children .1 add, .2 remove, .3 symmetry.
- **What it does:** A person can pin pages as related by hand.
- **Rules and edge cases:**
  1. Add related picks a page and creates a pinned relation.
  2. A pinned relation is symmetric by default and can be one way.
  3. Pinned relations show first in a Pinned section.
  4. A page can have 30 pinned relations.
  5. Removing a pin does not remove links or tags.
  6. A pinned relation to a page the viewer cannot read shows No access.
  7. Pins are logged in page activity.
  8. Pins show in the graph as a dotted edge when the graph option is on.
- **Data:** `page_relations(page_id, other_id, one_way, created_by)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/relations`; emits `relation.added`.
- **UI:** an add related action.
- **Repo placement:** `apps/web/src/components/pages/PinRelated.tsx` (new).
- **Dependencies:** PGS-470.
- **Acceptance:**
  - [ ] 30 pins at most.
  - [ ] Symmetric by default.
  - [ ] No access shown for unreadable.
- **Test plan:** symmetry test.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our merge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dotted edge is paired with a legend.

### PGS-474 [ ] Related pages and permissions

- **Parent / sub-features:** parent PGS-470. Children .1 filter, .2 counts, .3 caching.
- **What it does:** The panel never leaks.
- **Rules and edge cases:**
  1. Rows for unreadable pages are not shown, and counts exclude them.
  2. Pinned relations to unreadable pages show a generic row only to the person who pinned.
  3. Caches are keyed by person.
  4. A permission change updates the panel within 60 seconds.
  5. A guest sees only shared pages.
  6. Public pages show no related panel.
  7. Admin audit views are labelled.
  8. Rules reuse KNW-410 to 416.
- **Data:** none.
- **API and events:** related route.
- **UI:** none.
- **Repo placement:** `packages/core/src/pages/related-access.ts` (new).
- **Dependencies:** PGS-470, KNW-410.
- **Acceptance:**
  - [ ] Counts exclude unreadable.
  - [ ] Guests see shared only.
  - [ ] Cache keyed by person.
- **Test plan:** access matrix test.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our merge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### PGS-475 [ ] Related panel performance and limits

- **Parent / sub-features:** parent PGS-470. Children .1 budget, .2 lazy, .3 offline.
- **What it does:** The panel loads fast and degrades safely.
- **Rules and edge cases:**
  1. The panel loads after the page body and never blocks it.
  2. Server budget is 150 ms for the five sections combined, with sections beyond budget loaded lazily.
  3. Suggested results are limited to the top 8 by score.
  4. Offline shows only local data: links and tags.
  5. A failed section shows a retry for that section only.
  6. The panel refreshes at most once per 10 seconds while typing.
  7. Result sets are capped at 200 candidates before scoring.
  8. The panel never re-renders rows whose data did not change.
- **Data:** none.
- **API and events:** related route.
- **UI:** loading placeholders.
- **Repo placement:** `packages/core/src/pages/related-budget.ts` (new).
- **Dependencies:** PGS-470.
- **Acceptance:**
  - [ ] Body is never blocked.
  - [ ] One section can fail alone.
  - [ ] Refresh is throttled to 10 seconds.
- **Test plan:** budget test; failure test.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our merge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.
