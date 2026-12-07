# Routes with no browser caller: a corrected list

Source tree: main a39400be. Method: `scripts/route-callers.mjs` (1085 registry routes, 865 with a browser caller, 220 with none) plus a second pass, described below. This file replaces the single number "220 unwired" with ranges and a split.

## What the number can and cannot say

`route-callers.mjs` only matches `/api/...` written out in full, or a builder that puts a parameter straight after `/api/`. It does not follow clients that build the path from a wrapper. `apps/web/src/lib/l7-api.ts` is one: `call(workspaceId, 'api-keys')` adds the `/api/` prefix, and six panels under `components/automations` import it. So the 220 overstates the unreferenced set, and the error runs in one direction.

The second pass scanned every non-test, non-handler source file under apps, packages and plugins for a quoted path that matches the route tail (and, in `apps/web`, for a quoted `/<last-segment>` suffix). It still cannot see a path assembled from pieces at runtime, and a single-word tail such as `reviews` matches unrelated strings, so those are marked "string match only".

| Class | Routes | Meaning |
|---|---|---|
| A | 30 | Called from the browser through a client we resolved |
| B | 21 | External caller by design (not this app's browser) |
| C | 3 | Job or scheduler route |
| D | 7 | Called by the CLI, no browser caller |
| E | 52 | Possible builder call: a string match exists, not confirmed |
| F | 107 | No caller found by any method |

Range for "genuinely uncalled by the browser": at least 107 (class F, nothing found), at most 159 if every class E match turns out to be a false match. Classes B, C and D are not dead: their callers are not a browser. Class A is wired.

Not in scope for this file: the 51 unresolved dynamic call sites `route-callers.mjs` reports. Any of them could be the caller of a class E or F route.

## Known blind spot, found by checking a header claim

Several handler headers say a panel calls them. The thread routes were the test. `components/pages/ThreadPanel.tsx` exists and does call resolve and reopen, but through `pagesRequest(`threads/${id}/${path}`)` where `path` is a variable set to `'resolve'` or `'reopen'`. A pass that matches quoted literal paths cannot see a path that ends in a variable. `SuggestionPanel.tsx` does the same with `${action}` for accept and reject. A second pass for a path whose last segment is a variable, with the segment's name quoted elsewhere in the same file, found 4 real callers (now in class A, so F fell from 109 to 107 and E from 54 to 52) and 1 false match (`/api/cards/occlusion`).

What this means for the rest: class F is an upper bound only for routes whose last segment is fixed text. Any route called as `${base}/${verb}` with `verb` set elsewhere is still invisible if the file does not name the verb next to the family path. Read a class F route's neighbours before trusting its row.

Second finding from the same check: the panel calls `/api/threads/[id]/resolve`. The header of `/api/pages/[id]/threads/[threadId]/resolve` also says "the panel's resolve bar calls these", and no client calls that path. This is not a plain duplicate. The two routes re-export different handler files (`handlers/pages/[id]/threads/[threadId]/{resolve,reopen}` and `handlers/threads/[id]/{resolve,reopen}`). They differ in authorization (the pages-scoped one scopes by page and `content.comment`; the threads-scoped one looks the thread up anywhere and checks workspace membership), in 404 text, and in response shape (`{ ok: true, thread }` against `{ thread }`). The pages-scoped pair is also referenced by `tests/comments-moderation-api.test.ts`, `tests/member-reach.test.ts`, `tests/role-matrix.test.ts`, `tests/fixtures/undeclared-routes.json`, `src/lib/key-route-policy.json`, `docs/security/authorisation-map.md` and `scripts/route-smoke/manifest.json`. So it is a second, differently-authorised path with tests and no client. Whether to keep, merge or remove it is a maintainer decision and nothing here removes it.

## Five routes with no handler tests, no docs mention and no caller found

Named as candidates, not recommended for deletion. A route that looks quiet is not shown to be dead.

- `/api/templates/releases/[version]`
- `/api/share/plan/group`
- `/api/database-templates`
- `/api/database-templates/[templateId]`
- `/api/databases/[id]/row-templates/[templateId]`

## How to read the verdict columns

The decision to wire or delete is the maintainer's. The "Keep signal" column only reports what a person might be halfway through: handler tests (T), a mention in a docs file (D), a handler longer than 40 lines. A route with T=0, D=0 and a short handler is the cheapest to delete. "To wire" says what has to be true for it to be called.

## Class F: No caller found by any method (107)

Nothing found by `route-callers.mjs`, the full-path grep, the tail match or the suffix match. These are the candidates.

| Route | Methods | What it does | Evidence | Keep signal | To wire (heuristic: "cheap" only means a components dir with a similar name exists) |
|---|---|---|---|---|---|
| `/api/admin/audit/retention` | GET/POST | the window in days and its bounds | none | T=4 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/admin/invite-mail/events` | POST | the mail system reports what happened to an invitation's mail (WS-2, MLG-001 rule 2) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/admin/members/deactivate` | POST | (spec 15.55, DAC-001) | none | T=4 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/admin/members/reactivate` | POST | (spec 15.55, DAC-003) | none | T=4 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/ambient/presets` | GET/POST | saved mixer presets (AMB-103) | none | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/ambient/presets/[id]` | DELETE/PATCH | rename or delete one saved mixer preset. | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/assignments/[id]/submissions` | GET/POST | Turn in a shared page for an assignment (spec 09 COL-1080 to COL-1085) | none | T=0 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/auth/sessions/touch` | POST | one authenticated request on a session (PRM-350 rules 2 and 3) | none | T=2 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/billing/tax-exemption` | GET/POST | The owner's tax-exemption claim (TXE-001, spec 15.45) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/blocks/[id]` | PATCH | A block's text direction (spec 09 COL-1210) | none | T=0 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/canvas/[id]/views/[viewId]` | DELETE/PATCH | Canvas view rename, move and delete (spec 05.46 KNW-593 rules 4 and 6). | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/capture/remove-tag` | POST | { captureId, tag } (RLS-003 rule 4): remove a tag from one capture | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/cards/[id]/forget` | POST | forget one card (spec 10.68 FGT-001) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/cards/[id]/set-due` | POST | set one card's due date by hand (spec 10.51 RSC-001) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/cards/occlusion` | POST | Batch generates individual review cards for each occlusion region. | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/channels/[id]/reports` | GET/POST | flagging a shared card's error to its publisher (spec 10.108 RCE-001) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/cognitive/hypercorrection` | GET/POST | Butterfield & Metcalfe (2001) crucible | none | T=1 D=2 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/cognitive/structural-invariance` | GET/POST | Rohrer & Taylor (2007) structural invariance engine | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/commitments/adjudicate` | POST | persist the weekly adjudication (spec 31/ECO-1006) | none | T=1 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/courses/shared/[token]/withdraw` | POST | the sharer takes the link back (spec 20 LMS-147) | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/curriculum/classroom/gradebook-csv` | GET | the cohort gradebook as a CSV a spreadsheet opens with no conversion (LMS-054) | none | T=0 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/curriculum/classroom/guardian-preview` | GET | the short report a guardian would get for one period (LMS-055), shown to the teacher first | none | T=0 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/curriculum/classroom/learner` | GET | what a teacher may see about one learner in their own course (LMS-053) | none | T=0 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/curriculum/classroom/overview` | GET | the class overview a teacher opens first (LMS-050) | none | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/curriculum/classroom/queue` | GET | the marking queue a teacher works through one submission at a time (LMS-051) | none | T=0 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/curriculum/import/bundle` | GET/POST | import a course from a folder (spec 20.6, LMS-070) | none | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/database-templates` | GET/POST | Workspace templates (DBS-075, DBS-081). | none | T=0 D=0 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/database-templates/[templateId]` | DELETE/PATCH | Editing a template makes its next version and leaves every database created from it alone (DBS-082 rule 1) | none | T=0 D=0 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/databases/[id]/row-templates/[templateId]` | DELETE/PATCH | (no header comment; read the handler) | none | T=0 D=0 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/diagnostics/platform-edges` | GET | the device report as data, from the one engine | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/exam-attempts/question-analysis` | GET | question-level analysis for one exam (spec 20.04 LMS-052) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/exam-prep/plan/drift` | GET | has the plan the learner saved gone out of date (spec 19/03, PLN-125)?  The saved plan carries the inputs it was computed from | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/exam-prep/plan/regenerate` | POST | the one action a stale plan's offer runs (spec 19/03, PLN-125) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/focus/blocklist/check` | POST | decide one navigation outside the extension | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/focus/max/extend` | POST | extend a running Max Focus session (M2-04) | none | T=1 D=2 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/forms/[id]/deletion-requests` | GET | the owner's task list of submitters who asked for deletion (FRS-006 rule 10). | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/forms/[id]/deletion-requests/[requestId]` | PATCH | the owner decides: `delete` removes the response, `decline` keeps it | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/forms/[id]/draft` | POST | save a draft for save-and-resume (FFM-004): the answers live server-side for the stated period and the server issues the token; the browser keeps it a | none | T=3 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/forms/[id]/rotate-link` | POST | rotate the public link (FRS-005 rule 9): the old link stops at once | none | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/forms/draft` | POST | resume a saved draft (FFM-004) | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/filters` | GET/POST | Saved graph filters (spec 05.22 KNW-360 data) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/filters/[id]` | DELETE | Delete a saved graph filter (spec 05.22 KNW-360 data) | none | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/history/clusters` | GET | Clusters at a date (spec 05.23 KNW-374): rebuild the graph for the date from the event log and cluster it with the fixed-seed community method (rule 1 | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/local` | GET | Local graph of one note (spec 05.47 KNW-600, filters KNW-602; route named in the spec) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/presets` | GET/POST | Graph presets (spec 05.22 KNW-363; route named in the spec) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/presets/[id]` | DELETE/PATCH | One graph preset (spec 05.22 KNW-363 rule 6: the modified marker's update action) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/presets/[id]/default` | POST | Default preset for the graph view or the local graph (spec 05.22 KNW-363 rule 5) | none | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/presets/[id]/scope` | PATCH | Share a preset (spec 05.22 KNW-364; route named in the spec) | none | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/home/landing` | GET | where the app opens (spec 04.44 PGS-551) | none | T=0 D=2 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/links/ambiguous` | GET | title links that two live pages answer to, with both candidates (spec 05 KNW-247) | none | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/links/ambiguous/resolve` | POST | { sourcePageId, blockId, runIndex, title, targetPageId } Bind an ambiguous link to the page the author picks (spec 05 KNW-247) | none | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/links/backlinks` | GET | backlinks grouped by source page and paged by source title (spec 05 KNW-160 rule 7): at most 500 per page, the true total kept. | none | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/links/common` | GET | pages both pages are linked with, either direction. | none | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/links/counts` | GET | incoming and outgoing counts for up to 200 pages (spec 05 KNW-700, KNW-701, KNW-702) | none | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/links/stats` | GET | per-page link counts (spec 05 KNW-160 rule 1): distinct in-degree and raw counts, outgoing links by target state, by type, and context coverage. | none | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/links/stats/vault` | GET | the vault link report (spec 05 KNW-160 rules 3, 5 and 6): states, types, degree distribution, orphans, and the time it was computed with a stale marke | none | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/marketplace/moderators` | DELETE/GET/POST | who may moderate, and who decides that (workspace rule 11) | none | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/me/reads` | GET | a member's own page read events, newest first (PRM-039 rule 5) | none | T=2 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/me/workspaces` | GET | the workspaces the caller holds a seat in, named | none | T=1 D=0 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/nearby/discovery` | GET/POST | | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/notes/import/mappings` | GET/POST | saved import mappings (IPT-003) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/notifications/digest` | GET/POST | Collaboration digest (spec 09 COL-039) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/one-time` | POST | create a one time secret (spec 27.55 and 27.99, ENC-541) | none | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/one-time/[id]` | DELETE/GET | the creator's view and revocation (spec 27.55 and 27.99) | none | T=1 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/one-time/[id]/open` | POST | claim a read and hand back the ciphertext (ENC-542, ENC-543) | none | T=1 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/online/library/manage` | GET/POST | the workspace's own library list, and unpublishing (MKT-502/503) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/online/usage` | GET/POST | the workspace's aggregated design usage (MKT-504) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/mentions/scan` | POST | scan one page for plain text that names another page without linking it (spec 05 KNW-310) | none | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/peer-reviews` | GET/POST | Peer review of a shared page (spec 09 COL-1070 to COL-1075) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/reviews/[reviewId]` | DELETE/POST | POST { action: 'approve' / 'changes', comment? } -> the reviewer votes | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/threads` | POST | Inline comment threads (spec 04 PGS-310, PGS-311) | none | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/threads/[threadId]/resolve` | POST | Resolve or reopen one inline thread (spec 09 COL-020/COL-024): the panel's resolve bar calls these, and a thread outside the caller's workspace answer | none | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/unread` | GET | Unread markers on a page (spec 09 COL-1150 to COL-1155) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/outdated` | GET | pages past their review interval, longest overdue first (spec 04.35 PGS-463 rule 5) | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/slugs` | GET | Resolve a page slug (spec 04 PGS-366) | none | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/statuses` | GET/PUT | GET -> { statuses, counts }: the workspace's status values (the defaults until it chan | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/plans/seats` | GET | the billable seat count (ENT-004, spec 15.2) | none | T=1 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/plans/trial` | POST | start a trial (ENT-005, spec 15.2) | none | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/preferences` | GET/PUT | the settings a person carries between their own devices: theme, haptics and the collapsed sidebar groups | none | T=1 D=0 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/quotes/milestone` | GET | (QTS-503) | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/raids` | POST | opens a raid (spec 21 SOC-1404) | none | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/reader/documents/[id]/text-layers` | POST/PUT | | none | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/reports/[id]/dismiss` | POST | the publisher closes a report without acting on it (spec 10.108 RCE-001.5) | none | T=1 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/scenes/slots` | GET/PATCH/PUT | which scene a part of the day opens (AMB-1203) | none | T=2 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/search/index` | GET/POST | how fresh the search index is, and the local rebuild (spec 09 COL-122) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/search/saved` | DELETE/GET/POST | saved shared searches (spec 09 COL-125) | none | T=3 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/sessions/custom` | POST | the count a custom session would yield, and the cards it would run over (spec 10.107 CSM-001) | none | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/settings/capacity` | GET/PUT | the learner's study capacity and per-day ceilings (spec 19/03, PLN-126) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/share/plan/group` | GET | the plans a group holds (spec 19.14, PLN-233) | none | T=0 D=0 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/sites/[id]/mode` | PATCH | set the site's one access mode (spec 14.4 SIT-002) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/study-sessions/[id]` | DELETE/PATCH | | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/submissions/[id]/withdraw` | POST | Take a turn in back (spec 09 COL-1083) | none | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/tasks-time/stop` | POST | Tasks handlers batch C (S3-18) — time tracking stop | none | T=1 D=2 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/tasks-time/tick` | POST | Tasks handlers batch C (S3-18) — time tracking tick | none | T=2 D=2 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/templates/releases/[version]` | GET/PATCH | what a published release says about itself (spec 49.05, VTB-500, VTB-520, VTB-540) | none | T=0 D=0 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/webhooks/[id]/disable` | POST | deliveries stop at once; the endpoint and its log are kept and the action writes an audit row (WMG-003 rules 4, 5 and 8). | none | T=1 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/webhooks/events` | GET | the pull side (WHK-005) | none | T=1 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/widget-presets` | GET/POST | | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/widgets/snapshot` | GET | the snapshot a home screen or lock screen widget draws from (spec 16.02 MOB-007) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/[id]/me` | GET/PATCH | A member's own name and color in a workspace (spec 09 COL-1110 to COL-1115) | none | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/identity` | GET/PATCH | and PATCH /api/workspaces/identity (spec 15.56, WIC-001) | none | T=2 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/plan-requests` | GET/POST | | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/plan-requests/approve` | POST | { workspaceId, requestId, note? } (spec 15.36, PLC-002) | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/plan-requests/decline` | POST | { workspaceId, requestId, note? } (spec 15.36, PLC-002) | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/slug-available` | GET | availability for the create screen's slug field (WCR-002, spec 15.12) | none | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/usage-members` | GET | (spec 15.38, USG-001 to USG-003) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/world/market/refund` | POST | undo a marketplace purchase (spec 30/ECO-509) | none | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |

## Class E: Possible builder call: a string match exists, not confirmed (52)

Read the files named in "Evidence" to decide. If the match is a real call, the route is class A.

| Route | Methods | What it does | Evidence | Keep signal | To wire (heuristic: "cheap" only means a components dir with a similar name exists) |
|---|---|---|---|---|---|
| `/api/access/links` | DELETE/GET/POST | (PRM-010, PRM-011, PRM-017, PRM-018): share links for one page | suffix: LinkTypesPanel.tsx, LinksPanel.tsx, fixtures.ts | T=4 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/audit` | GET | The audit log of a whole workspace (spec 04 PGS-562) | cli: advanced-learning.ts, cognitive.ts; web: InformationGapStudio.tsx, SkillsStudio.tsx; suffix: AuditLogPanel.tsx, fixtures.ts, shim-next-nav.ts; string match only | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/canvas/[id]/views` | GET/POST | Canvas views (spec 05.46 KNW-593): list and create bookmarked views of a board | suffix: DatabaseWorkspace.tsx | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/capture/items/export` | GET | The capture items as an export file (CAP-27 rule 3, CAP-35 rule 5): bodies untouched, provenance in a metadata block, and items from a private window  | suffix: ExamContentPanel.tsx, HistoryPanel.tsx, TaskTemplatePicker.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/capture/merge-log/undo` | POST | | suffix: page.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/cognitive/interleaving` | GET/POST | Rohrer & Taylor interleaving practice scheduler & discrimination engine | suffix: nav.ts, route-titles.ts | T=2 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/comments/[id]/report` | POST | Report one comment (spec 09 COL-026): a reason from the list, stored once per report, and a notice to page admins only | suffix: Reader.tsx | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/complex-problem-solving` | GET/POST | Runtime-neutral API handler for Complex Problem Solving (CPS) Micro-World Studio  Grounded in: - Dietrich Dörner (1996) The Logic of Failure - Frensch | suffix: nav.ts, route-titles.ts, s4-entry.tsx; string match only | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/curriculum/courses/[id]/slug` | PATCH | a course's stable address (spec 20 LMS-164) | suffix: PageSlugPanel.tsx, fixtures.ts | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/dialectic/arena/export` | GET | one stored debate as a downloadable Markdown record: the public transcript (the planted-fallacy answer key never lea | suffix: ExamContentPanel.tsx, HistoryPanel.tsx, TaskTemplatePicker.tsx | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/exam-prep/accept` | POST | accept a review plan and create its study blocks (spec 19.24, PLN-321) | suffix: page.tsx | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/exam-prep/plan` | DELETE/GET/POST | the plan a learner saves and comes back to (spec 19.24, PLN-325) | suffix: HabitPlanEditor.tsx, page.tsx | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/forms/[id]/copy` | POST | copy a form (FFM-008 rule 1): fields, labels, conditions and settings duplicate; published links and drafts never carry over. | suffix: notes-system-api.ts | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/presets/[id]/copy` | POST | Copy a shared preset into your own presets (spec 05.22 KNW-364 rule 2) | suffix: notes-system-api.ts | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/graph/query` | POST | Graph filter query (spec 05.22 KNW-360; route named in the spec) | suffix: databases-api.ts, fixtures-s44.ts | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/habits/reminders` | GET | "HH:MM" to minutes from midnight. | suffix: ExamDatesStudio.tsx | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/home/note` | DELETE/POST/PUT | the workspace home note (spec 04.44 PGS-553) | suffix: CardNote.tsx | T=1 D=2 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/ideas/resurface` | GET | the ideas that most need attention (IDE-110) | suffix: nav.ts, ResurfaceDirections.tsx, route-titles.ts | T=2 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/links/health` | GET | hubs, long link lists and pages with broken links (spec 05 KNW-161) | suffix: payloads.ts | T=0 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/me/audit` | GET | the self view of the audit log (PRM-046 rule 2): only events where the member is the actor or the target, in the same shape as the admin view, with cl | suffix: AuditLogPanel.tsx, fixtures.ts, shim-next-nav.ts | T=2 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/notifications/digest/settings` | GET/PUT | Digest settings (spec 09 COL-039 rule 1): how often the digest runs, the local hour a daily one lands, whether email is on, and the quiet window it mu | suffix: src-components--l5-access-overview.ts, AppShell.tsx, OnboardingWizard.tsx | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/onboarding/placement/result` | GET | a learner's placement result (spec 20.7, LMS-081) | suffix: page.tsx | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/freshness` | PUT | { intervalDays: 30 / 90 / 180 / 365 / null }  set or clear the review interval (spec 04.35 PGS-463 rule 1) | suffix: PageWorkflow.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/history/[version]/pin` | DELETE/POST | (no header comment; read the handler) | suffix: HistoryPanel.tsx, history-api.ts | T=2 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/history/[version]/restore` | POST | No body restores the whole page; `blockIds` restores only those blocks and their descendants. | suffix: ExamProfilesStudio.tsx, FormVersions.tsx, PageTrash.tsx | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/preview` | GET | the hover preview card for a page (spec 05 KNW-570) | suffix: page.tsx | T=0 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/related` | GET | the related pages panel (spec 04.36 PGS-470 to PGS-475) | suffix: RelatedPanel.tsx, fixtures.ts | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/renew` | POST | renew a page (spec 04.35 PGS-463 rules 3 and 4): the last reviewed day becomes now and an outdated status clears | suffix: PageWorkflow.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/reviews` | POST | { reviewers[1..10], dueDate?, note? }  request a review (spec 04.35 PGS-461) | suffix: PageWorkflow.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/status` | PUT | { status }  set the page status by key (spec 04.35 PGS-460) | suffix: next.config.ts, PageWorkflow.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/threads/[threadId]/reopen` | POST | Reopen one inline thread (spec 09 COL-020/COL-024): clears the resolver and puts the marker back | suffix: page.tsx | T=0 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/verify` | DELETE/POST | POST { days: 30 / 90 / 180 / 365 } -> { ok, until }: the principal verifies the page until then | suffix: nav.ts, PageWorkflow.tsx, route-titles.ts | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/[id]/workflow` | GET | a page's status, review, freshness and verification in one read (spec 04.35 PGS-460 to PGS-464), for the signed-in person | suffix: PageWorkflow.tsx, fixtures.ts | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/pages/reviews` | GET | the Reviews view (spec 04.35 PGS-462 rules 3 and 5): the open reviews the signed-in person asked for or still has to answer, overdue ones first | suffix: PageWorkflow.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/peer-instruction` | GET/POST | @file apps/web/src/server/handlers/peer-instruction/route.ts @description Runtime-neutral API handler for Peer Instruction & ConcepTest Studio | suffix: nav.ts, route-titles.ts; string match only | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/productive-failure` | GET/POST | @file apps/web/src/server/handlers/productive-failure/route.ts @description Runtime-neutral API handler for Productive Failure & Canonical Consolidati | suffix: nav.ts, route-titles.ts; string match only | T=3 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/raids/[id]/end` | POST | ends the raid and writes its result (spec 21 SOC-1404, SOC-1406) | suffix: page.tsx | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/reader/documents/[id]/export` | GET | (spec 18/07 RAX-007): a document as one markdown file with its annotations | suffix: ExamContentPanel.tsx, HistoryPanel.tsx, TaskTemplatePicker.tsx | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/reader/documents/[id]/pages/[page]/order` | GET/PUT | (spec 18/07 RAX-003, migration 412): the reading order a scanned or multi-column page is read in | suffix: CourseDependencyPanels.tsx | T=2 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/resurface/notes` | GET/PUT | the day's older notes, fixed for the day, on the server (spec 05.42 KNW-550 and KNW-551) | suffix: nav.ts, GraphHistory.tsx, InkRegionNotes.tsx | T=1 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/reviews` | GET/POST | Review requests (spec 09 COL-036): GET lists a page's requests or one person's, POST creates one for a comment, block or page | cli: leagues.ts; web: AnalyticsGlimpseWidget.tsx, ConsistencyView.tsx, DailyLoopWidget.tsx; suffix: PageWorkflow.tsx; string match only | T=1 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/scenes/order` | GET/POST/PUT | the scene catalog order (AMB-1206) | suffix: CourseDependencyPanels.tsx | T=2 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/search/shared` | GET | shared search over the index (spec 09 COL-120) | suffix: nav.ts, JoinFlow.tsx, route-titles.ts | T=2 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/sites/[id]/search` | GET | the site's own search (spec 14.11 NAV-002) | suffix: Bookmarks.tsx, CommandPalette.tsx, ScrollToFirstMatch.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/templates/installs/[id]/rollback` | POST | go back to the copy as it was before an update (spec 49.05, VTB-530) | suffix: NotesTransferPanel.tsx | T=0 D=0 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/webhooks/[id]/enable` | POST | reverses a disable; the failure counters clear and nothing is replayed (WMG-003 rule 4, WHK-004 rule 4) | suffix: l7-api.ts | T=1 D=1 | Not cheap: no component area for this feature; needs a UI surface first. |
| `/api/widget-presets/archive` | POST | | suffix: PageWorkspace.tsx, page.tsx, page.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspace/principals/merge` | POST | merge two principals into one (spec 11 PRM-101 rules 4 and 5) | suffix: DatabaseWorkspace.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/domains/join` | POST | join a workspace through a verified domain (INV-004 rules 4 and 5, spec 15.14) | suffix: page.tsx | T=3 D=1 long | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/workspaces/slug` | POST | change a workspace slug (WCR-002 rules 5, 6 and 8): one free change inside the window, then a redirect from the old slug, which is never reused while  | suffix: PageSlugPanel.tsx, fixtures.ts | T=2 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/world/daily-goal` | POST | pay the day's study goal once (spec 30/ECO-302) | suffix: DailyGoalRow.tsx | T=1 D=1 | Cheap: a component dir for this area exists, add a control that calls it. |
| `/api/zpd` | GET/POST | @file apps/web/src/server/handlers/zpd/route.ts @description Runtime-neutral API handler for Dynamic Assessment & Zone of Proximal Development Studio | cli: advanced-learning.ts; web: DeliberatePracticeStudio.tsx; suffix: nav.ts, route-titles.ts, rv8d-entry.tsx; string match only | T=2 D=1 long | Not cheap: no component area for this feature; needs a UI surface first. |

