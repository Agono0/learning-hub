# 16.85 Project bookmarks

**Status:** reachable - `apps/web/app/tasks/projects/detail/page.tsx` exists and the import graph reaches it; `apps/web/tests/sp-project-bookmarks.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover device local project bookmarks, grounded in `apps/web/src/lib/project-bookmarks.ts`, the project detail page and `apps/web/tests/sp-project-bookmarks.test.ts` (read). Link safety items are proposals; the React behavior for unsafe href values was not checked.

### PJB-001 Project bookmark store

- **Parent / sub-features:** PJB-000 project bookmarks. Children PJB-002, PJB-003.
- **What it does:** Each project can pin links, files and commands; today they live only on this device.
- **Rules and edge cases:**
  1. Verified in `project-bookmarks.ts`: one localStorage key `lh-project-bookmarks` holds an object keyed by project id, each value a list of rows `{id (1 to 64), projectId (positive integer), type 'file'|'url'|'command', value (1 to 2000), title (max 200 or null), createdAt}`; the file says no project attachment table exists, so a later table `project_bookmarks` would match these columns one to one.
  2. Verified: reads validate every row with zod; invalid rows are dropped one by one, a project whose value is not a list is skipped, corrupt JSON reads as empty, and a storage write failure (private mode) leaves bookmarks for the session only.
  3. Verified: ids are `bm-<Date.now()>-<6 random base36>`; rows are kept oldest first; `removeBookmark` returns the remaining rows; adding does not trim the value or title (the page trims the value before calling).
  4. Verified gaps: no limit on the number of bookmarks per project; no duplicate check (the same URL can be added twice); no edit; no reorder; deleting a project does not delete its bookmarks (nothing in the file does), so rows can stay orphaned in storage.
  5. Rule (proposal): at most 50 bookmarks per project; adding an identical type and value is refused with 'Already pinned'; deleting a project removes its key.
  6. Rule: bookmarks never sync, so the screen says 'Saved on this device only' under the list.
  7. Rule: the whole store is read and written on each change; at 50 bookmarks times 200 projects the size stays under 2 MB, below the common 5 MB limit (estimate, unverified).
- **Data:** localStorage `lh-project-bookmarks`: `{ [projectId]: ProjectBookmark[] }` (verified); proposed per project cap 50.
- **API and events:** `loadBookmarks(projectId)`, `addBookmark({projectId, type, value, title})`, `removeBookmark(projectId, bookmarkId)` (exist); proposed `removeProjectBookmarks(projectId)`.
- **UI:** List under the project: type badge, title or value, Remove; empty text 'No bookmarks yet'.
- **Repo placement:** apps/web/src/lib/project-bookmarks.ts (exists)
- **Dependencies:** PJB-002
- **Acceptance:**
  - [ ] Two projects keep separate lists.
  - [ ] A corrupt store reads as empty.
  - [ ] The 51st bookmark is refused.
  - [ ] Adding the same value twice is refused.
  - [ ] Deleting a project removes its bookmarks.
- **Test plan:** Existing tests in `sp-project-bookmarks.test.ts` (5, read): 'roundtrips rows per project, oldest first', 'isolates projects', 'removes one row and keeps the rest', 'degrades corrupted storage to empty (never crashes)', 'reads empty without any storage (SSR/private mode)'. New: `cap_50_refuses_51st`, `duplicate_type_value_refused`, `delete_project_removes_key`, `invalid_row_dropped_others_kept` (input one bad row of three, expects 2), `quota_error_session_only`, `value_2001_chars_rejected`.
- **Sources:** `apps/web/src/lib/project-bookmarks.ts`, `apps/web/app/tasks/projects/detail/page.tsx` (lines 105 to 310) and `apps/web/tests/sp-project-bookmarks.test.ts` (read).
- **Baseline:** `[x]` the store, page list and 5 tests exist (verified); the cap, duplicate rule and cleanup on project delete are `[ ]`.
- **Arabic and RTL:** Titles in Arabic keep their direction; the list is right aligned.

### PJB-002 Opening a bookmark safely

- **Parent / sub-features:** PJB-001.
- **What it does:** What happens when the user taps a bookmark of each type.
- **Rules and edge cases:**
  1. Verified in the project page: a `url` bookmark renders as `<a href={value} target='_blank' rel='noreferrer'>`; `file` and `command` bookmarks render as plain text, not links or buttons, so today they cannot be opened or run from the page.
  2. Verified gap (before this slice): the `url` value was not checked for a scheme, so an entry like a `javascript:` or `data:` URL reached the `href` as a live link. Built: `isSafeBookmarkUrl` accepts only `http:` and `https:` at render time, by parsing the value rather than matching a prefix (browsers strip tabs and newlines inside a scheme, so `java\tscript:` would pass a prefix check and still run), and refuses anything with control characters or inner whitespace. A refused value is shown as plain text with 'Not a web link'. Add-time validation is PJB-003's inline error and is still open.
  3. Rule: `rel` must include `noopener`; `noreferrer` already implies it in current browsers, so both are kept for older ones. Built: `rel="noopener noreferrer"`.
  4. Rule: a `file` bookmark is a path shown as text with a Copy button; the web app never opens local paths; the desktop app may open it only after the user confirms 'Open this file?' (apps/native, new).
  5. Rule: a `command` bookmark is only copied to the clipboard, never run by the app, and the row shows 'Copy command' with the full text on focus; there is no execute action in any build.
  6. Rule: copying shows 'Copied' for 2500 ms and 'Copy failed' on error, as the Arena button does.
  7. Rule: long values truncate with an ellipsis and the full value is in the title attribute and available to screen readers.
- **Data:** No new data.
- **API and events:** Pure `isSafeBookmarkUrl(value): boolean` (new); clipboard write via `navigator.clipboard.writeText`.
- **UI:** Row actions by type: url opens in a new tab; file and command show Copy; unsafe URL shows plain text with 'Not a web link'.
- **Repo placement:** apps/web/app/tasks/projects/detail/page.tsx (exists)
- **Dependencies:** PJB-001
- **Acceptance:**
  - [x] A javascript: value never becomes a link.
  - [x] An https URL opens in a new tab with noopener.
  - [ ] A command is never executed.
  - [ ] Copy shows Copied for 2500 ms.
  - [x] The full value is readable by a screen reader (the row carries the untruncated value in its title attribute).
- **Test plan:** Tests (built, `apps/web/tests/project-bookmark-url.test.ts`, 11): `https_url_is_link`, `http_url_is_link`, `uppercase_scheme_HTTPS_ok`, `leading_space_trimmed`, `javascript_url_plain_text`, `data_url_plain_text`, `file_and_vbscript_plain_text`, `split_scheme_refused`, `mailto_url_plain_text`, `bare_path_plain_text`, `command_never_has_href`. Still open: `rel_has_noopener_noreferrer` (read, not run), `command_copy_only_no_exec`, `copy_status_2500ms`, `file_copy_button`.
- **Sources:** `apps/web/src/lib/project-bookmarks.ts`, `apps/web/app/tasks/projects/detail/page.tsx` (lines 105 to 310) and `apps/web/tests/sp-project-bookmarks.test.ts` (read) and our design.
- **Baseline:** `[~]` url links with target and rel exist (verified); the scheme check and `noopener` are built (verified by running `apps/web/tests/project-bookmark-url.test.ts`, 11 cases). Still `[ ]`: the Copy action and its 2500 ms 'Copied' status for file and command rows, which needs component state this checkout cannot test without a DOM environment, and the add-time inline error from PJB-003.
- **Arabic and RTL:** Commands and paths are left to right text inside an Arabic row (isolate the direction).

### PJB-003 Adding a bookmark form

- **Parent / sub-features:** PJB-001, PJB-002.
- **What it does:** The add row on the project page and what it should check.
- **Rules and edge cases:**
  1. Verified: a type select (Url, File, Command; default Url), a text input and an Add button that is disabled while the trimmed value is empty; after adding, the input clears; the title is never set by the page (always null), so the row shows the value.
  2. Verified gap: no validation by type, no title field, no error text, no Enter key submit is shown in the lines read.
  3. Rule: Url values are checked with PJB-002 and shown inline 'Use a web link starting with https://' when wrong; File values must be non empty after trim and under 2000 characters; Command values the same.
  4. Rule: an optional title field (max 200) sits next to the value; empty keeps the value as the label.
  5. Rule: Enter in the value field adds the bookmark; Escape clears it.
  6. Rule: errors use text and `aria-invalid`, are tied to the field, and never rely on color.
  7. Rule: after adding, focus stays in the value field and a status line says 'Added'.
- **Data:** Form state `{type, value, title}` in component state only.
- **API and events:** Uses `addBookmark` (exists).
- **UI:** Select, value input, optional title, Add button, inline error and status line.
- **Repo placement:** apps/web/app/tasks/projects/detail/page.tsx (exists)
- **Dependencies:** PJB-001, PJB-002
- **Acceptance:**
  - [ ] Add stays disabled for blank or spaces.
  - [ ] A wrong URL shows the inline message and adds nothing.
  - [ ] Enter adds.
  - [ ] Focus stays in the field after adding.
  - [ ] A 201 character title is refused.
- **Test plan:** Tests (new, component): `add_disabled_blank`, `add_disabled_spaces`, `bad_url_inline_error_no_add`, `enter_submits`, `escape_clears`, `focus_stays_after_add`, `title_201_refused`, `aria_invalid_set`, `value_trimmed_before_save` (input ' https://a.dev ' expects 'https://a.dev').
- **Sources:** `apps/web/src/lib/project-bookmarks.ts`, `apps/web/app/tasks/projects/detail/page.tsx` (lines 105 to 310) and `apps/web/tests/sp-project-bookmarks.test.ts` (read) and our design.
- **Baseline:** `[~]` the select, input and disabled Add exist (verified); validation, title field and Enter handling are `[ ]`.
- **Arabic and RTL:** Placeholders and errors exist in Arabic; a pasted URL stays left to right.
