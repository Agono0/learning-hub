# 06.125 Page designer: the template gallery

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. No template gallery exists in the app at this commit; the pages it would create follow DSG-9300 for a name and DSG-2000 for blocks.

### DSG-12600 A page made from a template

- **Parent / sub-features:** child of DSG-2100, children DSG-12600.1 (the page), DSG-12600.2 (the gallery), DSG-12600.3 (limits)
- **What it does:** Starts a new page from a template's own blocks and leaves the template untouched.
- **Rules and edge cases:**
  - 1. A page made from a template copies the template's blocks once and the app never keeps a link to the template.
  - 2. The new page carries its own name and the app never names it after the template.
  - 3. A change to the new page never changes the template and the app never writes back to one.
  - 4. A change to the template never changes a page already made from it.
  - 5. The app never makes a page from a template without the user choosing one.
  - 6. The app never counts pages made from a template.
  - 7. The app never shows a template's own author on the page it makes.
- **Data:** pages, templates.
- **API and events:** none.
- **UI:** the template gallery.
- **Repo placement:** page list.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Blocks copied once.
  - [ ] Own name.
  - [ ] No write back to the template.
  - [ ] Chosen by the user.
  - [ ] No counts.
- **Test plan:** unit (page and template after an edit), visual check of a new page.
- **Sources:** our design.
- **Baseline:** `[ ]` no template gallery exists at commit 37105ab and no template copy path exists.
- **Arabic and RTL:** The new page follows the device's direction.

### DSG-12601 The gallery's own list

- **Parent / sub-features:** child of DSG-12600, children DSG-12601.1 (the rows), DSG-12601.2 (the order), DSG-12601.3 (limits)
- **What it does:** Shows a short list of templates in a fixed order, without a search or a ranking.
- **Rules and edge cases:**
  - 1. The gallery shows every template the app carries in one list and the app never paginates it.
  - 2. The order is the app's own and the app never reorders it for a user.
  - 3. The app never ranks templates by how often they are used.
  - 4. The app never shows a search field over templates.
  - 5. The app never shows a template's block count.
  - 6. A row shows the template's name and one line about it, and the app never shows a preview image.
  - 7. The app never hides a template the user has used before.
- **Data:** templates.
- **API and events:** none.
- **UI:** the template gallery.
- **Repo placement:** page list.
- **Dependencies:** DSG-12600.
- **Acceptance:**
  - [ ] One list.
  - [ ] App's own order.
  - [ ] No ranking.
  - [ ] No search.
  - [ ] No block count.
- **Test plan:** visual check of the gallery, unit (row order).
- **Sources:** our design.
- **Baseline:** `[ ]` no template gallery exists at commit 37105ab.
- **Arabic and RTL:** Template names follow the device's language.

### DSG-12602 A template the app does not carry

- **Parent / sub-features:** child of DSG-12600, children DSG-12602.1 (the page), DSG-12602.2 (the words), DSG-12602.3 (limits)
- **What it does:** Keeps a page made from a template the app no longer carries readable.
- **Rules and edge cases:**
  - 1. A page made from a template stays as it was when the app stops carrying that template.
  - 2. The app never marks the page as orphaned and never shows a line about the template.
  - 3. The app never removes a template's blocks from a page.
  - 4. The app never offers to convert a page to another template.
  - 5. A page whose blocks the app cannot read shows the app's own plain text, on the rule in DSG-11700.
  - 6. The app never asks the user to pick a template again.
  - 7. The app never counts pages whose template is gone.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12600.
- **Acceptance:**
  - [ ] Page stays as it was.
  - [ ] No orphan line.
  - [ ] No conversion offered.
  - [ ] Plain text fallback.
  - [ ] Nothing asked.
- **Test plan:** unit (page after its template is removed).
- **Sources:** our design.
- **Baseline:** `[ ]` no template gallery exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12603 A template on a phone

- **Parent / sub-features:** child of DSG-12600, children DSG-12603.1 (the list), DSG-12603.2 (the action), DSG-12603.3 (limits)
- **What it does:** Keeps the gallery usable on a small screen without a second layout.
- **Rules and edge cases:**
  - 1. The gallery shows its rows one under another on a phone and the app never puts them in a sideways row.
  - 2. Each row keeps the same height and the app never lets one grow for a long name.
  - 3. A name longer than the row is cut with a mark, on the rule in AMB-11400.
  - 4. One tap makes the page and the app never asks for a second.
  - 5. The app never shows a preview of a template on a phone.
  - 6. The app never puts the gallery behind a menu on a phone.
  - 7. The app never reorders rows for a narrow screen.
- **Data:** templates.
- **API and events:** none.
- **UI:** the template gallery, phone.
- **Repo placement:** page list.
- **Dependencies:** DSG-12600.
- **Acceptance:**
  - [ ] Rows stacked.
  - [ ] Equal heights.
  - [ ] Long name cut.
  - [ ] One tap.
  - [ ] Not behind a menu.
- **Test plan:** visual check on a narrow phone screen.
- **Sources:** our design.
- **Baseline:** `[ ]` no template gallery exists at commit 37105ab.
- **Arabic and RTL:** Rows follow the device's direction.

### DSG-12604 What a template never does

- **Parent / sub-features:** child of DSG-12600, children DSG-12604.1 (no content), DSG-12604.2 (no network), DSG-12604.3 (limits)
- **What it does:** Keeps templates in the app and free of anyone else's content.
- **Rules and edge cases:**
  - 1. A template never carries a user's own text and the app never fills one with a page's content.
  - 2. The app never fetches a template from a server and never updates one over the network.
  - 3. The app never sends a page made from a template anywhere.
  - 4. The app never shows a template's own author or a link.
  - 5. The app never counts template use and never reports one.
  - 6. The app never adds a template on the user's behalf.
  - 7. The help states in one sentence that a template starts a page and nothing more.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12600.
- **Acceptance:**
  - [ ] No user content.
  - [ ] Nothing fetched.
  - [ ] Nothing sent.
  - [ ] No author shown.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no request on opening the gallery.
- **Sources:** our design.
- **Baseline:** `[ ]` no template gallery exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
