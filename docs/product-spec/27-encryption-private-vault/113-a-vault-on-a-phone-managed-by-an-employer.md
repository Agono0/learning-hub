# 27.113 A vault on a phone managed by an employer

**Status:** reachable - `packages/core/src/platform-deep-dives/index.ts` exists and the import graph reaches it; `packages/core/tests/platform-policy-rules.test.ts` imports it; not driven in a browser.

A work phone can be controlled by someone else. These entries say what the vault does and what it cannot do there.

### ENC-1100 The vault tells the person the device is managed

- **Parent / sub-features:** children ENC-1101, ENC-1102, ENC-1103, ENC-1107
- **What it does:** When the platform reports that the device has a management profile, the vault shows a plain notice before it stores a key.
- **Rules and edge cases:**
  - 1. The notice says that the device's manager may be able to see the screen or install software.
  - 2. The person can continue, use a different device, or turn the vault off on this device.
  - 3. A test asserts that the notice appears before the first key is stored.
  - 4. The notice appears again after the profile changes.
  - 5. The choice is stored on the device.
  - 6. A person can reread the notice in the settings.
  - 7. The limits say that the vault cannot tell what the manager actually does.
- **Data:** the choice and profile flag.
- **API and events:** managed notice shown event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/managed.ts` (new).
- **Dependencies:** ENC-560, ENC-1101, ENC-1102, ENC-1103, ENC-1107
- **Acceptance:**
  - [ ] The notice is shown first.
  - [ ] Three choices exist.
  - [ ] The order test exists.
  - [ ] A change shows it again.
  - [ ] The choice is stored.
  - [ ] The notice can be reread.
  - [ ] The manager limit is stated.
- **Test plan:** a notice test, a change test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a managed-device rule exists in core, not a vault notice: `managedDeviceRestriction()` returns `'detect-and-degrade'` at `packages/core/src/platform-deep-dives/index.ts:188`, and `packages/core/src/platform-policy/policy.ts:6` states that work-profile policy stays inside the profile. Nothing shows a notice before a vault key is stored: `packages/core/src/vault/managed.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1101 A workspace that forbids managed devices

- **Parent / sub-features:** parent ENC-1100
- **What it does:** A workspace owner can require that vault items open only on devices without a management profile.
- **Rules and edge cases:**
  - 1. The rule is set per workspace and off by default.
  - 2. A device that fails the rule shows the vault items as locked with a reason.
  - 3. A test asserts that the keys are not unwrapped on a device that fails.
  - 4. The rule asks the device only for the platform's managed flag.
  - 5. A person can still use the app for non vault items.
  - 6. The limits say that a device can hide the flag.
- **Data:** the workspace rule.
- **API and events:** device refused event.
- **UI:** The refusal text.
- **Repo placement:** `packages/core/src/vault/managed.ts` (new).
- **Dependencies:** ENC-1100, PRM-1030
- **Acceptance:**
  - [ ] The rule is per workspace.
  - [ ] Failing devices see a lock.
  - [ ] The key test exists.
  - [ ] Only the flag is asked.
  - [ ] Other items work.
  - [ ] The hide limit is stated.
- **Test plan:** a rule test, a flag test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no workspace rule about managed devices.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1102 Screen capture and the manager

- **Parent / sub-features:** parent ENC-1100
- **What it does:** A device manager may capture the screen, and the vault does not claim to stop that.
- **Rules and edge cases:**
  - 1. The vault sets the platform's secure window flag where it exists.
  - 2. The flag does not stop a manager or a camera.
  - 3. A test asserts that the flag is set on vault screens.
  - 4. The settings screen states this limit in the notice.
  - 5. The vault offers to hide values until a reveal.
  - 6. The limits say that a manager can see what the screen shows.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings line.
- **Repo placement:** `packages/core/src/vault/managed.ts` (new).
- **Dependencies:** ENC-1100
- **Acceptance:**
  - [ ] The flag is set.
  - [ ] The limit is stated.
  - [ ] The test exists.
  - [ ] The notice says it.
  - [ ] Reveals hide values.
  - [ ] The manager limit is stated.
- **Test plan:** a flag test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no statement of what a device manager can capture.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1103 Wiping a managed device

