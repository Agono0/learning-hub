# 27.138 Keeping private reflections and journals

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/insights.ts` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

A journal holds feelings and plans. These entries say how a journal is kept apart and shared with care.

### ENC-1300 A journal is a vault by default

- **Parent / sub-features:** children ENC-1301, ENC-1302, ENC-1303, ENC-1307
- **What it does:** A journal entry is created in the vault, encrypted from the first key, and appears in no feed or digest.
- **Rules and edge cases:**
  - 1. The entry body and title are encrypted.
  - 2. The date is the only plain field and is rounded to the day.
  - 3. A test asserts that no entry body reaches the server in plain form.
  - 4. A journal never appears in a workspace digest.
  - 5. A workspace owner cannot read it.
  - 6. A journal is not indexed by the platform.
  - 7. The limits say that the number of entries by day is visible to the server.
- **Data:** an encrypted entry.
- **API and events:** entry saved event with no text.
- **UI:** The journal view.
- **Repo placement:** `packages/core/src/vault/wellness.ts` (new).
- **Dependencies:** ENC-560, ENC-1301, ENC-1302, ENC-1303, ENC-1307
- **Acceptance:**
  - [ ] Entries are encrypted.
  - [ ] The date is rounded.
  - [ ] The body test exists.
  - [ ] Digests skip journals.
  - [ ] Owners cannot read it.
  - [ ] The platform index skips it.
  - [ ] The count limit is stated.
- **Test plan:** an entry test, a digest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no journal, and nothing the app creates into the vault by default.
- **Arabic and RTL:** Entries follow text direction.

### ENC-1301 Prompts

- **Parent / sub-features:** parent ENC-1300
- **What it does:** Writing prompts are bundled in the app and no prompt is chosen by reading the person's entries.
- **Rules and edge cases:**
  - 1. Prompts are fixed text.
  - 2. A prompt is picked at random or by the person.
  - 3. A test asserts that no prompt choice reads entries.
  - 4. A person can turn prompts off.
  - 5. Prompts are available in Arabic and English.
  - 6. The limits say that a prompt can touch a hard topic.
- **Data:** a bundled list.
- **API and events:** prompt shown event.
- **UI:** The prompt card.
- **Repo placement:** `packages/core/src/vault/wellness.ts` (new).
- **Dependencies:** ENC-1300
- **Acceptance:**
  - [ ] Prompts are fixed.
  - [ ] Choice is random or manual.
  - [ ] The test exists.
  - [ ] Prompts can be off.
  - [ ] Two languages exist.
  - [ ] The topic limit is stated.
- **Test plan:** a prompt test, a choice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no bundled writing prompts.
- **Arabic and RTL:** Arabic prompts are written, not translated by machine.

### ENC-1302 Mood marks

- **Parent / sub-features:** parent ENC-1300
- **What it does:** A mood mark is a small encrypted field and charts are computed on the device.
- **Rules and edge cases:**
  - 1. A mood is one of five values.
  - 2. Charts are drawn after unlock.
  - 3. A test asserts that no chart data is stored in plain form.
  - 4. A chart is not shared unless the person exports it.
  - 5. A locked journal shows no chart.
  - 6. The limits say that a chart can be read by someone nearby.
- **Data:** an encrypted mood.
- **API and events:** mood set event.
- **UI:** The chart.
- **Repo placement:** `packages/core/src/vault/wellness.ts` (new).
- **Dependencies:** ENC-1300
- **Acceptance:**
  - [ ] Moods have five values.
  - [ ] Charts need unlock.
  - [ ] The test exists.
  - [ ] Charts are not shared.
  - [ ] Locked journals show none.
  - [ ] The nearby limit is stated.
- **Test plan:** a chart test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a mood value per day is already logged and charted on the device: `mood: DailyMetric[]` (`packages/core/src/insights.ts:20`) with the local-day rule stated at 92. That covers a mood number and local charts; the entry adds an encrypted mood field inside a vault entry. `packages/core/src/vault/wellness.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1303 Sharing with a counsellor

- **Parent / sub-features:** parent ENC-1300
- **What it does:** A person can share chosen entries with a named counsellor, and the share ends when the person says.
- **Rules and edge cases:**
  - 1. A share is per entry or per range.
  - 2. A counsellor sees only shared entries.
  - 3. A test asserts that a counsellor cannot read other entries.
  - 4. The share shows on the person's screen with the counsellor's name.
  - 5. Ending removes the wrap.
  - 6. The limits say that a counsellor keeps what they read.