## Class D: Called by the CLI, no browser caller (7)

| Route | Methods | What it does | Evidence | Keep signal | To wire (heuristic: "cheap" only means a components dir with a similar name exists) |
|---|---|---|---|---|---|
| `/api/categorization` | ? | (no header comment; read the handler) | cli: prototype-exemplar.ts | T=1 D=1 | Called by the CLI. Browser UI optional. |
| `/api/causal` | GET/POST | @file apps/web/src/server/handlers/causal/route.ts @description Runtime-neutral API handler for Structural Causal Modeling & Counterfactual Simulator | cli: advanced-learning.ts | T=2 D=1 long | Called by the CLI. Browser UI optional. |
| `/api/cognitive-load` | GET/POST | @file apps/web/src/server/handlers/cognitive-load/route.ts @description Runtime-neutral API handler for Cognitive Load Theory (CLT) & Flow State Balan | cli: cognitive-load.ts, groups.ts | T=2 D=1 long | Called by the CLI. Browser UI optional. |
| `/api/contrasting` | GET/POST | @file apps/web/src/server/handlers/contrasting/route.ts @description Runtime-neutral API handler for Contrasting Cases & Inventing with Examples | cli: advanced-learning.ts | T=2 D=1 long | Called by the CLI. Browser UI optional. |
| `/api/implementation-intentions` | GET/POST | @file apps/web/src/server/handlers/implementation-intentions/route.ts @description Runtime-neutral API handler for the Implementation Intentions & Hab | cli: groups.ts, loaders.generated.ts | T=2 D=2 long | Called by the CLI. Browser UI optional. |
| `/api/model-inquiry` | GET/POST | Runtime-neutral API handler for Model-Based Inquiry & Gedankenexperiment Studio  Grounded in: - John Clement (2008) Creative Model Construction in Sci | cli: advanced-learning.ts | T=1 D=1 long | Called by the CLI. Browser UI optional. |
| `/api/system-dynamics` | GET/POST | Runtime-neutral API handler for System Dynamics & Feedback Loop Modeling Studio  Grounded in: - Jay Forrester (1968, 1971) Principles of Systems - Joh | cli: advanced-learning.ts | T=1 D=1 long | Called by the CLI. Browser UI optional. |

