# 17.51 Deep links and capture URLs

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover links that open the app to a capture or item. Core capture is 17.1 to 17.16.

### DLK-001 Link scheme and routes

- **Parent / sub-features:** DLK-000 deep links. Children DLK-002 to DLK-008.
- **What it does:** The link scheme and route table. The app today has page addresses and no custom scheme: item pages take their id in the query string because the desktop build is a static export, and a wrong address opens a 404 page, not home. This entry fixes the route table on those facts.
- **Rules and edge cases:**
  1. Verified: the desktop app is the web build exported as static files (`output: 'export'`, trailing slashes on, the front end in `apps/web/.next-tauri`), so a path like `/notes/42/` cannot exist; item pages are one page with an id read from the query string (`/tasks/projects/detail/?id=7`), and the code notes this as the house pattern.
  2. Verified: of the capture and library types only a few have an item page: shared channels (`shared/detail/?channelId=`), task projects and tags (`detail/?id=`); notes, ideas, quotes and sources have list pages only (`/notes/`, `/ideas/`, `/quotes/`, `/reading/`) with no item route, and the inbox page exists on main (`/inbox/`) but not in this checkout.
  3. Verified: an address that matches no page shows the 404 page ('Page not found', with a button back to the dashboard); nothing sends the learner to home by itself.
  4. Verified: the native app has an identifier (`dev.learninghub.app`) and a single instance plugin, but no deep link plugin and no registered scheme; the `tauri` protocol is used by the app itself for its own pages.
  5. Verified: the browser extension, the HUD and the command line were not found to open any `learninghub:` link (by searching the repo for the scheme text, none found).
  6. Rule: one scheme, `learninghub://`, and one https form on the web host, both mapped by one table in core; the table has a version in the host part (`learninghub://v1/...`), so a later change does not break old links.
  7. Rule: routes (proposals, each matched to an existing or planned page): `v1/home` to `/`, `v1/inbox` to `/inbox/`, `v1/inbox/item?id=N` to the inbox with the item open (a query parameter read by the inbox page, new), `v1/capture?text=...` (DLK-003), `v1/notes?q=`, `v1/reading?id=N`, `v1/review`, `v1/search?q=`.
  8. Rule: because there are no path ids, the table produces query style addresses only, always with the trailing slash (`/inbox/?item=12`), and the same address works on the web and the desktop build.
  9. Rule: an unknown route, a wrong version or a missing required parameter opens the home screen with a one line notice 'That link did not open anything', never the 404 page and never a blank screen.
  10. Rule: ids must be positive integers (`^[1-9][0-9]{0,9}$`) and text parameters are cut at 2000 characters; anything else is the unknown route case.
  11. Rule: links carry no tokens, no user ids and no email addresses; a link opens only what the signed in learner can already see (DLK-002).
  12. Rule: the table is data (an array of `{ name, pattern, target, params }`) so the web page, the desktop handler and the tests all read the same list.
- **Data:** No stored field. The route table is a constant in core (`packages/core/src/links/routes.ts`, new).
- **API and events:** `resolveLink(url)` returning `{ target, params }` or `{ target: 'home', notice }` (pure, new in core). Desktop: a deep link plugin registration for the scheme in `tauri.conf.json` (new, and its permissions need review).
- **UI:** A one line notice on the home screen for links that did not open anything; no other screen.
- **Repo placement:** `packages/core/src/links/routes.ts` (new), tests `packages/core/tests/routes.test.ts` (new)
- **Dependencies:** DSK-004
- **Acceptance:**
  - [ ] `learninghub://v1/home` and `https://<host>/` open the same page.
  - [ ] `learninghub://v9/home` opens home with the notice.
  - [ ] `learninghub://v1/inbox/item?id=abc` opens home with the notice.
  - [ ] `learninghub://v1/inbox/item?id=12` opens `/inbox/?item=12`.
  - [ ] A link with an id of 11 digits is the unknown route case.
  - [ ] The resolved address always ends with a slash.
- **Test plan:** Tests (core; the repo has no links module): `home_scheme_and_https_resolve_same_target`, `unknown_version_to_home_with_notice`, `unknown_route_to_home_with_notice`, `id_not_integer_to_home_with_notice`, `id_11_digits_rejected`, `id_zero_rejected`, `text_param_cut_at_2000`, `address_has_trailing_slash`, `no_path_ids_in_any_target`, `inbox_item_param_opens_item` (web, fails until the inbox reads it), `unmatched_address_shows_404_today` (documents), `scheme_not_registered_in_native_today` (documents, reads the tauri config), `route_table_has_unique_names`, `link_with_extra_params_ignores_them`.
- **Sources:** `apps/web/next.config.*` (Tauri build: `output: 'export'`, `trailingSlash: true`, `distDir: '.next-tauri'`, API routes dropped from the export), `apps/web/app/` (105 route folders; per item pages read their id from the query string: `shared/detail?channelId=`, `tasks/projects/detail?id=`, `review?courseId=&cardIds=`, `search?q=`; `notes` and `ideas` have a list page only, no item route), `apps/web/app/not-found.tsx` (the 404 page), `apps/native/src-tauri/tauri.conf.json` (identifier `dev.learninghub.app`, the web export as the front end) and `apps/native/src-tauri/Cargo.toml` (the single instance plugin is present, no deep link plugin); all by reading, none run.
- **Baseline:** `[ ]` no link scheme and no resolver exist; the static export with query style item pages, the 404 page and the single instance plugin do exist (read); the table, the plugin registration, the inbox item parameter and the home notice are `[ ]`.
- **Arabic and RTL:** Links are plain ASCII; text parameters are percent encoded in UTF-8 so Arabic text survives, and the resolver decodes it once and never twice.

