# 07.125 Design marketplace: what a screenshot may show

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's screenshots are MKT-11800 and `filterContentSafety` in `packages/core/src/online/index.ts` checks text. No screenshot check exists at this commit.

### MKT-12500 A screenshot of a design on a page

- **Parent / sub-features:** child of MKT-11800, children MKT-12500.1 (the picture), MKT-12500.2 (the words), MKT-12500.3 (limits)
- **What it does:** Shows a design as it looks on a page and nothing about the person who took the picture.
- **Rules and edge cases:**
  - 1. A screenshot shows a design on a page and the app never shows one that carries a person's own content.
  - 2. The app never shows a screenshot that carries another person's name, address or picture.
  - 3. The app never reads text out of a screenshot, on the rule in MKT-11804.
  - 4. The app never crops a screenshot to hide part of it.
  - 5. The app never shows a screenshot of a page that is not a page.
  - 6. The app never shows a screenshot with the app's own interface in it.
  - 7. The app never counts how many screenshots a listing carries.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11800.
- **Acceptance:**
  - [ ] Design shown.
  - [ ] No personal content.
  - [ ] Nothing read out.
  - [ ] Nothing cropped.
  - [ ] No app interface in it.
- **Test plan:** visual check of three listings' screenshots.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab.
- **Arabic and RTL:** A screenshot keeps its own direction.

### MKT-12501 A screenshot that shows a page's text

- **Parent / sub-features:** child of MKT-12500, children MKT-12501.1 (the text), MKT-12501.2 (the words), MKT-12501.3 (limits)
- **What it does:** Keeps a page's own words out of a listing's screenshots.
- **Rules and edge cases:**
  - 1. A screenshot shows the app's own sample words and the app never shows a user's own page text.
  - 2. The app never shows a screenshot with a person's name in it.
  - 3. The app never shows a screenshot with a date that belongs to a person's day.
  - 4. The app never shows a screenshot with a note or a journal line in it.
  - 5. The app never asks a user to send a screenshot of their own page.
  - 6. The app never shows a screenshot's own file name, on the rule in MKT-11800.
  - 7. The app never keeps a screenshot a user sent on the device.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12500.
- **Acceptance:**
  - [ ] Sample words only.
  - [ ] No names.
  - [ ] No personal dates.
  - [ ] Nothing asked of a user.
  - [ ] Nothing kept.
- **Test plan:** visual check of screenshots on five listings.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab.
- **Arabic and RTL:** Sample words follow the listing's language.

### MKT-12502 A screenshot that will not open

- **Parent / sub-features:** child of MKT-12500, children MKT-12502.1 (the frame), MKT-12502.2 (the words), MKT-12502.3 (limits)
- **What it does:** Keeps a listing whole when one screenshot will not open, on the same rule as any other.
- **Rules and edge cases:**
  - 1. A screenshot that will not open leaves the frame with one line in the app's own words, on the rule in MKT-11802.
  - 2. The app never shows a broken frame and never collapses the page.
  - 3. The app never retries on its own and never asks the user to try again.
  - 4. The app never drops the other screenshots for one that failed.
  - 5. The line never shows an error code or a file name.
  - 6. A listing whose screenshots all fail shows the app's own mark, on the rule in MKT-6000.
  - 7. The app never reports a failed screenshot.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12500.
- **Acceptance:**
  - [ ] Frame kept.
  - [ ] One line, app's words.
  - [ ] No retry.
  - [ ] Others shown.
  - [ ] Mark when all fail.
- **Test plan:** visual check with one failed screenshot.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-12503 A screenshot in print or a saved copy

- **Parent / sub-features:** child of MKT-12500, children MKT-12503.1 (print), MKT-12503.2 (a saved copy), MKT-12503.3 (limits)
- **What it does:** Keeps a listing's screenshots out of anything a user prints or keeps.
- **Rules and edge cases:**
  - 1. The app never prints a listing and never prints a screenshot.
  - 2. The app never offers to save a screenshot to the device.
  - 3. The app never shows a screenshot in a page a user shares.
  - 4. The app never shows a screenshot as a page's cover, on the rule in DSG-11904.
  - 5. The app never keeps a screenshot after the listing is closed.
  - 6. The app never sends a screenshot anywhere.
  - 7. The app never counts a screenshot's saves.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12500.
- **Acceptance:**
  - [ ] Nothing printed.
  - [ ] No save offered.
  - [ ] Not in a shared page.
  - [ ] Nothing kept.
  - [ ] Nothing sent.
- **Test plan:** copy review, check no save path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12504 What a screenshot never becomes

- **Parent / sub-features:** child of MKT-12500, children MKT-12504.1 (no check), MKT-12504.2 (no counts), MKT-12504.3 (limits)
- **What it does:** Keeps the app from judging a picture and from reporting on it.
- **Rules and edge cases:**
  - 1. The app never runs a check over a screenshot's picture and never refuses one for its contents.
  - 2. The app never shows a line about a screenshot's own quality.
  - 3. The app never counts screenshot views and never reports one.
  - 4. The app never shows a screenshot as a link.
  - 5. The app never shows a screenshot in search results, on the rule in MKT-11804.
  - 6. The app never sorts listings by their screenshots.
  - 7. The help states in one sentence that screenshots show a design as its publisher sent it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12500.
- **Acceptance:**
  - [ ] No picture check.
  - [ ] No quality line.
  - [ ] No counts.
  - [ ] Not a link.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the listing's requests.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot check exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
