# 07.122 Design marketplace: a design installed from a file

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The plugin contract is `packages/core/src/plugin.ts` and loading is `apps/web/src/lib/plugins.ts`. An install is MKT-4000 and the installed list is MKT-10700.

### MKT-12200 Installing a design from a file on the device

- **Parent / sub-features:** child of MKT-4000, children MKT-12200.1 (the file), MKT-12200.2 (the install), MKT-12200.3 (limits)
- **What it does:** Adds a design a user has as a file on their device, without a listing behind it.
- **Rules and edge cases:**
  - 1. A design file the app can read installs and appears in the installed list, on the rule in MKT-10700.
  - 2. The app never asks the user to name the design and takes the name from the file.
  - 3. The app never fetches anything from the network to finish an install from a file.
  - 4. The app never shows a listing for a design installed this way.
  - 5. A file the app cannot read shows one line in the app's own words and the app never installs part of it.
  - 6. The app never keeps the file itself after an install.
  - 7. The app never counts installs from files.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-4000.
- **Acceptance:**
  - [ ] Installs and lists.
  - [ ] Name from the file.
  - [ ] Nothing fetched.
  - [ ] No listing created.
  - [ ] File not kept.
- **Test plan:** unit (install from a file), visual check of the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/plugins.ts` loads plugins at commit 37105ab and carries no install from a file path.
- **Arabic and RTL:** The design's name follows its own direction.

### MKT-12201 A design file that is not a design

- **Parent / sub-features:** child of MKT-12200, children MKT-12201.1 (the check), MKT-12201.2 (the words), MKT-12201.3 (limits)
- **What it does:** Keeps any other file from being read as a design.
- **Rules and edge cases:**
  - 1. A file that is not a design shows one line saying it could not be read and the app never installs it.
  - 2. The app never guesses a design out of a file's name and never reads a file by its extension alone.
  - 3. The line never shows the file's name, its path or its size.
  - 4. The app never opens a file that is not a design and never shows part of one.
  - 5. The app never keeps the file after a failed read.
  - 6. The app never asks the user to try another file.
  - 7. The app never sends the file anywhere.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12200.
- **Acceptance:**
  - [ ] One line, app's words.
  - [ ] Nothing installed.
  - [ ] No file name shown.
  - [ ] Nothing opened in part.
  - [ ] File not kept.
- **Test plan:** unit (install from a file that is not a design), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no file check exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-12202 A design file that names a design already installed

- **Parent / sub-features:** child of MKT-12200, children MKT-12202.1 (the install), MKT-12202.2 (the list), MKT-12202.3 (limits)
- **What it does:** Keeps one design from sitting twice in the installed list when a file carries a design already there.
- **Rules and edge cases:**
  - 1. A file carrying a design already on the device leaves one copy and the app never adds a second.
  - 2. The app never replaces the installed copy with the file's copy and never asks which to keep.
  - 3. The installed list keeps the copy's own name, on the rule in MKT-11702.
  - 4. The app never keeps the file's copy anywhere after the install.
  - 5. A user who wants the file's copy removes the installed one first, on the rule in MKT-11100.
  - 6. The app never marks the copy as updated.
  - 7. The app never counts the attempt.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12200.
- **Acceptance:**
  - [ ] One copy only.
  - [ ] Nothing replaced.
  - [ ] Name kept.
  - [ ] No copy kept.
  - [ ] Nothing marked.
- **Test plan:** unit (install from a file for a design already present).
- **Sources:** our design.
- **Baseline:** `[ ]` no file install path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12203 A design file from another device

- **Parent / sub-features:** child of MKT-12200, children MKT-12203.1 (the file), MKT-12203.2 (the pages), MKT-12203.3 (limits)
- **What it does:** Keeps a design made on one device usable on another without an account.
- **Rules and edge cases:**
  - 1. A design file from another device installs and works, and the app never asks for an account to use it.
  - 2. The app never checks whether the file came from another device and never marks one.
  - 3. A page that uses the design keeps its own values, on the rule in MKT-11901.
  - 4. The app never sends the file's contents anywhere after the install.
  - 5. The app never links the design to the device it came from.
  - 6. The app never asks the user to confirm the file came from a device they trust.
  - 7. The app never counts devices a design came from.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12200.
- **Acceptance:**
  - [ ] Installs and works.
  - [ ] No account asked.
  - [ ] No device marked.
  - [ ] Nothing sent.
  - [ ] No counts.
- **Test plan:** unit (install from a file made elsewhere).
- **Sources:** our design.
- **Baseline:** `[ ]` no file install path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12204 What an install from a file never does

- **Parent / sub-features:** child of MKT-12200, children MKT-12204.1 (no listing), MKT-12204.2 (no sharing), MKT-12204.3 (limits)
- **What it does:** Keeps a file install a private act with nothing published about it.
- **Rules and edge cases:**
  - 1. The app never publishes a design installed from a file and never creates a listing for one.
  - 2. The app never sends the design to another device.
  - 3. The app never shows a design installed this way in search results, on the rule in MKT-11300.
  - 4. The app never counts designs installed from files.
  - 5. The app never asks the user for a publisher name.
  - 6. The app never marks the design as coming from a file in the installed list.
  - 7. The help states in one sentence that a design can be added from a file on the device.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12200.
- **Acceptance:**
  - [ ] Nothing published.
  - [ ] Nothing sent.
  - [ ] Not in search.
  - [ ] No counts.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no publish path from a file install.
- **Sources:** our design.
- **Baseline:** `[ ]` no publish path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
