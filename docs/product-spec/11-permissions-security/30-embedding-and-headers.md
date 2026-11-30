# 11.30 Embedding a page somewhere else

People put links in other products, and those products try to render them. These entries decide which surfaces may be embedded, what a host may do with the frame, and where the answer is a refusal.

### PRM-340 Which surfaces may be embedded

- **Parent / sub-features:** children PRM-341 (allowlist), PRM-342 (embed token), PRM-347 (refusals)
- **What it does:** Only public surfaces may be embedded, and every authenticated surface refuses to render inside a frame.
- **Rules and edge cases:**
  - 1. Embeddable: a published page with a public link, a published collection, and a public profile. Nothing else.
  - 2. Refused by header: the app shell, the workspace, settings, the share dialog, any signed-in route, and the audit log.
  - 3. A public page whose link is turned off stops being embeddable at the same moment, with no separate switch.
  - 4. A page that is public but marked noindex is still embeddable, because indexing and embedding are different decisions.
  - 5. A page restricted to an email gate is not embeddable, because the gate needs a full page and a frame would break it.
  - 6. A test asserts that a signed-in route returns a frame refusal header and a public page does not.
- **Data:** `pages.embed_allowed` derived from link state, not stored separately.
- **API and events:** none.
- **UI:** The publish dialog states whether the page can be embedded.
- **Repo placement:** `apps/web/src/middleware.ts` (verified area), `packages/core/src/share/embed.ts` (new).
- **Dependencies:** PRM-030, PRM-200, PRM-210.
- **Acceptance:**
  - [ ] Three surfaces are embeddable.
  - [ ] Five are refused by header.
  - [ ] Turning the link off ends embeddability.
  - [ ] Noindex does not affect embedding.
  - [ ] Email-gated pages are not embeddable.
  - [ ] The header test exists.
- **Test plan:** handler tests per route class, manual script framing a page in a test host.
- **Sources:** our design.
- **Baseline:** `[ ]` no embed policy exists.
- **Arabic and RTL:** The publish dialog sentence is Arabic; embedded content keeps its own direction.

### PRM-341 The frame allowlist

- **Parent / sub-features:** parent PRM-340; children PRM-342 (token)
- **What it does:** A public page is embeddable only by hosts on a list the owner sets, and the default list is empty, which means no host at all.
- **Rules and edge cases:**
  - 1. The header is `frame-ancestors` with the listed origins, and an empty list means `frame-ancestors 'none'`.
  - 2. Origins are exact scheme, host and port; a wildcard subdomain entry is allowed only as `*.` and is shown as such in the UI.
  - 3. The list holds at most 20 origins, stated as a proposal, and the refusal names the cap.
  - 4. Changing the list takes effect on the next page load and does not require republishing.
  - 5. An owner can allow any host with a single switch, and the switch text says that any site may then frame the page.
  - 6. A test asserts the header value for empty, one, and wildcard cases.
- **Data:** `page_embeds` (new): `page_id`, `origin`, `created_at`.
- **API and events:** `PUT /api/pages/:id/embeds`; audit `page.embeds_changed` with the count.
- **UI:** The embed settings list with add, remove and the any-host switch.
- **Repo placement:** `packages/core/src/share/embed.ts` (new), `apps/web/src/server/handlers/pages/embeds/route.ts` (new).
- **Dependencies:** PRM-340, PRM-030.
- **Acceptance:**
  - [ ] Empty means none.
  - [ ] Origins are exact unless prefixed with a wildcard.
  - [ ] The cap is 20 by proposal.
  - [ ] Changes apply on next load.
  - [ ] The any-host switch is explicit.
  - [ ] The three header tests exist.
- **Test plan:** unit tests for header building, handler test for the cap.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Origins stay Latin; the switch and list labels are Arabic.

### PRM-342 An embed token instead of a bare link

