# 17.76 Markdown paste parser observed behavior

**Status:** reachable - `apps/web/src/components/tasks/AddTaskBar.tsx` exists and the import graph reaches it; `packages/core/tests/markdown-paste.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record observed behavior of the markdown paste parser (markdown.ts, run as a copy) and the task bar paste path (read). Observed defects: the cap drops the last task's subtasks, subtask overflow is promoted to top level, non list lines become tasks, other bullet and Arabic numbering markers are ignored, an unclosed fence hides the rest, and by reading the pasted subtasks lose their parent and the checked state.

### MDQ-001 What the paste parser turns into tasks: observed on 25 inputs

- **Parent / sub-features:** MDQ-000 markdown paste. Child MDQ-002.
- **What it does:** The pure parser behind 'paste a list, get tasks' and the markdown writer that is its inverse.
- **Rules and edge cases:**
  1. Observed (works as the comment says): checkbox items, bare lines and ordered items become tasks; `[x]` or `[X]` with a space after it sets done; headings with a space after the hashes are skipped; fenced blocks are skipped whole; two spaces or one tab per level; a third level flattens to level 2 (input: a, b, c under b, d under c, e under d gives b with subtasks c, d, e).
  2. Observed: `#hashtag line` and `#5 item` stay as tasks (a heading needs a space after the hashes), so short syntax tags survive; a null or undefined input gives an empty list, and the number 5 is turned into a task titled '5'.
  3. Observed: a task title is cut at 500 characters (600 gives 500); an empty line and a marker with an empty checkbox (`- [ ] `) are skipped.
  4. Observed defect: the cap counts only top level drafts. 500 lines give 200 tasks, but when line 201 is reached the loop stops on ANY line, so the subtasks of the 200th task are lost: 250 tasks each with two subtasks give 200 tasks and 398 subtasks (the 200th task has none). The header comment says 'totals are capped (200 lines)', which is not what happens: one top task can carry 200 subtasks, so one paste can make up to about 40,000 tasks in principle (200 times 200; 398 were observed for the two subtask case).
  5. Observed defect: the 201st subtask of one task is promoted to a new top level task: one top line plus 300 indented lines gives 101 tasks (the top one with 200 subtasks and 100 more top level tasks that were meant to be its children), and the promoted ones count against the 200 cap.
  6. Observed defect: text that is not a list becomes tasks: a horizontal rule (`---`, `***`), a table row (`| a | b |` and `|---|---|`), a quote line (`> quoted`) and bold text each become a task with the raw text; a bare `-` or `*` becomes a task titled '-' or '*', and `- [ ]` with no text becomes a task titled '[ ]'.
  7. Observed defect: list markers outside the ASCII set are not markers: a bullet dot (U+2022), an en dash and Arabic-Indic numbering (digits followed by a dot) stay inside the title (the bullet dot line 'one', the en dash line and the Arabic-Indic numbered line each keep the marker in the title), and `[x]nospace` and `[] e` are not checkboxes (done stays false and the text is kept).
  8. Observed defect: an unclosed fence silently drops every line after it (input: a, a fence, b, c gives only a), and a fence closed by a different marker (backticks closed with tildes) is not closed.
  9. Observed: the first lines being deeper than later ones is allowed (indent 4, 2, 0 gives three top level tasks); mixed 2 and 3 space indents nest by width, not by multiples.
  10. Observed: the inverse `tasksToMarkdown` writes `- [x] title` and two space subtasks, skips an empty title and cuts 600 characters to 500; parsing its output keeps done state and one level (observed [1 character, done, 2 subtasks] and [500 characters, not done, none]), so a round trip is exact for what it keeps.
  11. Rule: the cap is 200 tasks in total (top level and subtasks together), enforced before each line, and the result carries `truncated: true` and `droppedLines` so the page can say 'first 200 of 340 lines made'.
  12. Rule: a subtask over the per task cap of 50 is not promoted; it is dropped and counted in `droppedLines`.
  13. Rule: horizontal rules, table rows, quote markers (the marker is removed), and lines of only `-`, `*` or `+` are skipped; an unclosed fence is reported (`unclosedFence: true`) and the lines after it are kept as tasks.
  14. Rule: the markers include the bullet dot, the en dash, the em dash character and Arabic-Indic and Persian digit numbering, and the checkbox accepts `[x]` with or without the space after it.
  15. Rule: the parser never throws and still returns an empty list for junk.
