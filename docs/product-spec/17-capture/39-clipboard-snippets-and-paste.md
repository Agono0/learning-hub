# 17.39 Clipboard, snippets and paste

**Status:** reachable - `apps/web/src/components/tasks/AddTaskBar.tsx` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover local clipboard history, paste capture, snippets, paste rules, copy as citation, drag in and clipboard tests. Core capture is 17.1 to 17.16.

### CBH-001 Local clipboard history for capture

- **Parent / sub-features:** CBH-000 clipboard history. Children CBH-002 to CBH-008.
- **What it does:** An opt in history keeps the last 20 items the user copied inside the app, never reading the system clipboard in the background.
- **Rules and edge cases:**
  1. Off by default.
  2. Only copies made inside the app are kept.
  3. 20 items, text only.
  4. Items expire after 60 minutes (proposal).
  5. Clear all is one action.
  6. Items are never synced.
- **Data:** memory only.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/capture/clip-history.ts` (new), tests `packages/core/tests/clip-history.test.ts` (new)
- **Dependencies:** LKS-006
- **Acceptance:**
  - [ ] Off default.
  - [ ] In app copies only.
  - [ ] Expiry.
  - [ ] Never synced.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-002 Paste as capture

- **Parent / sub-features:** CBH-001.
- **What it does:** Paste as capture. Two paste paths already exist and this entry specifies the rules the third (the general capture paste) must share with them. Task bar paste: a multi-line paste or a one line paste that starts with a list marker creates one task per line with no preview and no confirmation. Reading paste: a JSON body with a title and text creates a source of kind `paste`. Neither shows a preview, a length or a sensitive pattern warning, and neither is a capture inbox paste.
- **Rules and edge cases:**
  1. Verified: the task bar intercepts the paste event only when `isMarkdownPaste(text)` is true: the text has a line break, or it is one line starting with `-`, `*`, `+`, a number and a dot or bracket, followed by space; a one line sentence is left to the normal input. Tests in the repo cover: two lines, '- a' and '- b', '- only one', '1) first', '* star', a plain sentence with tags, and the empty string.
  2. Verified: the paste then calls `preventDefault` and creates the tasks at once: each draft task from `markdownToTaskDrafts`, then each of its subtasks, one request per line in sequence (the parser keeps at most 200 top level drafts, see MDQ-001), with the input disabled; the subtasks are meant to nest under the draft but the parent id comes from a function that returns nothing, so they are created as top level tasks (see MDQ-002); there is no preview and no cancel.
  3. Verified: a failure part way leaves the tasks already made and shows 'Paste created some tasks, then failed: reason' (or a generic line); nothing is rolled back and the input is not cleared, so a retry of the same paste makes the first lines twice.
  4. Verified: the gate sees only plain text (`text/plain`); an image, a file or rich text with no plain part is not intercepted and goes to the field as it would anyway.
  5. Verified: the reading route accepts a pasted source with a trimmed title and trimmed content of at least 1 character, an integer priority from 0 to 100 (default 50) and a kind that defaults to `paste`; there is no maximum on `content` other than the default request body cap, so a very long paste fails with the generic body too large error (1 MiB, see 17/24), not a message about pasted text.
  6. Verified: the upload branch treats a `.txt` file as kind `paste` and `.md` or `.markdown` as `markdown`, trims it and refuses empty text with 'uploaded text file is empty'; the file cap there is 50 MiB, which the JSON paste branch does not share.
  7. Rule: every paste capture shows a preview before saving when the text has more than 5 lines or 2,000 characters (below that, the existing instant behavior stays): the first 5 lines, the line count, the character count and the number of tasks or items it would make; two buttons, Save and Cancel, and Escape cancels.
  8. Rule: a paste over 200 lines or 100,000 characters asks the learner to confirm and says what will be made; the parser already stops at 200 top level tasks without telling the learner, so the preview must say 'first 200 of N lines will be made'.
  9. Rule: the preview runs the sensitive pattern check of CLN-003 and, on a match, shows a warning with the kind found and the choice 'Save anyway' or 'Cancel'; nothing is saved before that choice.
  10. Rule: a paste that is only a link offers 'Save as link' and 'Save as text'; the link choice goes to the link capture (a link item), the text choice keeps the text.
  11. Rule: a task paste is one request that creates all drafts in one transaction (all or nothing), so a failure leaves no half list and a retry is safe; the input is cleared only after success.
  12. Rule: undo is offered for 10 seconds after a paste capture ('Undo'), which deletes the items made.
- **Data:** No stored field for the preview. Proposed request `POST /api/tasks/bulk` with `{ drafts: [{ title, subtasks[] }] }` returning the created ids (the existing per line creation stays for the short syntax).
- **API and events:** Existing: the task bar's per line creation (route not read here), `POST /api/reading` JSON paste (read). Proposed: `POST /api/tasks/bulk`, and an `undo` that deletes the returned ids.
- **UI:** A preview sheet with the first 5 lines, counts, Save and Cancel, a warning band for a sensitive pattern, a confirm line for a large paste, and an Undo toast of 10 seconds.
- **Repo placement:** `packages/core/src/capture/paste-capture.ts` (new), tests `packages/core/tests/paste-capture.test.ts` (new)
- **Dependencies:** CLN-003
- **Acceptance:**
  - [ ] A 3 line paste shows no preview and creates 3 tasks as today.
  - [ ] A 12 line paste shows a preview that says 12 lines and the count of tasks.
  - [ ] Cancel or Escape saves nothing.
  - [ ] A paste with a key shaped string shows a warning before saving.
  - [ ] A failure at line 7 of 12 creates none of the 12 (bulk route) and keeps the input.
  - [ ] Undo within 10 seconds removes the tasks.
  - [ ] A paste of 100,001 characters asks to confirm.
  - [ ] A 500 line paste says the first 200 will be made.
- **Test plan:** Tests (core, web, route): `is_markdown_paste_multi_line_true`, `is_markdown_paste_single_marker_true`, `is_markdown_paste_sentence_false`, `is_markdown_paste_empty_false` (these four exist in the repo), `paste_creates_one_request_per_line_today` (documents, by reading), `bulk_route_creates_all_or_none` (fails today), `failure_mid_paste_keeps_made_tasks_today` (documents), `retry_after_failure_makes_no_duplicates` (fails today), `six_line_paste_shows_preview` (fails today), `three_line_paste_no_preview`, `escape_cancels_preview`, `sensitive_pattern_warns_before_save`, `link_only_paste_offers_two_choices`, `undo_deletes_items_within_10s`, `reading_paste_empty_content_400`, `reading_paste_over_1_mib_gets_generic_413_today` (documents, by reading; needs a run), `reading_paste_over_cap_names_pasted_text` (fails today).
- **Sources:** `apps/web/src/components/tasks/AddTaskBar.tsx` (lines 222 to 247 `pasteTasks`, 278 to 283 the paste handler), `packages/core/src/tasks/markdown.ts` (lines 160 to 170 `isMarkdownPaste`) with its tests in `packages/core/tests/markdown.test.ts` (lines 151 to 165, read), and `apps/web/src/server/handlers/reading/route.ts` (lines 10 to 25 the paste source schema, 80 to 125 the text upload and the JSON paste branch); all by reading, not run.
- **Baseline:** `[~]` a gated task paste with per line creation and a reading paste source with title, content and priority checks exist (read); the preview, size confirmations, the sensitive check, link choice, an all or nothing bulk route, undo and a clear size message are `[ ]`; observed defects by reading: no preview or cancel on the task paste, a half made list on failure that duplicates on retry.
- **Arabic and RTL:** The gate does not look at direction: an Arabic list with an Arabic dash or Arabic-Indic numbering before each line is not recognized as a list marker (the pattern knows only hyphen, star, plus and Western digits; by reading) so a one line Arabic list is not intercepted; the preview shows lines in the text direction of each line.

### CBH-003 Snippets

- **Parent / sub-features:** CBH-001.
- **What it does:** Reusable text snippets insert by name or shortcut.
- **Rules and edge cases:**
  1. Names up to 40 characters.
  2. Insert by command palette.
  3. Placeholders for date and course.
  4. Snippets sync.
  5. Edit and delete.
  6. Arabic and Latin supported.
- **Data:** `snippets`, migration `079` (placeholder).
- **API and events:** none.
- **UI:** a snippet list.
- **Repo placement:** `packages/core/src/capture/snippets-text.ts` (new), tests `packages/core/tests/snippets-text.test.ts` (new)
- **Dependencies:** PAL-001
- **Acceptance:**
  - [ ] Insert by palette.
  - [ ] Placeholders.
  - [ ] Sync.
  - [ ] Both scripts.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-004 Paste formatting rules by field

- **Parent / sub-features:** CBH-001.
- **What it does:** Each field type defines what paste keeps: plain, basic rich or none.
- **Rules and edge cases:**
  1. Table of fields and paste modes.
  2. Title fields strip newlines.
  3. Tags split on commas and newlines.
  4. URLs trimmed.
  5. Notes keep basic rich.
  6. Test per field.
- **Data:** table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/paste-rules.ts` (new), tests `packages/core/tests/paste-rules.test.ts` (new)
- **Dependencies:** KYB-005
- **Acceptance:**
  - [ ] Table.
  - [ ] Titles strip.
  - [ ] Tags split.
  - [ ] Tests.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-005 Copy as citation

