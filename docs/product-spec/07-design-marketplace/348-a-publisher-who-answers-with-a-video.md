# 07.348 Design marketplace: a publisher who answers with a video

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who answers with a picture is MKT-30600, a publisher who corrects an earlier answer is MKT-31400, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34800 A publisher who answers with a video

- **Parent / sub-features:** child of MKT-30600, children MKT-34800.1 (the video), MKT-34800.2 (the publisher), MKT-34800.3 (limits)
- **What it does:** Lets a publisher answer a question with a short video, and never plays it for a reader who did not ask.
- **Rules and edge cases:**
  - 1. A publisher answers with a short video, on the rule in MKT-30600.
  - 2. The app never plays it for a reader who did not ask, on the rule in MKT-34804.
  - 3. A publisher who adds one sees its length in plain words, on the rule in MKT-34800.
  - 4. The app never changes the publisher's own words beside it, on the rule in MKT-34800.
  - 5. A reader who plays it sees the answer and the video together, on the rule in MKT-34802.
  - 6. The app never counts a video as a screenshot of the listing, on the rule in MKT-34804.
  - 7. A publisher who answers again sees the earlier video kept with its own answer, on the rule in MKT-34801.
- **Data:** the listing's own answers.
- **API and events:** none.
- **UI:** the publisher's own page; states: answered with a video.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30600.
- **Acceptance:**
  - [ ] Video attached.
  - [ ] Nothing plays unasked.
  - [ ] Length shown.
  - [ ] Words kept.
  - [ ] Earlier video kept.
- **Test plan:** unit (video path), manual script (answer a question with a video).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers an answer with a video.
- **Arabic and RTL:** The length and the answer read in the reader's own direction.

### MKT-34801 A video a reader cannot play

- **Parent / sub-features:** child of MKT-34800, children MKT-34801.1 (the old phone), MKT-34801.2 (the reader), MKT-34801.3 (limits)
- **What it does:** Says plainly when a reader's own phone cannot play a video, and never leaves them with a black box.
- **Rules and edge cases:**
  - 1. A reader whose phone cannot play it sees one plain line, on the rule in MKT-30600.
  - 2. The app never leaves a black box where the video should be, on the rule in MKT-34804.
  - 3. A reader who sees the line can read the words beside it, on the rule in MKT-34801.
  - 4. The app never changes the video's own file to fit the phone, on the rule in MKT-34801.
  - 5. A reader on a newer phone sees the video play, on the rule in MKT-34800.
  - 6. The app never counts an unplayed video as a watched one, on the rule in MKT-34804.
  - 7. A reader who asks the publisher sees the way to do that, on the rule in MKT-34801.
- **Data:** the listing's own answers.
- **API and events:** none.
- **UI:** the listing; states: video cannot play.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34800.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No black box.
  - [ ] Words readable.
  - [ ] File kept.
  - [ ] Newer phone plays it.
- **Test plan:** unit (cannot play path), manual script (open a video answer on an old phone).
- **Sources:** our design.
- **Baseline:** no rule covers a video a reader cannot play at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34802 A video that shows a reader's own screen

- **Parent / sub-features:** child of MKT-34800, children MKT-34802.1 (the screen), MKT-34802.2 (the reader), MKT-34802.3 (limits)
- **What it does:** Warns a reader that a video may show what is on their screen, and never records a reader's own screen to answer with.
- **Rules and edge cases:**
  - 1. A video that shows a screen carries a plain line about it, on the rule in MKT-30600.
  - 2. The app never records a reader's own screen to answer with, on the rule in MKT-34804.
  - 3. A reader who plays it sees the warning before it starts, on the rule in MKT-34802.
  - 4. The app never changes the publisher's own video for the warning, on the rule in MKT-34802.
  - 5. A reader who stops it sees the answer's words still there, on the rule in MKT-34800.
  - 6. The app never counts the warning as a refused answer, on the rule in MKT-34804.
  - 7. A reader who sends their own screen sees it only if they choose to, on the rule in MKT-34802.
- **Data:** the listing's own answers.
- **API and events:** none.
- **UI:** the listing; states: warning before play.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34800.
- **Acceptance:**
  - [ ] Warning shown.
  - [ ] Nothing recorded unasked.
  - [ ] Warning before play.
  - [ ] Video kept.
  - [ ] Choosing to send works.
- **Test plan:** unit (screen path), manual script (play an answer that shows a screen).
- **Sources:** our design.
- **Baseline:** no rule covers a video that shows a reader's own screen at commit 37105ab.
- **Arabic and RTL:** The warning reads in the reader's own direction.

### MKT-34803 A video a publisher takes down

- **Parent / sub-features:** child of MKT-34800, children MKT-34803.1 (the removal), MKT-34803.2 (the publisher), MKT-34803.3 (limits)
- **What it does:** Takes a video out of an answer and keeps the answer's words, and never leaves a reader with a play button that does nothing.
- **Rules and edge cases:**
  - 1. A publisher takes their own video out of an answer, on the rule in MKT-31400.
  - 2. The app never leaves a play button that does nothing, on the rule in MKT-34804.
  - 3. A publisher who takes it out sees the answer's words kept, on the rule in MKT-34803.
  - 4. The app never changes the answer's own words for the removal, on the rule in MKT-34803.
  - 5. A reader who looks sees the words without the video, on the rule in MKT-34800.
  - 6. The app never counts the removal as a deleted answer, on the rule in MKT-34804.
  - 7. A publisher who adds another video sees it play in place, on the rule in MKT-34803.
- **Data:** the listing's own answers.
- **API and events:** none.
- **UI:** the publisher's own page; states: video taken down.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34800.
- **Acceptance:**
  - [ ] Video gone.
  - [ ] No dead button.
  - [ ] Words kept.
  - [ ] Answer kept.
  - [ ] New video plays.
- **Test plan:** unit (removal path), manual script (take a video out of an answer).
- **Sources:** our design.
- **Baseline:** no rule covers a video a publisher takes down at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own reading direction.

### MKT-34804 What a video answer never changes

- **Parent / sub-features:** child of MKT-34800, children MKT-34804.1 (the limits), MKT-34804.2 (the reader), MKT-34804.3 (limits)
- **What it does:** Keeps a video an answer to one question, and never a change to the listing, its screenshots or another reader's own answer.
- **Rules and edge cases:**
  - 1. A video answer never changes the listing's own screenshots, on the rule in MKT-34804.
  - 2. A video answer never changes the listing's own price, on the rule in MKT-25600.
  - 3. A video answer never changes the listing's own description, on the rule in MKT-34804.
  - 4. A video answer never changes another reader's own question, on the rule in MKT-34804.
  - 5. A video answer never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A video answer never changes the publisher's own other answers, on the rule in MKT-34804.
  - 7. A video answer never changes what the marketplace stores about a reader, on the rule in MKT-34804.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any video answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34800.
- **Acceptance:**
  - [ ] Screenshots kept.
  - [ ] Price kept.
  - [ ] Description kept.
  - [ ] Other answers kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (answer with a video and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a video answer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
