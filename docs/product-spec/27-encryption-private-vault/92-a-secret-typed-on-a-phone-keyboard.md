# 27.92 A secret typed on a phone keyboard

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A phone keyboard learns. These entries say what the vault does about a keyboard that suggests, autocorrects, and remembers.

### ENC-910 Secret fields refuse suggestions

- **Parent / sub-features:** children ENC-911 (fields), ENC-915 (keyboard), ENC-919 (limits)
- **What it does:** A secret field turns off autocorrect, autocapitalization, and spell check, and it is marked so the keyboard treats it as a password.
- **Rules and edge cases:**
  - 1. The field carries the platform's password marking, which is what makes a keyboard stop suggesting.
  - 2. The field also turns off autocapitalization and spell check explicitly, since a marking alone is not always honored.
  - 3. A test asserts that a secret field has all three settings.
  - 4. A secret field never shows a suggestion strip above the keyboard where the platform lets the app suppress it.
  - 5. A search field is not a secret field, so typing in search still suggests (ENC-700).
  - 6. The marking is applied by the item's own field type and not by the page, so a new field type inherits it.
  - 7. The limits say that a third party keyboard can ignore every setting, and the product cannot detect which keyboard is in use.
- **Data:** none.
- **API and events:** none.
- **UI:** The secret field.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-700, ENC-510, ENC-911.
- **Acceptance:**
  - [ ] The password marking is set.
  - [ ] Autocorrect and capitalization are off.
  - [ ] The settings test exists.
  - [ ] The suggestion strip is suppressed.
  - [ ] Search is not affected.
  - [ ] The field type applies the marking.
  - [ ] The keyboard limit is stated.
- **Test plan:** a field settings test, a search test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the input type for a secret field exists: `FieldInputType = 'digits' | 'email' | 'text' | 'password' | 'search'` and `inputTypeFor` (`packages/core/src/platform-input/ime.ts:12`, 14), with `CompositionInterruption` (36), `CompositionOutcome` (38) and `compositionOutcome` (40). The previous line said there is no mobile input module; it is `packages/core/src/platform-input/ime.ts`.
- **Arabic and RTL:** The field label is Arabic.

### ENC-911 A keyboard that keeps a personal dictionary

- **Parent / sub-features:** parent ENC-910
- **What it does:** The product cannot clear a keyboard's dictionary, and the help says so and offers the reveal path where a person can read instead of type.
- **Rules and edge cases:**
  - 1. The help names the keyboard's own dictionary as a place a typed word can be remembered.
  - 2. The reveal path lets a person read a stored secret instead of typing it, which keeps it out of a dictionary (ENC-700).
  - 3. The product does not attempt to clear a dictionary, since it has no access.
  - 4. A test asserts that the help mentions a keyboard dictionary.
  - 5. The help suggests a keyboard without a cloud sync for a person who types secrets often.
  - 6. The product does not detect the keyboard, per the limit rule (ENC-910).
  - 7. The limits say that a dictionary entry is out of reach, and the reveal path is the mitigation.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help section.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-700, ENC-910.
- **Acceptance:**
  - [ ] The dictionary is named.
  - [ ] The reveal path is offered.
  - [ ] No clear is attempted.
  - [ ] The help test exists.
  - [ ] A local keyboard is suggested.
  - [ ] No detection claim.
  - [ ] The dictionary limit is stated.
- **Test plan:** a help test, a copy review, a render test.
- **Sources:** our design.
- **Baseline:** `[~]` the interruption cases are modelled: `compositionOutcome` (`packages/core/src/platform-input/ime.ts:40`) answers `'resume'`, `'lose-in-flight-only'` or `'platform-commit-or-cancel'` for a background, crash or IME switch. A personal dictionary is not among them.
- **Arabic and RTL:** The help section is Arabic.

### ENC-912 A paste into a phone field

- **Parent / sub-features:** parent ENC-910; children ENC-890
- **What it does:** A secret can be pasted into a phone field, and the product treats it as a copy out, per the clipboard rule (ENC-890).
- **Rules and edge cases:**
  - 1. The paste is allowed, since a long secret is impractical to type.
  - 2. The paste does not create a copy event, since nothing left the vault; the copy that filled the clipboard did (ENC-894).
  - 3. The field rules still apply, so a pasted value is checked for length and format (ENC-530).
  - 4. A test asserts that a paste into a field applies the field rules.
  - 5. The phone's clipboard history may keep the pasted value, per the platform rule (ENC-895).
  - 6. A person can clear the phone's clipboard from the product's own copy report where the platform allows it (ENC-891).
  - 7. The limits say that a phone clipboard is often shared with other apps, and the help says so.
- **Data:** none new.
- **API and events:** none.
- **UI:** The field.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-890, ENC-894.
- **Acceptance:**
  - [ ] Paste is allowed.
  - [ ] No duplicate copy event.
  - [ ] Field rules apply.
  - [ ] The paste rules test exists.
  - [ ] The platform history is named.
  - [ ] A clear is offered where possible.
  - [ ] The shared clipboard limit is stated.
