# 11.51 Browser hardening for the web app

Most of the web app's protection is set by headers before any code runs. These entries fix those headers, what each one buys, and what breaks if it is loosened.

### PRM-550 One policy, served from one place

- **Parent / sub-features:** children PRM-551 (framing), PRM-552 (cookies), PRM-553 (referrer), PRM-559 (limits)
- **What it does:** Every security header is set in one middleware, and a route cannot opt out except by a written exception in the same file.
- **Rules and edge cases:**
  - 1. The headers are set in one middleware applied to every response, including error responses.
  - 2. An exception is a named route pattern with a comment and a reason, listed in one array, and a test asserts the list has at most five entries.
  - 3. The header set is asserted by a test that fetches a normal page, an error page, a static asset, and an API response.
  - 4. The headers are set on the response, not injected by client script, so they cannot be skipped by a failed script load.
  - 5. A header value that comes from configuration is validated at start, and a bad value stops the process rather than serving a weaker policy.
  - 6. The middleware adds the headers before the handler runs, so a thrown error still carries them.
  - 7. The policy is versioned in the repo, and a change requires a review note naming the reason.
- **Data:** the header set in one module and the exception array.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/middleware/security-headers.ts` (new).
- **Dependencies:** PRM-551, PRM-552, PRM-553.
- **Acceptance:**
  - [ ] One middleware sets all headers.
  - [ ] Error responses carry them.
  - [ ] The exception array is capped at five.
  - [ ] The four surface test exists.
  - [ ] Config values are validated at start.
  - [ ] Headers are added before the handler.
  - [ ] A change needs a review note.
- **Test plan:** a header presence test per surface, a bad config start test.
- **Sources:** our design.
- **Baseline:** `[ ]` no security header middleware exists.
- **Arabic and RTL:** Developer facing, English only.

### PRM-551 Framing and embedding

- **Parent / sub-features:** parent PRM-550; children PRM-300
- **What it does:** The app cannot be framed by another origin, and the one embedding feature uses a stated allow list instead.
- **Rules and edge cases:**
  - 1. Every page sends a frame ancestors policy of self, and a legacy frame options header of same origin for older browsers.
  - 2. The embedding feature for public items uses a separate route that sends a frame ancestors policy naming only the domains an owner added.
  - 3. The embedding route refuses to render when the allow list is empty, rather than falling back to any origin.
  - 4. The embed route never carries the person's session, so a framed page cannot act as the person.
  - 5. A frame busting script is not used as the protection, because a script can be blocked and the header cannot.
  - 6. The embed route's response includes no cookies and no storage access, and a test asserts the absence.
  - 7. An owner's allow list entry is a host name, matched exactly, with no wildcard, so a lookalike domain cannot match.
- **Data:** an embed allow list per workspace with exact host names.
- **API and events:** none.
- **UI:** The embed allow list in the share settings.
- **Repo placement:** `apps/web/src/middleware/security-headers.ts` (new).
- **Dependencies:** PRM-550, PRM-290, PRM-300.
- **Acceptance:**
  - [ ] Every page sends frame ancestors self.
  - [ ] The legacy header is also sent.
  - [ ] The embed route uses the allow list only.
  - [ ] An empty list refuses to render.
  - [ ] No session on the embed route.
  - [ ] No frame busting script is the protection.
  - [ ] No cookies or storage on the embed route.
- **Test plan:** a framing test per route, an empty list test, a cookie absence test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The allow list shows host names in Latin characters left to right.

### PRM-552 Cookies and session storage

- **Parent / sub-features:** parent PRM-550; children PRM-350
- **What it does:** Session cookies are as narrow as the product allows, and no token is stored where script can read it.
- **Rules and edge cases:**
  - 1. Session cookies are http only, secure, and same site lax, with the strict option available for an enterprise workspace.
  - 2. The cookie path is the app root and the domain is the exact host, with no parent domain cookie.
  - 3. The session cookie carries no personal data, only an opaque id.
  - 4. No access token is stored in local storage or in a readable cookie, and a test scans the storage keys for token shaped values.
  - 5. A cross site request that changes state needs a token, so same site lax is not the only defence.
  - 6. The cookie lifetime is the session's lifetime, and a session that is ended server side invalidates the cookie at the next request.
  - 7. The cookie names carry no version or environment marker that reveals the stack.
- **Data:** cookie attributes in one constant.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/session-cookie.ts` (new).
- **Dependencies:** PRM-350, PRM-550.
- **Acceptance:**
  - [ ] The three attributes are set.
  - [ ] The strict option exists for enterprise.
  - [ ] The exact host is used.
  - [ ] The cookie carries an opaque id only.
  - [ ] The storage scan test exists.
  - [ ] A state changing cross site request needs a token.
  - [ ] The cookie names carry no markers.