- **Parent / sub-features:** CBH-001.
- **What it does:** Copying from the reader can append a citation line by setting.
- **Rules and edge cases:**
  1. Setting off by default.
  2. Format from CIT-001.
  3. Adds page label.
  4. Plain copy shortcut remains.
  5. Not applied to code blocks.
  6. Works in PDF and EPUB.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a setting.
- **Repo placement:** `packages/core/src/capture/copy-citation.ts` (new), tests `packages/core/tests/copy-citation.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Off default.
  - [ ] Page label.
  - [ ] Plain copy.
  - [ ] Code excluded.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-006 Drag text into the inbox

- **Parent / sub-features:** CBH-001.
- **What it does:** Text dragged into the composer or inbox creates a capture with its source if known.
- **Rules and edge cases:**
  1. Source app or page from the drag data when present.
  2. Confirm for large text.
  3. No source guessed.
  4. Works on desktop and tablets.
  5. Keyboard alternative: paste.
  6. Undo toast.
- **Data:** none.
- **API and events:** none.
- **UI:** a drop target.
- **Repo placement:** `packages/core/src/capture/drag-in.ts` (new), tests `packages/core/tests/drag-in.test.ts` (new)
- **Dependencies:** KYB-006, QKA-006
- **Acceptance:**
  - [ ] Source when present.
  - [ ] No guess.
  - [ ] Alternative.
  - [ ] Undo.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-007 Clipboard privacy statement

- **Parent / sub-features:** CBH-001.
- **What it does:** Help states exactly when the clipboard is read or written.
- **Rules and edge cases:**
  1. Lists actions that read.
  2. Lists actions that write.
  3. States no background reads.
  4. Notes OS paste notices.
  5. Updated per release.
  6. Both languages.
- **Data:** static.
- **API and events:** none.
- **UI:** a help page.
- **Repo placement:** `packages/core/src/capture/clip-statement.ts` (new), tests `packages/core/tests/clip-statement.test.ts` (new)
- **Dependencies:** LKS-006
- **Acceptance:**
  - [ ] Lists reads and writes.
  - [ ] No background reads.
  - [ ] Updated.
  - [ ] Both languages.
- **Test plan:** content review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CBH-008 Clipboard tests

- **Parent / sub-features:** CBH-001.
- **What it does:** Tests assert the app never reads the clipboard without a user action.
- **Rules and edge cases:**
  1. Mock clipboard API counts reads.
  2. Flows: launch, background, focus change.
  3. Zero reads expected.
  4. Failures block merge.
  5. Explicit actions read once.
  6. Runs in CI.
- **Data:** tests.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/clip-tests.ts` (new), tests `packages/core/tests/clip-tests.test.ts` (new)
- **Dependencies:** CBH-001
- **Acceptance:**
  - [ ] Mock counts.
  - [ ] Zero reads.
  - [ ] Blocks merge.
  - [ ] Explicit once.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
