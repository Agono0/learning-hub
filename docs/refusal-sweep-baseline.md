# The seat-refusal baseline (#5172)

Report only. No route in this file changes behaviour, and nothing here is a fix.

## What this records

#5172 asks, for every route that runs on a workspace-scoped principal, why it cannot produce the 403
`wrong_workspace` refusal a caller with no seat in the workspace should get. This is that answer per route.

The route list is every handler that passes `workspaceId` to `requirePrincipal` in `apps/web/src/server/handlers`
(73 of 1086 route files). For each one, two questions were asked of the tree at the commit carrying this file:
does any test drive the handler, and does any test assert `wrong_workspace`.

## The finding, stated once

**62 of the 73 routes have tests that name them and not one of those tests asserts the seat refusal.** Eleven
do. That is the whole shape of the gap: the refusal a member without a seat receives is not exercised anywhere
on the workspace-scoped surface except in those eleven places, so a regression that turned the seat check into a
plain read would leave the suite green.

## What this baseline does not settle

The refusal arm in `apps/web/src/lib/auth.ts:174` is
`if (opts.workspaceId && p.workspaceId !== null && p.workspaceId !== opts.workspaceId)`. It compares a principal's
workspace against the route's, and it is skipped when the principal has no workspace at all. Whether a signed-in
principal with no seat carries `workspaceId: null` - in which case this arm cannot be the thing that refuses them,
and the refusal has to come from a seat check inside the route - is **not settled by this pass**. Tracing it means
following `resolvePrincipal` into the core resolver for each of the three principal kinds (owner session, member
session, API key). Until that is traced, the reason column below says what the tree shows and no more.

## The routes

| route | tests naming it | tests driving the handler | asserts the seat 403 | why it cannot produce it |
| --- | --- | --- | --- | --- |
| `/api/access/workspace-grants` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/agreements` | 3 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/audit-export` | 4 | 4 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/audit/export` | 4 | 4 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/audit/filters` | 4 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/audit/summary` | 4 | 3 | yes | exercised |
| `/api/admin/audit/verify` | 3 | 3 | yes | exercised |
| `/api/admin/compliance` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/export-bundles/[id]/download` | 3 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/export-bundles/[id]` | 3 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/export-bundles` | 5 | 5 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/export-schedule` | 4 | 4 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/flags` | 3 | 3 | yes | exercised |
| `/api/admin/health` | 3 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/invite-mail` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/limit-warnings` | 4 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members-export` | 4 | 4 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/deactivate` | 4 | 4 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/import/commit` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/import` | 3 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/reactivate` | 4 | 4 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/remove` | 6 | 5 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members/role` | 8 | 6 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/members` | 29 | 22 | yes | exercised |
| `/api/admin/ownership/transfer` | 3 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/roles` | 8 | 7 | yes | exercised |
| `/api/admin/settings` | 12 | 9 | yes | exercised |
| `/api/admin/workspace-rules` | 4 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/workspace/delete/cancel` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/workspace/delete/confirm` | 3 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/admin/workspace/delete` | 8 | 5 | yes | exercised |
| `/api/admin/workspace/identity` | 3 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/bookmarks/[id]` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/bookmarks/groups/[id]` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/bookmarks/groups` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/bookmarks` | 8 | 5 | yes | exercised |
| `/api/collections/[id]/cleanup` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/collections/[id]/items` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/collections/[id]` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/collections/[id]/share` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/collections` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/nav/pins` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/operator/areas` | 3 | 2 | yes | exercised |
| `/api/pages/[id]/apply-template` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/duplicate` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/freshness` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/history/[version]/export` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/related/hidden` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/related` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/relations` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/renew` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/reviews/[reviewId]` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/reviews` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/status` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/verify` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/[id]/workflow` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/outdated` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/reviews` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/pages/statuses` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/search/export` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/search/index` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/search/result-link` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/search/saved` | 3 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/security/quarantine` | 4 | 3 | yes | exercised |
| `/api/settings/history` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/[id]` | 3 | 3 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/domains` | 6 | 5 | yes | exercised |
| `/api/workspaces/identity` | 2 | 2 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/plan-requests/approve` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/plan-requests/decline` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/plan-requests` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/session-summary/end` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
| `/api/workspaces/usage-members` | 1 | 1 | no | producible here - the route passes workspaceId - and no test asserts it |
