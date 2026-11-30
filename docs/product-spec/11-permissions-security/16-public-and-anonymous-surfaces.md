# 11.16 Public and anonymous surfaces

A published page is read by people the workspace will never meet. These entries set what an anonymous visitor gets, what the page leaves behind, and how it stops being public.

### PRM-200 Publishing is a separate act

- **Parent / sub-features:** children PRM-201 (visitor scope), PRM-206 (unpublish), PRM-209 (public API)
- **What it does:** A page becomes public only through an explicit publish action on a page that is already shareable, and the state is stored as its own fact rather than inferred from a link.
- **Rules and edge cases:**
  - 1. Publishing requires the page to have an active share first, so a page cannot be published without passing the sharing rules.
  - 2. The publish action records who did it, when, and which domain serves it.
  - 3. The public URL is separate from the share link, so revoking a share link does not silently keep a public page up and unpublishing does not break existing share links.
  - 4. The publish dialog states that the page is readable by anyone with the address, in one sentence.
  - 5. A workspace policy (PRM-114) can block publishing entirely, and the action is then absent rather than disabled.
  - 6. Unpublishing is one action, takes effect on the next request, and is recorded like publishing.
- **Data:** `publications` (new): `id`, `item_id`, `published_by`, `published_at`, `domain`, `unpublished_at`.
- **API and events:** `POST /api/items/:id/publish`, `DELETE /api/items/:id/publish`; audit `item.published`, `item.unpublished`.
- **UI:** A publish action in the share menu with the one-sentence warning.
- **Repo placement:** `apps/web/src/app/(app)/items/[id]/share/`, `packages/core/src/publishing/index.ts` (new).
- **Dependencies:** PRM-010, PRM-013, PRM-114.
- **Acceptance:**
  - [ ] Publishing requires an active share.
  - [ ] Actor, time and domain are recorded.
  - [ ] The public URL is separate from the share link.
  - [ ] The warning is one sentence.
  - [ ] A blocking policy removes the action.
  - [ ] Unpublishing takes effect on the next request.
- **Test plan:** integration test per rule, manual script (publish, revoke the share, confirm the page state).
- **Sources:** our design.
- **Baseline:** `[ ]` publishing is a flag on the share link today.
- **Arabic and RTL:** The warning sentence is Arabic and names the address as a link, not as a word for public.

### PRM-201 What an anonymous visitor sees

- **Parent / sub-features:** children PRM-201.1 (allowed), PRM-201.2 (denied), PRM-201.3 (no identity)
- **What it does:** An anonymous visitor reads the published page and its published sub-pages, and can do nothing else.
- **Rules and edge cases:**
  - 1. Allowed: read the page, follow published sub-pages, use in-page anchors, and open a published attachment inline.
  - 2. Denied: comments, mentions, reactions, copying a block link to an unpublished page, search, export, and any write.
  - 3. No identity is created, so there is no profile, no cookie for a person and no session.
  - 4. A link to an unpublished sub-page returns not-found, not a login prompt.
  - 5. A published database renders read-only with its published views only, and a view not marked published is not-found.
  - 6. The visitor's own data is never requested, and no field asks for an address.
- **Data:** reads `publications`.
- **API and events:** the public read route resolves the publication before any content.
- **UI:** The read-only public view with no authoring chrome.
- **Repo placement:** `apps/web/src/app/(public)/p/[slug]/` (new), `packages/core/src/publishing/read.ts` (new).
- **Dependencies:** PRM-200, PRM-100, PRM-030.
- **Acceptance:**
  - [ ] Four allowed actions.
  - [ ] Six denied actions.
  - [ ] No identity or person cookie.
  - [ ] Unpublished sub-pages are not-found.
  - [ ] Only published views render.
  - [ ] No address is requested.
- **Test plan:** integration test per denied action, manual script (visit as an anonymous browser with cookies cleared).
- **Sources:** our design; `PERMISSION_IDS` in `packages/core/src/permissions/index.ts` is the capability set the anonymous principal is checked against.
- **Baseline:** `[ ]` no publication table.
- **Arabic and RTL:** The public view follows the page's own direction setting, and the not-found sentence is Arabic.

### PRM-202 Embeds are isolated

- **Parent / sub-features:** children PRM-202.1 (frame policy), PRM-202.2 (cookies), PRM-202.3 (allowlist)
- **What it does:** An embed of a published page runs in a frame with a stated allowlist, sends no cookies, and cannot reach the host page.
- **Rules and edge cases:**
  - 1. The embed response sets a frame policy that allows only the domains the workspace lists, and a workspace with no list allows none.
  - 2. The embed response carries no session cookie and does not set one.
  - 3. The frame cannot navigate the host page and cannot open a popup, which the sandbox attribute enforces.
  - 4. The embed reads only the published page and never a share link target, so an embed cannot be used to bypass PRM-200.
  - 5. The allowlist is editable by owners and each change is audited with the previous list.
  - 6. A page that is unpublished stops rendering in every existing embed on the next request.
