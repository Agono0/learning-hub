# 73.4 Library mapping and portable bundles (AS BUILT)

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Files: `publish.ts` (130 lines), `import.ts` (174), `collections.ts` (97), `proposals.ts` (95), `analytics.ts` (74). Nothing was run.

### SHC-109 Library mapping: publish out and import back

- **Status:** AS BUILT.
- **Parent / sub-features:** SHC. Siblings: SHC-101 to SHC-108, SHC-110. Children: none.
- **What it does:** Turns the user's own library content into channel items when publishing, and turns a subscription's local items back into deck cards or a course spec when importing. Both directions are pure; the database work happens elsewhere.
- **Rules and edge cases:**
  1. Item identity comes from the library, not from the publish: a card publishes under its card id and a lesson under its slug, so publishing the same deck again keeps item identity and subscribers keep their merge state (`publish.ts` lines 1 to 13).
  2. A basic card publishes as `{ front, back }` (lines 21 to 45).
  3. A cloze card publishes its rendered text with the cloze answers flattened into `back`, because the channel contract is transport-simple and has no cloze field (lines 29 to 34).
  4. A card in any other format is skipped and reported in the result rather than published half-formed (lines 31 to 35).
  5. A lesson publishes with its theory sections flattened into one Markdown body, so a subscriber reads a lesson through the same channel contract as a card (lines 77 to 100).
  6. On import, names and keys are derived, not stored: `channelDeckName` from the title and channel id, `channelCourseSlug` from the channel id, and `channelCardSourceKey` as `channelId` plus item key (lines 29 to 42 of `import.ts`).
  7. The source key is what makes re-import idempotent: the deck upsert refreshes card content in place and keeps the learner's scheduling state, which mirrors the merge rule in SHC-102 (`import.ts` lines 1 to 15).
  8. Import maps the learner's local copy, not the publisher's original, so a subscriber's own edits are what lands in their library (lines 13 to 15).
  9. Learner-created items (no channel item id) are included in the deck import, because they are part of the learner's copy (lines 52 to 56).
  10. An item whose content does not parse as a card payload is reported as an issue and skipped, never silently dropped (lines 53 to 60).
  11. The course import builds one module holding one lesson per item, in roster order, and the result is validated as a course spec before it is returned (lines 87 to 100).
  12. Gap: the mapping is one-way per content type. A deck channel imports as cards and a course channel as a course; nothing converts a deck into a course or the reverse.
- **Data:** none persisted here. `DeckCardDraft` (lines 43 to 51 of `import.ts`) is the shape the db layer consumes.
- **API and events:** none. The web handler calls these through `POST /api/share-channels` actions (`52-share-link-recipient-pages` SLK-104).
- **UI:** the import preview and the join flow show the counts and issues; those screens are outside this folder.
- **Repo placement:** `packages/core/src/share-channels/publish.ts`, `import.ts`. Tests: covered through `packages/core/tests/share-channels.test.ts` and the web import tests; neither file has a test of its own in the core tree.
- **Dependencies:** SHC-101 for the payload schemas, the deck and course spec types from the library modules.
- **Acceptance:**
  - [ ] Publishing a deck twice keeps the same item ids and does not bump revisions.
  - [ ] A cloze card publishes with its answers in `back`.
  - [ ] An unsupported card format is reported and not published.
  - [ ] Re-importing after a channel update refreshes card text and keeps the source key.
  - [ ] A learner-created item appears in the imported deck.
- **Test plan:** add a core test that publishes a mixed deck (basic, cloze, unsupported) and asserts the items and the reported skips, and one that imports a deck with one malformed item and asserts the issue list.
- **Sources:** `publish.ts`, `import.ts` (read, whole files).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Arabic card fronts and lesson bodies travel as strings inside the payload; flattening a lesson's sections joins Markdown text and does not insert direction marks, so an Arabic lesson keeps its own order.

### SHC-110 Collections, proposals and manifest analytics

- **Status:** AS BUILT.
- **Parent / sub-features:** SHC. Children: none.
- **What it does:** Three small pieces around the channel: a portable bundle of several channels a creator can share as one JSON, a proposal mechanism for subscribers to suggest changes the owner accepts or declines, and statistics derived from the manifest alone.
- **Rules and edge cases:**
  1. A collection is `lh-share-collection/v1` with a name and a list of channel entries (`collections.ts` line 12 to 24).
  2. `createCollection`, `upsertCollectionChannel` and `removeCollectionChannel` are pure edits over the collection value, so a host can build one without touching the network (lines 35 to 85).
  3. A collection is a snapshot, not a subscription: it travels like a manifest and each channel inside it refreshes through its own sync path (lines 5 to 9).
  4. `planCollectionSubscription` splits a collection into the channels the user does not have and the ones they already have, so pasting a collection twice subscribes nothing twice (lines 87 to 97).
  5. A proposal operation is either an upsert of `{ id, content }` or a remove of an id (lines 13 to 20 of `proposals.ts`).
  6. A proposal has a status of `open`, `accepted` or `declined` and is stored by the db layer; the core only defines the shape and the apply step (lines 22 to 39).
  7. `applyProposalOperations` works on the current version's items: a remove of an id that is not there is skipped, an upsert identical to the current item is skipped, and a proposal that changes nothing is rejected with an error instead of publishing an empty version (lines 54 to 78).
  8. An accepted proposal yields the new item list and a summary of added, updated and removed counts, which is what the owner sees before publishing (lines 80 to 100).
  9. Revisions are not assigned by the proposal: an upsert keeps the existing revision and the publish step assigns the next one (lines 70 to 75).
  10. `manifestAnalytics` derives everything from the manifest: current version, item count, lifetime added, removed and changed totals, and per-version activity oldest first (`analytics.ts` lines 8 to 74).
  11. Subscriber-side sync statistics and proposal statistics are not here; the db layer composes its own tables with this (lines 4 to 6).
  12. Gap: there is no merge of two collections and no way to keep a collection's entries in step with the channels' own versions; a collection goes stale by design.
- **Data:** `ChannelCollection`, `ChannelProposal` and `ChannelManifestAnalytics` as above. Persistence is the db layer's.
- **API and events:** none in core. The web handler exposes collection and proposal actions.
- **UI:** the collection paste and the proposal review screens are outside this folder.
- **Repo placement:** `packages/core/src/share-channels/collections.ts`, `proposals.ts`, `analytics.ts`. Tests: `share-channels-collections.test.ts`, `share-channels-proposals.test.ts`, `share-channels-analytics.test.ts`.
- **Dependencies:** SHC-101 for the manifest and item types, zod.
- **Acceptance:**
  - [ ] Pasting a collection whose channels are all subscribed plans no new subscriptions.
  - [ ] A proposal that removes an absent id and changes nothing is rejected.
  - [ ] An accepted proposal reports added, updated and removed counts that match its operations.
  - [ ] Analytics on a three-version channel reports lifetime totals across all three.
- **Test plan:** the three test files cover these modules. Add a case for a proposal with a mix of a valid upsert and an unknown remove, and one for analytics on a single-version channel.
- **Sources:** `collections.ts`, `proposals.ts`, `analytics.ts` (read, whole files).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Collection names and proposal payloads are plain strings; analytics counts items and versions, not text, so Arabic content changes nothing in the numbers.
