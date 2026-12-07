# Authorisation map: every HTTP route and the guard in front of it

A static read of `Agono0/learning-hub` at commit `b7c04114143ed59ec6c9ab365535245ccfd36b79`. **This is a read, not a test.** Every row
was produced by opening the route file, reading the handler that implements the method, and reading the guard
that handler calls. Nothing here was exercised against a running server, so a row says what the code does at
that commit, not what a probe returned. It is a map, not a fix: a route that looks wrong here is reported,
not changed.

## How the list was built

- The route tree is every `route.ts` under `apps/web/app`: **1057** files. **1054** sit under
  `apps/web/app/api/**` and serve 1054 paths; they are shims that re-export their methods from a handler under
  `apps/web/src/server/handlers/`, and the hub registry (`apps/web/src/hub/handlers-registry.ts`) imports
  every one of those handler modules, so the shim tree is the complete set of `/api` entry points. The other
  **3** are listed separately below: they implement their handler in place or through an adapter and do not
  pass through that registry, and one of them is the only route in the app that asks no one for anything and
  is declared nowhere.
- The unit is the **method**, not the file. A path with `GET` and `POST` is two rows, because the two can and
  do differ: `/api/collaborative` answers GET to a member through a seat check and refuses POST to anyone but
  the owner, and `/api/notifications/prefs` splits three ways. 13 paths in the tree
  disagree with themselves this way.
- For each method the handler body was read, then the guard it calls was resolved through imports, local
  helpers and re-export chains (up to two hops). That is how a route guarded only by `pageScope`,
  `courseActor`, `examRequest` or `requireSeat` gets credited to the function that actually refuses, rather
  than to whichever name happens to sit in the file.
- Where one handler calls more than one guard, the row names the strictest, because that is the call that
  decides the request. `/api/pages/[id]/grants` reaches `pageScope`, but a bare `requirePrincipal(req)` runs
  first (`pages/[id]/grants/route.ts:91`) and refuses a member session before the seat check is reached, so it
  is owner-only here. 116 methods are in that shape: a member-level call in the body, and an owner-level call
  in front of it.
- Nothing was classified from a grep for `requirePrincipal`. There are 1521 call sites of it under
  `apps/web/src`, and it is the deciding guard on 1480 of the 1684 methods; the rest are decided
  by another function. A grep-based count of "unguarded" routes is wrong in both directions, which is why
  this map exists.

## How many routes there are

|                                                       | Count    |
| ----------------------------------------------------- | -------- |
| route files under `apps/web/app/api/**`               | 1054     |
| route files elsewhere under `apps/web/app`            | 3        |
| distinct paths                                        | **1057** |
| method entries across those paths                     | **1684** |
| method entries with no handler that could be resolved | 0        |

Every route file in the app appears below, and none of the 1684 methods was left unclassified.
The extra 627 rows over 1057 paths are paths that answer more than one method.

## Counts

| Verdict                             | Methods  | What it means                                                                                  |
| ----------------------------------- | -------- | ---------------------------------------------------------------------------------------------- |
| owner-only                          | 1447     | the deciding guard refuses every principal but the install owner                               |
| member-allowed                      | 192      | the deciding guard admits a member session, then checks a seat, a page role or a learner scope |
| unauthenticated-and-intended-public | 42       | no principal is asked for, and the code says that is deliberate                                |
| unauthenticated, undeclared         | 3        | no principal is asked for and nothing declares it public                                       |
| **total**                           | **1684** | over 1057 paths                                                                                |

Owner-only is the default: `requirePrincipal` refuses a member session unless the caller passes
`allowMember: true` (`apps/web/src/lib/auth.ts:133-149`).

## Unauthenticated and intended public

The 40 `/api` rows here are the routes that reach no principal check. Every one is declared in `PUBLIC_ROUTES`
(`packages/core/src/permissions/guard.ts`), and inside `/api` the two lists agree exactly: 37 declared paths,
37 found, nothing declared that this read did not find and nothing found that is not declared. The two rows
outside `/api` are public by their own route files, which `PUBLIC_ROUTES` does not cover because it lists
`api/` paths only. The mechanism column is what the handler actually checks.

| Route                                            | Method | Mechanism                                                                                                                                                                 | Handler                                                        |
| ------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `/api/admin/invite-mail/events`                  | POST   | shared secret header `x-learning-hub-mail-token`, constant-time compare, 503 while the variable is unset                                                                  | `admin/invite-mail/events/route.ts`                            |
| `/api/auth/pair`                                 | GET    | redeems a one-time pairing secret issued by an explicit local action; refused once an owner exists, same-origin writes only, and GET answers only whether an owner exists | `auth/pair/route.ts`                                           |
| `/api/auth/pair`                                 | POST   | redeems a one-time pairing secret issued by an explicit local action; refused once an owner exists, same-origin writes only, and GET answers only whether an owner exists | `auth/pair/route.ts`                                           |
| `/api/auth/setup`                                | GET    | isInProcess(req)` only: 403 unless the hub worker marked the call in-process                                                                                              | `auth/setup/route.ts`                                          |
| `/api/auth/setup`                                | POST   | isInProcess(req)` only: 403 unless the hub worker marked the call in-process                                                                                              | `auth/setup/route.ts`                                          |
| `/api/calendar.ics/[token]`                      | GET    | token in the address; a calendar app cannot send a session cookie                                                                                                         | `calendar.ics/[token]/route.ts`                                |
| `/api/capture/mail/inbound`                      | POST   | provider callback; the capture address is the credential                                                                                                                  | `capture/mail/inbound/route.ts`                                |
| `/api/courses/shared/[token]`                    | GET    | share-link token; a withdrawn and an unknown token answer the same 404                                                                                                    | `courses/shared/[token]/route.ts`                              |
| `/api/embed/client.js`                           | GET    | static script, carries no data                                                                                                                                            | `embed/client.js/route.ts`                                     |
| `/api/f/[publicId]`                              | GET    | published form, opened by whoever holds the form link                                                                                                                     | `f/[publicId]/route.ts`                                        |
| `/api/f/[publicId]/embed`                        | GET    | published form inside a frame the owner allowed                                                                                                                           | `f/[publicId]/embed/route.ts`                                  |
| `/api/f/[publicId]/plain`                        | GET    | published form as plain HTML, for readers with JavaScript off                                                                                                             | `f/[publicId]/plain/route.ts`                                  |
| `/api/f/[publicId]/q/[fieldId]`                  | GET    | one question of a published form, embedded alone on an allowed site                                                                                                       | `f/[publicId]/q/[fieldId]/route.ts`                            |
| `/api/f/[publicId]/start`                        | POST   | starts a timed attempt; only the hash of the attempt token is stored                                                                                                      | `f/[publicId]/start/route.ts`                                  |
| `/api/f/[publicId]/submit`                       | POST   | submission to a published form; the form's own schema decides what it accepts                                                                                             | `f/[publicId]/submit/route.ts`                                 |
| `/api/f/[publicId]/submit-plain`                 | POST   | plain-HTML submission to a published form                                                                                                                                 | `f/[publicId]/submit-plain/route.ts`                           |
| `/api/f/[publicId]/upload`                       | POST   | upload attached to a published form submission                                                                                                                            | `f/[publicId]/upload/route.ts`                                 |
| `/api/forms/draft`                               | POST   | resume token in the request body (never the URL, so it cannot reach an access log or a referrer header), random, stored hashed, 30-day expiry                             | `forms/draft/route.ts`                                         |
| `/api/forms/submission/[token]`                  | GET    | confirmation token, issued once, stored hashed                                                                                                                            | `forms/submission/[token]/route.ts`                            |
| `/api/forms/submission/[token]`                  | PATCH  | confirmation token, issued once, stored hashed                                                                                                                            | `forms/submission/[token]/route.ts`                            |
| `/api/forms/submission/[token]/deletion-request` | POST   | the same confirmation token; asks the owner to delete one submission                                                                                                      | `forms/submission/[token]/deletion-request/route.ts`           |
| `/api/forms/uploads/[hash]`                      | GET    | content-addressed by the sha256 of the bytes; knowing the hash means having the bytes                                                                                     | `forms/uploads/[hash]/route.ts`                                |
| `/api/hooks/[pathToken]`                         | POST   | path token resolves to a live endpoint, then the HMAC scheme verifies                                                                                                     | `hooks/[pathToken]/route.ts`                                   |
| `/api/invites/[token]`                           | GET    | invite token, stored only as a sha256 hash; accepting the invite is a separate route that does require a principal                                                        | `invites/[token]/route.ts`                                     |
| `/api/one-time/[id]/open`                        | POST   | the link is the capability; the read count moves in the same request that returns the ciphertext                                                                          | `one-time/[id]/open/route.ts`                                  |
| `/api/platform/manifest`                         | GET    | static web app manifest, the same document for everyone                                                                                                                   | `platform/manifest/route.ts`                                   |
| `/api/public/pages/[token]`                      | GET    | published page; the address is the whole credential, and a wrong, expired or taken-down address answers the same neutral 404                                              | `public/pages/[token]/route.ts`                                |
| `/api/public/pages/[token]/report`               | POST   | body capped at 4 KB before it is read, three rate caps, reporter stored only as a non-reversible key                                                                      | `public/pages/[token]/report/route.ts`                         |
| `/api/s/[publicId]`                              | GET    | published site page, addressed by a revocable random publicId                                                                                                             | `s/[publicId]/route.ts`                                        |
| `/api/s/[publicId]/assets/[path]`                | GET    | the address is the capability, same publicId                                                                                                                              | `s/[publicId]/assets/[path]/route.ts`                          |
| `/api/s/[publicId]/databases/[databaseId]`       | GET    | the address is the capability, same publicId                                                                                                                              | `s/[publicId]/databases/[databaseId]/route.ts`                 |
| `/api/s/[publicId]/plain`                        | GET    | published site page as plain HTML                                                                                                                                         | `s/[publicId]/plain/route.ts`                                  |
| `/api/s/[publicId]/plain/search`                 | GET    | published site search, answered as a plain page                                                                                                                           | `s/[publicId]/plain/search/route.ts`                           |
| `/api/s/[publicId]/robots.txt`                   | GET    | the crawling rule for a published site                                                                                                                                    | `s/[publicId]/robots.txt/route.ts`                             |
| `/api/s/[publicId]/search`                       | GET    | published site search; the answer holds published pages only                                                                                                              | `s/[publicId]/search/route.ts`                                 |
| `/api/s/[publicId]/sitemap.xml`                  | GET    | published site sitemap, served only when indexing is on                                                                                                                   | `s/[publicId]/sitemap.xml/route.ts`                            |
| `/api/share/[token]`                             | GET    | a share link is its own credential; an anonymous visitor has no session to present                                                                                        | `share/[token]/route.ts`                                       |
| `/api/share/plan/view`                           | GET    | plan share token, stored only as a sha256 hash; withdrawn and unknown answer the same 404, and the answer is a named payload marked read-only                             | `share/plan/view/route.ts`                                     |
| `/api/verify/certificate`                        | GET    | code lookup with no account, rate limited                                                                                                                                 | `verify/certificate/route.ts`                                  |
| `/api/verify/exam-certificate`                   | GET    | code lookup answering valid, not_valid or revoked and nothing else, rate limited per address                                                                              | `verify/exam-certificate/route.ts`                             |
| `/offline`                                       | GET    | a constant document from `packages/core/src/platform/offline-page.ts`; no session, no database, no request in                                                             | `apps/web/app/offline/route.ts:19`                             |
| `/share/channels/[channelId]/manifest`           | GET    | the public read side of a hosted channel: an invite-only channel checks the `x-lh-invite-token` header against a hashed allowlist and answers 404 without a live invite   | `apps/web/app/share/channels/[channelId]/manifest/route.ts:21` |

## Unauthenticated and undeclared

One path, three methods, and none of them asks who is calling. It is not in `PUBLIC_ROUTES`, and it is not in
the `/api` tree, so neither the route-guard walk nor the declaration test can see it: both cover `api/` paths
only. That is how it stayed off every list until it was named from outside.

| Route                   | Method | What stands in place of a guard                                                                                                                                                                                                                                     | Handler                                          |
| ----------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `/capture/share-target` | DELETE | removes one handoff by its 128-bit id (`isHandoffId` only)                                                                                                                                                                                                          | `apps/web/app/capture/share-target/route.ts:158` |
| `/capture/share-target` | GET    | one handoff by its 128-bit id (`isHandoffId` only); `?file=1` returns the bytes as an attachment. Nothing is listed and nothing else is addressable                                                                                                                 | `apps/web/app/capture/share-target/route.ts:129` |
| `/capture/share-target` | POST   | none. No principal, no token, no rate limit, no same-origin check: the declared `content-length`, the 25 MB per-share limit, the MIME allowlist and a 128-bit random handoff id are the whole of it. Writes the upload to the server temp directory and answers 303 | `apps/web/app/capture/share-target/route.ts:81`  |

## Member-allowed

These admit a member session and then check a seat, a page role or a learner scope. `pageScope` is the common
one: `requirePrincipal(req, { allowMember: true })`, then `requireWorkspaceMember`, then `requirePageAccess`
(`apps/web/src/server/handlers/pages/route.ts:76-87`).

| Route                                                | Method | Guard              | Guard site                                                  |
| ---------------------------------------------------- | ------ | ------------------ | ----------------------------------------------------------- |
| `/api/backup/due`                                    | POST   | `pageScope`        | `backup/due/route.ts:15`                                    |
| `/api/backup/health`                                 | GET    | `pageScope`        | `backup/health/route.ts:93`                                 |
| `/api/backup/health`                                 | POST   | `pageScope`        | `backup/health/route.ts:100`                                |
| `/api/backup/restore-plan`                           | POST   | `pageScope`        | `backup/restore-plan/route.ts:28`                           |
| `/api/backup/run`                                    | GET    | `pageScope`        | `backup/run/route.ts:27`                                    |
| `/api/backup/run`                                    | POST   | `pageScope`        | `backup/run/route.ts:48`                                    |
| `/api/backup/schedule`                               | GET    | `pageScope`        | `backup/schedule/route.ts:26`                               |
| `/api/backup/schedule`                               | PUT    | `pageScope`        | `backup/schedule/route.ts:31`                               |
| `/api/backup/workspace`                              | POST   | `pageScope`        | `backup/workspace/route.ts:87`                              |
| `/api/bookmarks`                                     | GET    | `requirePrincipal` | `bookmarks/route.ts:36`                                     |
| `/api/bookmarks`                                     | POST   | `requirePrincipal` | `bookmarks/route.ts:42`                                     |
| `/api/bookmarks/[id]`                                | DELETE | `requirePrincipal` | `bookmarks/[id]/route.ts:40`                                |
| `/api/bookmarks/[id]`                                | PATCH  | `requirePrincipal` | `bookmarks/[id]/route.ts:30`                                |
| `/api/bookmarks/groups`                              | POST   | `requirePrincipal` | `bookmarks/groups/route.ts:17`                              |
| `/api/bookmarks/groups/[id]`                         | DELETE | `requirePrincipal` | `bookmarks/groups/[id]/route.ts:17`                         |
| `/api/chunks`                                        | GET    | `requireLearner`   | `chunks/route.ts:14`                                        |
| `/api/chunks`                                        | PUT    | `requireLearner`   | `chunks/route.ts:19`                                        |
| `/api/collab/ops`                                    | GET    | `requirePrincipal` | `collab/ops/route.ts:52`                                    |
| `/api/collab/ops`                                    | POST   | `requirePrincipal` | `collab/ops/route.ts:84`                                    |
| `/api/collab/presence`                               | DELETE | `requirePrincipal` | `collab/presence/route.ts:144`                              |
| `/api/collab/presence`                               | GET    | `requirePrincipal` | `collab/presence/route.ts:110`                              |
| `/api/collab/presence`                               | POST   | `requirePrincipal` | `collab/presence/route.ts:121`                              |
| `/api/collaborative`                                 | GET    | `requirePrincipal` | `collaborative/route.ts:41`                                 |
| `/api/comments/[id]`                                 | DELETE | `requirePrincipal` | `comments/[id]/route.ts:48`                                 |
| `/api/comments/[id]`                                 | PATCH  | `requirePrincipal` | `comments/[id]/route.ts:36`                                 |
| `/api/comments/[id]/hide`                            | DELETE | `requirePrincipal` | `comments/[id]/hide/route.ts:67`                            |
| `/api/comments/[id]/hide`                            | POST   | `requirePrincipal` | `comments/[id]/hide/route.ts:50`                            |
| `/api/comments/[id]/reactions`                       | GET    | `requirePrincipal` | `comments/[id]/reactions/route.ts:18`                       |
| `/api/comments/[id]/reactions`                       | POST   | `requirePrincipal` | `comments/[id]/reactions/route.ts:37`                       |
| `/api/comments/[id]/report`                          | POST   | `requirePrincipal` | `comments/[id]/report/route.ts:18`                          |
| `/api/comments/inbox`                                | GET    | `requirePrincipal` | `comments/inbox/route.ts:23`                                |
| `/api/comments/inbox/read`                           | POST   | `requirePrincipal` | `comments/inbox/read/route.ts:31`                           |
| `/api/comments/orphans`                              | GET    | `workspaceScope`   | `comments/orphans/route.ts:40`                              |
| `/api/comments/orphans`                              | POST   | `requirePrincipal` | `comments/orphans/route.ts:70`                              |
| `/api/comments/orphans/candidates`                   | GET    | `requirePrincipal` | `comments/orphans/candidates/route.ts:15`                   |
| `/api/course-authoring`                              | GET    | `requestScope`     | `course-authoring/route.ts:371`                             |
| `/api/graph/filters`                                 | GET    | `requirePrincipal` | `graph/filters/route.ts:22`                                 |
| `/api/graph/filters`                                 | POST   | `requirePrincipal` | `graph/filters/route.ts:28`                                 |
| `/api/graph/filters/[id]`                            | DELETE | `requirePrincipal` | `graph/filters/[id]/route.ts:13`                            |
| `/api/graph/history/at`                              | GET    | `requirePrincipal` | `graph/history/at/route.ts:45`                              |
| `/api/graph/history/clusters`                        | GET    | `requirePrincipal` | `graph/history/clusters/route.ts:29`                        |
| `/api/graph/history/stats`                           | GET    | `requirePrincipal` | `graph/history/stats/route.ts:21`                           |
| `/api/graph/local`                                   | GET    | `requirePrincipal` | `graph/local/route.ts:39`                                   |
| `/api/graph/presets`                                 | GET    | `requirePrincipal` | `graph/presets/route.ts:30`                                 |
| `/api/graph/presets`                                 | POST   | `requirePrincipal` | `graph/presets/route.ts:36`                                 |
| `/api/graph/presets/[id]`                            | DELETE | `requirePrincipal` | `graph/presets/[id]/route.ts:41`                            |
| `/api/graph/presets/[id]`                            | PATCH  | `requirePrincipal` | `graph/presets/[id]/route.ts:28`                            |
| `/api/graph/presets/[id]/copy`                       | POST   | `requirePrincipal` | `graph/presets/[id]/copy/route.ts:15`                       |
| `/api/graph/presets/[id]/default`                    | POST   | `requirePrincipal` | `graph/presets/[id]/default/route.ts:18`                    |
| `/api/graph/presets/[id]/scope`                      | PATCH  | `requirePrincipal` | `graph/presets/[id]/scope/route.ts:20`                      |
| `/api/graph/query`                                   | POST   | `requirePrincipal` | `graph/query/route.ts:36`                                   |
| `/api/home`                                          | GET    | `requirePrincipal` | `home/route.ts:49`                                          |
| `/api/home/landing`                                  | GET    | `requirePrincipal` | `home/landing/route.ts:15`                                  |
| `/api/home/layout`                                   | GET    | `requirePrincipal` | `home/layout/route.ts:50`                                   |
| `/api/home/layout`                                   | PUT    | `requirePrincipal` | `home/layout/route.ts:62`                                   |
| `/api/home/note`                                     | POST   | `requirePrincipal` | `home/note/route.ts:66`                                     |
| `/api/invites/accept`                                | POST   | `requirePrincipal` | `invites/accept/route.ts:38`                                |
| `/api/leagues`                                       | GET    | `requirePrincipal` | `leagues/route.ts:50`                                       |
| `/api/link-index/diagnostics`                        | GET    | `pageScope`        | `link-index/diagnostics/route.ts:84`                        |
| `/api/links/ambiguous`                               | GET    | `requirePrincipal` | `links/ambiguous/route.ts:11`                               |
| `/api/links/ambiguous/resolve`                       | POST   | `requirePrincipal` | `links/ambiguous/resolve/route.ts:24`                       |
| `/api/links/backlinks`                               | GET    | `requirePrincipal` | `links/backlinks/route.ts:13`                               |
| `/api/links/common`                                  | GET    | `requirePrincipal` | `links/common/route.ts:8`                                   |
| `/api/links/health`                                  | GET    | `requirePrincipal` | `links/health/route.ts:11`                                  |
| `/api/links/query`                                   | GET    | `requirePrincipal` | `links/query/route.ts:15`                                   |
| `/api/links/stats`                                   | GET    | `requirePrincipal` | `links/stats/route.ts:11`                                   |
| `/api/links/stats/vault`                             | GET    | `requirePrincipal` | `links/stats/vault/route.ts:12`                             |
| `/api/mentions/ignore`                               | POST   | `requirePrincipal` | `mentions/ignore/route.ts:22`                               |
| `/api/note-properties`                               | DELETE | `requirePrincipal` | `note-properties/route.ts:41`                               |
| `/api/note-properties`                               | GET    | `requirePrincipal` | `note-properties/route.ts:20`                               |
| `/api/note-properties`                               | PUT    | `requirePrincipal` | `note-properties/route.ts:31`                               |
| `/api/note-properties/[id]`                          | DELETE | `requirePrincipal` | `note-properties/[id]/route.ts:77`                          |
| `/api/note-properties/[id]`                          | GET    | `requirePrincipal` | `note-properties/[id]/route.ts:45`                          |
| `/api/note-properties/[id]`                          | PATCH  | `requirePrincipal` | `note-properties/[id]/route.ts:64`                          |
| `/api/note-properties/[id]`                          | PUT    | `requirePrincipal` | `note-properties/[id]/route.ts:50`                          |
| `/api/note-search`                                   | GET    | `requirePrincipal` | `note-search/route.ts:28`                                   |
| `/api/note-tags`                                     | GET    | `pageScope`        | `note-tags/route.ts:23`                                     |
| `/api/note-tags`                                     | PATCH  | `requirePrincipal` | `note-tags/route.ts:43`                                     |
| `/api/note-tags`                                     | POST   | `requirePrincipal` | `note-tags/route.ts:36`                                     |
| `/api/note-templates`                                | GET    | `requirePrincipal` | `note-templates/route.ts:15`                                |
| `/api/note-templates`                                | POST   | `requirePrincipal` | `note-templates/route.ts:25`                                |
| `/api/online/library`                                | GET    | `requirePrincipal` | `online/library/route.ts:115`                               |
| `/api/online/rooms`                                  | GET    | `requirePrincipal` | `online/rooms/route.ts:38`                                  |
| `/api/pages`                                         | GET    | `requirePrincipal` | `pages/route.ts:284`                                        |
| `/api/pages`                                         | POST   | `requirePrincipal` | `pages/route.ts:314`                                        |
| `/api/pages/[id]`                                    | DELETE | `requirePrincipal` | `pages/[id]/route.ts:77`                                    |
| `/api/pages/[id]`                                    | GET    | `requirePrincipal` | `pages/[id]/route.ts:47`                                    |
| `/api/pages/[id]`                                    | PATCH  | `requirePrincipal` | `pages/[id]/route.ts:54`                                    |
| `/api/pages/[id]/access-requests`                    | GET    | `requirePrincipal` | `pages/[id]/access-requests/route.ts:35`                    |
| `/api/pages/[id]/access-requests`                    | POST   | `requirePrincipal` | `pages/[id]/access-requests/route.ts:53`                    |
| `/api/pages/[id]/access-requests/[requestId]/decide` | POST   | `requirePrincipal` | `pages/[id]/access-requests/[requestId]/decide/route.ts:22` |
| `/api/pages/[id]/aliases`                            | DELETE | `requirePrincipal` | `pages/[id]/aliases/route.ts:54`                            |
| `/api/pages/[id]/aliases`                            | GET    | `requirePrincipal` | `pages/[id]/aliases/route.ts:26`                            |
| `/api/pages/[id]/aliases`                            | POST   | `requirePrincipal` | `pages/[id]/aliases/route.ts:36`                            |
| `/api/pages/[id]/anchors`                            | GET    | `requirePrincipal` | `pages/[id]/anchors/route.ts:13`                            |
| `/api/pages/[id]/blocks`                             | GET    | `requirePrincipal` | `pages/[id]/blocks/route.ts:153`                            |
| `/api/pages/[id]/blocks`                             | PATCH  | `requirePrincipal` | `pages/[id]/blocks/route.ts:346`                            |
| `/api/pages/[id]/blocks`                             | POST   | `requirePrincipal` | `pages/[id]/blocks/route.ts:165`                            |
| `/api/pages/[id]/changes`                            | GET    | `requirePrincipal` | `pages/[id]/changes/route.ts:31`                            |
| `/api/pages/[id]/changes`                            | POST   | `requirePrincipal` | `pages/[id]/changes/route.ts:49`                            |
| `/api/pages/[id]/comments`                           | GET    | `requirePrincipal` | `pages/[id]/comments/route.ts:66`                           |
| `/api/pages/[id]/comments`                           | POST   | `requirePrincipal` | `pages/[id]/comments/route.ts:135`                          |
| `/api/pages/[id]/external-links`                     | GET    | `requirePrincipal` | `pages/[id]/external-links/route.ts:133`                    |
| `/api/pages/[id]/external-links`                     | POST   | `requirePrincipal` | `pages/[id]/external-links/route.ts:170`                    |
| `/api/pages/[id]/graph`                              | GET    | `requirePrincipal` | `pages/[id]/graph/route.ts:10`                              |
| `/api/pages/[id]/guests`                             | GET    | `requirePrincipal` | `pages/[id]/guests/route.ts:28`                             |
| `/api/pages/[id]/guests`                             | POST   | `requirePrincipal` | `pages/[id]/guests/route.ts:51`                             |
| `/api/pages/[id]/heading-anchors`                    | GET    | `requirePrincipal` | `pages/[id]/heading-anchors/route.ts:35`                    |
| `/api/pages/[id]/heading-anchors`                    | POST   | `requirePrincipal` | `pages/[id]/heading-anchors/route.ts:59`                    |
| `/api/pages/[id]/history/retention`                  | GET    | `pageScope`        | `pages/[id]/history/retention/route.ts:20`                  |
| `/api/pages/[id]/history/retention`                  | POST   | `pageScope`        | `pages/[id]/history/retention/route.ts:27`                  |
| `/api/pages/[id]/link-annotations`                   | GET    | `requirePrincipal` | `pages/[id]/link-annotations/route.ts:27`                   |
| `/api/pages/[id]/link-annotations`                   | PATCH  | `requirePrincipal` | `pages/[id]/link-annotations/route.ts:34`                   |
| `/api/pages/[id]/links`                              | GET    | `requirePrincipal` | `pages/[id]/links/route.ts:10`                              |
| `/api/pages/[id]/mentions`                           | GET    | `requirePrincipal` | `pages/[id]/mentions/route.ts:11`                           |
| `/api/pages/[id]/mentions`                           | POST   | `requirePrincipal` | `pages/[id]/mentions/route.ts:22`                           |
| `/api/pages/[id]/mentions/link-all`                  | POST   | `requirePrincipal` | `pages/[id]/mentions/link-all/route.ts:37`                  |
| `/api/pages/[id]/mentions/scan`                      | POST   | `requirePrincipal` | `pages/[id]/mentions/scan/route.ts:15`                      |
| `/api/pages/[id]/relations-view`                     | GET    | `requirePrincipal` | `pages/[id]/relations-view/route.ts:14`                     |
| `/api/pages/[id]/seen`                               | POST   | `requirePrincipal` | `pages/[id]/seen/route.ts:15`                               |
| `/api/pages/[id]/suggestions`                        | GET    | `requirePrincipal` | `pages/[id]/suggestions/route.ts:25`                        |
| `/api/pages/[id]/suggestions`                        | POST   | `requirePrincipal` | `pages/[id]/suggestions/route.ts:59`                        |
| `/api/pages/[id]/suggestions/[suggestionId]/accept`  | POST   | `requirePrincipal` | `pages/[id]/suggestions/[suggestionId]/accept/route.ts:25`  |
| `/api/pages/[id]/suggestions/[suggestionId]/reject`  | POST   | `requirePrincipal` | `pages/[id]/suggestions/[suggestionId]/reject/route.ts:14`  |
| `/api/pages/[id]/surgery`                            | GET    | `pageScope`        | `pages/[id]/surgery/route.ts:113`                           |
| `/api/pages/[id]/threads`                            | POST   | `requirePrincipal` | `pages/[id]/threads/route.ts:26`                            |
| `/api/pages/[id]/threads/[threadId]/reopen`          | POST   | `requirePrincipal` | `pages/[id]/threads/[threadId]/reopen/route.ts:14`          |
| `/api/pages/[id]/threads/[threadId]/resolve`         | POST   | `requirePrincipal` | `pages/[id]/threads/[threadId]/resolve/route.ts:27`         |
| `/api/pages/[id]/unread`                             | GET    | `requirePrincipal` | `pages/[id]/unread/route.ts:27`                             |
| `/api/pages/bulk`                                    | POST   | `requirePrincipal` | `pages/bulk/route.ts:57`                                    |
| `/api/pages/daily`                                   | GET    | `requirePrincipal` | `pages/daily/route.ts:28`                                   |
| `/api/pages/daily`                                   | POST   | `requirePrincipal` | `pages/daily/route.ts:36`                                   |
| `/api/pages/daily/template`                          | GET    | `requirePrincipal` | `pages/daily/template/route.ts:15`                          |
| `/api/pages/daily/template`                          | PUT    | `requirePrincipal` | `pages/daily/template/route.ts:24`                          |
| `/api/pages/dead-ends`                               | GET    | `requirePrincipal` | `pages/dead-ends/route.ts:31`                               |
| `/api/pages/graph`                                   | GET    | `requirePrincipal` | `pages/graph/route.ts:12`                                   |
| `/api/pages/graph/bridges`                           | GET    | `requirePrincipal` | `pages/graph/bridges/route.ts:12`                           |
| `/api/pages/graph/broken-links`                      | GET    | `requirePrincipal` | `pages/graph/broken-links/route.ts:8`                       |
| `/api/pages/graph/common`                            | GET    | `requirePrincipal` | `pages/graph/common/route.ts:93`                            |
| `/api/pages/graph/common`                            | POST   | `requirePrincipal` | `pages/graph/common/route.ts:100`                           |
| `/api/pages/graph/insights`                          | GET    | `requirePrincipal` | `pages/graph/insights/route.ts:135`                         |
| `/api/pages/graph/metrics`                           | GET    | `requirePrincipal` | `pages/graph/metrics/route.ts:33`                           |
| `/api/pages/graph/orphans`                           | GET    | `requirePrincipal` | `pages/graph/orphans/route.ts:8`                            |
| `/api/pages/graph/pairs`                             | GET    | `requirePrincipal` | `pages/graph/pairs/route.ts:8`                              |
| `/api/pages/graph/path`                              | GET    | `requirePrincipal` | `pages/graph/path/route.ts:30`                              |
| `/api/pages/graph/syntheses`                         | GET    | `requirePrincipal` | `pages/graph/syntheses/route.ts:101`                        |
| `/api/pages/graph/syntheses`                         | POST   | `requirePrincipal` | `pages/graph/syntheses/route.ts:108`                        |
| `/api/pages/human-id`                                | GET    | `requirePrincipal` | `pages/human-id/route.ts:36`                                |
| `/api/pages/learning-path`                           | GET    | `requirePrincipal` | `pages/learning-path/route.ts:97`                           |
| `/api/pages/learning-path`                           | POST   | `requirePrincipal` | `pages/learning-path/route.ts:130`                          |
| `/api/pages/learning-path/bottlenecks`               | GET    | `requirePrincipal` | `pages/learning-path/bottlenecks/route.ts:21`               |
| `/api/periodic-notes`                                | GET    | `pageScope`        | `periodic-notes/route.ts:45`                                |
| `/api/periodic-notes`                                | POST   | `requirePrincipal` | `periodic-notes/route.ts:66`                                |
| `/api/periodic-notes`                                | PUT    | `requirePrincipal` | `periodic-notes/route.ts:92`                                |
| `/api/periodic-notes/template`                       | GET    | `requirePrincipal` | `periodic-notes/template/route.ts:17`                       |
| `/api/periodic-notes/template`                       | PUT    | `requirePrincipal` | `periodic-notes/template/route.ts:27`                       |
| `/api/raids/[id]`                                    | GET    | `requirePrincipal` | `raids/[id]/route.ts:14`                                    |
| `/api/raids/[id]/result`                             | GET    | `requirePrincipal` | `raids/[id]/result/route.ts:14`                             |
| `/api/resurface`                                     | GET    | `requireLearner`   | `resurface/route.ts:14`                                     |
| `/api/resurface`                                     | PUT    | `requireLearner`   | `resurface/route.ts:19`                                     |
| `/api/resurface/notes`                               | GET    | `pageScope`        | `resurface/notes/route.ts:62`                               |
| `/api/resurface/notes`                               | PUT    | `pageScope`        | `resurface/notes/route.ts:103`                              |
| `/api/reviews/approvals`                             | GET    | `requirePrincipal` | `reviews/approvals/route.ts:26`                             |
| `/api/reviews/approvals`                             | POST   | `requirePrincipal` | `reviews/approvals/route.ts:53`                             |
| `/api/reviews/rules`                                 | GET    | `requirePrincipal` | `reviews/rules/route.ts:19`                                 |
| `/api/share/bulk`                                    | POST   | `requirePrincipal` | `share/bulk/route.ts:44`                                    |
| `/api/templates`                                     | DELETE | `pageScope`        | `templates/route.ts:221`                                    |
| `/api/templates`                                     | GET    | `pageScope`        | `templates/route.ts:119`                                    |
| `/api/templates`                                     | POST   | `pageScope`        | `templates/route.ts:132`                                    |
| `/api/templates/pack/export`                         | GET    | `pageScope`        | `templates/pack/export/route.ts:26`                         |
| `/api/templates/pack/import`                         | DELETE | `pageScope`        | `templates/pack/import/route.ts:129`                        |
| `/api/templates/pack/import`                         | POST   | `pageScope`        | `templates/pack/import/route.ts:79`                         |
| `/api/threads/[id]/reopen`                           | POST   | `requirePrincipal` | `threads/[id]/reopen/route.ts:8`                            |
| `/api/threads/[id]/resolve`                          | POST   | `requirePrincipal` | `threads/[id]/resolve/route.ts:8`                           |
| `/api/vault/canvases`                                | GET    | `pageScope`        | `vault/canvases/route.ts:25`                                |
| `/api/vault/canvases`                                | POST   | `pageScope`        | `vault/canvases/route.ts:31`                                |
| `/api/vault/canvases/[id]`                           | DELETE | `pageScope`        | `vault/canvases/[id]/route.ts:31`                           |
| `/api/vault/canvases/[id]`                           | GET    | `pageScope`        | `vault/canvases/[id]/route.ts:14`                           |
| `/api/vault/canvases/[id]`                           | PATCH  | `pageScope`        | `vault/canvases/[id]/route.ts:24`                           |
| `/api/vault/canvases/[id]/export`                    | GET    | `pageScope`        | `vault/canvases/[id]/export/route.ts:11`                    |
| `/api/vault/epoch`                                   | GET    | `requirePrincipal` | `vault/epoch/route.ts:101`                                  |
| `/api/vault/epoch`                                   | POST   | `requirePrincipal` | `vault/epoch/route.ts:142`                                  |
| `/api/vault/files`                                   | GET    | `pageScope`        | `vault/files/route.ts:25`                                   |
| `/api/vault/files/[id]`                              | DELETE | `pageScope`        | `vault/files/[id]/route.ts:49`                              |
| `/api/vault/files/[id]`                              | GET    | `pageScope`        | `vault/files/[id]/route.ts:19`                              |
| `/api/vault/runs`                                    | GET    | `pageScope`        | `vault/runs/route.ts:7`                                     |
| `/api/vault/runs/[id]`                               | DELETE | `pageScope`        | `vault/runs/[id]/route.ts:14`                               |
| `/api/workspace-welcome`                             | GET    | `requirePrincipal` | `workspace-welcome/route.ts:26`                             |
| `/api/workspace-welcome`                             | POST   | `requirePrincipal` | `workspace-welcome/route.ts:43`                             |
| `/api/workspace/region`                              | GET    | `requirePrincipal` | `workspace/region/route.ts:29`                              |
| `/api/workspaces/session-summary`                    | GET    | `requirePrincipal` | `workspaces/session-summary/route.ts:31`                    |
| `/api/workspaces/session-summary/end`                | POST   | `requirePrincipal` | `workspaces/session-summary/end/route.ts:28`                |

