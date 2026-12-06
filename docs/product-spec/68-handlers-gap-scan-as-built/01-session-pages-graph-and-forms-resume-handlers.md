# 68.1 Session edit, session note edit, page graph and links, form draft resume and upload serving handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at `main` f3ce0e6cfb76f317fc0b0686caec3c748345e9ae. Spec branch `docs/product-spec-1` tip read for dedupe: 343e30ef280d5d5dcb68eea06daf5c54c3382cba. Template: `../00-entry-template.md`. Folder 68 and the entry prefix SPR-8xx were checked against that tip: no folder 68 and no SPR-8 entry exist there.

Reading, not running: every claim comes from reading the code named in each entry. Anything only a run can settle is marked `[unverified]`. Bug candidates are notes for review, not findings.

Coverage check: the nine handlers below had no mention by path or route in the spec tree at the tip above (searched for the route string and the handler path). `sessions/route.ts` and `session-notes/route.ts` (the collection routes) are already in folder 65 entry text. These are the item routes.

### SPR-801 Edit or delete one focus session record

- **Parent / sub-features:** none in this folder. Related: folder 08 (focus sessions), folder 66 (metrics reading the list).
- **What it does:** `PATCH /api/sessions/:id` changes a recorded focus session's end time, focused length, rating or wrap-up note link. `DELETE /api/sessions/:id` soft-deletes it. Edits to a session older than 7 days still apply, but the record is stamped as corrected and the response says so.
- **Rules and edge cases:**
  1. The body is validated with zod: `endedAt` string of 10 to 40 characters, `focusedSeconds` integer 0 to 86400, `rating` integer 1 to 5 or null, `noteId` string up to 80 characters or null. All four are optional. An empty body is accepted and still runs the edit.
  2. An unknown id answers 404 `Session not found.`
  3. The window is `SESSION_EDIT_WINDOW_DAYS = 7`, measured from the record's `startedAt` to now. Older than that sets `correctedAt` to now and returns `correction: true`. Inside the window `correction` is false and `correctedAt` is left as it was.
  4. Core rules throw plain errors that the handler maps to 400 with the message: `focusedSeconds must be a non-negative number`, `endedAt must be a timestamp` (any string `Date.parse` cannot read), `rating must be an integer 1..5`. A zod failure on the shape is raised by `readJson` before this point.
  5. `rating: null` removes the rating. `noteId: null` unlinks the note. Only `endedAt`, `focusedSeconds`, `rating`, `noteId` and `correctedAt` are written back, so no other field can change here.
  6. `focusedSeconds` is rounded to an integer. `endedAt` is not compared with `startedAt`. AS-BUILT: an end time before the start is accepted. `[unverified]` by run.
  7. `DELETE` sets `deletedAt` to now and always answers 204 with no body, including for an unknown id or an already deleted one. It never touches a task. The record stays for the next sync, which sends the tombstone (per the handler comment, rule 7).
  8. `getSessionRecord` was not read, so whether `PATCH` on an already deleted record answers 404 or edits it is not established. `[unverified]`
- **Data:** table `focus_session_records` (columns written here: `endedAt`, `focusedSeconds`, `rating`, `noteId`, `correctedAt`, `deletedAt`). No migration.
- **API and events:** `PATCH` and `DELETE /api/sessions/:id`. Response of `PATCH` is `{ session, correction }`. No events.
- **UI:** callers read in code: `FocusLifecycle.tsx` (PATCH `{ noteId }` after the wrap-up), `SessionHistory.tsx` (DELETE), `StudyLogPanel.tsx` (PATCH with a correction flag read from the response). Loading, error and offline states of those callers were not read.
- **Repo placement:** `apps/web/src/server/handlers/sessions/[id]/route.ts`, `packages/db/src/repos/sessions.ts` (`editSessionRecord`, `deleteSessionRecord`), `packages/core/src/focus/session-record.ts` (`applySessionEdit`, `SESSION_EDIT_WINDOW_DAYS`).
- **Dependencies:** folder 65 entry on sessions repos, folder 08.
- **Acceptance:**
  - [ ] Editing a session started 2 days ago returns `correction: false` and leaves `correctedAt` unchanged.
  - [ ] Editing a session started 8 days ago returns `correction: true` and sets `correctedAt`.
  - [ ] `rating: 6` answers 400 and nothing is written.
  - [ ] An unknown id on `PATCH` answers 404, and on `DELETE` answers 204.
  - [ ] After `DELETE` the record is a tombstone and the task it named is unchanged.
