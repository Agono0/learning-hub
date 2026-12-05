# 52.2 Shared channel join page

**Status:** reachable - `apps/web/app/shared/join/page.tsx` exists and the import graph reaches it; `apps/web/tests/share-channels-manifest-route.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/shared/join/page.tsx` (60 lines, read in full) and `apps/web/src/components/share/JoinFlow.tsx` (203 lines, read in full), with the action names confirmed in `apps/web/src/server/handlers/share-channels/route.ts`.

### SLK-103 Join page shell: link parsing and the incomplete-link state

- **Parent / sub-features:** area 52 share-link recipient pages. Children SLK-104.
- **What it does:** `/shared/join?v=2&c=<channel>&h=<host>#t=<token>` is the landing page for share links. It parses the channel id and host from the query and the invite token from the URL fragment, then hands all three to the join flow.
- **Rules and edge cases:**
  1. The invite token travels in the fragment (`#t=`), which never leaves the browser in a request URL; the page reads `window.location.hash` once on mount and trims it, treating an empty value as no token.
  2. The channel id comes from query param `c` and the host from `h` (empty host becomes null, letting the flow fall back to this origin); the version param `v` is not read by the page.
  3. A missing channel id renders the "This link is incomplete" Panel with a warning Callout telling the visitor to ask for a fresh link, plus a link back to `/shared`; the join flow is never mounted.
  4. The header sets the privacy expectation in one line: preview what you would get, then join, and nothing is copied until Join is pressed.
  5. The page is a query-and-fragment page rather than a route segment for the same static-export reason as SLK-101, and sits behind a Suspense boundary with a null fallback.
- **Data:** `channelId`, `host`, `token` parsed from the URL.
- **API and events:** none directly.
- **UI:** `PageHeader`, the incomplete-link Panel.
- **Repo placement:** `apps/web/app/shared/join/page.tsx` (`JoinPageInner`, token effect lines 22 to 26).
- **Dependencies:** SLK-104; `appOrigin` in `apps/web/src/lib/share-links.ts`.
- **Acceptance:**
  - [ ] A link without `c` shows the incomplete-link panel and mounts no flow.
  - [ ] The token is read from the fragment only, never from the query.
  - [ ] An empty `h` passes null as the host.
- **Test plan:** component test with mocked `useSearchParams` and a set `location.hash`.
- **Sources:** repo verified at 6324989: `apps/web/app/shared/join/page.tsx` (read in full, 60 lines).
- **Baseline:** [x] implemented: the shell ships.
- **Arabic and RTL:** the incomplete-link copy is English literals.

### SLK-104 JoinFlow: gated preview, subscribe and deck import

- **Parent / sub-features:** SLK-103. Children: none.
- **What it does:** The flow opens the channel in stages (loading, error, ready, joining, joined): it fetches the manifest through the server's pinned outbound fetch, checks the invite gate before showing anything, previews the channel, and only writes when the visitor presses Join. After joining, the material can be imported as a deck.
- **Rules and edge cases:**
  1. Load posts `action: 'fetch-manifest'` with the host, channel id and optional invite token to `/api/share-channels`; the handler fetches through `HttpChannelTransport` with connect-time address pinning and maps transport errors to 404, 403, 422 or 502. A null manifest becomes the error "That channel was not found on its host."
  2. The access check (`action: 'check-access'`) runs after the fetch; a denied check sets the gate message (or the default "This channel needs an invite.") and disables the Join button while still showing the preview.
  3. The preview shows the author, current version, a visibility Badge ("Invite only" or "Anyone with the link"), the item count with correct singular, and up to 5 item titles with an "and N more" line; a neutral Callout promises that joining copies the material and that notes, schedule and progress stay the visitor's own.
  4. Join posts `action: 'subscribe'`; a failure containing "already subscribed" (case-insensitive) is treated as success. The error state offers a "Try again" button that re-runs the whole load.
  5. After joining, "Add it to my decks now" posts `action: 'import'` and confirms with the created deck name; a failed import shows its error without leaving the joined state.
  6. With no host param and no `appOrigin()`, the flow stops at the error "This window has no web address to fetch the channel from."
- **Data:** `ChannelManifestView`; stage union; gate and message strings.
- **API and events:** `POST /api/share-channels` actions `fetch-manifest`, `check-access`, `subscribe`, `import` (one `shareAction` call shape).
- **UI:** the preview Panel with badges, item peek, gate and message Callouts, and the joined block with the success Callout and deck button.
- **Repo placement:** `apps/web/src/components/share/JoinFlow.tsx`; `apps/web/src/components/share/api.ts`; handler cases in `apps/web/src/server/handlers/share-channels/route.ts` (`fetch-manifest` lines 320 to 349, `subscribe` line 442, `import` line 561).
- **Dependencies:** SLK-103; folder 11-permissions-security for invite policy; `packages/core/src/share*` for the manifest model.
- **Acceptance:**
  - [ ] A denied access check disables Join and shows the gate message.
  - [ ] An "already subscribed" failure still lands on the joined state.
  - [ ] No fetch or write happens before the flow mounts, and no write before Join is pressed.
- **Test plan:** component test with a mocked `shareAction` covering the gated, already-subscribed and import-failure paths.
- **Sources:** repo verified at 6324989: `apps/web/src/components/share/JoinFlow.tsx` (read in full), `apps/web/src/server/handlers/share-channels/route.ts` (action cases and the `fetch-manifest` transport block).
- **Baseline:** [x] implemented: the flow ships.
- **Arabic and RTL:** manifest titles and item previews keep their own script; the stage copy and Callouts are English literals.
