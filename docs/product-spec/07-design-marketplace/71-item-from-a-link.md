# 07.71 Design marketplace: opening an item from a shared link

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item route. Everything below is our design unless a Sources line says otherwise. Item pages are MKT-3500 and install is MKT-5500s; this covers a link opened cold.

### MKT-7100 A link opened by someone who is not signed in

- **Parent / sub-features:** child of MKT-3500, children MKT-7100.1 (page), MKT-7100.2 (install), MKT-7100.3 (limits)
- **What it does:** Shows the item to whoever follows a link, since a link that demands a sign in first tells a reader nothing.
- **Rules and edge cases:**
  - 1. The item page opens without an account, with its name, publisher, description and screenshots.
  - 2. The install control is shown and states that installing needs a sign in.
  - 3. Signing in returns the reader to the same item page and not to the marketplace front page.
  - 4. The page never shows the reader's own state, since there is none without an account.
  - 5. A test asserts the page opens signed out.
  - 6. A test asserts install states the sign in need.
  - 7. A test asserts the return lands on the item page.
- **Data:** item page.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item route.
- **Dependencies:** MKT-3500.
- **Acceptance:**
  - [ ] Opens signed out.
  - [ ] Install says sign in.
  - [ ] Return to the item.
  - [ ] No personal state.
- **Test plan:** integration (signed out open), unit (return path).
- **Sources:** our design.
- **Baseline:** `[ ]` signed out behaviour unstated.
- **Arabic and RTL:** The page mirrors; the line is translated.

### MKT-7101 A link to an item that was withdrawn

- **Parent / sub-features:** child of MKT-7100, children MKT-7101.1 (page), MKT-7101.2 (installed), MKT-7101.3 (limits)
- **What it does:** Keeps a withdrawn item's link from becoming a blank not found page, since the item existed.
- **Rules and edge cases:**
  - 1. The page for a withdrawn item opens and states that it is no longer available, with the publisher name and the date it was withdrawn.
  - 2. The page shows no install control and offers no way to install.
  - 3. A reader who already has it installed sees that it is installed and that it will keep working.
  - 4. The page never offers a copy from another publisher or a similar item.
  - 5. A test asserts the page opens with the notice.
  - 6. A test asserts no install control.
  - 7. A test asserts the installed line for a reader who has it.
- **Data:** item state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item route.
- **Dependencies:** MKT-7100.
- **Acceptance:**
  - [ ] Page opens with a notice.
  - [ ] No install.
  - [ ] Installed line shown.
  - [ ] No suggestions.
- **Test plan:** integration (withdrawn item), unit (no install path).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a withdrawn link.
- **Arabic and RTL:** The date uses locale format and digits.

### MKT-7102 A link to an item that never existed

- **Parent / sub-features:** child of MKT-7100, children MKT-7102.1 (message), MKT-7102.2 (no guess), MKT-7102.3 (limits)
- **What it does:** Says the item is not there without guessing what the reader meant.
- **Rules and edge cases:**
  - 1. A link to an unknown item shows a not found page saying the item does not exist.
  - 2. The page offers the marketplace front page and search, and nothing else.
  - 3. The app never redirects an unknown item link to a search for its name.
  - 4. The app never shows a guessed item in place of the missing one.
  - 5. A test asserts the not found page appears.
  - 6. A test asserts no redirect to search.
  - 7. A test asserts no substitute item is shown.
- **Data:** none.
- **API and events:** none.
- **UI:** the not found page.
- **Repo placement:** item route.
- **Dependencies:** MKT-7100.
- **Acceptance:**
  - [ ] Not found stated.
  - [ ] Two ways on.
  - [ ] No redirect.
  - [ ] No substitute.
- **Test plan:** integration (unknown id), unit (no redirect).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an unknown item.
- **Arabic and RTL:** The page is translated.

### MKT-7103 A link opened in the app with no marketplace access

- **Parent / sub-features:** child of MKT-7100, children MKT-7103.1 (no network), MKT-7103.2 (cached), MKT-7103.3 (limits)
- **What it does:** Handles a link followed with no connection, since the reader still deserves an answer.
- **Rules and edge cases:**
  - 1. With no connection the page states that the item cannot be loaded and offers to try again.
  - 2. Where the item page was opened before, the app shows the last copy it had and states that it may be out of date, with the time it was fetched.
  - 3. The app never shows an install control for a page it could not load fresh.
  - 4. The cached page never states a version or a price as current without the fetched time beside it.
  - 5. A test asserts the retry line offline.
  - 6. A test asserts the cached page carries its fetch time.
  - 7. A test asserts no install control on a stale page.
- **Data:** cached page.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item route.
- **Dependencies:** MKT-7100.
- **Acceptance:**
  - [ ] Offline line with retry.
  - [ ] Cached copy with fetch time.
  - [ ] No install when stale.
  - [ ] Never presented as current.
- **Test plan:** integration (offline), unit (stale render).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline rule.
- **Arabic and RTL:** Times use locale format.

### MKT-7104 What a link does not promise

- **Parent / sub-features:** child of MKT-7100, children MKT-7104.1 (no tracking), MKT-7104.2 (wording), MKT-7104.3 (limits)
- **What it does:** Keeps a shared link from becoming a way to watch who opens it.
- **Rules and edge cases:**
  - 1. A link carries no reader identifier and no per reader parameter, and the app records no open.
  - 2. The publisher is never shown how many people opened a link or who they were.
  - 3. No copy calls a link a referral, an invite or a trackable link.
  - 4. The help states that a link opens the item page and nothing more, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no open is recorded.
  - 7. A test asserts no reader parameter exists.
- **Data:** none.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7100.
- **Acceptance:**
  - [ ] No identifier in the link.
  - [ ] No open recorded.
  - [ ] No referral wording.
  - [ ] Help states it.
- **Test plan:** unit (link shape), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
