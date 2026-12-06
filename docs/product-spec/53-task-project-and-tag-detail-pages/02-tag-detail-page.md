# 53.2 Task tag detail page

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/tasks/tags/detail/page.tsx` (247 lines, read in full) and the tag handler. Tasks domain and list pages are owned by folder 12; this file covers the tag detail surface, which no existing entry describes.

### TDT-103 Tag detail: list-and-find load, rename and recolor

- **Parent / sub-features:** area 53 task project and tag detail pages. Children TDT-104.
- **What it does:** `/tasks/tags/detail?id=<id>` opens one tag for renaming and recoloring, with its TODAY time, task count and open-task list.
- **Rules and edge cases:**
  1. Same house pattern as TDT-101: the id is a query parameter via `useIdParam` behind a Suspense boundary with a null fallback.
  2. There is no single-tag endpoint: the page fetches the full `GET /api/tasks-tags` list and finds the id in it, throwing "Tag not found" when absent; that error renders the "Tag not found, it may have been deleted." alert with a link back to `/tasks/tags`. Loading renders two Skeleton blocks.
  3. Rename and recolor edit a draft seeded from the found tag; a stored color outside the palette falls back to `indigo`. Save PATCHes `{ name, color }` to `/api/tasks-tags/{id}`; the route re-normalizes names and answers a name clash with 409, which surfaces through the page's error line. Save is disabled while the name trims to empty.
  4. The palette is the same six keys as the project page, rendered as 44px+ buttons with `aria-pressed` and `aria-label="Color {key}"`.
  5. TODAY time uses `workContextTotals` over ALL tasks (fetched once with `parentId=any&includeDone=1`) and reads `perTag.get(tagId)`; the minutes Badge renders only when nonzero, next to a `{N} tasks` Badge counting this tag's tasks.
  6. The open-task list filters all tasks client-side by `tagIds.includes(tagId)`; the section header counts only not-done tasks, the rows show done struck through, and the empty state shows the `#{name}` add-bar syntax.
  7. Mutations invalidate the `tasks-tags` and `tasks` query keys.
- **Data:** `TagResponse` (id, name, color); draft; all-tasks `TasksResponse`.
- **API and events:** `GET /api/tasks-tags`; `PATCH /api/tasks-tags/{id}`; `GET /api/tasks?parentId=any&includeDone=1`.
- **UI:** color dot + name + Badge row, TextField, palette, Save.
- **Repo placement:** `apps/web/app/tasks/tags/detail/page.tsx` (list-and-find query lines 75 to 84, save mutation lines 105 to 110, filter line 123); handler `apps/web/src/server/handlers/tasks-tags/[id]/route.ts`.
- **Dependencies:** TDT-104; folder 12 task core; `@learning-hub/core` `workContextTotals`.
- **Acceptance:**
  - [ ] An id absent from the tag list lands on the not-found alert.
  - [ ] A duplicate rename surfaces the 409 message in the page error line.
  - [ ] The TODAY Badge hides at zero minutes.
- **Test plan:** component test with mocked transport for find-miss, save-409 and badge paths.
- **Sources:** repo verified at 6324989: `apps/web/app/tasks/tags/detail/page.tsx`, `apps/web/src/server/handlers/tasks-tags/[id]/route.ts` (PATCH re-normalize and 409).
- **Baseline:** [x] implemented: the page ships.
- **Arabic and RTL:** labels, the delete dialog and the saved line are catalog strings in both locales (`s4r.tags.*`, `s4l.tasks-detail.*`); the tag name and task titles keep their own script. Tests: `apps/web/tests/dom/task-project-tag-detail.test.tsx`.

### TDT-104 Tag delete: unlink-every-task cascade

- **Parent / sub-features:** TDT-103. Children: none.
- **What it does:** Deleting a tag removes the tag from every task that carries it and then removes the tag row; the tasks themselves are never deleted.
- **Rules and edge cases:**
  1. `DELETE /api/tasks-tags/{id}` unlinks every task first, then removes the row; the cascade lives in the repo layer, so no client loop is needed or wanted.
  2. The Delete button's aria-label states the consequence ("tasks are unlinked, not deleted"); like the project page the button opens a confirm dialog that states the task count and that the tasks are kept; only its Delete button sends the request.
  3. On success the page invalidates `tasks-tags` and `tasks` and navigates to `/tasks/tags`; a failure surfaces in the page error line with the fallback "Could not delete the tag".
  4. After deletion, any open detail view of that tag id hits the TDT-103 not-found path on its next load, since the list-and-find no longer resolves.
- **Data:** none of its own.
- **API and events:** `DELETE /api/tasks-tags/{id}`.
- **UI:** the danger Delete Button.
- **Repo placement:** `apps/web/app/tasks/tags/detail/page.tsx` (delete mutation lines 112 to 120); handler `apps/web/src/server/handlers/tasks-tags/[id]/route.ts` (DELETE).
- **Dependencies:** TDT-103; folder 12 task core.
- **Acceptance:**
  - [ ] Deleted tags leave their tasks intact and tagless on the Tasks page.
  - [ ] Success navigates to the tags list.
- **Test plan:** handler test for the unlink cascade; component test for navigation.
- **Sources:** repo verified at 6324989: `apps/web/app/tasks/tags/detail/page.tsx`, `apps/web/src/server/handlers/tasks-tags/[id]/route.ts`.
- **Baseline:** [x] implemented: delete ships.
- **Arabic and RTL:** unaffected beyond TDT-103.
