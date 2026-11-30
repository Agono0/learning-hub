# 06.120 Page designer: a page opened from a dashboard widget

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The dashboard widgets live in `apps/web/src/components/dashboard/widgets.tsx`. A shared page is DSG-5100 and a page's name is DSG-9300.

### DSG-12100 A widget that opens a page

- **Parent / sub-features:** child of DSG-2100, children DSG-12100.1 (the widget), DSG-12100.2 (the page), DSG-12100.3 (limits)
- **What it does:** Opens the page a user chose for the widget, without a second copy of the page in the widget.
- **Rules and edge cases:**
  - 1. A widget shows the page's own name and opens that page, and the app never shows the page's blocks inside the widget.
  - 2. A widget keeps the page a user chose and the app never swaps in another page.
  - 3. The app never lets a widget change a page's content and never shows an editing control in one.
  - 4. A page that was deleted leaves the widget showing one line in the app's own words, on the rule in DSG-6200.
  - 5. The app never opens a page in a new tab from a widget and never opens two pages from one tap.
  - 6. A widget shows no count of pages and no list of them.
  - 7. The app never adds a widget on the user's behalf.
- **Data:** pages, dashboard.
- **API and events:** none.
- **UI:** the dashboard.
- **Repo placement:** dashboard.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Name shown, page opens.
  - [ ] Blocks not in the widget.
  - [ ] Chosen page kept.
  - [ ] Deleted page said plainly.
  - [ ] One page per tap.
- **Test plan:** unit (widget target after a delete), visual check on the dashboard.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` draws the dashboard's widgets at commit 37105ab and carries no page target.
- **Arabic and RTL:** The widget's line follows the device's direction.

### DSG-12101 A widget on a page that is shared

- **Parent / sub-features:** child of DSG-12100, children DSG-12101.1 (the reader), DSG-12101.2 (the name), DSG-12101.3 (limits)
- **What it does:** Keeps a widget from showing a page to someone who was not given it.
- **Rules and edge cases:**
  - 1. A widget never shows a page that is not the user's own and never opens a shared page.
  - 2. The app never shows another user's page name in a widget.
  - 3. A shared page that a user saved keeps its own address and the app never puts it in a widget.
  - 4. The app never sends a widget's page to anyone.
  - 5. A reader of a shared page sees no dashboard and no widget, on the rule in DSG-5100.
  - 6. The app never shows a widget's page in a screenshot of the dashboard.
  - 7. The app never counts a widget's opens.
- **Data:** pages, dashboard.
- **API and events:** none.
- **UI:** the dashboard.
- **Repo placement:** dashboard.
- **Dependencies:** DSG-12100.
- **Acceptance:**
  - [ ] Only the user's own pages.
  - [ ] No shared page opened.
  - [ ] Nothing sent.
  - [ ] No widget for a reader.
  - [ ] No counts.
- **Test plan:** unit (widget target check), visual check of a shared page.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` carries no page target at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12102 A widget while the page is being edited

- **Parent / sub-features:** child of DSG-12100, children DSG-12102.1 (the open editor), DSG-12102.2 (a failed save), DSG-12102.3 (limits)
- **What it does:** Keeps a widget from showing a page's half saved state.
- **Rules and edge cases:**
  - 1. A widget shows the page as it was last saved and the app never shows unsaved changes in one.
  - 2. The app never refreshes a widget while a save is waiting.
  - 3. A save that fails leaves the widget showing the last saved page, on the rule in DSG-8400.
  - 4. The app never opens the editor from a widget and never puts a widget into an editing state.
  - 5. A widget never shows a page's name while it is empty and unsaved.
  - 6. The app never shows a saved mark in a widget.
  - 7. The app never blocks a page's save because a widget shows it.
- **Data:** pages, dashboard.
- **API and events:** none.
- **UI:** the dashboard.
- **Repo placement:** dashboard.
- **Dependencies:** DSG-12100.
- **Acceptance:**
  - [ ] Last saved state only.
  - [ ] No refresh mid save.
  - [ ] Failed save leaves the old state.
  - [ ] No editing from a widget.
  - [ ] Save never blocked.
- **Test plan:** unit (widget state during a save), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` carries no page target at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12103 A widget that has no page

- **Parent / sub-features:** child of DSG-12100, children DSG-12103.1 (the empty widget), DSG-12103.2 (the action), DSG-12103.3 (limits)
- **What it does:** Gives a new widget one plain line and one way to choose a page.
- **Rules and edge cases:**
  - 1. A widget with no page shows one line in the app's own words and one action to choose a page.
  - 2. The app never picks a page for the widget and never uses the last page opened.
  - 3. The action opens the page list, on the rule in DSG-2100, and the app never opens a picker of its own.
  - 4. The app never shows an empty frame with nothing in it.
  - 5. A user who closes the picker without choosing sees the widget as it was.
  - 6. The app never shows a hint about what a widget is for.
  - 7. The app never removes a widget for having no page.
- **Data:** dashboard.
- **API and events:** none.
- **UI:** the dashboard.
- **Repo placement:** dashboard.
- **Dependencies:** DSG-12100.
- **Acceptance:**
  - [ ] One line, app's words.
  - [ ] One action.
  - [ ] No page picked for the user.
  - [ ] No empty frame.
  - [ ] Widget kept.
- **Test plan:** visual check of a new widget, unit (widget state after closing the picker).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` carries no page target at commit 37105ab.
- **Arabic and RTL:** The line and the action are translated.

### DSG-12104 What a page widget never does

- **Parent / sub-features:** child of DSG-12100, children DSG-12104.1 (no live data), DSG-12104.2 (no counts), DSG-12104.3 (limits)
- **What it does:** Keeps a page widget a way in and not a second view of the page.
- **Rules and edge cases:**
  - 1. A widget never shows a page's blocks, its notes or its checklist state.
  - 2. The app never keeps a copy of a page inside a widget.
  - 3. The app never counts how often a widget opens its page.
  - 4. The app never shows a page's edit time in a widget.
  - 5. The app never shows a widget's page in a notification.
  - 6. The app never sorts the dashboard by a widget's page.
  - 7. The help states in one sentence that a widget opens a page and shows nothing from it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12100.
- **Acceptance:**
  - [ ] No blocks shown.
  - [ ] No copy kept.
  - [ ] No counts.
  - [ ] No edit time.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the widget's contents.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` carries no page target at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