- **Parent / sub-features:** parent PRM-341; children PRM-343 (sandbox)
- **What it does:** The embed snippet carries a token scoped to one page and one origin, so a copied frame URL does not work from another host.
- **Rules and edge cases:**
  - 1. The token is a signed value naming the page id, the allowed origin and an expiry of 30 days, stated as a proposal.
  - 2. A request whose `Origin` header does not match the token's origin is refused with `embed_origin_mismatch`, even when the header allowlist would permit it.
  - 3. The token is not a secret in the sense of granting access; it narrows where the page may render, and the page still needs to be public.
  - 4. Rotating the token invalidates old snippets, and the UI offers rotate with a warning that hosts must update.
  - 5. A token for a page that becomes private stops working immediately, because the page check runs first.
  - 6. A test asserts that a token minted for one origin is refused from another.
- **Data:** token is stateless and signed; `pages.embed_token_version` for rotation.
- **API and events:** `POST /api/pages/:id/embeds/token` returns the snippet; audit `page.embed_token_rotated`.
- **UI:** The snippet box with a copy button and the rotate action.
- **Repo placement:** `packages/core/src/share/embed.ts` (new).
- **Dependencies:** PRM-341, PRM-340.
- **Acceptance:**
  - [ ] The token names page, origin and expiry.
  - [ ] Origin mismatch is refused by name.
  - [ ] The token is not an access grant.
  - [ ] Rotation invalidates old snippets.
  - [ ] A private page refuses first.
  - [ ] The cross-origin test exists.
- **Test plan:** unit tests for signing and verification, handler test for rotation.
- **Sources:** our design; `packages/core/src/share-channels/engine.ts` uses a signed token prefix for invites, a different purpose (verified).
- **Baseline:** `[~]` signed token helpers exist in `packages/core/src/share-channels/engine.ts`; no embed token exists (verified).
- **Arabic and RTL:** The snippet is code and stays left to right; the copy label is Arabic.

### PRM-343 What the host page may do with the frame

- **Parent / sub-features:** parent PRM-342; children PRM-344 (referrer)
- **What it does:** The embed runs with a fixed sandbox and permissions policy, and the snippet states what the host gives up.
- **Rules and edge cases:**
  - 1. The iframe carries `sandbox` with `allow-scripts`, `allow-same-origin` omitted, and `allow-popups` off, so the embedded page cannot reach the host.
  - 2. Permissions policy disables camera, microphone, geolocation and clipboard read for the frame.
  - 3. The frame cannot navigate the top window, and any attempt is dropped rather than replaced by a warning.
  - 4. The embed cannot open a sign-in flow, because no authenticated surface is embeddable (PRM-347).
  - 5. The snippet includes a fixed height and a resize message contract, so the host can size the frame without scripting into it.
  - 6. A test asserts the sandbox attribute string and that a top-navigation attempt is ignored.
- **Data:** none.
- **API and events:** none.
- **UI:** The snippet with the attribute list and a short explanation per attribute.
- **Repo placement:** `apps/web/src/app/(public)/embed/[token]/page.tsx` (new), `packages/core/src/share/embed.ts` (new).
- **Dependencies:** PRM-342, PRM-340.
- **Acceptance:**
  - [ ] The sandbox string is fixed.
  - [ ] Four permissions are disabled.
  - [ ] Top navigation is dropped.
  - [ ] No sign-in inside a frame.
  - [ ] A resize contract exists.
  - [ ] The sandbox test exists.
- **Test plan:** unit test on the attribute string, manual script in a test host page.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The explanation lines are Arabic; the attribute list is code.

### PRM-344 Referrer policy for leaving a page

- **Parent / sub-features:** parent PRM-343; children PRM-340 (surfaces)
- **What it does:** A page sends a referrer policy that keeps the token and the path out of other sites' logs, and the policy is the same for embedded and normal views.
- **Rules and edge cases:**
  - 1. The policy is `strict-origin-when-cross-origin`, so a cross-site destination sees the origin and not the path or token.
  - 2. A link that leaves to another site opens with `rel="noopener noreferrer"` by default, and the noreferrer part is stated in the link editor.
  - 3. A page owner cannot weaken the policy below origin-only for cross-site destinations.
  - 4. Same-site navigation keeps the full path, because the destination is the same product and the path is not a leak.
  - 5. The token in an embed URL never appears in a destination referrer, and a test asserts the header value on a link click.
  - 6. A test asserts that a page cannot set a looser policy through a setting.