## Owner-only

Every row here refuses a principal that is not the install owner, at `apps/web/src/lib/auth.ts:133-149`.
Grouped by the first segment of the path.

### academic-calendars (5)

| Route                          | Method | Guard              | Guard site                            |
| ------------------------------ | ------ | ------------------ | ------------------------------------- |
| `/api/academic-calendars`      | GET    | `requirePrincipal` | `academic-calendars/route.ts:17`      |
| `/api/academic-calendars`      | POST   | `requirePrincipal` | `academic-calendars/route.ts:23`      |
| `/api/academic-calendars/[id]` | DELETE | `requirePrincipal` | `academic-calendars/[id]/route.ts:49` |
| `/api/academic-calendars/[id]` | GET    | `requirePrincipal` | `academic-calendars/[id]/route.ts:21` |
| `/api/academic-calendars/[id]` | PATCH  | `requirePrincipal` | `academic-calendars/[id]/route.ts:34` |

### access (5)

| Route                          | Method | Guard              | Guard site                            |
| ------------------------------ | ------ | ------------------ | ------------------------------------- |
| `/api/access/links`            | DELETE | `requirePrincipal` | `access/links/route.ts:84`            |
| `/api/access/links`            | GET    | `requirePrincipal` | `access/links/route.ts:54`            |
| `/api/access/links`            | POST   | `requirePrincipal` | `access/links/route.ts:65`            |
| `/api/access/overview`         | GET    | `requirePrincipal` | `access/overview/route.ts:39`         |
| `/api/access/workspace-grants` | GET    | `requirePrincipal` | `access/workspace-grants/route.ts:17` |

### achievements (1)

| Route               | Method | Guard              | Guard site                |
| ------------------- | ------ | ------------------ | ------------------------- |
| `/api/achievements` | GET    | `requirePrincipal` | `achievements/route.ts:8` |

### admin (55)

| Route                                     | Method | Guard              | Guard site                                       |
| ----------------------------------------- | ------ | ------------------ | ------------------------------------------------ |
| `/api/admin/agreements`                   | GET    | `requirePrincipal` | `admin/agreements/route.ts:59`                   |
| `/api/admin/agreements`                   | POST   | `requirePrincipal` | `admin/agreements/route.ts:73`                   |
| `/api/admin/audit`                        | GET    | `requirePrincipal` | `admin/audit/route.ts:50`                        |
| `/api/admin/audit-export`                 | GET    | `requirePrincipal` | `admin/audit-export/route.ts:71`                 |
| `/api/admin/audit-export`                 | POST   | `requirePrincipal` | `admin/audit-export/route.ts:30`                 |
| `/api/admin/audit/export`                 | GET    | `requirePrincipal` | `admin/audit/export/route.ts:34`                 |
| `/api/admin/audit/filters`                | DELETE | `requirePrincipal` | `admin/audit/filters/route.ts:66`                |
| `/api/admin/audit/filters`                | GET    | `requirePrincipal` | `admin/audit/filters/route.ts:40`                |
| `/api/admin/audit/filters`                | POST   | `requirePrincipal` | `admin/audit/filters/route.ts:52`                |
| `/api/admin/audit/retention`              | GET    | `requirePrincipal` | `admin/audit/retention/route.ts:36`              |
| `/api/admin/audit/retention`              | POST   | `requirePrincipal` | `admin/audit/retention/route.ts:48`              |
| `/api/admin/audit/summary`                | GET    | `requirePrincipal` | `admin/audit/summary/route.ts:22`                |
| `/api/admin/audit/verify`                 | POST   | `requirePrincipal` | `admin/audit/verify/route.ts:18`                 |
| `/api/admin/compliance`                   | GET    | `requirePrincipal` | `admin/compliance/route.ts:58`                   |
| `/api/admin/export-bundles`               | GET    | `requirePrincipal` | `admin/export-bundles/route.ts:16`               |
| `/api/admin/export-bundles`               | POST   | `requirePrincipal` | `admin/export-bundles/route.ts:28`               |
| `/api/admin/export-bundles/[id]`          | PATCH  | `requirePrincipal` | `admin/export-bundles/[id]/route.ts:13`          |
| `/api/admin/export-bundles/[id]/download` | GET    | `requirePrincipal` | `admin/export-bundles/[id]/download/route.ts:13` |
| `/api/admin/export-context`               | GET    | `requirePrincipal` | `admin/export-context/route.ts:19`               |
| `/api/admin/export-schedule`              | DELETE | `requirePrincipal` | `admin/export-schedule/route.ts:49`              |
| `/api/admin/export-schedule`              | GET    | `requirePrincipal` | `admin/export-schedule/route.ts:22`              |
| `/api/admin/export-schedule`              | PUT    | `requirePrincipal` | `admin/export-schedule/route.ts:37`              |
| `/api/admin/flags`                        | GET    | `requirePrincipal` | `admin/flags/route.ts:24`                        |
| `/api/admin/flags`                        | PATCH  | `requirePrincipal` | `admin/flags/route.ts:39`                        |
| `/api/admin/health`                       | GET    | `requirePrincipal` | `admin/health/route.ts:24`                       |
| `/api/admin/invite-mail`                  | GET    | `requirePrincipal` | `admin/invite-mail/route.ts:32`                  |
| `/api/admin/invite-mail`                  | POST   | `requirePrincipal` | `admin/invite-mail/route.ts:41`                  |
| `/api/admin/limit-warnings`               | GET    | `requirePrincipal` | `admin/limit-warnings/route.ts:33`               |
| `/api/admin/limit-warnings`               | POST   | `requirePrincipal` | `admin/limit-warnings/route.ts:42`               |
| `/api/admin/members`                      | GET    | `requirePrincipal` | `admin/members/route.ts:41`                      |
| `/api/admin/members`                      | PATCH  | `requirePrincipal` | `admin/members/route.ts:59`                      |
| `/api/admin/members-export`               | GET    | `requirePrincipal` | `admin/members-export/route.ts:18`               |
| `/api/admin/members/deactivate`           | POST   | `requirePrincipal` | `admin/members/deactivate/route.ts:19`           |
| `/api/admin/members/import`               | POST   | `requirePrincipal` | `admin/members/import/route.ts:25`               |
| `/api/admin/members/import/commit`        | POST   | `requirePrincipal` | `admin/members/import/commit/route.ts:21`        |
| `/api/admin/members/reactivate`           | POST   | `requirePrincipal` | `admin/members/reactivate/route.ts:18`           |
| `/api/admin/members/remove`               | POST   | `requirePrincipal` | `admin/members/remove/route.ts:29`               |
| `/api/admin/members/role`                 | POST   | `requirePrincipal` | `admin/members/role/route.ts:20`                 |
| `/api/admin/ownership/transfer`           | POST   | `requirePrincipal` | `admin/ownership/transfer/route.ts:20`           |
| `/api/admin/restore-points`               | GET    | `requirePrincipal` | `admin/restore-points/route.ts:172`              |
| `/api/admin/restore-points`               | POST   | `requirePrincipal` | `admin/restore-points/route.ts:198`              |
| `/api/admin/roles`                        | GET    | `requirePrincipal` | `admin/roles/route.ts:25`                        |
| `/api/admin/roles`                        | POST   | `requirePrincipal` | `admin/roles/route.ts:36`                        |
| `/api/admin/runtime`                      | GET    | `requirePrincipal` | `admin/runtime/route.ts:14`                      |
| `/api/admin/settings`                     | GET    | `requirePrincipal` | `admin/settings/route.ts:28`                     |
| `/api/admin/settings`                     | PATCH  | `requirePrincipal` | `admin/settings/route.ts:35`                     |
| `/api/admin/storage`                      | GET    | `requirePrincipal` | `admin/storage/route.ts:48`                      |
| `/api/admin/workspace-rules`              | GET    | `requirePrincipal` | `admin/workspace-rules/route.ts:39`              |
| `/api/admin/workspace-rules`              | POST   | `requirePrincipal` | `admin/workspace-rules/route.ts:47`              |
| `/api/admin/workspace/delete`             | GET    | `requirePrincipal` | `admin/workspace/delete/route.ts:38`             |
| `/api/admin/workspace/delete`             | POST   | `requirePrincipal` | `admin/workspace/delete/route.ts:25`             |
| `/api/admin/workspace/delete/cancel`      | POST   | `requirePrincipal` | `admin/workspace/delete/cancel/route.ts:16`      |
| `/api/admin/workspace/delete/confirm`     | POST   | `requirePrincipal` | `admin/workspace/delete/confirm/route.ts:19`     |
| `/api/admin/workspace/identity`           | PATCH  | `requirePrincipal` | `admin/workspace/identity/route.ts:37`           |
| `/api/admin/workspaces`                   | GET    | `requirePrincipal` | `admin/workspaces/route.ts:19`                   |

### ai (10)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/ai/ask`           | POST   | `requireAI`        | `ai/ask/route.ts:104`          |
| `/api/ai/chat`          | POST   | `requirePrincipal` | `ai/chat/route.ts:132`         |
| `/api/ai/chat/sessions` | GET    | `requirePrincipal` | `ai/chat/sessions/route.ts:12` |
| `/api/ai/chat/sessions` | POST   | `requirePrincipal` | `ai/chat/sessions/route.ts:37` |
| `/api/ai/chat/summary`  | POST   | `requirePrincipal` | `ai/chat/summary/route.ts:37`  |
| `/api/ai/feynman/grade` | POST   | `requirePrincipal` | `ai/feynman/grade/route.ts:32` |
| `/api/ai/generate`      | POST   | `requirePrincipal` | `ai/generate/route.ts:31`      |
| `/api/ai/rubric`        | POST   | `requirePrincipal` | `ai/rubric/route.ts:28`        |
| `/api/ai/transport`     | GET    | `requirePrincipal` | `ai/transport/route.ts:163`    |
| `/api/ai/transport`     | POST   | `requirePrincipal` | `ai/transport/route.ts:224`    |

### ambient (4)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/ambient/presets`      | GET    | `requirePrincipal` | `ambient/presets/route.ts:31`      |
| `/api/ambient/presets`      | POST   | `requirePrincipal` | `ambient/presets/route.ts:37`      |
| `/api/ambient/presets/[id]` | DELETE | `requirePrincipal` | `ambient/presets/[id]/route.ts:28` |
| `/api/ambient/presets/[id]` | PATCH  | `requirePrincipal` | `ambient/presets/[id]/route.ts:15` |

### analogy-progress (2)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/analogy-progress` | GET    | `requirePrincipal` | `analogy-progress/route.ts:38` |
| `/api/analogy-progress` | POST   | `requirePrincipal` | `analogy-progress/route.ts:44` |

### analytics (2)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/analytics`             | GET    | `requirePrincipal` | `analytics/route.ts:28`             |
| `/api/analytics/consistency` | GET    | `requirePrincipal` | `analytics/consistency/route.ts:77` |

### anchored (2)

| Route           | Method | Guard              | Guard site             |
| --------------- | ------ | ------------------ | ---------------------- |
| `/api/anchored` | GET    | `requirePrincipal` | `anchored/route.ts:52` |
| `/api/anchored` | POST   | `requirePrincipal` | `anchored/route.ts:60` |

### anki (2)

| Route               | Method | Guard              | Guard site                 |
| ------------------- | ------ | ------------------ | -------------------------- |
| `/api/anki/connect` | GET    | `requirePrincipal` | `anki/connect/route.ts:19` |
| `/api/anki/connect` | POST   | `requirePrincipal` | `anki/connect/route.ts:29` |

### api-keys (6)

| Route                  | Method | Guard                     | Guard site                   |
| ---------------------- | ------ | ------------------------- | ---------------------------- |
| `/api/api-keys`        | GET    | `requireSessionPrincipal` | `api-keys/route.ts:28`       |
| `/api/api-keys`        | POST   | `requireSessionPrincipal` | `api-keys/route.ts:34`       |
| `/api/api-keys/[id]`   | DELETE | `requireSessionPrincipal` | `api-keys/[id]/route.ts:50`  |
| `/api/api-keys/[id]`   | PATCH  | `requireSessionPrincipal` | `api-keys/[id]/route.ts:27`  |
| `/api/api-keys/[id]`   | POST   | `requireSessionPrincipal` | `api-keys/[id]/route.ts:39`  |
| `/api/api-keys/scopes` | GET    | `requirePrincipal`        | `api-keys/scopes/route.ts:7` |

### apprenticeship (2)

| Route                 | Method | Guard              | Guard site                    |
| --------------------- | ------ | ------------------ | ----------------------------- |
| `/api/apprenticeship` | GET    | `requirePrincipal` | `apprenticeship/route.ts:194` |
| `/api/apprenticeship` | POST   | `requirePrincipal` | `apprenticeship/route.ts:207` |

### arena (8)

| Route                     | Method | Guard              | Guard site                       |
| ------------------------- | ------ | ------------------ | -------------------------------- |
| `/api/arena`              | GET    | `requirePrincipal` | `arena/route.ts:140`             |
| `/api/arena`              | POST   | `requirePrincipal` | `arena/route.ts:345`             |
| `/api/arena/card/[id]`    | GET    | `requirePrincipal` | `arena/card/[id]/route.ts:31`    |
| `/api/arena/export`       | GET    | `requirePrincipal` | `arena/export/route.ts:20`       |
| `/api/arena/history`      | GET    | `requirePrincipal` | `arena/history/route.ts:136`     |
| `/api/arena/history/[id]` | GET    | `requirePrincipal` | `arena/history/[id]/route.ts:27` |
| `/api/arena/nemesis`      | GET    | `requirePrincipal` | `arena/nemesis/route.ts:44`      |
| `/api/arena/progress`     | GET    | `requirePrincipal` | `arena/progress/route.ts:25`     |

### argumentation (2)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/argumentation` | GET    | `requirePrincipal` | `argumentation/route.ts:78` |
| `/api/argumentation` | POST   | `requirePrincipal` | `argumentation/route.ts:86` |

### assignments (2)

| Route                               | Method | Guard              | Guard site                                  |
| ----------------------------------- | ------ | ------------------ | ------------------------------------------- |
| `/api/assignments/[id]/submissions` | GET    | `requirePrincipal` | `assignments/[id]/submissions/route.ts:80`  |
| `/api/assignments/[id]/submissions` | POST   | `requirePrincipal` | `assignments/[id]/submissions/route.ts:111` |

### audio (6)

| Route                          | Method | Guard              | Guard site                            |
| ------------------------------ | ------ | ------------------ | ------------------------------------- |
| `/api/audio/circadian/commute` | GET    | `requirePrincipal` | `audio/circadian/commute/route.ts:36` |
| `/api/audio/circadian/commute` | POST   | `requirePrincipal` | `audio/circadian/commute/route.ts:58` |
| `/api/audio/digest`            | GET    | `requirePrincipal` | `audio/digest/route.ts:11`            |
| `/api/audio/grade`             | POST   | `requirePrincipal` | `audio/grade/route.ts:15`             |
| `/api/audio/tmr/cues`          | GET    | `requirePrincipal` | `audio/tmr/cues/route.ts:51`          |
| `/api/audio/tmr/cues`          | POST   | `requirePrincipal` | `audio/tmr/cues/route.ts:57`          |

### audit (1)

| Route        | Method | Guard                   | Guard site          |
| ------------ | ------ | ----------------------- | ------------------- |
| `/api/audit` | GET    | `requireWorkspaceOwner` | `audit/route.ts:21` |

### auth (12)

| Route                              | Method | Guard              | Guard site                                |
| ---------------------------------- | ------ | ------------------ | ----------------------------------------- |
| `/api/auth/pair-device`            | POST   | `requirePrincipal` | `auth/pair-device/route.ts:12`            |
| `/api/auth/session-region`         | GET    | `requirePrincipal` | `auth/session-region/route.ts:32`         |
| `/api/auth/session-region`         | POST   | `requirePrincipal` | `auth/session-region/route.ts:45`         |
| `/api/auth/session-region/confirm` | POST   | `requirePrincipal` | `auth/session-region/confirm/route.ts:16` |
| `/api/auth/sessions`               | GET    | `requirePrincipal` | `auth/sessions/route.ts:33`               |
| `/api/auth/sessions`               | POST   | `requirePrincipal` | `auth/sessions/route.ts:42`               |
| `/api/auth/sessions/persistent`    | POST   | `requirePrincipal` | `auth/sessions/persistent/route.ts:18`    |
| `/api/auth/sessions/revoke`        | POST   | `requirePrincipal` | `auth/sessions/revoke/route.ts:20`        |
| `/api/auth/sessions/revoke-others` | POST   | `requirePrincipal` | `auth/sessions/revoke-others/route.ts:16` |
| `/api/auth/sessions/touch`         | POST   | `requirePrincipal` | `auth/sessions/touch/route.ts:19`         |
| `/api/auth/step-up`                | GET    | `requirePrincipal` | `auth/step-up/route.ts:37`                |
| `/api/auth/step-up`                | POST   | `requirePrincipal` | `auth/step-up/route.ts:45`                |

### automation-index (1)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/automation-index` | GET    | `requirePrincipal` | `automation-index/route.ts:18` |

### automation-messages (2)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/automation-messages` | GET    | `requirePrincipal` | `automation-messages/route.ts:20` |
| `/api/automation-messages` | POST   | `requirePrincipal` | `automation-messages/route.ts:28` |

### automation-notices (2)

| Route                     | Method | Guard              | Guard site                       |
| ------------------------- | ------ | ------------------ | -------------------------------- |
| `/api/automation-notices` | GET    | `requirePrincipal` | `automation-notices/route.ts:18` |
| `/api/automation-notices` | POST   | `requirePrincipal` | `automation-notices/route.ts:26` |

### automations (15)

| Route                            | Method | Guard              | Guard site                              |
| -------------------------------- | ------ | ------------------ | --------------------------------------- |
| `/api/automations`               | GET    | `requirePrincipal` | `automations/route.ts:24`               |
| `/api/automations`               | POST   | `requirePrincipal` | `automations/route.ts:30`               |
| `/api/automations/[id]`          | DELETE | `requirePrincipal` | `automations/[id]/route.ts:38`          |
| `/api/automations/[id]`          | GET    | `requirePrincipal` | `automations/[id]/route.ts:23`          |
| `/api/automations/[id]`          | PATCH  | `requirePrincipal` | `automations/[id]/route.ts:30`          |
| `/api/automations/[id]/backfill` | GET    | `requirePrincipal` | `automations/[id]/backfill/route.ts:40` |
| `/api/automations/[id]/backfill` | POST   | `requirePrincipal` | `automations/[id]/backfill/route.ts:58` |
| `/api/automations/[id]/enable`   | POST   | `requirePrincipal` | `automations/[id]/enable/route.ts:28`   |
| `/api/automations/[id]/runs`     | GET    | `requirePrincipal` | `automations/[id]/runs/route.ts:13`     |
| `/api/automations/[id]/upcoming` | GET    | `requirePrincipal` | `automations/[id]/upcoming/route.ts:13` |
| `/api/automations/date-sources`  | GET    | `requirePrincipal` | `automations/date-sources/route.ts:14`  |
| `/api/automations/dry-run`       | POST   | `requirePrincipal` | `automations/dry-run/route.ts:23`       |
| `/api/automations/from-template` | POST   | `requirePrincipal` | `automations/from-template/route.ts:31` |
| `/api/automations/templates`     | GET    | `requirePrincipal` | `automations/templates/route.ts:19`     |
| `/api/automations/usage`         | GET    | `requirePrincipal` | `automations/usage/route.ts:37`         |

### backup (7)

| Route                     | Method | Guard                   | Guard site                       |
| ------------------------- | ------ | ----------------------- | -------------------------------- |
| `/api/backup`             | GET    | `requirePrincipal`      | `backup/route.ts:23`             |
| `/api/backup`             | POST   | `requirePrincipal`      | `backup/route.ts:41`             |
| `/api/backup/legacy-scan` | GET    | `requirePrincipal`      | `backup/legacy-scan/route.ts:20` |
| `/api/backup/legacy-scan` | POST   | `requirePrincipal`      | `backup/legacy-scan/route.ts:38` |
| `/api/backup/safety`      | GET    | `requirePrincipal`      | `backup/safety/route.ts:18`      |
| `/api/backup/safety`      | POST   | `requirePrincipal`      | `backup/safety/route.ts:23`      |
| `/api/backup/workspace`   | GET    | `requireWorkspaceOwner` | `backup/workspace/route.ts:43`   |

### billing (14)

| Route                                 | Method | Guard              | Guard site                                   |
| ------------------------------------- | ------ | ------------------ | -------------------------------------------- |
| `/api/billing/invoices`               | GET    | `requirePrincipal` | `billing/invoices/route.ts:43`               |
| `/api/billing/invoices/[id]/document` | GET    | `requirePrincipal` | `billing/invoices/[id]/document/route.ts:35` |
| `/api/billing/invoices/archive`       | GET    | `requirePrincipal` | `billing/invoices/archive/route.ts:47`       |
| `/api/billing/records`                | GET    | `requirePrincipal` | `billing/records/route.ts:227`               |
| `/api/billing/records`                | POST   | `requirePrincipal` | `billing/records/route.ts:260`               |
| `/api/billing/settings`               | GET    | `requirePrincipal` | `billing/settings/route.ts:40`               |
| `/api/billing/settings`               | POST   | `requirePrincipal` | `billing/settings/route.ts:40`               |
| `/api/billing/settlements`            | GET    | `requirePrincipal` | `billing/settlements/route.ts:74`            |
| `/api/billing/settlements`            | POST   | `requirePrincipal` | `billing/settlements/route.ts:100`           |
| `/api/billing/subscription`           | GET    | `requirePrincipal` | `billing/subscription/route.ts:99`           |
| `/api/billing/subscription`           | POST   | `requirePrincipal` | `billing/subscription/route.ts:154`          |
| `/api/billing/summary`                | GET    | `requirePrincipal` | `billing/summary/route.ts:46`                |
| `/api/billing/tax-exemption`          | GET    | `requirePrincipal` | `billing/tax-exemption/route.ts:51`          |
| `/api/billing/tax-exemption`          | POST   | `requirePrincipal` | `billing/tax-exemption/route.ts:60`          |

### blocks (1)

| Route              | Method | Guard              | Guard site                |
| ------------------ | ------ | ------------------ | ------------------------- |
| `/api/blocks/[id]` | PATCH  | `requirePrincipal` | `blocks/[id]/route.ts:33` |

### calendar (1)

