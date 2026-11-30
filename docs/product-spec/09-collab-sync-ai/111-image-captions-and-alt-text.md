# 09.111 Image captions and alt text

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Alt text is a hidden description for assistive tools.

### COL-1140 Image caption

- **Parent / sub-features:** parent COL-010, children COL-1140.1 to COL-1140.2
- **What it does:** Adds a visible caption under an image in a shared page.
- **Rules and edge cases:**
  1. A caption is plain text up to 300 characters (proposal).
  2. The caption is part of the image block.
  3. Any editor can edit it.
  4. Edits merge as one text field.
  5. Captions pass the content safety filter in packages/core/src/online/index.ts.
  6. A test asserts the 300 character cap.
- **Data:** caption field; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/blocks/:id` field `caption`.
- **UI:** a caption line.
- **Repo placement:** `packages/core/src/media/caption.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Filter runs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] filterContentSafety exists; no captions.
- **Arabic and RTL:** Captions take their own direction.

### COL-1141 Alt text

- **Parent / sub-features:** parent COL-1140, children COL-1141.1 to COL-1141.2
- **What it does:** Adds a hidden description for screen readers.
- **Rules and edge cases:**
  1. Alt text is up to 500 characters (proposal).
  2. An image without alt text shows a prompt to the editor.
  3. A decorative flag removes the need for alt text.
  4. Alt text is read as plain text.
  5. Alt text is included in search for members.
  6. A test asserts that decorative images need no alt text.
- **Data:** alt field and decorative flag; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/blocks/:id` field `alt`.
- **UI:** an alt field.
- **Repo placement:** `packages/core/src/media/alt.ts` (new)
- **Dependencies:** COL-1140
- **Acceptance:**
  - [ ] Prompt shown.
  - [ ] Decorative skips.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No alt text exists.
- **Arabic and RTL:** Alt text is stored in the page language and may differ per member language later.

### COL-1142 Missing alt report

- **Parent / sub-features:** parent COL-1140, children COL-1142.1 to COL-1142.2
- **What it does:** Lists images that lack alt text.
- **Rules and edge cases:**
  1. The report lists images without alt text and not decorative.
  2. It shows a thumbnail and the page.
  3. It is visible to editors.
  4. It does not block saving or sharing.
  5. The list updates within 5 seconds of an edit.
  6. A test asserts that saving is not blocked.
- **Data:** none.
- **API and events:** `GET /api/workspaces/:id/missing-alt`.
- **UI:** a report list.
- **Repo placement:** `packages/core/src/media/missing-alt.ts` (new)
- **Dependencies:** COL-1141
- **Acceptance:**
  - [ ] List right.
  - [ ] No block.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No report exists.
- **Arabic and RTL:** The list order flips in RTL.

### COL-1143 Caption and alt merge

- **Parent / sub-features:** parent COL-1140, children COL-1143.1 to COL-1143.2
- **What it does:** States how concurrent edits resolve.
- **Rules and edge cases:**
  1. Caption and alt are separate fields.
  2. Each merges by last writer.
  3. An image replaced by one editor keeps the caption unless cleared.
  4. A replaced image asks whether to keep alt text.
  5. Deleted images drop both fields.
  6. A test asserts that replace keeps the caption.
- **Data:** none.
- **API and events:** none.
- **UI:** a keep prompt.
- **Repo placement:** `packages/core/src/media/caption-merge.ts` (new)
- **Dependencies:** COL-1140
- **Acceptance:**
  - [ ] Fields separate.
  - [ ] Replace keeps caption.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No merge exists.
- **Arabic and RTL:** None.

### COL-1144 Caption export

- **Parent / sub-features:** parent COL-1140, children COL-1144.1 to COL-1144.2
- **What it does:** States how captions leave the app.
- **Rules and edge cases:**
  1. Exports to PDF and web print the caption under the image.
  2. Alt text is written to the matching export attribute.
  3. A missing caption leaves no empty line.
  4. Long captions wrap and never overflow the page.
  5. Right to left captions align right.
  6. A test asserts that missing captions leave no empty line.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/media/caption-export.ts` (new)
- **Dependencies:** COL-1140
- **Acceptance:**
  - [ ] Print shows caption.
  - [ ] Alt exported.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No caption export exists.
- **Arabic and RTL:** Alignment follows the caption direction.

### COL-1145 Caption and young mode

- **Parent / sub-features:** parent COL-1140, children COL-1145.1 to COL-1145.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. Young members can add captions only on pages they can edit.
  2. Captions pass the content safety filter.
  3. A blocked caption is not saved.
  4. A teacher can clear any caption.
  5. Clearing is logged.
  6. A test asserts that blocked captions are not saved.
- **Data:** none.
- **API and events:** error code `caption_blocked`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/media/caption-policy.ts` (new)
- **Dependencies:** COL-1140
- **Acceptance:**
  - [ ] Filter applies.
  - [ ] Clear logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No caption policy exists.
- **Arabic and RTL:** Filter covers Arabic.
