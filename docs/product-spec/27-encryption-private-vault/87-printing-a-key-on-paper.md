# 27.87 Printing a key on paper

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/device-discovery/pairing-code.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

Paper is sometimes the only backup left. These entries say what printing produces and what it leaves behind.

### ENC-860 Printing makes a sheet with a readable key

- **Parent / sub-features:** children ENC-861 (sheet), ENC-865 (traces), ENC-869 (limits)
- **What it does:** The print action produces a sheet with the recovery key in groups, a label, and a line saying what it opens.
- **Rules and edge cases:**
  - 1. The sheet shows the key in groups of four (ENC-671), the workspace or vault name, and the date it was printed.
  - 2. It carries one line saying the sheet opens the vault and nothing else, so a finder knows what it is.
  - 3. The sheet has no account address, so a found sheet does not name the person.
  - 4. A test asserts that the sheet contains no address.
  - 5. The print action offers a second copy, since a single sheet is one loss away from nothing.
  - 6. The sheet is generated in the client and printed through the platform's print dialog.
  - 7. The limits say that a sheet is a full key on paper, and anyone who reads it has the key.
- **Data:** none.
- **API and events:** the key printed event.
- **UI:** The print preview.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-670, ENC-671, ENC-861.
- **Acceptance:**
  - [ ] The key is in groups.
  - [ ] The sheet names the vault and the date.
  - [ ] One line says what it opens.
  - [ ] The no address test exists.
  - [ ] A second copy is offered.
  - [ ] Printing goes through the platform dialog.
  - [ ] The paper limit is stated.
- **Test plan:** a sheet test, an address scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a print pipeline exists and nothing prints a key: `packages/core/src/platform-print/index.ts` re-exports `pipeline`, `layout`, `pdf` and `telemetry` from that directory, and `platform-print` is imported by no file under `apps/web/src` or the rest of `packages/core/src` outside its own barrel. No module renders a key for paper.
- **Arabic and RTL:** The sheet text is Arabic and the key is Latin.

### ENC-861 A sheet that survives a printer

- **Parent / sub-features:** parent ENC-860
- **What it does:** The sheet uses a large, high contrast type and avoids characters that a printer can smear, so a photocopy still reads.
- **Rules and edge cases:**
  - 1. The key is set in a monospaced face at a size large enough to read at arm's length.
  - 2. The alphabet already excludes look alike characters (ENC-671), and the sheet repeats that exclusion in one line.
  - 3. The sheet prints in black on white with no background fill, since a fill can hide a thin stroke.
  - 4. A test asserts that the sheet style has no background fill and no light grey text.
  - 5. The sheet is one page, so a two page print cannot separate the key from its label.
  - 6. A line says to check the sheet by reading the key back once before storing it.
  - 7. The limits say that a printer can still fail on a worn ribbon, and the read back is the check.
- **Data:** none.
- **API and events:** none.
- **UI:** The sheet style.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-671, ENC-670.
- **Acceptance:**
  - [ ] Large monospaced type.
  - [ ] The exclusion line appears.
  - [ ] No fills or grey text.
  - [ ] The style test exists.
  - [ ] It prints one page.
  - [ ] The read back line appears.
  - [ ] The printer limit is stated.
- **Test plan:** a style test, a page count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/printed-sheet.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no sheet is produced, so nothing is checked for surviving a printer. The nearest pieces are the layout and pdf modules under `packages/core/src/platform-print/`.
- **Arabic and RTL:** The sheet text is Arabic.

### ENC-862 A sheet with a code instead of a typed key

- **Parent / sub-features:** parent ENC-860
- **What it does:** The sheet can carry a machine readable code that holds the key, and the product says the code is the key in another form.
- **Rules and edge cases:**
  - 1. The code encodes the key with a checksum, and the vault's scanner validates the checksum before use.
  - 2. The sheet shows both the code and the typed key, so a damaged code is not a loss.
  - 3. The line under the code says that photographing the code is the same as copying the key.
  - 4. A test asserts that a scanned code with a bad checksum is refused.
  - 5. The scanner uses the device camera and never sends the image anywhere.
  - 6. The code is printed at a size the sheet's own instructions state, so a photocopy at 100 percent scans.
  - 7. The limits say that a code can be photographed from across a room with a good lens, and the help says so.
- **Data:** none.
- **API and events:** none.
- **UI:** The code on the sheet.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-670, ENC-861.
- **Acceptance:**
  - [ ] The code carries a checksum.
  - [ ] Both forms are printed.
  - [ ] The photography line appears.
  - [ ] The checksum test exists.
  - [ ] Scanning is local.
  - [ ] The print size is stated.
  - [ ] The long lens limit is stated.
- **Test plan:** a code test, a checksum test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/printed-sheet.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no code is printed in place of a key. `RECOVERY_GROUPS` (`packages/core/src/private-vault/recovery-key.ts:13`) groups a key for reading aloud and no module prints it.
- **Arabic and RTL:** The line is Arabic.

