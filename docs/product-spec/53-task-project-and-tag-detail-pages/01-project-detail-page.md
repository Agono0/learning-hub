# 53.1 Task project detail page

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/tasks/projects/detail/page.tsx` (447 lines, read in full) and the project handlers. Tasks domain and list pages are owned by folder 12; the project bookmarks slice of this page is owned by `../16-mobile-native-accessibility/85-project-bookmarks.md` and is out of scope here; this file covers the editable project surface and its actions, which no existing entry describes.

### TDT-101 Project detail: query-param route, editable fields and sanitized notes preview

- **Parent / sub-features:** area 53 task project and tag detail pages. Children TDT-102..104.
- **What it does:** `/tasks/projects/detail?id=<id>` opens one project for editing: title, notes with a live Markdown preview, backlog flag and palette color, behind a header that shows the project's state, its TODAY time and its open-task count.
- **Rules and edge cases:**
  1. The id is a query parameter read through `useIdParam` (a positive integer or null), not a route segment, because the native apps ship a static export; the page sits behind a Suspense boundary with a null fallback and renders nothing until an id resolves.
  2. The row loads with `GET /api/tasks-projects/{id}` (404 when missing); a finished failed load renders the "Project not found, it may have been deleted." alert with a link back to `/tasks/projects`. Loading renders three Skeleton blocks.
  3. The loaded row seeds a client draft; every field edits the draft and nothing is written until Save. A stored color outside the six-key palette falls back to `indigo`.
  4. The notes preview renders only when the draft notes are non-blank, through the kit `Markdown` component (sanitized; untrusted notes never render raw HTML).
  5. The header badges: `backlog` (warning) when flagged, `archived` (neutral) when `archivedAt` is set, the TODAY minutes Badge only when nonzero, and an open-count Badge that excludes done and won't-do tasks. TODAY time comes from `workContextTotals(tasks, today).perProject` with `today` fixed on mount.
  6. Save PATCHes `{ title (trimmed), notes, backlogFlag, color }` to `/api/tasks-projects/{id}`; the route validates title 1 to 200 chars, notes up to 10,000 chars nullable, color up to 40 chars. The Save button is disabled while the trimmed title is empty and shows its loading state during the mutation.
  7. Successful mutations invalidate the `tasks-projects` and `tasks` query keys; failures surface in a page-level `role="alert"` line with a specific fallback message.
- **Data:** `ProjectRow` (id, title, notes, backlogFlag, color, archivedAt); draft; `TasksResponse`.
- **API and events:** `GET` and `PATCH /api/tasks-projects/{id}`; `GET /api/tasks?projectId={id}&parentId=any&includeDone=1`.
- **UI:** color dot + title + Badge row, TextField, TextArea, Markdown preview panel, palette buttons (`aria-pressed`, `aria-label="Color {key}"`), the backlog toggle, Skeleton loading.
- **Repo placement:** `apps/web/app/tasks/projects/detail/page.tsx` (queries lines 123 to 134, draft effect lines 136 to 146, save mutation lines 145 to 149, preview line 238); handler `apps/web/src/server/handlers/tasks-projects/[id]/route.ts`.
- **Dependencies:** TDT-102; folder 12 task core; `@learning-hub/core` `workContextTotals`; `apps/web/src/lib/use-id-param.ts`.
- **Acceptance:**
  - [ ] A missing or non-integer id renders nothing and fires no request.
  - [ ] A 404 lands on the not-found alert, not a crash.
  - [ ] Notes containing HTML render as sanitized Markdown, never as markup.
- **Test plan:** component test with mocked transport for the load, draft, save and not-found paths.
- **Sources:** repo verified at 6324989: `apps/web/app/tasks/projects/detail/page.tsx`, `apps/web/src/server/handlers/tasks-projects/[id]/route.ts` (PATCH schema), `apps/web/src/lib/use-id-param.ts`.
- **Baseline:** [x] implemented: the page ships.
- **Arabic and RTL:** the title, notes and preview keep the direction of their own script; labels and badges are English literals.

### TDT-102 Project actions: duplicate, archive, restore, delete and the task list

- **Parent / sub-features:** TDT-101. Children: none.
- **What it does:** The footer row carries the project's lifecycle actions, and below it the page lists every task in the project with its status badge and due date.
- **Rules and edge cases:**
  1. Duplicate `POST /api/tasks-projects/{id}/duplicate` copies the project with its OPEN tasks only (done and won't-do stay behind); duplicating an archived project is a 400, restore it first.
  2. Archive `POST .../archive` is idempotent shelving that records `archivedAt`; Restore `POST .../restore` clears it. The footer shows exactly one of the two buttons, chosen from the loaded row's `archivedAt`.
  3. Delete `DELETE /api/tasks-projects/{id}` applies SP semantics: the project's tasks move to the inbox, the row is removed, and time logs and history stay. On success the page navigates to `/tasks/projects`. The button opens a confirm dialog (title, the task count, the inbox consequence, "cannot be undone", Cancel focused first); only its Delete button sends the request. The aria-label also states the inbox consequence.
  4. All four mutations share the invalidate-then-error pattern of TDT-101 rule 7 with action-specific fallbacks ("Could not duplicate", "Could not archive", "Could not restore", "Could not delete the project").
  5. The task list fetches `parentId=any&includeDone=1` (flat, done included) and renders one row per task: a status Badge (`done` success, `won't do` danger, else `open` neutral), the title struck through when done, and the due date cut to its date part.
  6. The empty state points to the Tasks page and shows the `+{title}` add-bar syntax.
- **Data:** the project's task rows (id, title, isDone, wonthado, due).
- **API and events:** the three POST endpoints and DELETE above; the tasks query of TDT-101.
- **UI:** four Buttons (`min-h-[44px]`, destructive Delete in danger variant), the "Tasks (N)" section.
- **Repo placement:** `apps/web/app/tasks/projects/detail/page.tsx` (mutations lines 151 to 176, footer lines 353 to 397, task list lines 400 to 436); handlers under `apps/web/src/server/handlers/tasks-projects/[id]/`.
- **Dependencies:** TDT-101; folder 12 for inbox and task semantics.
- **Acceptance:**
  - [ ] Duplicating an archived project surfaces the route's 400 as the page error.
  - [ ] Delete moves tasks to the inbox (they remain visible on the Tasks page) and navigates away.
  - [ ] An archived project shows Restore and no Archive button.
- **Test plan:** handler tests for duplicate-open-only and delete-to-inbox; component test for the footer toggle and navigation.
- **Sources:** repo verified at 6324989: `apps/web/app/tasks/projects/detail/page.tsx`, `apps/web/src/server/handlers/tasks-projects/[id]/duplicate/route.ts`, `archive/route.ts`, `restore/route.ts`, `route.ts` (DELETE).
- **Baseline:** [x] implemented: all four actions ship.
- **Arabic and RTL:** the action labels, the empty state, the bookmark type badges, the delete dialog and the saved, duplicated, archived and restored lines are catalog strings in both locales (keys `s4r.projects.*`, `s4l.tasks-detail.*`); task titles keep their own script. Tests: `apps/web/tests/dom/task-project-tag-detail.test.tsx`.