- **Test plan:** handler tests for the four validation bounds, both sides of the 7 day boundary, and the 404 and 204 answers; core test for `applySessionEdit` with a fixed `now`. Existing test files by name only, contents not read: `apps/web/tests/study-session-api.test.ts`, `apps/web/tests/focus-session-store.test.ts`.
- **Sources:** the handler, `sessions.ts` lines 100 to 185, `session-record.ts` lines 90 to 175 (read, verified). Shim not read.
- **Baseline:** [x] `apps/web/src/server/handlers/sessions/[id]/route.ts`.
- **Arabic and RTL:** no direction-specific behavior in the handler. Timestamps are ISO strings.

### SPR-802 Edit, move to a subject, delete or restore one session note

- **Parent / sub-features:** none in this folder. Related: folder 08 (focus wrap-up notes), folder 65 entry for the notes repo.
- **What it does:** `PATCH /api/session-notes/:id` edits the text, attaches or detaches a subject (deck, course or reading), or restores a note that was just deleted. `DELETE` tombstones it.
- **Rules and edge cases:**
  1. Body fields, all optional: `text` (string, at most 5000 in zod), `subject` (`{ kind: deck|course|reading, id 1 to 80, label 1 to 200 }` or null), `restore` (boolean).
  2. AS-BUILT: the repo trims the text and cuts it to `NOTE_MAX_CHARS = 2000`, so a 5000 character text passes zod and is stored as 2000. The two limits differ. `[unverified]` by run.
  3. Blank text after trimming throws `A note cannot be empty. Delete it instead.`, mapped to 400.
  4. Editing text sets `editedAt` to now. Attaching or detaching a subject does not set `editedAt`.
  5. Several fields in one body are applied in a fixed order: restore, then text, then subject. The response holds the note from the last step that ran. If `restore` is true and the id is unknown, the restore returns no row, and a later step may still return 404.
  6. A note with `deletedAt` set is invisible to text edit and subject change: they match no row and answer 404 `Note not found.` Only `restore: true` can bring it back.
  7. `restore` clears `deletedAt` with no check of how long ago the delete was. The 10 second window is enforced only by the UI (repo comment, AMB-2602 rule 4).
  8. An empty body answers 404 `Note not found.` because no step ran and no note was loaded.
  9. `DELETE` sets `deletedAt` and answers 204 with no body for any id, known or not.
  10. Subject validation errors (`unknown subject kind`, id or label required) are mapped to 400 with the joined messages.
- **Data:** table `focus_session_notes` (`body`, `editedAt`, `subjectKind`, `subjectId`, `subjectLabel`, `deletedAt`). No migration.
- **API and events:** `PATCH` and `DELETE /api/session-notes/:id`. Response of `PATCH` is `{ note }`. No events.
- **UI:** `SessionNotes.tsx` calls `DELETE`, then `PATCH { restore: true }` for undo, and `PATCH { text }` for an inline edit. Other states not read.
- **Repo placement:** `apps/web/src/server/handlers/session-notes/[id]/route.ts`, `packages/db/src/repos/session-notes.ts` (`editSessionNote`, `setSessionNoteSubject`, `deleteSessionNote`, `restoreSessionNote`), `packages/core/src/focus/session-notes.ts` (`NOTE_MAX_CHARS`, `validateSubject`).
- **Dependencies:** folder 65 sessions and notes repo entry.
- **Acceptance:**
  - [ ] A 3000 character `text` is stored as 2000 characters and `editedAt` is set.
  - [ ] `text: "   "` answers 400.
  - [ ] Delete then `restore: true` returns the note with `deletedAt` cleared.
  - [ ] A text edit on a deleted note answers 404.
  - [ ] A subject with kind `task` is refused by zod before the repo runs.
- **Test plan:** handler tests per rule above, including the multi-field order; repo test for the trim and cut. Existing test by name only, contents not read: `apps/web/tests/session-notes-client.test.ts`.
- **Sources:** the handler and `session-notes.ts` lines 60 to 160 (read, verified); `NOTE_MAX_CHARS` and `validateSubject` located in `packages/core/src/focus/session-notes.ts` lines 14 and 151 to 158 (read).
- **Baseline:** [x] `apps/web/src/server/handlers/session-notes/[id]/route.ts`.
- **Arabic and RTL:** note text is free text and takes its own direction. The 2000 limit counts UTF-16 code units through `slice`, so a surrogate pair at the cut could be split. `[unverified]` by run.

