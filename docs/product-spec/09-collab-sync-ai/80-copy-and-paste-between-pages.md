# 09.80 Copy and paste between shared pages

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/engine.ts` (`MAX_CONTENT_DEPTH` 32, `MAX_CONTENT_NODES` 100,000) and COL-100 (what an AI request may include) for the permission style. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Content copied from one workspace page into another carries rules about who may see it.

### COL-830 What a copy carries

- **Parent / sub-features:** parent COL-110, children COL-830.1 to COL-830.2
- **What it does:** States what the clipboard holds from a shared page.
- **Rules and edge cases:**
  1. A copy carries text, formatting, links and attachment references, not member names or comments.
  2. A copy of up to 100,000 nodes and depth 32 is accepted; a larger selection is refused with the limit named.
  3. The copy records the source page id and workspace id in a private marker.
  4. The marker is removed when pasting into an outside app.
  5. Copying from a page the member can only read is allowed unless the workspace turns copy off.
  6. A test asserts the node and depth limits.
- **Data:** a clipboard marker; no stored rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/clipboard/copy.ts` (new).
- **Dependencies:** COL-110
- **Acceptance:**
  - [ ] Limits hold.
  - [ ] Marker stays private.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The node and depth constants exist in `packages/core/src/share-channels/engine.ts`; clipboard copy does not use them.
- **Arabic and RTL:** Pasted text keeps its direction.

### COL-831 Pasting in the same workspace

- **Parent / sub-features:** parent COL-830, children COL-831.1 to COL-831.2
- **What it does:** States same-workspace pastes.
- **Rules and edge cases:**
  1. Attachments are linked, not duplicated, when the target page is in the same workspace.
  2. Internal links keep working.
  3. The paste records the source page id in the card or block edit row (HIS-500).
  4. A member who cannot read the source still sees the pasted copy, because it is content now.
  5. Comments and flags are not carried.
  6. A test asserts that attachments are linked.
- **Data:** none.
- **API and events:** none.
- **UI:** a paste summary toast.
- **Repo placement:** `packages/core/src/clipboard/paste-same.ts` (new).
- **Dependencies:** COL-830, HIS-500
- **Acceptance:**
  - [ ] Attachments are linked.
  - [ ] No comments carried.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No paste rule exists.
- **Arabic and RTL:** None.

### COL-832 Pasting across workspaces

- **Parent / sub-features:** parent COL-830, children COL-832.1 to COL-832.2
- **What it does:** States cross-workspace pastes.
- **Rules and edge cases:**
  1. Internal links to pages the target members cannot read become plain text.
  2. Attachments are copied if the member can read them and the target quota allows (COL-242).
  3. A mention of a person becomes plain text with the name.
  4. Glossary links become plain text unless the term exists by name (COL-662).
  5. The member sees a summary of what was converted.
  6. A test asserts mention and link conversion.
- **Data:** none.
- **API and events:** none.
- **UI:** a conversion summary.
- **Repo placement:** `packages/core/src/clipboard/paste-cross.ts` (new).
- **Dependencies:** COL-830, COL-242, COL-662
- **Acceptance:**
  - [ ] Links and mentions convert.
  - [ ] Summary shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cross paste rule exists.
- **Arabic and RTL:** Names keep their direction.

### COL-833 Workspace copy controls

- **Parent / sub-features:** parent COL-830, children COL-833.1 to COL-833.2
- **What it does:** States the owner switch.
- **Rules and edge cases:**
  1. Owners can turn copy off for readers of a workspace.
  2. With copy off, the copy action is hidden and the paste of already copied content still works.
  3. Editors and owners can always copy.
  4. The setting is recorded (HIS-220).
  5. Copy off is not a security boundary and the setting text says so.
  6. A test asserts that editors can copy.
- **Data:** a workspace flag.
- **API and events:** none.
- **UI:** a switch in settings.
- **Repo placement:** `packages/core/src/clipboard/controls.ts` (new).
- **Dependencies:** COL-830, HIS-220
- **Acceptance:**
  - [ ] Switch works.
  - [ ] Honest label.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No copy control exists.
- **Arabic and RTL:** The label is Arabic-ready.

### COL-834 Large and mixed pastes

- **Parent / sub-features:** parent COL-830, children COL-834.1 to COL-834.2
- **What it does:** States failure cases.
- **Rules and edge cases:**
  1. A paste over the limits inserts nothing and says why.
  2. A paste of mixed right-to-left and left-to-right text keeps each run's direction.
  3. A paste with embedded scripts is stripped to plain content.
  4. A paste is one undo step (HIS-011).
  5. A failed paste leaves the page unchanged.
  6. A test asserts that the paste is one undo step.
- **Data:** none.
- **API and events:** none.
- **UI:** an error message.
- **Repo placement:** `packages/core/src/clipboard/paste-limits.ts` (new).
- **Dependencies:** COL-830, HIS-011
- **Acceptance:**
  - [ ] Limits refuse cleanly.
  - [ ] One undo step.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The undo step rule exists in HIS-011; paste is not covered.
- **Arabic and RTL:** Mixed direction runs are preserved.

### COL-835 Paste attribution

- **Parent / sub-features:** parent COL-830, children COL-835.1 to COL-835.2
- **What it does:** States credit and provenance.
- **Rules and edge cases:**
  1. A paste marks its blocks as copied with the source page title at paste time, when the member can read it.
  2. A block copied from a page the viewer cannot read shows the mark without the title.
  3. The mark can be removed by editors.
  4. Marks are not exported unless chosen.
  5. Deleting the source never changes the pasted block.
  6. A test asserts that deletion of the source is harmless.
- **Data:** a provenance field on blocks.
- **API and events:** none.
- **UI:** a small source mark.
- **Repo placement:** `packages/core/src/clipboard/provenance.ts` (new).
- **Dependencies:** COL-830
- **Acceptance:**
  - [ ] Marks respect read access.
  - [ ] Deleting source is harmless.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No provenance exists.
- **Arabic and RTL:** The mark sits on the start side.
