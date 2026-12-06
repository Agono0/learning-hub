# 27.90 A secret pasted into another app

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A person copies a secret to use it somewhere. These entries say what the product can do about the paste and what it cannot.

### ENC-890 A paste is one copy the product loses sight of

- **Parent / sub-features:** children ENC-891 (copy), ENC-895 (traces), ENC-899 (limits)
- **What it does:** The product allows copying a secret, tells the person that the paste is out of its hands, and offers the copy action with a stated lifetime.
- **Rules and edge cases:**
  - 1. The copy action copies the secret alone, with no label or item name, so a paste does not carry context.
  - 2. The product tells the person once per session that a paste leaves the vault's control.
  - 3. The clipboard is cleared by the product after sixty seconds where the platform allows a write to the clipboard from a background page, which is our number.
  - 4. A test asserts that the copy carries only the secret.
  - 5. The clear is attempted and its failure is not reported as success, and the help says the clipboard may keep the value.
  - 6. The copy is recorded as an event with the item and the time and not the value (ENC-700).
  - 7. The limits say that another app can read the clipboard while it holds the secret, and the clear narrows the window.
- **Data:** the copy event.
- **API and events:** the secret copied event.
- **UI:** The copy action and the one line.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-700, ENC-510, ENC-891.
- **Acceptance:**
  - [ ] The secret alone is copied.
  - [ ] The line appears once per session.
  - [ ] A sixty second clear is attempted.
  - [ ] The payload test exists.
  - [ ] Failure is not reported as success.
  - [ ] The event holds no value.
  - [ ] The clipboard reader limit is stated.
- **Test plan:** a payload test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a secret clipboard exists and the old line denied it: `SecretClipboard` (`packages/core/src/private-vault/clipboard.ts:37`) with `CLIPBOARD_CLEAR_MS = 30_000` (17), `ClearOutcome = 'cleared' | 'changed' | 'unreadable' | 'failed'` (21), `ClipboardEnv` (23) and `CopyResult` (34), plus `planCopy` (`packages/core/src/platform-input/clipboard.ts:18`) and `marksSensitive` (24) for `'recovery-code' | 'pairing-code' | 'ordinary'`. The previous line said `packages/core/src/vault/` has no clipboard module; the module is in `private-vault/` and it clears after thirty seconds.
- **Arabic and RTL:** The line is Arabic.

### ENC-891 A copy that the platform will not let the product clear

- **Parent / sub-features:** parent ENC-890
- **What it does:** Where the platform refuses a clipboard write from the page, the product says so and offers a reveal and type path instead.
- **Rules and edge cases:**
  - 1. A failed clear is detected and reported once, in plain words.
  - 2. The report names the reveal and type path, which needs no clipboard.
  - 3. The person can turn off copying entirely, and the setting is per device (ENC-881).
  - 4. A test asserts that a failed clear produces the report.
  - 5. The product does not retry the clear in a loop, since a loop on a clipboard is a permission fight.
  - 6. The report appears in the item and not as a notice, so it is seen at the moment.
  - 7. The limits say that a platform can refuse every clear, and the reveal path is the answer.
- **Data:** none new.
- **API and events:** none.
- **UI:** The report.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-881, ENC-700.
- **Acceptance:**
  - [ ] A failed clear is reported once.
  - [ ] The reveal path is named.
  - [ ] Copying can be turned off.
  - [ ] The report test exists.
  - [ ] No retry loop.
  - [ ] It appears in the item.
  - [ ] The refusal limit is stated.
- **Test plan:** a failure test, a setting test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the refusal to clear is modelled: `ClearOutcome` includes `'changed'`, `'unreadable'` and `'failed'` (`packages/core/src/private-vault/clipboard.ts:21`), and `deniedClipboardFallback` (`packages/core/src/platform-input/clipboard.ts:31`) names `'selection-prompt'` and `'manual-paste'` when the platform denies access.
- **Arabic and RTL:** The report is Arabic.

### ENC-892 A paste into a chat app

- **Parent / sub-features:** parent ENC-890
- **What it does:** The help warns about a paste into a chat app, where the secret becomes a message the vault cannot delete, and it names the better path.
- **Rules and edge cases:**
  - 1. The warning appears in the item's help and not as a blocking prompt, since the product cannot see the destination.
  - 2. The better path is a share from the vault where the other person also has the vault (ENC-680).
  - 3. The warning says that a chat message may be kept by the other side and by the app.
  - 4. A test asserts that the help mentions a chat app and a message that cannot be deleted.
  - 5. The product does not detect a paste destination, and the help says so.
  - 6. The warning is one paragraph, since a wall of text is not read.
  - 7. The limits say that a pasted secret in a chat is out of the product's reach entirely.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help paragraph.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-680, ENC-700.
- **Acceptance:**
  - [ ] The warning is in the help.
  - [ ] The share path is named.
  - [ ] The retention point is made.
  - [ ] The help test exists.
  - [ ] No destination detection.
  - [ ] One paragraph.
  - [ ] The chat limit is stated.