## Class C: Job or scheduler route (3)

| Route | Methods | What it does | Evidence | Keep signal | To wire (heuristic: "cheap" only means a components dir with a similar name exists) |
|---|---|---|---|---|---|
| `/api/backup/due` | POST | The backup scheduler's entry point (spec 04 PGS-341) | none | T=0 D=1 | A scheduler (cron or worker tick) must call it. Check the worker and deploy config before calling it dead. |
| `/api/deletion-requests/run` | POST | run the deletions whose date has passed (spec 22.17, REL-1905) | none | T=0 D=0 long | A scheduler (cron or worker tick) must call it. Check the worker and deploy config before calling it dead. |
| `/api/notifications/digest/due` | POST | The digest scheduler's entry point (spec 09 COL-039) | none | T=1 D=1 long | A scheduler (cron or worker tick) must call it. Check the worker and deploy config before calling it dead. |

## Class B: External caller by design (not this app's browser) (21)

| Route | Methods | What it does | Evidence | Keep signal | To wire (heuristic: "cheap" only means a components dir with a similar name exists) |
|---|---|---|---|---|---|
| `/api/calendar.ics/[token]` | GET | the calendar a phone or desktop app subscribes to | web: calendar-feed-events.ts | T=3 D=2 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/capture/mail/inbound` | POST | one message, delivered by the mail provider to a capture address (spec 17.04 EML-001..004, 17.12 WFD-007, WFD-008) | none | T=2 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/embed/client.js` | GET | the small script an embed loads from our origin (EMB-002 rule 3, EMB-003; spec 14.10) | none | T=2 D=1 | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/f/[publicId]/embed` | GET | the published form inside someone else's page (EMB-001, spec 14.10) | none | T=3 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/f/[publicId]/q/[fieldId]` | GET | one question of a published form, alone in a frame (EMB-004, spec 14.10) | none | T=3 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/f/[publicId]/start` | POST | begin a timed attempt (TMF-001 rule 2) | none | T=3 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/f/[publicId]/submit` | POST | accept a submission (FFM-003, FRS-004/005) | none | T=15 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/f/[publicId]/submit-plain` | POST | a plain form post from the no-script page (NJS-001, spec 14.122) | none | T=6 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/f/[publicId]/upload` | POST | stage one file for a form (FFM-006) | none | T=4 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/forms/submission/[token]` | GET/PATCH | the submitter's own confirmation (FRS-009 rules 1 and 2): the reference, the time and their own answers, never another response (FRM-008) | none | T=3 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/forms/submission/[token]/deletion-request` | POST | (FRS-006 rule 10): the submitter, holding the confirmation token, asks the owner to delete their response | none | T=1 D=1 | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/forms/uploads/[hash]` | GET | serve a stored upload (FFM-006 rule 5) | none | T=2 D=1 | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/hooks/[pathToken]` | POST | accept a call from another service (spec 14.6 WHK-007) | web: InboundEndpointsPanel.tsx | T=3 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/s/[publicId]/assets/[path]` | GET | one asset of a published site, served from the site's own address (SIT-004 rule 1) | none | T=2 D=1 | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/s/[publicId]/plain/search` | GET | the results page a plain search box lands on (NJS-002 rule 1, spec 14.122) | none | T=5 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/s/[publicId]/robots.txt` | GET | the site's crawling rule (spec 14.11 NAV-005) | none | T=2 D=1 | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/s/[publicId]/sitemap.xml` | GET | the site's own sitemap, served only when the owner turned indexing on (spec 14.4 SIT-006 rule 3) | none | T=2 D=1 | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/v1/telemetry/crash` | ? | (no header comment; read the handler) | none | T=3 D=2 | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/webhooks/inbound/[id]` | DELETE/PATCH | PATCH enables or disables the receiver, DELETE removes it with its call ledger (spec 14.6 WHK-007) | none | T=1 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/webhooks/inbound/[id]/rotate` | POST | a new path token (and secret, under `signature`), returned ONCE | none | T=1 D=1 | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |
| `/api/webhooks/inbound/[id]/test` | POST | the owner's "does my rule hear it" button (WHK-007 UI) | none | T=1 D=1 long | Nothing in this app. Wired when the outside caller (public page, embed script, mail provider, webhook sender) is confirmed. |

