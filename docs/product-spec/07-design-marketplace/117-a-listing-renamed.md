# 07.117 Design marketplace: a listing renamed by its publisher

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/online/index.ts` carries `communityItemSchema`, the shape a listing travels in. A publisher's name is MKT-9200, an install is MKT-4000 and the installed list is MKT-10700.

### MKT-11700 A design whose listing name changes

- **Parent / sub-features:** child of MKT-2000, children MKT-11700.1 (the listing), MKT-11700.2 (an installed copy), MKT-11700.3 (limits)
- **What it does:** Shows a listing's new name on its page and leaves an installed copy's name alone.
- **Rules and edge cases:**
  - 1. A renamed listing shows its new name the next time its page is opened and the app never shows the old one there.
  - 2. An installed copy keeps the name it was installed under and the app never renames it.
  - 3. The installed list shows the design's own name and the app never shows two names for one design.
  - 4. A page that used the design keeps its own text and the app never rewrites anything.
  - 5. The app never tells a user that a design was renamed.
  - 6. The app never treats a rename as a new design and never adds a second installed copy.
  - 7. The app never keeps a history of a listing's names.
- **Data:** listings, installed designs.
- **API and events:** none.
- **UI:** the listing page, the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] New name on the listing.
  - [ ] Installed name kept.
  - [ ] One name in the list.
  - [ ] No message.
  - [ ] No second copy.
- **Test plan:** unit (listing and installed copy after a rename), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a listing's own name at commit 37105ab and no rule covers a rename.
- **Arabic and RTL:** Each name follows its own direction.

### MKT-11701 A rename that makes two listings look alike

- **Parent / sub-features:** child of MKT-11700, children MKT-11701.1 (the results), MKT-11701.2 (the row), MKT-11701.3 (limits)
- **What it does:** Keeps two listings with one name apart by their publishers, on the rule for similar names.
- **Rules and edge cases:**
  - 1. Two listings with the same name each keep their own page and the app never joins them.
  - 2. Each result row shows the publisher's name beside the design's name, on the rule in MKT-10600.
  - 3. The app never numbers two listings and never adds a mark to tell them apart.
  - 4. The app never shows a line about two listings having the same name.
  - 5. A user who opens one listing sees that listing's own publisher.
  - 6. The app never blocks a rename because another listing holds the name.
  - 7. The app never renames a listing on a publisher's behalf.
- **Data:** listings.
- **API and events:** none.
- **UI:** search, the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11700.
- **Acceptance:**
  - [ ] Pages kept apart.
  - [ ] Publisher on each row.
  - [ ] No numbering.
  - [ ] Rename never blocked.
  - [ ] Nothing renamed for a publisher.
- **Test plan:** unit (two listings, one name), visual check of the rows.
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a listing's own name at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11702 A design renamed and installed again

- **Parent / sub-features:** child of MKT-11700, children MKT-11702.1 (the install), MKT-11702.2 (the list), MKT-11702.3 (limits)
- **What it does:** Keeps one design from sitting twice in the installed list under two names.
- **Rules and edge cases:**
  - 1. Installing a renamed design that is already on the device leaves one copy and the app never adds a second.
  - 2. The installed list shows the name the copy was installed under and the app never shows the new one there.
  - 3. The app never updates an installed copy's name from the listing, on the rule in MKT-11700.
  - 4. The app never marks a copy as out of date because its name changed.
  - 5. A user who wants the new name removes the copy and installs it again, on the rules in MKT-11100 and MKT-11103.
  - 6. The app never shows a count of renamed designs.
  - 7. The app never asks the user which name to keep.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11700.
- **Acceptance:**
  - [ ] One copy only.
  - [ ] Old name kept.
  - [ ] Not marked out of date.
  - [ ] Removal is the user's choice.
  - [ ] Nothing asked.
- **Test plan:** unit (install after a rename), check the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an install after a rename at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11703 A listing renamed while a user reads it

- **Parent / sub-features:** child of MKT-11700, children MKT-11703.1 (the open page), MKT-11703.2 (the words), MKT-11703.3 (limits)
- **What it does:** Keeps an open listing page whole when its name changes underneath it.
- **Rules and edge cases:**
  - 1. An open listing keeps the name it was opened with until the user leaves it.
  - 2. The app never redraws the page's name mid-read and never shows a notice.
  - 3. The next time the page opens it shows the new name, on the rule in MKT-11700.
  - 4. The app never reloads the page on its own to apply a rename.
  - 5. An install made from the open page works and the app never refuses it for the rename.
  - 6. The app never keeps both names on one page.
  - 7. The app never shows a rename in the page's own address.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11700.
- **Acceptance:**
  - [ ] Open page unchanged.
  - [ ] No notice.
  - [ ] New name on the next open.
  - [ ] No reload.
  - [ ] Install works.
- **Test plan:** unit (open listing during a rename).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an open listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11704 What a rename never does

- **Parent / sub-features:** child of MKT-11700, children MKT-11704.1 (no notice), MKT-11704.2 (no counts), MKT-11704.3 (limits)
- **What it does:** Keeps a rename a quiet change with nothing sent about it.
- **Rules and edge cases:**
  - 1. The app never sends a message about a rename to anyone who installed the design.
  - 2. The app never shows a list of recently renamed designs.
  - 3. The app never counts renames and never shows a count on a listing.
  - 4. The app never changes a listing's address because its name changed.
  - 5. The app never marks a renamed listing as new.
  - 6. The app never moves a renamed listing in search order, on the rule in MKT-3000.
  - 7. The help states in one sentence that a listing's name comes from its publisher.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11700.
- **Acceptance:**
  - [ ] No messages.
  - [ ] No recent list.
  - [ ] No counts.
  - [ ] Address unchanged.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (search order after a rename).
- **Sources:** our design.
- **Baseline:** `[ ]` no rename notice exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