- **Data:** Draft: title (1 to 500), isDone (boolean), subtasks (up to 200 today; proposed 50), each with title and isDone. Proposed result fields `truncated` (boolean), `droppedLines` (integer), `unclosedFence` (boolean).
- **API and events:** `markdownToTaskDrafts`, `tasksToMarkdown`, `isMarkdownPaste`, `MAX_PASTE_TASKS` 200 (exist in core).
- **UI:** A paste preview line 'First 200 of 340 lines will be made' and a note when a fence was left open.
- **Repo placement:** packages/core/src/tasks/markdown.ts (exists); tests packages/core/tests/markdown.test.ts (exists)
- **Dependencies:** MDQ-002
- **Acceptance:**
  - [ ] 500 lines give 200 tasks and `truncated` is true with 300 dropped.
  - [ ] The 200th task keeps its subtasks.
  - [ ] One task with 300 subtasks gives one task with 50 and 250 dropped, none promoted.
  - [ ] A horizontal rule and a table separator row give no task.
  - [ ] A bullet dot line and an Arabic-Indic numbered line each give a clean title.
  - [ ] An unclosed fence reports `unclosedFence` and keeps the later lines.
- **Test plan:** Tests (core): `nested_three_levels_flatten`, `checkbox_x_sets_done`, `heading_skipped_hashtag_kept`, `fence_skipped_whole`, `title_cut_at_500`, `cap_500_lines_gives_200_tasks`, `cap_cuts_last_tasks_subtasks_today` (documents: 250 by 2 gives 398), `cap_total_includes_subtasks` (fails today), `subtask_201_promoted_to_top_today` (documents: 301 lines give 101 tasks), `subtask_over_cap_dropped_not_promoted` (fails today), `rule_and_table_become_tasks_today` (documents), `rule_and_table_skipped` (fails today), `bare_dash_titled_dash_today` (documents), `bare_dash_skipped` (fails today), `bullet_dot_in_title_today` (documents), `bullet_dot_is_marker` (fails today), `arabic_indic_number_in_title_today` (documents), `arabic_indic_number_is_marker` (fails today), `unclosed_fence_drops_rest_today` (documents), `unclosed_fence_reported` (fails today), `mismatched_fence_not_closed_today` (documents), `null_input_empty_list`, `round_trip_keeps_done_and_one_level`.
- **Sources:** `packages/core/src/tasks/markdown.ts` (read in full), `packages/core/tests/markdown.test.ts` (the `isMarkdownPaste` cases read) and `apps/web/src/components/tasks/AddTaskBar.tsx` (lines 193 to 247: `createFromLine` and `pasteTasks`); parser outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, not the repo test runner); the page defect in MDQ-002 is by reading the code, not run. The parser's own comments state its contract; they are repo text and are checked here against the observed output.
- **Baseline:** `[x]` the parser, the writer, the gate and the 200 task cap exist with repo tests (read, run); a true total cap, truncation fields, non list line skipping, wider markers and fence reporting are `[ ]`; observed defects: the cap drops the last task's subtasks, subtask overflow is promoted, non list lines become tasks, an unclosed fence hides the rest.
- **Arabic and RTL:** Arabic list markers (en dash and Arabic-Indic digits) are recognized as markers; titles keep their direction as typed; the preview line is translated.

### MDQ-002 The task bar paste: subtasks lose their parent and done state is dropped