### SPR-803 Page link graph, local graph and outgoing links

- **Parent / sub-features:** none in this folder. Related: folder 05 entry 03 (graph view), folder 61 entry 04 (planned link graph and orphans), folder 50 entry 14 (pages handlers).
- **What it does:** three read routes over the stored page links of one workspace. `GET /api/pages/graph` returns every live page as a node and the links between them as edges. `GET /api/pages/:id/graph` returns the neighbourhood of one page. `GET /api/pages/:id/links` returns the links written in one page, resolved or not.
- **Rules and edge cases:**
  1. All three need `?workspaceId=` as a 26 character Crockford id. Missing or malformed answers 400 `A valid workspaceId is required`.
  2. A deleted or unknown workspace throws `workspace_unavailable`, mapped to 404. Core `not_found` is also 404, `locked` is 409, any other page error is 400.
  3. Nodes are live pages only (`deletedAt` null) of the workspace, as `{ id, title, degree }`, sorted by id ascending.
  4. Edges are resolved links between two different live pages, collapsed per ordered pair `from` to `to` with `weight` as the count of links. A link to the same page, an unresolved link, or one touching a deleted page is dropped. Edges are sorted by `from` then `to`. Embeds count as links in the weight. `[unverified]` by run, from `linkRows` mapping `isEmbed` to `embed` and `buildLinkGraph` not filtering on it.
  5. `degree` counts collapsed edges in and out, so two links from A to B count once, and A to B plus B to A count twice for each page.
  6. The local graph takes `depth` from the query, default 1. A non-numeric value falls back to 1 in the handler. The core then floors it and clamps to 1 to 5. Links are followed in both directions. An unknown page id returns `{ nodes: [], edges: [] }` with status 200, not 404.
  7. The local graph keeps the edges whose two ends are both inside the neighbourhood, so it can include edges between two neighbours.
  8. The links route returns `{ links }` with, per link: `sourceBlockId`, `occurrence`, `rawTarget`, `kind`, `embed`, `targetHeading`, `targetPageId`, `targetTitle`, `targetBlockId`, `resolved`. `resolved` is true when `targetPageId` is not null. `targetTitle` is null for an unresolved link.
  9. An unknown or deleted page id on the links route returns `{ links: [] }` with status 200.
  10. The link rows come from `workspace_page_links`, read in full and filtered in memory by the workspace's page ids. Cost grows with total links in the database. `[unverified]` by run.
  11. Neither graph route reads page body text. Both depend on the stored link rows being current.
- **Data:** reads `workspace_pages`, `workspace_page_links` (columns `sourcePageId`, `sourceBlockId`, `occurrence`, `targetPageId`, `targetBlockId`, `kind`, `rawTarget`, `targetHeading`, `isEmbed`). No writes. No migration.
- **API and events:** three `GET` routes above. No events.
- **UI:** a shim for `pages/graph` exists at `apps/web/app/api/pages/graph/route.ts`. Which component calls each route was not found by search of `apps/web/src` and `apps/web/app`. `[unverified]`
- **Repo placement:** `apps/web/src/server/handlers/pages/graph/route.ts`, `pages/[id]/graph/route.ts`, `pages/[id]/links/route.ts`, `packages/db/src/repos/page-graph.ts` (`storedLinkGraph`, `storedLocalGraph`, `storedOutgoingLinks`), `packages/core/src/pages/link-graph.ts` (`buildLinkGraph`, `localGraph`).
- **Dependencies:** folder 05 entry 03, folder 61 entry 04, page links writing (folder 65 pages repo entry).
- **Acceptance:**
  - [ ] Two links from page A to page B give one edge with `weight` 2 and `degree` 1 on both pages.
  - [ ] A link to a deleted page produces no edge.
  - [ ] `depth=9` behaves as 5 and `depth=abc` behaves as 1.
  - [ ] The links route marks an unresolved `[[Missing]]` with `resolved: false` and `targetTitle: null`.
  - [ ] A workspace id of another user's or deleted workspace answers 404.