| Route                  | Method | Guard              | Guard site                    |
| ---------------------- | ------ | ------------------ | ----------------------------- |
| `/api/calendar/import` | POST   | `requirePrincipal` | `calendar/import/route.ts:40` |

### calendar-feed-tokens (4)

| Route                                   | Method | Guard              | Guard site                                     |
| --------------------------------------- | ------ | ------------------ | ---------------------------------------------- |
| `/api/calendar-feed-tokens`             | GET    | `requirePrincipal` | `calendar-feed-tokens/route.ts:25`             |
| `/api/calendar-feed-tokens`             | POST   | `requirePrincipal` | `calendar-feed-tokens/route.ts:30`             |
| `/api/calendar-feed-tokens/[id]`        | DELETE | `requirePrincipal` | `calendar-feed-tokens/[id]/route.ts:16`        |
| `/api/calendar-feed-tokens/[id]/rotate` | POST   | `requirePrincipal` | `calendar-feed-tokens/[id]/rotate/route.ts:17` |

### calendar-feeds (5)

| Route                         | Method | Guard              | Guard site                           |
| ----------------------------- | ------ | ------------------ | ------------------------------------ |
| `/api/calendar-feeds`         | DELETE | `requirePrincipal` | `calendar-feeds/route.ts:35`         |
| `/api/calendar-feeds`         | GET    | `requirePrincipal` | `calendar-feeds/route.ts:16`         |
| `/api/calendar-feeds`         | PATCH  | `requirePrincipal` | `calendar-feeds/route.ts:29`         |
| `/api/calendar-feeds`         | POST   | `requirePrincipal` | `calendar-feeds/route.ts:21`         |
| `/api/calendar-feeds/refresh` | POST   | `requirePrincipal` | `calendar-feeds/refresh/route.ts:17` |

### calendar.ics (1)

| Route               | Method | Guard              | Guard site             |
| ------------------- | ------ | ------------------ | ---------------------- |
| `/api/calendar.ics` | GET    | `requirePrincipal` | `calendar/route.ts:20` |

### canvas (9)

| Route                             | Method | Guard              | Guard site                               |
| --------------------------------- | ------ | ------------------ | ---------------------------------------- |
| `/api/canvas`                     | GET    | `requirePrincipal` | `canvas/route.ts:17`                     |
| `/api/canvas`                     | POST   | `requirePrincipal` | `canvas/route.ts:23`                     |
| `/api/canvas/[id]`                | DELETE | `requirePrincipal` | `canvas/[id]/route.ts:58`                |
| `/api/canvas/[id]`                | GET    | `requirePrincipal` | `canvas/[id]/route.ts:40`                |
| `/api/canvas/[id]`                | PATCH  | `requirePrincipal` | `canvas/[id]/route.ts:48`                |
| `/api/canvas/[id]/views`          | GET    | `requirePrincipal` | `canvas/[id]/views/route.ts:32`          |
| `/api/canvas/[id]/views`          | POST   | `requirePrincipal` | `canvas/[id]/views/route.ts:39`          |
| `/api/canvas/[id]/views/[viewId]` | DELETE | `requirePrincipal` | `canvas/[id]/views/[viewId]/route.ts:40` |
| `/api/canvas/[id]/views/[viewId]` | PATCH  | `requirePrincipal` | `canvas/[id]/views/[viewId]/route.ts:29` |

### capture (58)

| Route                                 | Method | Guard              | Guard site                                   |
| ------------------------------------- | ------ | ------------------ | -------------------------------------------- |
| `/api/capture/attachments`            | GET    | `requirePrincipal` | `capture/attachments/route.ts:66`            |
| `/api/capture/attachments`            | POST   | `requirePrincipal` | `capture/attachments/route.ts:34`            |
| `/api/capture/auto-tags`              | DELETE | `requirePrincipal` | `capture/auto-tags/route.ts:52`              |
| `/api/capture/auto-tags`              | GET    | `requirePrincipal` | `capture/auto-tags/route.ts:32`              |
| `/api/capture/auto-tags`              | PATCH  | `requirePrincipal` | `capture/auto-tags/route.ts:45`              |
| `/api/capture/auto-tags`              | POST   | `requirePrincipal` | `capture/auto-tags/route.ts:37`              |
| `/api/capture/items`                  | GET    | `requirePrincipal` | `capture/items/route.ts:24`                  |
| `/api/capture/items/[id]/accept`      | POST   | `requirePrincipal` | `capture/items/[id]/accept/route.ts:29`      |
| `/api/capture/items/[id]/defer`       | POST   | `requirePrincipal` | `capture/items/[id]/defer/route.ts:21`       |
| `/api/capture/items/[id]/discard`     | POST   | `requirePrincipal` | `capture/items/[id]/discard/route.ts:20`     |
| `/api/capture/items/[id]/restore`     | POST   | `requirePrincipal` | `capture/items/[id]/restore/route.ts:20`     |
| `/api/capture/items/bulk`             | POST   | `requirePrincipal` | `capture/items/bulk/route.ts:43`             |
| `/api/capture/items/export`           | GET    | `requirePrincipal` | `capture/items/export/route.ts:13`           |
| `/api/capture/link`                   | POST   | `requirePrincipal` | `capture/link/route.ts:55`                   |
| `/api/capture/mail/settings`          | GET    | `requirePrincipal` | `capture/mail/settings/route.ts:142`         |
| `/api/capture/mail/settings`          | POST   | `requirePrincipal` | `capture/mail/settings/route.ts:195`         |
| `/api/capture/merge-log/undo`         | POST   | `requirePrincipal` | `capture/merge-log/undo/route.ts:20`         |
| `/api/capture/organize/archive`       | GET    | `requirePrincipal` | `capture/organize/archive/route.ts:16`       |
| `/api/capture/organize/archive`       | POST   | `requirePrincipal` | `capture/organize/archive/route.ts:21`       |
| `/api/capture/organize/bulk`          | POST   | `requirePrincipal` | `capture/organize/bulk/route.ts:23`          |
| `/api/capture/organize/bulk/undo`     | POST   | `requirePrincipal` | `capture/organize/bulk/undo/route.ts:29`     |
| `/api/capture/organize/digest`        | GET    | `requirePrincipal` | `capture/organize/digest/route.ts:26`        |
| `/api/capture/organize/folders`       | GET    | `requirePrincipal` | `capture/organize/folders/route.ts:35`       |
| `/api/capture/organize/folders`       | PATCH  | `requirePrincipal` | `capture/organize/folders/route.ts:48`       |
| `/api/capture/organize/folders`       | POST   | `requirePrincipal` | `capture/organize/folders/route.ts:40`       |
| `/api/capture/organize/items`         | GET    | `requirePrincipal` | `capture/organize/items/route.ts:12`         |
| `/api/capture/organize/links`         | POST   | `requirePrincipal` | `capture/organize/links/route.ts:23`         |
| `/api/capture/organize/merge`         | POST   | `requirePrincipal` | `capture/organize/merge/route.ts:17`         |
| `/api/capture/organize/merge/preview` | POST   | `requirePrincipal` | `capture/organize/merge/preview/route.ts:16` |
| `/api/capture/organize/merges`        | GET    | `requirePrincipal` | `capture/organize/merges/route.ts:18`        |
| `/api/capture/organize/merges`        | POST   | `requirePrincipal` | `capture/organize/merges/route.ts:23`        |
| `/api/capture/organize/split`         | POST   | `requirePrincipal` | `capture/organize/split/route.ts:21`         |
| `/api/capture/organize/split/preview` | POST   | `requirePrincipal` | `capture/organize/split/preview/route.ts:18` |
| `/api/capture/organize/stale`         | GET    | `requirePrincipal` | `capture/organize/stale/route.ts:26`         |
| `/api/capture/organize/stale`         | POST   | `requirePrincipal` | `capture/organize/stale/route.ts:38`         |
| `/api/capture/organize/tags`          | GET    | `requirePrincipal` | `capture/organize/tags/route.ts:35`          |
| `/api/capture/organize/tags`          | POST   | `requirePrincipal` | `capture/organize/tags/route.ts:40`          |
| `/api/capture/organize/tags/undo`     | POST   | `requirePrincipal` | `capture/organize/tags/undo/route.ts:21`     |
| `/api/capture/queue`                  | GET    | `requirePrincipal` | `capture/queue/route.ts:31`                  |
| `/api/capture/queue`                  | POST   | `requirePrincipal` | `capture/queue/route.ts:42`                  |
| `/api/capture/queue/retry`            | POST   | `requirePrincipal` | `capture/queue/retry/route.ts:18`            |
| `/api/capture/remove-tag`             | POST   | `requirePrincipal` | `capture/remove-tag/route.ts:14`             |
| `/api/capture/review`                 | GET    | `requirePrincipal` | `capture/review/route.ts:16`                 |
| `/api/capture/rules`                  | DELETE | `requirePrincipal` | `capture/rules/route.ts:60`                  |
| `/api/capture/rules`                  | GET    | `requirePrincipal` | `capture/rules/route.ts:35`                  |
| `/api/capture/rules`                  | PATCH  | `requirePrincipal` | `capture/rules/route.ts:51`                  |
| `/api/capture/rules`                  | POST   | `requirePrincipal` | `capture/rules/route.ts:41`                  |
| `/api/capture/rules/preview`          | GET    | `requirePrincipal` | `capture/rules/preview/route.ts:16`          |
| `/api/capture/rules/undo`             | POST   | `requirePrincipal` | `capture/rules/undo/route.ts:19`             |
| `/api/capture/settings/export`        | GET    | `requirePrincipal` | `capture/settings/export/route.ts:35`        |
| `/api/capture/settings/import`        | POST   | `requirePrincipal` | `capture/settings/import/route.ts:37`        |
| `/api/capture/sources`                | GET    | `requirePrincipal` | `capture/sources/route.ts:35`                |
| `/api/capture/sources`                | POST   | `requirePrincipal` | `capture/sources/route.ts:51`                |
| `/api/capture/sources/[id]`           | DELETE | `requirePrincipal` | `capture/sources/[id]/route.ts:46`           |
| `/api/capture/sources/[id]`           | PATCH  | `requirePrincipal` | `capture/sources/[id]/route.ts:36`           |
| `/api/capture/sources/[id]/attach`    | POST   | `requirePrincipal` | `capture/sources/[id]/attach/route.ts:17`    |
| `/api/capture/sources/bibliography`   | GET    | `requirePrincipal` | `capture/sources/bibliography/route.ts:16`   |
| `/api/capture/usage`                  | GET    | `requirePrincipal` | `capture/usage/route.ts:16`                  |

### cards (23)

| Route                             | Method | Guard              | Guard site                               |
| --------------------------------- | ------ | ------------------ | ---------------------------------------- |
| `/api/cards`                      | DELETE | `requirePrincipal` | `cards/route.ts:251`                     |
| `/api/cards`                      | GET    | `requirePrincipal` | `cards/route.ts:55`                      |
| `/api/cards`                      | POST   | `requirePrincipal` | `cards/route.ts:126`                     |
| `/api/cards`                      | PUT    | `requirePrincipal` | `cards/route.ts:184`                     |
| `/api/cards/[id]`                 | DELETE | `requirePrincipal` | `cards/[id]/route.ts:130`                |
| `/api/cards/[id]`                 | GET    | `requirePrincipal` | `cards/[id]/route.ts:49`                 |
| `/api/cards/[id]`                 | PATCH  | `requirePrincipal` | `cards/[id]/route.ts:61`                 |
| `/api/cards/[id]/explanation`     | GET    | `requirePrincipal` | `cards/[id]/explanation/route.ts:12`     |
| `/api/cards/[id]/forget`          | POST   | `requirePrincipal` | `cards/[id]/forget/route.ts:26`          |
| `/api/cards/[id]/history`         | GET    | `requirePrincipal` | `cards/[id]/history/route.ts:30`         |
| `/api/cards/[id]/note`            | GET    | `requirePrincipal` | `cards/[id]/note/route.ts:39`            |
| `/api/cards/[id]/note`            | PUT    | `requirePrincipal` | `cards/[id]/note/route.ts:47`            |
| `/api/cards/[id]/restore-version` | POST   | `requirePrincipal` | `cards/[id]/restore-version/route.ts:18` |
| `/api/cards/[id]/schedule-undo`   | POST   | `requirePrincipal` | `cards/[id]/schedule-undo/route.ts:27`   |
| `/api/cards/[id]/set-due`         | POST   | `requirePrincipal` | `cards/[id]/set-due/route.ts:33`         |
| `/api/cards/[id]/versions`        | GET    | `requirePrincipal` | `cards/[id]/versions/route.ts:19`        |
| `/api/cards/browser`              | GET    | `requirePrincipal` | `cards/browser/route.ts:23`              |
| `/api/cards/bulk`                 | POST   | `requirePrincipal` | `cards/bulk/route.ts:204`                |
| `/api/cards/bulk-replace`         | POST   | `requirePrincipal` | `cards/bulk-replace/route.ts:39`         |
| `/api/cards/bulk-replace/undo`    | POST   | `requirePrincipal` | `cards/bulk-replace/undo/route.ts:17`    |
| `/api/cards/bullet`               | POST   | `requirePrincipal` | `cards/bullet/route.ts:26`               |
| `/api/cards/from-text`            | POST   | `requirePrincipal` | `cards/from-text/route.ts:32`            |
| `/api/cards/occlusion`            | POST   | `requirePrincipal` | `cards/occlusion/route.ts:30`            |

### categorization (2)

| Route                 | Method | Guard              | Guard site                        |
| --------------------- | ------ | ------------------ | --------------------------------- |
| `/api/categorization` | GET    | `requirePrincipal` | `prototype-exemplar/route.ts:105` |
| `/api/categorization` | POST   | `requirePrincipal` | `prototype-exemplar/route.ts:132` |

### causal (2)

| Route         | Method | Guard              | Guard site           |
| ------------- | ------ | ------------------ | -------------------- |
| `/api/causal` | GET    | `requirePrincipal` | `causal/route.ts:60` |
| `/api/causal` | POST   | `requirePrincipal` | `causal/route.ts:72` |

### channels (2)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/channels/[id]/reports` | GET    | `requirePrincipal` | `channels/[id]/reports/route.ts:65` |
| `/api/channels/[id]/reports` | POST   | `requirePrincipal` | `channels/[id]/reports/route.ts:45` |

### cognitive (26)

| Route                                  | Method | Guard              | Guard site                                     |
| -------------------------------------- | ------ | ------------------ | ---------------------------------------------- |
| `/api/cognitive/difficulty-audit`      | GET    | `requirePrincipal` | `cognitive/difficulty-audit/route.ts:38`       |
| `/api/cognitive/difficulty-audit`      | POST   | `requirePrincipal` | `cognitive/difficulty-audit/route.ts:60`       |
| `/api/cognitive/dual-coding`           | GET    | `requirePrincipal` | `cognitive/dual-coding/route.ts:27`            |
| `/api/cognitive/dual-coding`           | POST   | `requirePrincipal` | `cognitive/dual-coding/route.ts:39`            |
| `/api/cognitive/feynman-eval`          | GET    | `requirePrincipal` | `cognitive/feynman-eval/route.ts:12`           |
| `/api/cognitive/feynman-eval`          | POST   | `requirePrincipal` | `cognitive/feynman-eval/route.ts:24`           |
| `/api/cognitive/flow-state`            | GET    | `requirePrincipal` | `cognitive/flow-state/route.ts:18`             |
| `/api/cognitive/flow-state`            | POST   | `requirePrincipal` | `cognitive/flow-state/route.ts:32`             |
| `/api/cognitive/generation`            | GET    | `requirePrincipal` | `cognitive/generation/route.ts:36`             |
| `/api/cognitive/generation`            | POST   | `requirePrincipal` | `cognitive/generation/route.ts:46`             |
| `/api/cognitive/gkt`                   | GET    | `requirePrincipal` | `cognitive/gkt/route.ts:81`                    |
| `/api/cognitive/gkt`                   | POST   | `requirePrincipal` | `cognitive/gkt/route.ts:93`                    |
| `/api/cognitive/hypercorrection`       | GET    | `requirePrincipal` | `cognitive/hypercorrection/route.ts:42`        |
| `/api/cognitive/hypercorrection`       | POST   | `requirePrincipal` | `cognitive/hypercorrection/route.ts:63`        |
| `/api/cognitive/interleaving`          | GET    | `requirePrincipal` | `cognitive/interleaving/route.ts:22`           |
| `/api/cognitive/interleaving`          | POST   | `requirePrincipal` | `cognitive/interleaving/route.ts:36`           |
| `/api/cognitive/load`                  | GET    | `requirePrincipal` | `cognitive/load/route.ts:44`                   |
| `/api/cognitive/load`                  | POST   | `requirePrincipal` | `cognitive/load/route.ts:50`                   |
| `/api/cognitive/metacognition`         | GET    | `requirePrincipal` | `cognitive/metacognition/route.ts:44`          |
| `/api/cognitive/metacognition`         | POST   | `requirePrincipal` | `cognitive/metacognition/route.ts:86`          |
| `/api/cognitive/pretesting`            | GET    | `requirePrincipal` | `cognitive/pretesting/route.ts:75`             |
| `/api/cognitive/pretesting`            | POST   | `requirePrincipal` | `cognitive/pretesting/route.ts:136`            |
| `/api/cognitive/structural-invariance` | GET    | `requirePrincipal` | `cognitive/structural-invariance/route.ts:94`  |
| `/api/cognitive/structural-invariance` | POST   | `requirePrincipal` | `cognitive/structural-invariance/route.ts:100` |
| `/api/cognitive/tmr`                   | GET    | `requirePrincipal` | `cognitive/tmr/route.ts:94`                    |
| `/api/cognitive/tmr`                   | POST   | `requirePrincipal` | `cognitive/tmr/route.ts:128`                   |

### cognitive-load (2)

| Route                 | Method | Guard              | Guard site                   |
| --------------------- | ------ | ------------------ | ---------------------------- |
| `/api/cognitive-load` | GET    | `requirePrincipal` | `cognitive-load/route.ts:44` |
| `/api/cognitive-load` | POST   | `requirePrincipal` | `cognitive-load/route.ts:91` |

### collab (4)

| Route              | Method | Guard              | Guard site                |
| ------------------ | ------ | ------------------ | ------------------------- |
| `/api/collab/live` | GET    | `requirePrincipal` | `collab/live/route.ts:36` |
| `/api/collab/live` | PUT    | `requirePrincipal` | `collab/live/route.ts:48` |
| `/api/collab/seed` | GET    | `requirePrincipal` | `collab/seed/route.ts:40` |
| `/api/collab/seed` | POST   | `requirePrincipal` | `collab/seed/route.ts:57` |

### collaborative (1)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/collaborative` | POST   | `requirePrincipal` | `collaborative/route.ts:51` |

### collections (12)

| Route                           | Method | Guard              | Guard site                             |
| ------------------------------- | ------ | ------------------ | -------------------------------------- |
| `/api/collections`              | GET    | `requirePrincipal` | `collections/route.ts:30`              |
| `/api/collections`              | POST   | `requirePrincipal` | `collections/route.ts:38`              |
| `/api/collections/[id]`         | DELETE | `requirePrincipal` | `collections/[id]/route.ts:61`         |
| `/api/collections/[id]`         | GET    | `requirePrincipal` | `collections/[id]/route.ts:35`         |
| `/api/collections/[id]`         | PATCH  | `requirePrincipal` | `collections/[id]/route.ts:44`         |
| `/api/collections/[id]/cleanup` | POST   | `requirePrincipal` | `collections/[id]/cleanup/route.ts:18` |
| `/api/collections/[id]/items`   | DELETE | `requirePrincipal` | `collections/[id]/items/route.ts:67`   |
| `/api/collections/[id]/items`   | PATCH  | `requirePrincipal` | `collections/[id]/items/route.ts:52`   |
| `/api/collections/[id]/items`   | POST   | `requirePrincipal` | `collections/[id]/items/route.ts:32`   |
| `/api/collections/[id]/share`   | DELETE | `requirePrincipal` | `collections/[id]/share/route.ts:55`   |
| `/api/collections/[id]/share`   | GET    | `requirePrincipal` | `collections/[id]/share/route.ts:28`   |
| `/api/collections/[id]/share`   | PUT    | `requirePrincipal` | `collections/[id]/share/route.ts:38`   |

### commitments (5)

| Route                         | Method | Guard              | Guard site                           |
| ----------------------------- | ------ | ------------------ | ------------------------------------ |
| `/api/commitments`            | DELETE | `requirePrincipal` | `commitments/route.ts:84`            |
| `/api/commitments`            | GET    | `requirePrincipal` | `commitments/route.ts:14`            |
| `/api/commitments`            | PATCH  | `requirePrincipal` | `commitments/route.ts:70`            |
| `/api/commitments`            | POST   | `requirePrincipal` | `commitments/route.ts:47`            |
| `/api/commitments/adjudicate` | POST   | `requirePrincipal` | `commitments/adjudicate/route.ts:14` |

### complex-problem-solving (2)

| Route                          | Method | Guard              | Guard site                            |
| ------------------------------ | ------ | ------------------ | ------------------------------------- |
| `/api/complex-problem-solving` | GET    | `requirePrincipal` | `complex-problem-solving/route.ts:44` |
| `/api/complex-problem-solving` | POST   | `requirePrincipal` | `complex-problem-solving/route.ts:63` |

### conceptual-change (2)

| Route                    | Method | Guard              | Guard site                       |
| ------------------------ | ------ | ------------------ | -------------------------------- |
| `/api/conceptual-change` | GET    | `requirePrincipal` | `conceptual-change/route.ts:109` |
| `/api/conceptual-change` | POST   | `requirePrincipal` | `conceptual-change/route.ts:124` |

### context-variability (2)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/context-variability` | GET    | `requirePrincipal` | `context-variability/route.ts:35` |
| `/api/context-variability` | POST   | `requirePrincipal` | `context-variability/route.ts:87` |

### contrasting (2)

| Route              | Method | Guard              | Guard site                |
| ------------------ | ------ | ------------------ | ------------------------- |
| `/api/contrasting` | GET    | `requirePrincipal` | `contrasting/route.ts:39` |
| `/api/contrasting` | POST   | `requirePrincipal` | `contrasting/route.ts:47` |

### course-authoring (1)

| Route                   | Method | Guard              | Guard site                      |
| ----------------------- | ------ | ------------------ | ------------------------------- |
| `/api/course-authoring` | POST   | `requirePrincipal` | `course-authoring/route.ts:423` |

### courses (6)

| Route                                  | Method | Guard              | Guard site                                    |
| -------------------------------------- | ------ | ------------------ | --------------------------------------------- |
| `/api/courses/[id]`                    | DELETE | `requirePrincipal` | `curriculum/courses/[id]/route.ts:22`         |
| `/api/courses/[id]/preview`            | GET    | `requirePrincipal` | `courses/[id]/preview/route.ts:42`            |
| `/api/courses/shared/[token]/enrol`    | POST   | `requirePrincipal` | `courses/shared/[token]/enrol/route.ts:26`    |
| `/api/courses/shared/[token]/withdraw` | POST   | `requirePrincipal` | `courses/shared/[token]/withdraw/route.ts:13` |
| `/api/courses/teaching`                | GET    | `courseActor`      | `courses/teaching/route.ts:90`                |
| `/api/courses/teaching`                | POST   | `courseActor`      | `courses/teaching/route.ts:109`               |

### curiosity (2)

| Route            | Method | Guard              | Guard site               |
| ---------------- | ------ | ------------------ | ------------------------ |
| `/api/curiosity` | GET    | `requirePrincipal` | `curiosity/route.ts:139` |
| `/api/curiosity` | POST   | `requirePrincipal` | `curiosity/route.ts:153` |

### curriculum (102)

