# 14.45 An RSS feed for a published site

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the machine-readable feed a published site can expose so readers' own readers and aggregators can follow it. Publishing a site is `04-public-sites-and-wikis.md` (SIT-001's family); reading feeds inside our app is a different lane (`17-capture`); this file is only about what our sites serve to the outside.

Read in the tree before writing:

- SIT-001's family owns what "published" means; the feed contains only published content, and draft pages (DRX-001's family) never appear.
- SDO-001's family owns the domain the feed is served on; the feed is a path on the site's own host, never a platform URL.
- FAN-001's analytics discipline (count things, never people) applies: the feed has no tracking pixels and no per-reader parameters.

### RSS-001 A published site can serve a feed at a stated path, built from published pages only

- **Parent / sub-features:** root of 14.45. Children RSS-002 (what an item carries), RSS-003 (turning it off and what readers see then).
- **What it does:** The site owner can switch on a feed, served at a stated path on the site's own domain, listing the site's published pages that the owner marked as feed items, newest first.
- **Rules and edge cases:**
  - 1. The feed contains published pages only: drafts (DRX-001), unpublished changes and pages behind a grant (LNK-001's family) never appear, because a feed that leaks a draft is a publishing accident at machine speed.
  - 2. Which page kinds join the feed is a site setting with a stated default, and a page can be excluded by hand, because a wiki's every edit is not a blog's post (SIT-001's family owns the kinds).
  - 3. The feed is served at a stated, stable path on the site's own host (SDO-001's family), and the path is documented on the site's settings screen, because feed readers keep addresses for years.
  - 4. The feed is generated from the published state at request time or on a stated short cache, never from a stale snapshot, and the cache bound is stated, because a feed that shows yesterday's corrections as new teaches readers to distrust it.
  - 5. Item order is newest first by the page's stated publication date, and a page's later edit updates the item's content without moving it to the top, unless the owner marks the edit as a republish, because a bumped edit is a choice, not an accident.
  - 6. A test publishes pages, switches the feed on and asserts only published, marked pages appear in order.
  - 7. A test edits a page and asserts the item updates in place; a republish-marked edit moves it.
  - 8. A test asserts a granted page and a draft never appear.
- **Data:** `sites.feed_enabled, sites.feed_default_kinds` (`new` columns); `site_pages.exclude_from_feed` (`new` column), migration number placeholder.
- **API and events:** part of the site-serving routes. Events `site.feed.toggled`.
- **UI:** a site-settings switch with the feed's address shown for copying.
- **Repo placement:** core `packages/core/src/sites/feed.ts` (`new`), server route (`new`), tests (`new`).
- **Dependencies:** SIT-001, DRX-001, LNK-001, SDO-001.
- **Acceptance:**
  - [ ] Published, marked pages only.
  - [ ] A stable path on the site's own host.
  - [ ] A stated freshness bound.
  - [ ] Edits update in place; republish is a choice.
- **Test plan:** a membership test; an order test; a grant test.
- **Sources:** our design; RSS 2.0 as the served shape (`[unverified]` details beyond the served file).
- **Baseline:** `[ ]` no feed exists.
- **Arabic and RTL:** Item text keeps its direction inside the feed's markup; dates are machine-formatted.

### RSS-002 An item carries the page's title, its address, its date and a faithful summary

- **Parent / sub-features:** RSS-001. Children RSS-002.1 (the summary's honesty), RSS-002.2 (what an item never carries).
- **What it does:** Each feed item is built from the page itself: its title, its canonical address, its publication date, and a summary that is the page's own lead or the page's full text, as the site setting states.
- **Rules and edge cases:**
  - 1. The summary choice is a site setting: lead-only or full text, stated, applying to every item, because a mixed feed trains readers to expect what some items will not give.
  - 2. Item addresses are the page's canonical published address, so a slug change (NAV-003's redirect discipline) keeps old feed items' links working through the same redirects as the site itself.
  - 3. An item never carries per-reader parameters, tracking pixels or counting images, per FAN-001's rule that analytics count things, never people, because a feed is read by machines that copy it onward.
  - 4. Images in the summary use the same published-asset rules as the page (SIT-001's family); a private image never appears in the feed.
  - 5. A page in more than one language (23's family for forms; the site's own language handling) emits one item per language with the language marked, never a merged blob.
  - 6. A test asserts the summary mode applies uniformly and the address is canonical.
  - 7. A test asserts no tracking parameter or pixel appears in any item.
  - 8. A test asserts a private image is absent.
- **Data:** `sites.feed_summary_mode` (`new` column), migration number placeholder.
- **API and events:** the feed route. No new events.
- **UI:** the summary-mode choice beside the feed switch.
- **Repo placement:** core `packages/core/src/sites/feed.ts` (`new`), tests (`new`).
- **Dependencies:** RSS-001, NAV-003, FAN-001, SIT-001.
- **Acceptance:**
  - [ ] One summary mode, applied uniformly.
  - [ ] Canonical addresses that survive slug changes.
  - [ ] No tracking in any item.
  - [ ] One item per language, marked.
- **Test plan:** a mode test; a tracking test; a language test.
- **Sources:** our design.
- **Baseline:** `[ ]` no item shape exists.
- **Arabic and RTL:** Each item's language is marked so readers render its direction.

### RSS-003 Switching the feed off serves a clear answer, and old subscribers learn the truth from the site

- **Parent / sub-features:** RSS-001. Children RSS-003.1 (the off state), RSS-003.2 (the site's own pointer).
- **What it does:** An owner can switch the feed off; the path then serves a stated, plain answer, and the site's pages stop pointing at it.
- **Rules and edge cases:**
  - 1. Off means the path serves a stated gone-style response with a short body naming the site, never a redirect to a platform page, because the address belongs to the site (SDO-001) and its end should be the site's own words.
  - 2. The site's published pages stop advertising the feed address the next publish after the switch, because a page pointing at a dead feed is a broken link the site made itself (contrast BLR-001's broken-link scan, which checks outside links).
  - 3. Switching the feed back on restores the same address and the current items, because a feed that changes address per toggle burns its subscribers each time.
  - 4. The toggle writes the site's change history with actor and time, following the same record discipline as DRX-001's publish log.
  - 5. A test switches off and asserts the stated answer and the removal of the pages' pointer.
  - 6. A test switches back on and asserts the same address serves current items.
- **Data:** the feed columns (RSS-001); no new tables.
- **API and events:** the site-settings write path. Events covered by `site.feed.toggled`.
- **UI:** the same switch; an off state shows what subscribers will get.
- **Repo placement:** core `packages/core/src/sites/feed.ts` (`new`), tests (`new`).
- **Dependencies:** RSS-001, SDO-001, DRX-001.
- **Acceptance:**
  - [ ] Off is a stated answer on the site's own host.
  - [ ] Pages stop pointing at a dead feed.
  - [ ] Re-enabling restores the same address.
- **Test plan:** an off test; a re-enable test.
- **Sources:** our design.
- **Baseline:** `[ ]` no off behavior exists.
- **Arabic and RTL:** The off-state body is translated.
