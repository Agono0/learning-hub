# 09.40 Acting on a search result in a shared workspace

**Status:** reachable - `packages/core/src/ai/search-context.ts` exists and the import graph reaches it; `packages/core/tests/search-context.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/engine.ts` (per-item content cap, version cap), COL-120 to COL-125 (what shared search covers, permission filtering, index freshness, snippets, in-page search, results the learner cannot act on), COL-051 (export formats), COL-072 (scheduled exports). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A search result in a shared workspace is a row about content the searcher may only partly reach. Acting on that row (opening, jumping, copying, exporting, asking the AI, sharing) has different outcomes depending on the searcher's role. These entries state each action.

### COL-430 Opening a result

- **Parent / sub-features:** parent COL-120, children COL-430.1 to COL-430.3
- **What it does:** States where a result opens and what the searcher sees when their access changed since indexing.
- **Rules and edge cases:**
  1. A result opens the page at the matching block, not at the top.
  2. If the block no longer exists, the page opens at the top and a line says the match is gone (COL-122).
  3. If the searcher lost access since indexing, the row is removed from results and opening it returns a permission message, not an error page.
  4. A result in a workspace the searcher left opens nothing and states that membership ended.
  5. Opening a result from a deck opens the deck editor at that slide.
  6. A test asserts the missing-block line and the lost-access message.
- **Data:** none.
- **API and events:** `GET /api/search` returns `page_id`, `block_id`, `permission_state`; no new event.
- **UI:** result rows open in the current pane; a missing-block line sits above the page.
- **Repo placement:** `apps/web/src/components/search/results.tsx` (new); `packages/core/src/search/open.ts` (new).
- **Dependencies:** COL-120, COL-121, COL-122.
- **Acceptance:**
  - [ ] A result opens at the matching block.
  - [ ] A missing block opens at the top with a line.
  - [ ] Lost access shows a permission message.
  - [ ] A left workspace states membership ended.
- **Test plan:** unit tests per rule; an access-change test; a deck test.
- **Sources:** none external.
- **Baseline:** [~] Search returns results; opening always lands at the page top and says nothing about lost access.
- **Arabic and RTL:** The missing-block and membership lines are Arabic-ready; the page opens with the document's own direction.

### COL-431 Copying text out of a result

- **Parent / sub-features:** parent COL-120, children COL-431.1 to COL-431.2
- **What it does:** States what a searcher may copy from a result row and from the page it opens.
- **Rules and edge cases:**
  1. A result snippet can be copied as plain text with its page title and author name.
  2. Copying a whole page is allowed for a member with read access and copies the current version only (HIS-029).
  3. A guest with view-only access can copy text but the copied form carries a line naming the workspace.
  4. A page marked no-copy by an owner blocks whole-page copy and still allows snippet copy.
  5. Copying from a result whose page was deleted in the last 24 hours copies nothing and states the page is gone (HIS-252).
  6. A test asserts the no-copy rule and the guest attribution line.
- **Data:** `no_copy` flag on pages; no new table.
- **API and events:** `POST /api/pages/:id/copy` returns the text and attribution; no new event.
- **UI:** a copy action on the row and on the page menu; the attribution line is added silently.
- **Repo placement:** `packages/core/src/search/copy.ts` (new).
- **Dependencies:** COL-120, COL-121, HIS-029, HIS-252.
- **Acceptance:**
  - [ ] Snippets copy with title and author.
  - [ ] Whole-page copy carries the current version only.
  - [ ] Guests get the attribution line.
  - [ ] The no-copy flag blocks whole-page copy.
- **Test plan:** unit tests per rule; a guest test; a deleted-page test.
- **Sources:** none external.
- **Baseline:** [ ] No copy rules exist for search results or for a page marked no-copy.
- **Arabic and RTL:** The attribution line is Arabic-ready and follows the copied text's direction.

### COL-432 Exporting from a result set

- **Parent / sub-features:** parent COL-120, children COL-432.1 to COL-432.2
- **What it does:** States how a set of search results becomes a file and what the file contains.
- **Rules and edge cases:**
  1. Export takes the current result set, not the whole workspace.
  2. The file holds one row per result with page title, author, date and the snippet.
  3. Rows the searcher cannot act on are left out and the count of left-out rows is stated (COL-125).
  4. The export uses the formats in COL-051 and names the query and filters used.
  5. An export of more than 10,000 rows is refused with the count and the cap (proposal).
  6. A test asserts the left-out count and the query line in the file header.