| Route                                          | Method | Guard              | Guard site                                            |
| ---------------------------------------------- | ------ | ------------------ | ----------------------------------------------------- |
| `/api/curriculum`                              | GET    | `requirePrincipal` | `curriculum/route.ts:35`                              |
| `/api/curriculum`                              | PATCH  | `requirePrincipal` | `curriculum/route.ts:111`                             |
| `/api/curriculum`                              | POST   | `requirePrincipal` | `curriculum/route.ts:55`                              |
| `/api/curriculum/accommodations`               | GET    | `courseActor`      | `curriculum/accommodations/route.ts:80`               |
| `/api/curriculum/accommodations`               | POST   | `courseActor`      | `curriculum/accommodations/route.ts:120`              |
| `/api/curriculum/announcements`                | GET    | `requirePrincipal` | `curriculum/announcements/route.ts:35`                |
| `/api/curriculum/announcements`                | POST   | `requirePrincipal` | `curriculum/announcements/route.ts:52`                |
| `/api/curriculum/assignments`                  | GET    | `courseActor`      | `curriculum/assignments/route.ts:102`                 |
| `/api/curriculum/assignments`                  | POST   | `readCourseJson`   | `curriculum/assignments/route.ts:156`                 |
| `/api/curriculum/banks`                        | GET    | `courseActor`      | `curriculum/banks/route.ts:25`                        |
| `/api/curriculum/banks`                        | POST   | `courseActor`      | `curriculum/banks/route.ts:31`                        |
| `/api/curriculum/banks/[id]`                   | GET    | `courseActor`      | `curriculum/banks/[id]/route.ts:68`                   |
| `/api/curriculum/banks/[id]`                   | POST   | `readCourseJson`   | `curriculum/banks/[id]/route.ts:81`                   |
| `/api/curriculum/certificate-check`            | GET    | `courseActor`      | `curriculum/certificate-check/route.ts:16`            |
| `/api/curriculum/certificate-lifecycle`        | GET    | `courseActor`      | `curriculum/certificate-lifecycle/route.ts:62`        |
| `/api/curriculum/certificate-lifecycle`        | POST   | `courseActor`      | `curriculum/certificate-lifecycle/route.ts:84`        |
| `/api/curriculum/classroom/gradebook-csv`      | GET    | `classroomCaller`  | `curriculum/classroom/gradebook-csv/route.ts:29`      |
| `/api/curriculum/classroom/guardian-preview`   | GET    | `classroomCaller`  | `curriculum/classroom/guardian-preview/route.ts:25`   |
| `/api/curriculum/classroom/learner`            | GET    | `classroomCaller`  | `curriculum/classroom/learner/route.ts:17`            |
| `/api/curriculum/classroom/overview`           | GET    | `classroomCaller`  | `curriculum/classroom/overview/route.ts:20`           |
| `/api/curriculum/classroom/queue`              | GET    | `classroomCaller`  | `curriculum/classroom/queue/route.ts:19`              |
| `/api/curriculum/completion-audits`            | GET    | `courseActor`      | `curriculum/completion-audits/route.ts:41`            |
| `/api/curriculum/completion-audits`            | POST   | `courseActor`      | `curriculum/completion-audits/route.ts:59`            |
| `/api/curriculum/course-lifecycle`             | DELETE | `callerRefusal`    | `apps/web/src/server/course-delete.ts:11`             |
| `/api/curriculum/course-lifecycle`             | GET    | `callerRefusal`    | `curriculum/course-lifecycle/route.ts:122`            |
| `/api/curriculum/course-lifecycle`             | POST   | `callerRefusal`    | `curriculum/course-lifecycle/route.ts:178`            |
| `/api/curriculum/courses`                      | GET    | `requirePrincipal` | `curriculum/courses/route.ts:7`                       |
| `/api/curriculum/courses/[id]`                 | DELETE | `requirePrincipal` | `curriculum/courses/[id]/route.ts:22`                 |
| `/api/curriculum/courses/[id]`                 | GET    | `requirePrincipal` | `curriculum/courses/[id]/route.ts:15`                 |
| `/api/curriculum/courses/[id]/bank`            | DELETE | `courseActor`      | `curriculum/courses/[id]/bank/route.ts:78`            |
| `/api/curriculum/courses/[id]/bank`            | GET    | `courseActor`      | `curriculum/courses/[id]/bank/route.ts:53`            |
| `/api/curriculum/courses/[id]/bank`            | POST   | `courseActor`      | `curriculum/courses/[id]/bank/route.ts:61`            |
| `/api/curriculum/courses/[id]/certificate`     | GET    | `requirePrincipal` | `curriculum/courses/[id]/certificate/route.ts:13`     |
| `/api/curriculum/courses/[id]/certificate`     | POST   | `requirePrincipal` | `curriculum/courses/[id]/certificate/route.ts:24`     |
| `/api/curriculum/courses/[id]/exam`            | GET    | `requirePrincipal` | `curriculum/courses/[id]/exam/route.ts:85`            |
| `/api/curriculum/courses/[id]/exam`            | POST   | `requirePrincipal` | `curriculum/courses/[id]/exam/route.ts:107`           |
| `/api/curriculum/courses/[id]/export`          | GET    | `requirePrincipal` | `curriculum/courses/[id]/export/route.ts:14`          |
| `/api/curriculum/courses/[id]/log`             | GET    | `requirePrincipal` | `curriculum/courses/[id]/log/route.ts:22`             |
| `/api/curriculum/courses/[id]/outline`         | GET    | `requirePrincipal` | `curriculum/courses/[id]/outline/route.ts:29`         |
| `/api/curriculum/courses/[id]/outline/plan`    | GET    | `requirePrincipal` | `curriculum/courses/[id]/outline/plan/route.ts:30`    |
| `/api/curriculum/courses/[id]/outline/preview` | POST   | `requirePrincipal` | `curriculum/courses/[id]/outline/preview/route.ts:28` |
| `/api/curriculum/courses/[id]/slug`            | PATCH  | `requirePrincipal` | `curriculum/courses/[id]/slug/route.ts:22`            |
| `/api/curriculum/courses/catalogue`            | GET    | `requirePrincipal` | `curriculum/courses/catalogue/route.ts:25`            |
| `/api/curriculum/discussion`                   | GET    | `requirePrincipal` | `curriculum/discussion/route.ts:119`                  |
| `/api/curriculum/discussion`                   | POST   | `requirePrincipal` | `curriculum/discussion/route.ts:161`                  |
| `/api/curriculum/discussion/moderate`          | POST   | `requirePrincipal` | `curriculum/discussion/moderate/route.ts:54`          |
| `/api/curriculum/discussion/search`            | GET    | `requirePrincipal` | `curriculum/discussion/search/route.ts:18`            |
| `/api/curriculum/enrolments`                   | GET    | `requirePrincipal` | `curriculum/enrolments/route.ts:49`                   |
| `/api/curriculum/enrolments`                   | POST   | `requirePrincipal` | `curriculum/enrolments/route.ts:79`                   |
| `/api/curriculum/exam`                         | GET    | `requirePrincipal` | `curriculum/exam/route.ts:46`                         |
| `/api/curriculum/exam`                         | POST   | `requirePrincipal` | `curriculum/exam/route.ts:77`                         |
| `/api/curriculum/exam-attempts`                | GET    | `courseActor`      | `curriculum/exam-attempts/route.ts:20`                |
| `/api/curriculum/exam-attempts`                | POST   | `courseActor`      | `curriculum/exam-attempts/route.ts:41`                |
| `/api/curriculum/exam/simulator`               | GET    | `requirePrincipal` | `curriculum/exam/simulator/route.ts:116`              |
| `/api/curriculum/exam/simulator`               | POST   | `requirePrincipal` | `curriculum/exam/simulator/route.ts:290`              |
| `/api/curriculum/extensions`                   | GET    | `courseActor`      | `curriculum/extensions/route.ts:43`                   |
| `/api/curriculum/extensions`                   | POST   | `readCourseJson`   | `curriculum/extensions/route.ts:55`                   |
| `/api/curriculum/glossary`                     | GET    | `requirePrincipal` | `curriculum/glossary/route.ts:24`                     |
| `/api/curriculum/gradebook`                    | GET    | `courseActor`      | `curriculum/gradebook/route.ts:59`                    |
| `/api/curriculum/gradebook`                    | POST   | `readCourseJson`   | `curriculum/gradebook/route.ts:71`                    |
| `/api/curriculum/grading`                      | GET    | `courseActor`      | `curriculum/grading/route.ts:80`                      |
| `/api/curriculum/grading`                      | POST   | `readCourseJson`   | `curriculum/grading/route.ts:103`                     |
| `/api/curriculum/graph/dependencies`           | DELETE | `requirePrincipal` | `curriculum/graph/dependencies/route.ts:55`           |
| `/api/curriculum/graph/dependencies`           | GET    | `requirePrincipal` | `curriculum/graph/dependencies/route.ts:23`           |
| `/api/curriculum/graph/dependencies`           | POST   | `requirePrincipal` | `curriculum/graph/dependencies/route.ts:35`           |
| `/api/curriculum/graph/remedial`               | GET    | `requirePrincipal` | `curriculum/graph/remedial/route.ts:51`               |
| `/api/curriculum/graph/remedial`               | POST   | `requirePrincipal` | `curriculum/graph/remedial/route.ts:29`               |
| `/api/curriculum/import`                       | POST   | `requirePrincipal` | `curriculum/import/route.ts:35`                       |
| `/api/curriculum/import/bundle`                | GET    | `requirePrincipal` | `curriculum/import/bundle/route.ts:38`                |
| `/api/curriculum/import/bundle`                | POST   | `requirePrincipal` | `curriculum/import/bundle/route.ts:44`                |
| `/api/curriculum/learner-export`               | GET    | `courseActor`      | `curriculum/learner-export/route.ts:24`               |
| `/api/curriculum/learner-export`               | POST   | `courseActor`      | `curriculum/learner-export/route.ts:35`               |
| `/api/curriculum/learner-record`               | GET    | `courseActor`      | `curriculum/learner-record/route.ts:17`               |
| `/api/curriculum/learner-record`               | POST   | `courseActor`      | `curriculum/learner-record/route.ts:33`               |
| `/api/curriculum/lessons/[id]`                 | GET    | `requirePrincipal` | `curriculum/lessons/[id]/route.ts:29`                 |
| `/api/curriculum/lessons/[id]`                 | POST   | `requirePrincipal` | `curriculum/lessons/[id]/route.ts:43`                 |
| `/api/curriculum/marks`                        | GET    | `courseActor`      | `curriculum/marks/route.ts:67`                        |
| `/api/curriculum/marks`                        | POST   | `readCourseJson`   | `curriculum/marks/route.ts:99`                        |
| `/api/curriculum/moderation`                   | GET    | `callerRefusal`    | `curriculum/moderation/route.ts:79`                   |
| `/api/curriculum/moderation`                   | POST   | `callerRefusal`    | `curriculum/moderation/route.ts:105`                  |
| `/api/curriculum/my-certificates`              | GET    | `courseActor`      | `curriculum/my-certificates/route.ts:11`              |
| `/api/curriculum/outlines/health`              | GET    | `requirePrincipal` | `curriculum/outlines/health/route.ts:18`              |
| `/api/curriculum/pace`                         | GET    | `requirePrincipal` | `curriculum/pace/route.ts:30`                         |
| `/api/curriculum/pass-mark`                    | GET    | `courseActor`      | `curriculum/pass-mark/route.ts:24`                    |
| `/api/curriculum/pass-mark`                    | POST   | `courseActor`      | `curriculum/pass-mark/route.ts:40`                    |
| `/api/curriculum/practice`                     | POST   | `requirePrincipal` | `curriculum/practice/route.ts:30`                     |
| `/api/curriculum/prompt`                       | GET    | `requirePrincipal` | `curriculum/prompt/route.ts:29`                       |
| `/api/curriculum/prompt`                       | POST   | `requirePrincipal` | `curriculum/prompt/route.ts:50`                       |
| `/api/curriculum/recertification`              | GET    | `courseActor`      | `curriculum/recertification/route.ts:38`              |
| `/api/curriculum/recertification`              | POST   | `courseActor`      | `curriculum/recertification/route.ts:38`              |
| `/api/curriculum/result`                       | GET    | `requirePrincipal` | `curriculum/result/route.ts:12`                       |
| `/api/curriculum/skills`                       | GET    | `requirePrincipal` | `curriculum/skills/route.ts:22`                       |
| `/api/curriculum/skills/weakness-history`      | GET    | `requirePrincipal` | `curriculum/skills/weakness-history/route.ts:41`      |
| `/api/curriculum/skills/weakness-history`      | POST   | `requirePrincipal` | `curriculum/skills/weakness-history/route.ts:51`      |
| `/api/curriculum/skills/weakness-v2`           | GET    | `requirePrincipal` | `curriculum/skills/weakness-v2/route.ts:65`           |
| `/api/curriculum/skills/weakness-v2`           | POST   | `requirePrincipal` | `curriculum/skills/weakness-v2/route.ts:154`          |
| `/api/curriculum/stages/[id]`                  | PATCH  | `requirePrincipal` | `curriculum/stages/[id]/route.ts:14`                  |
| `/api/curriculum/submissions`                  | GET    | `requirePrincipal` | `curriculum/submissions/route.ts:54`                  |
| `/api/curriculum/submissions`                  | POST   | `requirePrincipal` | `curriculum/submissions/route.ts:115`                 |
| `/api/curriculum/teaching`                     | GET    | `courseActor`      | `curriculum/teaching/route.ts:52`                     |
| `/api/curriculum/teaching`                     | POST   | `courseActor`      | `curriculum/teaching/route.ts:72`                     |
| `/api/curriculum/tracks/[id]/order`            | GET    | `requirePrincipal` | `curriculum/tracks/[id]/order/route.ts:17`            |

### dashboard (3)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/dashboard`             | GET    | `requirePrincipal` | `dashboard/route.ts:112`            |
| `/api/dashboard/agenda-skip` | DELETE | `requirePrincipal` | `dashboard/agenda-skip/route.ts:33` |
| `/api/dashboard/agenda-skip` | POST   | `requirePrincipal` | `dashboard/agenda-skip/route.ts:25` |

### databases (33)

| Route                                    | Method | Guard              | Guard site                                      |
| ---------------------------------------- | ------ | ------------------ | ----------------------------------------------- |
| `/api/databases`                         | GET    | `databaseScope`    | `databases/route.ts:124`                        |
| `/api/databases`                         | POST   | `databaseScope`    | `databases/route.ts:128`                        |
| `/api/databases/[id]`                    | GET    | `databaseScope`    | `databases/[id]/route.ts:9`                     |
| `/api/databases/[id]`                    | PATCH  | `requirePrincipal` | `databases/[id]/route.ts:18`                    |
| `/api/databases/[id]/bulk`               | GET    | `databaseScope`    | `databases/[id]/bulk/route.ts:34`               |
| `/api/databases/[id]/bulk`               | POST   | `requirePrincipal` | `databases/[id]/bulk/route.ts:38`               |
| `/api/databases/[id]/calendar`           | POST   | `requirePrincipal` | `databases/[id]/calendar/route.ts:26`           |
| `/api/databases/[id]/cells`              | POST   | `requirePrincipal` | `databases/[id]/cells/route.ts:55`              |
| `/api/databases/[id]/chart`              | POST   | `requirePrincipal` | `databases/[id]/chart/route.ts:23`              |
| `/api/databases/[id]/export`             | GET    | `requirePrincipal` | `databases/[id]/export/route.ts:21`             |
| `/api/databases/[id]/export-audit`       | GET    | `databaseScope`    | `databases/[id]/export-audit/route.ts:12`       |
| `/api/databases/[id]/import`             | POST   | `requirePrincipal` | `databases/[id]/import/route.ts:26`             |
| `/api/databases/[id]/import/mappings`    | GET    | `databaseScope`    | `databases/[id]/import/mappings/route.ts:34`    |
| `/api/databases/[id]/import/mappings`    | POST   | `requirePrincipal` | `databases/[id]/import/mappings/route.ts:39`    |
| `/api/databases/[id]/import/markdown`    | POST   | `requirePrincipal` | `databases/[id]/import/markdown/route.ts:42`    |
| `/api/databases/[id]/import/rollback`    | GET    | `databaseScope`    | `databases/[id]/import/rollback/route.ts:19`    |
| `/api/databases/[id]/import/rollback`    | POST   | `requirePrincipal` | `databases/[id]/import/rollback/route.ts:23`    |
| `/api/databases/[id]/lock`               | GET    | `requirePrincipal` | `databases/[id]/lock/route.ts:9`                |
| `/api/databases/[id]/lock`               | POST   | `requirePrincipal` | `databases/[id]/lock/route.ts:19`               |
| `/api/databases/[id]/merge`              | POST   | `requirePrincipal` | `databases/[id]/merge/route.ts:21`              |
| `/api/databases/[id]/properties`         | POST   | `requirePrincipal` | `databases/[id]/properties/route.ts:30`         |
| `/api/databases/[id]/properties/convert` | POST   | `requirePrincipal` | `databases/[id]/properties/convert/route.ts:34` |
| `/api/databases/[id]/query`              | POST   | `requirePrincipal` | `databases/[id]/query/route.ts:25`              |
| `/api/databases/[id]/relations`          | GET    | `databaseScope`    | `databases/[id]/relations/route.ts:21`          |
| `/api/databases/[id]/relations`          | POST   | `databaseScope`    | `databases/[id]/relations/route.ts:41`          |
| `/api/databases/[id]/relations`          | PUT    | `databaseScope`    | `databases/[id]/relations/route.ts:69`          |
| `/api/databases/[id]/rows`               | GET    | `databaseScope`    | `databases/[id]/rows/route.ts:25`               |
| `/api/databases/[id]/rows`               | POST   | `databaseScope`    | `databases/[id]/rows/route.ts:43`               |
| `/api/databases/[id]/rows/[rowId]`       | DELETE | `databaseScope`    | `databases/[id]/rows/[rowId]/route.ts:29`       |
| `/api/databases/[id]/rows/[rowId]`       | PATCH  | `requirePrincipal` | `databases/[id]/rows/[rowId]/route.ts:8`        |
| `/api/databases/[id]/timeline`           | POST   | `requirePrincipal` | `databases/[id]/timeline/route.ts:25`           |
| `/api/databases/[id]/views`              | POST   | `requirePrincipal` | `databases/[id]/views/route.ts:45`              |
| `/api/databases/import`                  | POST   | `databaseScope`    | `databases/import/route.ts:29`                  |

### deck-presets (2)

| Route               | Method | Guard              | Guard site                 |
| ------------------- | ------ | ------------------ | -------------------------- |
| `/api/deck-presets` | GET    | `requirePrincipal` | `deck-presets/route.ts:33` |
| `/api/deck-presets` | POST   | `requirePrincipal` | `deck-presets/route.ts:39` |

### decks (18)

| Route                                    | Method | Guard              | Guard site                                      |
| ---------------------------------------- | ------ | ------------------ | ----------------------------------------------- |
| `/api/decks`                             | GET    | `requirePrincipal` | `decks/route.ts:22`                             |
| `/api/decks`                             | POST   | `requirePrincipal` | `decks/route.ts:34`                             |
| `/api/decks/[id]`                        | DELETE | `requirePrincipal` | `decks/[id]/route.ts:165`                       |
| `/api/decks/[id]`                        | PATCH  | `requirePrincipal` | `decks/[id]/route.ts:62`                        |
| `/api/decks/[id]/daily-goal`             | GET    | `requirePrincipal` | `decks/[id]/daily-goal/route.ts:45`             |
| `/api/decks/[id]/daily-goal`             | PUT    | `requirePrincipal` | `decks/[id]/daily-goal/route.ts:73`             |
| `/api/decks/[id]/history`                | GET    | `requirePrincipal` | `decks/[id]/history/route.ts:46`                |
| `/api/decks/[id]/pause`                  | DELETE | `requirePrincipal` | `decks/[id]/pause/route.ts:64`                  |
| `/api/decks/[id]/pause`                  | POST   | `requirePrincipal` | `decks/[id]/pause/route.ts:46`                  |
| `/api/decks/[id]/reach`                  | GET    | `requirePrincipal` | `decks/[id]/reach/route.ts:17`                  |
| `/api/decks/[id]/reset-settings`         | GET    | `requirePrincipal` | `decks/[id]/reset-settings/route.ts:92`         |
| `/api/decks/[id]/reset-settings`         | POST   | `requirePrincipal` | `decks/[id]/reset-settings/route.ts:35`         |
| `/api/decks/[id]/reset-settings/undo`    | POST   | `requirePrincipal` | `decks/[id]/reset-settings/undo/route.ts:22`    |
| `/api/decks/[id]/weekly-pattern`         | GET    | `requirePrincipal` | `decks/[id]/weekly-pattern/route.ts:58`         |
| `/api/decks/[id]/weekly-pattern`         | PUT    | `requirePrincipal` | `decks/[id]/weekly-pattern/route.ts:64`         |
| `/api/decks/[id]/weekly-pattern/preview` | POST   | `requirePrincipal` | `decks/[id]/weekly-pattern/preview/route.ts:22` |
| `/api/decks/doctor`                      | GET    | `requirePrincipal` | `decks/doctor/route.ts:58`                      |
| `/api/decks/doctor`                      | POST   | `requirePrincipal` | `decks/doctor/route.ts:118`                     |

### deliberate (2)

| Route             | Method | Guard              | Guard site                |
| ----------------- | ------ | ------------------ | ------------------------- |
| `/api/deliberate` | GET    | `requirePrincipal` | `deliberate/route.ts:124` |
| `/api/deliberate` | POST   | `requirePrincipal` | `deliberate/route.ts:132` |

### designs (2)

| Route          | Method | Guard              | Guard site             |
| -------------- | ------ | ------------------ | ---------------------- |
| `/api/designs` | GET    | `requirePrincipal` | `designs/route.ts:93`  |
| `/api/designs` | POST   | `requirePrincipal` | `designs/route.ts:295` |

### devices (3)

| Route                        | Method | Guard              | Guard site                           |
| ---------------------------- | ------ | ------------------ | ------------------------------------ |
| `/api/devices/pairing`       | GET    | `requirePrincipal` | `devices/pairing/route.ts:52`        |
| `/api/devices/pairing`       | POST   | `requirePrincipal` | `devices/pairing/route.ts:59`        |
| `/api/devices/pairing/relay` | POST   | `requirePrincipal` | `devices/pairing/relay/route.ts:122` |

### diagnostics (11)

| Route                              | Method | Guard              | Guard site                                 |
| ---------------------------------- | ------ | ------------------ | ------------------------------------------ |
| `/api/diagnostics/capacity`        | GET    | `requirePrincipal` | `diagnostics/capacity/route.ts:59`         |
| `/api/diagnostics/data-integrity`  | GET    | `requirePrincipal` | `diagnostics/data-integrity/route.ts:42`   |
| `/api/diagnostics/data-integrity`  | POST   | `requirePrincipal` | `diagnostics/data-integrity/route.ts:65`   |
| `/api/diagnostics/duplicates`      | GET    | `requirePrincipal` | `diagnostics/duplicates/route.ts:18`       |
| `/api/diagnostics/note-card-links` | GET    | `requirePrincipal` | `diagnostics/note-card-links/route.ts:23`  |
| `/api/diagnostics/note-card-links` | POST   | `requirePrincipal` | `diagnostics/note-card-links/route.ts:38`  |
| `/api/diagnostics/outbound`        | GET    | `requirePrincipal` | `diagnostics/outbound/route.ts:57`         |
| `/api/diagnostics/platform-edges`  | GET    | `requirePrincipal` | `diagnostics/platform-edges/route.ts:30`   |
| `/api/diagnostics/platform-server` | GET    | `requirePrincipal` | `diagnostics/platform-server/route.ts:175` |
| `/api/diagnostics/spec-honesty`    | GET    | `requirePrincipal` | `diagnostics/spec-honesty/route.ts:40`     |
| `/api/diagnostics/verify`          | GET    | `requirePrincipal` | `diagnostics/verify/route.ts:25`           |

### dialectic (3)

| Route                         | Method | Guard              | Guard site                           |
| ----------------------------- | ------ | ------------------ | ------------------------------------ |
| `/api/dialectic/arena`        | GET    | `requirePrincipal` | `dialectic/arena/route.ts:113`       |
| `/api/dialectic/arena`        | POST   | `requirePrincipal` | `dialectic/arena/route.ts:142`       |
| `/api/dialectic/arena/export` | GET    | `requirePrincipal` | `dialectic/arena/export/route.ts:17` |

### distractions (3)

| Route               | Method | Guard              | Guard site                 |
| ------------------- | ------ | ------------------ | -------------------------- |
| `/api/distractions` | DELETE | `requirePrincipal` | `distractions/route.ts:29` |
| `/api/distractions` | GET    | `requirePrincipal` | `distractions/route.ts:8`  |
| `/api/distractions` | POST   | `requirePrincipal` | `distractions/route.ts:20` |

### dual-coding (3)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/dual-coding/cards`    | POST   | `requirePrincipal` | `dual-coding/cards/route.ts:32`    |
| `/api/dual-coding/sketches` | GET    | `requirePrincipal` | `dual-coding/sketches/route.ts:21` |
| `/api/dual-coding/sketches` | POST   | `requirePrincipal` | `dual-coding/sketches/route.ts:27` |
| `/api/self-explanation/cards` | POST | `requirePrincipal` | `self-explanation/cards/route.ts:41` |

### dual-process (2)

| Route               | Method | Guard              | Guard site                  |
| ------------------- | ------ | ------------------ | --------------------------- |
| `/api/dual-process` | GET    | `requirePrincipal` | `dual-process/route.ts:204` |
| `/api/dual-process` | POST   | `requirePrincipal` | `dual-process/route.ts:219` |

### elaborative-interrogation (4)

| Route                                 | Method | Guard              | Guard site                                    |
| ------------------------------------- | ------ | ------------------ | --------------------------------------------- |
| `/api/elaborative-interrogation`      | GET    | `requirePrincipal` | `elaborative-interrogation/route.ts:32`       |
| `/api/elaborative-interrogation`      | POST   | `requirePrincipal` | `elaborative-interrogation/route.ts:72`       |
| `/api/elaborative-interrogation/bank` | GET    | `requirePrincipal` | `elaborative-interrogation/bank/route.ts:37`  |
| `/api/elaborative-interrogation/bank` | POST   | `requirePrincipal` | `elaborative-interrogation/bank/route.ts:104` |

### embeddings (3)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/embeddings/index`  | GET    | `requirePrincipal` | `embeddings/index/route.ts:22`  |
| `/api/embeddings/index`  | POST   | `requirePrincipal` | `embeddings/index/route.ts:57`  |
| `/api/embeddings/search` | POST   | `requirePrincipal` | `embeddings/search/route.ts:22` |

### embodied-learning (2)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/embodied-learning` | GET    | `requirePrincipal` | `embodied-learning/route.ts:27` |
| `/api/embodied-learning` | POST   | `requirePrincipal` | `embodied-learning/route.ts:57` |

### epistemic (2)

| Route            | Method | Guard              | Guard site               |
| ---------------- | ------ | ------------------ | ------------------------ |
| `/api/epistemic` | GET    | `requirePrincipal` | `epistemic/route.ts:98`  |
| `/api/epistemic` | POST   | `requirePrincipal` | `epistemic/route.ts:106` |

### exam-attempts (17)

| Route                                  | Method | Guard              | Guard site                    |
| -------------------------------------- | ------ | ------------------ | ----------------------------- |
| `/api/exam-attempts`                   | DELETE | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts`                   | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts`                   | PATCH  | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts`                   | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/[id]/integrity`    | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/[id]/integrity`    | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/[id]/oral`         | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/[id]/oral`         | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/certificates`      | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/certificates`      | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/disputes`          | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/disputes`          | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/disputes/[id]`     | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/drill`             | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/drill`             | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/question-analysis` | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-attempts/statistics`        | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |

### exam-dates (9)

| Route                                | Method | Guard              | Guard site                                  |
| ------------------------------------ | ------ | ------------------ | ------------------------------------------- |
| `/api/exam-dates`                    | GET    | `requirePrincipal` | `exam-dates/route.ts:25`                    |
| `/api/exam-dates`                    | POST   | `requirePrincipal` | `exam-dates/route.ts:41`                    |
| `/api/exam-dates/[id]`               | DELETE | `requirePrincipal` | `exam-dates/[id]/route.ts:47`               |
| `/api/exam-dates/[id]`               | GET    | `requirePrincipal` | `exam-dates/[id]/route.ts:19`               |
| `/api/exam-dates/[id]`               | PATCH  | `requirePrincipal` | `exam-dates/[id]/route.ts:29`               |
| `/api/exam-dates/[id]/reminders`     | GET    | `requirePrincipal` | `exam-dates/[id]/reminders/route.ts:20`     |
| `/api/exam-dates/[id]/reminders`     | PUT    | `requirePrincipal` | `exam-dates/[id]/reminders/route.ts:36`     |
| `/api/exam-dates/reminders/dispatch` | GET    | `requirePrincipal` | `exam-dates/reminders/dispatch/route.ts:38` |
| `/api/exam-dates/reminders/dispatch` | POST   | `requirePrincipal` | `exam-dates/reminders/dispatch/route.ts:57` |

### exam-packs (4)

| Route                  | Method | Guard              | Guard site                    |
| ---------------------- | ------ | ------------------ | ----------------------------- |
| `/api/exam-packs`      | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-packs`      | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-packs/[id]` | DELETE | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-packs/[id]` | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |

### exam-prep (7)

| Route                            | Method | Guard              | Guard site                              |
| -------------------------------- | ------ | ------------------ | --------------------------------------- |
| `/api/exam-prep`                 | GET    | `requirePrincipal` | `exam-prep/route.ts:53`                 |
| `/api/exam-prep/accept`          | POST   | `requirePrincipal` | `exam-prep/accept/route.ts:41`          |
| `/api/exam-prep/plan`            | DELETE | `requirePrincipal` | `exam-prep/plan/route.ts:122`           |
| `/api/exam-prep/plan`            | GET    | `requirePrincipal` | `exam-prep/plan/route.ts:64`            |
| `/api/exam-prep/plan`            | POST   | `requirePrincipal` | `exam-prep/plan/route.ts:73`            |
| `/api/exam-prep/plan/drift`      | GET    | `requirePrincipal` | `exam-prep/plan/drift/route.ts:22`      |
| `/api/exam-prep/plan/regenerate` | POST   | `requirePrincipal` | `exam-prep/plan/regenerate/route.ts:33` |

### exam-profiles (15)

| Route                                     | Method | Guard              | Guard site                    |
| ----------------------------------------- | ------ | ------------------ | ----------------------------- |
| `/api/exam-profiles`                      | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles`                      | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/[id]`                 | DELETE | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/[id]`                 | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/[id]`                 | PATCH  | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/[id]/attempts`        | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/[id]/attempts`        | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/[id]/delete`          | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/[id]/export`          | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/[id]/restore`         | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/from-attempt`         | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/import`               | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/templates`            | GET    | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/templates`            | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |
| `/api/exam-profiles/templates/[id]/start` | POST   | `requirePrincipal` | `exam-profiles/_shared.ts:41` |

### exams (1)

| Route              | Method | Guard              | Guard site                |
| ------------------ | ------ | ------------------ | ------------------------- |
| `/api/exams/board` | GET    | `requirePrincipal` | `exams/board/route.ts:54` |

### export (1)

| Route         | Method | Guard              | Guard site           |
| ------------- | ------ | ------------------ | -------------------- |
| `/api/export` | GET    | `requirePrincipal` | `export/route.ts:31` |

### first-run (1)

| Route            | Method | Guard              | Guard site              |
| ---------------- | ------ | ------------------ | ----------------------- |
| `/api/first-run` | GET    | `requirePrincipal` | `first-run/route.ts:62` |

### focus (21)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/focus`                 | GET    | `requirePrincipal` | `focus/route.ts:10`                 |
| `/api/focus`                 | POST   | `requirePrincipal` | `focus/route.ts:33`                 |
| `/api/focus/[id]`            | PATCH  | `requirePrincipal` | `focus/[id]/route.ts:34`            |
| `/api/focus/allowlists`      | GET    | `requirePrincipal` | `focus/allowlists/route.ts:10`      |
| `/api/focus/allowlists`      | POST   | `requirePrincipal` | `focus/allowlists/route.ts:16`      |
| `/api/focus/allowlists/[id]` | DELETE | `requirePrincipal` | `focus/allowlists/[id]/route.ts:24` |
| `/api/focus/allowlists/[id]` | PUT    | `requirePrincipal` | `focus/allowlists/[id]/route.ts:10` |
| `/api/focus/blocklist`       | GET    | `requirePrincipal` | `focus/blocklist/route.ts:48`       |
| `/api/focus/blocklist`       | POST   | `requirePrincipal` | `focus/blocklist/route.ts:60`       |
| `/api/focus/blocklist`       | PUT    | `requirePrincipal` | `focus/blocklist/route.ts:76`       |
| `/api/focus/blocklist/[id]`  | DELETE | `requirePrincipal` | `focus/blocklist/[id]/route.ts:35`  |
| `/api/focus/blocklist/[id]`  | PATCH  | `requirePrincipal` | `focus/blocklist/[id]/route.ts:18`  |
| `/api/focus/blocklist/check` | POST   | `requirePrincipal` | `focus/blocklist/check/route.ts:31` |
| `/api/focus/bridge`          | GET    | `requirePrincipal` | `focus/bridge/route.ts:19`          |
| `/api/focus/bridge`          | POST   | `requirePrincipal` | `focus/bridge/route.ts:31`          |
| `/api/focus/goal`            | GET    | `requirePrincipal` | `focus/goal/route.ts:49`            |
| `/api/focus/max`             | GET    | `requirePrincipal` | `focus/max/route.ts:29`             |
| `/api/focus/max`             | POST   | `requirePrincipal` | `focus/max/route.ts:66`             |
| `/api/focus/max/exit`        | POST   | `requirePrincipal` | `focus/max/exit/route.ts:65`        |
| `/api/focus/max/extend`      | POST   | `requirePrincipal` | `focus/max/extend/route.ts:16`      |
| `/api/focus/max/history`     | GET    | `requirePrincipal` | `focus/max/history/route.ts:19`     |

### forms (28)

