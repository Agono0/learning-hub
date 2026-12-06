# 27.134 Checklists that hold a secret

**Baseline recheck, 2026-12-05, main 02520e002e:** 3 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reminders/schedule.ts` exists and the import graph reaches it; `packages/core/tests/reminder-schedule.test.ts` imports it; not driven in a browser.

A checklist such as steps with codes holds secrets in rows. These entries say how rows are protected and checked off.

### ENC-1268 Each row is its own field

- **Parent / sub-features:** children ENC-1269, ENC-1270, ENC-1271, ENC-1275
- **What it does:** A checklist in the vault stores each row as a separate encrypted field with its own nonce and its own mask option.
- **Rules and edge cases:**
  - 1. A row holds text, a checked flag, and an optional secret mark.
  - 2. The checked flag is inside the ciphertext.
  - 3. A test asserts that the server cannot read a flag.
  - 4. A secret row shows dots until revealed.
  - 5. Row order is part of the item.
  - 6. A list over 500 rows is refused, our number.
  - 7. The limits say that the row count is visible.
- **Data:** a list of encrypted rows.
- **API and events:** row changed event.
- **UI:** The list view.
- **Repo placement:** `packages/core/src/vault/checklists.ts` (new).
- **Dependencies:** ENC-560, ENC-1269, ENC-1270, ENC-1271, ENC-1275
- **Acceptance:**
  - [ ] Rows are separate fields.
  - [ ] The flag is encrypted.
  - [ ] The flag test exists.
  - [ ] Secret rows are masked.
  - [ ] Order is stored.
  - [ ] The cap is 500.
  - [ ] The count limit is stated.
- **Test plan:** a row test, a flag test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` defines `DEFAULT_PBKDF2_ITERATIONS = 210_000` (line 19) and AES-256-GCM (lines 13, 27, 40), and nothing else here exists. Checklist rows exist for tasks, in the clear: `packages/core/src/tasks/subtasks.ts` (checklist progress at 58) and `packages/core/src/tasks/markdown.ts:262`, which renders tasks as a markdown checklist. That covers rows with a done state; the entry adds an encrypted field per row with its own nonce and its own mask. `packages/core/src/vault/checklists.ts` is absent.
- **Arabic and RTL:** Rows follow text direction and the checkbox is on the start side.

### ENC-1269 Checking off

- **Parent / sub-features:** parent ENC-1268
- **What it does:** A check marks the row with a time and a device, and an uncheck keeps no trace except the item's history.
- **Rules and edge cases:**
  - 1. A check writes the new state.
  - 2. The time is rounded to the minute.
  - 3. A test asserts that no check time is exact to the second.
  - 4. An uncheck is an edit in the version list.
  - 5. Two devices that check at once merge by keeping the checked state.
  - 6. The limits say that history shows what was checked.
- **Data:** a state and time.
- **API and events:** row checked event.
- **UI:** The checkbox.
- **Repo placement:** `packages/core/src/vault/checklists.ts` (new).
- **Dependencies:** ENC-1268
- **Acceptance:**
  - [ ] A check writes state.
  - [ ] Time is rounded.
  - [ ] The test exists.
  - [ ] Uncheck is a version.
  - [ ] Merges keep the checked state.
  - [ ] The history limit is stated.
- **Test plan:** a check test, a merge test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` check-off exists for tasks: `packages/core/src/tasks/subtasks.ts:58` counts done over total. The entry adds a time and a device on the check, and no trace on an uncheck.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1270 A checklist used by several people

- **Parent / sub-features:** parent ENC-1268
- **What it does:** A shared checklist wraps its key to each member and shows who checked a row only if the item allows.
- **Rules and edge cases:**
  - 1. Names on checks are optional.
  - 2. With names hidden members see a check and no name.
  - 3. A test asserts that a hidden name is not in the payload.
  - 4. The owner always sees who checked.
  - 5. A removed member's checks stay with their name as of removal.
  - 6. The limits say that the owner can see names.
- **Data:** an author per check.
- **API and events:** name setting changed event.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/vault/checklists.ts` (new).
- **Dependencies:** ENC-1268, ENC-1269
- **Acceptance:**
  - [ ] Names are optional.
  - [ ] Hidden names stay hidden.
  - [ ] The test exists.
  - [ ] The owner sees all.
  - [ ] Removed names stay.
  - [ ] The owner limit is stated.
- **Test plan:** a name test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/checklist.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no shared checklist and no shared vault to hold one.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1271 Templates for steps

