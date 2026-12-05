# 07.277 Design marketplace: a listing whose own publisher answers with a video

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing whose preview is a video is MKT-16500, a publisher who answers a review is MKT-23400, and video files live in `packages/db/src/repos/images.ts`.

### MKT-27700 A listing whose own publisher answers with a video

- **Parent / sub-features:** child of MKT-23400, children MKT-27700.1 (the video answer), MKT-27700.2 (the user), MKT-27700.3 (limits)
- **What it does:** Lets a publisher answer a reader's question with a short video on the listing, and never plays it for a reader who did not ask for it.
- **Rules and edge cases:**
  - 1. A video answer sits with the question it answers, on the rule in MKT-23400.
  - 2. The app never plays a video answer on its own when the listing opens, on the rule in MKT-27704.
  - 3. A reader who opens a video answer sees how long it runs before it plays, on the rule in MKT-27700.
  - 4. The app never counts a video answer as the listing's own preview, on the rule in MKT-16500.
  - 5. A reader who plays a video answer sees it with sound off until they turn it on, on the rule in MKT-27700.
  - 6. The app never keeps a video answer on the reader's own device after they leave, on the rule in MKT-27704.
  - 7. A publisher who answers with a video sees the question marked answered, on the rule in MKT-27702.
- **Data:** the answer and its own video file.
- **API and events:** none.
- **UI:** the item page; states: video answer.
- **Repo placement:** `packages/db/src/repos/images.ts` for the answer's own video.
- **Dependencies:** MKT-23400.
- **Acceptance:**
  - [ ] Sits with its question.
  - [ ] Nothing plays alone.
  - [ ] Length shown first.
  - [ ] Sound off first.
  - [ ] Question marked answered.
- **Test plan:** unit (video answer path), manual script (answer a question with a short video and open the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds an answer's own video at commit 37105ab and no rule covers a video answer.
- **Arabic and RTL:** A video answer plays as it was recorded, and the words around it read in the reader's own direction.

### MKT-27701 A video answer a reader cannot play

- **Parent / sub-features:** child of MKT-27700, children MKT-27701.1 (the unplayable), MKT-27701.2 (the user), MKT-27701.3 (limits)
- **What it does:** Tells a reader plainly when a video answer will not play on their phone, and never leaves a blank frame.
- **Rules and edge cases:**
  - 1. A video answer that will not play says so in one plain line, on the rule in MKT-27700.
  - 2. The app never leaves a blank frame where the video should be, on the rule in MKT-27704.
  - 3. A reader who cannot play it sees the question and the publisher's own words beside it, on the rule in MKT-27701.
  - 4. The app never downloads a video answer the reader cannot play, on the rule in MKT-27701.
  - 5. A reader who asks the publisher for a written answer sees their own question open again, on the rule in MKT-27700.
  - 6. The app never counts an unplayable answer as a broken listing, on the rule in MKT-27704.
  - 7. A reader who plays it on another device sees it there, on the rule in MKT-27701.
- **Data:** the answer and its own video file.
- **API and events:** none.
- **UI:** the item page; states: video cannot play.
- **Repo placement:** `packages/db/src/repos/images.ts` for the answer's own video.
- **Dependencies:** MKT-27700.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] No blank frame.
  - [ ] Words shown.
  - [ ] Nothing downloaded.
  - [ ] Other device plays it.
- **Test plan:** unit (unplayable path), manual script (open a video answer on a phone that cannot play it).
- **Sources:** our design.
- **Baseline:** no rule covers a video answer a reader cannot play at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27702 A video answer the publisher later removes