| Route                                           | Method | Guard              | Guard site                                             |
| ----------------------------------------------- | ------ | ------------------ | ------------------------------------------------------ |
| `/api/forms`                                    | GET    | `requirePrincipal` | `forms/route.ts:57`                                    |
| `/api/forms`                                    | POST   | `requirePrincipal` | `forms/route.ts:79`                                    |
| `/api/forms/[id]`                               | DELETE | `requirePrincipal` | `forms/[id]/route.ts:137`                              |
| `/api/forms/[id]`                               | GET    | `requirePrincipal` | `forms/[id]/route.ts:66`                               |
| `/api/forms/[id]`                               | PATCH  | `requirePrincipal` | `forms/[id]/route.ts:74`                               |
| `/api/forms/[id]/abuse`                         | GET    | `requirePrincipal` | `forms/[id]/abuse/route.ts:14`                         |
| `/api/forms/[id]/copy`                          | POST   | `requirePrincipal` | `forms/[id]/copy/route.ts:12`                          |
| `/api/forms/[id]/deletion-requests`             | GET    | `requirePrincipal` | `forms/[id]/deletion-requests/route.ts:14`             |
| `/api/forms/[id]/deletion-requests/[requestId]` | PATCH  | `requirePrincipal` | `forms/[id]/deletion-requests/[requestId]/route.ts:17` |
| `/api/forms/[id]/draft`                         | POST   | `requirePrincipal` | `forms/[id]/draft/route.ts:21`                         |
| `/api/forms/[id]/embed`                         | GET    | `requirePrincipal` | `forms/[id]/embed/route.ts:86`                         |
| `/api/forms/[id]/embed`                         | PATCH  | `requirePrincipal` | `forms/[id]/embed/route.ts:102`                        |
| `/api/forms/[id]/export.csv`                    | GET    | `requirePrincipal` | `forms/[id]/export.csv/route.ts:26`                    |
| `/api/forms/[id]/fields`                        | DELETE | `requirePrincipal` | `forms/[id]/fields/route.ts:75`                        |
| `/api/forms/[id]/fields`                        | POST   | `requirePrincipal` | `forms/[id]/fields/route.ts:33`                        |
| `/api/forms/[id]/fields/[fieldId]`              | PATCH  | `requirePrincipal` | `forms/[id]/fields/[fieldId]/route.ts:31`              |
| `/api/forms/[id]/fields/order`                  | POST   | `requirePrincipal` | `forms/[id]/fields/order/route.ts:15`                  |
| `/api/forms/[id]/publish`                       | POST   | `requirePrincipal` | `forms/[id]/publish/route.ts:19`                       |
| `/api/forms/[id]/purge-burst`                   | GET    | `requirePrincipal` | `forms/[id]/purge-burst/route.ts:38`                   |
| `/api/forms/[id]/purge-burst`                   | POST   | `requirePrincipal` | `forms/[id]/purge-burst/route.ts:23`                   |
| `/api/forms/[id]/responses`                     | GET    | `requirePrincipal` | `forms/[id]/responses/route.ts:20`                     |
| `/api/forms/[id]/responses/[rowId]`             | DELETE | `requirePrincipal` | `forms/[id]/responses/[rowId]/route.ts:54`             |
| `/api/forms/[id]/responses/[rowId]`             | GET    | `requirePrincipal` | `forms/[id]/responses/[rowId]/route.ts:29`             |
| `/api/forms/[id]/responses/[rowId]`             | PATCH  | `requirePrincipal` | `forms/[id]/responses/[rowId]/route.ts:45`             |
| `/api/forms/[id]/rotate-link`                   | POST   | `requirePrincipal` | `forms/[id]/rotate-link/route.ts:12`                   |
| `/api/forms/[id]/versions`                      | GET    | `requirePrincipal` | `forms/[id]/versions/route.ts:12`                      |
| `/api/forms/[id]/versions/[versionId]/restore`  | POST   | `requirePrincipal` | `forms/[id]/versions/[versionId]/restore/route.ts:16`  |
| `/api/forms/notices`                            | GET    | `requirePrincipal` | `forms/notices/route.ts:19`                            |

### free-recall (2)

| Route              | Method | Guard              | Guard site                |
| ------------------ | ------ | ------------------ | ------------------------- |
| `/api/free-recall` | GET    | `requirePrincipal` | `free-recall/route.ts:20` |
| `/api/free-recall` | POST   | `requirePrincipal` | `free-recall/route.ts:43` |

### friction (2)

| Route           | Method | Guard              | Guard site             |
| --------------- | ------ | ------------------ | ---------------------- |
| `/api/friction` | GET    | `requirePrincipal` | `friction/route.ts:10` |
| `/api/friction` | POST   | `requirePrincipal` | `friction/route.ts:35` |

### fsrs (2)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/fsrs/optimize` | GET    | `requirePrincipal` | `fsrs/optimize/route.ts:23` |
| `/api/fsrs/optimize` | POST   | `requirePrincipal` | `fsrs/optimize/route.ts:39` |

### games (4)

| Route             | Method | Guard              | Guard site               |
| ----------------- | ------ | ------------------ | ------------------------ |
| `/api/games`      | GET    | `requirePrincipal` | `games/route.ts:20`      |
| `/api/games`      | POST   | `requirePrincipal` | `games/route.ts:59`      |
| `/api/games/boss` | GET    | `requirePrincipal` | `games/boss/route.ts:16` |
| `/api/games/boss` | POST   | `requirePrincipal` | `games/boss/route.ts:26` |

### goals (7)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/goals`             | GET    | `requirePrincipal` | `goals/route.ts:9`              |
| `/api/goals`             | POST   | `requirePrincipal` | `goals/route.ts:27`             |
| `/api/goals/[id]`        | DELETE | `requirePrincipal` | `goals/[id]/route.ts:81`        |
| `/api/goals/[id]`        | PATCH  | `requirePrincipal` | `goals/[id]/route.ts:24`        |
| `/api/goals/[id]/quotes` | DELETE | `requirePrincipal` | `goals/[id]/quotes/route.ts:43` |
| `/api/goals/[id]/quotes` | GET    | `requirePrincipal` | `goals/[id]/quotes/route.ts:26` |
| `/api/goals/[id]/quotes` | POST   | `requirePrincipal` | `goals/[id]/quotes/route.ts:33` |

### graph (1)

| Route        | Method | Guard              | Guard site          |
| ------------ | ------ | ------------------ | ------------------- |
| `/api/graph` | GET    | `requirePrincipal` | `graph/route.ts:41` |

### habits (12)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/habits`               | GET    | `requirePrincipal` | `habits/route.ts:9`                |
| `/api/habits`               | POST   | `requirePrincipal` | `habits/route.ts:29`               |
| `/api/habits/[id]`          | DELETE | `requirePrincipal` | `habits/[id]/route.ts:54`          |
| `/api/habits/[id]`          | PATCH  | `requirePrincipal` | `habits/[id]/route.ts:22`          |
| `/api/habits/[id]/entries`  | POST   | `requirePrincipal` | `habits/[id]/entries/route.ts:46`  |
| `/api/habits/[id]/insights` | GET    | `requirePrincipal` | `habits/[id]/insights/route.ts:24` |
| `/api/habits/[id]/plan`     | GET    | `requirePrincipal` | `habits/[id]/plan/route.ts:52`     |
| `/api/habits/[id]/plan`     | PUT    | `requirePrincipal` | `habits/[id]/plan/route.ts:67`     |
| `/api/habits/checkin`       | POST   | `requirePrincipal` | `habits/checkin/route.ts:24`       |
| `/api/habits/practice-off`  | POST   | `requirePrincipal` | `habits/practice-off/route.ts:15`  |
| `/api/habits/reminders`     | GET    | `requirePrincipal` | `habits/reminders/route.ts:30`     |
| `/api/habits/session-time`  | GET    | `requirePrincipal` | `habits/session-time/route.ts:16`  |

### highlights (5)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/highlights`        | GET    | `requirePrincipal` | `highlights/route.ts:13`        |
| `/api/highlights/bulk`   | POST   | `requirePrincipal` | `highlights/bulk/route.ts:41`   |
| `/api/highlights/cards`  | POST   | `requirePrincipal` | `highlights/cards/route.ts:32`  |
| `/api/highlights/export` | GET    | `requirePrincipal` | `highlights/export/route.ts:14` |
| `/api/highlights/search` | GET    | `requirePrincipal` | `highlights/search/route.ts:19` |

### home (2)

| Route            | Method | Guard                   | Guard site              |
| ---------------- | ------ | ----------------------- | ----------------------- |
| `/api/home/note` | DELETE | `requireWorkspaceOwner` | `home/note/route.ts:58` |
| `/api/home/note` | PUT    | `requireWorkspaceOwner` | `home/note/route.ts:37` |

### hud (5)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/hud/capture`      | DELETE | `requirePrincipal` | `hud/capture/route.ts:413`     |
| `/api/hud/capture`      | GET    | `requirePrincipal` | `hud/capture/route.ts:138`     |
| `/api/hud/capture`      | PATCH  | `requirePrincipal` | `hud/capture/route.ts:403`     |
| `/api/hud/capture`      | POST   | `requirePrincipal` | `hud/capture/route.ts:151`     |
| `/api/hud/quick-review` | GET    | `requirePrincipal` | `hud/quick-review/route.ts:10` |

### ideas (13)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/ideas`            | GET    | `requirePrincipal` | `ideas/route.ts:46`            |
| `/api/ideas`            | POST   | `requirePrincipal` | `ideas/route.ts:64`            |
| `/api/ideas/[id]`       | DELETE | `requirePrincipal` | `ideas/[id]/route.ts:40`       |
| `/api/ideas/[id]`       | GET    | `requirePrincipal` | `ideas/[id]/route.ts:20`       |
| `/api/ideas/[id]`       | PATCH  | `requirePrincipal` | `ideas/[id]/route.ts:29`       |
| `/api/ideas/brainwrite` | POST   | `requirePrincipal` | `ideas/brainwrite/route.ts:21` |
| `/api/ideas/council`    | POST   | `requirePrincipal` | `ideas/council/route.ts:17`    |
| `/api/ideas/evolve`     | POST   | `requirePrincipal` | `ideas/evolve/route.ts:22`     |
| `/api/ideas/links`      | DELETE | `requirePrincipal` | `ideas/links/route.ts:61`      |
| `/api/ideas/links`      | GET    | `requirePrincipal` | `ideas/links/route.ts:36`      |
| `/api/ideas/links`      | POST   | `requirePrincipal` | `ideas/links/route.ts:42`      |
| `/api/ideas/projects`   | GET    | `requirePrincipal` | `ideas/projects/route.ts:16`   |
| `/api/ideas/resurface`  | GET    | `requirePrincipal` | `ideas/resurface/route.ts:20`  |

### images (2)

| Route              | Method | Guard              | Guard site                |
| ------------------ | ------ | ------------------ | ------------------------- |
| `/api/images`      | POST   | `requirePrincipal` | `images/route.ts:16`      |
| `/api/images/[id]` | GET    | `requirePrincipal` | `images/[id]/route.ts:24` |

### implementation-intentions (2)

| Route                            | Method | Guard              | Guard site                              |
| -------------------------------- | ------ | ------------------ | --------------------------------------- |
| `/api/implementation-intentions` | GET    | `requirePrincipal` | `implementation-intentions/route.ts:51` |
| `/api/implementation-intentions` | POST   | `requirePrincipal` | `implementation-intentions/route.ts:66` |

### import (3)

| Route              | Method | Guard              | Guard site                |
| ------------------ | ------ | ------------------ | ------------------------- |
| `/api/import`      | POST   | `requirePrincipal` | `import/route.ts:136`     |
| `/api/import/undo` | GET    | `requirePrincipal` | `import/undo/route.ts:29` |
| `/api/import/undo` | POST   | `requirePrincipal` | `import/undo/route.ts:38` |

### ingest (1)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/ingest/multimodal` | POST   | `requirePrincipal` | `ingest/multimodal/route.ts:46` |

### ink (10)

| Route                                    | Method | Guard              | Guard site                                       |
| ---------------------------------------- | ------ | ------------------ | ------------------------------------------------ |
| `/api/ink/[ownerType]/[ownerId]/regions` | DELETE | `requirePrincipal` | `ink/[ownerType]/[ownerId]/regions/route.ts:136` |
| `/api/ink/[ownerType]/[ownerId]/regions` | GET    | `requirePrincipal` | `ink/[ownerType]/[ownerId]/regions/route.ts:82`  |
| `/api/ink/[ownerType]/[ownerId]/regions` | POST   | `requirePrincipal` | `ink/[ownerType]/[ownerId]/regions/route.ts:147` |
| `/api/ink/[ownerType]/[ownerId]/regions` | PUT    | `requirePrincipal` | `ink/[ownerType]/[ownerId]/regions/route.ts:116` |
| `/api/ink/[ownerType]/[ownerId]/strokes` | GET    | `requirePrincipal` | `ink/[ownerType]/[ownerId]/strokes/route.ts:59`  |
| `/api/ink/[ownerType]/[ownerId]/strokes` | POST   | `requirePrincipal` | `ink/[ownerType]/[ownerId]/strokes/route.ts:132` |
| `/api/ink/[ownerType]/[ownerId]/strokes` | PUT    | `requirePrincipal` | `ink/[ownerType]/[ownerId]/strokes/route.ts:87`  |
| `/api/ink/presets`                       | DELETE | `requirePrincipal` | `ink/presets/route.ts:46`                        |
| `/api/ink/presets`                       | GET    | `requirePrincipal` | `ink/presets/route.ts:23`                        |
| `/api/ink/presets`                       | PUT    | `requirePrincipal` | `ink/presets/route.ts:32`                        |

### insights (2)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/insights`          | GET    | `requirePrincipal` | `insights/route.ts:30`          |
| `/api/insights/untested` | GET    | `requirePrincipal` | `insights/untested/route.ts:22` |

### interference (2)

| Route               | Method | Guard              | Guard site                 |
| ------------------- | ------ | ------------------ | -------------------------- |
| `/api/interference` | GET    | `requirePrincipal` | `interference/route.ts:30` |
| `/api/interference` | POST   | `requirePrincipal` | `interference/route.ts:78` |

### journal (11)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/journal`             | DELETE | `requirePrincipal` | `journal/route.ts:85`             |
| `/api/journal`             | GET    | `requirePrincipal` | `journal/route.ts:15`             |
| `/api/journal`             | POST   | `requirePrincipal` | `journal/route.ts:38`             |
| `/api/journal/ai`          | GET    | `requirePrincipal` | `journal/ai/route.ts:20`          |
| `/api/journal/ai`          | POST   | `requirePrincipal` | `journal/ai/route.ts:96`          |
| `/api/journal/ai`          | PUT    | `requirePrincipal` | `journal/ai/route.ts:46`          |
| `/api/journal/privacy`     | GET    | `requirePrincipal` | `journal/privacy/route.ts:33`     |
| `/api/journal/privacy`     | POST   | `requirePrincipal` | `journal/privacy/route.ts:41`     |
| `/api/journal/reflections` | GET    | `requirePrincipal` | `journal/reflections/route.ts:31` |
| `/api/journal/reflections` | PUT    | `requirePrincipal` | `journal/reflections/route.ts:55` |
| `/api/journal/weekly`      | GET    | `requirePrincipal` | `journal/weekly/route.ts:17`      |

### knowledge-space (2)

| Route                  | Method | Guard              | Guard site                    |
| ---------------------- | ------ | ------------------ | ----------------------------- |
| `/api/knowledge-space` | GET    | `requirePrincipal` | `knowledge-space/route.ts:75` |
| `/api/knowledge-space` | POST   | `requirePrincipal` | `knowledge-space/route.ts:94` |

### layouts (2)

| Route          | Method | Guard              | Guard site            |
| -------------- | ------ | ------------------ | --------------------- |
| `/api/layouts` | GET    | `requirePrincipal` | `layouts/route.ts:31` |
| `/api/layouts` | POST   | `requirePrincipal` | `layouts/route.ts:84` |

### leagues (3)

| Route                 | Method | Guard              | Guard site                   |
| --------------------- | ------ | ------------------ | ---------------------------- |
| `/api/leagues`        | POST   | `requirePrincipal` | `leagues/route.ts:283`       |
| `/api/leagues/remote` | GET    | `requirePrincipal` | `leagues/remote/route.ts:74` |
| `/api/leagues/remote` | POST   | `requirePrincipal` | `leagues/remote/route.ts:92` |

### legal (1)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/legal/sub-processors` | GET    | `requirePrincipal` | `legal/sub-processors/route.ts:39` |

### link-index (1)

| Route                         | Method | Guard              | Guard site                            |
| ----------------------------- | ------ | ------------------ | ------------------------------------- |
| `/api/link-index/diagnostics` | POST   | `requirePrincipal` | `link-index/diagnostics/route.ts:156` |

### links (1)

| Route               | Method | Guard              | Guard site                 |
| ------------------- | ------ | ------------------ | -------------------------- |
| `/api/links/counts` | GET    | `requirePrincipal` | `links/counts/route.ts:13` |

### marketplace (12)

| Route                                   | Method | Guard              | Guard site                                     |
| --------------------------------------- | ------ | ------------------ | ---------------------------------------------- |
| `/api/marketplace`                      | GET    | `requirePrincipal` | `marketplace/route.ts:93`                      |
| `/api/marketplace`                      | POST   | `requirePrincipal` | `marketplace/route.ts:237`                     |
| `/api/marketplace/moderate`             | POST   | `requirePrincipal` | `marketplace/moderate/route.ts:32`             |
| `/api/marketplace/moderators`           | DELETE | `requirePrincipal` | `marketplace/moderators/route.ts:57`           |
| `/api/marketplace/moderators`           | GET    | `requirePrincipal` | `marketplace/moderators/route.ts:43`           |
| `/api/marketplace/moderators`           | POST   | `requirePrincipal` | `marketplace/moderators/route.ts:50`           |
| `/api/marketplace/reports`              | GET    | `requirePrincipal` | `marketplace/reports/route.ts:119`             |
| `/api/marketplace/reports`              | POST   | `requirePrincipal` | `marketplace/reports/route.ts:130`             |
| `/api/marketplace/sound-packs`          | GET    | `requirePrincipal` | `marketplace/sound-packs/route.ts:74`          |
| `/api/marketplace/sound-packs`          | POST   | `requirePrincipal` | `marketplace/sound-packs/route.ts:80`          |
| `/api/marketplace/sound-packs/updates`  | POST   | `requirePrincipal` | `marketplace/sound-packs/updates/route.ts:33`  |
| `/api/marketplace/sound-packs/withdraw` | POST   | `requirePrincipal` | `marketplace/sound-packs/withdraw/route.ts:16` |

### me (5)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/me`                  | PATCH  | `requirePrincipal` | `me/route.ts:26`                  |
| `/api/me/access`           | GET    | `requirePrincipal` | `me/access/route.ts:124`          |
| `/api/me/audit`            | GET    | `requirePrincipal` | `me/audit/route.ts:19`            |
| `/api/me/handle-available` | GET    | `requirePrincipal` | `me/handle-available/route.ts:20` |
| `/api/me/reads`            | GET    | `requirePrincipal` | `me/reads/route.ts:16`            |

### metrics (2)

| Route                 | Method | Guard              | Guard site                   |
| --------------------- | ------ | ------------------ | ---------------------------- |
| `/api/metrics/focus`  | GET    | `requirePrincipal` | `metrics/focus/route.ts:32`  |
| `/api/metrics/streak` | GET    | `requirePrincipal` | `metrics/streak/route.ts:42` |

### mindmaps (6)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/mindmaps`            | GET    | `requirePrincipal` | `mindmaps/route.ts:16`            |
| `/api/mindmaps`            | POST   | `requirePrincipal` | `mindmaps/route.ts:22`            |
| `/api/mindmaps/[id]`       | DELETE | `requirePrincipal` | `mindmaps/[id]/route.ts:41`       |
| `/api/mindmaps/[id]`       | GET    | `requirePrincipal` | `mindmaps/[id]/route.ts:16`       |
| `/api/mindmaps/[id]`       | PUT    | `requirePrincipal` | `mindmaps/[id]/route.ts:28`       |
| `/api/mindmaps/[id]/cards` | POST   | `requirePrincipal` | `mindmaps/[id]/cards/route.ts:22` |

### model-inquiry (2)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/model-inquiry` | GET    | `requirePrincipal` | `model-inquiry/route.ts:46` |
| `/api/model-inquiry` | POST   | `requirePrincipal` | `model-inquiry/route.ts:65` |

### nav (4)

| Route           | Method | Guard              | Guard site             |
| --------------- | ------ | ------------------ | ---------------------- |
| `/api/nav/pins` | DELETE | `requirePrincipal` | `nav/pins/route.ts:52` |
| `/api/nav/pins` | GET    | `requirePrincipal` | `nav/pins/route.ts:25` |
| `/api/nav/pins` | PATCH  | `requirePrincipal` | `nav/pins/route.ts:42` |
| `/api/nav/pins` | POST   | `requirePrincipal` | `nav/pins/route.ts:32` |

### nearby (18)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/nearby/conflicts`      | GET    | `requirePrincipal` | `nearby/conflicts/route.ts:40`      |
| `/api/nearby/conflicts`      | POST   | `requirePrincipal` | `nearby/conflicts/route.ts:51`      |
| `/api/nearby/discovery`      | GET    | `requirePrincipal` | `nearby/discovery/route.ts:28`      |
| `/api/nearby/discovery`      | POST   | `requirePrincipal` | `nearby/discovery/route.ts:33`      |
| `/api/nearby/events`         | GET    | `requirePrincipal` | `nearby/events/route.ts:22`         |
| `/api/nearby/events`         | POST   | `requirePrincipal` | `nearby/events/route.ts:85`         |
| `/api/nearby/history`        | GET    | `requirePrincipal` | `nearby/history/route.ts:19`        |
| `/api/nearby/history`        | POST   | `requirePrincipal` | `nearby/history/route.ts:42`        |
| `/api/nearby/history/search` | GET    | `requirePrincipal` | `nearby/history/search/route.ts:17` |
| `/api/nearby/pairing`        | GET    | `requirePrincipal` | `nearby/pairing/route.ts:60`        |
| `/api/nearby/pairing`        | POST   | `requirePrincipal` | `nearby/pairing/route.ts:68`        |
| `/api/nearby/peers`          | DELETE | `requirePrincipal` | `nearby/peers/route.ts:75`          |
| `/api/nearby/peers`          | GET    | `requirePrincipal` | `nearby/peers/route.ts:55`          |
| `/api/nearby/peers`          | PATCH  | `requirePrincipal` | `nearby/peers/route.ts:60`          |
| `/api/nearby/preview`        | GET    | `requirePrincipal` | `nearby/preview/route.ts:18`        |
| `/api/nearby/preview`        | POST   | `requirePrincipal` | `nearby/preview/route.ts:23`        |
| `/api/nearby/session`        | GET    | `requirePrincipal` | `nearby/session/route.ts:350`       |
| `/api/nearby/session`        | POST   | `requirePrincipal` | `nearby/session/route.ts:367`       |

### note-templates (2)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/note-templates/[id]` | GET    | `requirePrincipal` | `note-templates/[id]/route.ts:29` |
| `/api/note-templates/[id]` | POST   | `requirePrincipal` | `note-templates/[id]/route.ts:37` |

### notes (13)

| Route                             | Method | Guard              | Guard site                               |
| --------------------------------- | ------ | ------------------ | ---------------------------------------- |
| `/api/notes`                      | GET    | `requirePrincipal` | `notes/route.ts:20`                      |
| `/api/notes`                      | POST   | `requirePrincipal` | `notes/route.ts:33`                      |
| `/api/notes/[id]`                 | DELETE | `requirePrincipal` | `notes/[id]/route.ts:53`                 |
| `/api/notes/[id]`                 | GET    | `requirePrincipal` | `notes/[id]/route.ts:28`                 |
| `/api/notes/[id]`                 | PATCH  | `requirePrincipal` | `notes/[id]/route.ts:37`                 |
| `/api/notes/export`               | GET    | `requirePrincipal` | `notes/export/route.ts:60`               |
| `/api/notes/import`               | GET    | `requirePrincipal` | `notes/import/route.ts:326`              |
| `/api/notes/import`               | POST   | `requirePrincipal` | `notes/import/route.ts:291`              |
| `/api/notes/import/[id]`          | GET    | `requirePrincipal` | `notes/import/[id]/route.ts:13`          |
| `/api/notes/import/[id]/confirm`  | POST   | `requirePrincipal` | `notes/import/[id]/confirm/route.ts:31`  |
| `/api/notes/import/[id]/rollback` | POST   | `requirePrincipal` | `notes/import/[id]/rollback/route.ts:13` |
| `/api/notes/import/mappings`      | GET    | `requirePrincipal` | `notes/import/mappings/route.ts:22`      |
| `/api/notes/import/mappings`      | POST   | `requirePrincipal` | `notes/import/mappings/route.ts:37`      |

### notifications (17)

| Route                                | Method | Guard              | Guard site                                  |
| ------------------------------------ | ------ | ------------------ | ------------------------------------------- |
| `/api/notifications/digest`          | GET    | `requirePrincipal` | `notifications/digest/route.ts:34`          |
| `/api/notifications/digest`          | POST   | `requirePrincipal` | `notifications/digest/route.ts:42`          |
| `/api/notifications/digest/due`      | POST   | `requirePrincipal` | `notifications/digest/due/route.ts:19`      |
| `/api/notifications/digest/settings` | GET    | `requirePrincipal` | `notifications/digest/settings/route.ts:34` |
| `/api/notifications/digest/settings` | PUT    | `requirePrincipal` | `notifications/digest/settings/route.ts:41` |
| `/api/notifications/log`             | GET    | `requirePrincipal` | `notifications/log/route.ts:40`             |
| `/api/notifications/log`             | POST   | `requirePrincipal` | `notifications/log/route.ts:96`             |
| `/api/notifications/prefs`           | GET    | `requirePrincipal` | `notifications/prefs/route.ts:45`           |
| `/api/notifications/prefs`           | POST   | `requirePrincipal` | `notifications/prefs/route.ts:84`           |
| `/api/notifications/prefs`           | PUT    | `requirePrincipal` | `notifications/prefs/route.ts:67`           |
| `/api/notifications/routes`          | DELETE | `requirePrincipal` | `notifications/routes/route.ts:58`          |
| `/api/notifications/routes`          | GET    | `requirePrincipal` | `notifications/routes/route.ts:32`          |
| `/api/notifications/routes`          | PUT    | `requirePrincipal` | `notifications/routes/route.ts:46`          |
| `/api/notifications/snooze`          | DELETE | `requirePrincipal` | `notifications/snooze/route.ts:63`          |
| `/api/notifications/snooze`          | GET    | `requirePrincipal` | `notifications/snooze/route.ts:36`          |
| `/api/notifications/snooze`          | PATCH  | `requirePrincipal` | `notifications/snooze/route.ts:57`          |
| `/api/notifications/snooze`          | POST   | `requirePrincipal` | `notifications/snooze/route.ts:46`          |

### onboarding (7)

| Route                              | Method | Guard              | Guard site                                |
| ---------------------------------- | ------ | ------------------ | ----------------------------------------- |
| `/api/onboarding/detox`            | GET    | `requirePrincipal` | `onboarding/detox/route.ts:68`            |
| `/api/onboarding/detox`            | POST   | `requirePrincipal` | `onboarding/detox/route.ts:85`            |
| `/api/onboarding/placement`        | GET    | `requirePrincipal` | `onboarding/placement/route.ts:39`        |
| `/api/onboarding/placement`        | POST   | `requirePrincipal` | `onboarding/placement/route.ts:50`        |
| `/api/onboarding/placement/result` | GET    | `requirePrincipal` | `onboarding/placement/result/route.ts:17` |
| `/api/onboarding/tips`             | GET    | `requirePrincipal` | `onboarding/tips/route.ts:26`             |
| `/api/onboarding/tips`             | POST   | `requirePrincipal` | `onboarding/tips/route.ts:32`             |

### one-time (3)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/one-time`      | POST   | `requirePrincipal` | `one-time/route.ts:26`      |
| `/api/one-time/[id]` | DELETE | `requirePrincipal` | `one-time/[id]/route.ts:26` |
| `/api/one-time/[id]` | GET    | `requirePrincipal` | `one-time/[id]/route.ts:17` |

### online (21)

| Route                            | Method | Guard              | Guard site                              |
| -------------------------------- | ------ | ------------------ | --------------------------------------- |
| `/api/online/buddies`            | GET    | `requirePrincipal` | `online/buddies/route.ts:22`            |
| `/api/online/buddies`            | POST   | `requirePrincipal` | `online/buddies/route.ts:28`            |
| `/api/online/identity`           | GET    | `requirePrincipal` | `online/identity/route.ts:33`           |
| `/api/online/identity`           | POST   | `requirePrincipal` | `online/identity/route.ts:54`           |
| `/api/online/insights`           | GET    | `requirePrincipal` | `online/insights/route.ts:24`           |
| `/api/online/library`            | POST   | `requirePrincipal` | `online/library/route.ts:180`           |
| `/api/online/library/bundle`     | POST   | `requirePrincipal` | `online/library/bundle/route.ts:62`     |
| `/api/online/library/governance` | GET    | `requirePrincipal` | `online/library/governance/route.ts:54` |
| `/api/online/library/governance` | POST   | `requirePrincipal` | `online/library/governance/route.ts:62` |
| `/api/online/library/manage`     | GET    | `requirePrincipal` | `online/library/manage/route.ts:84`     |
| `/api/online/library/manage`     | POST   | `requirePrincipal` | `online/library/manage/route.ts:118`    |
| `/api/online/library/ratings`    | GET    | `requirePrincipal` | `online/library/ratings/route.ts:79`    |
| `/api/online/library/ratings`    | POST   | `requirePrincipal` | `online/library/ratings/route.ts:88`    |
| `/api/online/raids`              | POST   | `requirePrincipal` | `online/raids/route.ts:18`              |
| `/api/online/rooms`              | POST   | `requirePrincipal` | `online/rooms/route.ts:86`              |
| `/api/online/status`             | GET    | `requirePrincipal` | `online/status/route.ts:52`             |
| `/api/online/status`             | POST   | `requirePrincipal` | `online/status/route.ts:77`             |
| `/api/online/themes`             | GET    | `requirePrincipal` | `online/themes/route.ts:107`            |
| `/api/online/themes`             | POST   | `requirePrincipal` | `online/themes/route.ts:113`            |
| `/api/online/usage`              | GET    | `requirePrincipal` | `online/usage/route.ts:22`              |
| `/api/online/usage`              | POST   | `requirePrincipal` | `online/usage/route.ts:46`              |

### operator (8)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/operator/actions`      | GET    | `requirePrincipal` | `operator/actions/route.ts:78`      |
| `/api/operator/actions`      | POST   | `requirePrincipal` | `operator/actions/route.ts:94`      |
| `/api/operator/areas`        | GET    | `requirePrincipal` | `operator/areas/route.ts:50`        |
| `/api/operator/areas`        | POST   | `requirePrincipal` | `operator/areas/route.ts:103`       |
| `/api/operator/audit`        | GET    | `requirePrincipal` | `operator/audit/route.ts:22`        |
| `/api/operator/grants`       | GET    | `requirePrincipal` | `operator/grants/route.ts:75`       |
| `/api/operator/grants`       | POST   | `requirePrincipal` | `operator/grants/route.ts:94`       |
| `/api/operator/grants/reads` | POST   | `requirePrincipal` | `operator/grants/reads/route.ts:47` |

