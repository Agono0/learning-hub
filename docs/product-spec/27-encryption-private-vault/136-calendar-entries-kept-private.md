# 27.136 Calendar entries kept private

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reminders/schedule.ts` exists and the import graph reaches it; `packages/core/tests/reminder-schedule.test.ts` imports it; not driven in a browser.

A calendar entry can reveal where a person is. These entries say how private entries are stored and shown.

### ENC-1284 A private entry is encrypted

- **Parent / sub-features:** children ENC-1285, ENC-1286, ENC-1287, ENC-1291
- **What it does:** A private calendar entry stores its title, place, and notes inside ciphertext and shows only a busy block to others.
- **Rules and edge cases:**
  - 1. The time range is the only plain field and is used for busy blocks.
  - 2. The title, place, and notes are encrypted.
  - 3. A test asserts that the server cannot read a title.
  - 4. A busy block shows no title.
  - 5. A person can hide even the time by marking the entry fully private.
  - 6. A fully private entry creates no block.
  - 7. The limits say that the time of a block can hint at activity.
- **Data:** an encrypted entry.
- **API and events:** entry saved event.
- **UI:** The entry editor.
- **Repo placement:** `packages/core/src/vault/calendar.ts` (new).
- **Dependencies:** ENC-560, ENC-1285, ENC-1286, ENC-1287, ENC-1291
- **Acceptance:**
  - [ ] The time is the only plain field.
  - [ ] The rest is encrypted.
  - [ ] The title test exists.
  - [ ] Blocks show no title.
  - [ ] Full privacy hides time.
  - [ ] Full privacy makes no block.
  - [ ] The hint limit is stated.
- **Test plan:** an entry test, a block test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/private-calendar.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no calendar module in core and no private entry. Calendar data reaches the app as already-stored events, not as something the app encrypts.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1285 Invites to a private entry

- **Parent / sub-features:** parent ENC-1284
- **What it does:** An invited person gets a wrap of the entry key and sees the entry, and others see only the block.
- **Rules and edge cases:**
  - 1. An invite wraps the key to the invitee.
  - 2. The invitee sees title, place, and notes.
  - 3. A test asserts that a non invitee cannot read the entry.
  - 4. A removed invitee loses the wrap.
  - 5. The host sees who has a wrap.
  - 6. The limits say that an invitee can copy the entry.
- **Data:** a wrap per invitee.
- **API and events:** invite wrapped event.
- **UI:** The invite list.
- **Repo placement:** `packages/core/src/vault/calendar.ts` (new).
- **Dependencies:** ENC-1284
- **Acceptance:**
  - [ ] Invites wrap the key.
  - [ ] Invitees read the entry.
  - [ ] The test exists.
  - [ ] Removal drops the wrap.
  - [ ] The host sees the list.
  - [ ] The copy limit is stated.
- **Test plan:** a wrap test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/private-calendar.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wrap for an invited person on an entry.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1286 Locations

- **Parent / sub-features:** parent ENC-1284
- **What it does:** A place is stored encrypted and is never turned into coordinates by a service.
- **Rules and edge cases:**
  - 1. A place is text.
  - 2. A map link is made on the device only if the person taps.
  - 3. A test asserts that no place text is sent to a map service on save.
  - 4. A tap opens the map app with the text.
  - 5. Travel time uses the device only if allowed.
  - 6. The limits say that a map app learns the place when opened.
- **Data:** an encrypted place.
- **API and events:** map opened event.
- **UI:** The place field.
- **Repo placement:** `packages/core/src/vault/calendar.ts` (new).
- **Dependencies:** ENC-1284
- **Acceptance:**
  - [ ] A place is text.
  - [ ] Maps open on tap.
  - [ ] The test exists.
  - [ ] The map app gets text on tap.
  - [ ] Travel time is opt in.
  - [ ] The map limit is stated.
- **Test plan:** a place test, a map test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/private-calendar.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no place handling for an entry, and no geocoding of one.
- **Arabic and RTL:** The place field accepts Arabic text.

### ENC-1287 Reminders for private entries

- **Parent / sub-features:** parent ENC-1284
- **What it does:** A reminder shows a fixed line and a time and no title.
- **Rules and edge cases:**
  - 1. A reminder is local to the device.
  - 2. The line says an event is soon.
  - 3. A test asserts that no title is in a reminder.
  - 4. A locked vault still shows the fixed line only if allowed.
  - 5. A person can turn them off.
  - 6. The limits say that a reminder shows that something is planned.
- **Data:** a reminder setting.
- **API and events:** reminder fired event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/calendar.ts` (new).
- **Dependencies:** ENC-1284, ENC-1028
- **Acceptance:**
  - [ ] Reminders are local.
  - [ ] The line is fixed.
  - [ ] The test exists.
  - [ ] Locked behaviour is set.
  - [ ] Reminders can be off.
  - [ ] The planned limit is stated.
