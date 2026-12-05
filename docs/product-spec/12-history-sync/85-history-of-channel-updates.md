# 12.85 History of channel updates

Repo facts checked at commit 37105ab by reading MergeResultSchema, applyChannelUpdate and acceptChannelVersion in packages/core/src/share-channels/engine.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-910 The six numbers after an update

- **Parent / sub-features:** parent HIS-123, children HIS-910.1 to HIS-910.2
- **What it does:** Lists what an apply reports to the member.
- **Rules and edge cases:**
  1. The result has addedCount, updatedCount, removedCount, conflictCount, conflicts and newVersion.
  2. The counts are whole numbers from 0.
  3. newVersion is the version that was applied.
  4. conflicts holds item ids, not content.
  5. The result schema rejects negative or decimal counts.
  6. A test asserts the schema rejects -1.
- **Data:** none.
- **API and events:** MergeResultSchema.
- **UI:** a summary line after update.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] Six fields.
  - [ ] No negatives.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts defines MergeResultSchema; no summary UI.
- **Arabic and RTL:** Numbers follow the locale.

### HIS-911 Accepting the publisher's version

- **Parent / sub-features:** parent HIS-910, children HIS-911.1 to HIS-911.2
- **What it does:** Describes the explicit accept after a conflict.
- **Rules and edge cases:**
  1. acceptChannelVersion takes one local item and the version.
  2. It sets channelContent, channelRevision and localContent from the incoming item.
  3. learnerState is kept.
  4. A learner created item is returned as it is.
  5. An item the version no longer holds is returned as it is.
  6. A test asserts both no op cases.
- **Data:** none.
- **API and events:** acceptChannelVersion.
- **UI:** a use publisher version button.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** HIS-910
- **Acceptance:**
  - [ ] Content replaced.
  - [ ] No ops safe.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts acceptChannelVersion exists; no button.
- **Arabic and RTL:** Button text is translated.

### HIS-912 Replaced edits are not saved

- **Parent / sub-features:** parent HIS-911, children HIS-912.1 to HIS-912.2
- **What it does:** States the cost of accepting.
- **Rules and edge cases:**
  1. After accept the learner's edited content is gone from the item.
  2. No copy of the old content is kept by this function.
  3. A caller that wants undo must store it first (proposal).
  4. The item's revision then matches the channel, so no conflict returns.
  5. A confirm step before replacing is proposed.
  6. A test asserts the old content is absent after accept.
- **Data:** none.
- **API and events:** none.
- **UI:** a confirm dialog that shows both versions.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** HIS-911
- **Acceptance:**
  - [ ] No copy.
  - [ ] Confirm.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the function replaces content without a copy; confirm and undo are not built.
- **Arabic and RTL:** Dialog keeps both directions.

### HIS-913 Edit detection by text compare

- **Parent / sub-features:** parent HIS-910, children HIS-913.1 to HIS-913.2
- **What it does:** States how an edit is detected.
- **Rules and edge cases:**
  1. Diverged means channelContent is not null and its JSON text differs from localContent.
  2. A null channelContent means never diverged.
  3. Key order matters, so a reordered but equal object counts as an edit.
  4. A learner who retypes the same text is not diverged.
  5. The compare ignores revision numbers.
  6. A test asserts that a key reorder counts as divergence.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** HIS-910
- **Acceptance:**
  - [ ] Text compare.
  - [ ] Null safe.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts contentEquals uses JSON.stringify.
- **Arabic and RTL:** None.

### HIS-914 Applying an old version

- **Parent / sub-features:** parent HIS-910, children HIS-914.1 to HIS-914.2
- **What it does:** States what an older version does.
- **Rules and edge cases:**
  1. Revisions only move forward, so an older version's revisions are not greater.
  2. Such items are skipped and not counted.
  3. Items missing from the older version are counted as removed.
  4. newVersion reports the older number.
  5. The caller must decide not to apply older versions (proposal).
  6. A test asserts removedCount rises for items added later.
- **Data:** none.
- **API and events:** newVersion.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** HIS-910
- **Acceptance:**
  - [ ] Skip when older.
  - [ ] Caller guards.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] engine.ts has no guard on version order; the callers' check is not read.
- **Arabic and RTL:** None.

### HIS-915 Update with no change at all

- **Parent / sub-features:** parent HIS-910, children HIS-915.1 to HIS-915.2
- **What it does:** States the empty result.
- **Rules and edge cases:**
  1. When every item is skipped or learner made, all counts are 0.
  2. conflicts is empty.
  3. newVersion is still the applied version.
  4. The member should see no change message (proposal).
  5. An update with only removed items shows removedCount alone.
  6. A test asserts the empty result.
- **Data:** none.
- **API and events:** MergeResult.
- **UI:** a no changes message.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** HIS-910
- **Acceptance:**
  - [ ] All zero.
  - [ ] Clear message.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts returns zeros; message proposed.
- **Arabic and RTL:** Message is translated.
