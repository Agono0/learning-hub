# 16.12 Native deep links and notification routing

**Status:** reachable - `packages/core/src/deep-links/index.ts` exists and the import graph reaches it; `packages/core/tests/deep-link-map.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what happens between a tap on a notification and the screen the user lands on, on iOS, Android, desktop and the browser. They build on the existing notification model in `packages/core/src/notification-center/index.ts` (verified: twelve channel ids, four categories, six delivery decisions with plain reasons) and `packages/core/src/reminders/index.ts` (verified: seven reminder kinds, quiet hours). Research: `research/gap6-notifications-reminders-calendar.md` (verified).

### DPL-001 One link format for every surface

- **Parent / sub-features:** DPL-000 routing. Children DPL-002 item landing, DPL-003 start states, DPL-004 auth gate, DPL-005 unknown links, DPL-006 route map, DPL-007 session safety, DPL-008 no tracking parameters.
- **What it does:** Every notification, email and share link uses one link shape that opens the app when it is installed and the browser when it is not, and both end on the same screen.
- **Rules and edge cases:**
  1. The canonical form is an https link on our own host with a path that names the target, so a link works before the app is installed.
  2. The app registers the host as a universal link on iOS and an app link on Android, and a custom scheme only as a fallback for older desktop builds.
  3. The https link carries the target and nothing else: no user id, no email, no token in the path.
  4. A link opened while signed out stores the target and continues it after sign in (DPL-004).
  5. A link opened on a device that cannot handle the target falls back to the nearest parent screen with one line of explanation.
  6. The link builder is one function, so no surface can invent its own shape.
  7. Links in outgoing email never expire, and a link to a deleted item lands on the not found screen (DPL-002).
- **Data:** none; the route map is code.
- **API and events:** `buildLink(target)` in core; event `link.opened` with the surface and the resolved route, no user identifiers.
- **UI:** no screen of its own; it decides where the app lands.
- **Repo placement:** `packages/core/src/links/index.ts` (new), native registration in `apps/native/src-tauri/` and the iOS and Android manifests, tests `packages/core/tests/links.test.ts` (new).
- **Dependencies:** DPL-002, DPL-006, MOB-001.
- **Acceptance:**
  - [ ] The same link opens the app when installed and the web page when not.
  - [ ] A link contains no token, email or user id.
  - [ ] Every surface uses the single builder.
- **Test plan:** unit on the builder for each target kind, manual open on three platforms with and without the app installed.
- **Sources:** `packages/core/src/notification-center/index.ts` (verified), `research/gap6-notifications-reminders-calendar.md` (verified).
- **Baseline:** `[~]` the builder is now owned by `packages/core/src/deep-links/index.ts` (verified by running, 6 cases in `packages/core/tests/deep-links.test.ts`): `buildLink` is the one function every surface calls, it builds an ordinary https link on the base it is given (the app already owns the server address in `DEFAULT_ONLINE_SERVER`, so core does not hold a second copy), the path carries the target and nothing else, `carriesIdentifiers` fails a link with an email, a token or any query, and `parseLink` refuses a lookalike host or a path outside the map. Still open: no surface calls it yet, and the native universal-link and app-link registration is not written.
- **Arabic and RTL:** the link path is Latin and direction neutral; the fallback line follows interface direction.

### DPL-002 A notification tap lands on the exact item

- **Parent / sub-features:** DPL-001.
- **What it does:** Tapping a review reminder opens that card, tapping an exam countdown opens that exam, and tapping a capture failure opens that queue row, rather than the home screen.
- **Rules and edge cases:**
  1. Each of the twelve channels maps to one target kind, and the map lives in code next to the channel list.
  2. A target that no longer exists lands on its list with one line saying the item is gone, and the notification is marked as read.
  3. A target that moved to another list still opens, because the target is an id and not a position.
  4. Tapping twice opens one screen, not two copies (DPL-003).
  5. A notification opened from the notification center history follows the same rule as a tap.
  6. A notification whose channel was turned off after it was sent still opens its target; delivery settings do not break old notifications.
  7. The landing screen shows a back path to the list the item belongs to.
- **Data:** none beyond the target in the notification payload.
- **API and events:** notification payloads carry `target` per the route map; event `notification.opened`.
- **UI:** each landing screen handles a direct entry state, including a cold start with no history behind it.
- **Repo placement:** `packages/core/src/links/targets.ts` (new), `apps/web/app/` landing routes (extend), tests `packages/core/tests/link-targets.test.ts` (new).
- **Dependencies:** DPL-001, DPL-005, NOTIFICATION channel ids in core.
- **Acceptance:**
  - [ ] All twelve channels resolve to a target.
  - [ ] A deleted item lands on its list with the stated line.
  - [ ] A moved item still opens.
  - [ ] A cold start entry shows a back path.
- **Test plan:** unit on the twelve mappings and the two missing cases, manual tap of one notification per platform.
- **Sources:** `packages/core/src/notification-center/index.ts` (verified channel ids), `packages/core/src/reminders/index.ts` (verified reminder kinds).
- **Baseline:** `[ ]` notifications carry no target today.
- **Arabic and RTL:** the landing line follows interface direction; item titles show as given.

### DPL-003 Cold start, warm start and one screen per link

- **Parent / sub-features:** DPL-001.
- **What it does:** A link that starts the app from nothing, brings it back from the background or arrives while it is open produces exactly one navigation.
- **Rules and edge cases:**
  1. A link that starts the app is held until the shell reports ready, then routed once.
  2. A link that arrives while the app is foregrounded routes without a reload.
  3. The same link delivered twice within two seconds is de-duplicated by a link id.
  4. Two different links in quick succession route to the last one and keep the first in the back stack.
  5. A link arriving during onboarding is stored and continues after onboarding finishes.
  6. A link arriving while a modal is open closes the modal before routing.
  7. A routing error leaves the user on the current screen with a line, never on a blank page.
- **Data:** in memory only; the pending link survives a reload through session storage.
- **API and events:** one router entry point that all platform shims call; event `link.routed` with the source state.
- **UI:** no new screen; the shell shows the target with its normal loading state.
- **Repo placement:** `apps/web/src/platform/links.ts` (new, next to the existing platform shims), tests `apps/web/tests/links-router.test.ts` (new).
- **Dependencies:** DPL-001, ONB-001.
- **Acceptance:**
  - [ ] A cold start link routes once.
  - [ ] A duplicated link opens one screen.
  - [ ] A link during onboarding continues afterwards.
  - [ ] A routing error keeps the user on a usable screen.
- **Test plan:** unit with the four start states, manual cold start on iOS and Android, manual background return.
- **Sources:** our design; the shim pattern follows `apps/web/src/platform/` (verified directory).
- **Baseline:** `[ ]` no router exists.
- **Arabic and RTL:** no direction-specific behavior.

### DPL-004 Sign in and lock gate before routing

- **Parent / sub-features:** DPL-001.
- **What it does:** A link that points at private content asks for sign in, or for the app lock to be passed, and then continues to the target instead of dropping the user on the home screen.
- **Rules and edge cases:**
  1. A signed out user sees the sign in screen with one line naming the destination in general terms, never the item title.
  2. After sign in the stored target is routed once and then cleared.
  3. An app lock prompt comes before routing, and a cancelled lock clears the stored target and returns to the last screen.
  4. A link opened in a browser session that belongs to a different account is refused and the account switch is offered.
  5. A link to another user's shared item resolves through the share rules and shows the shared view, not the owner view.
  6. Three failed sign in attempts clear the stored target.
  7. The stored target never contains a session token and is dropped on sign out.
- **Data:** session storage only.
- **API and events:** the router reads the auth state before resolving; event `link.blocked` with the reason.
- **UI:** the sign in and lock screens show the pending destination line.
- **Repo placement:** `apps/web/src/platform/links.ts` (extend), `apps/web/src/server/handlers/auth/` (extend), tests `apps/web/tests/links-auth.test.ts` (new).
- **Dependencies:** DPL-001, DPL-003, PRM-001.
- **Acceptance:**
  - [ ] A signed out link routes after sign in.
  - [ ] A cancelled lock clears the target.
  - [ ] A wrong account is refused with the switch offered.
  - [ ] No token is ever stored with the target.
- **Test plan:** unit on the four gate states, manual sign in continuation, manual lock cancel.
- **Sources:** our design; permission and lock behaviour follows the existing permission model in `packages/core/src/permissions/index.ts` (verified).
- **Baseline:** `[ ]` no gate exists.
- **Arabic and RTL:** the pending destination line follows interface direction.

### DPL-005 Unknown, malformed and foreign links

- **Parent / sub-features:** DPL-001.
- **What it does:** A link we cannot route says so in plain words and offers the two useful actions, instead of showing an error page or silently opening the home screen.
- **Rules and edge cases:**
  1. An unknown path shows not found with a search field and a home action.
  2. A malformed id shows not found with the same two actions and does not log the raw value.
  3. A link to a surface this build does not have yet shows a line saying the app needs an update, with the update action (UPD-002).
  4. A foreign scheme or host is refused before any routing and never opens a browser view inside the app.
  5. A link with unexpected extra parameters routes on the known ones and ignores the rest.
  6. A very long link is refused with the same not found screen.
  7. Nothing about the failure is shown as a technical code; the code is available behind the details action.
- **Data:** none.
- **API and events:** event `link.refused` with the reason, no raw url in the payload.
- **UI:** one not found screen reused by every surface, with search, home and, when relevant, update.
- **Repo placement:** `apps/web/app/not-found` handling (extend), `packages/core/src/links/validate.ts` (new), tests `packages/core/tests/link-validate.test.ts` (new).
- **Dependencies:** DPL-001, UPD-002.
- **Acceptance:**
  - [ ] Unknown and malformed links show the same screen with search and home.
  - [ ] A newer surface link offers the update action.
  - [ ] A foreign host never opens in an in-app browser.
- **Test plan:** unit on the validator, manual open of five bad links, visual check of the screen at 320 px.
- **Sources:** our design.
- **Baseline:** `[~]` the classification is now owned by `packages/core/src/deep-links/validate.ts` (verified by running, 4 cases in `packages/core/tests/deep-link-validate.test.ts`): `validateLink` answers `ok`, `foreign` for another host (a real link, not a broken one), `malformed` for something that is not a web URL, and `unknown_target` for a path the map does not know, which is what a deleted item or an older route looks like. Still open: no landing route uses the verdict, so nothing yet lands on the nearest parent with a line of explanation.
- **Arabic and RTL:** the screen follows interface direction; a searched Arabic term is passed through unchanged.

### DPL-006 Route map with a version

- **Parent / sub-features:** DPL-001.
- **What it does:** The route map is versioned so a link sent by a newer build opens on an older build with the closest screen instead of a dead end.
- **Rules and edge cases:**
  1. The link carries no version; the app compares the path against its own map.
  2. A path added after the installed build falls back to the nearest known parent, per the table in code.
  3. A removed path keeps a redirect entry for at least two releases.
  4. Every map entry names its fallback parent explicitly; there is no implicit guess.
  5. A build older than the oldest supported map version shows the update line instead of routing.
  6. The map is tested against a fixture list of every path the server can emit, so a missing entry fails the test.
  7. The fixture list is generated from the same constants the notification and email code uses.
- **Data:** the map is code; the fixture list is a test file.
- **API and events:** none.
- **UI:** no screen of its own; it decides the fallback.
- **Repo placement:** `packages/core/src/links/map.ts` (new), `packages/core/tests/link-map-coverage.test.ts` (new).
- **Dependencies:** DPL-001, DPL-005.
- **Acceptance:**
  - [ ] Every emitted path has a map entry, enforced by a test.
  - [ ] A newer path falls back to its named parent.
  - [ ] A removed path redirects for two releases.
- **Test plan:** unit on the coverage fixture and the fallback, review of the redirect list each release.
- **Sources:** our design.
- **Baseline:** `[~]` the map is now owned by `packages/core/src/deep-links/map.ts` (verified by running, 4 cases in `packages/core/tests/deep-link-map.test.ts`): `LINK_MAP_VERSION` versions the contract, `LINK_KINDS` and `LINK_ROUTES` give every kind its route, `routeFor` builds the route for an id, and an unknown kind resolves to null rather than a guess. The spec puts this in `packages/core/src/links/`, which is already the internal page-link owner (ambiguity and unlinked scan), so the deep-link work lives in `packages/core/src/deep-links/` instead of forking that name. Still open: native registration of the host, and the route map is not used by any route yet.
- **Arabic and RTL:** no direction-specific behavior.

### DPL-007 Do not hijack a session in progress

- **Parent / sub-features:** DPL-001.
- **What it does:** A notification tapped while the user is mid review or mid study session does not throw away the session; it shows the target after the session or asks first.
- **Rules and edge cases:**
  1. Inside a focus session, a link shows a small bar naming the destination with open now and later, and never navigates on its own.
  2. Later defers the target until the session ends and then offers it once.
  3. Inside a review queue, the link opens in a side panel when the screen has one, and defers otherwise.
  4. A link that points at the current screen is a no-op with no visible change.
  5. An exam simulation in progress always defers, with no open now option.
  6. The deferred target survives a reload during the session and is cleared when used.
  7. Declining the bar drops the target and leaves no badge behind.
- **Data:** session storage for the deferred target.
- **API and events:** the router asks the session state first; event `link.deferred`.
- **UI:** a non modal bar with two actions, dismissible, and never a dialog during a session.
- **Repo placement:** `apps/web/src/platform/links.ts` (extend), session state read from the existing focus and review screens, tests `apps/web/tests/links-session.test.ts` (new).
- **Dependencies:** DPL-003, PLN-137, FOC-001.
- **Acceptance:**
  - [ ] A link during focus never navigates by itself.
  - [ ] An exam simulation only defers.
  - [ ] A deferred target survives a reload and is cleared after use.
- **Test plan:** unit on the four session states, manual tap during a focus session and during an exam simulation.
- **Sources:** our design; focus behaviour follows area 19 (PLN-137).
- **Baseline:** `[ ]` no session awareness exists.
- **Arabic and RTL:** the bar follows interface direction.

### DPL-008 No tracking parameters in links

- **Parent / sub-features:** DPL-001.
- **What it does:** Links carry no campaign, device or user identifiers, and the app records only which surface opened a link, never who.
- **Rules and edge cases:**
  1. The builder refuses any parameter outside the allow list and fails its own test if one appears.
  2. The allow list is the target kind and the target id, nothing else.
  3. Email links add no tracking pixel and no redirect wrapper; the link goes straight to our host.
  4. The app records the surface (notification, email, share sheet, manual paste) and the route, with no device id and no account id.
  5. Server logs of the link host keep the path and drop the query string.
  6. A link forwarded by the user still works, because nothing in it is tied to the first recipient.
  7. Turning off usage recording stops even the surface counter and leaves links working.
- **Data:** a counter table with surface and route only, no identifiers; migration `044` (placeholder).
- **API and events:** event `link.opened` carries surface and route only.
- **UI:** no user-visible surface; the setting lives in privacy settings.
- **Repo placement:** `packages/core/src/links/build.ts` (new), `apps/server/src/routes/` link host handler, tests `packages/core/tests/link-privacy.test.ts` (new).
- **Dependencies:** DPL-001, PRV-001.
- **Acceptance:**
  - [ ] The builder refuses a parameter outside the allow list.
  - [ ] No email link carries a redirect wrapper.
  - [ ] Turning off usage recording stops the counter.
- **Test plan:** unit on the allow list, inspection of a real outgoing email link, check of the server log line.
- **Sources:** our design; the privacy posture follows the permission model in `packages/core/src/permissions/index.ts` (verified).
- **Baseline:** `[ ]` no link builder exists.
- **Arabic and RTL:** no direction-specific behavior.
