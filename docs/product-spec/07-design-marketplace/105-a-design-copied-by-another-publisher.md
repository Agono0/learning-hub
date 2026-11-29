# 07.105 Design marketplace: a design published twice by different people

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. Who published an item is MKT-9000; two publishers on one item are MKT-9001.

### MKT-10500 A design that looks like another

- **Parent / sub-features:** child of MKT-4700, children MKT-10500.1 (what the app does), MKT-10500.2 (what it does not), MKT-10500.3 (limits)
- **What it does:** Lets two listings hold designs that look alike, and tells a reader nothing about which came first.
- **Rules and edge cases:**
  - 1. The app never compares two listings' blocks and never blocks a publish for looking like another design.
  - 2. A listing carries no mark for being a copy, a variant or an original, and the app shows no such word.
  - 3. The app never orders two alike designs by the day they were published and never names the earlier one.
  - 4. A reader sees each design on its own listing, with its own publisher, and the app never links the two.
  - 5. The app never reads a design's blocks to find one that matches another's and keeps no such check.
  - 6. Where a publisher writes that their design came first, it stays their words on their listing and changes nothing.
  - 7. The app never tells a publisher that another listing looks like theirs.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] No comparison of blocks.
  - [ ] No copy mark.
  - [ ] No publish day shown.
  - [ ] No link between alike designs.
  - [ ] No notice to a publisher.
- **Test plan:** unit (publish two alike designs), copy review of both listings.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists and nothing compares two designs; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** Direction follows the listing's own text.

### MKT-10501 A reader who installed both alike designs

- **Parent / sub-features:** child of MKT-10500, children MKT-10501.1 (two installs), MKT-10501.2 (one page), MKT-10501.3 (limits)
- **What it does:** Keeps two alike designs apart in a reader's app when both are installed.
- **Rules and edge cases:**
  - 1. Two designs installed from two listings stand as two designs, and the app never merges them for looking alike.
  - 2. Each install keeps its own publisher's name and its own licence, on the rule in MKT-9103.
  - 3. A page may hold blocks from both, on the rule in MKT-10300, and the app keeps each design's name line.
  - 4. The app never warns a reader that two designs look alike and never asks which they meant.
  - 5. The app never removes one design because another was installed, and the installed list shows both.
  - 6. A reader who installed both sees each design's own name, even where the two names differ by a word.
  - 7. The app never counts a reader's installs of alike designs and never reports them.
- **Data:** installs.
- **API and events:** none.
- **UI:** the installed list, the page grid.
- **Repo placement:** install path.
- **Dependencies:** MKT-10500.
- **Acceptance:**
  - [ ] Two designs stay two.
  - [ ] Own publisher and licence kept.
  - [ ] Both usable on one page.
  - [ ] No warning about likeness.
  - [ ] No install counted.
- **Test plan:** unit (install both, put both on one page), check the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** Direction independent.

### MKT-10502 A design taken from another app

- **Parent / sub-features:** child of MKT-10500, children MKT-10502.1 (the claim), MKT-10502.2 (the path), MKT-10502.3 (limits)
- **What it does:** States the one thing a publisher can ask for when a listing carries a design from another app, and what the app does not do.
- **Rules and edge cases:**
  - 1. A publisher who believes a listing carries their design asks for a takedown, and the app takes the listing down only where the asking publisher shows they made the design.
  - 2. The app never decides which of two publishers made a design and never compares the two accounts.
  - 3. A takedown for a copied design follows the same path as a screenshot takedown, on the rule in MKT-8700, and the publisher sees one line on their item.
  - 4. The app never names the person who asked and never shows their words to the other publisher.
  - 5. The app never takes down both listings to settle a dispute, and it never suspends an account.
  - 6. A listing taken down this way keeps its record, so the publisher may publish again where the claim does not hold.
  - 7. The app keeps no queue of claims and no count of takedowns.
- **Data:** listing.
- **API and events:** none.
- **UI:** the publisher's list.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-10500.
- **Acceptance:**
  - [ ] One path for a claim.
  - [ ] No judging between accounts.
  - [ ] One line on the item.
  - [ ] No naming the asker.
  - [ ] Record kept.
- **Test plan:** unit (takedown path), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no takedown path exists.
- **Arabic and RTL:** The line is translated.

### MKT-10503 A listing that names another app

- **Parent / sub-features:** child of MKT-10500, children MKT-10503.1 (the words), MKT-10503.2 (the link), MKT-10503.3 (limits)
- **What it does:** Keeps a listing's words from promising that a design matches another app's look.
- **Rules and edge cases:**
  - 1. A listing's words may name another app, and the app never checks the claim and never marks it as true or false.
  - 2. A listing never carries a link to another app, on the rule in MKT-10003 for what a listing's words hold.
  - 3. The app never draws another app's picture, icon or name as a mark on a listing.
  - 4. No copy written by the app says a design matches another app, since the app cannot know.
  - 5. A listing that names another app installs as any listing does, on the rule in MKT-9300.
  - 6. The app never searches for another app's name and never sorts such a listing differently.
  - 7. The app never tells the other app's maker that a listing names them.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10500.
- **Acceptance:**
  - [ ] Words only.
  - [ ] No link to another app.
  - [ ] No other app's mark.
  - [ ] No claim by the app.
  - [ ] Nothing told to the other maker.
- **Test plan:** copy review, unit (listing words with an app name).
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** Direction follows the listing's own text.

### MKT-10504 What the app does not police

- **Parent / sub-features:** child of MKT-10500, children MKT-10504.1 (no originality check), MKT-10504.2 (no account action), MKT-10504.3 (limits)
- **What it does:** Keeps the marketplace out of judging who made what.
- **Rules and edge cases:**
  - 1. The app runs no originality check on a design and never compares a design with another's.
  - 2. The app never suspends an account for a copied design and never limits a publisher's listings.
  - 3. The app never counts how often a publisher's designs are questioned.
  - 4. No copy says a design is original, unique or checked for copying.
  - 5. The app never reads a design's words to find a copy of another's words.
  - 6. The app never removes an install from a reader's app because a listing was taken down, on the rule in MKT-9900.
  - 7. The help states in one sentence that a design comes from a person and the app does not judge who made it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10500.
- **Acceptance:**
  - [ ] No originality check.
  - [ ] No account action.
  - [ ] Nothing counted.
  - [ ] No originality claim.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no comparison or account action path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing state exists.
- **Arabic and RTL:** The sentence is translated.