- **Test plan:** a help test, a copy review, a render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/paste-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no paste target is named or tracked. `planCopy` (`packages/core/src/platform-input/clipboard.ts:18`) plans one write and `CLIPBOARD_TRUNCATE_BYTES` (12) bounds its size; nothing follows where the text goes.
- **Arabic and RTL:** The paragraph is Arabic.

### ENC-893 A paste into a terminal

- **Parent / sub-features:** parent ENC-890
- **What it does:** The product says that a shell can record a paste in its history, and it offers a path that types the secret into a prompt without echo where the platform allows.
- **Rules and edge cases:**
  - 1. The help says that a shell's history file can hold a pasted secret.
  - 2. The reveal path lets a person read and type the secret, which keeps it out of a history file.
  - 3. The product does not offer to run a command with a secret, since that would need the secret in its own process arguments.
  - 4. A test asserts that the product has no action that puts a secret into a command line.
  - 5. The help names the shell's own setting to ignore a leading space, where the shell has one.
  - 6. The copy action still works, since a person may have no other path.
  - 7. The limits say that a shell history is outside the product's reach, and the help is the whole mitigation.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help section.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-891, ENC-700.
- **Acceptance:**
  - [ ] The history point is made.
  - [ ] The reveal path is named.
  - [ ] No command action exists.
  - [ ] The no command test exists.
  - [ ] The shell setting is named.
  - [ ] Copy still works.
  - [ ] The history limit is stated.
- **Test plan:** a help test, an action scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/paste-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no per-app record, since no target is known.
- **Arabic and RTL:** The help section is Arabic.

### ENC-894 A paste that the product can see

- **Parent / sub-features:** parent ENC-890
- **What it does:** When the vault's own editor is the destination, a paste inside the vault is not a copy out, and the product treats it as an edit.
- **Rules and edge cases:**
  - 1. A paste into a vault field stays inside the vault and is recorded as an edit.
  - 2. The paste is not recorded as a copy event, since nothing left.
  - 3. The edit is checked against the item's field rules, so a paste cannot bypass a length or format check (ENC-530).
  - 4. A test asserts that an inside paste records no copy event.
  - 5. The item's version changes, so a conflict check sees it (ENC-873).
  - 6. A paste of a whole item into another item's field is allowed and is a normal edit.
  - 7. The limits say that the product can tell inside from outside only for its own fields, and a paste into another app is invisible.
- **Data:** none new.
- **API and events:** none.
- **UI:** The editor.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-530, ENC-873.
- **Acceptance:**
  - [ ] An inside paste is an edit.
  - [ ] No copy event is recorded.
  - [ ] Field rules apply.
  - [ ] The no event test exists.
  - [ ] The version changes.
  - [ ] Item to item pastes are allowed.
  - [ ] The inside only limit is stated.
- **Test plan:** an edit test, an event test, a rules test.
- **Sources:** our design.
- **Baseline:** `[~]` the access log records vault actions: `ACCESS_LOG_KEY = 'lh.private-vault.access-log.v1'` (`packages/core/src/private-vault/clipboard.ts:19`) is written by the clipboard module, so a copy can be recorded. Nothing records a paste into another app.
- **Arabic and RTL:** The editor is Arabic.

### ENC-895 What a paste leaves in the browser

- **Parent / sub-features:** parent ENC-890
- **What it does:** The product keeps no paste history, and the help says what the browser and the platform may keep.
- **Rules and edge cases:**
  - 1. The product has no paste history and no recent copies list.
  - 2. The help names the platform's clipboard history where the platform has one, which is outside the product.
  - 3. The product does not write a secret to the browser's storage, per the storage rule (ENC-884).
  - 4. A test asserts that no product storage holds a copied secret.
  - 5. The copy event holds the item and the time and no value.
  - 6. A person can clear the product's own logs from the device, which removes the copy events (ENC-885).
  - 7. The limits say that a platform clipboard history can keep a secret for days, and the product cannot reach it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help section.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-884, ENC-885.
- **Acceptance:**
  - [ ] No paste history exists.
  - [ ] The platform history is named.
  - [ ] No secret is in storage.
  - [ ] The storage test exists.
  - [ ] The event holds no value.
  - [ ] Logs can be cleared.
  - [ ] The platform history limit is stated.
- **Test plan:** a storage scan test, a help test, a clear test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/paste-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no expiry on what another app already holds. `CLIPBOARD_CLEAR_MS = 30_000` (`packages/core/src/private-vault/clipboard.ts:17`) expires the clipboard, not a copy.
- **Arabic and RTL:** The help section is Arabic.

### ENC-896 A copy on a shared device

- **Parent / sub-features:** parent ENC-890; children ENC-880
- **What it does:** On a shared device the copy action is refused, and the person can still read the secret on screen.
- **Rules and edge cases:**
  - 1. The refusal comes from the shared device setting (ENC-881).
  - 2. The refusal names the setting, so a person knows why and how to change it.
  - 3. The reveal action works, so the secret is reachable.
  - 4. A test asserts that the copy action is refused with the setting on.
  - 5. Turning the setting off needs the vault key, since it is a security setting.
  - 6. The refusal is shown once per item open and not on every attempt, so it does not nag.
  - 7. The limits say that a person who turns the setting off takes the risk on that device.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-881, ENC-880.
