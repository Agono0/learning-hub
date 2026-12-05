# 06.182 Page designer: a page name with a slash in it

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An address that belongs to no page is DSG-11100 and opening a page from a link is DSG-1604. Page names are stored through `packages/db/src/repos/canvas.ts`.

### DSG-18200 A page name with a slash in it

- **Parent / sub-features:** child of DSG-11100, children DSG-18200.1 (the name), DSG-18200.2 (the address), DSG-18200.3 (limits)
- **What it does:** Keeps a name the user typed whole while the address the app builds stays readable.
- **Rules and edge cases:**
  - 1. A page named with a slash keeps that slash in its name and the app never rewrites the name.
  - 2. The app builds an address that opens the page and the app never leaves the slash to split the address.
  - 3. The app never shows the address's own escaping to the user in the page's name.
  - 4. The app keeps a name with a question mark or a hash on the same rule.
  - 5. The app never refuses a name for holding a slash.
  - 6. The app never shows a line about an address.
  - 7. A name of one character still opens its own page.
- **Data:** the page's name and its address.
- **API and events:** none.
- **UI:** the page header; states: name with a slash.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, page header (path unknown at 37105ab).
- **Dependencies:** DSG-11100, DSG-1604.
- **Acceptance:**
  - [ ] Slash kept in the name.
  - [ ] Address opens the page.
  - [ ] No escaping shown.
  - [ ] Question mark treated the same.
  - [ ] One character name works.
- **Test plan:** unit (address built from a name), manual script (name a page with a slash and open its address).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores a page's name at commit 37105ab and no rule covers a name with a slash.
- **Arabic and RTL:** The name keeps the user's own direction and its own characters.

### DSG-18201 Two pages with names that build one address

- **Parent / sub-features:** child of DSG-18200, children DSG-18201.1 (the pair), DSG-18201.2 (the address), DSG-18201.3 (limits)
- **What it does:** Keeps two page names from claiming the same address.
- **Rules and edge cases:**
  - 1. Two pages whose names build one address stay two pages and the app never opens one for the other.
  - 2. The app gives each page its own address and the app never reuses an address already in use.
  - 3. The app never renames a page to make room for another, on the rule in DSG-15601.
  - 4. The app keeps each page's own name as its owner typed it.
  - 5. The app never shows a line about a name being taken.
  - 6. An address that belonged to an archived page opens that page and the app never opens a new one, on the rule in DSG-9600.
  - 7. A page whose name matches another page on a different board keeps its own address.
- **Data:** the pages and their addresses.
- **API and events:** none.
- **UI:** the page header; states: two names, one address.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18200, DSG-15601, DSG-9600.
- **Acceptance:**
  - [ ] Two pages kept.
  - [ ] Each address its own.
  - [ ] No renaming.
  - [ ] Names as typed.
  - [ ] Archived address opens the archived page.
- **Test plan:** unit (address collision), manual script (name two pages so their names build one address).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two names building one address at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18202 A page name in a language the app has no address for

- **Parent / sub-features:** child of DSG-18200, children DSG-18202.1 (the name), DSG-18202.2 (the address), DSG-18202.3 (limits)
- **What it does:** Keeps a name in any script openable from its address.
- **Rules and edge cases:**
  - 1. A page named in a right to left language keeps its name in its own script and the app never transliterates it.
  - 2. The app builds an address that opens that page and the app never replaces the name with a number alone.
  - 3. The app never shows the address's own characters in the page header.
  - 4. The app keeps a name with an Arabic letter and a Latin word whole.
  - 5. The app never reorders the words of a name when it builds the address.
  - 6. The app never shows a line about a name's script.
  - 7. A name copied from another app pastes whole and keeps its own characters.
- **Data:** the page's name.
- **API and events:** none.
- **UI:** the page header; states: name in another script.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18200, DSG-1700.
- **Acceptance:**
  - [ ] Name in its own script.
  - [ ] Address opens the page.
  - [ ] No transliteration.
  - [ ] Mixed name kept whole.
  - [ ] Pasted name kept.
- **Test plan:** unit (address from a non Latin name), manual script (name a page in Arabic and open its address).
- **Sources:** research file `research/cldr-arabic-numbers-dates-bidi-04.md` and our design.
- **Baseline:** `[ ]` no rule covers a name in a script other than Latin at commit 37105ab.
- **Arabic and RTL:** Covered by the rules above; the header shows the name in its own direction and never mirrors a Latin word inside it.

### DSG-18203 A page renamed to a name with a slash

- **Parent / sub-features:** child of DSG-18200, children DSG-18203.1 (the rename), DSG-18203.2 (the old address), DSG-18203.3 (limits)
- **What it does:** Keeps an old address working after a page is renamed to a name with a slash.
- **Rules and edge cases:**
  - 1. A renamed page keeps its old address opening it and the app never leaves the old address dead, on the rule in DSG-15601.
  - 2. The app never keeps the old address for a page that was deleted.
  - 3. The app keeps the page's own name as the owner typed it.
  - 4. The app never shows a line about an old address.
  - 5. The app keeps a guest's saved link opening the page after a rename.
  - 6. The app never changes the page's own blocks for a rename.
  - 7. A page renamed twice keeps both old addresses opening it.
- **Data:** the page's addresses.
- **API and events:** none.
- **UI:** the page header; states: renamed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18200, DSG-15601.
- **Acceptance:**
  - [ ] Old address opens the page.
  - [ ] Deleted page's address does not.
  - [ ] New name as typed.
  - [ ] Guest link still works.
  - [ ] Two renames keep both addresses.
- **Test plan:** unit (address history), manual script (rename a page twice and open each old address).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an old address after a rename at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18204 What a name with a slash never does

- **Parent / sub-features:** child of DSG-18200, children DSG-18204.1 (no rewrite), DSG-18204.2 (no report), DSG-18204.3 (limits)
- **What it does:** Keeps a name from being cleaned up, refused or shown as an address.
- **Rules and edge cases:**
  - 1. A name with a slash is never rewritten, trimmed or shortened by the app.
  - 2. The app never refuses a name for a character it holds, on the rule in DSG-18200.
  - 3. The app never shows a page's address in the place where its name belongs.
  - 4. The app never reports what a user names their pages.
  - 5. The app never sorts pages by their addresses instead of their names, on the rule in DSG-12000.
  - 6. The app never changes a guest's view of a name.
  - 7. The help states in one sentence that a page keeps the name its owner typed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18200, DSG-12000.
- **Acceptance:**
  - [ ] Name never rewritten.
  - [ ] No name refused.
  - [ ] Address never shown as a name.
  - [ ] Nothing reported.
  - [ ] Sorting by name.
- **Test plan:** copy review, manual script (name a page with a slash and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a name with a slash may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
