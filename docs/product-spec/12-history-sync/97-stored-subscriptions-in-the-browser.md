# 12.97 Stored subscriptions in the browser

**Status:** reachable - `apps/web/src/components/ChannelUpdatesBanner.tsx` exists and the import graph reaches it; `apps/web/tests/channel-subscriptions-storage.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading apps/web/src/lib/channel-subscriptions-storage.ts and ChannelUpdatesBanner.tsx in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1030 Tolerant read of stored subscriptions

- **Parent / sub-features:** parent HIS-1020, children HIS-1030.1 to HIS-1030.2
- **What it does:** States what a stored value must look like.
- **Rules and edge cases:**
  1. A missing value reads as an empty list.
  2. A value that does not parse reads as an empty list.
  3. A value that parses to anything but an array reads as an empty list.
  4. An entry is kept only when it is an object with an object manifest, an array of local items and a finite number local version.
  5. Bad entries are dropped one by one; good ones stay.
  6. A test asserts each of the five cases.
- **Data:** localStorage value.
- **API and events:** parseStoredSubscriptions.
- **UI:** list.
- **Repo placement:** `apps/web/src/lib/channel-subscriptions-storage.ts`
- **Dependencies:** HIS-1020
- **Acceptance:**
  - [ ] Five cases.
  - [ ] Per entry.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] channel-subscriptions-storage.ts does this.
- **Arabic and RTL:** None.

### HIS-1031 Why the read is tolerant

- **Parent / sub-features:** parent HIS-1030, children HIS-1031.1 to HIS-1031.2
- **What it does:** States the crash that this prevents.
- **Rules and edge cases:**
  1. Both the share panel and the banner once cast the stored JSON to an array.
  2. A wrong shape, such as an object or a null entry, crashed the page on every load.
  3. The only fix then was to clear site data.
  4. The tolerant read makes a bad value look like no subscriptions.
  5. The bad value is not rewritten until the next save, so the data is not repaired on read.
  6. A test asserts that a null entry does not crash the list.
- **Data:** localStorage value.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/channel-subscriptions-storage.ts`
- **Dependencies:** HIS-1030
- **Acceptance:**
  - [ ] No crash.
  - [ ] No repair.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the file comment records the history and the code does not rewrite.
- **Arabic and RTL:** None.

### HIS-1032 Dropped entries are silent

- **Parent / sub-features:** parent HIS-1030, children HIS-1032.1 to HIS-1032.2
- **What it does:** States what the member is told.
- **Rules and edge cases:**
  1. A dropped entry is not reported anywhere.
  2. The member sees fewer channels, with no message.
  3. The next save writes only the kept entries, so the dropped data is lost for good.
  4. The key and the raw text are not kept as a backup.
  5. A warning is proposed with a copy of the raw value.
  6. A test documents that a dropped entry vanishes after a save.
- **Data:** localStorage value.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/channel-subscriptions-storage.ts`
- **Dependencies:** HIS-1030
- **Acceptance:**
  - [ ] Silent.
  - [ ] Lost on save.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] parse filters without logging.
- **Arabic and RTL:** None.

### HIS-1033 Write that cannot save

- **Parent / sub-features:** parent HIS-1030, children HIS-1033.1 to HIS-1033.2
- **What it does:** States how a full or blocked store is handled.
- **Rules and edge cases:**
  1. The write returns false when storage is full or blocked, and does not throw.
  2. The banner ignores the result.
  3. So an apply can show Updated while the stored version stays old.
  4. The next load then shows the update as pending again.
  5. A warning on false is proposed.
  6. A test asserts that a failing store returns false.
- **Data:** localStorage.
- **API and events:** writeStoredSubscriptions.
- **UI:** a boolean.
- **Repo placement:** `apps/web/src/lib/channel-subscriptions-storage.ts`
- **Dependencies:** HIS-1030
- **Acceptance:**
  - [ ] No throw.
  - [ ] Result ignored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] write returns false; the banner's saveSubscriptions drops it.
- **Arabic and RTL:** None.

### HIS-1034 Applied state is not kept

- **Parent / sub-features:** parent HIS-1030, children HIS-1034.1 to HIS-1034.2
- **What it does:** States that the banner status is not history.
- **Rules and edge cases:**
  1. The applied badge lives in component state only.
  2. A reload shows current, as the stored version equals the host's.
  3. The list of applied versions and the merge counts are not stored.
  4. The server side log keeps them for database subscriptions; the web store has no log.
  5. A web history entry is proposed.
  6. A test documents that a reload clears the applied badge.
- **Data:** component state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`
- **Dependencies:** HIS-1030
- **Acceptance:**
  - [ ] Not stored.
  - [ ] No web log.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] states is useState with no persistence.
- **Arabic and RTL:** None.

### HIS-1035 Invite token in browser storage

- **Parent / sub-features:** parent HIS-1030, children HIS-1035.1 to HIS-1035.2
- **What it does:** States where the invite token sits.
- **Rules and edge cases:**
  1. The stored record may carry an invite token and a host address.
  2. Both are stored as plain text in localStorage.
  3. The banner sends the token to the web handler on each check.
  4. Any script on the same origin can read the stored value.
  5. Storing the token only in memory, or hashing, is proposed.
  6. A test documents the plain text field.
- **Data:** localStorage.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`
- **Dependencies:** HIS-1030
- **Acceptance:**
  - [ ] Plain text.
  - [ ] Sent each check.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] SubscriptionRecord has inviteToken and check posts it.
- **Arabic and RTL:** None.
