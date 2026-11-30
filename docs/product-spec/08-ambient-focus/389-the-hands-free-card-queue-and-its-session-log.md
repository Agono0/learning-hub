# 08.389 Ambient focus: the hands-free card queue and its session log

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session that survives a restart is AMB-4700, one sentence at the end of a session is AMB-9200, and the queue and log are `getDueCardsForAudio`, `recordAudioSession` and `listAudioSessions` in `packages/db/src/repos/audio.ts`.

### AMB-38900 A queue shorter than the number asked for

- **Parent / sub-features:** child of AMB-4700, children AMB-38900.1 (the skipped cards), AMB-38900.2 (the listener), AMB-38900.3 (limits)
- **What it does:** Records that `getDueCardsForAudio` skips cards with no speakable front, such as image occlusion and sketches, so fewer than `limit` rows may come back, and sets what the listener is told.
- **Rules and edge cases:**
  - 1. A queue shorter than asked for is read in full without padding, on the rule in AMB-4700.
  - 2. The app never fills the gap with a card it cannot speak, on the rule in AMB-38904.
  - 3. A listener is told how many due cards were left out as not speakable, on the rule in AMB-38900.
  - 4. The app never counts a skipped card as reviewed, on the rule in AMB-38900.
  - 5. A listener with no speakable card due hears that nothing is due by voice, on the rule in AMB-38902.
  - 6. The app never marks a skipped card as overdue less, on the rule in AMB-38904.
  - 7. A test with one sketch card and one basic card returns one row, on the rule in AMB-38901.
- **Data:** the queue's own skipped count.
- **API and events:** none.
- **UI:** the hands-free start screen; states: some cards skipped.
- **Repo placement:** `packages/db/src/repos/audio.ts` for `getDueCardsForAudio`.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] Read in full.
  - [ ] No padding.
  - [ ] Skipped count told.
  - [ ] Not counted reviewed.
  - [ ] Empty case spoken.
- **Test plan:** unit (sketch and basic card), manual script (start hands-free with an image card due).
- **Sources:** `packages/db/src/repos/audio.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` drops a row when `front.trim()` is empty and returns no skipped count at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38901 A limit that is clamped to the range 1 to 200

- **Parent / sub-features:** child of AMB-38900, children AMB-38901.1 (the clamp), AMB-38901.2 (the caller), AMB-38901.3 (limits)
- **What it does:** Records that the queue clamps `limit` to 1 through 200 and falls back to 20 for a value that is not finite, while `listAudioSessions` uses `rowLimit`, and sets one rule for the two.
- **Rules and edge cases:**
  - 1. A queue limit of zero or less is raised to one, on the rule in AMB-4700.
  - 2. The app never reads more than 200 due cards in one queue, on the rule in AMB-38904.
  - 3. A caller that passes NaN gets a queue of 20, on the rule in AMB-38901.
  - 4. The app never treats a queue limit of zero as an empty queue by mistake, on the rule in AMB-38901.
  - 5. A caller of the session log who passes zero gets an empty list, on the rule in AMB-38902.
  - 6. The app never lets the two limits be mixed up in one screen, on the rule in AMB-38904.
  - 7. A test passes 0, NaN and 500 and finds 1, 20 and 200, on the rule in AMB-38900.
- **Data:** the queue's own limit.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/audio.ts` and `packages/db/src/limits.ts`.
- **Dependencies:** AMB-38900.
- **Acceptance:**
  - [ ] Zero raised to one.
  - [ ] Never over 200.
  - [ ] NaN gives 20.
  - [ ] Zero not empty.
  - [ ] Two limits kept apart.
- **Test plan:** unit (0, NaN and 500), manual script (call the queue with a bad flag).
- **Sources:** `packages/db/src/repos/audio.ts`, `packages/db/src/limits.ts`.
- **Baseline:** `[x]` `packages/db/src/repos/audio.ts` clamps with `Math.max(1, Math.min(200, ...))` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38902 A cloze blank that a voice would read as underscore

