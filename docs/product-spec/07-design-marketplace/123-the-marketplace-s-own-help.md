# 07.123 Design marketplace: the marketplace's own help

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's help strings sit with each feature's own copy; no marketplace help page exists at this commit. An install is MKT-4000 and removal is MKT-11100.

### MKT-12300 A help page about the marketplace

- **Parent / sub-features:** child of MKT-2000, children MKT-12300.1 (the page), MKT-12300.2 (the words), MKT-12300.3 (limits)
- **What it does:** Says in a few sentences what the marketplace does and what it never does.
- **Rules and edge cases:**
  - 1. The help page says what a listing is, what an install does and how a design is removed.
  - 2. The page never explains how to publish and never mentions an account.
  - 3. The page never shows a screenshot and never shows a moving picture.
  - 4. The page sits behind one action on the marketplace's own screen and the app never opens it on its own.
  - 5. The app never shows a help line over a listing and never shows a first run tour.
  - 6. The page keeps its own words short and the app never adds a second page of help.
  - 7. The app never counts how often the help is opened.
- **Data:** help text.
- **API and events:** none.
- **UI:** the help page.
- **Repo placement:** strings.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] Three things explained.
  - [ ] No publishing.
  - [ ] No images.
  - [ ] Opened by the user only.
  - [ ] One page only.
- **Test plan:** copy review, visual check of the help page.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace help page exists at commit 37105ab.
- **Arabic and RTL:** The page follows the device's language.

### MKT-12301 A help line inside a listing

- **Parent / sub-features:** child of MKT-12300, children MKT-12301.1 (the line), MKT-12301.2 (the place), MKT-12301.3 (limits)
- **What it does:** Puts one short line beside an action that might puzzle a user, and no more.
- **Rules and edge cases:**
  - 1. A line explains what an install does in one sentence and sits beside the install action.
  - 2. The app never shows a line beside the report action, on the rule in MKT-11200.
  - 3. The line never names the app's own parts and never shows a term a user has not met.
  - 4. The app never shows two help lines on one listing.
  - 5. A line never covers a listing's description, on the rule in MKT-12100.
  - 6. The app never opens a help page from a line and never shows a link.
  - 7. The app never changes a line's words for one listing and not another.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** strings.
- **Dependencies:** MKT-12300.
- **Acceptance:**
  - [ ] One sentence.
  - [ ] Beside the install action.
  - [ ] No jargon.
  - [ ] One line per listing.
  - [ ] No link.
- **Test plan:** copy review of every listing state.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace help line exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-12302 Help for a design that will not load

- **Parent / sub-features:** child of MKT-12300, children MKT-12302.1 (the words), MKT-12302.2 (the place), MKT-12302.3 (limits)
- **What it does:** Explains a load failure in the app's own words without a troubleshooting list.
- **Rules and edge cases:**
  - 1. The help says in one sentence that a design that will not load leaves a page in the app's own look.
  - 2. The app never lists steps to fix a design.
  - 3. The app never tells a user to reinstall and never tells them to clear anything.
  - 4. The app never names a file, a version or a code.
  - 5. The sentence sits in the same help page, on the rule in MKT-12300.
  - 6. The app never shows it beside a page that failed and never shows it twice.
  - 7. The app never asks the user to report the failure.
- **Data:** help text.
- **API and events:** none.
- **UI:** the help page.
- **Repo placement:** strings.
- **Dependencies:** MKT-12300.
- **Acceptance:**
  - [ ] One sentence.
  - [ ] No steps.
  - [ ] No reinstall advice.
  - [ ] No code or version.
  - [ ] Nothing asked.
- **Test plan:** copy review, check the failure state shows no help line.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace help page exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

### MKT-12303 Help in another language

- **Parent / sub-features:** child of MKT-12300, children MKT-12303.1 (the text), MKT-12303.2 (the layout), MKT-12303.3 (limits)
- **What it does:** Keeps the help page readable in the device's language and direction.
- **Rules and edge cases:**
  - 1. The help page shows in the device's language and the app never shows two languages at once.
  - 2. The page draws right to left in Arabic and the app never forces it the other way.
  - 3. The app never shows an English word inside an Arabic sentence.
  - 4. A device whose language the app does not carry shows the app's own words and the app says nothing about it.
  - 5. The page keeps its own line lengths in either direction.
  - 6. The app never mixes a direction mark into the page.
  - 7. The app never sends the page's text anywhere.
- **Data:** help text.
- **API and events:** none.
- **UI:** the help page.
- **Repo placement:** strings.
- **Dependencies:** MKT-12300.
- **Acceptance:**
  - [ ] Device's language.
  - [ ] Direction kept.
  - [ ] No mixed language.
  - [ ] Fallback stated.
  - [ ] Nothing sent.
- **Test plan:** visual check in both languages.
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no marketplace help page exists at commit 37105ab.
- **Arabic and RTL:** This entry is the direction case.

### MKT-12304 What the help never becomes

- **Parent / sub-features:** child of MKT-12300, children MKT-12304.1 (no tour), MKT-12304.2 (no contact), MKT-12304.3 (limits)
- **What it does:** Keeps the help a page a user opens and not something the app does to them.
- **Rules and edge cases:**
  - 1. The app never shows a tour, a coach mark or a pointer on the marketplace.
  - 2. The app never shows the help page on a first visit.
  - 3. The help never shows a way to contact the app's makers and never shows an address.
  - 4. The app never asks a user whether the help answered their question.
  - 5. The app never counts help opens and never reports one.
  - 6. The app never changes the help's words for one user and not another.
  - 7. The help states in one sentence that a listing shows a design and an install adds it to the device.
- **Data:** help text.
- **API and events:** none.
- **UI:** the help page.
- **Repo placement:** strings.
- **Dependencies:** MKT-12300.
- **Acceptance:**
  - [ ] No tour.
  - [ ] Not shown on a first visit.
  - [ ] No contact details.
  - [ ] No question asked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check a first visit shows no help.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace help page exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