### pages (61)

| Route                                       | Method | Guard                   | Guard site                                         |
| ------------------------------------------- | ------ | ----------------------- | -------------------------------------------------- |
| `/api/pages/[id]/apply-template`            | POST   | `requirePrincipal`      | `pages/[id]/apply-template/route.ts:35`            |
| `/api/pages/[id]/archive`                   | POST   | `requirePrincipal`      | `pages/[id]/archive/route.ts:8`                    |
| `/api/pages/[id]/audit`                     | GET    | `requirePrincipal`      | `pages/[id]/audit/route.ts:22`                     |
| `/api/pages/[id]/copy`                      | POST   | `requirePrincipal`      | `pages/[id]/copy/route.ts:47`                      |
| `/api/pages/[id]/duplicate`                 | POST   | `requirePrincipal`      | `pages/[id]/duplicate/route.ts:34`                 |
| `/api/pages/[id]/freshness`                 | PUT    | `requirePrincipal`      | `pages/[id]/freshness/route.ts:17`                 |
| `/api/pages/[id]/grants`                    | DELETE | `requirePrincipal`      | `pages/[id]/grants/route.ts:210`                   |
| `/api/pages/[id]/grants`                    | GET    | `requirePrincipal`      | `pages/[id]/grants/route.ts:91`                    |
| `/api/pages/[id]/grants`                    | PATCH  | `requirePrincipal`      | `pages/[id]/grants/route.ts:156`                   |
| `/api/pages/[id]/grants`                    | POST   | `requirePrincipal`      | `pages/[id]/grants/route.ts:102`                   |
| `/api/pages/[id]/guests/[guestId]`          | DELETE | `requirePrincipal`      | `pages/[id]/guests/[guestId]/route.ts:13`          |
| `/api/pages/[id]/guests/[guestId]/resend`   | POST   | `requirePrincipal`      | `pages/[id]/guests/[guestId]/resend/route.ts:14`   |
| `/api/pages/[id]/history`                   | GET    | `requirePrincipal`      | `pages/[id]/history/route.ts:44`                   |
| `/api/pages/[id]/history/[version]`         | GET    | `requirePrincipal`      | `pages/[id]/history/[version]/route.ts:9`          |
| `/api/pages/[id]/history/[version]/export`  | GET    | `requirePrincipal`      | `pages/[id]/history/[version]/export/route.ts:12`  |
| `/api/pages/[id]/history/[version]/pin`     | DELETE | `requirePrincipal`      | `pages/[id]/history/[version]/pin/route.ts:22`     |
| `/api/pages/[id]/history/[version]/pin`     | POST   | `requirePrincipal`      | `pages/[id]/history/[version]/pin/route.ts:12`     |
| `/api/pages/[id]/history/[version]/restore` | POST   | `requirePrincipal`      | `pages/[id]/history/[version]/restore/route.ts:21` |
| `/api/pages/[id]/history/company`           | GET    | `requirePrincipal`      | `pages/[id]/history/company/route.ts:13`           |
| `/api/pages/[id]/history/diff`              | GET    | `requirePrincipal`      | `pages/[id]/history/diff/route.ts:19`              |
| `/api/pages/[id]/history/repair`            | POST   | `requirePrincipal`      | `pages/[id]/history/repair/route.ts:10`            |
| `/api/pages/[id]/link-access`               | GET    | `requirePrincipal`      | `pages/[id]/link-access/route.ts:34`               |
| `/api/pages/[id]/link-access`               | POST   | `requirePrincipal`      | `pages/[id]/link-access/route.ts:55`               |
| `/api/pages/[id]/link-access/revoke`        | POST   | `requirePrincipal`      | `pages/[id]/link-access/revoke/route.ts:18`        |
| `/api/pages/[id]/move`                      | POST   | `requirePrincipal`      | `pages/[id]/move/route.ts:7`                       |
| `/api/pages/[id]/peer-reviews`              | GET    | `requirePrincipal`      | `pages/[id]/peer-reviews/route.ts:168`             |
| `/api/pages/[id]/peer-reviews`              | POST   | `requirePrincipal`      | `pages/[id]/peer-reviews/route.ts:185`             |
| `/api/pages/[id]/permissions`               | GET    | `requirePrincipal`      | `pages/[id]/permissions/route.ts:38`               |
| `/api/pages/[id]/permissions`               | POST   | `requirePrincipal`      | `pages/[id]/permissions/route.ts:79`               |
| `/api/pages/[id]/preview`                   | GET    | `requirePrincipal`      | `pages/[id]/preview/route.ts:31`                   |
| `/api/pages/[id]/publish`                   | DELETE | `requirePrincipal`      | `pages/[id]/publish/route.ts:330`                  |
| `/api/pages/[id]/publish`                   | GET    | `requirePrincipal`      | `pages/[id]/publish/route.ts:148`                  |
| `/api/pages/[id]/publish`                   | PATCH  | `requirePrincipal`      | `pages/[id]/publish/route.ts:300`                  |
| `/api/pages/[id]/publish`                   | POST   | `requirePrincipal`      | `pages/[id]/publish/route.ts:195`                  |
| `/api/pages/[id]/related`                   | GET    | `requirePrincipal`      | `pages/[id]/related/route.ts:18`                   |
| `/api/pages/[id]/related/hidden`            | DELETE | `requirePrincipal`      | `pages/[id]/related/hidden/route.ts:40`            |
| `/api/pages/[id]/related/hidden`            | GET    | `requirePrincipal`      | `pages/[id]/related/hidden/route.ts:22`            |
| `/api/pages/[id]/related/hidden`            | POST   | `requirePrincipal`      | `pages/[id]/related/hidden/route.ts:31`            |
| `/api/pages/[id]/relations`                 | DELETE | `requirePrincipal`      | `pages/[id]/relations/route.ts:47`                 |
| `/api/pages/[id]/relations`                 | POST   | `requirePrincipal`      | `pages/[id]/relations/route.ts:29`                 |
| `/api/pages/[id]/renew`                     | POST   | `requirePrincipal`      | `pages/[id]/renew/route.ts:13`                     |
| `/api/pages/[id]/restore`                   | POST   | `requirePrincipal`      | `pages/[id]/restore/route.ts:6`                    |
| `/api/pages/[id]/reviews`                   | POST   | `requirePrincipal`      | `pages/[id]/reviews/route.ts:22`                   |
| `/api/pages/[id]/reviews/[reviewId]`        | DELETE | `requirePrincipal`      | `pages/[id]/reviews/[reviewId]/route.ts:53`        |
| `/api/pages/[id]/reviews/[reviewId]`        | POST   | `requirePrincipal`      | `pages/[id]/reviews/[reviewId]/route.ts:33`        |
| `/api/pages/[id]/slug`                      | GET    | `requirePrincipal`      | `pages/[id]/slug/route.ts:17`                      |
| `/api/pages/[id]/slug`                      | PUT    | `requirePrincipal`      | `pages/[id]/slug/route.ts:24`                      |
| `/api/pages/[id]/status`                    | PUT    | `requirePrincipal`      | `pages/[id]/status/route.ts:19`                    |
| `/api/pages/[id]/surgery`                   | POST   | `requirePrincipal`      | `pages/[id]/surgery/route.ts:165`                  |
| `/api/pages/[id]/verify`                    | DELETE | `requirePrincipal`      | `pages/[id]/verify/route.ts:34`                    |
| `/api/pages/[id]/verify`                    | POST   | `requirePrincipal`      | `pages/[id]/verify/route.ts:19`                    |
| `/api/pages/[id]/workflow`                  | GET    | `requirePrincipal`      | `pages/[id]/workflow/route.ts:14`                  |
| `/api/pages/graph/export`                   | GET    | `requirePrincipal`      | `pages/graph/export/route.ts:26`                   |
| `/api/pages/human-id`                       | PUT    | `requireWorkspaceOwner` | `pages/human-id/route.ts:72`                       |
| `/api/pages/new-settings`                   | GET    | `requirePrincipal`      | `pages/new-settings/route.ts:21`                   |
| `/api/pages/new-settings`                   | PUT    | `requirePrincipal`      | `pages/new-settings/route.ts:47`                   |
| `/api/pages/outdated`                       | GET    | `requirePrincipal`      | `pages/outdated/route.ts:12`                       |
| `/api/pages/reviews`                        | GET    | `requirePrincipal`      | `pages/reviews/route.ts:13`                        |
| `/api/pages/slugs`                          | GET    | `requirePrincipal`      | `pages/slugs/route.ts:15`                          |
| `/api/pages/statuses`                       | GET    | `requirePrincipal`      | `pages/statuses/route.ts:30`                       |
| `/api/pages/statuses`                       | PUT    | `requirePrincipal`      | `pages/statuses/route.ts:39`                       |

### palace (5)

| Route              | Method | Guard              | Guard site                |
| ------------------ | ------ | ------------------ | ------------------------- |
| `/api/palace`      | GET    | `requirePrincipal` | `palace/route.ts:17`      |
| `/api/palace`      | POST   | `requirePrincipal` | `palace/route.ts:23`      |
| `/api/palace/[id]` | DELETE | `requirePrincipal` | `palace/[id]/route.ts:53` |
| `/api/palace/[id]` | GET    | `requirePrincipal` | `palace/[id]/route.ts:34` |
| `/api/palace/[id]` | PATCH  | `requirePrincipal` | `palace/[id]/route.ts:43` |

### peer-instruction (2)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/peer-instruction` | GET    | `requirePrincipal` | `peer-instruction/route.ts:41` |
| `/api/peer-instruction` | POST   | `requirePrincipal` | `peer-instruction/route.ts:50` |

### physio (3)

| Route         | Method | Guard              | Guard site           |
| ------------- | ------ | ------------------ | -------------------- |
| `/api/physio` | DELETE | `requirePrincipal` | `physio/route.ts:81` |
| `/api/physio` | GET    | `requirePrincipal` | `physio/route.ts:16` |
| `/api/physio` | POST   | `requirePrincipal` | `physio/route.ts:70` |

### planner (16)

| Route                           | Method | Guard              | Guard site                             |
| ------------------------------- | ------ | ------------------ | -------------------------------------- |
| `/api/planner/blocks`           | GET    | `requirePrincipal` | `planner/blocks/route.ts:56`           |
| `/api/planner/blocks`           | POST   | `requirePrincipal` | `planner/blocks/route.ts:74`           |
| `/api/planner/blocks/[id]`      | GET    | `requirePrincipal` | `planner/blocks/[id]/route.ts:46`      |
| `/api/planner/blocks/[id]`      | PATCH  | `requirePrincipal` | `planner/blocks/[id]/route.ts:54`      |
| `/api/planner/busy`             | GET    | `requirePrincipal` | `planner/busy/route.ts:27`             |
| `/api/planner/day-store`        | GET    | `requirePrincipal` | `planner/day-store/route.ts:31`        |
| `/api/planner/day-store`        | PUT    | `requirePrincipal` | `planner/day-store/route.ts:44`        |
| `/api/planner/deadlines`        | POST   | `requirePrincipal` | `planner/deadlines/route.ts:46`        |
| `/api/planner/history`          | GET    | `requirePrincipal` | `planner/history/route.ts:21`          |
| `/api/planner/month`            | GET    | `requirePrincipal` | `planner/month/route.ts:21`            |
| `/api/planner/rebalance`        | POST   | `requirePrincipal` | `planner/rebalance/route.ts:58`        |
| `/api/planner/reminders`        | GET    | `requirePrincipal` | `planner/reminders/route.ts:33`        |
| `/api/planner/reminders`        | POST   | `requirePrincipal` | `planner/reminders/route.ts:33`        |
| `/api/planner/reschedule`       | POST   | `requirePrincipal` | `planner/reschedule/route.ts:117`      |
| `/api/planner/week-suggestions` | GET    | `requirePrincipal` | `planner/week-suggestions/route.ts:31` |
| `/api/planner/workload`         | GET    | `requirePrincipal` | `planner/workload/route.ts:33`         |

### plans (7)

| Route                          | Method | Guard              | Guard site                            |
| ------------------------------ | ------ | ------------------ | ------------------------------------- |
| `/api/plans/current`           | GET    | `requirePrincipal` | `plans/current/route.ts:15`           |
| `/api/plans/downgrade-preview` | GET    | `requirePrincipal` | `plans/downgrade-preview/route.ts:24` |
| `/api/plans/limits`            | GET    | `requirePrincipal` | `plans/limits/route.ts:21`            |
| `/api/plans/limits/history`    | GET    | `requirePrincipal` | `plans/limits/history/route.ts:15`    |
| `/api/plans/over-limit`        | GET    | `requirePrincipal` | `plans/over-limit/route.ts:25`        |
| `/api/plans/seats`             | GET    | `requirePrincipal` | `plans/seats/route.ts:18`             |
| `/api/plans/trial`             | POST   | `requirePrincipal` | `plans/trial/route.ts:26`             |

### platform (10)

| Route                          | Method | Guard              | Guard site                            |
| ------------------------------ | ------ | ------------------ | ------------------------------------- |
| `/api/platform/capabilities`   | GET    | `requirePrincipal` | `platform/capabilities/route.ts:103`  |
| `/api/platform/capabilities`   | POST   | `requirePrincipal` | `platform/capabilities/route.ts:159`  |
| `/api/platform/deliveries`     | GET    | `requirePrincipal` | `platform/deliveries/route.ts:20`     |
| `/api/platform/digest`         | GET    | `requirePrincipal` | `platform/digest/route.ts:31`         |
| `/api/platform/digest`         | POST   | `requirePrincipal` | `platform/digest/route.ts:39`         |
| `/api/platform/intake`         | GET    | `requirePrincipal` | `platform/intake/route.ts:55`         |
| `/api/platform/intake`         | POST   | `requirePrincipal` | `platform/intake/route.ts:86`         |
| `/api/platform/runtime`        | GET    | `requirePrincipal` | `platform/runtime/route.ts:49`        |
| `/api/platform/runtime`        | POST   | `requirePrincipal` | `platform/runtime/route.ts:136`       |
| `/api/platform/server-surface` | GET    | `requirePrincipal` | `platform/server-surface/route.ts:16` |

### plugins (1)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/plugins/contributions` | GET    | `requirePrincipal` | `plugins/contributions/route.ts:13` |

### practice (2)

| Route                                 | Method | Guard              | Guard site                                   |
| ------------------------------------- | ------ | ------------------ | -------------------------------------------- |
| `/api/practice/successive-relearning` | GET    | `requirePrincipal` | `practice/successive-relearning/route.ts:37` |
| `/api/practice/successive-relearning` | POST   | `requirePrincipal` | `practice/successive-relearning/route.ts:79` |

### practice-studio (2)

| Route                           | Method | Guard              | Guard site                              |
| ------------------------------- | ------ | ------------------ | --------------------------------------- |
| `/api/practice-studio/sessions` | GET    | `requirePrincipal` | `practice-studio/sessions/route.ts:99`  |
| `/api/practice-studio/sessions` | POST   | `requirePrincipal` | `practice-studio/sessions/route.ts:114` |

### productive-failure (2)

| Route                     | Method | Guard              | Guard site                       |
| ------------------------- | ------ | ------------------ | -------------------------------- |
| `/api/productive-failure` | GET    | `requirePrincipal` | `productive-failure/route.ts:62` |
| `/api/productive-failure` | POST   | `requirePrincipal` | `productive-failure/route.ts:71` |

### prototype-exemplar (2)

| Route                     | Method | Guard              | Guard site                        |
| ------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/prototype-exemplar` | GET    | `requirePrincipal` | `prototype-exemplar/route.ts:105` |
| `/api/prototype-exemplar` | POST   | `requirePrincipal` | `prototype-exemplar/route.ts:132` |

### push (3)

| Route       | Method | Guard              | Guard site         |
| ----------- | ------ | ------------------ | ------------------ |
| `/api/push` | DELETE | `requirePrincipal` | `push/route.ts:40` |
| `/api/push` | GET    | `requirePrincipal` | `push/route.ts:15` |
| `/api/push` | POST   | `requirePrincipal` | `push/route.ts:33` |

### quests (2)

| Route         | Method | Guard              | Guard site           |
| ------------- | ------ | ------------------ | -------------------- |
| `/api/quests` | GET    | `requirePrincipal` | `quests/route.ts:10` |
| `/api/quests` | POST   | `requirePrincipal` | `quests/route.ts:30` |

### quotes (6)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/quotes`           | GET    | `requirePrincipal` | `quotes/route.ts:55`           |
| `/api/quotes`           | PATCH  | `requirePrincipal` | `quotes/route.ts:111`          |
| `/api/quotes`           | POST   | `requirePrincipal` | `quotes/route.ts:92`           |
| `/api/quotes/[id]`      | DELETE | `requirePrincipal` | `quotes/[id]/route.ts:88`      |
| `/api/quotes/[id]`      | PUT    | `requirePrincipal` | `quotes/[id]/route.ts:55`      |
| `/api/quotes/milestone` | GET    | `requirePrincipal` | `quotes/milestone/route.ts:21` |

### raids (4)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/raids`            | POST   | `requirePrincipal` | `raids/route.ts:22`            |
| `/api/raids/[id]/end`   | POST   | `requirePrincipal` | `raids/[id]/end/route.ts:22`   |
| `/api/raids/[id]/join`  | POST   | `requirePrincipal` | `raids/[id]/join/route.ts:17`  |
| `/api/raids/[id]/leave` | POST   | `requirePrincipal` | `raids/[id]/leave/route.ts:13` |

### reader (19)

| Route                                           | Method | Guard              | Guard site                                             |
| ----------------------------------------------- | ------ | ------------------ | ------------------------------------------------------ |
| `/api/reader/documents/[id]/bookmarks`          | DELETE | `requirePrincipal` | `reader/documents/[id]/bookmarks/route.ts:67`          |
| `/api/reader/documents/[id]/bookmarks`          | GET    | `requirePrincipal` | `reader/documents/[id]/bookmarks/route.ts:38`          |
| `/api/reader/documents/[id]/bookmarks`          | POST   | `requirePrincipal` | `reader/documents/[id]/bookmarks/route.ts:47`          |
| `/api/reader/documents/[id]/export`             | GET    | `requirePrincipal` | `reader/documents/[id]/export/route.ts:50`             |
| `/api/reader/documents/[id]/outline`            | GET    | `requirePrincipal` | `reader/documents/[id]/outline/route.ts:52`            |
| `/api/reader/documents/[id]/outline`            | PUT    | `requirePrincipal` | `reader/documents/[id]/outline/route.ts:61`            |
| `/api/reader/documents/[id]/pages`              | GET    | `requirePrincipal` | `reader/documents/[id]/pages/route.ts:50`              |
| `/api/reader/documents/[id]/pages`              | PUT    | `requirePrincipal` | `reader/documents/[id]/pages/route.ts:59`              |
| `/api/reader/documents/[id]/pages/[page]/order` | GET    | `requirePrincipal` | `reader/documents/[id]/pages/[page]/order/route.ts:43` |
| `/api/reader/documents/[id]/pages/[page]/order` | PUT    | `requirePrincipal` | `reader/documents/[id]/pages/[page]/order/route.ts:52` |
| `/api/reader/documents/[id]/position`           | GET    | `requirePrincipal` | `reader/documents/[id]/position/route.ts:35`           |
| `/api/reader/documents/[id]/position`           | PUT    | `requirePrincipal` | `reader/documents/[id]/position/route.ts:42`           |
| `/api/reader/documents/[id]/search`             | GET    | `requirePrincipal` | `reader/documents/[id]/search/route.ts:22`             |
| `/api/reader/documents/[id]/text-layers`        | POST   | `requirePrincipal` | `reader/documents/[id]/text-layers/route.ts:75`        |
| `/api/reader/documents/[id]/text-layers`        | PUT    | `requirePrincipal` | `reader/documents/[id]/text-layers/route.ts:63`        |
| `/api/reader/highlights`                        | DELETE | `requirePrincipal` | `reader/highlights/route.ts:102`                       |
| `/api/reader/highlights`                        | GET    | `requirePrincipal` | `reader/highlights/route.ts:48`                        |
| `/api/reader/highlights`                        | PATCH  | `requirePrincipal` | `reader/highlights/route.ts:91`                        |
| `/api/reader/highlights`                        | POST   | `requirePrincipal` | `reader/highlights/route.ts:60`                        |

### readiness (1)

| Route            | Method | Guard              | Guard site              |
| ---------------- | ------ | ------------------ | ----------------------- |
| `/api/readiness` | GET    | `requirePrincipal` | `readiness/route.ts:51` |

### reading (26)

| Route                              | Method | Guard              | Guard site                        |
| ---------------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/reading`                     | DELETE | `requirePrincipal` | `reading/route.ts:203`            |
| `/api/reading`                     | GET    | `requirePrincipal` | `reading/route.ts:42`             |
| `/api/reading`                     | POST   | `requirePrincipal` | `reading/route.ts:62`             |
| `/api/reading/[id]`                | DELETE | `requirePrincipal` | `reading/[id]/route.ts:54`        |
| `/api/reading/[id]`                | GET    | `requirePrincipal` | `reading/[id]/route.ts:34`        |
| `/api/reading/[id]`                | PATCH  | `requirePrincipal` | `reading/[id]/route.ts:43`        |
| `/api/reading/[id]/book`           | GET    | `requirePrincipal` | `reading/book/route.ts:71`        |
| `/api/reading/[id]/book`           | PATCH  | `requirePrincipal` | `reading/book/route.ts:131`       |
| `/api/reading/[id]/page/[ordinal]` | GET    | `requirePrincipal` | `reading/page/route.ts:36`        |
| `/api/reading/[id]/position`       | PUT    | `requirePrincipal` | `reading/position/route.ts:28`    |
| `/api/reading/[id]/search`         | GET    | `requirePrincipal` | `reading/search/route.ts:26`      |
| `/api/reading/exposure`            | GET    | `requirePrincipal` | `reading/exposure/route.ts:62`    |
| `/api/reading/exposure`            | POST   | `requirePrincipal` | `reading/exposure/route.ts:91`    |
| `/api/reading/highlights`          | DELETE | `requirePrincipal` | `reading/highlights/route.ts:234` |
| `/api/reading/highlights`          | GET    | `requirePrincipal` | `reading/highlights/route.ts:118` |
| `/api/reading/highlights`          | PATCH  | `requirePrincipal` | `reading/highlights/route.ts:204` |
| `/api/reading/highlights`          | POST   | `requirePrincipal` | `reading/highlights/route.ts:144` |
| `/api/reading/ingest`              | POST   | `requirePrincipal` | `reading/ingest/route.ts:105`     |
| `/api/reading/prefs`               | GET    | `requirePrincipal` | `reading/prefs/route.ts:21`       |
| `/api/reading/prefs`               | PUT    | `requirePrincipal` | `reading/prefs/route.ts:26`       |
| `/api/reading/sq3r`                | GET    | `requirePrincipal` | `reading/sq3r/route.ts:37`        |
| `/api/reading/sq3r`                | POST   | `requirePrincipal` | `reading/sq3r/route.ts:64`        |
| `/api/reading/sq3r`                | PUT    | `requirePrincipal` | `reading/sq3r/route.ts:50`        |
| `/api/reading/trash`               | DELETE | `requirePrincipal` | `reading/trash/route.ts:37`       |
| `/api/reading/trash`               | GET    | `requirePrincipal` | `reading/trash/route.ts:19`       |
| `/api/reading/trash`               | POST   | `requirePrincipal` | `reading/trash/route.ts:25`       |

### reciprocal-teaching (2)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/reciprocal-teaching` | GET    | `requirePrincipal` | `reciprocal-teaching/route.ts:41` |
| `/api/reciprocal-teaching` | POST   | `requirePrincipal` | `reciprocal-teaching/route.ts:49` |

### recovery (1)

| Route                     | Method | Guard              | Guard site                       |
| ------------------------- | ------ | ------------------ | -------------------------------- |
| `/api/recovery/deletions` | GET    | `requirePrincipal` | `recovery/deletions/route.ts:13` |

### reminders (7)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/reminders/catchup` | GET    | `requirePrincipal` | `reminders/catchup/route.ts:42` |
| `/api/reminders/catchup` | POST   | `requirePrincipal` | `reminders/catchup/route.ts:48` |
| `/api/reminders/click`   | POST   | `requirePrincipal` | `reminders/click/route.ts:16`   |
| `/api/reminders/log`     | GET    | `requirePrincipal` | `reminders/log/route.ts:19`     |
| `/api/reminders/log`     | POST   | `requirePrincipal` | `reminders/log/route.ts:30`     |
| `/api/reminders/plan`    | GET    | `requirePrincipal` | `reminders/plan/route.ts:11`    |
| `/api/reminders/plan`    | POST   | `requirePrincipal` | `reminders/plan/route.ts:34`    |

### reports (1)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/reports/[id]/dismiss` | POST   | `requirePrincipal` | `reports/[id]/dismiss/route.ts:27` |

### representations (1)

| Route                                   | Method | Guard              | Guard site                                     |
| --------------------------------------- | ------ | ------------------ | ---------------------------------------------- |
| `/api/representations/translation-deck` | POST   | `requirePrincipal` | `representations/translation-deck/route.ts:29` |

### retention-planner (2)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/retention-planner` | GET    | `requirePrincipal` | `retention-planner/route.ts:64` |
| `/api/retention-planner` | POST   | `requirePrincipal` | `retention-planner/route.ts:45` |

### retrieval-forgetting (2)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/retrieval-forgetting` | GET    | `requirePrincipal` | `retrieval-forgetting/route.ts:28` |
| `/api/retrieval-forgetting` | POST   | `requirePrincipal` | `retrieval-forgetting/route.ts:74` |

### review (10)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/review`                | GET    | `requirePrincipal` | `review/route.ts:102`               |
| `/api/review`                | POST   | `requirePrincipal` | `review/route.ts:436`               |
| `/api/review/ahead`          | GET    | `requirePrincipal` | `review/ahead/route.ts:17`          |
| `/api/review/attempt-image`  | GET    | `requirePrincipal` | `review/attempt-image/route.ts:26`  |
| `/api/review/attempt-image`  | POST   | `requirePrincipal` | `review/attempt-image/route.ts:36`  |
| `/api/review/heatmap`        | GET    | `requirePrincipal` | `review/heatmap/route.ts:35`        |
| `/api/review/practice`       | GET    | `requirePrincipal` | `review/practice/route.ts:28`       |
| `/api/review/search-session` | POST   | `requirePrincipal` | `review/search-session/route.ts:44` |
| `/api/review/stats`          | GET    | `requirePrincipal` | `review/stats/route.ts:16`          |
| `/api/review/undo`           | POST   | `requirePrincipal` | `review/undo/route.ts:42`           |

### reviews (4)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/reviews`       | GET    | `requirePrincipal` | `reviews/route.ts:22`       |
| `/api/reviews`       | POST   | `requirePrincipal` | `reviews/route.ts:45`       |
| `/api/reviews/[id]`  | PATCH  | `requirePrincipal` | `reviews/[id]/route.ts:21`  |
| `/api/reviews/rules` | POST   | `requirePrincipal` | `reviews/rules/route.ts:45` |

### saved-searches (4)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/saved-searches`        | GET    | `requirePrincipal` | `saved-searches/route.ts:30`        |
| `/api/saved-searches`        | POST   | `requirePrincipal` | `saved-searches/route.ts:42`        |
| `/api/saved-searches/[name]` | DELETE | `requirePrincipal` | `saved-searches/[name]/route.ts:43` |
| `/api/saved-searches/[name]` | PATCH  | `requirePrincipal` | `saved-searches/[name]/route.ts:31` |

### scaffolding (2)

| Route              | Method | Guard              | Guard site                 |
| ------------------ | ------ | ------------------ | -------------------------- |
| `/api/scaffolding` | GET    | `requirePrincipal` | `scaffolding/route.ts:217` |
| `/api/scaffolding` | POST   | `requirePrincipal` | `scaffolding/route.ts:225` |

### scenes (10)

| Route               | Method | Guard              | Guard site                 |
| ------------------- | ------ | ------------------ | -------------------------- |
| `/api/scenes`       | DELETE | `requirePrincipal` | `scenes/route.ts:37`       |
| `/api/scenes`       | GET    | `requirePrincipal` | `scenes/route.ts:14`       |
| `/api/scenes`       | POST   | `requirePrincipal` | `scenes/route.ts:28`       |
| `/api/scenes/[id]`  | PATCH  | `requirePrincipal` | `scenes/[id]/route.ts:22`  |
| `/api/scenes/order` | GET    | `requirePrincipal` | `scenes/order/route.ts:26` |
| `/api/scenes/order` | POST   | `requirePrincipal` | `scenes/order/route.ts:45` |
| `/api/scenes/order` | PUT    | `requirePrincipal` | `scenes/order/route.ts:53` |
| `/api/scenes/slots` | GET    | `requirePrincipal` | `scenes/slots/route.ts:45` |
| `/api/scenes/slots` | PATCH  | `requirePrincipal` | `scenes/slots/route.ts:89` |
| `/api/scenes/slots` | PUT    | `requirePrincipal` | `scenes/slots/route.ts:70` |

### schedule (1)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/schedule/next-session` | GET    | `requirePrincipal` | `schedule/next-session/route.ts:34` |

### search (14)