### ENC-863 A sheet that someone else finds

- **Parent / sub-features:** parent ENC-860
- **What it does:** A found sheet is useless without the account it belongs to, since the sheet names no address and the key is checked against the account.
- **Rules and edge cases:**
  - 1. The key carries an account tag, and a sheet used against another account is refused (ENC-675).
  - 2. The sheet names the vault and no address, so a finder must guess the account.
  - 3. The refusal message does not confirm that the key is valid elsewhere.
  - 4. A test asserts that a sheet's key against another account is refused with no account named.
  - 5. The sheet's label is a short name the person chose, and the product suggests one that does not identify them.
  - 6. The print screen warns once that the sheet should be stored where a visitor will not find it.
  - 7. The limits say that a finder who knows the account has the key, and the label is the only obscurity.
- **Data:** the vault label.
- **API and events:** none.
- **UI:** The label field and the warning.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-675, ENC-556.
- **Acceptance:**
  - [ ] The account tag is checked.
  - [ ] No address is printed.
  - [ ] The refusal names no account.
  - [ ] The refusal test exists.
  - [ ] The label is a chosen short name.
  - [ ] The storage warning appears once.
  - [ ] The known account limit is stated.
- **Test plan:** an account test, a label test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/printed-sheet.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing is printed, so nothing can be found. The nearest piece is `formatPairingCode` (`packages/core/src/device-discovery/pairing-code.ts:94`), which formats a code for a screen.
- **Arabic and RTL:** The label is Arabic and the key is Latin.

### ENC-864 A sheet that is printed twice

- **Parent / sub-features:** parent ENC-860
- **What it does:** Printing the same key twice is allowed and recorded, and the record counts the sheets so a person knows how many exist.
- **Rules and edge cases:**
  - 1. Each print is recorded with the time and the count of sheets printed for that key.
  - 2. The count is shown on the key's own details, so a person knows how many copies are out there.
  - 3. The record does not say where a sheet is kept, since the product cannot know.
  - 4. A test asserts that a second print increments the count.
  - 5. A count above five shows one line suggesting that some sheets should be destroyed.
  - 6. Destroying a sheet is not recorded, since the product cannot see it, and the help says the count is a lower bound.
  - 7. The limits say that the count is what the product printed and not what still exists.
- **Data:** the print count.
- **API and events:** none.
- **UI:** The count on the key details.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-861, ENC-865.
- **Acceptance:**
  - [ ] Each print is recorded.
  - [ ] The count is shown.
  - [ ] No location is recorded.
  - [ ] The increment test exists.
  - [ ] Above five shows a line.
  - [ ] Destruction is not recorded and the help says so.
  - [ ] The lower bound limit is stated.
- **Test plan:** a count test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/printed-sheet.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no record of how many sheets exist, because no sheet is made.
- **Arabic and RTL:** The count uses Arabic digits.

### ENC-865 What printing leaves on the device

- **Parent / sub-features:** parent ENC-860
- **What it does:** The product does not keep a printed copy, and it clears the print job from its own memory, while the platform's print queue is outside its reach.
- **Rules and edge cases:**
  - 1. The sheet is generated in memory and handed to the platform's print dialog, and no file is written.
  - 2. The rendered sheet is cleared from memory after the dialog opens.
  - 3. The platform's spooler may keep the job, and the help says so in one sentence.
  - 4. A test asserts that no file is written by the print action.
  - 5. The help tells a person to clear the print queue on a shared printer, which is a device action.
  - 6. The product does not offer to save the sheet as a file, since a file is a different risk.
  - 7. The limits say that a network printer can keep a copy, and the product cannot reach it.
- **Data:** none.
- **API and events:** none.
- **UI:** The help sentence.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-861, ENC-556.
- **Acceptance:**
  - [ ] No file is written.
  - [ ] Memory is cleared after the dialog.
  - [ ] The spooler line appears.
  - [ ] The no file test exists.
  - [ ] The queue advice appears.
  - [ ] No save as file option.
  - [ ] The network printer limit is stated.
- **Test plan:** a file scan test, a copy review, a memory test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/printed-sheet.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing is left on the device by a print, since the pipeline is not reached from the app.
- **Arabic and RTL:** The sentence is Arabic.

### ENC-866 A sheet for a workspace recovery key

- **Parent / sub-features:** parent ENC-860; children ENC-791
- **What it does:** A workspace recovery share is printed by its custodian only, and the sheet is marked as one share and not the whole key.
- **Rules and edge cases:**
  - 1. The print action for a custody share is available only inside the custodian's own vault, after an unlock.
  - 2. The sheet says in one line that it is one of two shares and opens nothing alone.
  - 3. The sheet carries no other custodian's name, so a found sheet does not point at a person.
  - 4. A test asserts that the sheet names no other custodian.
  - 5. The workspace admin cannot print a custodian's share, since the share is in the custodian's vault.
  - 6. The print count for a share is recorded on the custodian's own row and not on the workspace's.
  - 7. The limits say that one printed share is useless alone, and that is the point of splitting (ENC-810).