- **Data:** none.
- **API and events:** none.
- **UI:** The link editor's note about the referrer.
- **Repo placement:** `apps/web/src/middleware.ts` (verified area).
- **Dependencies:** PRM-343, PRM-030.
- **Acceptance:**
  - [ ] The policy is strict-origin-when-cross-origin.
  - [ ] Leaving links carry noreferrer by default.
  - [ ] No looser option exists.
  - [ ] Same-site keeps the path.
  - [ ] The token never leaks in a referrer.
  - [ ] The header test exists.
- **Test plan:** handler test for the header, manual script clicking out from an embedded page.
- **Sources:** our design.
- **Baseline:** `[ ]` no explicit policy exists.
- **Arabic and RTL:** The note is Arabic; URLs stay as written.

### PRM-345 The app shell's content security policy

- **Parent / sub-features:** parent PRM-340
- **What it does:** The signed-in app runs under a policy that allows only its own scripts and styles, with inline script allowed only through a per-request nonce.
- **Rules and edge cases:**
  - 1. `script-src` allows self and the nonce, and no third-party script host, because a single added host would be a permanent hole.
  - 2. `object-src` and `base-uri` are `'none'`, so an injected base tag cannot redirect relative URLs.
  - 3. `connect-src` allows the API origin and the realtime endpoint, and nothing else.
  - 4. `img-src` allows self, data and a fixed list of avatar hosts.
  - 5. A violation is reported to an endpoint on our own origin, and the report body is logged without cookies or query strings.
  - 6. A test asserts the policy string for the app shell and that a violation report is accepted only from our origin.
- **Data:** none.
- **API and events:** `POST /api/csp-report` accepts reports, rate limited per address.
- **UI:** none.
- **Repo placement:** `apps/web/src/middleware.ts` (verified area).
- **Dependencies:** PRM-340.
- **Acceptance:**
  - [ ] No third-party script host.
  - [ ] object-src and base-uri are none.
  - [ ] connect-src is two origins.
  - [ ] img-src has a fixed list.
  - [ ] Reports go to our own endpoint.
  - [ ] The policy test exists.
- **Test plan:** handler test on the header, unit test on the report parser.
- **Sources:** our design.
- **Baseline:** `[ ]` no explicit policy exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-346 Cookies on an embedded request