- **Parent / sub-features:** child of MKT-27700, children MKT-27702.1 (the removal), MKT-27702.2 (the user), MKT-27702.3 (limits)
- **What it does:** Takes a removed video answer off the listing and leaves the question open, and never leaves a reader looking at a file that is gone.
- **Rules and edge cases:**
  - 1. A removed video answer leaves the question open again, on the rule in MKT-27700.
  - 2. The app never leaves a reader with a video that no longer loads, on the rule in MKT-27704.
  - 3. A reader who saw the answer before sees the question without it, on the rule in MKT-27702.
  - 4. The app never tells the reader the publisher took the answer down, on the rule in MKT-27702.
  - 5. A publisher who removes a video answer keeps the question in their own queue, on the rule in MKT-23400.
  - 6. The app never counts a removed answer as one never given, on the rule in MKT-27704.
  - 7. A reader who asks again sees a fresh question, on the rule in MKT-27700.
- **Data:** the answer and its own video file.
- **API and events:** none.
- **UI:** the item page; states: video answer removed.
- **Repo placement:** `packages/db/src/repos/images.ts` for the answer's own video.
- **Dependencies:** MKT-27700.
- **Acceptance:**
  - [ ] Question open again.
  - [ ] Nothing left that will not load.
  - [ ] Nothing said about the removal.
  - [ ] Queue keeps the question.
  - [ ] Fresh question works.
- **Test plan:** unit (removal path), manual script (remove a video answer and open the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a video answer the publisher later removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27703 A video answer in another language

- **Parent / sub-features:** child of MKT-27700, children MKT-27703.1 (the language), MKT-27703.2 (the user), MKT-27703.3 (limits)
- **What it does:** Plays a video answer in the language it was recorded in and says which language that is, and never substitutes another language's video.
- **Rules and edge cases:**
  - 1. A video answer names the language it was recorded in, on the rule in MKT-27700.
  - 2. The app never plays another language's own video in its place, on the rule in MKT-27704.
  - 3. A reader who does not read the answer's own language sees the language named before playing, on the rule in MKT-27703.
  - 4. The app never adds captions the publisher did not give, on the rule in MKT-27703.
  - 5. A reader who asks for a written answer in their own language sees their own question open, on the rule in MKT-27700.
  - 6. The app never translates a video's own sound, on the rule in MKT-27704.
  - 7. A publisher who records a second language's own answer sees both beside the question, on the rule in MKT-27703.
- **Data:** the answer and its own video file.
- **API and events:** none.
- **UI:** the item page; states: another language.
- **Repo placement:** `packages/db/src/repos/images.ts` for the answer's own video.
- **Dependencies:** MKT-27700.
- **Acceptance:**
  - [ ] Language named.
  - [ ] No substitution.
  - [ ] No invented captions.
  - [ ] Nothing translated.
  - [ ] Both languages listed.
- **Test plan:** unit (language path), manual script (open a video answer recorded in another language).
- **Sources:** our design.
- **Baseline:** no rule covers a video answer in another language at commit 37105ab.
- **Arabic and RTL:** This entry is the right to left case: an Arabic video answer is named as Arabic and plays unmirrored in a left to right listing.

### MKT-27704 What a video answer never changes

- **Parent / sub-features:** child of MKT-27700, children MKT-27704.1 (the limits), MKT-27704.2 (the user), MKT-27704.3 (limits)
- **What it does:** Keeps a video answer a reply to one question, and never a change to the listing, the item's own files, or another reader's view.
- **Rules and edge cases:**
  - 1. A video answer never changes the listing's own screenshots or its preview, on the rule in MKT-16500.
  - 2. A video answer never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 3. A video answer never changes the item's own install count, on the rule in MKT-13200.
  - 4. A video answer never changes another reader's own questions, on the rule in MKT-27702.
  - 5. A video answer never changes the item's own description, on the rule in MKT-27700.
  - 6. A video answer never changes the reader's own device beyond the file it plays, on the rule in MKT-27704.
  - 7. A video answer never changes what a search finds for the item, on the rule in MKT-27704.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any video answer.
- **Repo placement:** `packages/db/src/repos/images.ts` for the answer's own video.
- **Dependencies:** MKT-27700.
- **Acceptance:**
  - [ ] Listing kept.
  - [ ] Files kept.
  - [ ] Counts kept.
  - [ ] Other questions kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the answer), manual script (answer with a video and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a video answer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