- **Test plan:** a cookie attribute test, a storage scan test, a cross site request test.
- **Sources:** our design.
- **Baseline:** `[ ]` no session cookie module exists.
- **Arabic and RTL:** Developer facing, English only.

### PRM-553 Referrer and outbound links

- **Parent / sub-features:** parent PRM-550
- **What it does:** A person's workspace and item ids do not travel to other sites through the referrer header.
- **Rules and edge cases:**
  - 1. Every page sends a referrer policy of strict origin when cross origin, and no referrer for a downgrade.
  - 2. An outbound link opens with noopener and noreferrer, so the target gets no window handle and no referrer.
  - 3. A link to a known external site in item content is marked as external and gets the same attributes automatically.
  - 4. The app never builds a URL that contains an item id in the path of an external link, and a test scans rendered links for ids in external hrefs.
  - 5. The share page for a public item sends no referrer at all, so a visitor's next click reveals nothing about the share.
  - 6. Analytics, if any, is same origin and never receives a full URL with an id.
  - 7. The referrer policy is asserted by a test on the four surfaces, alongside the other headers.
- **Data:** none new.
- **API and events:** none.
- **UI:** The external link marker.
- **Repo placement:** `apps/web/src/middleware/security-headers.ts` (new).
- **Dependencies:** PRM-550, PRM-300, PRM-170.
- **Acceptance:**
  - [ ] The referrer policy is set.
  - [ ] Outbound links carry both attributes.
  - [ ] External links in content are marked and get them.
  - [ ] No item ids in external hrefs, with a test.
  - [ ] The share page sends no referrer.
  - [ ] Analytics never receives an id.
  - [ ] The policy is asserted on four surfaces.
- **Test plan:** a header test, a rendered link scan, a share page header test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Developer facing, English only.

### PRM-554 Content security policy

- **Parent / sub-features:** parent PRM-550
- **What it does:** The content security policy blocks inline script and unknown origins, and it is enforced rather than reported only.
- **Rules and edge cases:**
  - 1. Script sources are the app origin and a short named list, with no unsafe inline and no unsafe eval.
  - 2. Styles allow inline only where a framework requires it, and that exception is named with a reason in the policy file.
  - 3. Frame sources, connect sources, image sources, and form actions are each a named list, with no wildcard.
  - 4. The policy is enforced, and a report only copy runs alongside for one release before an enforcement change, never instead of it.
  - 5. Report only mode is never the production state, and a test asserts the enforced header is present on every surface.
  - 6. A violation report goes to a same origin endpoint and carries the blocked uri and the directive, and the person's ids are stripped.
  - 7. A nonce is used for the few inline scripts the app needs, and the nonce is per response, not per deploy.
