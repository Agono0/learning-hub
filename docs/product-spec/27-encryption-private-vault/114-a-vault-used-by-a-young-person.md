# 27.114 A vault used by a young person

**Status:** reachable - `packages/core/src/sync-crypto.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

A young person may use the app with an adult nearby. These entries say how the vault works without taking over their secrets.

### ENC-1108 A young person owns their vault

- **Parent / sub-features:** children ENC-1109, ENC-1110, ENC-1111, ENC-1115
- **What it does:** A young person's vault has its own passphrase, and an adult's help is set up by the young person and not forced.
- **Rules and edge cases:**
  - 1. The vault is owned by the account holder and no adult holds a key by default.
  - 2. An adult can be named as a helper by the young person.
  - 3. A test asserts that a named helper holds a wrapped recovery path and not the passphrase.
  - 4. The young person can remove the helper at any time.
  - 5. Removal destroys the helper's wrap.
  - 6. The screen says in plain words what a helper can do.
  - 7. The limits say that the law of the place may give an adult other rights.
- **Data:** a helper wrap.
- **API and events:** helper named event.
- **UI:** The helper setup.
- **Repo placement:** `packages/core/src/vault/family.ts` (new).
- **Dependencies:** ENC-560, ENC-1109, ENC-1110, ENC-1111, ENC-1115
- **Acceptance:**
  - [ ] The owner holds the key.
  - [ ] A helper is optional.
  - [ ] The wrap test exists.
  - [ ] Removal is allowed.
  - [ ] Removal destroys the wrap.
  - [ ] The text is plain.
  - [ ] The law limit is stated.
- **Test plan:** a wrap test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` defines `DEFAULT_PBKDF2_ITERATIONS = 210_000` (line 19) and AES-256-GCM (lines 13, 27, 40), and nothing else here exists: `packages/core/src/vault/family.ts` is absent and a grep for guardian and parentalControl returns nothing.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1109 A helper who can recover but not read

- **Parent / sub-features:** parent ENC-1108
- **What it does:** A helper can start a recovery that the young person can stop within a waiting period.
- **Rules and edge cases:**
  - 1. A recovery request starts a waiting period of 7 days, our number.
  - 2. The young person is told on every device and by email.
  - 3. A test asserts that a helper cannot read items during the wait.
  - 4. The young person can cancel at any time during the wait.
  - 5. After the wait the helper can set a new passphrase and cannot see old items unless the young person's key is available.
  - 6. The limits say that after a recovery old items may be lost.
- **Data:** a recovery request row.
- **API and events:** recovery requested event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/family.ts` (new).
- **Dependencies:** ENC-1108
- **Acceptance:**
  - [ ] The wait is 7 days.
  - [ ] The young person is told.
  - [ ] The read test exists.
  - [ ] Cancel works.
  - [ ] Old items are not read.
  - [ ] The loss limit is stated.
- **Test plan:** a wait test, a cancel test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no recovery with a waiting period.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1110 Notices to a helper

- **Parent / sub-features:** parent ENC-1108
- **What it does:** A helper is told that a recovery path exists and nothing about what is inside.
- **Rules and edge cases:**
  - 1. A helper sees a label that a path exists.
  - 2. A helper never sees titles, counts, or times of items.
  - 3. A test asserts that the helper view has no item data.
  - 4. A helper sees when the young person last confirmed the path.
  - 5. The young person can ask to re confirm yearly.
  - 6. The limits say that a label tells the helper that the vault is in use.
- **Data:** a last confirmed time.
- **API and events:** none.
- **UI:** The helper view.
- **Repo placement:** `packages/core/src/vault/family.ts` (new).
- **Dependencies:** ENC-1108
- **Acceptance:**
  - [ ] A label is shown.
  - [ ] No item data is shown.
  - [ ] The test exists.
  - [ ] A last confirmed time is shown.
  - [ ] Yearly confirm exists.
  - [ ] The use limit is stated.
- **Test plan:** a view test, a confirm test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no helper notices.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1111 Age and the settings

- **Parent / sub-features:** parent ENC-1108
- **What it does:** The app does not guess a person's age, and the vault offers the same safe settings to everyone.
- **Rules and edge cases:**
  - 1. No setting depends on a stored age.
  - 2. A stricter idle time and a masked default are offered to all in one step.
  - 3. A test asserts that no vault code reads an age field.
  - 4. The screen explains the choices briefly.
  - 5. A workspace can set a stricter default for a group of accounts.
  - 6. The limits say that the vault cannot confirm who is using it.
- **Data:** none.
- **API and events:** none.
- **UI:** The safe settings step.
- **Repo placement:** `packages/core/src/vault/family.ts` (new).
- **Dependencies:** ENC-1108
- **Acceptance:**
  - [ ] No age is read.
  - [ ] One step offers stricter settings.
  - [ ] The test exists.
  - [ ] The text is brief.
  - [ ] Workspaces can set defaults.
  - [ ] The who limit is stated.
- **Test plan:** a code test, a step test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no age handling anywhere.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1112 A school managed account

- **Parent / sub-features:** parent ENC-1108
- **What it does:** A school can set a rule that vault items are off, and a young person is told why.
- **Rules and edge cases:**
  - 1. A workspace owner can turn the vault off for a member group.
  - 2. The member is shown the reason and who set it.
  - 3. A test asserts that the vault entry is hidden for the group.
  - 4. Existing items stay as ciphertext and can be exported by the person.
  - 5. The rule can be lifted by the owner.
  - 6. The limits say that a school can control the app and not the person's other tools.
- **Data:** the group rule.
- **API and events:** vault off for group event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/family.ts` (new).
- **Dependencies:** ENC-1108, PRM-1030
- **Acceptance:**
  - [ ] The vault can be turned off.
  - [ ] A reason is shown.
  - [ ] The test exists.
  - [ ] Items can be exported.
  - [ ] The rule can be lifted.
  - [ ] The control limit is stated.