- **Data:** `publications.frame_allowlist` (new column, text array).
- **API and events:** the embed route; audit `publication.allowlist_changed`.
- **UI:** An allowlist editor with one domain per line.
- **Repo placement:** `apps/web/src/app/(public)/embed/[slug]/` (new), `packages/core/src/publishing/embed.ts` (new).
- **Dependencies:** PRM-200, PRM-201, PRM-057.
- **Acceptance:**
  - [ ] Frame policy follows the allowlist.
  - [ ] No cookies in the embed.
  - [ ] Sandbox blocks navigation and popups.
  - [ ] Embeds cannot target share links.
  - [ ] Allowlist changes are audited.
  - [ ] Unpublish stops every embed.
- **Test plan:** manual script with a fixture host page, integration test on the frame policy header.
- **Sources:** our design.
- **Baseline:** `[ ]` no embed route.
- **Arabic and RTL:** The allowlist editor is Arabic with domains entered in Latin script.

### PRM-203 Search engine indexing

- **Parent / sub-features:** children PRM-203.1 (defaults), PRM-203.2 (robots), PRM-203.3 (removal)
- **What it does:** A share link is never indexed, a published page is indexed only when the owner allows it, and the response headers say which applies.
- **Rules and edge cases:**
  - 1. Share links always return a noindex directive, regardless of workspace settings.
  - 2. A published page defaults to noindex and can be switched to indexed per publication.
  - 3. The indexed state also writes a sitemap entry, and the noindex state removes it on the next build.
  - 4. A workspace policy can forbid indexing, and the per-publication switch then cannot be turned on.
  - 5. Switching to noindex does not remove a page already indexed; the dialog says removal needs the search engine's own tool and offers the exact URL to submit.
  - 6. The headers are set on the response, not only in the page, so a crawler that ignores the meta tag still sees the directive.
- **Data:** `publications.indexable` (new column).
- **API and events:** the public route sets headers; audit `publication.indexing_changed`.
- **UI:** A per-publication switch with the removal note.
- **Repo placement:** `apps/web/src/app/(public)/`, `packages/core/src/publishing/robots.ts` (new).
- **Dependencies:** PRM-200, PRM-114, PRM-201.
- **Acceptance:**
  - [ ] Share links are always noindex.
  - [ ] Published pages default to noindex.
  - [ ] Sitemap follows the state.
  - [ ] A policy can forbid indexing.
  - [ ] The removal limitation is stated with the URL.
  - [ ] Headers are set on the response.
- **Test plan:** integration test on the headers, manual script (curl both surfaces and read the headers).
- **Sources:** our design.
- **Baseline:** `[ ]` no header control.
- **Arabic and RTL:** The removal note is Arabic and includes the URL as a copyable field.

### PRM-204 Print and reader view

- **Parent / sub-features:** children PRM-204.1 (print), PRM-204.2 (reader), PRM-204.3 (no extra data)
- **What it does:** A published page prints cleanly, and neither the print stylesheet nor a reader mode exposes anything the page did not already show.
- **Rules and edge cases:**
  - 1. The print stylesheet removes navigation, share controls and the workspace name, and keeps the content and the publish date.
  - 2. A reader mode exists only if the platform provides one; the page adds no separate reader view.
  - 3. Neither path adds author emails, internal ids or edit history.
  - 4. A page with an embedded database prints the published view's visible rows only, capped at 500 rows with a note when the cap applies.
  - 5. The print view of an unpublished page is not-found, since it goes through the same resolution.
  - 6. The print date is the publish date, not the current date, so a printed copy is not misdated.
- **Data:** no new table.
- **API and events:** none.
- **UI:** The print stylesheet and the row cap note.
- **Repo placement:** `apps/web/src/app/(public)/`, stylesheet with the print rules.
- **Dependencies:** PRM-201, PRM-203.
- **Acceptance:**
  - [ ] The print sheet strips navigation and keeps content and date.
  - [ ] No separate reader view is added.
  - [ ] No emails, ids or history appear.
  - [ ] Database print is capped at 500 rows with a note.
  - [ ] Unpublished print is not-found.
  - [ ] The date is the publish date.
