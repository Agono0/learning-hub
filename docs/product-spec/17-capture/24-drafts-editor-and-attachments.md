# 17.24 Drafts, editor and attachments

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover autosaved drafts, the viewer, editor basics, checklists, voice, photos and limits. Core capture is 17.1 to 17.16.

### DFT-001 Autosave drafts
- **Parent / sub-features:** DFT-000 drafts. Children DFT-002 to DFT-008.
- **What it does:** Captures in progress save as drafts every few seconds and survive crashes.
- **Rules and edge cases:**
  1. Save every 3 seconds after a change (proposal).
  2. Drafts are local first.
  3. A draft list shows unfinished items.
  4. Crash recovery offers the draft on restart.
  5. Saving never moves the cursor.
  6. Drafts older than 30 days ask before deletion.
- **Data:** `drafts` table.
- **API and events:** event `capture.draft_saved`.
- **UI:** a draft badge.
- **Repo placement:** `packages/core/src/capture/drafts.ts` (new), tests `packages/core/tests/drafts.test.ts` (new)
- **Dependencies:** ['HND-002']
- **Acceptance:**
  - [ ] 3 second save.
  - [ ] Crash recovery.
  - [ ] Cursor stable.
  - [ ] Old drafts ask.
- **Test plan:** crash test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DFT-002 Attachments viewer
- **Parent / sub-features:** DFT-001.
- **What it does:** Attached images, PDFs and audio open in an in app viewer with zoom and share.
- **Rules and edge cases:**
  1. Viewer types: image, PDF, audio.
  2. Zoom follows MAG-003.
  3. Alt text is shown and editable.
  4. Share follows CLN-001.
  5. Missing files show a restore option.
  6. Viewer is keyboard usable.
- **Data:** none.
- **API and events:** none.
- **UI:** a viewer.
- **Repo placement:** `packages/core/src/capture/viewer.ts` (new), tests `packages/core/tests/viewer.test.ts` (new)
- **Dependencies:** ['MAG-003', 'CLN-001']
- **Acceptance:**
  - [ ] Three types.
  - [ ] Alt editable.
  - [ ] Missing file option.
  - [ ] Keyboard.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DFT-003 Rich text basics in notes
- **Parent / sub-features:** DFT-001.
- **What it does:** Notes support headings, lists, bold, italic, links and quotes, with Markdown shortcuts.
- **Rules and edge cases:**
  1. Shortcuts: hash for headings, dash for lists.
  2. Pasted rich text is cleaned to this set.
  3. Plain text paste is available.
  4. Output is stored as Markdown.
  5. Screen readers get real structure.
  6. Arabic and mixed direction paragraphs work.
- **Data:** body Markdown.
- **API and events:** none.
- **UI:** an editor.
- **Repo placement:** `packages/core/src/capture/editor.ts` (new), tests `packages/core/tests/editor.test.ts` (new)
- **Dependencies:** ['VCT-002']
- **Acceptance:**
  - [ ] Set of styles.
  - [ ] Clean paste.
  - [ ] Markdown stored.
  - [ ] Mixed direction.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** each paragraph sets its own direction automatically.

### DFT-004 Checklists in captures
- **Parent / sub-features:** DFT-001.
- **What it does:** A capture can hold a checklist with items that check off and sort.
- **Rules and edge cases:**
  1. Items check with tap or key.
  2. Checked items can move to the bottom by choice.
  3. Progress shows as a count.
  4. Items can be reordered by keyboard.
  5. Checklist text is searchable.
  6. Convert to tasks is optional.
- **Data:** body structure.
- **API and events:** none.
- **UI:** a checklist block.
- **Repo placement:** `packages/core/src/capture/checklist.ts` (new), tests `packages/core/tests/checklist.test.ts` (new)
- **Dependencies:** ['CXS-001', 'SWC-005']
- **Acceptance:**
  - [ ] Check works.
  - [ ] Reorder by keyboard.
  - [ ] Count shown.
  - [ ] Searchable.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DFT-005 Voice note attach
- **Parent / sub-features:** DFT-001.
- **What it does:** A voice note can be attached to a capture with a recording indicator and a transcript on request.
- **Rules and edge cases:**
  1. Permission is asked in context.
  2. A visible and audible start cue exists.
  3. Max 10 minutes per note (proposal).
  4. Transcript is on device and optional.
  5. Delete removes the file.
  6. Recording stops on interruption and saves what exists.
- **Data:** attachment.
- **API and events:** event `capture.voice_attached`.
- **UI:** a record control.
- **Repo placement:** `packages/core/src/capture/voice-attach.ts` (new), tests `packages/core/tests/voice-attach.test.ts` (new)
- **Dependencies:** ['VOX-001']
- **Acceptance:**
  - [ ] Context permission.
  - [ ] Cue.
  - [ ] Interruption saves.
  - [ ] Delete removes.
- **Test plan:** manual.
- **Sources:** transcript quality unverified.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DFT-006 Photo attach and crop
- **Parent / sub-features:** DFT-001.
- **What it does:** A photo attached to a capture can be cropped and rotated before saving, with the original kept.
- **Rules and edge cases:**
  1. Crop and rotate are non destructive.
  2. Original is kept until the user discards.
  3. Size limits follow the file rules.
  4. Location metadata is stripped on share by default.
  5. Alt text prompt appears.
  6. Works offline.
- **Data:** attachment versions.
- **API and events:** none.
- **UI:** a crop tool.
- **Repo placement:** `packages/core/src/capture/photo.ts` (new), tests `packages/core/tests/photo.test.ts` (new)
- **Dependencies:** ['CAP-005', 'CLN-001']
- **Acceptance:**
  - [ ] Non destructive.
  - [ ] Metadata stripped on share.
  - [ ] Alt prompt.
  - [ ] Offline.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DFT-007 Word count and limits
- **Parent / sub-features:** DFT-001.
- **What it does:** The editor shows counts and warns near limits for body size.
- **Rules and edge cases:**
  1. Counts: words and characters.
  2. Limit is 100,000 characters per note (proposal).
  3. Warning at 90 percent.
  4. Paste over limit asks to split.
  5. Counts update without lag.
  6. Arabic words are counted by spaces.
- **Data:** none.
- **API and events:** none.
- **UI:** a count line.
- **Repo placement:** `packages/core/src/capture/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** ['DFT-003']
- **Acceptance:**
  - [ ] Counts shown.
  - [ ] Warning.
  - [ ] Split offered.
  - [ ] Arabic counted.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** word counting uses whitespace splitting; limits noted.

### DFT-008 Editor test suite
- **Parent / sub-features:** DFT-001.
- **What it does:** Editor behaviors are covered by tests including mixed direction text and paste cases.
- **Rules and edge cases:**
  1. Paste cases: Word, web, plain.
  2. Mixed Arabic and English lines.
  3. Undo and redo across autosave.
  4. Composition input.
  5. Large note performance.
  6. Results counted from real runs.
- **Data:** tests.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/editor-tests.ts` (new), tests `packages/core/tests/editor-tests.test.ts` (new)
- **Dependencies:** ['DFT-003']
- **Acceptance:**
  - [ ] Paste cases.
  - [ ] Mixed text.
  - [ ] Undo across save.
  - [ ] Large note.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