- **Data:** the share print record.
- **API and events:** none.
- **UI:** The share sheet.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-791, ENC-810.
- **Acceptance:**
  - [ ] Printing needs the custodian's unlock.
  - [ ] The sheet says it is one of two.
  - [ ] No other custodian is named.
  - [ ] The no name test exists.
  - [ ] An admin cannot print it.
  - [ ] The count is on the custodian's row.
  - [ ] The useless alone limit is stated.
- **Test plan:** a custodian test, a sheet test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/printed-sheet.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no workspace recovery key is printed. The nearest piece is the per-person recovery key (`packages/core/src/private-vault/recovery-key.ts`).
- **Arabic and RTL:** The line is Arabic.

### ENC-867 A sheet that is damaged

- **Parent / sub-features:** parent ENC-860
- **What it does:** A damaged sheet fails the checksum and says which group is unreadable, so a person can try another sheet or the recovery path.
- **Rules and edge cases:**
  - 1. The typed entry checks the checksum and names the first group that fails, by its position.
  - 2. The person can retype that group without starting again, since a single group is often the problem.
  - 3. Three failed checks on one sheet show one line suggesting another sheet or the other path.
  - 4. A test asserts that a single group error is named by position.
  - 5. The name of the failing group is a position and not its characters, so the message does not echo a wrong key.
  - 6. A sheet that is unreadable beyond repair needs a new print, which needs an unlocked vault.
  - 7. The limits say that a lost vault plus a damaged sheet is a loss, and the second copy is the mitigation.
- **Data:** none.
- **API and events:** none.
- **UI:** The group position message.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-670, ENC-864.
- **Acceptance:**
  - [ ] The checksum names a group position.
  - [ ] A single group can be retyped.
  - [ ] Three failures show a line.
  - [ ] The position test exists.
  - [ ] No characters are echoed.
  - [ ] A new print needs an unlock.
  - [ ] The second copy limit is stated.
- **Test plan:** a checksum test, a retype test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/printed-sheet.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no damaged-sheet case. The nearest piece is `isWellFormedPairingCode` (`packages/core/src/device-discovery/pairing-code.ts:71`), which checks a typed code rather than a printed one.
- **Arabic and RTL:** The message is Arabic.

### ENC-868 A sheet kept in a shared space

- **Parent / sub-features:** parent ENC-860
- **What it does:** The print screen asks where the sheet will be kept and shows one line about the answer, without storing the answer.
- **Rules and edge cases:**
  - 1. The screen offers three answers: a safe, a wallet, and a shared space, and the third shows a warning.
  - 2. The answer is not stored, since it would be a map to the key.
  - 3. The shared space warning says that a drawer or a shared office is not a safe place for a full key.
  - 4. A test asserts that no storage answer is recorded.
  - 5. The answer does not block the print, since the person decides.
  - 6. The same question appears for a second copy, so a person thinks about both.
  - 7. The limits say that the product cannot verify where a sheet went, and the question is a nudge.
- **Data:** none.
- **API and events:** none.
- **UI:** The three answers and the warning.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-863, ENC-864.
- **Acceptance:**
  - [ ] Three answers are offered.
  - [ ] The answer is not stored.
  - [ ] The shared space warning appears.
  - [ ] The no record test exists.
  - [ ] It does not block.
  - [ ] The question repeats for a second copy.
  - [ ] The nudge limit is stated.
- **Test plan:** a question test, a record scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/printed-sheet.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no sheet to keep in a shared space.
- **Arabic and RTL:** The answers are Arabic.

### ENC-869 What a printed sheet cannot promise

- **Parent / sub-features:** parent ENC-860
- **What it does:** The limits are stated, because paper feels safer than a screen.
- **Rules and edge cases:**
  - 1. It cannot keep a person from photographing or copying the sheet.
  - 2. It cannot clear a printer's spooler or a network printer's memory.
  - 3. It cannot tell how many copies still exist, only how many were printed.
  - 4. It cannot open anything without the account it belongs to.
  - 5. It cannot survive a fire, a flood, or a shredder, and the second copy in another place is the mitigation.
  - 6. It cannot be used unattended by a script, since a person must type or scan it.
  - 7. Nothing here weakens a permission check, and a conflict between an easier backup and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the print help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-860, ENC-865, ENC-867.
- **Acceptance:**
  - [ ] The copying limit is stated.
  - [ ] The spooler limit is stated.
  - [ ] The copy count limit is stated.
  - [ ] The account limit is stated.
  - [ ] The physical loss limit is stated.
  - [ ] The unattended limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for a printed sheet.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
