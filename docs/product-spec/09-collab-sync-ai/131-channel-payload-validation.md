# 09.131 Channel payload validation

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/engine.ts (DeckCardPayloadSchema, CourseLessonPayloadSchema, validateVersionPayloads, validateManifestPayloads, verifyManifest). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A payload is checked against the channel type.

### COL-1340 Deck card payload

- **Parent / sub-features:** parent COL-010, children COL-1340.1 to COL-1340.2
- **What it does:** Pins what one card in a deck channel holds.
- **Rules and edge cases:**
  1. front and back are required non empty strings.
  2. hint is an optional string.
  3. tags is a list of strings and defaults to an empty list.
  4. Extra fields are accepted by the schema as written (a zod object strips unknown keys on parse).
  5. A card with an empty back fails with the path back.
  6. A test asserts that an empty front fails.
- **Data:** none.
- **API and events:** DeckCardPayloadSchema in the engine.
- **UI:** a card form.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Required fields.
  - [ ] Defaults right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts defines DeckCardPayloadSchema; no form uses it.
- **Arabic and RTL:** front and back keep their own direction.

### COL-1341 Course lesson payload

- **Parent / sub-features:** parent COL-1340, children COL-1341.1 to COL-1341.2
- **What it does:** Pins what one lesson in a course channel holds.
- **Rules and edge cases:**
  1. title and body are required non empty strings.
  2. objectives is a list of strings and defaults to empty.
  3. estimatedMinutes is optional and must be a positive integer.
  4. Zero or a decimal estimate fails with the path estimatedMinutes.
  5. A lesson with an empty title fails with the path title.
  6. A test asserts that 0 minutes fails.
- **Data:** none.
- **API and events:** CourseLessonPayloadSchema in the engine.
- **UI:** a lesson form.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1340
- **Acceptance:**
  - [ ] Required fields.
  - [ ] Positive minutes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts defines CourseLessonPayloadSchema; no form uses it.
- **Arabic and RTL:** Title and body keep their own direction.

### COL-1342 Payload issue text

- **Parent / sub-features:** parent COL-1340, children COL-1342.1 to COL-1342.2
- **What it does:** Specifies the message for an invalid item.
- **Rules and edge cases:**
  1. validateVersionPayloads returns one issue per invalid item, with the item id.
  2. The message joins every problem as path then reason, separated by semicolons.
  3. A problem with no path shows as (root).
  4. Valid items produce no issue.
  5. An empty list means the whole version is well formed.
  6. A test asserts that two problems on one item give one issue.
- **Data:** none.
- **API and events:** PayloadIssue with itemId and message.
- **UI:** an issues list.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1340
- **Acceptance:**
  - [ ] One issue per item.
  - [ ] Root marker.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts builds the issues; no UI lists them.
- **Arabic and RTL:** Paths stay in Latin.

### COL-1343 Whole manifest check

- **Parent / sub-features:** parent COL-1340, children COL-1343.1 to COL-1343.2
- **What it does:** Checks every version at once.
- **Rules and edge cases:**
  1. validateManifestPayloads checks each version with the channel's own type.
  2. Each issue carries its version number.
  3. ok is true only when there are no issues.
  4. The check does not stop at the first bad version.
  5. It is read only and changes nothing.
  6. A test asserts that issues from two versions both appear.
- **Data:** none.
- **API and events:** validateManifestPayloads in the engine.
- **UI:** a manifest check result.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1340
- **Acceptance:**
  - [ ] All versions checked.
  - [ ] Read only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts has the check; it is not called from a publish flow in this lane.
- **Arabic and RTL:** Digits follow the locale.

### COL-1344 Type chooses the schema

- **Parent / sub-features:** parent COL-1340, children COL-1344.1 to COL-1344.2
- **What it does:** Binds the payload schema to the channel type.
- **Rules and edge cases:**
  1. A deck channel uses the card schema and a course channel the lesson schema.
  2. A card inside a course channel fails with the lesson paths.
  3. The type cannot change after creation (proposal).
  4. Channels are otherwise transport agnostic about content.
  5. A creator sees issues before publishing.
  6. A test asserts that a card payload in a course channel fails.
- **Data:** none.
- **API and events:** none.
- **UI:** a type label.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1340
- **Acceptance:**
  - [ ] Schema by type.
  - [ ] Issues before publish.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] validateVersionPayloads picks the schema by type; no immutability rule exists.
- **Arabic and RTL:** Labels are translated.

### COL-1345 Verify manifest checksums

- **Parent / sub-features:** parent COL-1340, children COL-1345.1 to COL-1345.2
- **What it does:** States the per version integrity check.
- **Rules and edge cases:**
  1. verifyManifest returns ok and a list of bad version numbers.
  2. A version whose items no longer match its checksum is in badVersions.
  3. A manifest with no bad versions returns ok true.
  4. Payload validity and checksum validity are separate checks.
  5. A bad checksum blocks apply of that version (proposal).
  6. A test asserts that a tampered item lands its version in badVersions.
- **Data:** none.
- **API and events:** verifyManifest in the engine.
- **UI:** a damaged version note.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1340, HIS-760
- **Acceptance:**
  - [ ] Bad versions listed.
  - [ ] Separate checks.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts has verifyManifest; applying does not require it today.
- **Arabic and RTL:** Note text is translated.
