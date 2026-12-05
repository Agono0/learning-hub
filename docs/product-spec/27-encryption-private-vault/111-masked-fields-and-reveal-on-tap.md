# 27.111 Masked fields and reveal on tap

**Status:** reachable - `apps/web/src/components/PrivateVaultStudio.tsx` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

Some fields hold a number the screen should not show all the time. These entries say how masking works and where it stops.

### ENC-1084 A field can be marked secret

- **Parent / sub-features:** children ENC-1085, ENC-1086, ENC-1087, ENC-1091
- **What it does:** A vault field marked secret is shown as dots and revealed only by a tap.
- **Rules and edge cases:**
  - 1. The mark is stored in the item and travels with it.
  - 2. A secret field is dots of a fixed count and not the true length.
  - 3. A test asserts that the dots do not match the value length.
  - 4. A reveal shows the value for 15 seconds, our number, and then masks it again.
  - 5. A secret field is not included in search snippets.
  - 6. A copy of a secret field uses the short clipboard lifetime.
  - 7. The limits say that a mask is a screen measure and not a protection of data at rest.
- **Data:** a secret flag on the field.
- **API and events:** field revealed event.
- **UI:** The masked field.
- **Repo placement:** `packages/core/src/vault/mask.ts` (new).
- **Dependencies:** ENC-560, ENC-1085, ENC-1086, ENC-1087, ENC-1091
- **Acceptance:**
  - [ ] The mark is in the item.
  - [ ] Dots hide length.
  - [ ] The length test exists.
  - [ ] A reveal lasts 15 seconds.
  - [ ] Snippets skip secrets.
  - [ ] Copy uses the short rule.
  - [ ] The at rest limit is stated.
- **Test plan:** a length test, a snippet test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` defines `DEFAULT_PBKDF2_ITERATIONS = 210_000` (line 19) and AES-256-GCM (lines 13, 27, 40), and nothing else here exists. Reveal does have a state machine (`packages/core/src/private-vault/reveal.ts`: `canReveal` 19, `nextRevealState` 27, `revealOutcome` 39) and is a logged action (`packages/core/src/private-vault/access-log.ts:22`); `packages/core/src/vault/mask.ts` is absent and no secret field type exists.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1085 Templates that mark fields

- **Parent / sub-features:** parent ENC-1084
- **What it does:** Templates such as a card or a login mark their number and code fields secret by default.
- **Rules and edge cases:**
  - 1. A card template marks the number, the code, and the PIN as secret.
  - 2. A login template marks the password and the recovery codes.
  - 3. A test asserts that new items from a template start with those marks.
  - 4. A person can unmark a field and sees a note.
  - 5. A custom field starts as plain and can be marked.
  - 6. The limits say that a template cannot know which values are sensitive.
- **Data:** template field marks.
- **API and events:** none.
- **UI:** The template editor.
- **Repo placement:** `packages/core/src/vault/mask.ts` (new).
- **Dependencies:** ENC-1084
- **Acceptance:**
  - [ ] Card fields are marked.
  - [ ] Login fields are marked.
  - [ ] The test exists.
  - [ ] Unmarking shows a note.
  - [ ] Custom fields start plain.
  - [ ] The template limit is stated.
- **Test plan:** a template test, a note test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no templates that mark a field secret.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1086 Reveal in front of others

- **Parent / sub-features:** parent ENC-1084
- **What it does:** The reveal asks for the unlock again when the device has been idle or the last unlock was over 5 minutes ago.
- **Rules and edge cases:**
  - 1. The recent unlock window is 5 minutes, our number.
  - 2. A biometric counts as an unlock.
  - 3. A test asserts that a reveal after 6 minutes asks again.
  - 4. The ask does not leave the item screen.
  - 5. A failed ask hides the value and does not count against the vault attempts beyond the normal rule.
  - 6. The limits say that a person can be watched at a reveal.
- **Data:** the last unlock time.
- **API and events:** reveal asked event.
- **UI:** The ask sheet.
- **Repo placement:** `packages/core/src/vault/mask.ts` (new).
- **Dependencies:** ENC-1084, ENC-1085
- **Acceptance:**
  - [ ] The window is 5 minutes.
  - [ ] Biometrics count.
  - [ ] The test exists.
  - [ ] The ask stays on screen.
  - [ ] Failed asks hide the value.
  - [ ] The watcher limit is stated.
- **Test plan:** a window test, a fail test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` reveal already refuses on a locked vault (`canReveal`, `packages/core/src/private-vault/reveal.ts:19`) and the web client locks on idle and on background (`apps/web/src/lib/private-vault-controller.ts:259`, `apps/web/src/components/PrivateVaultStudio.tsx:112`), so a reveal after idle happens against a locked vault. No separate five-minute reveal timer exists.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1087 Large text in a secret field

