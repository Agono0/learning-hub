# 09.09 Search across shared content

Repo facts checked at commit 37105ab against `packages/core/src/ai/prompts.ts` (`NL_SEARCH_SYSTEM`, a planner prompt for the personal library that outputs keyword queries and collections, never answers), `packages/db/src/schema.ts` (`notes`, `noteBullets`, `noteLinks`) and the task full-text migration `packages/db/src/migrations/035-task-fts.ts`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Search today is over the learner's own library. Once pages are shared, a search box has a second question in it: which of these results may this person open. These entries fix that, and they deliberately do not change the personal search path.

### COL-120 What shared search covers

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-120.1 to COL-120.3
- **What it does:** States which shared objects a search reaches and which it does not, so a missing result has an explanation.
- **Rules and edge cases:**
  1. Shared search covers pages and blocks the learner can read, comments they can read, and attachment names and extracted text on readable blocks.
  2. It does not cover private notes, drafts, blocks hidden from the learner, or content in a workspace they left.
  3. Results from shared content and results from the learner's own library appear in one list, each labelled with its source, because two search boxes is a worse answer.
  4. A shared page appears once per matching block, not once per page, when the match is inside a block.
  5. Comments match on their text and on the page they belong to, so a search for a page name finds its comments as a grouped result.
  6. Attachment matches name the file and the block, and the snippet comes from extracted text only when extraction succeeded.
  7. Deleted content in the trash is not searched by default; a toggle includes it, and results are labelled as trash.
  8. A page the learner can read but whose workspace index is stale may return nothing; the result list then states when the index was last updated rather than implying the content does not exist.
  9. Nothing about a member who is not a participant of the content is searchable: no member directory search in this entry.
  10. The AI search planner (`NL_SEARCH_SYSTEM`) may plan queries over this same scope, but it plans queries and never receives content it could answer from directly.
- **Data:** search index rows carry `workspace_id`, `object_kind`, `object_id`, `block_id`, `visibility_scope`.
- **API and events:** `GET /api/search?q=&scope=all|shared|mine`; index writes on content change.
- **UI:** one search box with source labels and a trash toggle.
- **Repo placement:** search module in `packages/core/src/` (extend), index writer in `packages/db/`, results view in `apps/web/src/`.
- **Dependencies:** PGS-021, COL-025, COL-110 (attachments), area 05 search.
- **Acceptance:**
  - [ ] A hidden block never appears in results for a reader who cannot open it.
  - [ ] A private note never appears in shared scope.
  - [ ] A trash toggle includes deleted pages with the label.
  - [ ] The stale-index line appears when the index is older than the content.
- **Test plan:** index and query tests per scope with a fixture workspace; a body assertion that hidden content is absent.
- **Sources:** none external.
- **Baseline:** [~] A personal library search planner prompt exists and task full-text search exists (`035-task-fts.ts`). [ ] No shared scope, no visibility on index rows, no attachment text in search.
- **Arabic and RTL:** Arabic queries match without diacritics and with alef variants normalized, as the personal path does; result snippets follow `dir="auto"`.

### COL-121 Permission filtering in results

- **Parent / sub-features:** parent COL-120, children COL-121.1 to COL-121.3
- **What it does:** States that filtering happens before results leave the server, so a result cannot leak a title the learner may not read.
- **Rules and edge cases:**
  1. Filtering runs in the query, not in the client, and a filtered-out result is not sent as a redacted placeholder.
  2. A result count reflects only what the learner may read, so "12 results" never implies hidden ones.
  3. Access is re-checked at result render time for the open action; a result whose access was revoked in between opens with a permission message, not a blank page.
  4. A shared result from a workspace the learner left mid-session is removed on the next query and does not open from a stale list.
  5. The filter uses the same permission function as page reads, so a rule change cannot leave search on an old rule.
  6. A guest's search covers only the shared scope of their link, with no access to other pages in the workspace.
  7. Block-level visibility is applied per result, not per page, so a readable page with one hidden block returns the readable blocks only.
  8. The server logs a filtered result only as a count, never with the title, so logs do not become a leak path.
  9. Sorting and paging are applied after filtering, so a page of results is not half empty because hidden rows were removed afterwards.
  10. A test asserts that a unique marker string in a hidden block never appears in any response body for a reader without access.