- **Data:** the policy in one module and a violation report endpoint.
- **API and events:** violation reports.
- **UI:** none.
- **Repo placement:** `apps/web/src/middleware/csp.ts` (new).
- **Dependencies:** PRM-550, PRM-300.
- **Acceptance:**
  - [ ] No unsafe inline or unsafe eval for scripts.
  - [ ] The style exception is named with a reason.
  - [ ] Every directive is a named list.
  - [ ] Enforcement is the production state.
  - [ ] A test asserts the enforced header everywhere.
  - [ ] Reports are same origin and stripped.
  - [ ] The nonce is per response.
- **Test plan:** a policy test per surface, a report stripping test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Developer facing, English only.

### PRM-555 Cross site request forgery

- **Parent / sub-features:** parent PRM-552
- **What it does:** Every state changing request needs a token tied to the session, and the check runs before the handler.
- **Rules and edge cases:**
  - 1. A state changing request without a valid token is refused with a code and no side effect.
  - 2. The token is tied to the session id and rotated when the session is refreshed.
  - 3. The token is sent in a header, and a form post sends it in a body field with the same check.
  - 4. A request with a content type the server does not expect is refused, so a simple form post cannot bypass the header check.
  - 5. The check applies to the API too, except for requests that authenticate with a bearer token and no cookie, which are not exposed to the cookie attack.
  - 6. A failed check is logged with the route and no body, and three failures in a minute from one session raise a notice.
  - 7. The token never appears in a URL, so it does not land in a referrer or a log.
- **Data:** a per session token.
- **API and events:** a refusal code.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/csrf.ts` (new).
- **Dependencies:** PRM-552, PRM-550, PRM-350.
- **Acceptance:**
  - [ ] A missing token is refused with no side effect.
  - [ ] The token is session tied and rotates.
  - [ ] Header and body field both work.
  - [ ] Unexpected content types are refused.
  - [ ] The bearer exception is limited.
  - [ ] Failures are logged without a body.
  - [ ] The token never appears in a URL.
- **Test plan:** a request test per method, a content type test, a rotation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no csrf module exists.
- **Arabic and RTL:** Developer facing, English only.

### PRM-556 Transport and redirects

- **Parent / sub-features:** parent PRM-550; children PRM-080
- **What it does:** Every request is served over HTTPS, and a redirect never sends a request body or a cookie to an unstated host.
- **Rules and edge cases:**
  - 1. A plain HTTP request is redirected to HTTPS with a 308, so a method and body survive the redirect.
  - 2. The redirect target host comes from an allow list of the app's own hosts, never from the request's host header.
  - 3. A host header that is not on the allow list is refused with a plain error, not redirected.
  - 4. The strict transport security header has a max age of one year and applies to subdomains, and the preload flag is added only after the domain is ready.
  - 5. The redirect hop limit for any outbound fetch is 3, per the host policy (the same rule as the fetch layer).
  - 6. A redirect that would cross to another host drops the authorization header.
  - 7. A test asserts the redirect status, the allow list refusal, and the header on the four surfaces.
- **Data:** an allow list of the app's own hosts.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/middleware/transport.ts` (new).
- **Dependencies:** PRM-550, PRM-080.
- **Acceptance:**
  - [ ] The 308 redirect is used.
  - [ ] The target comes from the allow list.
  - [ ] A bad host header is refused.
  - [ ] The one year max age applies with subdomains.
  - [ ] The hop limit is 3.
  - [ ] Cross host redirects drop authorization.
  - [ ] The three assertions exist.
