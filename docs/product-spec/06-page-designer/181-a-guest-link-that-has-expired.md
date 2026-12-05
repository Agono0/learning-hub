# 06.181 Page designer: a guest link that has expired

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A read only guest link is DSG-2900 and the three access states are DSG-4200. Links are read through `packages/db/src/repos/canvas.ts`.

### DSG-18100 A guest link that has expired

- **Parent / sub-features:** child of DSG-2900, children DSG-18100.1 (the link), DSG-18100.2 (the guest), DSG-18100.3 (limits)
- **What it does:** Tells a guest plainly that a link no longer opens the page, without showing the page.
- **Rules and edge cases:**
  - 1. A link past the day the owner set opens nothing and the app never shows the page behind it.
  - 2. The app shows one line saying the link no longer works and the app never shows a reason beyond that.
  - 3. The app never shows the page's name or its owner's name on that line.
  - 4. The app never offers to open the page another way.
  - 5. The app keeps the page itself unchanged for its owner, on the rule in DSG-4200.
  - 6. The app never extends a link on its own.
  - 7. A link the owner withdrew before its day shows the same line and the app never says which happened.
- **Data:** the link and its own day.
- **API and events:** none.
- **UI:** the guest page; states: open, expired.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-2900, DSG-4200.
- **Acceptance:**
  - [ ] Page not shown.
  - [ ] One line shown.
  - [ ] No names on the line.
  - [ ] Page unchanged for the owner.
  - [ ] Withdrawn link shows the same line.
- **Test plan:** unit (link expiry check), manual script (open a link a day after its end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` reads guest links at commit 37105ab and no rule covers an expired link.
- **Arabic and RTL:** The line follows the reader's own direction.

### DSG-18101 A guest who has the page open when its link expires

- **Parent / sub-features:** child of DSG-18100, children DSG-18101.1 (the page), DSG-18101.2 (the guest), DSG-18101.3 (limits)
- **What it does:** Keeps a page already open readable while it lasts and honest after.
- **Rules and edge cases:**
  - 1. A guest with the page open reads it until they reload and the app never closes it under them.
  - 2. A reload after the link's day shows the line and the app never shows the page again.
  - 3. The app never shows a countdown on the page.
  - 4. The app keeps the guest's own scroll and place while the page is open.
  - 5. The app never asks the guest for an account when the link ends.
  - 6. The app never shows a line about the link while it is open.
  - 7. A guest who copies the page's text before a reload keeps the copy and the app never reaches into it.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest page; states: open, reloaded after the end.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18100.
- **Acceptance:**
  - [ ] Page readable while open.
  - [ ] Line after a reload.
  - [ ] No countdown.
  - [ ] No account asked.
  - [ ] Copied text untouched.
- **Test plan:** unit (expiry on load only), manual script (open a link and let its day pass, then reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a page open when its link expires at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18102 An owner who shortens a link's life

- **Parent / sub-features:** child of DSG-18100, children DSG-18102.1 (the change), DSG-18102.2 (the guest), DSG-18102.3 (limits)
- **What it does:** Keeps a shorter life for a link from reaching back to a guest who already read it.
- **Rules and edge cases:**
  - 1. A link's day set earlier applies from the moment it is saved and the app never keeps the old day.
  - 2. The app never tells the guest that the day changed.
  - 3. The app keeps the page readable for a guest already on it, on the rule in DSG-18101.
  - 4. The app never shortens a link for another owner's page.
  - 5. The app never shows a line about a link's day on the page itself.
  - 6. The app keeps a link's day in the owner's own time zone, on the rule in DSG-18100.
  - 7. A link with no day set stays open until it is withdrawn, on the rule in DSG-2900.
- **Data:** the link's own day.
- **API and events:** none.
- **UI:** the sharing panel; states: day changed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18100, DSG-18101, DSG-2900.
- **Acceptance:**
  - [ ] New day applies at once.
  - [ ] Guest not told.
  - [ ] Open page kept.
  - [ ] Only the owner's own link changes.
  - [ ] No day means open until withdrawn.
- **Test plan:** unit (day update), manual script (shorten a link's day and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a link's day being shortened at commit 37105ab.
- **Arabic and RTL:** The day is shown in the owner's own digits.

### DSG-18103 An expired link a guest opens twice

- **Parent / sub-features:** child of DSG-18100, children DSG-18103.1 (the second open), DSG-18103.2 (the line), DSG-18103.3 (limits)
- **What it does:** Keeps an expired link's line from changing or counting the guest's visits.
- **Rules and edge cases:**
  - 1. An expired link opened twice shows the same line and the app never changes its words.
  - 2. The app never counts a guest's visits to an expired link.
  - 3. The app never tells the owner that a guest tried an expired link.
  - 4. The app never shows a different line for a link that never existed, on the rule in DSG-11100.
  - 5. The app keeps the line short and the app never adds what to do next.
  - 6. The app never asks the guest to sign in to see whether the link works.
  - 7. A link opened from a saved bookmark behaves the same as one typed by hand.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest page; states: expired, unknown.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18100, DSG-11100.
- **Acceptance:**
  - [ ] Same line twice.
  - [ ] No visit counted.
  - [ ] Owner not told.
  - [ ] Same line as an unknown address.
  - [ ] No sign in asked.
- **Test plan:** unit (expired and unknown links), manual script (open an expired link twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an expired link opened twice at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18104 What an expired link never does

- **Parent / sub-features:** child of DSG-18100, children DSG-18104.1 (no page), DSG-18104.2 (no report), DSG-18104.3 (limits)
- **What it does:** Keeps an expired link from leaking a page, a name or a visit count.
- **Rules and edge cases:**
  - 1. An expired link never shows a block, a picture or a page name.
  - 2. The app never shows the page's owner or its guests on the line.
  - 3. The app never reports to the owner who tried an expired link or when.
  - 4. The app never keeps the guest's address after the line is shown.
  - 5. The app never offers a way to request access from the line.
  - 6. The app never extends a link to let a guest in, on the rule in DSG-18100.
  - 7. The help states in one sentence that a link opens until the day its owner set.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18100.
- **Acceptance:**
  - [ ] No page content.
  - [ ] No names.
  - [ ] Nothing reported.
  - [ ] No access request.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open an expired link and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an expired link may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