- **Parent / sub-features:** parent ENC-1084
- **What it does:** A person can show a secret in large type for reading aloud, and the large view clears when it closes.
- **Rules and edge cases:**
  - 1. Large view shows one value at a time.
  - 2. The large view hides after 15 seconds or when the screen turns off.
  - 3. A test asserts that the large view clears on screen off.
  - 4. The view disables screenshots where the platform allows.
  - 5. The view is not available on a shared device mode.
  - 6. The limits say that large type is easier to read for everyone nearby.
- **Data:** none.
- **API and events:** large view event.
- **UI:** The large view.
- **Repo placement:** `packages/core/src/vault/mask.ts` (new).
- **Dependencies:** ENC-1084
- **Acceptance:**
  - [ ] One value shows.
  - [ ] It hides on timeout or off.
  - [ ] The test exists.
  - [ ] Screenshots are blocked where possible.
  - [ ] Shared mode disables it.
  - [ ] The nearby limit is stated.
- **Test plan:** a clear test, a shared test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no large-type reveal view.
- **Arabic and RTL:** The large view supports Arabic digits and letters.

### ENC-1088 Showing a value as a code

- **Parent / sub-features:** parent ENC-1084
- **What it does:** A secret can be shown as a code that another device scans, and the code expires.
- **Rules and edge cases:**
  - 1. The code holds the value and nothing else.
  - 2. The code expires in 60 seconds, our number.
  - 3. A test asserts that an expired code is cleared.
  - 4. A code is made on the device and never sent to the server.
  - 5. The screen warns that a camera can copy it.
  - 6. The limits say that a code is a copy.
- **Data:** none stored.
- **API and events:** code shown event.
- **UI:** The code view.
- **Repo placement:** `packages/core/src/vault/mask.ts` (new).
- **Dependencies:** ENC-1084
- **Acceptance:**
  - [ ] The code holds one value.
  - [ ] It expires in 60 seconds.
  - [ ] The test exists.
  - [ ] It stays on device.
  - [ ] The warning is shown.
  - [ ] The copy limit is stated.
- **Test plan:** an expiry test, a device test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no scannable code generation anywhere in the tree (a grep for qrcode and qrCode returns nothing).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1089 Masks in lists and tiles

- **Parent / sub-features:** parent ENC-1084
- **What it does:** A list of items never shows a secret field's value, and a tile can show a fixed label such as a card ending.
- **Rules and edge cases:**
  - 1. A list row shows the title and the kind.
  - 2. A card tile may show the last four digits only if the person chose it.
  - 3. A test asserts that the default tile has no digits.
  - 4. A tile with digits is shown only while unlocked.
  - 5. A shared screen mode hides the digits.
  - 6. The limits say that four digits can help a guesser a little.
- **Data:** a tile setting.
- **API and events:** none.
- **UI:** The tile.
- **Repo placement:** `packages/core/src/vault/mask.ts` (new).
- **Dependencies:** ENC-1084
- **Acceptance:**
  - [ ] Lists show title and kind.
  - [ ] Digits are opt in.
  - [ ] The default test exists.
  - [ ] Digits show only when unlocked.
  - [ ] Shared mode hides them.
  - [ ] The guess limit is stated.
- **Test plan:** a tile test, a mode test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no masked-field rendering in a list or tile.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1090 Accessibility for masked fields

- **Parent / sub-features:** parent ENC-1084
- **What it does:** A screen reader says that a field is secret and hidden, and reads it only after the reveal.
- **Rules and edge cases:**
  - 1. The reader announces a label and that the value is hidden.
  - 2. A reveal announces the value once.
  - 3. A test asserts that the accessibility tree has no value while masked.
  - 4. The reveal control has a text label.
  - 5. The reveal time can be raised to 60 seconds for people who need it.
  - 6. The limits say that reading aloud is heard by others.
- **Data:** none.
- **API and events:** none.
- **UI:** The field.
- **Repo placement:** `packages/core/src/vault/mask.ts` (new).
- **Dependencies:** ENC-1084
- **Acceptance:**
  - [ ] The label is read.
  - [ ] A reveal reads once.
  - [ ] The test exists.
  - [ ] The control is labelled.
  - [ ] The time can be raised.
  - [ ] The aloud limit is stated.
- **Test plan:** a tree test, a timer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no screen-reader text for a masked field.
- **Arabic and RTL:** The labels are Arabic and read in order.

### ENC-1091 What this cannot promise

- **Parent / sub-features:** parent ENC-1084
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A mask cannot protect data at rest.
  - 2. A mask cannot stop a camera.
  - 3. A mask cannot hide the value from a person who revealed it.
  - 4. A mask cannot hide the number of fields.
  - 5. A mask cannot control a copied value.
  - 6. A mask cannot judge which values are sensitive.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/mask.ts` (new).
- **Dependencies:** ENC-1084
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
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
