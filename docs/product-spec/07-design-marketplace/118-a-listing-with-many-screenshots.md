# 07.118 Design marketplace: a listing with several screenshots

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing without a screenshot is MKT-6000 and a listing's page is MKT-2000. Nothing in the repo stores a screenshot today, so these rules are new.

### MKT-11800 A listing with more than one screenshot

- **Parent / sub-features:** child of MKT-2000, children MKT-11800.1 (the row), MKT-11800.2 (the page), MKT-11800.3 (limits)
- **What it does:** Shows a listing's screenshots one at a time in a fixed place, without a carousel that moves on its own.
- **Rules and edge cases:**
  - 1. A listing's screenshots show in one frame and the app never shows them all at once.
  - 2. The frame never moves on its own and the app never plays a slideshow.
  - 3. The app never shows more than one screenshot at a time and never overlaps two.
  - 4. A user moves between screenshots by an action and the app never moves them by time.
  - 5. The app never crops a screenshot and never scales one past its own pixels.
  - 6. The app never shows a screenshot's file name or its size.
  - 7. The app never loads a screenshot from another site.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] One frame.
  - [ ] Never moves on its own.
  - [ ] One at a time.
  - [ ] No file name.
  - [ ] Loaded from the app only.
- **Test plan:** visual check of a listing with four screenshots.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab; `communityItemSchema` in `packages/core/src/online/index.ts` carries no image field.
- **Arabic and RTL:** The frame follows the page's direction.

### MKT-11801 Moving between screenshots

- **Parent / sub-features:** child of MKT-11800, children MKT-11801.1 (the action), MKT-11801.2 (the ends), MKT-11801.3 (limits)
- **What it does:** Lets a user step through screenshots and stops at the last one.
- **Rules and edge cases:**
  - 1. One action moves to the next screenshot and the app never moves two at a time.
  - 2. At the last screenshot the action does nothing and the app never wraps to the first.
  - 3. At the first screenshot the back action does nothing and the app never wraps to the last.
  - 4. The app never shows a count of screenshots.
  - 5. The app never shows dots or a bar for the screenshots.
  - 6. A screenshot moved past keeps its own place and the app never reloads one already seen.
  - 7. The app never remembers which screenshot a user was on.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11800.
- **Acceptance:**
  - [ ] One step per action.
  - [ ] No wrap at the end.
  - [ ] No wrap at the start.
  - [ ] No count or dots.
  - [ ] Nothing remembered.
- **Test plan:** visual check at both ends, unit (position after a step).
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab.
- **Arabic and RTL:** The next action follows the page's direction.

### MKT-11802 A screenshot that will not load

- **Parent / sub-features:** child of MKT-11800, children MKT-11802.1 (the frame), MKT-11802.2 (the words), MKT-11802.3 (limits)
- **What it does:** Keeps the listing's page whole when a screenshot will not open.
- **Rules and edge cases:**
  - 1. A screenshot that will not open leaves the frame's own place with one line saying it could not be shown.
  - 2. The app never shows a broken frame and never collapses the page's layout.
  - 3. The app never drops the other screenshots for one that failed.
  - 4. The line uses the app's own words and never shows an error code.
  - 5. The app never retries on its own and never asks the user to try again.
  - 6. A listing whose screenshots all fail shows the mark from MKT-6000.
  - 7. The app never sends a report about a failed screenshot.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11800.
- **Acceptance:**
  - [ ] Frame kept.
  - [ ] One line, app's words.
  - [ ] Others still shown.
  - [ ] No retry.
  - [ ] Mark shown when all fail.
- **Test plan:** visual check with one failed screenshot and with all failed.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-11803 A screenshot on a phone

- **Parent / sub-features:** child of MKT-11800, children MKT-11803.1 (the size), MKT-11803.2 (the page), MKT-11803.3 (limits)
- **What it does:** Keeps a screenshot readable on a narrow screen without pushing the listing's own words off it.
- **Rules and edge cases:**
  - 1. A screenshot takes the phone's width and keeps its own proportions.
  - 2. The listing's name and its install action stay above the screenshot and the app never pushes them down the page.
  - 3. The app never opens a screenshot full screen and never hides the page's words behind one.
  - 4. The app never zooms a screenshot on a tap and never adds a pinch gesture of its own.
  - 5. A tall screenshot makes the page scroll and the app never cuts it to the screen.
  - 6. The app never shows a screenshot sideways on a phone held upright.
  - 7. The app never plays a sound with a screenshot.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page, phone.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11800.
- **Acceptance:**
  - [ ] Phone width used.
  - [ ] Name and action above.
  - [ ] No full screen view.
  - [ ] No zoom gesture.
  - [ ] Tall shot scrolls.
- **Test plan:** visual check on a narrow phone screen.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab.
- **Arabic and RTL:** The page follows the device's direction.

### MKT-11804 What a screenshot never does

- **Parent / sub-features:** child of MKT-11800, children MKT-11804.1 (no counts), MKT-11804.2 (no edits), MKT-11804.3 (limits)
- **What it does:** Keeps a screenshot a picture of a design and nothing else.
- **Rules and edge cases:**
  - 1. The app never counts screenshot views and never reports one.
  - 2. The app never edits a screenshot and never offers to crop or rotate one.
  - 3. The app never reads text out of a screenshot and never uses one to describe a design.
  - 4. The app never turns a screenshot into a link.
  - 5. The app never shows a screenshot in search results.
  - 6. The app never uses a screenshot as a listing's own picture elsewhere, on the rule in MKT-6000.
  - 7. The help states in one sentence that screenshots show a design as its publisher sent it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11800.
- **Acceptance:**
  - [ ] No view counts.
  - [ ] No editing.
  - [ ] No text read out.
  - [ ] Not in search results.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check search results carry no image.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot is stored for a listing at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