- **Parent / sub-features:** parent ENC-1268
- **What it does:** A checklist template holds step text without secrets and fills secret fields at use.
- **Rules and edge cases:**
  - 1. A template is a normal item.
  - 2. A use copies the steps into a vault item.
  - 3. A test asserts that a template holds no secret rows.
  - 4. A step marked secret asks for a value at use.
  - 5. A template can be shared without vault rights.
  - 6. The limits say that a template can show what the secrets are for.
- **Data:** a template item.
- **API and events:** template used event.
- **UI:** The use dialog.
- **Repo placement:** `packages/core/src/vault/checklists.ts` (new).
- **Dependencies:** ENC-1268
- **Acceptance:**
  - [ ] Templates are normal items.
  - [ ] A use copies steps.
  - [ ] The test exists.
  - [ ] Secret steps ask for values.
  - [ ] Templates can be shared.
  - [ ] The purpose limit is stated.
- **Test plan:** a template test, a use test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/checklist.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no checklist template, and nothing fills a secret field at use.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1272 Due dates

- **Parent / sub-features:** parent ENC-1268
- **What it does:** A row can have a due date, and a reminder shows fixed text and no row text.
- **Rules and edge cases:**
  - 1. A due date is inside the ciphertext.
  - 2. A reminder is made on the device.
  - 3. A test asserts that no due date reaches the server in plain form.
  - 4. A reminder uses a fixed line.
  - 5. A locked vault shows no reminders for the item.
  - 6. The limits say that a reminder shows that something is due.
- **Data:** an encrypted date.
- **API and events:** reminder set event.
- **UI:** The date field.
- **Repo placement:** `packages/core/src/vault/checklists.ts` (new).
- **Dependencies:** ENC-1268, ENC-1028
- **Acceptance:**
  - [ ] Dates are encrypted.
  - [ ] Reminders are local.
  - [ ] The test exists.
  - [ ] The line is fixed.
  - [ ] Locked vaults show none.
  - [ ] The due limit is stated.
- **Test plan:** a date test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` due dates and reminders exist for tasks: `dueAt` (`packages/core/src/reminders/schedule.ts:214`) with the due filter at 242. The entry adds a reminder whose text is fixed and never shows a row's text.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1273 Progress counts

- **Parent / sub-features:** parent ENC-1268
- **What it does:** The item shows a count such as 3 of 8 done and the count is computed after unlock.
- **Rules and edge cases:**
  - 1. A count is computed on the device.
  - 2. A locked item shows no count.
  - 3. A test asserts that a locked item has no count in any payload.
  - 4. A count is not stored.
  - 5. A shared item shows the same count to members.
  - 6. The limits say that a count shows progress to a watcher.
- **Data:** none.
- **API and events:** none.
- **UI:** The progress bar.
- **Repo placement:** `packages/core/src/vault/checklists.ts` (new).
- **Dependencies:** ENC-1268
- **Acceptance:**
  - [ ] Counts are computed on device.
  - [ ] Locked items show none.
  - [ ] The test exists.
  - [ ] Counts are not stored.
  - [ ] Members see the same count.
  - [ ] The watcher limit is stated.
- **Test plan:** a count test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` progress counting exists for tasks: `packages/core/src/tasks/subtasks.ts:58` returns done over total and the task surface renders it. The entry adds a count computed only after unlock.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1274 Exporting a checklist

- **Parent / sub-features:** parent ENC-1268
- **What it does:** An export of a checklist leaves secret rows empty unless the person includes them.
- **Rules and edge cases:**
  - 1. The default export drops secret values.
  - 2. A person can include them after a confirm.
  - 3. A test asserts that the default export has no secret value.
  - 4. The export shows the rows' text and flags.
  - 5. An encrypted export keeps everything inside.
  - 6. The limits say that an exported file has no key.
- **Data:** none.
- **API and events:** checklist exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/vault/checklists.ts` (new).
- **Dependencies:** ENC-1268
- **Acceptance:**
  - [ ] Secret values drop by default.
  - [ ] Include needs a confirm.
  - [ ] The test exists.
  - [ ] Text and flags export.
  - [ ] Encrypted exports keep all.
  - [ ] The key limit is stated.
- **Test plan:** an export test, a confirm test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/checklist.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no checklist export. Vault export exists (`packages/core/src/vault/export.ts:130`) and has no rows to leave empty.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1275 What this cannot promise

- **Parent / sub-features:** parent ENC-1268
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A checklist cannot hide its row count.
  - 2. A checklist cannot hide that something is due.
  - 3. A checklist cannot hide progress from a watcher.
  - 4. A checklist cannot hide names from the owner.
  - 5. A checklist cannot protect an exported file.
  - 6. A checklist cannot hide what secrets are for in a template.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/checklists.ts` (new).
- **Dependencies:** ENC-1268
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
