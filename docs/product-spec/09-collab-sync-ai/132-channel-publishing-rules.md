# 09.132 Channel publishing rules

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/engine.ts (createChannel, publishUpdate, verifyManifest). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1350 First publication of a channel

- **Parent / sub-features:** parent COL-010, children COL-1350.1 to COL-1350.2
- **What it does:** Pins what createChannel produces for a new channel.
- **Rules and edge cases:**
  1. Every item starts at revision 1.
  2. The version number is 1 and currentVersion is 1.
  3. The changelog defaults to the text Initial publication when none is given.
  4. The checksum is computed over the items before the manifest is parsed.
  5. The manifest is parsed by ChannelManifestSchema, so more than 10,000 items makes createChannel throw.
  6. A test asserts revision 1, version 1 and the default changelog.
- **Data:** A manifest with schema lh-share/v2 and one version.
- **API and events:** createChannel returns the manifest.
- **UI:** a publish screen with an optional first note.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Revision 1.
  - [ ] Default note.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts createChannel sets these values; no publish screen is built.
- **Arabic and RTL:** The default changelog is stored in English; a translated default is a proposal.

### COL-1351 Revision bump on republish

- **Parent / sub-features:** parent COL-1350, children COL-1351.1 to COL-1351.2
- **What it does:** States when an item revision rises.
- **Rules and edge cases:**
  1. publishUpdate compares each item with the same id in the latest version.
  2. An unchanged item keeps its revision.
  3. A changed item gets the old revision plus 1.
  4. An item with no earlier version starts at revision 1.
  5. Changed means the JSON text differs, so the same content with keys in another order counts as changed.
  6. A test asserts that a key reorder bumps the revision.
- **Data:** none.
- **API and events:** publishUpdate returns a new manifest.
- **UI:** a diff list before publishing.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1350
- **Acceptance:**
  - [ ] Keep when same.
  - [ ] Key order bumps.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts publishUpdate compares with JSON.stringify.
- **Arabic and RTL:** Text compare is direction free.

### COL-1352 Removing items by leaving them out

- **Parent / sub-features:** parent COL-1350, children COL-1352.1 to COL-1352.2
- **What it does:** States how a publisher removes an item.
- **Rules and edge cases:**
  1. changes lists the items as they should exist in the new version.
  2. An item missing from changes is absent from the new version.
  3. There is no separate delete call.
  4. Earlier versions keep the removed item.
  5. A publisher who passes a partial list removes everything else by accident.
  6. A test asserts that a left out item is absent from the new version only.
- **Data:** none.
- **API and events:** publishUpdate takes the full list.
- **UI:** a removed items warning before publish.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1351
- **Acceptance:**
  - [ ] Absence removes.
  - [ ] History kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts builds items from changes only; no warning exists.
- **Arabic and RTL:** Warning text is translated.

### COL-1353 Changelog limit

- **Parent / sub-features:** parent COL-1350, children COL-1353.1 to COL-1353.2
- **What it does:** Pins the version note length.
- **Rules and edge cases:**
  1. publishUpdate cuts the changelog to 500 characters.
  2. The cut is silent.
  3. createChannel does not cut the changelog on its own; the schema decides.
  4. An empty changelog is allowed by this function.
  5. The note is shown to subscribers with the update.
  6. A test asserts that a 600 character note is stored as 500.
- **Data:** none.
- **API and events:** changelog argument.
- **UI:** a note field with a counter at 500.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1350
- **Acceptance:**
  - [ ] 500 cap.
  - [ ] Silent cut.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts slices to 500 in publishUpdate; no counter exists.
- **Arabic and RTL:** Counts string length, so Arabic with marks counts each mark.

### COL-1354 Version number and cap

- **Parent / sub-features:** parent COL-1350, children COL-1354.1 to COL-1354.2
- **What it does:** Pins how versions grow.
- **Rules and edge cases:**
  1. The new version number is currentVersion plus 1.
  2. The version is appended after the old ones.
  3. The manifest allows at most 200 versions.
  4. Publishing a 201st version throws from the schema parse.
  5. The old manifest is not changed, since a new object is returned.
  6. A test asserts that the 201st publish throws.
- **Data:** none.
- **API and events:** publishUpdate may throw.
- **UI:** an error that says the version limit is reached.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1350
- **Acceptance:**
  - [ ] Append only.
  - [ ] Cap 200.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts appends and parses; the throw is raw.
- **Arabic and RTL:** Error text is translated.

### COL-1355 Checksum over the new items

- **Parent / sub-features:** parent COL-1350, children COL-1355.1 to COL-1355.2
- **What it does:** States what the checksum covers.
- **Rules and edge cases:**
  1. The checksum is computed over the new version's items only.
  2. Changing one card changes the checksum.
  3. The checksum is stored with the version.
  4. verifyManifest later recomputes it for every version.
  5. A tampered item makes that version number appear in badVersions.
  6. A test asserts that an edited item fails verification.
- **Data:** none.
- **API and events:** verifyManifest returns ok and badVersions.
- **UI:** a trust warning on a bad version.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1345
- **Acceptance:**
  - [ ] Per version.
  - [ ] Tamper found.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts computeEnvelopeChecksum is used in both publishing and verifyManifest; no warning UI.
- **Arabic and RTL:** None.