- **Test plan:** a reminder test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` reminders exist (`packages/core/src/reminders/schedule.ts:214`, 242); the entry adds a fixed line with a time and no title.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1288 Sync of private entries

- **Parent / sub-features:** parent ENC-1284
- **What it does:** A private entry syncs as ciphertext and the busy block syncs as plain time.
- **Rules and edge cases:**
  - 1. Two records are synced for each entry.
  - 2. A change of title does not change the block.
  - 3. A test asserts that a title change sends no plain data.
  - 4. A time change updates both records.
  - 5. A conflict keeps both versions.
  - 6. The limits say that the server sees how often entries change.
- **Data:** two records.
- **API and events:** entry synced event.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/calendar.ts` (new).
- **Dependencies:** ENC-1284
- **Acceptance:**
  - [ ] Two records sync.
  - [ ] Title changes stay private.
  - [ ] The test exists.
  - [ ] Time changes update both.
  - [ ] Conflicts keep versions.
  - [ ] The frequency limit is stated.
- **Test plan:** a sync test, a conflict test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/private-calendar.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no sync of a private entry and no busy block.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1289 A feed with private entries

- **Parent / sub-features:** parent ENC-1284
- **What it does:** A calendar feed shows private entries as busy blocks only (PRM-1090 sets the feed rules).
- **Rules and edge cases:**
  - 1. A feed entry for a private item shows the word busy.
  - 2. A feed never holds the title.
  - 3. A test asserts that no private title is in a feed.
  - 4. A fully private entry is not in the feed.
  - 5. The feed token follows the feed rules.
  - 6. The limits say that a feed shows when a person is busy.
- **Data:** none.
- **API and events:** none.
- **UI:** The feed note.
- **Repo placement:** `packages/core/src/vault/calendar.ts` (new).
- **Dependencies:** ENC-1284, PRM-1090
- **Acceptance:**
  - [ ] Private items show busy.
  - [ ] Titles are not in feeds.
  - [ ] The test exists.
  - [ ] Full privacy is absent.
  - [ ] Tokens follow feed rules.
  - [ ] The busy limit is stated.
- **Test plan:** a feed test, a title test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/private-calendar.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no calendar feed.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1290 Searching entries

- **Parent / sub-features:** parent ENC-1284
- **What it does:** Search over private entries uses the local index and returns results after unlock only.
- **Rules and edge cases:**
  - 1. The index is built at unlock and cleared at lock.
  - 2. A locked search returns nothing.
  - 3. A test asserts that a locked search returns nothing.
  - 4. A result shows the title only after unlock.
  - 5. Search does not log queries.
  - 6. The limits say that the index uses memory while open.
- **Data:** none.
- **API and events:** none.
- **UI:** The search box.
- **Repo placement:** `packages/core/src/vault/calendar.ts` (new).
- **Dependencies:** ENC-1284
- **Acceptance:**
  - [ ] The index is local.
  - [ ] Locked returns nothing.
  - [ ] The test exists.
  - [ ] Titles show after unlock.
  - [ ] Queries are not logged.
  - [ ] The memory limit is stated.
- **Test plan:** a search test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/private-calendar.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no local index over entries, private or otherwise.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1291 What this cannot promise

- **Parent / sub-features:** parent ENC-1284
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A private entry cannot hide the time of a block.
  - 2. A private entry cannot stop an invitee copying.
  - 3. A private entry cannot hide changes from the server.
  - 4. A private entry cannot hide a reminder from a nearby screen.
  - 5. A private entry cannot stop a map app learning a place.
  - 6. A private entry cannot hide when a person is busy.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/calendar.ts` (new).
- **Dependencies:** ENC-1284
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