## Class A: Called from the browser through a client we resolved (30)

| Route | Methods | What it does | Evidence | Keep signal | To wire (heuristic: "cheap" only means a components dir with a similar name exists) |
|---|---|---|---|---|---|
| `/api/admin/audit-export` | GET/POST | | web: l7-api.ts | T=2 D=1 long | Already wired. |
| `/api/admin/export-bundles` | GET/POST | GET lists the workspace's bundles (newest first, at most 20, expired ones kept as records without bytes), POST makes one n | web: l7-api.ts | T=3 D=1 long | Already wired. |
| `/api/admin/export-bundles/[id]` | PATCH | PATCH pins or unpins a bundle (at most 3 pinned). | web: l7-api.ts | T=2 D=1 | Already wired. |
| `/api/admin/export-bundles/[id]/download` | GET | the zip | web: l7-api.ts | T=2 D=1 | Already wired. |
| `/api/admin/export-context` | GET | the workspaces and members the Exports tab can act as | web: l7-api.ts | T=3 D=1 | Already wired. |
| `/api/admin/export-schedule` | DELETE/GET/PUT | GET the schedule with its run history, PUT turns it on or replaces it (the zone is always stated), DELETE turns it off | web: l7-api.ts | T=2 D=1 long | Already wired. |
| `/api/admin/members-export` | GET | the member roster as a CSV download (MEX-001) | web: l7-api.ts | T=2 D=1 | Already wired. |
| `/api/api-keys` | GET/POST | GET lists keys (prefix, label, scopes, last use; never the value or hash), POST creates one and returns the value ONCE (P | web: l7-api.ts | T=5 D=1 long | Already wired. |
| `/api/api-keys/[id]` | DELETE/PATCH/POST | PATCH changes scopes (this route is session-only, so widening is allowed here and never through a key), POST-style rotation lives  | web: l7-api.ts | T=3 D=1 long | Already wired. |
| `/api/api-keys/scopes` | GET | the scope list with descriptions, the same one the create sheet uses (PAPI-003 rule 10). | web: l7-api.ts | T=1 D=1 | Already wired. |
| `/api/automation-index` | GET | every rule in the workspace with its health, trouble first (AIX-001) | web: l7-api.ts | T=4 D=1 | Already wired. |
| `/api/automation-messages` | GET/POST | the owner's open in-app messages from rules that use the send_notification action | web: l7-api.ts | T=4 D=1 | Already wired. |
| `/api/automation-notices` | GET/POST | (spec 14.108 AFN-001): the owner's open failing-rule notices | web: l7-api.ts | T=4 D=1 | Already wired. |
| `/api/automations` | GET/POST | GET lists a workspace's rules, POST creates one | web: automation-usage-api.ts, l7-api.ts | T=7 D=1 long | Already wired. |
| `/api/automations/[id]/backfill` | GET/POST | when a rule meets history (ARH-001) | web: l7-api.ts | T=0 D=1 long | Already wired. |
| `/api/automations/[id]/enable` | POST | a person turns a rule on or off | web: l7-api.ts | T=2 D=1 long | Already wired. |
| `/api/automations/[id]/runs` | GET | recent runs with their step logs. | web: l7-api.ts | T=0 D=1 | Already wired. |
| `/api/automations/[id]/upcoming` | GET | the next ten fires of a date watcher rule with the form's zone, so a quiet rule can be checked before the day comes (ADT-002). | web: l7-api.ts | T=1 D=1 | Already wired. |
| `/api/automations/date-sources` | GET | the forms of a workspace with their date questions and zone, so the date watcher setup row can offer real choices instead of ids to type (ADT-001) | web: l7-api.ts | T=3 D=1 | Already wired. |
| `/api/automations/dry-run` | POST | plan a draft rule against a sample trigger and say what WOULD happen, running nothing and storing nothing (AUE-009) | web: l7-api.ts | T=0 D=1 | Already wired. |
| `/api/automations/from-template` | POST | create a rule from a starter template (AUA-003) | web: l7-api.ts | T=2 D=1 long | Already wired. |
| `/api/automations/templates` | GET | the starter rule templates (AUA-003) | web: l7-api.ts | T=1 D=1 | Already wired. |
| `/api/notes/import/[id]` | GET | one import job with its dry-run report | web: NotesTransferPanel.tsx | T=1 D=1 | Already wired. |
| `/api/pages/[id]/link-access/revoke` | POST | revoke the link by giving it a new address, so the old URL stops opening the page (PGS-322) | web: ShareDialog.tsx | T=0 D=1 | Already wired. |
| `/api/webhooks/catalog` | GET | the events a webhook or automation may subscribe to (WHK-006). | web: l7-api.ts | T=1 D=1 | Already wired. |
| `/api/workspaces/invites` | GET/POST | create and list invites (INV-001, spec 15.14; PRM-012, 022, 025, 029) | web: InviteMailPanel.tsx | T=11 D=1 long | Already wired. |
| `/api/pages/[id]/suggestions/[suggestionId]/reject` | POST | nothing is applied and the block keeps its text; the mark goes away (PGS-315). | web: ThreadPanel.tsx / SuggestionPanel.tsx (path ends in a variable) | T=0 D=1 long | Already wired. |
| `/api/threads/[id]/resolve` | POST | resolve a thread and hide its marker (PGS-313). | web: ThreadPanel.tsx / SuggestionPanel.tsx (path ends in a variable) | T=1 D=1 | Already wired. |
| `/api/pages/[id]/suggestions/[suggestionId]/accept` | POST | { blockText } Accepting applies the change to the block and writes the page | web: path ends in a variable, see blind spot | T=0 D=1 long | Already wired. |
| `/api/threads/[id]/reopen` | POST | put a resolved thread back on the page (PGS-313). | web: path ends in a variable, see blind spot | T=0 D=1 | Already wired. |


Note: several handlers in class F say in their header that a panel calls them (for example the thread resolve and reopen routes). Either the panel was never written or it calls through a builder this pass did not resolve. That is the first thing to read before deleting anything marked T>0 or D>0.