| Route                     | Method | Guard              | Guard site                       |
| ------------------------- | ------ | ------------------ | -------------------------------- |
| `/api/search`             | GET    | `requirePrincipal` | `search/route.ts:55`             |
| `/api/search/export`      | POST   | `requirePrincipal` | `search/export/route.ts:65`      |
| `/api/search/index`       | GET    | `requirePrincipal` | `search/index/route.ts:56`       |
| `/api/search/index`       | POST   | `requirePrincipal` | `search/index/route.ts:70`       |
| `/api/search/ink`         | GET    | `requirePrincipal` | `search/ink/route.ts:36`         |
| `/api/search/ink`         | POST   | `requirePrincipal` | `search/ink/route.ts:54`         |
| `/api/search/ink`         | PUT    | `requirePrincipal` | `search/ink/route.ts:48`         |
| `/api/search/library`     | GET    | `requirePrincipal` | `search/library/route.ts:56`     |
| `/api/search/nl`          | POST   | `requirePrincipal` | `search/nl/route.ts:53`          |
| `/api/search/result-link` | GET    | `requirePrincipal` | `search/result-link/route.ts:50` |
| `/api/search/saved`       | DELETE | `requirePrincipal` | `search/saved/route.ts:75`       |
| `/api/search/saved`       | GET    | `requirePrincipal` | `search/saved/route.ts:50`       |
| `/api/search/saved`       | POST   | `requirePrincipal` | `search/saved/route.ts:61`       |
| `/api/search/shared`      | GET    | `requirePrincipal` | `search/shared/route.ts:46`      |

### security (3)

| Route                            | Method | Guard              | Guard site                              |
| -------------------------------- | ------ | ------------------ | --------------------------------------- |
| `/api/security/quarantine`       | GET    | `requirePrincipal` | `security/quarantine/route.ts:22`       |
| `/api/security/quarantine`       | POST   | `requirePrincipal` | `security/quarantine/route.ts:31`       |
| `/api/security/quarantine/queue` | POST   | `requirePrincipal` | `security/quarantine/queue/route.ts:18` |

### selections (5)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/selections`          | GET    | `requirePrincipal` | `selections/route.ts:20`          |
| `/api/selections`          | POST   | `requirePrincipal` | `selections/route.ts:29`          |
| `/api/selections/[id]`     | DELETE | `requirePrincipal` | `selections/[id]/route.ts:41`     |
| `/api/selections/[id]`     | PATCH  | `requirePrincipal` | `selections/[id]/route.ts:29`     |
| `/api/selections/[id]/run` | POST   | `requirePrincipal` | `selections/[id]/run/route.ts:18` |

### session-notes (4)

| Route                     | Method | Guard              | Guard site                       |
| ------------------------- | ------ | ------------------ | -------------------------------- |
| `/api/session-notes`      | GET    | `requirePrincipal` | `session-notes/route.ts:33`      |
| `/api/session-notes`      | POST   | `requirePrincipal` | `session-notes/route.ts:45`      |
| `/api/session-notes/[id]` | DELETE | `requirePrincipal` | `session-notes/[id]/route.ts:52` |
| `/api/session-notes/[id]` | PATCH  | `requirePrincipal` | `session-notes/[id]/route.ts:37` |

### sessions (6)

| Route                  | Method | Guard              | Guard site                    |
| ---------------------- | ------ | ------------------ | ----------------------------- |
| `/api/sessions`        | DELETE | `requirePrincipal` | `sessions/route.ts:156`       |
| `/api/sessions`        | GET    | `requirePrincipal` | `sessions/route.ts:31`        |
| `/api/sessions`        | POST   | `requirePrincipal` | `sessions/route.ts:113`       |
| `/api/sessions/[id]`   | DELETE | `requirePrincipal` | `sessions/[id]/route.ts:46`   |
| `/api/sessions/[id]`   | PATCH  | `requirePrincipal` | `sessions/[id]/route.ts:32`   |
| `/api/sessions/custom` | POST   | `requirePrincipal` | `sessions/custom/route.ts:31` |

### settings (12)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/settings`              | GET    | `requirePrincipal` | `settings/route.ts:119`             |
| `/api/settings`              | POST   | `requirePrincipal` | `settings/route.ts:195`             |
| `/api/settings`              | PUT    | `requirePrincipal` | `settings/route.ts:135`             |
| `/api/settings/at-rest`      | GET    | `requirePrincipal` | `settings/at-rest/route.ts:70`      |
| `/api/settings/at-rest`      | POST   | `requirePrincipal` | `settings/at-rest/route.ts:75`      |
| `/api/settings/capacity`     | GET    | `requirePrincipal` | `settings/capacity/route.ts:45`     |
| `/api/settings/capacity`     | PUT    | `requirePrincipal` | `settings/capacity/route.ts:52`     |
| `/api/settings/history`      | GET    | `requirePrincipal` | `settings/history/route.ts:48`      |
| `/api/settings/history`      | PUT    | `requirePrincipal` | `settings/history/route.ts:58`      |
| `/api/settings/storage-size` | GET    | `requirePrincipal` | `settings/storage-size/route.ts:65` |
| `/api/settings/sync`         | GET    | `requirePrincipal` | `settings/sync/route.ts:42`         |
| `/api/settings/sync`         | POST   | `requirePrincipal` | `settings/sync/route.ts:56`         |

### share (10)

| Route                           | Method | Guard              | Guard site                             |
| ------------------------------- | ------ | ------------------ | -------------------------------------- |
| `/api/share/export`             | POST   | `requirePrincipal` | `share/export/route.ts:19`             |
| `/api/share/import`             | POST   | `requirePrincipal` | `share/import/route.ts:39`             |
| `/api/share/plan`               | GET    | `requirePrincipal` | `share/plan/route.ts:38`               |
| `/api/share/plan`               | POST   | `requirePrincipal` | `share/plan/route.ts:49`               |
| `/api/share/plan/copy`          | GET    | `requirePrincipal` | `share/plan/copy/route.ts:48`          |
| `/api/share/plan/copy`          | POST   | `requirePrincipal` | `share/plan/copy/route.ts:24`          |
| `/api/share/plan/invite`        | DELETE | `requirePrincipal` | `share/plan/invite/route.ts:47`        |
| `/api/share/plan/invite`        | POST   | `requirePrincipal` | `share/plan/invite/route.ts:23`        |
| `/api/share/plan/invite/accept` | POST   | `requirePrincipal` | `share/plan/invite/accept/route.ts:16` |
| `/api/share/plan/withdraw`      | POST   | `requirePrincipal` | `share/plan/withdraw/route.ts:16`      |

### share-channels (1)

| Route                 | Method | Guard              | Guard site                    |
| --------------------- | ------ | ------------------ | ----------------------------- |
| `/api/share-channels` | POST   | `requirePrincipal` | `share-channels/route.ts:335` |

### sites (27)

| Route                                    | Method | Guard              | Guard site                                      |
| ---------------------------------------- | ------ | ------------------ | ----------------------------------------------- |
| `/api/sites`                             | GET    | `requirePrincipal` | `sites/route.ts:24`                             |
| `/api/sites`                             | POST   | `requirePrincipal` | `sites/route.ts:32`                             |
| `/api/sites/[id]`                        | DELETE | `requirePrincipal` | `sites/[id]/route.ts:86`                        |
| `/api/sites/[id]`                        | GET    | `requirePrincipal` | `sites/[id]/route.ts:30`                        |
| `/api/sites/[id]`                        | PATCH  | `requirePrincipal` | `sites/[id]/route.ts:60`                        |
| `/api/sites/[id]/assets`                 | GET    | `requirePrincipal` | `sites/[id]/assets/route.ts:22`                 |
| `/api/sites/[id]/assets`                 | POST   | `requirePrincipal` | `sites/[id]/assets/route.ts:31`                 |
| `/api/sites/[id]/assets/[assetId]`       | DELETE | `requirePrincipal` | `sites/[id]/assets/[assetId]/route.ts:11`       |
| `/api/sites/[id]/databases/[databaseId]` | DELETE | `requirePrincipal` | `sites/[id]/databases/[databaseId]/route.ts:53` |
| `/api/sites/[id]/databases/[databaseId]` | PATCH  | `requirePrincipal` | `sites/[id]/databases/[databaseId]/route.ts:28` |
| `/api/sites/[id]/languages`              | GET    | `requirePrincipal` | `sites/[id]/languages/route.ts:42`              |
| `/api/sites/[id]/languages`              | PATCH  | `requirePrincipal` | `sites/[id]/languages/route.ts:51`              |
| `/api/sites/[id]/mode`                   | PATCH  | `requirePrincipal` | `sites/[id]/mode/route.ts:24`                   |
| `/api/sites/[id]/nav`                    | GET    | `requirePrincipal` | `sites/[id]/nav/route.ts:33`                    |
| `/api/sites/[id]/nav`                    | PATCH  | `requirePrincipal` | `sites/[id]/nav/route.ts:49`                    |
| `/api/sites/[id]/not-found`              | GET    | `requirePrincipal` | `sites/[id]/not-found/route.ts:14`              |
| `/api/sites/[id]/not-found`              | PATCH  | `requirePrincipal` | `sites/[id]/not-found/route.ts:23`              |
| `/api/sites/[id]/pages`                  | POST   | `requirePrincipal` | `sites/[id]/pages/route.ts:26`                  |
| `/api/sites/[id]/pages/[pageId]/verify`  | PATCH  | `requirePrincipal` | `sites/[id]/pages/[pageId]/verify/route.ts:52`  |
| `/api/sites/[id]/pages/[pageId]/verify`  | POST   | `requirePrincipal` | `sites/[id]/pages/[pageId]/verify/route.ts:14`  |
| `/api/sites/[id]/publish`                | POST   | `requirePrincipal` | `sites/[id]/publish/route.ts:20`                |
| `/api/sites/[id]/redirects`              | DELETE | `requirePrincipal` | `sites/[id]/redirects/route.ts:57`              |
| `/api/sites/[id]/redirects`              | GET    | `requirePrincipal` | `sites/[id]/redirects/route.ts:24`              |
| `/api/sites/[id]/redirects`              | POST   | `requirePrincipal` | `sites/[id]/redirects/route.ts:33`              |
| `/api/sites/[id]/rotate`                 | POST   | `requirePrincipal` | `sites/[id]/rotate/route.ts:14`                 |
| `/api/sites/[id]/search`                 | GET    | `requirePrincipal` | `sites/[id]/search/route.ts:21`                 |
| `/api/sites/[id]/unpublish`              | POST   | `requirePrincipal` | `sites/[id]/unpublish/route.ts:14`              |

### skill-graph (2)

| Route              | Method | Guard              | Guard site                 |
| ------------------ | ------ | ------------------ | -------------------------- |
| `/api/skill-graph` | GET    | `requirePrincipal` | `skill-graph/route.ts:117` |
| `/api/skill-graph` | POST   | `requirePrincipal` | `skill-graph/route.ts:126` |

### skills (2)

| Route         | Method | Guard              | Guard site           |
| ------------- | ------ | ------------------ | -------------------- |
| `/api/skills` | GET    | `requirePrincipal` | `skills/route.ts:32` |
| `/api/skills` | POST   | `requirePrincipal` | `skills/route.ts:42` |

### snapshots (2)

| Route            | Method | Guard              | Guard site              |
| ---------------- | ------ | ------------------ | ----------------------- |
| `/api/snapshots` | GET    | `requirePrincipal` | `snapshots/route.ts:51` |
| `/api/snapshots` | POST   | `requirePrincipal` | `snapshots/route.ts:51` |

### social (56)

| Route                           | Method | Guard              | Guard site                             |
| ------------------------------- | ------ | ------------------ | -------------------------------------- |
| `/api/social/buddies`           | GET    | `callerAlias`      | `social/buddies/route.ts:61`           |
| `/api/social/buddies`           | POST   | `bindCaller`       | `social/buddies/route.ts:71`           |
| `/api/social/community-items`   | GET    | `callerAlias`      | `social/community-items/route.ts:131`  |
| `/api/social/community-items`   | POST   | `bindCaller`       | `social/community-items/route.ts:149`  |
| `/api/social/copyright`         | GET    | `callerAlias`      | `social/copyright/route.ts:76`         |
| `/api/social/copyright`         | POST   | `bindCaller`       | `social/copyright/route.ts:89`         |
| `/api/social/duels`             | GET    | `requirePrincipal` | `social/duels/route.ts:22`             |
| `/api/social/duels`             | POST   | `requirePrincipal` | `social/duels/route.ts:34`             |
| `/api/social/enforcement`       | GET    | `callerAlias`      | `social/enforcement/route.ts:79`       |
| `/api/social/enforcement`       | POST   | `bindCaller`       | `social/enforcement/route.ts:95`       |
| `/api/social/group-messages`    | GET    | `callerAlias`      | `social/group-messages/route.ts:60`    |
| `/api/social/group-messages`    | POST   | `bindCaller`       | `social/group-messages/route.ts:78`    |
| `/api/social/guild-invites`     | GET    | `callerAlias`      | `social/guild-invites/route.ts:65`     |
| `/api/social/guild-invites`     | POST   | `bindCaller`       | `social/guild-invites/route.ts:76`     |
| `/api/social/guild-leaving`     | GET    | `callerAlias`      | `social/guild-leaving/route.ts:31`     |
| `/api/social/guild-leaving`     | POST   | `bindCaller`       | `social/guild-leaving/route.ts:42`     |
| `/api/social/guild-reports`     | GET    | `callerAlias`      | `social/guild-reports/route.ts:60`     |
| `/api/social/guild-reports`     | POST   | `bindCaller`       | `social/guild-reports/route.ts:75`     |
| `/api/social/guild-requests`    | GET    | `callerAlias`      | `social/guild-requests/route.ts:57`    |
| `/api/social/guild-requests`    | POST   | `bindCaller`       | `social/guild-requests/route.ts:68`    |
| `/api/social/guild-roles`       | GET    | `callerAlias`      | `social/guild-roles/route.ts:45`       |
| `/api/social/guild-roles`       | POST   | `bindCaller`       | `social/guild-roles/route.ts:62`       |
| `/api/social/guild-waitlist`    | GET    | `callerAlias`      | `social/guild-waitlist/route.ts:40`    |
| `/api/social/guild-waitlist`    | POST   | `bindCaller`       | `social/guild-waitlist/route.ts:58`    |
| `/api/social/guilds`            | GET    | `callerAlias`      | `social/guilds/route.ts:45`            |
| `/api/social/guilds`            | POST   | `bindCaller`       | `social/guilds/route.ts:72`            |
| `/api/social/leaderboard`       | DELETE | `requirePrincipal` | `social/leaderboard/route.ts:53`       |
| `/api/social/leaderboard`       | GET    | `requirePrincipal` | `social/leaderboard/route.ts:16`       |
| `/api/social/leaderboard`       | POST   | `requirePrincipal` | `social/leaderboard/route.ts:46`       |
| `/api/social/leaderboard/sync`  | POST   | `requirePrincipal` | `social/leaderboard/sync/route.ts:64`  |
| `/api/social/limits`            | GET    | `callerAlias`      | `social/limits/route.ts:34`            |
| `/api/social/limits`            | POST   | `bindCaller`       | `social/limits/route.ts:46`            |
| `/api/social/moderation-log`    | GET    | `callerAlias`      | `social/moderation-log/route.ts:47`    |
| `/api/social/moderation-log`    | POST   | `bindCaller`       | `social/moderation-log/route.ts:64`    |
| `/api/social/presence`          | GET    | `callerAlias`      | `social/presence/route.ts:24`          |
| `/api/social/presence`          | POST   | `bindCaller`       | `social/presence/route.ts:37`          |
| `/api/social/reports`           | GET    | `callerAlias`      | `social/reports/route.ts:58`           |
| `/api/social/reports`           | POST   | `bindCaller`       | `social/reports/route.ts:64`           |
| `/api/social/room-codes`        | GET    | `callerAlias`      | `social/room-codes/route.ts:28`        |
| `/api/social/room-codes`        | POST   | `bindCaller`       | `social/room-codes/route.ts:39`        |
| `/api/social/safeguarding`      | GET    | `callerAlias`      | `social/safeguarding/route.ts:49`      |
| `/api/social/safeguarding`      | POST   | `bindCaller`       | `social/safeguarding/route.ts:63`      |
| `/api/social/seasons`           | GET    | `requirePrincipal` | `social/seasons/route.ts:24`           |
| `/api/social/seasons`           | POST   | `requirePrincipal` | `social/seasons/route.ts:44`           |
| `/api/social/shared-decks`      | GET    | `callerAlias`      | `social/shared-decks/route.ts:46`      |
| `/api/social/shared-decks`      | POST   | `bindCaller`       | `social/shared-decks/route.ts:57`      |
| `/api/social/tutor-attendance`  | GET    | `requirePrincipal` | `social/tutor-attendance/route.ts:36`  |
| `/api/social/tutor-attendance`  | POST   | `requirePrincipal` | `social/tutor-attendance/route.ts:52`  |
| `/api/social/tutor-negotiation` | GET    | `requirePrincipal` | `social/tutor-negotiation/route.ts:68` |
| `/api/social/tutor-negotiation` | POST   | `requirePrincipal` | `social/tutor-negotiation/route.ts:79` |
| `/api/social/tutor-requests`    | GET    | `callerAlias`      | `social/tutor-requests/route.ts:68`    |
| `/api/social/tutor-requests`    | POST   | `bindCaller`       | `social/tutor-requests/route.ts:79`    |
| `/api/social/tutor-sessions`    | GET    | `callerAlias`      | `social/tutor-sessions/route.ts:108`   |
| `/api/social/tutor-sessions`    | POST   | `bindCaller`       | `social/tutor-sessions/route.ts:152`   |
| `/api/social/tutors`            | GET    | `callerAlias`      | `social/tutors/route.ts:81`            |
| `/api/social/tutors`            | POST   | `bindCaller`       | `social/tutors/route.ts:116`           |

### spatial (4)

| Route                    | Method | Guard              | Guard site                      |
| ------------------------ | ------ | ------------------ | ------------------------------- |
| `/api/spatial/attempts`  | GET    | `requirePrincipal` | `spatial/attempts/route.ts:39`  |
| `/api/spatial/attempts`  | POST   | `requirePrincipal` | `spatial/attempts/route.ts:45`  |
| `/api/spatial/palace-3d` | GET    | `requirePrincipal` | `spatial/palace-3d/route.ts:39` |
| `/api/spatial/palace-3d` | POST   | `requirePrincipal` | `spatial/palace-3d/route.ts:61` |

### srl (2)

| Route               | Method | Guard              | Guard site                  |
| ------------------- | ------ | ------------------ | --------------------------- |
| `/api/srl/sessions` | GET    | `requirePrincipal` | `srl/sessions/route.ts:96`  |
| `/api/srl/sessions` | POST   | `requirePrincipal` | `srl/sessions/route.ts:108` |

### starter (2)

| Route          | Method | Guard              | Guard site            |
| -------------- | ------ | ------------------ | --------------------- |
| `/api/starter` | GET    | `requirePrincipal` | `starter/route.ts:16` |
| `/api/starter` | POST   | `requirePrincipal` | `starter/route.ts:24` |

### streak-pauses (3)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/streak-pauses` | DELETE | `requirePrincipal` | `streak-pauses/route.ts:40` |
| `/api/streak-pauses` | GET    | `requirePrincipal` | `streak-pauses/route.ts:25` |
| `/api/streak-pauses` | POST   | `requirePrincipal` | `streak-pauses/route.ts:30` |

### streaks (2)

| Route          | Method | Guard              | Guard site            |
| -------------- | ------ | ------------------ | --------------------- |
| `/api/streaks` | GET    | `requirePrincipal` | `streaks/route.ts:18` |
| `/api/streaks` | POST   | `requirePrincipal` | `streaks/route.ts:51` |

### study-days (2)

| Route             | Method | Guard              | Guard site                |
| ----------------- | ------ | ------------------ | ------------------------- |
| `/api/study-days` | GET    | `requirePrincipal` | `study-days/route.ts:101` |
| `/api/study-days` | POST   | `requirePrincipal` | `study-days/route.ts:115` |

### study-plan (3)

| Route             | Method | Guard              | Guard site                |
| ----------------- | ------ | ------------------ | ------------------------- |
| `/api/study-plan` | DELETE | `requirePrincipal` | `study-plan/route.ts:119` |
| `/api/study-plan` | GET    | `requirePrincipal` | `study-plan/route.ts:33`  |
| `/api/study-plan` | POST   | `requirePrincipal` | `study-plan/route.ts:105` |

### study-session (1)

| Route                        | Method | Guard              | Guard site                          |
| ---------------------------- | ------ | ------------------ | ----------------------------------- |
| `/api/study-session/preview` | GET    | `requirePrincipal` | `study-session/preview/route.ts:43` |

### study-sessions (5)

| Route                          | Method | Guard              | Guard site                            |
| ------------------------------ | ------ | ------------------ | ------------------------------------- |
| `/api/study-sessions`          | GET    | `requirePrincipal` | `study-sessions/route.ts:70`          |
| `/api/study-sessions`          | POST   | `requirePrincipal` | `study-sessions/route.ts:48`          |
| `/api/study-sessions/[id]`     | DELETE | `requirePrincipal` | `study-sessions/[id]/route.ts:70`     |
| `/api/study-sessions/[id]`     | PATCH  | `requirePrincipal` | `study-sessions/[id]/route.ts:57`     |
| `/api/study-sessions/[id]/end` | POST   | `requirePrincipal` | `study-sessions/[id]/end/route.ts:24` |

### submissions (1)

| Route                            | Method | Guard              | Guard site                              |
| -------------------------------- | ------ | ------------------ | --------------------------------------- |
| `/api/submissions/[id]/withdraw` | POST   | `requirePrincipal` | `submissions/[id]/withdraw/route.ts:16` |

### support (3)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/support/bundle`       | POST   | `requirePrincipal` | `support/bundle/route.ts:54`       |
| `/api/support/crash-report` | POST   | `requirePrincipal` | `support/crash-report/route.ts:36` |
| `/api/support/log-export`   | GET    | `requirePrincipal` | `support/log-export/route.ts:18`   |

### sync (3)

| Route       | Method | Guard              | Guard site         |
| ----------- | ------ | ------------------ | ------------------ |
| `/api/sync` | GET    | `requirePrincipal` | `sync/route.ts:50` |
| `/api/sync` | POST   | `requirePrincipal` | `sync/route.ts:95` |
| `/api/sync` | PUT    | `requirePrincipal` | `sync/route.ts:85` |

### system-dynamics (2)

| Route                  | Method | Guard              | Guard site                    |
| ---------------------- | ------ | ------------------ | ----------------------------- |
| `/api/system-dynamics` | GET    | `requirePrincipal` | `system-dynamics/route.ts:41` |
| `/api/system-dynamics` | POST   | `requirePrincipal` | `system-dynamics/route.ts:49` |

### tags (5)

| Route            | Method | Guard              | Guard site              |
| ---------------- | ------ | ------------------ | ----------------------- |
| `/api/tags`      | GET    | `requirePrincipal` | `tags/route.ts:31`      |
| `/api/tags`      | POST   | `requirePrincipal` | `tags/route.ts:40`      |
| `/api/tags/[id]` | DELETE | `requirePrincipal` | `tags/[id]/route.ts:60` |
| `/api/tags/[id]` | GET    | `requirePrincipal` | `tags/[id]/route.ts:34` |
| `/api/tags/[id]` | PATCH  | `requirePrincipal` | `tags/[id]/route.ts:46` |

### tasks (23)

| Route                              | Method | Guard              | Guard site                                |
| ---------------------------------- | ------ | ------------------ | ----------------------------------------- |
| `/api/tasks`                       | GET    | `requirePrincipal` | `tasks/route.ts:61`                       |
| `/api/tasks`                       | POST   | `requirePrincipal` | `tasks/route.ts:75`                       |
| `/api/tasks/[id]`                  | DELETE | `requirePrincipal` | `tasks/[id]/route.ts:54`                  |
| `/api/tasks/[id]`                  | GET    | `requirePrincipal` | `tasks/[id]/route.ts:22`                  |
| `/api/tasks/[id]`                  | PATCH  | `requirePrincipal` | `tasks/[id]/route.ts:34`                  |
| `/api/tasks/[id]/archive`          | POST   | `requirePrincipal` | `tasks/[id]/archive/route.ts:21`          |
| `/api/tasks/[id]/attachments`      | GET    | `requirePrincipal` | `tasks/[id]/attachments/route.ts:15`      |
| `/api/tasks/[id]/attachments`      | POST   | `requirePrincipal` | `tasks/[id]/attachments/route.ts:30`      |
| `/api/tasks/[id]/complete`         | POST   | `requirePrincipal` | `tasks/[id]/complete/route.ts:14`         |
| `/api/tasks/[id]/duplicate`        | POST   | `requirePrincipal` | `tasks/[id]/duplicate/route.ts:13`        |
| `/api/tasks/[id]/reopen`           | POST   | `requirePrincipal` | `tasks/[id]/reopen/route.ts:13`           |
| `/api/tasks/[id]/restore`          | POST   | `requirePrincipal` | `tasks/[id]/restore/route.ts:13`          |
| `/api/tasks/[id]/section`          | PUT    | `requirePrincipal` | `tasks/[id]/section/route.ts:19`          |
| `/api/tasks/[id]/tags`             | PUT    | `requirePrincipal` | `tasks/[id]/tags/route.ts:19`             |
| `/api/tasks/archive`               | GET    | `requirePrincipal` | `tasks-archive/route.ts:20`               |
| `/api/tasks/bulk`                  | POST   | `requirePrincipal` | `tasks/bulk/route.ts:23`                  |
| `/api/tasks/import`                | GET    | `requirePrincipal` | `tasks/import/route.ts:28`                |
| `/api/tasks/import`                | POST   | `requirePrincipal` | `tasks/import/route.ts:43`                |
| `/api/tasks/import/[batchId]/undo` | POST   | `requirePrincipal` | `tasks/import/[batchId]/undo/route.ts:28` |
| `/api/tasks/import/commit`         | POST   | `requirePrincipal` | `tasks/import/commit/route.ts:52`         |
| `/api/tasks/order`                 | POST   | `requirePrincipal` | `tasks/order/route.ts:28`                 |
| `/api/tasks/paste`                 | POST   | `requirePrincipal` | `tasks/paste/route.ts:32`                 |
| `/api/tasks/trash/restore`         | POST   | `requirePrincipal` | `tasks-trash/route.ts:25`                 |

### tasks-attachments (1)

| Route                         | Method | Guard              | Guard site                           |
| ----------------------------- | ------ | ------------------ | ------------------------------------ |
| `/api/tasks-attachments/[id]` | DELETE | `requirePrincipal` | `tasks-attachments/[id]/route.ts:11` |

### tasks-counters (6)

| Route                                | Method | Guard              | Guard site                                  |
| ------------------------------------ | ------ | ------------------ | ------------------------------------------- |
| `/api/tasks-counters`                | GET    | `requirePrincipal` | `tasks-counters/route.ts:15`                |
| `/api/tasks-counters`                | POST   | `requirePrincipal` | `tasks-counters/route.ts:27`                |
| `/api/tasks-counters/[id]`           | DELETE | `requirePrincipal` | `tasks-counters/[id]/route.ts:59`           |
| `/api/tasks-counters/[id]`           | GET    | `requirePrincipal` | `tasks-counters/[id]/route.ts:18`           |
| `/api/tasks-counters/[id]`           | PATCH  | `requirePrincipal` | `tasks-counters/[id]/route.ts:44`           |
| `/api/tasks-counters/[id]/increment` | POST   | `requirePrincipal` | `tasks-counters/[id]/increment/route.ts:27` |

### tasks-finish-day (1)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/tasks-finish-day` | POST   | `requirePrincipal` | `tasks-finish-day/route.ts:23` |

### tasks-metrics (2)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/tasks-metrics` | GET    | `requirePrincipal` | `tasks-metrics/route.ts:23` |
| `/api/tasks-metrics` | POST   | `requirePrincipal` | `tasks-metrics/route.ts:38` |

### tasks-planner (1)

| Route                | Method | Guard              | Guard site                  |
| -------------------- | ------ | ------------------ | --------------------------- |
| `/api/tasks-planner` | GET    | `requirePrincipal` | `tasks-planner/route.ts:29` |

### tasks-projects (8)

| Route                                | Method | Guard              | Guard site                                  |
| ------------------------------------ | ------ | ------------------ | ------------------------------------------- |
| `/api/tasks-projects`                | GET    | `requirePrincipal` | `tasks-projects/route.ts:16`                |
| `/api/tasks-projects`                | POST   | `requirePrincipal` | `tasks-projects/route.ts:29`                |
| `/api/tasks-projects/[id]`           | DELETE | `requirePrincipal` | `tasks-projects/[id]/route.ts:49`           |
| `/api/tasks-projects/[id]`           | GET    | `requirePrincipal` | `tasks-projects/[id]/route.ts:17`           |
| `/api/tasks-projects/[id]`           | PATCH  | `requirePrincipal` | `tasks-projects/[id]/route.ts:34`           |
| `/api/tasks-projects/[id]/archive`   | POST   | `requirePrincipal` | `tasks-projects/[id]/archive/route.ts:13`   |
| `/api/tasks-projects/[id]/duplicate` | POST   | `requirePrincipal` | `tasks-projects/[id]/duplicate/route.ts:12` |
| `/api/tasks-projects/[id]/restore`   | POST   | `requirePrincipal` | `tasks-projects/[id]/restore/route.ts:11`   |

### tasks-reminders (4)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/tasks-reminders`      | GET    | `requirePrincipal` | `tasks-reminders/route.ts:25`      |
| `/api/tasks-reminders`      | POST   | `requirePrincipal` | `tasks-reminders/route.ts:40`      |
| `/api/tasks-reminders/[id]` | DELETE | `requirePrincipal` | `tasks-reminders/[id]/route.ts:36` |
| `/api/tasks-reminders/[id]` | PATCH  | `requirePrincipal` | `tasks-reminders/[id]/route.ts:21` |

### tasks-repeat-cfgs (5)