- **Data:** none.
- **API and events:** `POST /api/search/export`; event `search.exported`.
- **UI:** an export action above the results with the row count.
- **Repo placement:** `packages/core/src/search/export.ts` (new).
- **Dependencies:** COL-120, COL-125, COL-051.
- **Acceptance:**
  - [ ] Only the current result set is exported.
  - [ ] Four fields per row.
  - [ ] Left-out rows are counted.
  - [ ] The query and filters are named in the file.
- **Test plan:** unit tests per rule; a cap test; a header test.
- **Sources:** none external; the 10,000-row cap is our proposal.
- **Baseline:** [ ] Search results cannot be exported as a set today.
- **Arabic and RTL:** Titles and snippets keep their own direction inside the exported file.

### COL-433 Asking the assistant about a result

- **Parent / sub-features:** parent COL-120, children COL-433.1 to COL-433.2
- **What it does:** States what the workspace assistant may read when a member asks about a result.
- **Rules and edge cases:**
  1. The assistant reads only the pages in the searcher's own result set.
  2. A page the searcher cannot open is never read, even if the assistant could open it for another member.
  3. The answer names the pages it used.
  4. If no page in the result set is readable, the assistant says so and answers nothing.
  5. A question about a workspace the searcher left is refused with the membership reason.
  6. A test asserts the permission boundary and the refusal after leaving.
- **Data:** none.
- **API and events:** `POST /api/ai/ask` with `search_context`; no new event.
- **UI:** an ask action on the results bar with the pages listed in the answer footer.
- **Repo placement:** `packages/core/src/ai/search-context.ts` (new).
- **Dependencies:** COL-120, COL-121, COL-125.
- **Acceptance:**
  - [ ] Only readable pages are read.
  - [ ] The answer names its pages.
  - [ ] An unreadable set produces a statement, not a guess.
  - [ ] Leaving the workspace refuses the question.
- **Test plan:** unit tests per rule; a permission test with two members of different roles.
- **Sources:** none external.
- **Baseline:** [ ] The assistant has no stated boundary tied to a member's search results.
- **Arabic and RTL:** The answer follows the question's direction; page titles keep their own.

### COL-434 Sharing a result with someone

- **Parent / sub-features:** parent COL-120, children COL-434.1 to COL-434.2
- **What it does:** States what happens when a member shares a result row rather than the page.
- **Rules and edge cases:**
  1. Sharing a result sends a link to the page at the matching block, not to the query.
  2. The recipient's access is checked when they open the link, not when it is sent.
  3. A recipient without access sees the workspace name and a request-access action (COL-193).
  4. The sender is told when the recipient cannot open the link.
  5. A result from a page the sender may read but not share cannot be shared, and the action is hidden.
  6. A test asserts the block anchor and the sender notice.
- **Data:** none.
- **API and events:** share link with `block_id`; event `link.opened` when the recipient opens it.
- **UI:** share action on the result row; a sender notice when the open fails.
- **Repo placement:** `packages/core/src/search/share.ts` (new).
- **Dependencies:** COL-120, COL-121, COL-193.
- **Acceptance:**
  - [ ] The link points at the block.
  - [ ] Access is checked at open time.
  - [ ] A blocked recipient sees request access.
  - [ ] The sender is told when it fails.
- **Test plan:** unit tests per rule; a share-then-lose-access test.
- **Sources:** none external.
- **Baseline:** [ ] Results cannot be shared as links today.
- **Arabic and RTL:** The request-access screen is Arabic-ready.

### COL-435 A saved search

- **Parent / sub-features:** parent COL-120, children COL-435.1 to COL-435.2
- **What it does:** States what a saved search stores and whose permissions it runs under.
- **Rules and edge cases:**
  1. A saved search stores the query, filters and sort, not the results.
  2. Running it uses the running member's permissions, never the creator's.
  3. A saved search shared with the workspace runs the same for every member and each sees their own permitted rows.
  4. A saved search whose filter names a member who left keeps running and drops that filter value.
  5. At most 50 saved searches per member per workspace (proposal).
  6. A test asserts the per-runner permissions and the dropped filter value.
- **Data:** saved search rows (query, filters, sort, owner); no new table.
- **API and events:** `POST /api/search/saved`; event `search.saved`.
- **UI:** a saved searches list in the search panel.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** COL-120, COL-121, COL-214.
- **Acceptance:**
  - [ ] Only the query and filters are stored.
  - [ ] Each run uses the runner's permissions.
  - [ ] A left member's filter value is dropped.
  - [ ] The 50-per-member cap holds.
- **Test plan:** unit tests per rule; a two-member permission test.
- **Sources:** none external; the 50 cap is our proposal.
- **Baseline:** [ ] Searches cannot be saved today.
- **Arabic and RTL:** Saved search names keep their own direction.
