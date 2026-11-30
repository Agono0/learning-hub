# 04.44 Workspace home page

The page a person lands on when they open a workspace: its sections, what it shows, how it is customized and how it stays fast. PGS-225 to 228 own first run; this file owns the everyday home.

Research: `../research/notion-inventory-02-blocks.md` (home and recents), `../research/capacities-inventory-01-core-model.md` (home and daily), `../research/appflowy-inventory-11-settings.md` (home settings). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The app opens at the last page or a default route. No configurable home exists.

### PGS-550 [ ] Home sections

- **Parent / sub-features:** parent PGS-550. Children .1 list, .2 order, .3 empty.
- **What it does:** The home is a stack of fixed sections.
- **Rules and edge cases:**
  1. Sections are Continue, Today, Favorites, Recent, Catch up, Reviews due and Reminders.
  2. Each section can be shown or hidden and reordered.
  3. Continue shows the last 3 pages with scroll position.
  4. Today shows the daily page link and due items.
  5. Empty sections are hidden, and an all empty home shows a start action.
  6. Sections load independently and one failing shows a retry only for it.
  7. The home has no more than 7 sections.
  8. The order and visibility are per person per workspace.
- **Data:** `home_layout(user_id, workspace_id, sections_json)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/home`; emits none.
- **UI:** a home page.
- **Repo placement:** `apps/web/src/app/home/page.tsx` (new).
- **Dependencies:** PGS-225.
- **Acceptance:**
  - [ ] Sections load alone.
  - [ ] 7 section cap.
  - [ ] Empty home shows a start action.
- **Test plan:** section tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our section list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sections stack top to bottom and mirror inside.

### PGS-551 [ ] Landing choice

- **Parent / sub-features:** parent PGS-550. Children .1 options, .2 default, .3 deep link.
- **What it does:** A person chooses what opens first.
- **Rules and edge cases:**
  1. Options are Home, last page, daily page and a chosen page.
  2. The default is Home.
  3. A deep link always overrides the choice.
  4. The choice is per device.
  5. A chosen page that is gone falls back to Home with a note once.
  6. Opening from a notification goes to its page.
  7. The choice is in settings and the page menu has Set as landing page.
  8. A landing page for a space can differ from the workspace one.
- **Data:** `user_settings.landing` per device.
- **API and events:** settings patch.
- **UI:** a setting.
- **Repo placement:** `apps/web/src/lib/landing.ts` (new).
- **Dependencies:** PGS-550.
- **Acceptance:**
  - [ ] Deep link overrides.
  - [ ] Fallback notes once.
  - [ ] Per device.
- **Test plan:** landing tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our section list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Options are translated.

### PGS-552 [ ] Pinned cards on home

- **Parent / sub-features:** parent PGS-550. Children .1 cards, .2 limit, .3 content.
- **What it does:** A person pins page cards to the home.
- **Rules and edge cases:**
  1. A card shows icon, title, cover thumbnail and a line of text.
  2. Up to 12 pinned cards are allowed.
  3. Cards drag to reorder.
  4. A card of an unreadable page is removed with a count notice once.
  5. The first line of text is plain text of at most 100 characters.
  6. Cards never show private block text.
  7. A card has an unpin action.
  8. Card thumbnails are lazy loaded.
- **Data:** `home_pins(user_id, workspace_id, page_id, position)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/home/pins`.
- **UI:** a card grid.
- **Repo placement:** `apps/web/src/components/home/PinnedCards.tsx` (new).
- **Dependencies:** PGS-550.
- **Acceptance:**
  - [ ] 12 card cap.
  - [ ] Unreadable removed with notice.
  - [ ] Lazy thumbnails.
- **Test plan:** pin tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our section list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The grid flows from the inline start.

### PGS-553 [ ] Workspace note on home

- **Parent / sub-features:** parent PGS-550. Children .1 note, .2 edit, .3 expiry.
- **What it does:** Admins can post a short note on every member's home.
- **Rules and edge cases:**
  1. A note is plain text up to 300 characters with one optional link.
  2. Only admins edit the note.
  3. A note can have an expiry date.
  4. A member can dismiss the note for themselves.
  5. A new note shows again for everyone who dismissed an older one.
  6. The note shows its author and date.
  7. Notes are logged in the audit log.
  8. The note is not shown to guests unless chosen.
- **Data:** `workspace_notes(workspace_id, body, link, expires_at, version)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/workspaces/[id]/note`.
- **UI:** a note card.
- **Repo placement:** `apps/web/src/components/home/WorkspaceNote.tsx` (new).
- **Dependencies:** PGS-550.
- **Acceptance:**
  - [ ] Dismiss is per person.
  - [ ] New notes show again.
  - [ ] Expiry hides the note.
- **Test plan:** expiry test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our section list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Note keeps direction.

### PGS-554 [ ] Home performance and offline

- **Parent / sub-features:** parent PGS-550. Children .1 budget, .2 cache, .3 offline.
- **What it does:** The home opens fast and works offline.
- **Rules and edge cases:**
  1. The first paint shows cached sections within 200 ms on the reference device.
  2. Fresh data replaces cached data without moving the layout.
  3. A section failing for over 5 seconds shows its cached data with a stale label.
  4. Offline shows cached sections and hides those that need the network, with one line saying so.
  5. The cache holds the last 30 days of home data.
  6. Home data requests are batched into one call.
  7. Home never blocks navigation to a page.
  8. A refresh action reloads all sections.
- **Data:** local cache.
- **API and events:** `GET /api/home`.
- **UI:** stale labels.
- **Repo placement:** `apps/web/src/lib/home-cache.ts` (new).
- **Dependencies:** PGS-550.
- **Acceptance:**
  - [ ] Layout does not shift.
  - [ ] Stale label after 5 seconds.
  - [ ] One batched call.
- **Test plan:** budget test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our section list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### PGS-555 [ ] Home for guests and new members

- **Parent / sub-features:** parent PGS-550. Children .1 guest, .2 new, .3 empty.
- **What it does:** Different people see an appropriate home.
- **Rules and edge cases:**
  1. A guest home lists pages shared to them and nothing else.
  2. A new member sees a short guide card for the first 7 days with a dismiss.
  3. Members with no recent pages see suggested pages from the space home pages.
  4. Suggestions are pages pinned in spaces they belong to.
  5. A guest never sees workspace notes or member counts.
  6. A guide card is translated.
  7. Home for a restricted space only shows its own content.
  8. The guide never shows after dismissal.
- **Data:** none new.
- **API and events:** `GET /api/home`.
- **UI:** guide card.
- **Repo placement:** `apps/web/src/components/home/GuestHome.tsx` (new).
- **Dependencies:** PGS-550.
- **Acceptance:**
  - [ ] Guests see shared only.
  - [ ] Guide dismissal persists.
  - [ ] Restricted space content stays inside.
- **Test plan:** role tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our section list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Guide is translated.
