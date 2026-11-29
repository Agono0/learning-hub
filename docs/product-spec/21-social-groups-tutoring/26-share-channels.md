# 21.26 Share channels for decks and courses

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/share-channels/engine.ts` (632 lines): visibility `link` or `invite` (line 50), content type `deck` or `course` (line 53), `ChannelItemSchema` (line 57) with a publisher assigned id never reused, bounded content (bytes, depth and node count measured by `measureJson`) and a monotonic revision, `ChannelVersionSchema` (line 80) with a changelog up to 500 characters and a checksum, `ChannelManifestSchema` (line 91) with `schema` set to lh-share/v2, a title up to 200, a description up to 1000, an author handle up to 50 that the comment says is never a real name, and a cumulative size cap over all versions, `SubscriptionSchema` (line 122) with local version and last sync, `LocalItemSchema` and `MergeResultSchema`. The numeric MAX\_\* values were not read, so they are `[unverified]`. Channels carry content, never learner data, and nothing is paid.

### SOC-2413 A channel manifest is bounded on every side

- **Parent / sub-features:** SOC-2301 area 21.
- **What it does:** A published channel cannot grow without limit.
- **Rules and edge cases:**
  - 1. 1. Item content is measured for bytes, depth and node count, and a value over any bound is refused with the reason.
  - 2. 2. A version holds at most a set number of items, `MAX_ITEMS_PER_VERSION`, value `[unverified]`.
  - 3. 3. A manifest holds at most a set number of versions, value `[unverified]`.
  - 4. 4. The total content across all versions is capped at the wire body cap, so many under-cap items cannot add up.
  - 5. 5. A manifest that exceeds the total fails with the message manifest content exceeds the total size cap.
  - 6. 6. A failed manifest is not partly stored.
  - 7. 7. A publisher sees which bound failed.
  - 8. 8. A test builds a manifest just over the total and asserts that message.
- **Data:** the manifest.
- **API and events:** none new. Events: `channel.publish.refused` (`new`).
- **UI:** a publish error with the bound named.
- **Repo placement:** `packages/core/src/share-channels/engine.ts:91`.
- **Dependencies:** SOC-2301.
- **Acceptance:**
  - [ ] Every bound is enforced.
  - [ ] A failed manifest is not stored.
- **Test plan:** a total-cap test; a depth test; a node-count test.
- **Sources:** `packages/core/src/share-channels/engine.ts:57` and `:91`.
- **Baseline:** `[x]` the bounds exist, numeric values `[unverified]`.
- **Arabic and RTL:** Error text is bilingual.

### SOC-2414 The author is a handle, never a name

- **Parent / sub-features:** SOC-2413.
- **What it does:** A channel shows a chosen handle and no real identity.
- **Rules and edge cases:**
  - 1. 1. `authorHandle` is 1 to 50 characters.
  - 2. 2. The comment states it is learner chosen and never a real name.
  - 3. 3. The app does not fill it from the account or the device.
  - 4. 4. A handle that looks like an email address is refused, `proposal`.
  - 5. 5. A handle can be changed in a new version.
  - 6. 6. A handle is not unique and gives no authority.
  - 7. 7. A subscriber sees the handle and the channel id only.
  - 8. 8. A test publishes with an email-shaped handle and asserts refusal.
- **Data:** the handle on the manifest.
- **API and events:** none.
- **UI:** a handle field with its rule shown.
- **Repo placement:** `packages/core/src/share-channels/engine.ts:91`.
- **Dependencies:** SOC-2413.
- **Acceptance:**
  - [ ] No identity is auto filled.
  - [ ] Email-shaped handles are refused.
- **Test plan:** an auto-fill test; an email-shape test; a length test.
- **Sources:** `packages/core/src/share-channels/engine.ts:91`.
- **Baseline:** `[~]` the field exists, the email rule is a proposal.
- **Arabic and RTL:** A handle can be Arabic and is shown isolated.

### SOC-2415 Link and invite channels

- **Parent / sub-features:** SOC-2413.
- **What it does:** A channel is reachable by link or by invite, and the choice is shown to the publisher before publishing.
- **Rules and edge cases:**
  - 1. 1. Visibility is one of link or invite.
  - 2. 2. A link channel can be opened by anyone with the link, and the screen says so.
  - 3. 3. An invite channel needs an invite, and how invites work is stated, `[unverified]` since not read.
  - 4. 4. Changing visibility is a new version.
  - 5. 5. A link channel is never listed in any directory.
  - 6. 6. A publisher can unpublish a channel and subscribers keep their local copy.
  - 7. 7. Subscribers are told once a channel was unpublished.
  - 8. 8. A test unpublishes and asserts local copies remain.
- **Data:** visibility on the manifest.
- **API and events:** none. Events: `channel.unpublished` (`new`).
- **UI:** a visibility choice and an unpublish action.
- **Repo placement:** `packages/core/src/share-channels/engine.ts:50`.
- **Dependencies:** SOC-2413.
- **Acceptance:**
  - [ ] The audience is stated before publishing.
  - [ ] Local copies survive unpublishing.
- **Test plan:** a copy-survives test; a no-directory test; a visibility-change test.
- **Sources:** `packages/core/src/share-channels/engine.ts:50`.
- **Baseline:** `[x]` the enum exists, flows `[unverified]`.
- **Arabic and RTL:** The audience statement is in both languages.

### SOC-2416 Subscribing and the local version

- **Parent / sub-features:** SOC-2413.
- **What it does:** A subscriber holds a local version and syncs on request.
- **Rules and edge cases:**
  - 1. 1. A subscription stores channel id, local version, subscribed time and last sync time.
  - 2. 2. Last sync is null until the first sync.
  - 3. 3. A sync fetches the manifest and compares the current version to the local one.
  - 4. 4. A sync that fails keeps the local version.
  - 5. 5. A sync never runs without the learner's action or a stated setting.
  - 6. 6. A subscriber can unsubscribe and keep or remove the content.
  - 7. 7. Unsubscribe says which.
  - 8. 8. A test syncs against a failing source and asserts the local version is unchanged.
- **Data:** the subscription row.
- **API and events:** fetch of the manifest URL.
- **UI:** a subscribe and sync control.
- **Repo placement:** `packages/core/src/share-channels/engine.ts:122`.
- **Dependencies:** SOC-2413.
- **Acceptance:**
  - [ ] A failed sync keeps the local version.
  - [ ] Unsubscribe states keep or remove.
- **Test plan:** a failing-sync test; a null-sync test; an unsubscribe test.
- **Sources:** `packages/core/src/share-channels/engine.ts:122`.
- **Baseline:** `[x]` the shape exists.
- **Arabic and RTL:** Controls mirror.

### SOC-2417 Merging a new version into local items

- **Parent / sub-features:** SOC-2413.
- **What it does:** An update never overwrites a learner's own edits without a choice.
- **Rules and edge cases:**
  - 1. 1. A merge compares publisher items with local items by id and revision.
  - 2. 2. An item the learner did not change takes the new revision.
  - 3. 3. An item the learner changed is kept and the conflict is listed.
  - 4. 4. A removed publisher item is listed and the learner chooses to keep or remove.
  - 5. 5. A merge result has counts of each kind.
  - 6. 6. No item is deleted without the learner choosing.
  - 7. 7. A merge can be cancelled before it commits.
  - 8. 8. A test changes one item locally, updates the channel, and asserts it is kept and listed.
- **Data:** a merge result held in memory.
- **API and events:** none.
- **UI:** a conflict list.
- **Repo placement:** `packages/core/src/share-channels/engine.ts:147`.
- **Dependencies:** SOC-2413.
- **Acceptance:**
  - [ ] Local edits are kept.
  - [ ] Removals need a choice.
- **Test plan:** a conflict test; a removal test; a cancel test.
- **Sources:** `packages/core/src/share-channels/engine.ts:132` and `:147`.
- **Baseline:** `[~]` `LocalItemSchema` and `MergeResultSchema` exist, rules `[unverified]`.
- **Arabic and RTL:** The conflict list mirrors.

### SOC-2418 Integrity of a channel version

- **Parent / sub-features:** SOC-2413.
- **What it does:** A version carries a checksum that is verified before use.
- **Rules and edge cases:**
  - 1. 1. Every version has a checksum of at least 4 characters over its items.
  - 2. 2. A version whose checksum does not match is refused.
  - 3. 3. A refusal tells the learner the update was damaged and kept nothing.
  - 4. 4. The checksum is not a signature and says nothing about who published, and the help says so.
  - 5. 5. A refused version does not move the local version.
  - 6. 6. A retry is allowed.
  - 7. 7. The checksum algorithm is named in the spec after reading, `[unverified]` here.
  - 8. 8. A test alters one item and asserts refusal.
- **Data:** none.
- **API and events:** none. Events: `channel.version.refused` (`new`).
- **UI:** an update damaged notice.
- **Repo placement:** `packages/core/src/share-channels/engine.ts:80`.
- **Dependencies:** SOC-2413.
- **Acceptance:**
  - [ ] A bad checksum is refused.
  - [ ] The help states what it does not prove.
- **Test plan:** an altered-item test; a retry test; a no-move test.
- **Sources:** `packages/core/src/share-channels/engine.ts:80`.
- **Baseline:** `[~]` the field exists, verification `[unverified]`.
- **Arabic and RTL:** The notice is in both languages.