- **Test plan:** a redirect test per case, a host header test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/host-policy.ts` sets MAX_REDIRECT_HOPS to 3 for outbound fetches; no transport middleware.
- **Arabic and RTL:** Developer facing, English only.

### PRM-557 Permissions policy for browser features

- **Parent / sub-features:** parent PRM-550
- **What it does:** Browser features the app does not use are turned off for the page, so a compromised dependency cannot call them.
- **Rules and edge cases:**
  - 1. The policy denies camera, microphone, geolocation, payment, usb, and serial on every page.
  - 2. Clipboard write is allowed only on the pages that have a copy action, and clipboard read is denied everywhere.
  - 3. Fullscreen is allowed only on the item view, where a presentation might use it.
  - 4. The policy is set as a header and is not left to an iframe attribute, because a top level page needs the header.
  - 5. A feature the app adds later must be added to the policy in the same change, and a test lists the denied features against the code's usage.
  - 6. The policy never allows a feature on the whole app when one route needs it.
  - 7. The denied list is one constant, so a reader can see what the app promises not to use.
- **Data:** a denied features constant and a per route allow list.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/middleware/security-headers.ts` (new).
- **Dependencies:** PRM-550, PRM-300.
- **Acceptance:**
  - [ ] The six features are denied.
  - [ ] Clipboard write is per page and read is denied.
  - [ ] Fullscreen is limited to the item view.
  - [ ] The header is used.
  - [ ] The usage comparison test exists.
  - [ ] No whole app allow for a one route need.
  - [ ] The denied list is one constant.
- **Test plan:** a header test per route, a usage comparison test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Developer facing, English only.

### PRM-558 Checking the headers in production

- **Parent / sub-features:** parent PRM-550
- **What it does:** A scheduled check fetches the live app and compares its headers to the repo, so a proxy change is noticed.
- **Rules and edge cases:**
  - 1. The check runs every hour against the production host and compares the header set to the expected values.
  - 2. A missing or weakened header raises an alert to the on call person, with the header name and both values.
  - 3. A weaker value is treated as an incident, not a warning, because a proxy can silently strip a policy.
  - 4. The check uses the same four surfaces as the unit test, so the two agree.
  - 5. The expected values come from the repo at the deployed commit, so the check compares like with like.
  - 6. The check stores the last 30 days of results, so a change can be dated.
  - 7. The check never signs in and never carries a session, so it cannot leak one and cannot test a signed in page.
- **Data:** a results history of 30 days.
- **API and events:** an alert on mismatch.
- **UI:** none.
- **Repo placement:** `apps/web/src/middleware/header-check.ts` (new).
- **Dependencies:** PRM-550, PRM-554, PRM-260.
- **Acceptance:**
  - [ ] The hourly check exists.
  - [ ] A mismatch alerts with both values.
  - [ ] A weakened value is an incident.
  - [ ] The four surfaces match the unit test.
  - [ ] Expected values come from the deployed commit.
  - [ ] Results are kept 30 days.
  - [ ] The check carries no session.
- **Test plan:** a mismatch alert test, a history test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Developer facing, English only.

### PRM-559 What headers cannot do

- **Parent / sub-features:** parent PRM-550
- **What it does:** The limits are stated, because headers look like a complete defence and are not.
- **Rules and edge cases:**
  - 1. A header cannot stop a compromised browser extension from reading the page, which is outside the page's reach.
  - 2. A header cannot stop a same origin script injection, and the policy only narrows what an injection can do.
  - 3. A header cannot protect a person who pastes a token into a page that asks for it, and the product never asks.
  - 4. A proxy or a hosting change can strip a header, which is why the production check exists.
  - 5. A legacy browser may ignore a modern header, and the product states the supported browser list rather than claiming full coverage.
  - 6. A header cannot make a shared computer safe, and the vault rules cover that case instead (ENC-395).
  - 7. Nothing here weakens a permission check, and a conflict between a feature and a header resolves for the header with a recorded decision.
- **Data:** a supported browser list.
- **API and events:** none.
- **UI:** The supported browser list on the help page.
- **Repo placement:** `apps/web/src/middleware/security-headers.ts` (new).
- **Dependencies:** PRM-550, PRM-558, PRM-551.
- **Acceptance:**
  - [ ] The extension limit is stated.
  - [ ] The same origin injection limit is stated.
  - [ ] The paste limit is stated.
  - [ ] The proxy stripping limit is stated.
  - [ ] The supported browser list exists.
  - [ ] The shared computer limit is stated.
  - [ ] The header wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a browser list test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
