# 17.24 Drafts, editor and attachments

**Status:** reachable - `apps/web/src/lib/api.ts` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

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
- **Dependencies:** HND-002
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
- **Dependencies:** MAG-003, CLN-001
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
- **Dependencies:** VCT-002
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
- **Dependencies:** CXS-001, SWC-005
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
- **Dependencies:** VOX-001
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
- **Dependencies:** CAP-005, CLN-001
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
- **What it does:** Counts and limits for the body of a note or idea. The real limit today is not a character count: it is the size of the whole request, 1 MiB, and over that the server answers 413 with no explanation the editor can show. This entry sets a visible limit below it.
- **Rules and edge cases:**
  1. Verified: the notes route accepts `content` as any string and the ideas route the same; the database columns are plain text with no check, so the only limit is the request body cap of 1048576 bytes (1 MiB) counted in UTF-8 bytes of the whole JSON, which includes the title, fields and tags and the quoting of the text.
  2. Verified: a body over the cap fails with status 413 and the message 'Request body too large' before the JSON is parsed; the editor has no handler for it in the code read (the screens were not read, so this is unverified for the web editor), so a user who pastes a very long text may see a generic failure.
  3. Verified: because the cap counts bytes and not characters, Arabic text (2 bytes per letter in UTF-8) reaches it at about half the character count of Latin text: about 524,000 Arabic letters against 1,048,000 Latin letters, before the JSON escaping of quotes and line breaks, which adds more (arithmetic from the cap, not run).
  4. Rule: the editor limit is 200,000 characters (proposal, about 20 percent of the cap for 2 byte text with escaping margin); the count line shows characters and words, and turns into a warning at 90 percent (180,000) and an error at 100 percent.
  5. Rule: the save checks the encoded size, not only the characters: `new TextEncoder().encode(JSON.stringify(payload)).length` must be under 900,000 bytes (proposal, leaving 148,576 bytes margin); a payload over it is refused in the editor before the request with the message 'This note is too long to save. Split it.'
  6. Rule: a 413 from the server is shown with that same message and the text stays in the editor and in the local draft; nothing is lost and nothing is cut.
  7. Rule: a paste that would pass the limit is not inserted: the editor asks 'Split into notes of about N characters?' and the split is at paragraph breaks, never inside a word or inside an Arabic word joined by a zero width joiner; each part gets the title plus ' (2/3)'.
  8. Rule: words are counted by splitting on white space, including the no break space and the Arabic comma and full stop as separators when attached to a word; code blocks count by their text; a markdown link counts its label; counts are computed on the text with markdown marks stripped for words and on the raw text for characters.
  9. Rule: the count updates within one frame for texts up to 50,000 characters and is debounced to 250 ms above that, so typing never waits on the count.
- **Data:** No new stored field. The two limits live as constants in core (`NOTE_MAX_CHARS` 200000, `NOTE_MAX_BYTES` 900000), proposed.
- **API and events:** Existing `POST /api/notes`, `POST /api/ideas` and the note update route; proposed: the routes return 413 with `{ error, maxBytes }` so the editor can show the limit.
- **UI:** A count line with words and characters, a warning style at 90 percent, an error style at the limit and the split prompt for pastes.
- **Repo placement:** `packages/core/src/capture/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** DFT-003
- **Acceptance:**
  - [ ] A note of 180,000 characters shows the warning; 200,001 shows the error and blocks save.
  - [ ] An Arabic note of 450,000 letters is refused by the byte check before the request, with the split message.
  - [ ] A server 413 shows the same message and keeps the text.
  - [ ] Pasting 300,000 characters offers a split at paragraph breaks into 2 parts titled (1/2) and (2/2).
  - [ ] `مرحبا بالعالم` counts as 2 words and 13 characters.
  - [ ] Typing in a 50,000 character note does not lag the count.
- **Test plan:** Tests (core counters and web editor, new): `body_cap_1_mib_returns_413_today` (documents, request over 1048576 bytes), `no_content_length_check_in_schema_today` (documents), `byte_size_arabic_is_double_latin`, `count_words_white_space_and_nbsp`, `count_words_arabic_example_2_words_13_chars`, `count_words_markdown_link_label`, `warn_at_180000_error_at_200001`, `payload_over_900000_bytes_refused_before_request`, `server_413_message_shown_text_kept`, `paste_over_limit_offers_split`, `split_at_paragraph_not_inside_word`, `split_titles_2_of_3_format`, `count_debounced_over_50000_chars`, `local_draft_kept_after_refusal`.
- **Sources:** `apps/web/src/lib/api.ts` (`DEFAULT_JSON_BODY_BYTES` = 1048576 at line 86, `readBodyText` and `readJson`, answering 413 'Request body too large' before parsing), `apps/web/src/server/handlers/notes/route.ts` (`createNoteSchema`: `content` is an optional string with no length limit), `apps/web/src/server/handlers/ideas/route.ts` (same for ideas) and `packages/db/src/schema.ts` (`notes.content` and `ideas.content` are unbounded text); all by reading, none run.
- **Baseline:** `[~]` a hard request cap of 1 MiB with a 413 exists (read); the editor limits, the byte check, the warning, the split prompt, word counting and the 413 message handling are `[ ]`; stated limits are proposals; the web editor was not read.
- **Arabic and RTL:** Arabic text uses 2 bytes per letter, so the byte check matters more than the character count; the split never cuts inside a word and keeps joiners; the count line shows Arabic Indic digits when that interface setting is on.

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
- **Dependencies:** DFT-003
- **Acceptance:**
  - [ ] Paste cases.
  - [ ] Mixed text.
  - [ ] Undo across save.
  - [ ] Large note.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
