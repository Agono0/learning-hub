# 27.125 A secret that opens only later

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/tutoring/attendance.ts` exists and the import graph reaches it; `packages/core/tests/tutoring-attendance.test.ts` imports it; not driven in a browser.

Some secrets should not be readable until a time. These entries say what a time lock can and cannot do.

### ENC-1196 A time lock is an app rule and not a cryptographic one

- **Parent / sub-features:** children ENC-1197, ENC-1198, ENC-1199, ENC-1203
- **What it does:** The vault can hide an item until a date through the app, and says plainly that the key is still on the device.
- **Rules and edge cases:**
  - 1. The item stays encrypted and the app refuses to show it before the date.
  - 2. The screen says that this is a rule of the app and a person who can change the app could bypass it.
  - 3. A test asserts that the app refuses to reveal before the date.
  - 4. The date is stored in the item and signed.
  - 5. A device clock change does not open it early because the check uses a server time when online.
  - 6. An offline device uses the last known server time plus elapsed monotonic time.
  - 7. The limits say that a person with the key and tools can read the item early.
- **Data:** a not before date.
- **API and events:** time lock set event.
- **UI:** The lock setting.
- **Repo placement:** `packages/core/src/vault/time-lock.ts` (new).
- **Dependencies:** ENC-560, ENC-1197, ENC-1198, ENC-1199, ENC-1203
- **Acceptance:**
  - [ ] The app refuses early reveal.
  - [ ] The screen is honest.
  - [ ] The refusal test exists.
  - [ ] The date is signed.
  - [ ] Server time is used online.
  - [ ] Offline uses elapsed time.
  - [ ] The tools limit is stated.
- **Test plan:** a date test, a clock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/time-lock.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no time lock and nothing hides an item until a date. The nearest time gate is unrelated (`opensAt` in `packages/core/src/tutoring/attendance.ts:28`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1197 Releasing at the date

- **Parent / sub-features:** parent ENC-1196
- **What it does:** At the date the item opens on unlock with no extra step, and the person is told it is now readable.
- **Rules and edge cases:**
  - 1. A notice goes out at the date if the person asked.
  - 2. The notice has fixed text.
  - 3. A test asserts that the notice has no title.
  - 4. An item can have a second condition such as a confirm.
  - 5. The release is logged by id.
  - 6. The limits say that a late device opens it late.
- **Data:** none.
- **API and events:** time lock released event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/time-lock.ts` (new).
- **Dependencies:** ENC-1196
- **Acceptance:**
  - [ ] Items open at the date.
  - [ ] The notice is fixed.
  - [ ] The test exists.
  - [ ] A second condition is possible.
  - [ ] The log has an id.
  - [ ] The late limit is stated.
- **Test plan:** a release test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/time-lock.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no function, no caller and no screen releases an item at a date.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1198 Cancelling a time lock

- **Parent / sub-features:** parent ENC-1196
- **What it does:** The owner can cancel a lock with the passphrase and a short wait that is told to every member.
- **Rules and edge cases:**
  - 1. A cancel starts a wait of 24 hours, our number.
  - 2. Every member is told.
  - 3. A test asserts that a cancel does not open the item at once.
  - 4. A person can stop the cancel.
  - 5. A lock set for a child account by an adult cannot be cancelled by the child.
  - 6. The limits say that a wait can be inconvenient.
- **Data:** a cancel wait.
- **API and events:** time lock cancel event.
- **UI:** The cancel dialog.
- **Repo placement:** `packages/core/src/vault/time-lock.ts` (new).
- **Dependencies:** ENC-1196, ENC-1108
- **Acceptance:**
  - [ ] A cancel starts a wait.
  - [ ] Members are told.
  - [ ] The test exists.
  - [ ] The cancel can be stopped.
  - [ ] A set lock keeps its setter.
  - [ ] The inconvenience limit is stated.
- **Test plan:** a wait test, a stop test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/time-lock.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no cancel path and no wait to tell members about.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1199 A lock for someone else

- **Parent / sub-features:** parent ENC-1196
- **What it does:** A person can leave a secret that opens for another person at a date, wrapped to that person.
- **Rules and edge cases:**
  - 1. The recipient has the key from the start and the app hides the item.
  - 2. The recipient sees a fixed label until the date.
  - 3. A test asserts that no title shows before the date.
  - 4. The sender can cancel before the date with the wait.
  - 5. A recipient who is removed loses the wrap.
  - 6. The limits say that the recipient could bypass the app rule.
