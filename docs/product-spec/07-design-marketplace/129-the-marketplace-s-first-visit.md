# 07.129 Design marketplace: the marketplace's first visit

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The front page is MKT-11400, the marketplace's help is MKT-12300 and an install is MKT-4000. No first visit path exists at this commit.

### MKT-12900 The first time a user opens the marketplace

- **Parent / sub-features:** child of MKT-2000, children MKT-12900.1 (the screen), MKT-12900.2 (the words), MKT-12900.3 (limits)
- **What it does:** Shows the front page as it is, with no tour and no setup.
- **Rules and edge cases:**
  - 1. A first visit shows the front page as every visit does and the app never shows a different first screen.
  - 2. The app never shows a tour, a coach mark or a pointer.
  - 3. The app never asks the user to pick categories.
  - 4. The app never asks the user to sign in or to give a name.
  - 5. The app never shows a line about what the marketplace is on the first visit, and the help sits behind its own action, on the rule in MKT-12300.
  - 6. The app never counts first visits.
  - 7. The app never keeps a mark that the first visit happened.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] Same front page.
  - [ ] No tour.
  - [ ] Nothing asked.
  - [ ] Help behind its action.
  - [ ] No mark kept.
- **Test plan:** device check on a fresh install, visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no first visit path exists at commit 37105ab.
- **Arabic and RTL:** The page follows the device's language.

### MKT-12901 A marketplace with nothing on it yet

- **Parent / sub-features:** child of MKT-12900, children MKT-12901.1 (the page), MKT-12901.2 (the words), MKT-12901.3 (limits)
- **What it does:** Keeps a first visit to an empty marketplace from looking broken, on the empty rule.
- **Rules and edge cases:**
  - 1. An empty marketplace shows the search field, the categories and one line in the app's own words, on the rule in MKT-11401.
  - 2. The app never shows a placeholder card and never shows an empty row.
  - 3. The app never shows a spinner that does not end.
  - 4. The app never shows a line about a connection.
  - 5. The app never asks the user to come back later.
  - 6. The app never shows an error code.
  - 7. The app never counts empty visits.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12900.
- **Acceptance:**
  - [ ] Search and categories shown.
  - [ ] One line.
  - [ ] No placeholder card.
  - [ ] No connection line.
  - [ ] No error code.
- **Test plan:** visual check with an empty marketplace.
- **Sources:** our design.
- **Baseline:** `[ ]` no front page exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-12902 A first install

- **Parent / sub-features:** child of MKT-12900, children MKT-12902.1 (the install), MKT-12902.2 (the words), MKT-12902.3 (limits)
- **What it does:** Keeps a first install as plain as every other and says nothing extra about it.
- **Rules and edge cases:**
  - 1. A first install works like any other and the app never shows a different line for it, on the rule in MKT-4000.
  - 2. The app never shows a tip about using the design after a first install.
  - 3. The app never asks the user to rate the design or the marketplace.
  - 4. The app never shows a badge for a first install.
  - 5. The app never sends a message about a first install.
  - 6. The app never counts first installs.
  - 7. The app never keeps a mark that an install was the first.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12900.
- **Acceptance:**
  - [ ] Same as any install.
  - [ ] No tip.
  - [ ] No rating asked.
  - [ ] No badge.
  - [ ] No mark kept.
- **Test plan:** unit (first install), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no first install path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12903 A first visit on a phone

- **Parent / sub-features:** child of MKT-12900, children MKT-12903.1 (the layout), MKT-12903.2 (the action), MKT-12903.3 (limits)
- **What it does:** Keeps a first visit on a small screen free of a second layout.
- **Rules and edge cases:**
  - 1. A first visit on a phone shows the phone layout, on the rule in MKT-8200.
  - 2. The app never shows a different first screen for a phone.
  - 3. The search field sits at the top and the app never pushes it below a row of listings.
  - 4. The app never shows a sideways row on a first visit.
  - 5. The app never asks the user to turn the phone.
  - 6. The app never shows a line about the screen's size.
  - 7. The app never counts a device's first visit.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace front page, phone.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12900.
- **Acceptance:**
  - [ ] Phone layout.
  - [ ] Search at the top.
  - [ ] No sideways row.
  - [ ] Nothing asked.
  - [ ] No counts.
- **Test plan:** visual check on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no front page exists at commit 37105ab.
- **Arabic and RTL:** The page follows the device's direction.

### MKT-12904 What a first visit never becomes

- **Parent / sub-features:** child of MKT-12900, children MKT-12904.1 (no account), MKT-12904.2 (no report), MKT-12904.3 (limits)
- **What it does:** Keeps a first visit from turning into an account, a survey or a message.
- **Rules and edge cases:**
  - 1. The app never asks for an account on a first visit and never offers one.
  - 2. The app never shows a survey and never asks how the user found the marketplace.
  - 3. The app never sends a welcome message.
  - 4. The app never shows a notice about new designs.
  - 5. The app never counts visits and never reports one.
  - 6. The app never changes the front page for a first visit.
  - 7. The help states in one sentence that the marketplace shows listings a user can install.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12900.
- **Acceptance:**
  - [ ] No account.
  - [ ] No survey.
  - [ ] No welcome message.
  - [ ] No notice.
  - [ ] Behaviour stated.
- **Test plan:** copy review, device check on a fresh install.
- **Sources:** our design.
- **Baseline:** `[ ]` no first visit path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