- **Test plan:** a paste test, a rules test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/phone-keyboard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no paste path into a phone field beyond the clipboard module. The nearest piece is `planCopy` (`packages/core/src/platform-input/clipboard.ts:18`).
- **Arabic and RTL:** The field is Arabic.

### ENC-913 A phone screen that is watched

- **Parent / sub-features:** parent ENC-910
- **What it does:** The product blocks screen capture of a revealed secret where the platform allows it, and it says where it cannot.
- **Rules and edge cases:**
  - 1. On a platform that offers a capture block flag, the app sets it while a secret is revealed.
  - 2. The flag is cleared when the reveal closes, so ordinary screens still capture.
  - 3. A test asserts that the flag is set only while a secret is revealed.
  - 4. On a platform without the flag, the help says that a screenshot can capture a revealed secret.
  - 5. The product does not detect a screenshot, since a detection claim it cannot keep is worse than none.
  - 6. The reveal closes after the stated time, which shortens the window (ENC-700).
  - 7. The limits say that a camera pointed at the screen is out of reach, and the flag covers the platform's own capture only.
- **Data:** none new.
- **API and events:** none.
- **UI:** The reveal state.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-700, ENC-910.
- **Acceptance:**
  - [ ] The flag is set during a reveal.
  - [ ] It is cleared after.
  - [ ] The flag test exists.
  - [ ] The no flag platform is described.
  - [ ] No screenshot detection.
  - [ ] The reveal time is stated.
  - [ ] The camera limit is stated.
- **Test plan:** a flag test, a copy review, a reveal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/phone-keyboard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no suggestion suppression beyond the input type. `inputTypeFor` (`packages/core/src/platform-input/ime.ts:14`) picks a field type and cannot stop a dictionary.
- **Arabic and RTL:** The help is Arabic.

### ENC-914 A phone that suggests a secret as a saved password

- **Parent / sub-features:** parent ENC-910
- **What it does:** The product marks its secret fields so the platform's password manager offers no save, and the help says the manager may still offer.
- **Rules and edge cases:**
  - 1. The field marking is the platform's own signal against a save prompt (ENC-910).
  - 2. The product does not offer to save a secret into the platform's manager, since that is a copy outside the vault.
  - 3. A test asserts that the product has no action that hands a secret to the platform manager.
  - 4. Where the manager still prompts, the help says to decline.
  - 5. The product's own autofill suggestion appears only inside the vault, per the autofill rule (ENC-720).
  - 6. A person who wants a saved login elsewhere uses the vault's own share or export, with its limits (ENC-680).
  - 7. The limits say that a platform manager can capture a typed secret regardless, and the product cannot stop it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help line.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-720, ENC-680.
- **Acceptance:**
  - [ ] The marking is used.
  - [ ] No handoff action exists.
  - [ ] The no handoff test exists.
  - [ ] The decline advice appears.
  - [ ] Autofill is vault only.
  - [ ] The export path is named.
  - [ ] The manager capture limit is stated.
- **Test plan:** an action scan test, a help test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/phone-keyboard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no record of what a keyboard learned. The nearest piece is `keyboardMayCoverFocusedField` (`packages/core/src/platform-input/ime.ts:52`), which answers about layout and not about learning.
- **Arabic and RTL:** The help line is Arabic.

### ENC-915 A phone keyboard with a cloud sync

- **Parent / sub-features:** parent ENC-910
- **What it does:** The help names cloud synced keyboards as the case where a typed word can leave the device, and it says what the product does instead.
- **Rules and edge cases:**
  - 1. The help names a cloud synced keyboard as the risk and does not name a vendor.
  - 2. The product's answer is the reveal path and the copy path, which need no typing of the secret (ENC-700).
  - 3. The help says that a keyboard's sync setting is the person's to change.
  - 4. A test asserts that the help mentions a cloud synced keyboard.
  - 5. The product does not block a keyboard, since blocking a keyboard is an operating system setting.
  - 6. The item's help links to the same paragraph, so a person reads it once in context.
  - 7. The limits say that a synced keyboard can carry a typed secret to another device, and the product cannot see it happen.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help paragraph.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-700, ENC-911.
- **Acceptance:**
  - [ ] The risk is named without a vendor.
  - [ ] Two paths that avoid typing are named.
  - [ ] The setting is the person's.
  - [ ] The help test exists.
  - [ ] No keyboard blocking.
  - [ ] The paragraph is linked.
  - [ ] The cross device limit is stated.
- **Test plan:** a help test, a copy review, a render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/phone-keyboard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no case of a keyboard that keeps a personal dictionary, as a modelled case.
- **Arabic and RTL:** The paragraph is Arabic.

### ENC-916 A phone field that a person wants to see while typing