- **Test plan:** manual script (print preview a published page with a database), integration test on the cap.
- **Sources:** our design.
- **Baseline:** `[ ]` no print stylesheet for public pages.
- **Arabic and RTL:** The printed page follows the page direction and the cap note is Arabic.

### PRM-205 Feeds

- **Parent / sub-features:** children PRM-205.1 (opt-in), PRM-205.2 (token), PRM-205.3 (revocation)
- **What it does:** A workspace can offer a feed of its published pages, and the feed URL carries a token the owner can revoke.
- **Rules and edge cases:**
  - 1. Feeds are off by default and are enabled per workspace by an owner.
  - 2. The feed URL contains a random token of at least 32 characters, so the feed is not enumerable.
  - 3. The feed lists only published pages, with title, publish date and a link, and no content body.
  - 4. Revoking the token issues a new URL and the old URL returns not-found, which the dialog states before confirming.
  - 5. A feed never includes an unpublished page, and unpublishing removes it from the next fetch.
  - 6. The feed response sets no cookie and is cacheable for at most 15 minutes.
- **Data:** `feeds` (new): `id`, `workspace_id`, `token_hash`, `created_by`, `revoked_at`.
- **API and events:** `GET /api/feeds/:token`, `POST /api/workspaces/:id/feeds`; audit `feed.created`, `feed.revoked`.
- **UI:** A feed settings row with the URL and a revoke action.
- **Repo placement:** `apps/web/src/app/(public)/feed/[token]/` (new), `packages/core/src/publishing/feed.ts` (new).
- **Dependencies:** PRM-200, PRM-203, PRM-017.
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Tokens are at least 32 characters and stored hashed.
  - [ ] Only title, date and link are included.
  - [ ] Revocation rotates the URL and states the consequence.
  - [ ] Unpublished pages drop out.
  - [ ] No cookie and a 15 minute cache at most.
- **Test plan:** integration test on revocation, manual script (fetch the feed before and after unpublishing).
- **Sources:** our design.
- **Baseline:** `[ ]` no feeds.
- **Arabic and RTL:** Titles in the feed are as authored and the feed itself carries no interface text.

### PRM-206 Unpublishing and caches

- **Parent / sub-features:** children PRM-206.1 (propagation), PRM-206.2 (cache), PRM-206.3 (copies)
- **What it does:** Unpublishing stops new reads within one cache lifetime, and the dialog says plainly that copies already taken cannot be recalled.
- **Rules and edge cases:**
  - 1. The unpublish takes effect on the next request to the origin, and cached copies live at most 15 minutes.
  - 2. The dialog states the 15 minute window and that search engines and archives may keep copies.
  - 3. The app sends no recall request to third parties, because it has no standing to do so.
  - 4. A republish creates a new publication row and a new URL, so old links stay dead rather than reviving.
  - 5. The unpublish event is audited with the actor and time.
  - 6. Embeds and feeds stop resolving immediately at the origin, so the remaining window is only cached copies.
- **Data:** `publications.unpublished_at`.
- **API and events:** the unpublish route; audit `item.unpublished`.
- **UI:** The confirmation with the window and the copy note.
- **Repo placement:** `apps/web/src/app/(app)/items/[id]/share/`, `packages/core/src/publishing/index.ts`.
- **Dependencies:** PRM-200, PRM-202, PRM-205.
- **Acceptance:**
  - [ ] Propagation is at most one cache lifetime.
  - [ ] The window and the copy limit are stated.
  - [ ] No third-party recall is attempted.
  - [ ] Republishing makes a new URL.
  - [ ] The event is audited.
  - [ ] Embeds and feeds stop at the origin.
- **Test plan:** integration test on the cache header, manual script (unpublish and refetch).
- **Sources:** our design.
- **Baseline:** `[ ]` no unpublish flow.
- **Arabic and RTL:** The confirmation is two Arabic sentences with a two-word confirm label.

### PRM-207 Anonymous rate limits

- **Parent / sub-features:** children PRM-207.1 (limits), PRM-207.2 (bots), PRM-207.3 (no challenge)
- **What it does:** Public reads are rate limited per address with a generous ceiling, and a client over the ceiling is throttled rather than challenged with a puzzle.
- **Rules and edge cases:**
  - 1. The limit is 600 public page requests per hour per address (`proposal`), with a burst of 60 in a minute.
  - 2. A client over the limit gets 429 with a retry time (PRM-162) and no captcha, because a captcha would break readers and feeds.
  - 3. A declared feed reader user agent is not treated differently, since the token already scopes the feed.
  - 4. A known-bad address range can be blocked by the operator, and the block returns the not-found page rather than a block page, so the surface does not advertise itself.
  - 5. The limiter is keyed on the address and never on a cookie, since there is no identity.
  - 6. The limits do not apply to a published page's own subresources beyond a single request each.
