# 06.118 Page designer: a page with a cover image

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. No cover image exists for a page at this commit; the page's name and heading rule is DSG-9300 and this entry builds on it.

### DSG-11900 A cover at the top of a page

- **Parent / sub-features:** child of DSG-2100, children DSG-11900.1 (the cover), DSG-11900.2 (the name), DSG-11900.3 (limits)
- **What it does:** Puts a picture at the top of a page without hiding the page's name.
- **Rules and edge cases:**
  - 1. A cover sits above the page's name and the app never covers the name with it.
  - 2. The page's name stays readable over a cover, on the rule in DSG-9300, and the app never moves it into the picture.
  - 3. A cover keeps its own proportions and is cropped to the page's width, and the app never stretches it.
  - 4. A page with no cover shows no empty band at the top.
  - 5. The app never sets a cover on a page on the user's behalf and never picks one.
  - 6. A cover belongs to one page and the app never shows one page's cover on another.
  - 7. The app never changes the page's stored name or blocks when a cover is added.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Cover above the name.
  - [ ] Name readable.
  - [ ] Proportions kept.
  - [ ] No empty band.
  - [ ] Nothing set on the user's behalf.
- **Test plan:** visual check with a wide cover and a tall one, on a phone and a desktop.
- **Sources:** our design.
- **Baseline:** `[ ]` no cover exists for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** The cover follows the page's direction and is never flipped.

### DSG-11901 Removing a cover

- **Parent / sub-features:** child of DSG-11900, children DSG-11901.1 (the page), DSG-11901.2 (the action), DSG-11901.3 (limits)
- **What it does:** Takes a cover off and leaves the page exactly as it was under it.
- **Rules and edge cases:**
  - 1. Removing a cover leaves the page's name, blocks and settings as they were.
  - 2. The page's top closes up and the app never leaves a gap where the cover was.
  - 3. The app never asks a user to confirm a removal and never offers an undo.
  - 4. The app never deletes the image file from the device when a cover is removed.
  - 5. A user who removes the only cover sees the page's plain top with no message.
  - 6. The app never changes the page's place in the list when a cover is removed.
  - 7. The app never reports a removal.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-11900.
- **Acceptance:**
  - [ ] Page untouched.
  - [ ] No gap left.
  - [ ] No confirmation.
  - [ ] File kept on the device.
  - [ ] No message.
- **Test plan:** unit (page values after a removal), visual check of the top.
- **Sources:** our design.
- **Baseline:** `[ ]` no cover exists for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** Direction independent.

### DSG-11902 A cover in print and in a shared page

- **Parent / sub-features:** child of DSG-11900, children DSG-11902.1 (print), DSG-11902.2 (a shared page), DSG-11902.3 (limits)
- **What it does:** Keeps a cover with the page when it is printed or read by someone else, and never loads one the reader did not ask for.
- **Rules and edge cases:**
  - 1. A printed page prints its cover at the paper's width and never across two pages.
  - 2. The app never prints a cover on a page that has none.
  - 3. A shared page shows its cover to the reader, on the rule in DSG-5100, and the app never hides it from them.
  - 4. The app never loads a cover before the page's own text and never makes the reader wait for it.
  - 5. A cover that will not load leaves the page's name at the top and the app says nothing about it.
  - 6. The app never sends a cover's file name or its path to a reader.
  - 7. The app never shows a cover in a list row.
- **Data:** pages.
- **API and events:** none.
- **UI:** print, the shared page.
- **Repo placement:** print.
- **Dependencies:** DSG-11900.
- **Acceptance:**
  - [ ] Printed at the paper's width.
  - [ ] No cover printed where there is none.
  - [ ] Shown to a reader.
  - [ ] Text loads first.
  - [ ] No path sent.
- **Test plan:** print preview check, check the shared page's load order.
- **Sources:** our design.
- **Baseline:** `[ ]` no cover exists for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** Print direction follows the page.

### DSG-11903 A cover the device cannot show

- **Parent / sub-features:** child of DSG-11900, children DSG-11903.1 (the top), DSG-11903.2 (the words), DSG-11903.3 (limits)
- **What it does:** Keeps a page's top whole when a cover file will not open.
- **Rules and edge cases:**
  - 1. A cover that will not open leaves the page's top plain and the page's name in its usual place.
  - 2. The app never shows a broken frame in place of a cover and never shows an empty band.
  - 3. The app never shows an error line about a cover on the page itself.
  - 4. A page whose cover is unreadable still opens, still scrolls and still prints.
  - 5. The app never retries a cover on its own and never asks the user to pick another.
  - 6. The app never falls back to another page's cover.
  - 7. The app never logs a cover's failure into the page's own text.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-11900.
- **Acceptance:**
  - [ ] Plain top.
  - [ ] No broken frame.
  - [ ] No error line.
  - [ ] Page still works.
  - [ ] No fallback cover.
- **Test plan:** visual check with a missing cover file.
- **Sources:** our design.
- **Baseline:** `[ ]` no cover exists for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** Direction independent.

### DSG-11904 What a cover never changes

- **Parent / sub-features:** child of DSG-11900, children DSG-11904.1 (no text), DSG-11904.2 (no counters), DSG-11904.3 (limits)
- **What it does:** Keeps a cover a picture and not a way to change what the page says.
- **Rules and edge cases:**
  - 1. A cover carries no text and the app never writes a title on one.
  - 2. The app never reads text out of a cover and never turns one into a page's name.
  - 3. The app never counts covers and never shows how many pages have one.
  - 4. The app never offers a gallery of covers and never suggests one from another site.
  - 5. A cover's colour never changes the page's text colour, on the rule in DSG-1200.
  - 6. The app never makes a cover a link and never sends a reader somewhere from one.
  - 7. The help states in one sentence that a cover is a picture at the top of a page and nothing more.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11900.
- **Acceptance:**
  - [ ] No text on a cover.
  - [ ] No reading text out of one.
  - [ ] No counters.
  - [ ] No gallery.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no cover link exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no cover exists for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** The sentence is translated.
