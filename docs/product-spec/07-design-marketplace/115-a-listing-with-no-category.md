# 07.115 Design marketplace: a listing with no category

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/online/index.ts` carries `communityItemSchema`, the shape a listing travels in. Categories are MKT-7100 and search order is MKT-3000.

### MKT-11500 A listing that names no category

- **Parent / sub-features:** child of MKT-7100, children MKT-11500.1 (the listing), MKT-11500.2 (the category pages), MKT-11500.3 (limits)
- **What it does:** Keeps a listing without a category usable and out of category pages it does not belong to.
- **Rules and edge cases:**
  - 1. A listing with no category opens and installs like any other and the app never blocks it for the gap.
  - 2. The listing's page shows no category line and the app never writes a category in for it.
  - 3. The app never shows the listing on a category page and never guesses one.
  - 4. A search by name still finds the listing, on the rule in MKT-3000.
  - 5. The app never shows a line saying the category is missing.
  - 6. The app never groups such listings under a heading of their own.
  - 7. A listing that names a category the app does not carry is not this case and follows MKT-11502.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-7100.
- **Acceptance:**
  - [ ] Opens and installs.
  - [ ] No category line.
  - [ ] Not on a category page.
  - [ ] Findable by name.
  - [ ] No missing line.
- **Test plan:** unit (listing with no category), check the category pages.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` carries `communityItemSchema` at commit 37105ab with no category field in the shape.
- **Arabic and RTL:** Direction independent.

### MKT-11501 A category with only one listing in it

- **Parent / sub-features:** child of MKT-11500, children MKT-11501.1 (the page), MKT-11501.2 (the row), MKT-11501.3 (limits)
- **What it does:** Shows a category with one listing without padding it with anything else.
- **Rules and edge cases:**
  - 1. A category page with one listing shows that one listing and the app never fills the page with others.
  - 2. The app never shows a suggested listing in a category.
  - 3. The app never shows the category's listing count.
  - 4. The page keeps the category's own name at the top and the app never adds a second heading.
  - 5. The app never shows an empty slot where another listing would be.
  - 6. A category that loses its last listing shows the empty line, on the rule in MKT-11401.
  - 7. The app never sorts a category by anything but the order in MKT-3000.
- **Data:** listings.
- **API and events:** none.
- **UI:** the category page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11500.
- **Acceptance:**
  - [ ] One listing shown.
  - [ ] No suggestions.
  - [ ] No count.
  - [ ] One heading.
  - [ ] Order unchanged.
- **Test plan:** unit (category page with one listing), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries no category field at commit 37105ab.
- **Arabic and RTL:** The category name follows the device's language.

### MKT-11502 A category the app does not carry

- **Parent / sub-features:** child of MKT-11500, children MKT-11502.1 (the listing), MKT-11502.2 (the words), MKT-11502.3 (limits)
- **What it does:** Keeps a listing whose category the app does not know readable, and says nothing about it.
- **Rules and edge cases:**
  - 1. A listing naming a category the app does not carry opens and installs, on the rule in MKT-11500.
  - 2. The listing's page shows the category's own name as it was written and the app never replaces it.
  - 3. The app never shows that category on a category page.
  - 4. The app never shows a line about an unknown category.
  - 5. The app never moves the listing into a category of its own choosing.
  - 6. A search by the category's name never returns the listing, on the rule in MKT-11300.
  - 7. The app never asks the publisher which category was meant.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11500.
- **Acceptance:**
  - [ ] Opens and installs.
  - [ ] Category name as written.
  - [ ] Not on a category page.
  - [ ] No line about it.
  - [ ] Nothing asked.
- **Test plan:** unit (listing with an unknown category).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries no category field at commit 37105ab.
- **Arabic and RTL:** The category name keeps its own direction.

### MKT-11503 A listing whose category changes

- **Parent / sub-features:** child of MKT-11500, children MKT-11503.1 (the listing), MKT-11503.2 (an installed copy), MKT-11503.3 (limits)
- **What it does:** Keeps a category change from touching a design a user already installed.
- **Rules and edge cases:**
  - 1. A listing that moves to another category shows its new category the next time it is opened.
  - 2. The app never changes an installed design because its listing's category changed.
  - 3. The app never moves an installed design between groups in the installed list, on the rule in MKT-10700.
  - 4. The app never tells a user that a category changed.
  - 5. A listing that loses its category follows MKT-11500 and keeps working.
  - 6. The app never keeps both categories for one listing.
  - 7. The app never counts category changes.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11500.
- **Acceptance:**
  - [ ] New category shown.
  - [ ] Installed design untouched.
  - [ ] No message.
  - [ ] One category only.
  - [ ] No counts.
- **Test plan:** unit (listing after a category change).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries no category field at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11504 What a category never does

- **Parent / sub-features:** child of MKT-11500, children MKT-11504.1 (no gating), MKT-11504.2 (no counts), MKT-11504.3 (limits)
- **What it does:** Keeps a category a way of finding a listing and not a rule about it.
- **Rules and edge cases:**
  - 1. A category never decides whether a listing installs and the app never refuses one for its category.
  - 2. The app never counts listings per category and never shows a count.
  - 3. The app never suggests a category for a listing and never asks a publisher to pick one.
  - 4. The app never orders categories by size.
  - 5. The app never hides a category a user has never opened.
  - 6. The app never keeps a user's last category, on the rule in MKT-11403.
  - 7. The help states in one sentence that categories group listings and nothing else.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11500.
- **Acceptance:**
  - [ ] Never gates an install.
  - [ ] No counts.
  - [ ] No suggestions.
  - [ ] Categories not ordered by size.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (install of a listing in any category).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries no category field at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