- **Parent / sub-features:** parent ENC-910
- **What it does:** A secret field can be revealed while typing, and the reveal is per field and ends when the field loses focus.
- **Rules and edge cases:**
  - 1. The reveal is a press and hold, so a stray tap does not expose a secret.
  - 2. The reveal ends on focus loss or after the stated time, whichever comes first (ENC-700).
  - 3. A test asserts that the reveal ends on focus loss.
  - 4. The reveal does not change the field's value or its validation.
  - 5. The reveal state is not stored, so a reopened item starts masked.
  - 6. On a shared device the reveal is allowed, since reading the screen is allowed there (ENC-881).
  - 7. The limits say that a reveal while typing is the same exposure as reading, and the press and hold is the guard against a stray tap.
- **Data:** none new.
- **API and events:** none.
- **UI:** The press and hold.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-700, ENC-881.
- **Acceptance:**
  - [ ] A press and hold is required.
  - [ ] Focus loss ends it.
  - [ ] The focus test exists.
  - [ ] The value is unchanged.
  - [ ] No reveal state is stored.
  - [ ] Shared devices allow it.
  - [ ] The stray tap limit is stated.
- **Test plan:** a reveal test, a focus test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/phone-keyboard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no autocorrect handling for a secret field.
- **Arabic and RTL:** The field is Arabic.

### ENC-917 A phone app that is backgrounded

- **Parent / sub-features:** parent ENC-910; children ENC-882
- **What it does:** Backgrounding the app masks a revealed secret and locks the vault after the stated time, and the mask is a blur that survives the task switcher.
- **Rules and edge cases:**
  - 1. Backgrounding masks every revealed secret at once.
  - 2. The app's task switcher preview shows a plain cover and not the last screen, where the platform allows a cover.
  - 3. A test asserts that the task switcher cover appears on background.
  - 4. The vault locks after five minutes in the background, per the idle rule (ENC-882).
  - 5. A return from the background shows the cover until the person taps, so a stray resume does not reveal.
  - 6. The cover carries no item name, since a preview is visible to anyone near the phone.
  - 7. The limits say that a platform may keep a preview despite the cover, and the help says the cover is best effort.
- **Data:** none new.
- **API and events:** none.
- **UI:** The cover.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-882, ENC-700.
- **Acceptance:**
  - [ ] Backgrounding masks secrets.
  - [ ] A cover replaces the preview.
  - [ ] The cover test exists.
  - [ ] The lock time is stated.
  - [ ] A tap is needed to resume.
  - [ ] The cover has no name.
  - [ ] The preview limit is stated.
- **Test plan:** a cover test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/phone-keyboard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no second keyboard or third-party keyboard case.
- **Arabic and RTL:** The cover text is Arabic.

### ENC-918 A phone with a small screen

- **Parent / sub-features:** parent ENC-910
- **What it does:** On a narrow screen a secret wraps in groups that stay whole, so a person can read it without losing their place.
- **Rules and edge cases:**
  - 1. The secret wraps in the same groups used for the printed sheet (ENC-671).
  - 2. A group is never split across lines.
  - 3. A test asserts that a group stays on one line at the narrowest supported width.
  - 4. The type is large enough to read at arm's length, per the print rule (ENC-861).
  - 5. The wrap does not change the value, so a copy from the screen is the same secret.
  - 6. A long secret scrolls within the field rather than shrinking the type.
  - 7. The limits say that a very long secret needs several screens, and the groups keep a person oriented.
- **Data:** none new.
- **API and events:** none.
- **UI:** The wrapped secret.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-671, ENC-861.
- **Acceptance:**
  - [ ] Groups wrap whole.
  - [ ] No group is split.
  - [ ] The wrap test exists.
  - [ ] The type is large.
  - [ ] The value is unchanged.
  - [ ] It scrolls instead of shrinking.
  - [ ] The long secret limit is stated.
- **Test plan:** a wrap test, a copy test, a render review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/phone-keyboard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no clearing of a keyboard buffer. `CLIPBOARD_CLEAR_MS` (`packages/core/src/private-vault/clipboard.ts:17`) clears the clipboard, not a keyboard.
- **Arabic and RTL:** The field is Arabic and the secret is Latin.

### ENC-919 What a phone keyboard cannot promise

- **Parent / sub-features:** parent ENC-910
- **What it does:** The limits are stated, because a phone is where a secret is most often typed.
- **Rules and edge cases:**
  - 1. It cannot control a third party keyboard, its dictionary, or its cloud sync.
  - 2. It cannot stop a screenshot on a platform without a capture block.
  - 3. It cannot stop the platform's password manager from capturing a typed secret.
  - 4. It cannot reach a phone clipboard history.
  - 5. It cannot detect a camera or a person looking at the screen.
  - 6. It cannot guarantee the task switcher cover on every platform.
  - 7. Nothing here weakens a permission check, and a conflict between a phone convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the mobile help.
- **Repo placement:** `packages/core/src/vault/mobile-input.ts` (new).
- **Dependencies:** ENC-910, ENC-915, ENC-917.
- **Acceptance:**
  - [ ] The keyboard limit is stated.
  - [ ] The screenshot limit is stated.
  - [ ] The manager limit is stated.
  - [ ] The clipboard limit is stated.
  - [ ] The camera limit is stated.
  - [ ] The cover limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for phone input. The nearest pieces are the input types above.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
