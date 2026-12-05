# 06.231 Page designer: a block that holds a video

**Status:** reachable - `apps/web/src/lib/use-api-error.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An image in a block is DSG-11803, a block that holds a file is DSG-15000, and images are stored through `packages/db/src/repos/images.ts`.

### DSG-23100 A block that holds a video

- **Parent / sub-features:** child of DSG-15000, children DSG-23100.1 (the video), DSG-23100.2 (the reader), DSG-23100.3 (limits)
- **What it does:** Lets a user put a video in a block, and never makes the page play it before a reader asks.
- **Rules and edge cases:**
  - 1. A video block shows its own first frame and its own length and the app never plays it on its own, on the rule in DSG-15000.
  - 2. The app never downloads the whole video before the reader presses play.
  - 3. A reader who presses play hears the video's own sound and the app never mixes it with another block's own sound, on the rule in DSG-21100.
  - 4. The app never plays two videos at once on one page.
  - 5. A video the page cannot play shows its own name and a plain line, on the rule in DSG-23103.
  - 6. The app never counts a video's own length in the block's own count of words, on the rule in DSG-16104.
  - 7. A video block printed shows its own first frame and its own name, on the rule in DSG-20104.
- **Data:** the block's own video file.
- **API and events:** none.
- **UI:** the page; states: not played, playing.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's file; `packages/db/src/repos/canvas.ts` for the block.
- **Dependencies:** DSG-15000.
- **Acceptance:**
  - [ ] First frame shown.
  - [ ] Not played early.
  - [ ] Sound not mixed.
  - [ ] One at a time.
  - [ ] Printed as a frame.
- **Test plan:** unit (video block fields), manual script (open a page with a video and press play).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds a block's own file at commit 37105ab and no rule covers a video.
- **Arabic and RTL:** The video's own controls follow the app's direction.

### DSG-23101 A video whose file the page does not hold

- **Parent / sub-features:** child of DSG-23100, children DSG-23101.1 (the file), DSG-23101.2 (the reader), DSG-23101.3 (limits)
- **What it does:** Keeps a video block whose file was removed from breaking the page, and never leaves an empty frame in its place.
- **Rules and edge cases:**
  - 1. A video whose file is gone shows the block's own name and no frame, on the rule in DSG-23100.
  - 2. The app never shows a broken player.
  - 3. A reader who presses the block sees a plain line and the app never retries more than once, on the rule in DSG-11803.
  - 4. The app never removes the block on its own, on the rule in DSG-23104.
  - 5. A user who adds the file again finds the block working, on the rule in DSG-15000.
  - 6. The app never shows the page's other readers a different line about the missing file.
  - 7. The app never counts the missing video in the page's own count of blocks, on the rule in DSG-16104.
- **Data:** the block's own video file.
- **API and events:** none.
- **UI:** the page; states: file missing.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's file; `apps/web/src/lib/use-api-error.ts` for the failure.
- **Dependencies:** DSG-23100.
- **Acceptance:**
  - [ ] Name shown.
  - [ ] No broken player.
  - [ ] One retry.
  - [ ] Block kept.
  - [ ] Same line for all readers.
- **Test plan:** unit (missing file), manual script (open a page whose video file was removed).
- **Sources:** our design.
- **Baseline:** no rule covers a video whose file the page does not hold at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23102 A video a reader plays on a phone

- **Parent / sub-features:** child of DSG-23100, children DSG-23102.1 (the phone), DSG-23102.2 (the reader), DSG-23102.3 (limits)
- **What it does:** Lets a reader play a video full screen on a phone, and never keeps it playing when they leave the page.
- **Rules and edge cases:**
  - 1. A reader who plays a video full screen sees it fill the screen and the app never crops it, on the rule in DSG-23100.
  - 2. The app never keeps the video playing when the reader leaves the page, on the rule in DSG-19903.
  - 3. A reader who turns the phone sees the video fill the wider screen.
  - 4. The app never turns the phone's own screen brightness up by itself.
  - 5. A video that plays on a phone keeps the page's own place for when the reader comes back, on the rule in DSG-21900.
  - 6. The app never shows the page's own blocks over a full screen video.
  - 7. A reader who leaves the app stops the video, on the rule in DSG-11401.
- **Data:** the block's own video file.
- **API and events:** none.
- **UI:** the page; states: full screen.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's file.
- **Dependencies:** DSG-23100.
- **Acceptance:**
  - [ ] Fills the screen.
  - [ ] No crop.
  - [ ] Stops on leave.
  - [ ] Place kept.
  - [ ] Nothing over it.
- **Test plan:** unit (full screen state), manual script (play a video full screen and leave the page).
- **Sources:** our design.
- **Baseline:** no rule covers a video played on a phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23103 A video the page cannot play

- **Parent / sub-features:** child of DSG-23100, children DSG-23103.1 (the format), DSG-23103.2 (the reader), DSG-23103.3 (limits)
- **What it does:** Keeps a video in a format the app does not play from breaking the page, and never converts it behind the user's back.
- **Rules and edge cases:**
  - 1. A video in a format the app cannot play shows its own name and a plain line, on the rule in DSG-23100.
  - 2. The app never converts the file and never asks another service to convert it, on the rule in DSG-19000.
  - 3. A reader who presses the block sees the same line and the app never offers a download it cannot make.
  - 4. The app never hides the block from the page's own order, on the rule in DSG-21101.
  - 5. A user who replaces the file with one the app plays finds the block working, on the rule in DSG-15000.
  - 6. The app never shows the reader the file's own format name.
  - 7. The app never counts an unplayable video in the page's own count of what it holds, on the rule in DSG-16104.
- **Data:** the block's own video file.
- **API and events:** none.
- **UI:** the page; states: unplayable format.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's file.
- **Dependencies:** DSG-23100.
- **Acceptance:**
  - [ ] Name and line shown.
  - [ ] No conversion.
  - [ ] No download offered.
  - [ ] Block stays in order.
  - [ ] Format not named.
- **Test plan:** unit (unplayable format), manual script (add a video in a format the app cannot play).
- **Sources:** our design.
- **Baseline:** no rule covers a video the page cannot play at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23104 What a video block never changes

- **Parent / sub-features:** child of DSG-23100, children DSG-23104.1 (the limits), DSG-23104.2 (the reader), DSG-23104.3 (limits)
- **What it does:** Keeps a video a thing the page holds, and never a change to the page's own text or to what the app does with the reader's own device.
- **Rules and edge cases:**
  - 1. A video block never changes another block's own text or order, on the rule in DSG-21101.
  - 2. A video block never changes the page's own count of words, on the rule in DSG-16104.
  - 3. A video block never changes the page's own history except as its own change, on the rule in DSG-4300.
  - 4. A video block never turns on the reader's own microphone.
  - 5. A video block never plays sound for a reader who turned the page's own sound off, on the rule in DSG-11103.
  - 6. A video block never reaches a page the user copies it to with its own file left behind, on the rule in DSG-9400.
  - 7. A video block never changes what a search inside the page finds beyond its own name, on the rule in DSG-21101.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any video.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's file.
- **Dependencies:** DSG-23100.
- **Acceptance:**
  - [ ] Other blocks untouched.
  - [ ] Count unchanged.
  - [ ] History honest.
  - [ ] Microphone off.
  - [ ] Sound follows the reader's own choice.
- **Test plan:** unit (no stored change beyond the block), manual script (add a video and read the page's other blocks).
- **Sources:** our design.
- **Baseline:** no rule covers what a video block never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