- **Acceptance:**
  - [ ] Copy is refused.
  - [ ] The setting is named.
  - [ ] Reveal works.
  - [ ] The refusal test exists.
  - [ ] Changing the setting needs the key.
  - [ ] The refusal does not nag.
  - [ ] The risk limit is stated.
- **Test plan:** a refusal test, a reveal test, a setting test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/paste-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no warning screen about pasting into another app. The nearest piece is `marksSensitive` (`packages/core/src/platform-input/clipboard.ts:24`), which marks the copy as sensitive.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-897 A copy of a whole item

- **Parent / sub-features:** parent ENC-890
- **What it does:** Copying a whole item copies its readable fields as text, and the product says that the result is a plain text copy outside the vault.
- **Rules and edge cases:**
  - 1. The copy includes the field names and values as plain lines, and no ids or metadata.
  - 2. The product says once that the copy is plain text and unprotected.
  - 3. A hidden field is not included, per the field visibility rule (ENC-540).
  - 4. A test asserts that a hidden field is not in the copy.
  - 5. The item's attachments are not copied, since a copy is text.
  - 6. The copy event records the item and not each field.
  - 7. The limits say that a plain text copy of an item is a full disclosure of its fields, and the help says so.
- **Data:** none new.
- **API and events:** the item copied event.
- **UI:** The copy item action.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-540, ENC-700.
- **Acceptance:**
  - [ ] Field names and values only.
  - [ ] The plain text line appears.
  - [ ] Hidden fields are excluded.
  - [ ] The hidden field test exists.
  - [ ] Attachments are not copied.
  - [ ] One event per item.
  - [ ] The full disclosure limit is stated.
- **Test plan:** a copy test, a hidden field test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/paste-out.ts`, `packages/core/src/private-vault/script-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no undo for a paste, because nothing tracks the target.
- **Arabic and RTL:** The action and the line are Arabic.

### ENC-898 A copy that fails

- **Parent / sub-features:** parent ENC-890
- **What it does:** A copy that the platform refuses shows a stated line and leaves the reveal path, and it is not retried silently.
- **Rules and edge cases:**
  - 1. The failure line is shown in the item and names the reveal path.
  - 2. The product does not retry the copy, since a retry on a refused clipboard is a permission fight.
  - 3. The copy event is recorded as failed, so the record does not claim a copy happened.
  - 4. A test asserts that a failed copy records a failed event.
  - 5. The line appears once per attempt and not as a notice.
  - 6. A failure on a shared device shows the shared setting line instead, since that is the real cause.
  - 7. The limits say that a copy can fail for a platform reason the product cannot fix, and the reveal path always works.
- **Data:** the failed copy event.
- **API and events:** none.
- **UI:** The failure line.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-891, ENC-896.
- **Acceptance:**
  - [ ] The line names the reveal path.
  - [ ] No silent retry.
  - [ ] The failure is recorded.
  - [ ] The failed event test exists.
  - [ ] One line per attempt.
  - [ ] The shared device cause wins.
  - [ ] The platform failure limit is stated.
- **Test plan:** a failure test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/paste-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no case of a paste into a form that keeps history. The nearest piece is `SecretClipboard` (`packages/core/src/private-vault/clipboard.ts:37`), which owns the copy.
- **Arabic and RTL:** The line is Arabic.

### ENC-899 What a copy cannot promise

- **Parent / sub-features:** parent ENC-890
- **What it does:** The limits are stated, because a copy feels like the vault handing over one secret safely.
- **Rules and edge cases:**
  - 1. It cannot stop another app from reading the clipboard while the secret is there.
  - 2. It cannot clear a platform clipboard history or a synced clipboard between devices.
  - 3. It cannot reach a paste that lands in a chat, a shell history, or a document.
  - 4. It cannot detect where a paste goes.
  - 5. It cannot promise that the clear succeeded, and a failure is reported instead.
  - 6. It cannot keep a plain text item copy protected, since the copy is plain text by definition.
  - 7. Nothing here weakens a permission check, and a conflict between convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the copy help.
- **Repo placement:** `packages/core/src/vault/clipboard.ts` (new).
- **Dependencies:** ENC-890, ENC-895, ENC-897.
- **Acceptance:**
  - [ ] The clipboard reader limit is stated.
  - [ ] The history limit is stated.
  - [ ] The destination limit is stated.
  - [ ] The detection limit is stated.
  - [ ] The clear limit is stated.
  - [ ] The plain text limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for a paste. The nearest bounds are `CLIPBOARD_CLEAR_MS` (`packages/core/src/private-vault/clipboard.ts:17`) and `CLIPBOARD_TRUNCATE_BYTES` (`packages/core/src/platform-input/clipboard.ts:12`).
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