- **Test plan:** handler tests for each status above; core test for the clamp and collapse. Existing test by name only, contents not read: `apps/web/tests/pages-graph-api.test.ts`.
- **Sources:** the three handlers, `pages/route.ts` lines 1 to 30 (`pageAction`, `pageScope`), `page-graph.ts` lines 1 to 90, `link-graph.ts` in full (read, verified).
- **Baseline:** [x] `packages/db/src/repos/page-graph.ts`.
- **Arabic and RTL:** titles are returned unchanged and no folding is applied. Sorting is by id, not by title.

### SPR-804 Resume a form draft and serve a stored upload

- **Parent / sub-features:** none in this folder. Related: folder 14 entries 21 (save and resume) and 43 (file upload field), folder 54 (public form handlers), folder 63 entry 01 (owner form handlers, including the draft save route).
- **What it does:** `POST /api/forms/draft` returns the saved answers of a draft, with the token in the request body, so a respondent can continue. `GET /api/forms/uploads/:hash` returns the bytes of an uploaded file.
- **Rules and edge cases:**
  1. The draft token travels in the request body (`{ token }`, 16 to 300 trimmed) and is never read from the URL: a bearer token in a path segment reaches access logs, proxy and CDN logs and referrer headers. The retired path-segment route (`forms/draft/[token]`) no longer exists, so a token in a path reads nothing. The table keeps only a hash of it, found with `hashSecret(token)`.
  2. A draft past its `expiresAt` answers the same 404 `Not found` as an unknown token. The comparison is a string comparison of ISO timestamps, `row.expiresAt < now`. A draft is not deleted by this read.
  3. A found draft answers `{ formId, answers, expiresAt }`. The route does not check that the form is still published or not deleted. AS-BUILT, `[unverified]` by run.
  4. Saving a draft (`POST` under `forms/:id/draft`) extends `expiresAt` by the retention days, and the submit path deletes the draft (repo comment, rule 6). Both are outside this entry.
  5. For uploads, the hash is the path segment after `uploads`. It must match 64 lowercase hex characters, else 404. Unknown hash is 404.
  6. A found upload answers with the stored mime (never the request's), `content-disposition: attachment`, `x-content-type-options: nosniff`, `content-security-policy: default-src 'none'; sandbox`, and `cache-control: private, max-age=3600`.
  7. Serving is by content hash only. There is no form id, owner or submission check in the route. Anyone who has the hash gets the bytes (handler comment). The route sends no filename.
  8. Blobs are stored as base64 text in `form_upload_blobs` and decoded to bytes on every read. `[unverified]` by run for large files.
  9. Orphan cleanup (`purgeOrphanUploads`) removes unclaimed upload rows older than a grace period and then unreferenced blobs. It is outside this route and the caller was not searched.
- **Data:** reads `form_drafts` (`tokenHash`, `formId`, `answers` JSON, `expiresAt`, index `form_drafts_token_idx`) and `form_upload_blobs` (`hash`, `mime`, `bytes`, `dataBase64`). No writes. No migration.
- **API and events:** one `POST` route for the draft and one `GET` route for uploads. Shims for both exist at `apps/web/app/api/forms/draft/route.ts` and `apps/web/app/api/forms/uploads/[hash]/route.ts` (read). No events.
- **UI:** none read. Which public form component calls the draft route was not searched.
- **Repo placement:** `apps/web/src/server/handlers/forms/draft/route.ts`, `forms/uploads/[hash]/route.ts`, `forms/guard.ts` (`notFound`, `segmentAfter`), `packages/db/src/repos/forms.ts` (`getFormDraft`, `getUploadBlob`).
- **Dependencies:** the rules in folder 14 entries 21 and 43; folder 63 entry 01.
- **Acceptance:**
  - [ ] A valid token returns the saved answers and `expiresAt`.
  - [ ] An expired token and an unknown token both answer 404 `Not found`.
  - [ ] A hash with uppercase letters or 63 characters answers 404.
  - [ ] The upload response carries `attachment`, `nosniff` and the sandbox CSP.
  - [ ] The response mime equals the stored mime, whatever the request sent.
- **Test plan:** handler tests for each status and header above. Existing test file by name only, contents not read: `apps/web/tests/forms-api.test.ts`.
- **Sources:** both handlers, `guard.ts` lines 1 to 55, `forms.ts` lines 515 to 545 and 915 to 950, `schema.ts` lines 3882 to 3895 and 4023 to 4029 (read, verified).
- **Baseline:** [x] `apps/web/src/server/handlers/forms/draft/route.ts`.
- **Arabic and RTL:** no direction-specific behavior. Answers are returned as stored JSON.
