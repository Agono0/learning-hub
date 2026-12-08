# The seat-refusal baseline (#5172)

Report only. No route in this file changes behaviour, and nothing here is a fix.

## What this records

#5172 asks, for every route that runs on a workspace-scoped principal, why it cannot produce the 403 `wrong_workspace` refusal a caller with no seat in the workspace should get. This is that answer per route, plus the answer to the question underneath it, which turned out to be the useful one: **what code does such a caller actually receive?**

The route list is every handler that passes `workspaceId` to `requirePrincipal` in `apps/web/src/server/handlers` (73 of 1086 route files). For each one, two questions were asked of the tree at the commit carrying this file: does any test drive the handler, and does any test assert `wrong_workspace`.

## The codes the tree produces, observed

`apps/web/tests/member-seat-refusals.test.ts` drives each row against a real handler with a real member session on a scratch database. Case 3 of the original four-case list is not in this table because it cannot be constructed at all.

| case                                                      | principal kind | actual code           | producible by the tree                        |
| --------------------------------------------------------- | -------------- | --------------------- | --------------------------------------------- |
| caller with no credentials                                | any            | 401 `auth_required`   | yes                                           |
| malformed input                                           | any            | 400, route-specific   | yes                                           |
| "verified principal with no seat in the workspace"        | session        | -                     | **no: a session cannot exist without a seat** |
| seat removed after the session was minted                 | session        | 401 `session_revoked` | yes                                           |
| member calling a route that does not admit members        | session        | 403 `not_owner`       | yes                                           |
| member of one workspace calling another workspace's route | session        | 403 `wrong_workspace` | yes                                           |
| key pinned to another workspace                           | api_key        | 403 `wrong_workspace` | yes                                           |

The reason case 3 does not exist: `issueMemberSession` refuses to mint a session for a principal with no active seat, and `removePageWorkspaceMember` revokes the sessions the seat justified. There is no state in which a session principal holds a workspace and no seat, so no route can be asked what it does with one.

## What the per-route column means, and its limit

Eleven of the 73 routes have a test that asserts `wrong_workspace`; sixty-two have tests that drive the handler and assert neither that nor any other refusal code for a member.

That count is honest and its framing was not. A per-route grep for a code cannot see coverage that lives in a cross-route test file, and two such files exist: `apps/web/tests/api-keys-workspace-pin.test.ts` asserts `wrong_workspace` for a key pinned elsewhere across a list of routes (and asserts the negative, that a key naming its own workspace is _not_ refused), and `apps/web/tests/auth-workspace-scope.test.ts` does the same for sessions. So "62 tests stop at 401 and 400" is true of the route string in those files and wrong as a statement about the gap. The gap the table above records is narrower: the **member** codes - `not_owner` where a route does not admit members, and `wrong_workspace` where a member names another workspace - are asserted in very few places.

## What this baseline does not settle

The route-level table below is a code and test read. The codes in the table above are observed. Nothing here sweeps the 62 routes' assertions route by route; that is the next pass, and it should start from the observed codes rather than from the four cases the issue assumed.

## The routes

| route                                      | tests naming it | tests driving the handler | asserts the seat 403 | why it cannot produce it                                                |
| ------------------------------------------ | --------------- | ------------------------- | -------------------- | ----------------------------------------------------------------------- |
| `/api/access/workspace-grants`             | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/agreements`                    | 3               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/audit-export`                  | 4               | 4                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/audit/export`                  | 4               | 4                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/audit/filters`                 | 4               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/audit/summary`                 | 4               | 3                         | yes                  | exercised                                                               |
| `/api/admin/audit/verify`                  | 3               | 3                         | yes                  | exercised                                                               |
| `/api/admin/compliance`                    | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/export-bundles/[id]/download`  | 3               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/export-bundles/[id]`           | 3               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/export-bundles`                | 5               | 5                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/export-schedule`               | 4               | 4                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/flags`                         | 3               | 3                         | yes                  | exercised                                                               |
| `/api/admin/health`                        | 3               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/invite-mail`                   | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/limit-warnings`                | 4               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members-export`                | 4               | 4                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/deactivate`            | 4               | 4                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/import/commit`         | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/import`                | 3               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/reactivate`            | 4               | 4                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/remove`                | 6               | 5                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/role`                  | 8               | 6                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members`                       | 29              | 22                        | yes                  | exercised                                                               |
| `/api/admin/ownership/transfer`            | 3               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/roles`                         | 8               | 7                         | yes                  | exercised                                                               |
| `/api/admin/settings`                      | 12              | 9                         | yes                  | exercised                                                               |
| `/api/admin/workspace-rules`               | 4               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/workspace/delete/cancel`       | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/workspace/delete/confirm`      | 3               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/workspace/delete`              | 8               | 5                         | yes                  | exercised                                                               |
| `/api/admin/workspace/identity`            | 3               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/bookmarks/[id]`                      | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/bookmarks/groups/[id]`               | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/bookmarks/groups`                    | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/bookmarks`                           | 8               | 5                         | yes                  | exercised                                                               |
| `/api/collections/[id]/cleanup`            | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/collections/[id]/items`              | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/collections/[id]`                    | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/collections/[id]/share`              | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/collections`                         | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/nav/pins`                            | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/operator/areas`                      | 3               | 2                         | yes                  | exercised                                                               |
| `/api/pages/[id]/apply-template`           | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/duplicate`                | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/freshness`                | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/history/[version]/export` | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/related/hidden`           | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/related`                  | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/relations`                | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/renew`                    | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/reviews/[reviewId]`       | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/reviews`                  | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/status`                   | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/verify`                   | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/workflow`                 | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/outdated`                      | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/reviews`                       | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/statuses`                      | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/search/export`                       | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/search/index`                        | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/search/result-link`                  | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/search/saved`                        | 3               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/security/quarantine`                 | 4               | 3                         | yes                  | exercised                                                               |
| `/api/settings/history`                    | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/[id]`                     | 3               | 3                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/domains`                  | 6               | 5                         | yes                  | exercised                                                               |
| `/api/workspaces/identity`                 | 2               | 2                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/plan-requests/approve`    | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/plan-requests/decline`    | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/plan-requests`            | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/session-summary/end`      | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/usage-members`            | 1               | 1                         | no                   | producible here - the route passes workspaceId - and no test asserts it |
