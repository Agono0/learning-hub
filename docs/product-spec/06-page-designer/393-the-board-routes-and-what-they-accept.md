# 06.393 Page designer: the board routes and what they accept

**Status:** reachable - `apps/web/src/server/handlers/canvas/[id]/route.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The routes are `apps/web/src/server/handlers/canvas/route.ts` and `apps/web/src/server/handlers/canvas/[id]/route.ts`, over the `canvases` table in `packages/db/src/schema.ts`. The repo write rules are DSG-38900 to DSG-38904, and a deleted board is DSG-39200.

### DSG-39300 A board scope that is any string

- **Parent / sub-features:** child of DSG-38904, children DSG-39300.1 (the scope), DSG-39300.2 (the link to a course or idea), DSG-39300.3 (limits)
- **What it does:** Records that the create route takes `scope` as any string while the table comment names three values, and sets the rule that the route accepts only those three.
- **Rules and edge cases:**
  - 1. A scope other than free, course or idea is refused with a plain message.
  - 2. A scope of course or idea needs a `scopeId`, and a scope of free must have none.
  - 3. The app never stores a scope that no screen can open.
  - 4. A board with a scope id that names no course or idea is refused at create.
  - 5. A missing scope still means free.
  - 6. The board list shows the scope as a word beside the title.
  - 7. The three values live in one list that the route, the table comment and the list screen all read.
- **Data:** the board's scope and scope id.
- **API and events:** `POST /api/canvas` returns a refusal for a bad scope.
- **UI:** the board list; states: scope shown.
- **Repo placement:** `apps/web/src/server/handlers/canvas/route.ts` for `createCanvasSchema`.
- **Dependencies:** DSG-38904.
- **Acceptance:**
  - [ ] Three values only.
  - [ ] Scope id paired.
  - [ ] No unopenable scope.
  - [ ] Bad id refused.
  - [ ] One list of values.
- **Test plan:** unit (post a scope of `team`, post a course scope with no id), manual script (create one board of each scope).
- **Sources:** `apps/web/src/server/handlers/canvas/route.ts`, `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` `createCanvasSchema` sets `scope: z.string().optional()` and `createCanvas` writes `input.scope ?? 'free'`; the `free|course|idea` list is only a comment in the schema at commit 37105ab.
- **Arabic and RTL:** The scope words are translated.

### DSG-39301 A scope id of zero

- **Parent / sub-features:** child of DSG-39300, children DSG-39301.1 (the id), DSG-39301.2 (the caller), DSG-39301.3 (limits)
- **What it does:** Records that the create route accepts only a positive whole `scopeId` and that the repo turns a missing one into null, and sets how a caller who sends zero is treated.
- **Rules and edge cases:**
  - 1. A scope id of zero, a negative number or a fraction is refused by the route, as it is today.
  - 2. The refusal says the id must be a positive whole number.
  - 3. A missing id is stored as null and is not an error for a free board.
  - 4. The app never stores zero as a stand-in for no id.
  - 5. A caller that sends the id as text gets the same refusal, not a silent conversion.
  - 6. The repo called from the command line follows the same rule, since it has no route in front of it.
  - 7. A test calls the repo with zero and finds it refused or stored as null by a stated rule.
- **Data:** the board's scope id.
- **API and events:** `POST /api/canvas`.
- **UI:** none; this is a route rule.
- **Repo placement:** `route.ts` for the schema and `packages/db/src/repos/canvas.ts` for `createCanvas`.
- **Dependencies:** DSG-39300.
- **Acceptance:**
  - [ ] Zero refused.
  - [ ] Plain message.
  - [ ] Null for none.
  - [ ] No zero stored.
  - [ ] Repo follows the rule.
- **Test plan:** unit (route with 0, -1, 1.5 and "3"; repo with 0), manual script (post each).
- **Sources:** `apps/web/src/server/handlers/canvas/route.ts`, `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[x]` the route uses `z.number().int().positive().optional()` for `scopeId`; `[ ]` `createCanvas` has no check of its own and writes `input.scopeId ?? null`, so a direct call with zero would store zero, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39302 A delete that answers yes for a board that is not there

- **Parent / sub-features:** child of DSG-39200, children DSG-39302.1 (the answer), DSG-39302.2 (the caller), DSG-39302.3 (limits)
- **What it does:** Records that the delete route ignores the result of `deleteCanvas` and always answers ok, and sets what a second delete returns.
- **Rules and edge cases:**
  - 1. A delete of a board that is already gone answers not found, as the read and the patch do.
  - 2. The first delete answers ok and the tombstone rule in DSG-39200 still applies.
  - 3. The app never tells a screen a board was deleted when no row changed.
  - 4. A screen that gets not found drops the board from its list without an error banner.
  - 5. The id check refuses zero, negative and fractional ids before any delete runs.
  - 6. Two tabs deleting one board leave one tombstone, not two.
  - 7. The repo already returns a boolean, so the route uses it with no new repo code.
- **Data:** the board row and its tombstone.
- **API and events:** `DELETE /api/canvas/[id]`.
- **UI:** the board list; states: already deleted.
- **Repo placement:** `apps/web/src/server/handlers/canvas/[id]/route.ts` for `DELETE`.
- **Dependencies:** DSG-39200.
- **Acceptance:**
  - [ ] Second delete not found.
  - [ ] First delete ok.
  - [ ] No false yes.
  - [ ] No error banner.
  - [ ] One tombstone.
- **Test plan:** unit (delete twice, count tombstones), manual script (delete one board from two tabs).
- **Sources:** `apps/web/src/server/handlers/canvas/[id]/route.ts`, `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[x]` `parseId` refuses non-positive and non-whole ids with a 400 and `deleteCanvas` returns `ok` only when `changes > 0`; `[ ]` the `DELETE` handler calls `deleteCanvas(parseId(id))` and returns `{ ok: true }` whatever the result, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39303 A read of a board by an id the other routes would refuse

- **Parent / sub-features:** child of DSG-39300, children DSG-39303.1 (the id), DSG-39303.2 (the answer), DSG-39303.3 (limits)
- **What it does:** Records that `GET` reads the id with `Number(id)` and no `parseId`, and sets the rule that all three methods check the id the same way.
- **Rules and edge cases:**
  - 1. A read with an id that is not a positive whole number answers 400 invalid id, as the patch and delete do.
  - 2. An id that is a valid number with no board answers 404 not found.
  - 3. The app never lets an id of text reach the query as not a number.
  - 4. An empty id is refused, since `Number('')` is zero.
  - 5. A fraction such as 1.5 is refused and is not looked up.
  - 6. The not found answer keeps its own words and does not reveal whether the id was ever used.
  - 7. The three methods share one id function.
- **Data:** the id in the address.
- **API and events:** `GET /api/canvas/[id]`.
- **UI:** the board page; states: board not found.
- **Repo placement:** `apps/web/src/server/handlers/canvas/[id]/route.ts` for `GET`.
- **Dependencies:** DSG-39300.
- **Acceptance:**
  - [ ] Bad id gives 400.
  - [ ] Missing board gives 404.
  - [ ] No query for text.
  - [ ] Empty refused.
  - [ ] One id function.
- **Test plan:** unit (read with "abc", "", "1.5", "0" and a missing id), manual script (open each address).
- **Sources:** `apps/web/src/server/handlers/canvas/[id]/route.ts`.
- **Baseline:** `[ ]` `GET` calls `getCanvas(Number(id))`, so "abc" becomes NaN and "" becomes 0 and both fall to the 404 answer instead of 400; this is not a data fault but the three methods disagree, at commit 37105ab.
- **Arabic and RTL:** The not found line is translated.

### DSG-39304 Limits of the board routes

- **Parent / sub-features:** child of DSG-39300, children DSG-39304.1 (the limits), DSG-39304.2 (the caller), DSG-39304.3 (checks)
- **What it does:** Holds the limits for the board routes, and records what the routes leave open.
- **Rules and edge cases:**
  - 1. The list route returns the 50 most recently updated boards and has no way to ask for more.
  - 2. A person with more than 50 boards finds the rest through a page control, on the rule in 06.113.
  - 3. The patch route has no limit on how many items or edges one board holds, and a limit is set by the owner of 06.49.
  - 4. The positions and width of an item accept any number, and the screen clamps them when drawing.
  - 5. The app never trusts a screen to have checked what a route accepts.
  - 6. The patch route answers `{ ok: true }` with no board, so a screen keeps its own copy until it reads again.
  - 7. A caller that sends an unknown field finds it ignored, by the zod default.
- **Data:** none beyond the board.
- **API and events:** none.
- **UI:** none; this is a route rule.
- **Repo placement:** both route files under `apps/web/src/server/handlers/canvas/`.
- **Dependencies:** DSG-39300.
- **Acceptance:**
  - [ ] 50 is a stated limit.
  - [ ] Page control for the rest.
  - [ ] Size limit left to its owner.
  - [ ] Routes check for themselves.
  - [ ] Unknown fields ignored.
- **Test plan:** unit (list with 51 boards), manual script (read the list and count).
- **Sources:** `apps/web/src/server/handlers/canvas/route.ts`, `apps/web/src/server/handlers/canvas/[id]/route.ts`.
- **Baseline:** `[x]` `GET /api/canvas` calls `listCanvases({ limit: 50 })` with no offset; `[ ]` `patchCanvasSchema` has no `.max()` on either array at commit 37105ab.
- **Arabic and RTL:** Direction independent.