- **Parent / sub-features:** MDQ-001.
- **What it does:** How the task bar uses the parser, and what is lost on the way to the server.
- **Rules and edge cases:**
  1. Verified (by reading, not run): `createFromLine` is declared to return nothing (`Promise<void>`) and posts the task to the server; `pasteTasks` writes `const parentId = await createFromLine(draft.title, null)` and then passes `parentId ?? null` for each subtask. Since the function returns nothing, the parent id is always undefined and every subtask is created with a null parent: a pasted list with nesting becomes a flat list of top level tasks. The repo comment says subtasks are nested through the parent id; the code does not do it.
  2. Verified (by reading): each pasted line goes through the short syntax parser, so tags, a project, an estimate, a due day, a deadline, a repeat and a priority written in a line take effect, and new tags and projects are created on the way (`ensureTag`, `ensureProject`, `ensureRepeat`); a line such as 'read chapter 3 #uni 30m @today' makes a task with a tag and an estimate; a line with only syntax words and no title makes no task (empty title returns).
  3. Verified (by reading): the done state of a line is not used (the comment says a paste never silently checks work off), so `- [x]` lines make open tasks, and the learner is not told that the checkbox was ignored.
  4. Verified (by reading): one request per task is made in sequence with the input disabled; a failure leaves the earlier tasks and shows 'Paste created some tasks, then failed', and the input keeps the text, so a retry repeats the earlier tasks.
  5. Verified (by reading): the tag, project and repeat helpers are called for each line, so a 200 line paste that repeats one tag asks for it 200 times unless the helper caches (the helper was not read).
  6. Rule: the create call returns the new task id and the subtasks use it as the parent; a test must fail when a nested paste makes top level tasks only.
  7. Rule: the preview (17/39 CBH-002) says how many lines had a checked box and offers 'Keep as done' (default off, matching today) so the choice is the learner's.
  8. Rule: one bulk request creates all drafts with their subtasks in one transaction and returns the ids; the helpers for tags and projects are called once per distinct name; a failure rolls everything back and keeps the input.
  9. Rule: the success message says 'Made 12 tasks (3 with subtasks)' and, when the parser truncated, 'First 200 of 340 lines'.
- **Data:** Proposed bulk request body `{ drafts: [{ title, isDone, subtasks[] }], keepDone: boolean }` and response `{ created: [{ id, subtaskIds[] }] }`; no stored field.
- **API and events:** Existing per task `POST /api/tasks` with `parentId` (read in the page); proposed `POST /api/tasks/bulk`.
- **UI:** A preview sheet, a 'Keep as done' toggle shown only when a checked box was found, and a result message.
- **Repo placement:** apps/web/src/components/tasks/AddTaskBar.tsx (exists); the bulk route in apps/web/src/server/handlers/tasks/ (new, the folder was not read)
- **Dependencies:** MDQ-001
- **Acceptance:**
  - [ ] A pasted list with 2 parents and 3 children makes 2 top level tasks and 3 subtasks under the right parents.
  - [ ] A checked line makes an open task unless 'Keep as done' is on.
  - [ ] A tag used on all 50 lines is looked up once.
  - [ ] A failure at line 30 of 50 creates none and keeps the input.
  - [ ] The result message names the counts.
- **Test plan:** Tests (web; the component and a route test): `nested_paste_keeps_parent_ids` (fails today, by reading), `nested_paste_flat_today` (documents, by reading; needs a component run to confirm), `checked_line_creates_open_task_today` (documents), `keep_done_toggle_creates_done_task`, `short_syntax_in_line_sets_tag_and_estimate`, `syntax_only_line_makes_no_task`, `failure_mid_paste_leaves_earlier_tasks_today` (documents), `bulk_failure_rolls_back_all` (fails today), `tag_lookup_once_per_name` (fails today, helper not read), `result_message_names_counts` (fails today).
- **Sources:** `packages/core/src/tasks/markdown.ts` (read in full), `packages/core/tests/markdown.test.ts` (the `isMarkdownPaste` cases read) and `apps/web/src/components/tasks/AddTaskBar.tsx` (lines 193 to 247: `createFromLine` and `pasteTasks`); parser outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, not the repo test runner); the page defect in MDQ-002 is by reading the code, not run. The parser's own comments state its contract; they are repo text and are checked here against the observed output.
- **Baseline:** `[~]` a gated paste with short syntax per line and a failure message exist (read); working nesting, a done choice, a bulk transaction, cached lookups and result counts are `[ ]`; the parent id defect is by reading and needs a component test to confirm it before the fix.
- **Arabic and RTL:** The result message and the toggle are translated; pasted Arabic lines keep their text direction in the new tasks; short syntax words stay English unless the parser gets Arabic words (not specified here).