- **Test plan:** a rule test, an export test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no school-managed rule.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1113 Sharing a secret with a trusted adult

- **Parent / sub-features:** parent ENC-1108
- **What it does:** A young person can share one item with one adult, and the share shows both names.
- **Rules and edge cases:**
  - 1. A share is one item to one person.
  - 2. A share needs the young person's act.
  - 3. A test asserts that a share cannot be created by the adult.
  - 4. The share can be ended at any time.
  - 5. Ending destroys the wrap.
  - 6. The limits say that a shared secret was seen.
- **Data:** a share wrap.
- **API and events:** share created event.
- **UI:** The share dialog.
- **Repo placement:** `packages/core/src/vault/family.ts` (new).
- **Dependencies:** ENC-1108, ENC-1109
- **Acceptance:**
  - [ ] A share is one to one.
  - [ ] The young person acts.
  - [ ] The test exists.
  - [ ] Ending is allowed.
  - [ ] Ending destroys the wrap.
  - [ ] The seen limit is stated.
- **Test plan:** a share test, an end test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no single-item share.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1114 Reviewing the helper once a year

- **Parent / sub-features:** parent ENC-1108
- **What it does:** Once a year the app asks the young person whether the helper should stay.
- **Rules and edge cases:**
  - 1. The ask appears once and can be skipped.
  - 2. A skip asks again in 30 days, our number.
  - 3. A test asserts that the ask appears at the year mark.
  - 4. A removal is one tap.
  - 5. The ask shows what the helper can do.
  - 6. The limits say that a person may ignore the ask.
- **Data:** a last asked time.
- **API and events:** helper review event.
- **UI:** The ask.
- **Repo placement:** `packages/core/src/vault/family.ts` (new).
- **Dependencies:** ENC-1108
- **Acceptance:**
  - [ ] The ask is yearly.
  - [ ] Skips return in 30 days.
  - [ ] The test exists.
  - [ ] Removal is one tap.
  - [ ] Powers are shown.
  - [ ] The ignore limit is stated.
- **Test plan:** a time test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no yearly review prompt.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1115 What this cannot promise

- **Parent / sub-features:** parent ENC-1108
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A helper cannot be a guard of what the young person does.
  - 2. A helper cannot read items without the young person's key.
  - 3. A helper cannot recover a vault with no wrap.
  - 4. A helper cannot know the young person's age from the vault.
  - 5. A helper cannot override the law of a place.
  - 6. A helper cannot undo a secret that was seen.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/family.ts` (new).
- **Dependencies:** ENC-1108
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