- **Data:** no new table. The filter reads existing permission rows.
- **API and events:** query layer filter; no client-side filtering path.
- **UI:** a revoked result shows a permission message with a back action.
- **Repo placement:** search query layer in `packages/core/src/`, route in `apps/web/src/server/handlers/search/`.
- **Dependencies:** COL-120, PGS-021, COL-032, COL-025.
- **Acceptance:**
  - [ ] The marker string never appears in a response for a reader without access.
  - [ ] The result count excludes hidden rows.
  - [ ] Paging after filtering returns a full page when enough readable rows exist.
  - [ ] A revoked result opens with a permission message.
- **Test plan:** route tests per role with a marker-string fixture; a paging test with mixed visibility.
- **Sources:** none external.
- **Baseline:** [ ] No shared results exist, so nothing is filtered.
- **Arabic and RTL:** The permission message is localized; the back action sits at the inline-start of the message block.

### COL-122 Index freshness

- **Parent / sub-features:** parent COL-120, children COL-122.1 to COL-122.3
- **What it does:** States how quickly a change is searchable and what the learner is told when the index lags.
- **Rules and edge cases:**
  1. A local edit is indexed within 2 seconds (proposal) on the same device, in the same transaction group as the write where possible.
  2. A remote edit is indexed when it is applied, so the index follows history rather than a timer.
  3. The result list shows "index updated 3 minutes ago" only when the newest indexed change is older than the newest content change by more than a minute.
  4. A rebuild is offered in settings and runs locally, chunked, with progress, and never blocks the app.
  5. A rebuild is idempotent and produces the same index for the same content, asserted by comparing two rebuilds.
  6. An index write failure never fails the content write; the failure is recorded and the rebuild path covers it.
  7. Deleting content removes its index rows in the same operation, so a deleted page cannot be found by search after the delete.
  8. A trash restore re-indexes the restored content at restore time.
  9. The index is per device and never synced, because it is derived data (HIS-136 classification).
  10. A schema change to the index bumps an index version and triggers a rebuild rather than a partial migration.
- **Data:** local index tables with an `index_version` marker.
- **API and events:** index writer, rebuild job; event `search.reindexed`.
- **UI:** freshness line in results; rebuild action in settings with progress.
- **Repo placement:** index writer in `packages/db/`, rebuild in `packages/core/src/`, settings UI in `apps/web/src/`.
- **Dependencies:** COL-120, HIS-136, HIS-135 (chunked work).
- **Acceptance:**
  - [ ] A local edit is findable within the stated window in a test.
  - [ ] Two rebuilds produce identical index dumps.
  - [ ] A deleted page is not findable after delete and is findable again after restore.
  - [ ] An index write failure leaves the content write successful.
- **Test plan:** unit tests for the writer with a forced failure; a rebuild equality test; a delete and restore search test.
- **Sources:** none external. The 2 second window is a proposal.
- **Baseline:** [ ] No index freshness tracking and no rebuild path exist.
- **Arabic and RTL:** The freshness line uses localized relative time; the progress line uses locale digits.

### COL-123 Snippets and result labels

- **Parent / sub-features:** parent COL-120, children COL-123.1 to COL-123.3
- **What it does:** States what a result shows, so a snippet never becomes a way to read a block the learner cannot open.
- **Rules and edge cases:**
  1. A snippet is at most 160 characters around the match, with the match highlighted, cut at word boundaries.
  2. A snippet comes only from content the learner may read, per COL-121.
  3. Each result is labelled with its source: your library, shared page, comment, attachment. The label is a word, not a colour alone.
  4. A comment result names the page and the comment author, and shows the comment snippet, not the page's text.
  5. An attachment result names the file and the page and shows the extracted-text snippet.
  6. Highlighting never rewrites the text: the snippet is the stored text with ranges marked, so Arabic diacritics and bidi controls survive.
  7. A match inside a hidden block produces no result at all, not a "hidden match" row.
  8. A result for a page the learner can read but whose block was deleted since indexing opens the page at the nearest surviving position with a note.
  9. Empty snippets are allowed for matches on a title; the title is then the only text shown.
  10. No result shows a member's email, device or role beyond the author name on a comment.
- **Data:** no new table. Snippet generation reads the stored text.
- **API and events:** query response includes `snippet_ranges` rather than pre-marked HTML.
- **UI:** results list with a source label, highlighted ranges rendered as separate spans.
- **Repo placement:** snippet builder in `packages/core/src/`, results view in `apps/web/src/`.
- **Dependencies:** COL-120, COL-121, COL-122.
- **Acceptance:**
  - [ ] A 160 character cut lands on a word boundary.
  - [ ] Ranges mark the match without altering the text, asserted byte for byte.
  - [ ] A hidden-block match produces no row.
  - [ ] A deleted block opens the page with a note rather than an error.