- **Parent / sub-features:** parent PRM-340; children PRM-347 (refusals)
- **What it does:** An embedded page needs no cookie, and the product never asks a browser to accept a third-party cookie to make an embed work.
- **Rules and edge cases:**
  - 1. Session cookies are `SameSite=Lax` and never `None`, so they are not sent in a third-party frame.
  - 2. The embed route issues no cookie at all, which means a browser that blocks third-party cookies still renders it.
  - 3. An embed that would need a session (for example a comment box) is not offered, rather than offering a broken one.
  - 4. The visit count for an embedded view is recorded without a cookie, using the same daily bucket as PRM-332.
  - 5. A test asserts that an embed response carries no `Set-Cookie` header.
  - 6. A test asserts that a signed-in request inside a frame is refused rather than downgraded to anonymous.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/middleware.ts` (verified area).
- **Dependencies:** PRM-340, PRM-332, PRM-030.
- **Acceptance:**
  - [ ] Session cookies are Lax.
  - [ ] The embed route sets no cookie.
  - [ ] No cookie-dependent embed feature exists.
  - [ ] Counting uses no cookie.
  - [ ] No Set-Cookie on embed.
  - [ ] The framed-sign-in refusal test exists.
- **Test plan:** handler tests for headers, manual script with third-party cookies blocked.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-347 Refusing an authenticated surface in a frame

- **Parent / sub-features:** parent PRM-340; children PRM-346 (cookies)
- **What it does:** Any signed-in route answers a framed request with a refusal page that explains itself and offers to open in a new tab.
- **Rules and edge cases:**
  - 1. The refusal is a page, not a blank frame, and it names the reason in one sentence.
  - 2. The page offers a link that opens the same URL in a new tab, with the original path preserved.
  - 3. The refusal does not leak whether the resource exists to an unauthenticated frame, and returns the same page for both cases.
  - 4. The response status is 200 with the refusal page, because a 403 in a frame renders as a browser error with no explanation.
  - 5. A test asserts the refusal page for a signed-in route and that the new-tab link keeps the path.
  - 6. A test asserts the same page is returned for a nonexistent path.
- **Data:** none.
- **API and events:** none.
- **UI:** The refusal page with one sentence and one button.
- **Repo placement:** `apps/web/src/app/(frame-refused)/page.tsx` (new).
- **Dependencies:** PRM-340, PRM-346.
- **Acceptance:**
  - [ ] A page, not a blank frame.
  - [ ] A new-tab link keeps the path.
  - [ ] Existence is not leaked.
  - [ ] Status is 200.
  - [ ] The path test exists.
  - [ ] The nonexistent-path test exists.
- **Test plan:** handler tests for both paths, manual script framing a workspace URL.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The sentence and button are Arabic, and the button sits at the reading start.

### PRM-348 When a host says the embed is broken

- **Parent / sub-features:** parent PRM-343; children PRM-342 (token)
- **What it does:** A host can report a broken embed with the facts needed to diagnose it, and the report never carries the page content.
- **Rules and edge cases:**
  - 1. The report carries the page id, the token version, the origin, the browser family and the refusal code if there was one.
  - 2. The report is available from the refusal page inside the frame, so a host visitor can send it without leaving.
  - 3. The owner sees reports grouped by origin, with counts and the most recent code.
  - 4. The report never includes the page body, the title or the query string.
  - 5. A report rate is capped per page per hour, stated as a proposal, and the cap is stated in the response.
  - 6. A test asserts that a report with a query string in the referrer strips it.
- **Data:** `embed_reports` (new): `page_id`, `origin`, `code`, `browser_family`, `created_at`.
- **API and events:** `POST /api/embeds/report`; audit `page.embed_reported` aggregated hourly.
- **UI:** The owner's embed settings show the grouped reports.
- **Repo placement:** `packages/core/src/share/embed.ts` (new), `apps/web/src/server/handlers/embeds/report/route.ts` (new).
- **Dependencies:** PRM-343, PRM-342, PRM-334.
- **Acceptance:**
  - [ ] Five fields are collected.
  - [ ] Reporting is possible from inside the frame.
  - [ ] Owner sees grouped counts.
  - [ ] No body, title or query string.
  - [ ] The hourly cap is a proposal.
  - [ ] The strip test exists.
- **Test plan:** handler test for the report body, unit test for query stripping.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal page button is Arabic; browser family names are a fixed Arabic list.

### PRM-349 What embedding cannot protect

- **Parent / sub-features:** parent PRM-340
- **What it does:** The spec states the risks embedding leaves open, so an owner choosing to embed knows what they accept.
- **Rules and edge cases:**
  - 1. A host page can screenshot the frame, and nothing in the frame can prevent that.
  - 2. A host page can overlay content on the frame, and the frame cannot detect a clickjacking overlay from the outside.
  - 3. A host page can read nothing from the frame, but it can measure whether the frame loaded and how it resized.
  - 4. A host that proxies the page through its own server defeats the origin check, and the spec says the check is on the browser's report of origin.
  - 5. A page embedded on an allowlisted host is still public content, so the allowlist is about placement, not about access.
  - 6. A test asserts that the limits text lists these five items and that the publish dialog links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the embed settings, linked from the publish dialog.
- **Repo placement:** `packages/core/src/share/embed.ts` (new).
- **Dependencies:** PRM-340, PRM-343, PRM-341.
- **Acceptance:**
  - [ ] Screenshotting is stated.
  - [ ] Overlay is stated.
  - [ ] Load and resize observation is stated.
  - [ ] Proxying is stated.
  - [ ] The allowlist is placement, not access.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming the host's capability.
