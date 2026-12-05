# 04.58 Page URL slugs and redirects

Readable page URLs and what happens when they change.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Pages are addressed by id; slugs are not specified.

### PGS-680 [ ] Slug rules

- **Parent / sub-features:** parent PGS-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** A slug is derived from the title in lowercase with hyphens.
- **Rules and edge cases:**
  1. A slug is derived from the title in lowercase with hyphens.
  2. Arabic titles keep Arabic letters, percent encoded in the URL only.
  3. A slug is at most 80 characters.
  4. The id suffix always remains in the URL so the slug is cosmetic.
  5. Slug changes never break links.
  6. Empty titles use untitled.
  7. Reserved words are never used alone.
  8. Slugs are computed, not stored.
- **Data:** none.
- **API and events:** none.
- **UI:** address bar.
- **Repo placement:** `packages/core/src/pages/slug.ts` (new).
- **Dependencies:** deep links (04.05)
- **Acceptance:**
  - [ ] The id decides the page.
  - [ ] Arabic slug round trips.
  - [ ] Long titles are cut at 80.
- **Test plan:** slug tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Slug may contain right to left text.

### PGS-681 [ ] Redirects after rename and move

- **Parent / sub-features:** parent PGS-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** An old URL with the same id still opens the page.
- **Rules and edge cases:**
  1. An old URL with the same id still opens the page.
  2. A URL with a wrong slug redirects to the canonical one.
  3. Redirects are permanent for published pages.
  4. Redirects never reveal a title to someone without access.
  5. A deleted page shows the not found state.
  6. A moved page keeps its URL.
  7. Redirect loops are impossible by design.
  8. Behavior is tested for each case.
- **Data:** none.
- **API and events:** route handler.
- **UI:** none.
- **Repo placement:** `apps/web/src/app/p/[...slug]/page.tsx` (new).
- **Dependencies:** publish a page (04.18)
- **Acceptance:**
  - [ ] Wrong slug redirects.
  - [ ] No title leak.
  - [ ] Deleted shows not found.
- **Test plan:** redirect tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### PGS-682 [ ] Custom short links

- **Parent / sub-features:** parent PGS-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page can have one short link of 3 to 40 characters.
- **Rules and edge cases:**
  1. A page can have one short link of 3 to 40 characters.
  2. Allowed characters are letters, digits and hyphen.
  3. Short links are unique per workspace.
  4. Reserved words are refused.
  5. A short link opens the page only for people with access.
  6. Removing it frees the name after 30 days.
  7. Changes are audit events.
  8. Short links are not used for published pages in this entry.
- **Data:** `pages.short_link`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/pages/[id]/short-link`.
- **UI:** field in the share dialog.
- **Repo placement:** `packages/core/src/pages/short-link.ts` (new).
- **Dependencies:** permissions surface (04.21), audit log (PGS-540)
- **Acceptance:**
  - [ ] Duplicate refused.
  - [ ] Freed after 30 days.
  - [ ] Needs access to open.
- **Test plan:** short link tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Latin letters only, stated in the UI.

### PGS-683 [ ] Copy link behaviors

- **Parent / sub-features:** parent PGS-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** Copy link gives the canonical URL.
- **Rules and edge cases:**
  1. Copy link gives the canonical URL.
  2. Copy as wiki link gives the title form.
  3. Copy link to a block adds the block id.
  4. Copy with the id only is available.
  5. A link copied from a private page warns who can open it.
  6. The toast shows for 2 seconds.
  7. Shortcuts are in the shortcut map.
  8. Copy works offline.
- **Data:** none.
- **API and events:** none.
- **UI:** menu items.
- **Repo placement:** `apps/web/src/lib/copy-link.ts` (new).
- **Dependencies:** keyboard map (04.19)
- **Acceptance:**
  - [ ] Private warns.
  - [ ] Block id is added.
  - [ ] Works offline.
- **Test plan:** copy tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Toast translated.

### PGS-684 [ ] Sharing links in other apps

- **Parent / sub-features:** parent PGS-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** Link previews for unauthenticated crawlers show a generic title only.
- **Rules and edge cases:**
  1. Link previews for unauthenticated crawlers show a generic title only.
  2. Published pages may show their title and a description.
  3. Private pages never reveal a title in previews.
  4. The preview image is a fixed app image unless the page has a cover and is published.
  5. Crawlers get no index for private pages.
  6. Previews cache for 1 hour.
  7. Settings apply within 1 hour.
  8. Rules are tested with a crawler agent string.
- **Data:** none.
- **API and events:** meta tags on the page route.
- **UI:** none.
- **Repo placement:** `apps/web/src/app/p/[...slug]/metadata.ts` (new).
- **Dependencies:** publish a page (04.18)
- **Acceptance:**
  - [ ] Private shows no title.
  - [ ] Cover only on published.
  - [ ] No index for private.
- **Test plan:** meta tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Meta text is translated.