- **Test plan:** unit tests for the snippet builder with Arabic and mixed-direction fixtures; a route test for the hidden-block case.
- **Sources:** none external.
- **Baseline:** [ ] No snippet builder for shared content exists.
- **Arabic and RTL:** Ranges are computed on the stored string so combining marks stay with their base letter; the snippet block is `dir="auto"` and the highlight spans do not split a bidi run.

### COL-124 Searching inside a page

- **Parent / sub-features:** parent COL-120, children COL-124.1 to COL-124.3
- **What it does:** States what in-page find does on a shared page, since it reads the open document rather than an index and can therefore see a block the search index filtered.
- **Rules and edge cases:**
  1. In-page find searches the blocks currently loaded in the editor and says so: "12 matches in this page", with a note when blocks are collapsed or not yet loaded.
  2. A hidden block is not loaded in the editor at all for a reader without access, so find cannot reach it.
  3. A block that is collapsed is searched, and a match inside it expands the block when the learner jumps to it.
  4. Matches are counted per block and the count matches the number of jumps.
  5. Arabic search in-page matches without diacritics when the learner enables that option, and the option is remembered per device.
  6. A page still loading shows "searching what is loaded so far" until loading completes, rather than a count that grows silently.
  7. Comments are not searched by in-page find; the search box is for page content.
  8. Find never modifies content and never writes to history.
  9. Leaving the page clears the find state; returning does not restore a stale match list.
  10. Keyboard shortcut follows the platform convention and is stated in the help sheet for both directions.
- **Data:** no new table.
- **API and events:** client-side only.
- **UI:** find bar with count, next and previous, and the diacritics option.
- **Repo placement:** editor find in `apps/web/src/`, no server change.
- **Dependencies:** COL-120, COL-002, PGS-021.
- **Acceptance:**
  - [ ] A collapsed block's match expands the block when jumped to.
  - [ ] The count equals the number of jumps.
  - [ ] A hidden block yields no match for a reader without access.
  - [ ] Loading state shows the partial-search note.
- **Test plan:** UI tests with a fixture page containing a collapsed block and a hidden block; a manual Arabic diacritics check.
- **Sources:** none external.
- **Baseline:** [ ] No editor find exists.
- **Arabic and RTL:** The find bar mirrors with the layout; the count uses locale digits and the diacritics option label is localized.

### COL-125 Search results the learner cannot act on

- **Parent / sub-features:** parent COL-120, children COL-125.1 to COL-125.3
- **What it does:** States what happens to a saved search or a shared link to a result when access changes, so a stale link is not a dead end.
- **Rules and edge cases:**
  1. A saved search stores the query and scope, not the results, so reopening it re-evaluates against current access.
  2. A link to a search result stores the query and the object id; opening it runs the query and, if the object no longer matches, opens the object.
  3. If the object is gone, the link shows "this result no longer exists" with a search action prefilled with the query.
  4. If access was revoked, the link shows a permission message that names the page title only when the learner previously had access, because the title was already known to them.
  5. A link never reveals a title to someone who never had access; that case is the same "no longer exists" message.
  6. Saved searches are per learner and sync like other settings; they never become a shared object.
  7. A shared search link is a link to a query, not to results, so the recipient sees their own accessible results.
  8. The permission message includes a request-access action when the workspace allows it, and that action is a normal invite request, not an override.
  9. Deleting a saved search is immediate and has no trash entry, because it holds no content.
  10. Nothing in this entry caches results across sessions.
- **Data:** `saved_searches` (id, account, query, scope, created_at).
- **API and events:** open route for a result link; `POST /api/search/saved`.
- **UI:** saved searches list; result links with the three states above.
- **Repo placement:** `apps/web/src/server/handlers/search/` (new), `packages/db/src/schema.ts`.
- **Dependencies:** COL-120, COL-121, COL-034 (invite links), HIS-042 (settings merge).
- **Acceptance:**
  - [ ] Reopening a saved search reflects current access.
  - [ ] A link to a revoked page shows the permission message with the title, for a previous reader only.
  - [ ] A link to a never-accessible page shows the no-longer-exists message.
  - [ ] Deleting a saved search leaves no row and no trash entry.
- **Test plan:** route tests per state with two accounts; a sync test for saved searches.
- **Sources:** none external.
- **Baseline:** [ ] No saved searches and no result links exist.
- **Arabic and RTL:** Saved search names are user text with `dir="auto"`; the prefilled query keeps its own direction in the search box.
