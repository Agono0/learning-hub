# 09.169 Proposal operations

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/proposals.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1720 Proposal operations

- **Parent / sub-features:** parent COL-1700, children COL-1720.1 to COL-1720.2
- **What it does:** States the two operation kinds.
- **Rules and edge cases:**
  1. An upsert carries an item with a non empty id and a content object.
  2. A remove carries a non empty item id.
  3. The kind decides the shape, checked as a discriminated union.
  4. A proposal needs 1 to 500 operations.
  5. Revisions are not sent; they are set on publish.
  6. A test asserts a remove without an id is refused.
- **Data:** operations.
- **API and events:** ProposalOperationSchema.
- **UI:** operation.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Two kinds.
  - [ ] 1 to 500.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] proposals.ts defines the schema.
- **Arabic and RTL:** None.

### COL-1721 The proposal record limits

- **Parent / sub-features:** parent COL-1720, children COL-1721.1 to COL-1721.2
- **What it does:** States the field limits of a proposal.
- **Rules and edge cases:**
  1. The author handle is 1 to 50 characters and the title 1 to 200.
  2. The note is up to 2000 characters and defaults to empty.
  3. The base version is a positive integer.
  4. The status defaults to open.
  5. The accepted version is a positive integer when present.
  6. A test asserts a 201 character title is refused.
- **Data:** proposal.
- **API and events:** ChannelProposalSchema.
- **UI:** record.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`
- **Dependencies:** COL-1720
- **Acceptance:**
  - [ ] Same limits.
  - [ ] Defaults.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] ChannelProposalSchema has these limits.
- **Arabic and RTL:** Limits count characters.

### COL-1722 How operations apply

- **Parent / sub-features:** parent COL-1720, children COL-1722.1 to COL-1722.2
- **What it does:** States the apply rule.
- **Rules and edge cases:**
  1. Operations apply onto the items of the current version.
  2. A remove of an unknown id does nothing and does not count as a change.
  3. An upsert identical in content to the current item is skipped.
  4. An upsert of a known id keeps its revision number; a new id starts at revision 1.
  5. The publish step later assigns the new revisions.
  6. A test asserts the revision rule.
- **Data:** items.
- **API and events:** applyProposalOperations.
- **UI:** items.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`
- **Dependencies:** COL-1720
- **Acceptance:**
  - [ ] Skips noop.
  - [ ] Keeps revision.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the loop does this.
- **Arabic and RTL:** None.

### COL-1723 A proposal that changes nothing

- **Parent / sub-features:** parent COL-1722, children COL-1723.1 to COL-1723.2
- **What it does:** States the rejection.
- **Rules and edge cases:**
  1. If no operation changes anything, the result is ok false with proposal changes nothing.
  2. Create refuses it and stores nothing.
  3. An accept refuses it too and leaves the proposal open.
  4. A manifest with no current version returns current version not found in manifest.
  5. Both texts are English and carry no code.
  6. A test asserts both texts.
- **Data:** none.
- **API and events:** applyProposalOperations.
- **UI:** error text.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`
- **Dependencies:** COL-1722
- **Acceptance:**
  - [ ] Two errors.
  - [ ] No code.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the function returns these errors.
- **Arabic and RTL:** None.

### COL-1724 The change summary

- **Parent / sub-features:** parent COL-1722, children COL-1724.1 to COL-1724.2
- **What it does:** States the summary counts.
- **Rules and edge cases:**
  1. Added counts items not in the current version.
  2. Updated counts items whose content text differs.
  3. Removed counts current items that are gone.
  4. The content compare is on JSON text, so key order counts as a change.
  5. The summary is returned but the store code does not keep it.
  6. A test asserts the key order case.
- **Data:** summary.
- **API and events:** applyProposalOperations.
- **UI:** summary.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`
- **Dependencies:** COL-1722
- **Acceptance:**
  - [ ] Three counts.
  - [ ] Not stored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the summary is built; the store ignores it.
- **Arabic and RTL:** None.

### COL-1725 Order of items after a proposal

- **Parent / sub-features:** parent COL-1722, children COL-1725.1 to COL-1725.2
- **What it does:** States the item order.
- **Rules and edge cases:**
  1. Items keep the map order: current items in order, new ones at the end.
  2. A changed item keeps its place.
  3. A removed item leaves a gap that closes.
  4. The publisher's order of a library publish is not kept after a proposal (proposal: keep a position).
  5. The order shown to subscribers is the manifest order.
  6. A test asserts that a new item is last.
- **Data:** items.
- **API and events:** applyProposalOperations.
- **UI:** items.
- **Repo placement:** `packages/core/src/share-channels/proposals.ts`
- **Dependencies:** COL-1722
- **Acceptance:**
  - [ ] New last.
  - [ ] Order kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] a Map keeps insertion order.
- **Arabic and RTL:** None.