### DLK-002 Open item by link

- **Parent / sub-features:** DLK-001.
- **What it does:** A link to an item opens it if the user has access.
- **Rules and edge cases:**
  1. Access checked.
  2. Not found message.
  3. Signed out flow returns after sign in.
  4. Offline message.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/open.ts` (new), tests `packages/core/tests/open.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] Return after sign in.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-003 Create capture by link

- **Parent / sub-features:** DLK-001.
- **What it does:** A link can prefill the composer but never saves by itself.
- **Rules and edge cases:**
  1. Prefill text and tags.
  2. User confirms.
  3. Length cap.
  4. Source set to link.
  5. Sanitize text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/create.ts` (new), tests `packages/core/tests/create.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] No auto save.
- **Test plan:** Security test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-004 Link safety

- **Parent / sub-features:** DLK-001.
- **What it does:** Links are validated to prevent abuse from other apps.
- **Rules and edge cases:**
  1. Allow list of routes.
  2. No file paths.
  3. No script content.
  4. Rate limit.
  5. Log blocked.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/safety.ts` (new), tests `packages/core/tests/safety.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] Blocked cases logged.
- **Test plan:** Security test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-005 Universal links on web

- **Parent / sub-features:** DLK-001.
- **What it does:** Web URLs open the app when installed and the web otherwise.
- **Rules and edge cases:**
  1. Association files.
  2. Fallback page.
  3. Test on both OS.
  4. No tracking.
  5. Documented.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/universal.ts` (new), tests `packages/core/tests/universal.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] Fallback works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-006 Copy link to item

- **Parent / sub-features:** DLK-001.
- **What it does:** Items have a copy link action with a clear scope note.
- **Rules and edge cases:**
  1. Scope says only you can open.
  2. Copy confirmation.
  3. Short form.
  4. Keyboard.
  5. Share sheet.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/copy.ts` (new), tests `packages/core/tests/copy.test.ts` (new)
- **Dependencies:** DLK-002
- **Acceptance:**
  - [ ] Scope note shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-007 Link to reader position

- **Parent / sub-features:** DLK-001.
- **What it does:** Links can target a document position by anchor.
- **Rules and edge cases:**
  1. Anchor encoded.
  2. Fallback to page.
  3. Missing doc message.
  4. Works across devices.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/anchor.ts` (new), tests `packages/core/tests/anchor.test.ts` (new)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] Anchor opens spot.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-008 Link tests

- **Parent / sub-features:** DLK-001.
- **What it does:** Named tests for the capture deep link scheme: route table, malformed input, fallbacks and authentication.
- **Rules and edge cases:**
  1. Routes (names are proposals): `lh://v1/capture/new`, `lh://v1/capture/item/<id>`, `lh://v1/capture/inbox`; each maps to one screen.
  2. Case: `lh://v1/capture/item/42` opens item 42; `lh://v1/capture/item/abc` (non numeric) opens the inbox with the message 'That link is not valid'.
  3. Case: an unknown path `lh://v1/zzz` opens home and shows no error dialog; an unknown version `lh://v9/capture/new` opens home and says 'Update the app to open this link'.
  4. Fuzz: 1000 random strings up to 2048 characters (including `%00`, `../`, very long query strings, unicode) never throw and always resolve to a screen; any input longer than 2048 characters is rejected at once.
  5. No secrets: a link containing a `token=` or `password=` query is rejected with 'Links must not carry secrets' and the value is never logged.
  6. Auth: when signed out, a valid item link opens sign in first and then the item; the item id is held in memory only, not written to disk.
  7. A link to an item that was deleted opens 'This item was deleted' with a Home link.
  8. Prefill: `lh://v1/capture/new?text=hi` fills the composer with 'hi' but never submits.
- **Data:** Fixtures: 8 listed links, a seeded random generator with seed 7 for 1000 strings.
- **API and events:** Function under test: `resolveDeepLink(url, session)` returning `{screen, params, notice?}`.
- **UI:** Notice text shown in a polite live region; no modal for invalid links.
- **Repo placement:** `packages/core/src/links/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] The 3 routes resolve to their screens.
  - [ ] Non numeric id opens the inbox with the notice.
  - [ ] 1000 fuzz inputs give 1000 results with 0 exceptions.
  - [ ] Token links are rejected and not logged.
  - [ ] Signed out opens sign in then the item.
  - [ ] Prefill never submits.
- **Test plan:** Vitest `packages/core/tests/deeplink.test.ts`: `route_item_42`, `route_item_abc_inbox_notice`, `unknown_path_home`, `unknown_version_update_notice`, `fuzz_1000_no_throw_seed_7`, `over_2048_rejected`, `token_query_rejected_not_logged`, `signed_out_sign_in_then_item`, `deleted_item_notice`, `prefill_does_not_submit`.
- **Sources:** our design
- **Baseline:** `[ ]` link handling does not exist; the web push click already opens an `actionUrl` in `apps/web/public/sw.js` (read), which must use the same resolver.
- **Arabic and RTL:** no direction-specific behavior.