- **Data:** a wrap per entry.
- **API and events:** journal shared event.
- **UI:** The share dialog.
- **Repo placement:** `packages/core/src/vault/wellness.ts` (new).
- **Dependencies:** ENC-1300
- **Acceptance:**
  - [ ] Shares are per entry or range.
  - [ ] Counsellors see shared ones.
  - [ ] The test exists.
  - [ ] The share shows a name.
  - [ ] Ending removes the wrap.
  - [ ] The keep limit is stated.
- **Test plan:** a share test, an end test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no share of chosen entries with a named person.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1304 Reminders to write

- **Parent / sub-features:** parent ENC-1300
- **What it does:** A reminder shows a fixed line and never mentions the journal by name on the lock screen.
- **Rules and edge cases:**
  - 1. The line is neutral.
  - 2. A person sets the time.
  - 3. A test asserts that no journal word is on a lock screen notice.
  - 4. A locked vault shows the line only if allowed.
  - 5. A person can turn it off.
  - 6. The limits say that a reminder shows a routine.
- **Data:** a reminder setting.
- **API and events:** reminder fired event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/wellness.ts` (new).
- **Dependencies:** ENC-1300, ENC-1028
- **Acceptance:**
  - [ ] The line is neutral.
  - [ ] The time is set.
  - [ ] The test exists.
  - [ ] Locked behaviour is set.
  - [ ] Reminders can be off.
  - [ ] The routine limit is stated.
- **Test plan:** a notice test, a text test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` reminders exist (`packages/core/src/reminders/schedule.ts:214`); the entry adds a fixed line that never names the journal.
- **Arabic and RTL:** The line is Arabic.

### ENC-1305 Safety

- **Parent / sub-features:** parent ENC-1300
- **What it does:** If an entry matches no automated check, the vault does not scan entries, and the app offers help links in settings.
- **Rules and edge cases:**
  - 1. No model reads entries.
  - 2. Help links are in settings and open outside.
  - 3. A test asserts that no entry text is analysed.
  - 4. The links are listed by region where known.
  - 5. A person can hide the links.
  - 6. The limits say that the app cannot notice distress.
- **Data:** none.
- **API and events:** none.
- **UI:** The help page.
- **Repo placement:** `packages/core/src/vault/wellness.ts` (new).
- **Dependencies:** ENC-1300
- **Acceptance:**
  - [ ] No model reads entries.
  - [ ] Links are in settings.
  - [ ] The test exists.
  - [ ] Links are regional.
  - [ ] Links can be hidden.
  - [ ] The notice limit is stated.
- **Test plan:** a scan test, a link test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no help links in settings for this area.
- **Arabic and RTL:** Links are Arabic and regional.

### ENC-1306 Leaving the app

- **Parent / sub-features:** parent ENC-1300
- **What it does:** A person can export their journal in an encrypted file or in plain text after a confirm, and can erase it by key.
- **Rules and edge cases:**
  - 1. An encrypted export keeps the structure.
  - 2. A plain export needs the confirm.
  - 3. A test asserts that erase by key makes entries unreadable.
  - 4. Erase asks twice.
  - 5. The trash rules apply (ENC-1204).
  - 6. The limits say that a plain export is a copy.
- **Data:** none.
- **API and events:** journal exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/vault/wellness.ts` (new).
- **Dependencies:** ENC-1300, ENC-1204
- **Acceptance:**
  - [ ] Encrypted exports keep structure.
  - [ ] Plain exports need a confirm.
  - [ ] The erase test exists.
  - [ ] Erase asks twice.
  - [ ] Trash rules apply.
  - [ ] The copy limit is stated.
- **Test plan:** an export test, an erase test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` vault export exists (`packages/core/src/vault/export.ts:130`) and key-first erasure is a plan nothing runs (`packages/core/src/private-vault/shred.ts:13`, 59, referenced only by `packages/core/tests/vault-shred.test.ts:52`); the entry adds an encrypted journal export.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1307 What this cannot promise

- **Parent / sub-features:** parent ENC-1300
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A journal cannot hide the count of entries by day.
  - 2. A journal cannot notice distress.
  - 3. A journal cannot stop someone nearby reading a chart.
  - 4. A journal cannot take back what a counsellor read.
  - 5. A journal cannot protect a plain export.
  - 6. A journal cannot make a prompt safe for every person.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/wellness.ts` (new).
- **Dependencies:** ENC-1300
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