- **Data:** a wrap and a date.
- **API and events:** gift lock event.
- **UI:** The recipient view.
- **Repo placement:** `packages/core/src/vault/time-lock.ts` (new).
- **Dependencies:** ENC-1196, ENC-1197
- **Acceptance:**
  - [ ] The recipient has the key.
  - [ ] The label is fixed.
  - [ ] The test exists.
  - [ ] The sender can cancel.
  - [ ] Removal drops the wrap.
  - [ ] The bypass limit is stated.
- **Test plan:** a recipient test, a cancel test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/time-lock.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wrap to another person at a date.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1200 A dead drop for a person who may lose access

- **Parent / sub-features:** parent ENC-1196
- **What it does:** A secret can open for a named person only after a long period of no sign in by the owner.
- **Rules and edge cases:**
  - 1. The owner chooses a period of at least 90 days, our number.
  - 2. The app warns the owner weekly in the last 30 days before release.
  - 3. A test asserts that a sign in resets the period.
  - 4. The release needs the recipient to confirm.
  - 5. The owner can cancel at any time.
  - 6. The limits say that a mistaken release is possible.
- **Data:** a period and a recipient.
- **API and events:** dead drop armed event.
- **UI:** The arm screen.
- **Repo placement:** `packages/core/src/vault/time-lock.ts` (new).
- **Dependencies:** ENC-1196
- **Acceptance:**
  - [ ] The period is 90 days or more.
  - [ ] Warnings are weekly.
  - [ ] The reset test exists.
  - [ ] Release needs a confirm.
  - [ ] The owner can cancel.
  - [ ] The mistake limit is stated.
- **Test plan:** a period test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/time-lock.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no inactivity tracking for a vault owner and no dead drop.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1201 Clocks and time zones

- **Parent / sub-features:** parent ENC-1196
- **What it does:** The date is stored in UTC with the zone the person chose and shown in each viewer's zone.
- **Rules and edge cases:**
  - 1. The stored value is a UTC time.
  - 2. The viewer sees the local time and the zone.
  - 3. A test asserts that a date at midnight in two zones opens at the stored UTC time.
  - 4. A day light saving change does not shift the stored time.
  - 5. The limits say that a person may misread a zone.
  - 6. The picker shows the UTC time too.
- **Data:** a UTC time.
- **API and events:** none.
- **UI:** The date picker.
- **Repo placement:** `packages/core/src/vault/time-lock.ts` (new).
- **Dependencies:** ENC-1196
- **Acceptance:**
  - [ ] The stored value is UTC.
  - [ ] Viewers see local time.
  - [ ] The two zone test exists.
  - [ ] DST does not shift it.
  - [ ] The picker shows UTC.
  - [ ] The misread limit is stated.
- **Test plan:** a zone test, a DST test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/time-lock.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no stored zone with a date for a vault item.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1202 Showing that a lock exists

- **Parent / sub-features:** parent ENC-1196
- **What it does:** An item with a time lock shows a lock icon and a date and no other detail.
- **Rules and edge cases:**
  - 1. The icon and date are shown to members.
  - 2. The title is shown only if the item's own setting allows.
  - 3. A test asserts that the title is hidden by default for a locked item.
  - 4. The date can be hidden from the recipient.
  - 5. A locked item is excluded from search until the date.
  - 6. The limits say that the lock icon tells that something is waiting.
- **Data:** none.
- **API and events:** none.
- **UI:** The icon.
- **Repo placement:** `packages/core/src/vault/time-lock.ts` (new).
- **Dependencies:** ENC-1196
- **Acceptance:**
  - [ ] The icon and date show.
  - [ ] The title is hidden by default.
  - [ ] The test exists.
  - [ ] The date can be hidden.
  - [ ] Search excludes it.
  - [ ] The waiting limit is stated.
- **Test plan:** an icon test, a search test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/time-lock.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no lock icon or date badge on an item.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1203 What this cannot promise

- **Parent / sub-features:** parent ENC-1196
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A time lock cannot stop a person with the key and tools.
  - 2. A time lock cannot be exact on an offline device.
  - 3. A time lock cannot hide that an item exists.
  - 4. A time lock cannot stop a mistaken release.
  - 5. A time lock cannot make a clock honest.
  - 6. A time lock cannot protect an item after release.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/time-lock.ts` (new).
- **Dependencies:** ENC-1196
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
