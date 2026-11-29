# 07.82 Design marketplace: an item that needs another item

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the plugin loader. Everything below is our design unless a Sources line says otherwise. Install is MKT-5500s and the installed list is MKT-5600; this covers a dependency between items.

### MKT-8200 An item that lists what it needs

- **Parent / sub-features:** child of MKT-5500, children MKT-8200.1 (stated), MKT-8200.2 (page), MKT-8200.3 (limits)
- **What it does:** States what an item needs before a reader installs it, since finding out afterwards is a broken promise.
- **Rules and edge cases:**
  - 1. An item may name other items it needs, and the page lists each one with its publisher.
  - 2. The page states whether each needed item is installed on this device.
  - 3. The list of needs is set by the publisher and is not worked out by the app.
  - 4. The app never installs a needed item on the reader's behalf.
  - 5. A test asserts the needs are listed.
  - 6. A test asserts the installed state of each.
  - 7. A test asserts no automatic install.
- **Data:** item needs, install state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-5500.
- **Acceptance:**
  - [ ] Needs listed.
  - [ ] Installed state shown.
  - [ ] Publisher sets them.
  - [ ] Never auto installed.
- **Test plan:** unit (page), integration (install).
- **Sources:** our design.
- **Baseline:** `[ ]` no dependency field.
- **Arabic and RTL:** Names render in their own direction.

### MKT-8201 Installing with a need missing

- **Parent / sub-features:** child of MKT-8200, children MKT-8201.1 (refused), MKT-8201.2 (message), MKT-8201.3 (limits)
- **What it does:** Stops an install that cannot work, and says which item is missing.
- **Rules and edge cases:**
  - 1. An install is refused while a needed item is missing, and the line names the missing item.
  - 2. The line offers a link to the missing item's page and nothing else.
  - 3. A refused install leaves nothing on the device.
  - 4. The app never installs part of an item and marks it incomplete.
  - 5. A test asserts the refusal and the name.
  - 6. A test asserts the link.
  - 7. A test asserts nothing is left behind.
- **Data:** item needs, install state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-8200.
- **Acceptance:**
  - [ ] Refused with the name.
  - [ ] Link to it.
  - [ ] Nothing left behind.
  - [ ] Never partial.
- **Test plan:** unit (refusal), integration (install).
- **Sources:** our design.
- **Baseline:** `[ ]` no dependency check.
- **Arabic and RTL:** The line is translated.

### MKT-8202 Removing an item another item needs

- **Parent / sub-features:** child of MKT-8200, children MKT-8202.1 (warn), MKT-8202.2 (remove), MKT-8202.3 (limits)
- **What it does:** States what a removal breaks, without blocking it.
- **Rules and edge cases:**
  - 1. Removing an item that another installed item needs shows one line naming the items that need it.
  - 2. The removal goes ahead when the reader confirms, and the app never blocks it.
  - 3. The items that needed it are marked as missing a need, and they are not removed.
  - 4. The app never removes a dependent item on its own.
  - 5. A test asserts the line names the dependents.
  - 6. A test asserts the removal works.
  - 7. A test asserts nothing else is removed.
- **Data:** item needs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-8200.
- **Acceptance:**
  - [ ] Dependents named.
  - [ ] Removal allowed.
  - [ ] Dependents marked.
  - [ ] Nothing else removed.
- **Test plan:** integration (remove), unit (marks).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for removal.
- **Arabic and RTL:** The line is translated.

### MKT-8203 A need that points at a withdrawn item

- **Parent / sub-features:** child of MKT-8200, children MKT-8203.1 (withdrawn), MKT-8203.2 (installed), MKT-8203.3 (limits)
- **What it does:** Keeps a withdrawn dependency from leaving a reader with no way to install anything.
- **Rules and edge cases:**
  - 1. Where a needed item is withdrawn, the page states that the need cannot be installed and names the item.
  - 2. A reader who already has the needed item can install the dependent item, since the need is met.
  - 3. The app never installs a withdrawn item to satisfy a need.
  - 4. The page never offers a replacement for the withdrawn need.
  - 5. A test asserts the statement.
  - 6. A test asserts an existing need is accepted.
  - 7. A test asserts no withdrawal override.
- **Data:** item needs, item state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-8200.
- **Acceptance:**
  - [ ] Withdrawn need stated.
  - [ ] Existing need accepted.
  - [ ] Never installed if withdrawn.
  - [ ] No replacement offered.
- **Test plan:** unit (state), integration (install).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a withdrawn need.
- **Arabic and RTL:** The line is translated.

### MKT-8204 What a dependency does not promise

- **Parent / sub-features:** child of MKT-8200, children MKT-8204.1 (no resolution), MKT-8204.2 (wording), MKT-8204.3 (limits)
- **What it does:** Keeps the app from building a resolver or a bundle of items.
- **Rules and edge cases:**
  - 1. There is no dependency resolution, no version matching and no bundle.
  - 2. The app never chooses which version of a needed item to install.
  - 3. No copy calls a needed item a requirement, a package or a library.
  - 4. The help states that an item lists what it needs and that the reader installs it, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no resolver path exists.
  - 7. A test asserts no bundle field exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8200.
- **Acceptance:**
  - [ ] No resolution.
  - [ ] No version choice.
  - [ ] No package wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
