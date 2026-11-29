# 07.109 Design marketplace: listings that have been there a while

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. A publisher leaving is MKT-9001; withdrawing an item is MKT-9900.

### MKT-10900 A listing published years ago

- **Parent / sub-features:** child of MKT-8300, children MKT-10900.1 (its place), MKT-10900.2 (what a reader sees), MKT-10900.3 (limits)
- **What it does:** Keeps an old listing readable and findable without marking it as old.
- **Rules and edge cases:**
  - 1. An old listing stands in the marketplace as any listing does, and the app never marks it as old, archived or out of date.
  - 2. Its publish day never moves it down a browse or a search, on the rule in MKT-9400.
  - 3. A reader sees the listing's current words, its licence and its surfaces, on the rules for a new listing.
  - 4. The app never hides a listing for its age and never stops a listing after a period.
  - 5. A design published years ago still installs where its surfaces are still shipped, on the rule in MKT-8901.
  - 6. The app never shows a listing's age in days, months or years.
  - 7. The app never sorts a category by age and never offers a newest or oldest order.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page, the results page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] No old mark.
  - [ ] Age never moves it.
  - [ ] Current words shown.
  - [ ] Never hidden or stopped.
  - [ ] Age never shown.
- **Test plan:** unit (an old listing in results and in a browse), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** Direction follows the listing's own text.

### MKT-10901 A publisher who stopped publishing

- **Parent / sub-features:** child of MKT-10900, children MKT-10901.1 (their items), MKT-10901.2 (questions), MKT-10901.3 (limits)
- **What it does:** Keeps an absent publisher's listings readable without promising anyone will answer.
- **Rules and edge cases:**
  - 1. A publisher's listings stay as they stand when the publisher stops publishing, and the app never withdraws them on their behalf.
  - 2. The app never marks a publisher as away, inactive or gone, on the rule in MKT-9000.
  - 3. A reader may still ask a question, and the app never says whether it will be answered, on the rule in MKT-10002.
  - 4. The app never removes a question after a period for want of an answer.
  - 5. A listing whose publisher has left still installs, and its licence line stands as it was.
  - 6. The app never shows how long a publisher has been away.
  - 7. The app never counts a publisher's listings after they stop publishing.
- **Data:** listing, publisher.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10900.
- **Acceptance:**
  - [ ] Listings stay.
  - [ ] No away mark.
  - [ ] Questions still askable.
  - [ ] Installs still work.
  - [ ] Nothing counted.
- **Test plan:** unit (a publisher with no activity), copy review of a listing.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher record exists.
- **Arabic and RTL:** Direction independent.

### MKT-10902 A listing whose design no longer installs

- **Parent / sub-features:** child of MKT-10900, children MKT-10902.1 (the line), MKT-10902.2 (the record), MKT-10902.3 (limits)
- **What it does:** Tells a reader plainly when an old design cannot be installed by this version of the app.
- **Rules and edge cases:**
  - 1. A design that names a block kind or a surface the app no longer ships shows one line saying this version cannot install it, on the rule in MKT-8901.
  - 2. The listing keeps its words, its preview and its licence, and the app never hides the whole listing.
  - 3. The app never offers a partial install of the blocks it can place.
  - 4. The app never converts a block kind or a surface to the nearest one it has.
  - 5. The publisher's own view of the item keeps the item's blocks and its words, since they may publish it again.
  - 6. The app never tells the publisher that a reader could not install their design.
  - 7. The app never counts the listings that cannot be installed and never reports them.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10900.
- **Acceptance:**
  - [ ] One line.
  - [ ] Listing still readable.
  - [ ] No partial install.
  - [ ] No conversion.
  - [ ] Publisher's view intact.
- **Test plan:** unit (a listing with an unknown block kind), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no design record exists.
- **Arabic and RTL:** The line is translated.

### MKT-10903 A listing whose screenshots are gone

- **Parent / sub-features:** child of MKT-10900, children MKT-10903.1 (the pictures), MKT-10903.2 (the rest), MKT-10903.3 (limits)
- **What it does:** Keeps an old listing readable when its screenshots no longer load.
- **Rules and edge cases:**
  - 1. A listing whose screenshots no longer load draws its preview instead, on the rule in MKT-9601.
  - 2. The app never draws a broken picture mark and never says a picture failed.
  - 3. The listing's words, its licence and its install control stand as they do.
  - 4. The app never fetches a screenshot again after it fails in a visit.
  - 5. A listing with one working screenshot among failed ones shows the one that works and no marks for the rest.
  - 6. The app never tells the publisher that their pictures no longer load.
  - 7. The app never removes a listing because its pictures are gone.
- **Data:** listing, screenshots.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10900.
- **Acceptance:**
  - [ ] Preview drawn instead.
  - [ ] No broken marks.
  - [ ] Rest of the listing stands.
  - [ ] No retry in the visit.
  - [ ] Nothing removed.
- **Test plan:** unit (all and some screenshots failing), visual check of the listing.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot path exists.
- **Arabic and RTL:** Direction independent.

### MKT-10904 What an old listing does not become

- **Parent / sub-features:** child of MKT-10900, children MKT-10904.1 (no archive), MKT-10904.2 (no cleanup), MKT-10904.3 (limits)
- **What it does:** Keeps the app from tidying away listings nobody has opened in a long time.
- **Rules and edge cases:**
  - 1. The app never archives a listing for being unopened and keeps no rule that does.
  - 2. The app never deletes a listing whose publisher has left, on the rule in MKT-9001.
  - 3. The app never counts a listing's opens and never uses one to decide what to show.
  - 4. No copy calls an old listing legacy, retired or deprecated.
  - 5. The app never renames an old listing to mark it.
  - 6. The app never moves an old listing to a separate part of the marketplace.
  - 7. The help states in one sentence that a listing stays while its publisher keeps it listed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10900.
- **Acceptance:**
  - [ ] No archiving for age.
  - [ ] Nothing deleted.
  - [ ] No open counts.
  - [ ] No legacy words.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no age based path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** The sentence is translated.