- **Parent / sub-features:** child of AMB-38900, children AMB-38902.1 (the blank), AMB-38902.2 (the listener), AMB-38902.3 (limits)
- **What it does:** Records that `spokenFront` replaces three or more underscores with the word blank in English only, and sets the rule for a card in another language.
- **Rules and edge cases:**
  - 1. A blank of three or more underscores is spoken as a blank, on the rule in AMB-4700.
  - 2. The app never says the word underscore, on the rule in AMB-38904.
  - 3. A listener to an Arabic card hears the Arabic word for a blank, on the rule in AMB-38902.
  - 4. The app never speaks the English word inside an Arabic sentence, on the rule in AMB-38902.
  - 5. A card with two underscores in a row is read as written, on the rule in AMB-38903.
  - 6. The app never changes the stored front, only the spoken one, on the rule in AMB-38904.
  - 7. A test with a long blank finds one spoken word, not one per underscore, on the rule in AMB-38901.
- **Data:** the card's own front text.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/audio.ts` for `spokenFront`.
- **Dependencies:** AMB-38900.
- **Acceptance:**
  - [ ] Blank spoken.
  - [ ] No underscore word.
  - [ ] Arabic word for Arabic.
  - [ ] Short runs as written.
  - [ ] Stored text kept.
- **Test plan:** unit (long blank and short run), manual script (hear an Arabic cloze card).
- **Sources:** `packages/db/src/repos/audio.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` replaces `/_{3,}/g` with the constant `blank` at commit 37105ab, with no language choice.
- **Arabic and RTL:** The spoken blank follows the card's language and the text shows right to left.

### AMB-38903 A session logged with odd numbers

- **Parent / sub-features:** child of AMB-38900, children AMB-38903.1 (the log), AMB-38903.2 (the user), AMB-38903.3 (limits)
- **What it does:** Records that `recordAudioSession` stores `cardCount` and `durationSeconds` as given, with no check, and defaults mode to handsfree review and engine to webspeech, and sets the rule that the record never holds a negative.
- **Rules and edge cases:**
  - 1. A session is logged only with counts of zero or more, on the rule in AMB-4700.
  - 2. The app never stores a negative duration or count, on the rule in AMB-38904.
  - 3. A user whose session ended at once sees a record of zero cards, not no record, on the rule in AMB-38903.
  - 4. The app never logs a session whose duration is not a number, on the rule in AMB-38903.
  - 5. A session with no mode is logged as hands-free review, on the rule in AMB-38902.
  - 6. The app never records the engine as webspeech when another engine spoke, on the rule in AMB-38904.
  - 7. A test logs a count of minus one and finds it refused, on the rule in AMB-38901.
- **Data:** the session's own counts.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/audio.ts` for `recordAudioSession`.
- **Dependencies:** AMB-38900.
- **Acceptance:**
  - [ ] Zero or more only.
  - [ ] No negatives.
  - [ ] Zero kept as a record.
  - [ ] No bad durations.
  - [ ] Engine honest.
- **Test plan:** unit (count of minus one), manual script (end a session at once).
- **Sources:** `packages/db/src/repos/audio.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` inserts the counts with no check at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38904 Limits of the hands-free queue and log

- **Parent / sub-features:** child of AMB-38900, children AMB-38904.1 (the limits), AMB-38904.2 (the listener), AMB-38904.3 (checks)
- **What it does:** Holds the limits for the queue and the log, and never lets one case widen what a session promises.
- **Rules and edge cases:**
  - 1. The queue and log follow the limits here, on the rule in AMB-4700.
  - 2. The app never promises every due card will be read, on the rule in AMB-38904.
  - 3. A reader of the spec finds the limits in plain words, on the rule in AMB-38904.
  - 4. The app never changes a limit for one deck, on the rule in AMB-38900.
  - 5. A tester who hits a limit sees which one, on the rule in AMB-38901.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-38903.
  - 7. A tester who reports a limit finds it logged, on the rule in AMB-38902.
- **Data:** the queue's own limits.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the queue and log.
- **Dependencies:** AMB-38900.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No read-all promise.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits beside the queue).
- **Sources:** `packages/db/src/repos/audio.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the queue and log at commit 37105ab and no rule covers their limits.
- **Arabic and RTL:** Direction independent.