- **Parent / sub-features:** parent ENC-1100
- **What it does:** A manager can wipe the device, and the vault says what stays.
- **Rules and edge cases:**
  - 1. A wipe removes the local vault and its keys.
  - 2. The server copy stays and needs the passphrase on another device.
  - 3. A test asserts that the server copy is untouched by a local wipe.
  - 4. The person can restore from another signed in device.
  - 5. A person with no other device needs the recovery key.
  - 6. The limits say that a wipe cannot be told apart from loss.
- **Data:** none.
- **API and events:** none.
- **UI:** The restore guide.
- **Repo placement:** `packages/core/src/vault/managed.ts` (new).
- **Dependencies:** ENC-1100
- **Acceptance:**
  - [ ] A wipe removes local keys.
  - [ ] The server copy stays.
  - [ ] The test exists.
  - [ ] Another device can restore.
  - [ ] The recovery key is the last way.
  - [ ] The loss limit is stated.
- **Test plan:** a wipe test, a restore test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no wipe path of any kind (see file 58).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1104 A personal vault on a work device

- **Parent / sub-features:** parent ENC-1100
- **What it does:** The vault suggests keeping personal items in a separate vault and shows which vault an item belongs to.
- **Rules and edge cases:**
  - 1. A person can have a personal and a workspace vault on one device.
  - 2. Each has its own key and its own lock.
  - 3. A test asserts that unlocking one does not open the other.
  - 4. The item header shows which vault it belongs to.
  - 5. A move between vaults is a copy that needs both open.
  - 6. The limits say that a work device can still read what the screen shows.
- **Data:** a vault id on each item.
- **API and events:** vault switched event.
- **UI:** The vault switcher.
- **Repo placement:** `packages/core/src/vault/managed.ts` (new).
- **Dependencies:** ENC-1100
- **Acceptance:**
  - [ ] Two vaults can exist.
  - [ ] Keys and locks are separate.
  - [ ] The test exists.
  - [ ] The header names the vault.
  - [ ] Moves need both open.
  - [ ] The screen limit is stated.
- **Test plan:** a lock test, a move test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no separate personal vault.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1105 Leaving the employer

- **Parent / sub-features:** parent ENC-1100
- **What it does:** When the person leaves, the workspace vault keys are rotated and the person keeps their personal vault.
- **Rules and edge cases:**
  - 1. Leaving removes the person's wrap of the workspace vault key.
  - 2. A rotation re encrypts the workspace items under a new key.
  - 3. A test asserts that the person cannot open the workspace items after rotation.
  - 4. The person's personal vault is untouched.
  - 5. The person can export their own items only if the workspace allows it.
  - 6. The limits say that data already copied is theirs.
- **Data:** none.
- **API and events:** member removed event.
- **UI:** The leaving screen.
- **Repo placement:** `packages/core/src/vault/managed.ts` (new).
- **Dependencies:** ENC-1100, ENC-1101
- **Acceptance:**
  - [ ] The wrap is removed.
  - [ ] Keys rotate.
  - [ ] The test exists.
  - [ ] The personal vault stays.
  - [ ] Exports follow the workspace.
  - [ ] The copy limit is stated.
- **Test plan:** a rotation test, a personal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no key rotation on leaving an employer (see file 54).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1106 What the manager can and cannot do to the data

- **Parent / sub-features:** parent ENC-1100
- **What it does:** The vault lists in plain words what a manager can do and what the vault design stops.
- **Rules and edge cases:**
  - 1. A manager can read the screen, install software, and wipe.
  - 2. A manager cannot read vault ciphertext on the server.
  - 3. A test asserts that the copy exists in the settings.
  - 4. The list is reviewed with each platform change.
  - 5. The wording avoids promises about the device.
  - 6. The limits say that this list can fall behind the platform.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings text.
- **Repo placement:** `packages/core/src/vault/managed.ts` (new).
- **Dependencies:** ENC-1100
- **Acceptance:**
  - [ ] The list names three powers.
  - [ ] The server limit is stated.
  - [ ] The test exists.
  - [ ] Reviews happen.
  - [ ] No device promises are made.
  - [ ] The behind limit is stated.
- **Test plan:** a copy test, a review test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no manager-capability text.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1107 What this cannot promise

- **Parent / sub-features:** parent ENC-1100
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. The vault cannot detect what a manager does.
  - 2. The vault cannot stop screen capture by a manager.
  - 3. The vault cannot prevent a wipe.
  - 4. The vault cannot hide the managed flag from the platform.
  - 5. The vault cannot recall data already copied.
  - 6. The vault cannot protect against software a manager installs.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/managed.ts` (new).
- **Dependencies:** ENC-1100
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
