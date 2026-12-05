# 09.179 Same item across devices, more areas

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading computeRecordNaturalKey in packages/db/src/sync.ts in full.

### COL-1820 Same review, xp or ledger event across devices

- **Parent / sub-features:** parent COL-1700, children COL-1820.1 to COL-1820.2
- **What it does:** States the keys of event rows.
- **Rules and edge cases:**
  1. A review is matched by card, time and grade; an undo by its review.
  2. An xp event is matched by source, amount, time and meta.
  3. A skill rating event is matched by skill, time and the rating after.
  4. A friction event is matched by trigger, time and reflection.
  5. A coin ledger row is matched by its signature alone.
  6. A course exam attempt is matched by course, time and score.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case.', '[x] the ledger uses the signature.']
- **Arabic and RTL:** [x] function read in full.

### COL-1821 Same habit, journal day or quest across devices

- **Parent / sub-features:** parent COL-1700, children COL-1821.1 to COL-1821.2
- **What it does:** States the habit area keys.
- **Rules and edge cases:**
  1. A habit is matched by name and creation time.
  2. A habit log is matched by habit and date.
  3. A journal entry is matched by date and type.
  4. A quest is matched by date.
  5. An achievement is matched by key.
  6. A physio log row is matched by date.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case.', '[x] the date keys hold.']
- **Arabic and RTL:** [x] function read in full.

### COL-1822 Same source, highlight, palace, idea or goal across devices

- **Parent / sub-features:** parent COL-1700, children COL-1822.1 to COL-1822.2
- **What it does:** States the knowledge area keys.
- **Rules and edge cases:**
  1. A source is matched by title and added time, or creation time when added time is empty.
  2. A highlight is matched by source and text.
  3. A palace is matched by name and creation time.
  4. A palace item is matched by palace, locus order and target.
  5. An idea is matched by title and creation time; an idea link by from, to and type.
  6. A goal and a project are matched by title and creation time; a quote by text and author.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case.', '[x] the added time fallback is in the function.']
- **Arabic and RTL:** [x] function read in full.

### COL-1823 Same online row across devices

- **Parent / sub-features:** parent COL-1700, children COL-1823.1 to COL-1823.2
- **What it does:** States keys for online rows.
- **Rules and edge cases:**
  1. An online server is matched by its url.
  2. An inbox row is matched by kind, sender alias and received time.
  3. A review duel is matched by both aliases and the completed time.
  4. A seasonal progress row is matched by season.
  5. A share channel sync record is matched by channel, time and target version.
  6. An exposure event is matched by token, source type, source id and time.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case.', '[x] the sync record key matches the log row.']
- **Arabic and RTL:** [x] function read in full.

### COL-1824 Same memory training row across devices

- **Parent / sub-features:** parent COL-1700, children COL-1824.1 to COL-1824.2
- **What it does:** States keys for training rows.
- **Rules and edge cases:**
  1. An elaborative fact is matched by its statement; its state by fact; its attempt by fact, time and style.
  2. A retrieval audit is matched by deck and time; a dismissal by card.
  3. An interference pair is matched by its two cards in either order.
  4. A pair drill is matched by the pair and the day.
  5. A context session is matched by start time and place; a context goal by lowercase label and place.
  6. A prototype session is matched by set, phase and time.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case.', '[x] pair order does not matter.']
- **Arabic and RTL:** [x] function read in full.

### COL-1825 Same image, avatar, market item or audio session across devices

- **Parent / sub-features:** parent COL-1700, children COL-1825.1 to COL-1825.2
- **What it does:** States keys for media and world rows.
- **Rules and edge cases:**
  1. An image is matched by its sha256 when present, else by file name and creation time.
  2. A user avatar and a world setting are one row per user.
  3. A market item is matched by its id.
  4. A forest plot is matched by user, tree type and time.
  5. An audio session is matched by deck, mode and time; a circadian audio session by mode and time.
  6. A table with no case in the function has no key and every incoming row is added or matched by id.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case.', '[x] the default branch returns null.']
- **Arabic and RTL:** [x] function read in full.