- **Data:** limiter store.
- **API and events:** 429 with `Retry-After`.
- **UI:** The not-found page for blocked ranges.
- **Repo placement:** `packages/core/src/publishing/limits.ts` (new).
- **Dependencies:** PRM-160, PRM-162, PRM-201.
- **Acceptance:**
  - [ ] The hourly and burst limits are stated.
  - [ ] Throttling, not a captcha.
  - [ ] Feeds are not special-cased.
  - [ ] Blocked ranges see not-found.
  - [ ] Keying is address only.
  - [ ] Subresources are not multiplied.
- **Test plan:** integration test on the burst limit, manual script (curl in a loop).
- **Sources:** our design.
- **Baseline:** `[ ]` no public limiter.
- **Arabic and RTL:** The not-found page is Arabic and says nothing about a block.

### PRM-208 Reporting abuse of a public page

- **Parent / sub-features:** children PRM-208.1 (route), PRM-208.2 (handling), PRM-208.3 (no auto-takedown)
- **What it does:** Any visitor can report a published page, the report reaches the workspace owners, and nothing is taken down automatically.
- **Rules and edge cases:**
  - 1. The report form asks for a reason from a fixed list and an optional free text, and no address is required.
  - 2. The report goes to the workspace owners and to the operator address, and the reporter sees a confirmation without a case number, since there is no account to track it.
  - 3. A report never includes the reporter's address in the copy sent to the workspace, so a reporter cannot be identified by the owner.
  - 4. Reports are rate limited per address to 5 per hour.
  - 5. No automatic takedown exists, because a false report would be a censorship path.
  - 6. The operator can unpublish a page under its own policy, and that action is recorded as an operator action, distinct from the owner's.
- **Data:** `abuse_reports` (new): `id`, `publication_id`, `reason`, `text`, `created_at`, `handled_at`, `handled_by`.
- **API and events:** `POST /api/public/report`; audit `abuse.reported`, `abuse.handled`.
- **UI:** A report link in the public footer and a queue for owners.
- **Repo placement:** `apps/web/src/app/(public)/`, `apps/web/src/app/(admin)/reports/` (new).
- **Dependencies:** PRM-200, PRM-118, PRM-161.
- **Acceptance:**
  - [ ] Fixed reason list, no address required.
  - [ ] Owners and operator both receive it.
  - [ ] The reporter's address is not forwarded.
  - [ ] 5 reports per hour per address.
  - [ ] No automatic takedown.
  - [ ] Operator actions are recorded as operator actions.
- **Test plan:** integration test on the rate limit, manual script (submit a report and read the queue).
- **Sources:** our design.
- **Baseline:** `[ ]` no report path.
- **Arabic and RTL:** The form is Arabic with the reason list as radio options and the free text as a plain textarea.

### PRM-209 Public read API

- **Parent / sub-features:** children PRM-209.1 (scope), PRM-209.2 (auth), PRM-209.3 (shape)
- **What it does:** Published content can be read through a public endpoint that needs no credentials and returns only what the public page shows.
- **Rules and edge cases:**
  - 1. The endpoint resolves a publication id and returns the page as a block tree, with no author ids, no internal ids beyond the publication id, and no edit history.
  - 2. No credentials are accepted; a request with a session cookie is treated as anonymous rather than upgraded, so the response cannot differ per person.
  - 3. The response is cacheable for at most 15 minutes with the same cache behavior as the page.
  - 4. A published database returns its published view's visible rows up to 500 with the same cap note as print.
  - 5. An unpublished publication returns 404 with the same body as an unknown id, so the endpoint does not confirm what once existed.
  - 6. The endpoint is rate limited like the page (PRM-207) and shares the same bucket.
- **Data:** reads `publications`.
- **API and events:** `GET /api/public/pages/:publicationId`.
- **UI:** none.
- **Repo placement:** `apps/web/src/app/api/public/pages/`, `packages/core/src/publishing/read.ts`.
- **Dependencies:** PRM-201, PRM-204, PRM-207.
- **Acceptance:**
  - [ ] The shape excludes author ids and history.
  - [ ] Sessions are not upgraded.
  - [ ] Caching matches the page.
  - [ ] The database cap matches print.
  - [ ] Unpublished and unknown are identical.
  - [ ] The bucket is shared with the page.
- **Test plan:** integration test with a session cookie and with an unknown id, manual script (compare the API and the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no public read endpoint.
- **Arabic and RTL:** Content keeps the page direction; error bodies are Arabic like the not-found page.
