# 09.84 Mixed app versions in one workspace

Repo facts checked at commit 37105ab against HIS-044 (payload versioning and migration) and `packages/core/src/share-channels/engine.ts` (per-version checksum). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Members will run different versions of the app. An older app must not damage content made by a newer one.

### COL-870 Version tag on every change

- **Parent / sub-features:** parent COL-001, children COL-870.1 to COL-870.2
- **What it does:** Each change carries the schema version of the app that wrote it.
- **Rules and edge cases:**
  1. Every write carries an integer schema version.
  2. The server stores it with the change.
  3. A change with a version higher than the server supports is refused with `app_too_new` and the member is asked to update the server side first, which applies to self-hosted only.
  4. A change with a version lower than the minimum supported is refused with `app_too_old`.
  5. The supported range is declared in one place.
  6. A test asserts both refusals.
- **Data:** a `schema_version` field on change rows; new migration, number assigned at implementation.
- **API and events:** error codes `app_too_new`, `app_too_old`.
- **UI:** an update prompt.
- **Repo placement:** `packages/core/src/versions/tag.ts` (new).
- **Dependencies:** COL-001, HIS-044, HIS-133 (data version versus app version; this entry covers the per-change tag and the member-facing behavior)
- **Acceptance:**
  - [ ] Version on every write.
  - [ ] Range declared once.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No change version exists; HIS-044 covers payload migration only.
- **Arabic and RTL:** The prompt is Arabic-ready.

### COL-871 Unknown fields

- **Parent / sub-features:** parent COL-870, children COL-871.1 to COL-871.2
- **What it does:** States how an old app treats fields it does not know.
- **Rules and edge cases:**
  1. An old app keeps unknown fields untouched when it edits other parts of a block.
  2. It never drops an unknown field on save.
  3. It shows an unknown block as a read-only placeholder with its type name.
  4. Copying a placeholder copies the block intact.
  5. Deleting a placeholder is allowed for editors with a confirm.
  6. A test asserts round trip of unknown fields.
- **Data:** none.
- **API and events:** none.
- **UI:** a placeholder block.
- **Repo placement:** `packages/core/src/versions/unknown-fields.ts` (new).
- **Dependencies:** COL-870
- **Acceptance:**
  - [ ] Round trip keeps fields.
  - [ ] Placeholders are read-only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No unknown field rule exists.
- **Arabic and RTL:** The placeholder is Arabic-ready.

### COL-872 Features that need a newer app

- **Parent / sub-features:** parent COL-870, children COL-872.1 to COL-872.2
- **What it does:** States how a newer feature appears on older apps.
- **Rules and edge cases:**
  1. Features declare the minimum app version they need.
  2. An older app sees a note that this item needs an update, instead of a broken view.
  3. Editing near such an item is allowed.
  4. The note never blocks reading other content.
  5. Study of cards is allowed if the card text is readable.
  6. A test asserts that other content stays readable.
- **Data:** a minimum version per feature.
- **API and events:** none.
- **UI:** an update note.
- **Repo placement:** `packages/core/src/versions/feature-min.ts` (new).
- **Dependencies:** COL-870
- **Acceptance:**
  - [ ] Note shown.
  - [ ] Rest stays usable.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No feature minimum exists.
- **Arabic and RTL:** The note is Arabic-ready.

### COL-873 Live rooms across versions

- **Parent / sub-features:** parent COL-870, children COL-873.1 to COL-873.2
- **What it does:** States room behavior.
- **Rules and edge cases:**
  1. A room has a protocol version; a client with a lower one is refused with an update message.
  2. Clients within the supported range join and see the common features only.
  3. Chat works across all supported versions.
  4. The host sees a mark when a member runs an older version, with no version number.
  5. The mark can be hidden.
  6. A test asserts that chat works across versions.
- **Data:** a protocol version in room state.
- **API and events:** none.
- **UI:** a mark for the host.
- **Repo placement:** `apps/worker/src/protocol-version.ts` (new).
- **Dependencies:** COL-870, COL-080
- **Acceptance:**
  - [ ] Common features only.
  - [ ] Chat everywhere.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No protocol version exists.
- **Arabic and RTL:** The mark is direction neutral.

### COL-874 Telling members to update

- **Parent / sub-features:** parent COL-870, children COL-874.1 to COL-874.2
- **What it does:** States the nudge.
- **Rules and edge cases:**
  1. The prompt shows once per day at most (proposal).
  2. It never appears during an edit or a session.
  3. It states what the update brings in one line.
  4. A member can dismiss it for 7 days (proposal).
  5. A refusal because the app is too old cannot be dismissed.
  6. A test asserts that edits are not interrupted.
- **Data:** a local dismissal time.
- **API and events:** none.
- **UI:** an update banner.
- **Repo placement:** `packages/core/src/versions/update-prompt.ts` (new).
- **Dependencies:** COL-870
- **Acceptance:**
  - [ ] Once a day.
  - [ ] Refusals are blocking.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No update prompt exists.
- **Arabic and RTL:** The banner is Arabic-ready.

### COL-875 Compatibility checks

- **Parent / sub-features:** parent COL-870, children COL-875.1 to COL-875.2
- **What it does:** States how this is tested.
- **Rules and edge cases:**
  1. The test plan includes opening a fixture made by the newest version in the oldest supported version.
  2. The test plan includes the reverse with a fixture from the oldest.
  3. Both runs must keep all unknown fields.
  4. The fixtures live in the repo and are small.
  5. A change that breaks a fixture blocks the merge.
  6. A test asserts the fixture round trip.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/versions/compat.test.ts` (new).
- **Dependencies:** COL-870, HIS-137
- **Acceptance:**
  - [ ] Two directions.
  - [ ] Fixtures are small.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No compat fixtures exist.
- **Arabic and RTL:** None.