| Route                         | Method | Guard              | Guard site                           |
| ----------------------------- | ------ | ------------------ | ------------------------------------ |
| `/api/tasks-repeat-cfgs`      | GET    | `requirePrincipal` | `tasks-repeat-cfgs/route.ts:18`      |
| `/api/tasks-repeat-cfgs`      | POST   | `requirePrincipal` | `tasks-repeat-cfgs/route.ts:34`      |
| `/api/tasks-repeat-cfgs/[id]` | DELETE | `requirePrincipal` | `tasks-repeat-cfgs/[id]/route.ts:51` |
| `/api/tasks-repeat-cfgs/[id]` | GET    | `requirePrincipal` | `tasks-repeat-cfgs/[id]/route.ts:26` |
| `/api/tasks-repeat-cfgs/[id]` | PATCH  | `requirePrincipal` | `tasks-repeat-cfgs/[id]/route.ts:36` |

### tasks-schedule (1)

| Route                 | Method | Guard              | Guard site                   |
| --------------------- | ------ | ------------------ | ---------------------------- |
| `/api/tasks-schedule` | GET    | `requirePrincipal` | `tasks-schedule/route.ts:69` |

### tasks-sections (5)

| Route                             | Method | Guard              | Guard site                               |
| --------------------------------- | ------ | ------------------ | ---------------------------------------- |
| `/api/tasks-sections`             | GET    | `requirePrincipal` | `tasks-sections/route.ts:16`             |
| `/api/tasks-sections`             | POST   | `requirePrincipal` | `tasks-sections/route.ts:27`             |
| `/api/tasks-sections/[id]`        | DELETE | `requirePrincipal` | `tasks-sections/[id]/route.ts:34`        |
| `/api/tasks-sections/[id]`        | PATCH  | `requirePrincipal` | `tasks-sections/[id]/route.ts:19`        |
| `/api/tasks-sections/assignments` | GET    | `requirePrincipal` | `tasks-sections/assignments/route.ts:13` |

### tasks-tags (4)

| Route                  | Method | Guard              | Guard site                    |
| ---------------------- | ------ | ------------------ | ----------------------------- |
| `/api/tasks-tags`      | GET    | `requirePrincipal` | `tasks-tags/route.ts:17`      |
| `/api/tasks-tags`      | POST   | `requirePrincipal` | `tasks-tags/route.ts:28`      |
| `/api/tasks-tags/[id]` | DELETE | `requirePrincipal` | `tasks-tags/[id]/route.ts:36` |
| `/api/tasks-tags/[id]` | PATCH  | `requirePrincipal` | `tasks-tags/[id]/route.ts:21` |

### tasks-time (4)

| Route                  | Method | Guard              | Guard site                    |
| ---------------------- | ------ | ------------------ | ----------------------------- |
| `/api/tasks-time`      | GET    | `requirePrincipal` | `tasks-time/route.ts:22`      |
| `/api/tasks-time/[id]` | DELETE | `requirePrincipal` | `tasks-time/[id]/route.ts:15` |
| `/api/tasks-time/stop` | POST   | `requirePrincipal` | `tasks-time/stop/route.ts:25` |
| `/api/tasks-time/tick` | POST   | `requirePrincipal` | `tasks-time/tick/route.ts:26` |

### tasks-views (4)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/tasks-views`      | GET    | `requirePrincipal` | `tasks-views/route.ts:17`      |
| `/api/tasks-views`      | POST   | `requirePrincipal` | `tasks-views/route.ts:31`      |
| `/api/tasks-views/[id]` | DELETE | `requirePrincipal` | `tasks-views/[id]/route.ts:37` |
| `/api/tasks-views/[id]` | PATCH  | `requirePrincipal` | `tasks-views/[id]/route.ts:22` |

### tasks-worklog (2)

| Route                       | Method | Guard              | Guard site                         |
| --------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/tasks-worklog`        | GET    | `requirePrincipal` | `tasks-worklog/route.ts:26`        |
| `/api/tasks-worklog/export` | GET    | `requirePrincipal` | `tasks-worklog/export/route.ts:26` |

### telemetry (1)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/telemetry/policy` | GET    | `requirePrincipal` | `telemetry/policy/route.ts:28` |

### templates (10)

| Route                             | Method | Guard              | Guard site                               |
| --------------------------------- | ------ | ------------------ | ---------------------------------------- |
| `/api/templates/drafts`           | DELETE | `requirePrincipal` | `templates/drafts/route.ts:50`           |
| `/api/templates/drafts`           | GET    | `requirePrincipal` | `templates/drafts/route.ts:28`           |
| `/api/templates/drafts`           | POST   | `requirePrincipal` | `templates/drafts/route.ts:39`           |
| `/api/templates/installs`         | DELETE | `requirePrincipal` | `templates/installs/route.ts:71`         |
| `/api/templates/installs`         | GET    | `requirePrincipal` | `templates/installs/route.ts:33`         |
| `/api/templates/installs`         | POST   | `requirePrincipal` | `templates/installs/route.ts:38`         |
| `/api/templates/installs/apply`   | POST   | `requirePrincipal` | `templates/installs/apply/route.ts:20`   |
| `/api/templates/installs/updates` | GET    | `requirePrincipal` | `templates/installs/updates/route.ts:15` |
| `/api/templates/releases`         | GET    | `requirePrincipal` | `templates/releases/route.ts:24`         |
| `/api/templates/releases`         | POST   | `requirePrincipal` | `templates/releases/route.ts:30`         |

### terms (2)

| Route        | Method | Guard              | Guard site           |
| ------------ | ------ | ------------------ | -------------------- |
| `/api/terms` | GET    | `requirePrincipal` | `terms/route.ts:139` |
| `/api/terms` | POST   | `requirePrincipal` | `terms/route.ts:139` |

### themes (4)

| Route                                  | Method | Guard              | Guard site                                    |
| -------------------------------------- | ------ | ------------------ | --------------------------------------------- |
| `/api/themes/collections`              | GET    | `requirePrincipal` | `themes/collections/route.ts:38`              |
| `/api/themes/collections`              | POST   | `requirePrincipal` | `themes/collections/route.ts:43`              |
| `/api/themes/collections/[id]/install` | POST   | `requirePrincipal` | `themes/collections/[id]/install/route.ts:21` |
| `/api/themes/harness/run`              | POST   | `requirePrincipal` | `themes/harness/run/route.ts:23`              |

### timeline (1)

| Route           | Method | Guard              | Guard site             |
| --------------- | ------ | ------------------ | ---------------------- |
| `/api/timeline` | GET    | `requirePrincipal` | `timeline/route.ts:14` |

### tutor (2)

| Route                      | Method | Guard              | Guard site                         |
| -------------------------- | ------ | ------------------ | ---------------------------------- |
| `/api/tutor/voice-session` | GET    | `requirePrincipal` | `tutor/voice-session/route.ts:132` |
| `/api/tutor/voice-session` | POST   | `requirePrincipal` | `tutor/voice-session/route.ts:169` |

### update (1)

| Route               | Method | Guard              | Guard site                 |
| ------------------- | ------ | ------------------ | -------------------------- |
| `/api/update/notes` | GET    | `requirePrincipal` | `update/notes/route.ts:34` |

### usage (3)

| Route                         | Method | Guard              | Guard site                           |
| ----------------------------- | ------ | ------------------ | ------------------------------------ |
| `/api/usage`                  | GET    | `requirePrincipal` | `usage/route.ts:29`                  |
| `/api/usage/warnings`         | GET    | `requirePrincipal` | `usage/warnings/route.ts:17`         |
| `/api/usage/warnings/dismiss` | POST   | `requirePrincipal` | `usage/warnings/dismiss/route.ts:18` |

### vacation (3)

| Route           | Method | Guard              | Guard site             |
| --------------- | ------ | ------------------ | ---------------------- |
| `/api/vacation` | DELETE | `requirePrincipal` | `vacation/route.ts:54` |
| `/api/vacation` | GET    | `requirePrincipal` | `vacation/route.ts:35` |
| `/api/vacation` | POST   | `requirePrincipal` | `vacation/route.ts:40` |

### vault (11)

| Route                        | Method | Guard                   | Guard site                          |
| ---------------------------- | ------ | ----------------------- | ----------------------------------- |
| `/api/vault/canvases/import` | POST   | `requirePrincipal`      | `vault/canvases/import/route.ts:22` |
| `/api/vault/export`          | GET    | `requireWorkspaceOwner` | `vault/export/route.ts:15`          |
| `/api/vault/files`           | POST   | `requirePrincipal`      | `vault/files/route.ts:35`           |
| `/api/vault/files/[id]`      | PATCH  | `requirePrincipal`      | `vault/files/[id]/route.ts:58`      |
| `/api/vault/health/marks`    | GET    | `requirePrincipal`      | `vault/health/marks/route.ts:25`    |
| `/api/vault/health/marks`    | POST   | `requirePrincipal`      | `vault/health/marks/route.ts:31`    |
| `/api/vault/import`          | POST   | `requirePrincipal`      | `vault/import/route.ts:76`          |
| `/api/vault/log-policy`      | GET    | `requirePrincipal`      | `vault/log-policy/route.ts:17`      |
| `/api/vault/metadata-policy` | GET    | `requirePrincipal`      | `vault/metadata-policy/route.ts:25` |
| `/api/vault/shred`           | GET    | `requirePrincipal`      | `vault/shred/route.ts:77`           |
| `/api/vault/shred`           | POST   | `requirePrincipal`      | `vault/shred/route.ts:100`          |

### webhooks (18)

| Route                                               | Method | Guard              | Guard site                                                 |
| --------------------------------------------------- | ------ | ------------------ | ---------------------------------------------------------- |
| `/api/webhooks`                                     | GET    | `requirePrincipal` | `webhooks/route.ts:21`                                     |
| `/api/webhooks`                                     | POST   | `requirePrincipal` | `webhooks/route.ts:33`                                     |
| `/api/webhooks/[id]`                                | DELETE | `requirePrincipal` | `webhooks/[id]/route.ts:42`                                |
| `/api/webhooks/[id]`                                | GET    | `requirePrincipal` | `webhooks/[id]/route.ts:19`                                |
| `/api/webhooks/[id]`                                | PATCH  | `requirePrincipal` | `webhooks/[id]/route.ts:28`                                |
| `/api/webhooks/[id]/deliveries`                     | GET    | `requirePrincipal` | `webhooks/[id]/deliveries/route.ts:13`                     |
| `/api/webhooks/[id]/deliveries/[deliveryId]/replay` | POST   | `requirePrincipal` | `webhooks/[id]/deliveries/[deliveryId]/replay/route.ts:17` |
| `/api/webhooks/[id]/disable`                        | POST   | `requirePrincipal` | `webhooks/[id]/disable/route.ts:17`                        |
| `/api/webhooks/[id]/enable`                         | POST   | `requirePrincipal` | `webhooks/[id]/enable/route.ts:14`                         |
| `/api/webhooks/[id]/rotate`                         | POST   | `requirePrincipal` | `webhooks/[id]/rotate/route.ts:16`                         |
| `/api/webhooks/catalog`                             | GET    | `requirePrincipal` | `webhooks/catalog/route.ts:8`                              |
| `/api/webhooks/events`                              | GET    | `requirePrincipal` | `webhooks/events/route.ts:18`                              |
| `/api/webhooks/inbound`                             | GET    | `requirePrincipal` | `webhooks/inbound/route.ts:20`                             |
| `/api/webhooks/inbound`                             | POST   | `requirePrincipal` | `webhooks/inbound/route.ts:28`                             |
| `/api/webhooks/inbound/[id]`                        | DELETE | `requirePrincipal` | `webhooks/inbound/[id]/route.ts:35`                        |
| `/api/webhooks/inbound/[id]`                        | PATCH  | `requirePrincipal` | `webhooks/inbound/[id]/route.ts:24`                        |
| `/api/webhooks/inbound/[id]/rotate`                 | POST   | `requirePrincipal` | `webhooks/inbound/[id]/rotate/route.ts:15`                 |
| `/api/webhooks/inbound/[id]/test`                   | POST   | `requirePrincipal` | `webhooks/inbound/[id]/test/route.ts:44`                   |

### weekly (1)

| Route         | Method | Guard              | Guard site           |
| ------------- | ------ | ------------------ | -------------------- |
| `/api/weekly` | GET    | `requirePrincipal` | `weekly/route.ts:43` |

### widget-presets (3)

| Route                         | Method | Guard              | Guard site                           |
| ----------------------------- | ------ | ------------------ | ------------------------------------ |
| `/api/widget-presets`         | GET    | `requirePrincipal` | `widget-presets/route.ts:33`         |
| `/api/widget-presets`         | POST   | `requirePrincipal` | `widget-presets/route.ts:38`         |
| `/api/widget-presets/archive` | POST   | `requirePrincipal` | `widget-presets/archive/route.ts:17` |

### widgets (1)

| Route                   | Method | Guard              | Guard site                     |
| ----------------------- | ------ | ------------------ | ------------------------------ |
| `/api/widgets/snapshot` | GET    | `requirePrincipal` | `widgets/snapshot/route.ts:41` |

### workload (2)

| Route           | Method | Guard              | Guard site             |
| --------------- | ------ | ------------------ | ---------------------- |
| `/api/workload` | GET    | `requirePrincipal` | `workload/route.ts:55` |
| `/api/workload` | POST   | `requirePrincipal` | `workload/route.ts:85` |

### workspace (4)

| Route                               | Method | Guard              | Guard site                                 |
| ----------------------------------- | ------ | ------------------ | ------------------------------------------ |
| `/api/workspace/principals`         | GET    | `requirePrincipal` | `workspace/principals/route.ts:22`         |
| `/api/workspace/principals/merge`   | POST   | `requirePrincipal` | `workspace/principals/merge/route.ts:23`   |
| `/api/workspace/principals/restore` | POST   | `requirePrincipal` | `workspace/principals/restore/route.ts:17` |
| `/api/workspace/principals/suspend` | POST   | `requirePrincipal` | `workspace/principals/suspend/route.ts:17` |

### workspaces (27)

| Route                                   | Method | Guard              | Guard site                                     |
| --------------------------------------- | ------ | ------------------ | ---------------------------------------------- |
| `/api/workspaces`                       | GET    | `requirePrincipal` | `workspaces/route.ts:25`                       |
| `/api/workspaces`                       | POST   | `requirePrincipal` | `workspaces/route.ts:43`                       |
| `/api/workspaces/[id]`                  | DELETE | `requirePrincipal` | `workspaces/[id]/route.ts:50`                  |
| `/api/workspaces/[id]`                  | PATCH  | `requirePrincipal` | `workspaces/[id]/route.ts:35`                  |
| `/api/workspaces/[id]`                  | POST   | `requirePrincipal` | `workspaces/[id]/route.ts:57`                  |
| `/api/workspaces/[id]/me`               | GET    | `requirePrincipal` | `workspaces/[id]/me/route.ts:38`               |
| `/api/workspaces/[id]/me`               | PATCH  | `requirePrincipal` | `workspaces/[id]/me/route.ts:64`               |
| `/api/workspaces/delete-empty`          | POST   | `requirePrincipal` | `workspaces/delete-empty/route.ts:19`          |
| `/api/workspaces/domains`               | GET    | `requirePrincipal` | `workspaces/domains/route.ts:33`               |
| `/api/workspaces/domains`               | POST   | `requirePrincipal` | `workspaces/domains/route.ts:20`               |
| `/api/workspaces/domains/join`          | POST   | `requirePrincipal` | `workspaces/domains/join/route.ts:19`          |
| `/api/workspaces/domains/join-switch`   | POST   | `requirePrincipal` | `workspaces/domains/join-switch/route.ts:20`   |
| `/api/workspaces/domains/verify`        | POST   | `requirePrincipal` | `workspaces/domains/verify/route.ts:21`        |
| `/api/workspaces/identity`              | GET    | `requirePrincipal` | `workspaces/identity/route.ts:20`              |
| `/api/workspaces/identity`              | PATCH  | `requirePrincipal` | `workspaces/identity/route.ts:28`              |
| `/api/workspaces/invites`               | GET    | `requirePrincipal` | `workspaces/invites/route.ts:47`               |
| `/api/workspaces/invites`               | POST   | `requirePrincipal` | `workspaces/invites/route.ts:30`               |
| `/api/workspaces/invites/extend`        | POST   | `requirePrincipal` | `workspaces/invites/extend/route.ts:18`        |
| `/api/workspaces/invites/resend`        | POST   | `requirePrincipal` | `workspaces/invites/resend/route.ts:18`        |
| `/api/workspaces/invites/revoke`        | POST   | `requirePrincipal` | `workspaces/invites/revoke/route.ts:19`        |
| `/api/workspaces/plan-requests`         | GET    | `requirePrincipal` | `workspaces/plan-requests/route.ts:22`         |
| `/api/workspaces/plan-requests`         | POST   | `requirePrincipal` | `workspaces/plan-requests/route.ts:30`         |
| `/api/workspaces/plan-requests/approve` | POST   | `requirePrincipal` | `workspaces/plan-requests/approve/route.ts:16` |
| `/api/workspaces/plan-requests/decline` | POST   | `requirePrincipal` | `workspaces/plan-requests/decline/route.ts:16` |
| `/api/workspaces/slug`                  | POST   | `requirePrincipal` | `workspaces/slug/route.ts:18`                  |
| `/api/workspaces/slug-available`        | GET    | `requirePrincipal` | `workspaces/slug-available/route.ts:15`        |
| `/api/workspaces/usage-members`         | GET    | `requirePrincipal` | `workspaces/usage-members/route.ts:32`         |

### world (14)

| Route                      | Method | Guard              | Guard site                        |
| -------------------------- | ------ | ------------------ | --------------------------------- |
| `/api/world/avatar`        | GET    | `requirePrincipal` | `world/avatar/route.ts:19`        |
| `/api/world/avatar`        | POST   | `requirePrincipal` | `world/avatar/route.ts:28`        |
| `/api/world/daily-goal`    | POST   | `requirePrincipal` | `world/daily-goal/route.ts:17`    |
| `/api/world/ledger`        | GET    | `requirePrincipal` | `world/ledger/route.ts:26`        |
| `/api/world/market`        | GET    | `requirePrincipal` | `world/market/route.ts:28`        |
| `/api/world/market`        | POST   | `requirePrincipal` | `world/market/route.ts:39`        |
| `/api/world/market/refund` | POST   | `requirePrincipal` | `world/market/refund/route.ts:24` |
| `/api/world/plots`         | GET    | `requirePrincipal` | `world/plots/route.ts:22`         |
| `/api/world/plots`         | POST   | `requirePrincipal` | `world/plots/route.ts:34`         |
| `/api/world/settings`      | GET    | `requirePrincipal` | `world/settings/route.ts:24`      |
| `/api/world/settings`      | POST   | `requirePrincipal` | `world/settings/route.ts:33`      |
| `/api/world/state`         | GET    | `requirePrincipal` | `world/state/route.ts:9`          |
| `/api/world/verify/focus`  | POST   | `requirePrincipal` | `world/verify/focus/route.ts:21`  |
| `/api/world/verify/review` | POST   | `requirePrincipal` | `world/verify/review/route.ts:24` |

### zpd (2)

| Route      | Method | Guard              | Guard site        |
| ---------- | ------ | ------------------ | ----------------- |
| `/api/zpd` | GET    | `requirePrincipal` | `zpd/route.ts:44` |
| `/api/zpd` | POST   | `requirePrincipal` | `zpd/route.ts:54` |

## What this read turned up

Three things worth naming, none of them changed here.

**`POST /capture/share-target` is an unauthenticated write that nothing declares public.** The installed app
posts the manifest share target there (`apps/web/app/capture/share-target/route.ts:81`): no principal, no
token, no rate limit and no same-origin check, only the declared `content-length`, the 25 MB per-share limit,
the MIME allowlist and a 128-bit random handoff id. It writes the upload to the server temp directory, holds
at most ten entries and 20 MB, and drops anything older than an hour. The bytes are readable only by whoever
holds the returned id, so this is not a disclosure path; it is a write of caller-supplied bytes to the server
disk, reachable by anyone who can POST to the origin. Its siblings `GET` and `DELETE` on the same path are
addressed by that random id and nothing else. Because the path is outside `api/`, it sits in neither
`PUBLIC_ROUTES` nor the `/api` route-guard walk, which is why it was not already on a list.

**Five routes declared admin-only are owner-only in fact.** `GUARDED_ROUTES`
(`packages/core/src/permissions/guard.ts`) declares `api/admin/health`, `api/admin/agreements`,
`api/admin/workspace-rules`, `api/admin/members/import` and `api/admin/members/import/commit` as requiring
`members.read` or `settings.workspace` for a named workspace, which a member can hold. Each handler calls
`requirePrincipal(req)` with no `allowMember` before it checks the capability
(`admin/health/route.ts:24`, `admin/agreements/route.ts:59`, `admin/workspace-rules/route.ts:39`,
`admin/members/import/route.ts:25`, `admin/members/import/commit/route.ts:21`), and that call refuses a
member session outright, so the capability check below it is only ever reached by the owner. Stricter than
declared, not looser: nothing leaks. The declaration is the likelier of the two to be wrong, because a
`members.read` requirement that no member can ever reach is a dead capability, so the guard is probably
right and the declaration probably predates it. Which one to change is a decision for whoever owns those
routes.

**This map disagrees with `docs/security/route-auth-inventory.md`, and the disagreement is unresolved.**
That file walked 647 handlers at an earlier state and reports 296 routes missing a check (261 after crediting
two identity helpers), with 15 routes public by design. This read covers 1057 paths, finds no method without a
check, and finds 42 public. Part of the gap is age and scope - 647 handlers is not today's tree - and part is
method: that file asks whether the handler file contains a call to `requirePrincipal`, while this one follows
the call through imports and re-exports to the function that refuses. Its public list also does not match the
code: it lists `auth/step-up` and `auth/session-region` as public by design, and both handlers call
`requirePrincipal(req)` on every method (`auth/step-up/route.ts:37`, `:45`). It now carries a supersession
header; the count inside it should be re-derived before anyone quotes it.

**`GET /api/raids/[id]` and `GET /api/raids/[id]/result` answer any member of any workspace, and there is no
column to scope them by.** Their only check is a seat in the caller's own workspace, and `party_raids` carries
no tenant: id, event id, state, target, ends at, timestamps (`packages/db/src/schema.ts:7845-7858`), with
`getPartyRaid(id)` selecting by id alone (`packages/db/src/repos/party-raids.ts:95`). The payload is a target, a
total and a member count, never a ranked list. Whether raids are meant to be install-global is a design
question; because the column to scope by does not exist, this is not a check missing from the handler.

**A trap worth naming: `requireWorkspaceMember(principal, principal.workspaceId ?? '')` is not a scoping
check.** It proves the caller holds a seat in their own workspace and says nothing about the resource named in
the request. It appears twice in the app, on the two raid routes above, and it reads exactly like the check a
new route would copy. The idiom that works is the one `threads/[id]/resolve` uses: resolve the resource first,
then require a seat in _its_ workspace (`findCommentThreadAnywhere(id)`, then
`requireWorkspaceMember(principal, existing.workspaceId)`, `threads/[id]/resolve/route.ts:8-13`).

**A check that cannot fail reads like protection and protects nothing.** The accept-suggestion handler hands the
caller in as the page owner: `acceptSuggestion({ ..., pageOwnerId: principal.actorId, allowOwnerSelfAccept: true })`
(`pages/[id]/suggestions/[suggestionId]/accept/route.ts:67-73`). The owner rule inside `decisionBlocker` then
compares the caller with themselves and always passes. Nothing widens - the caller has already proved
`content.edit` on that page through `pageScope` and `scopedPage` - but a rule that looks like it guards the
page owner's suggestion guards nothing, and the next route to copy it will believe it does.

**One level down, the same question has the same answer.** The 45 member routes that name a resource call 67
repo and core functions that take a workspace, owner or principal argument. Each of those uses it as a query
predicate, as a comparison against the row, or as a value written into the row, so a handler that resolves
correctly is not undone in the query. The one exception filters by id and state alone
(`decidePageSuggestion`, `packages/db/src/repos/page-suggestions.ts`), and it is safe because its handler
resolves the suggestion from the already-scoped page's own list before calling it.

**Two dead parameters, tidiness rather than defects.** `storedPageChangeDigest` declares `actorId` in its input
type and never reads it (`packages/db/src/repos/page-change-digest.ts`), and `ensureFooterThread` takes
`workspaceId` and only passes it through inside the input object it hands to `createCommentThread`
(`packages/db/src/repos/comments.ts`). Neither is reachable in a way that matters.

## Uploads: how much body a route will read

Authorisation decides who may call a route. A body cap decides how much the route will read before it answers, which is a
different question, so this section records the second one for the paths that take file content for storage. It changes no
verdict above.

Every JSON body goes through `readJson` (`apps/web/src/lib/api.ts:167-194`), which reads through `readBodyText`
(`:126-152`): the bytes are counted as they arrive, `Content-Length` is only a hint, and the reader cancels the stream at the
cap instead of buffering first. The default is 1 MiB (`DEFAULT_JSON_BODY_BYTES`, `:119`). A route that legitimately takes
more passes `maxBytes` explicitly, and `apps/web/tests/request-size-policy.test.ts` pins the exact set of routes that do, so a
new exception is a reviewed change rather than a quiet one.

Twelve paths store file content and cap it while reading:

| route                                      | cap                               | where                                               |
| ------------------------------------------ | --------------------------------- | --------------------------------------------------- |
| `POST /api/import` (Anki .apkg)            | 50 MiB of base64                  | `import/route.ts:31`, `:137`                        |
| `POST /api/templates/pack/import`          | 70 MiB of base64                  | `templates/pack/import/route.ts:34`, `:80`          |
| `POST /api/notes/import`                   | 32 MiB                            | `notes/import/route.ts:43`, `:292`                  |
| `POST /api/vault/import`                   | 32 MiB                            | `vault/import/route.ts:25`, `:77`                   |
| `POST /api/curriculum/import/bundle`       | 20 MiB of files plus 2 MiB        | `curriculum/import/bundle/route.ts:21`, `:45`       |
| `POST /api/vault/files`                    | 17 MiB body, 12 MiB of file bytes | `vault/files/route.ts:16`, `:36`                    |
| `POST /api/share/import`                   | 16 MiB                            | `share/import/route.ts:31`, `:40`                   |
| `POST /api/f/[publicId]/upload`            | 15 MiB                            | `f/[publicId]/upload/route.ts:35`, `:51`            |
| `POST /api/capture/attachments`            | 11 MiB                            | `capture/attachments/route.ts:21`, `:35`            |
| `POST /api/vault/canvases/import`          | 9 MiB                             | `vault/canvases/import/route.ts:15`, `:23`          |
| `POST /api/review/attempt-image`           | 8 MiB of characters               | `review/attempt-image/route.ts:15`, `:37`           |
| `POST /api/databases/[id]/import/markdown` | 6 MiB                             | `databases/[id]/import/markdown/route.ts:18`, `:44` |

Four paths take a multipart body instead, and buffer it before they check:

| route                         | how the size is bounded                                                                                                                                    | guard                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `POST /api/reading`           | declared `Content-Length` refused above 50 MiB + 1 MiB (`reading/route.ts:64-68`), then `file.size` after `formData()` (`:73`, `:80`)                      | owner-only                             |
| `POST /api/images`            | `file.size` against 8 MiB after `formData()` (`images/route.ts:12`, `:19`, `:28`)                                                                          | owner-only                             |
| `POST /api/sites/[id]/assets` | `formData()` (`sites/[id]/assets/route.ts:41`), then 8 / 5 / 50 MiB per asset kind in `assertPublishableAsset` (`packages/core/src/sites/assets.ts:13-21`) | owner-only                             |
| `POST /capture/share-target`  | declared `Content-Length` refused above 25 MiB + 64 KiB before the body is read (`app/capture/share-target/route.ts:83-84`), then `file.size` (`:108`)     | none (the unauthenticated write above) |

For the three owner-only uploads that buffer, the body is the owner's own upload and the size check runs before anything is
stored, so buffering costs the owner memory rather than admitting anyone else's bytes. `/capture/share-target` is the
exception already recorded above: it asks for no principal, and its only bounds are the declared length, the 25 MiB per-share
limit, the MIME allowlist and the 128-bit handoff id.

Two routes declared a cap larger than the reader applied, so a body their own schema accepted answered 413:

| route                        | the schema declares                                          | the reader applied |
| ---------------------------- | ------------------------------------------------------------ | ------------------ |
| `POST /api/reading/ingest`   | 50 MiB of base64 EPUB (`reading/ingest/route.ts:30`, `:54`)  | 1 MiB (`:106`)     |
| `POST /api/backup/workspace` | 64 MiB of base64 archive (`backup/workspace/route.ts:34-35`) | 1 MiB (`:88`)      |

Both were over-strict, not holes: nothing was ever accepted that should not have been, and what a user saw was a workspace
backup that would not restore and an EPUB import that failed on any real book. Both are fixed in #3264, which also fixes four
more routes of the same shape found in the same sweep: `reader/documents/[id]/pages`, `reader/documents/[id]/text-layers`,
`tasks/import` and `tasks/import/commit`.

## What this map does not prove

- It does not prove a guard is correct, only that it is present and is the deciding call. A route can call
  `requirePrincipal` and still hand back another account's rows; this map would show it as owner-only, which
  it is.
- It does not cover the client. A page can call an owner-only route from a member's browser and render the
  403 as an empty state.
- It does not exercise a request. A guard that runs after the body is parsed, or one whose check depends on
  data the caller controls, is described here exactly as the code reads.
- It is one commit. The registry test keeps the shim tree and the handler modules in step, but nothing
  regenerates this map, so a route added after `b7c04114143ed59ec6c9ab365535245ccfd36b79` will not appear here.
