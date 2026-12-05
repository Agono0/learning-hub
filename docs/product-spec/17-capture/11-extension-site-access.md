# 17.11 Extension site access and permissions

**Status:** reachable - `packages/core/src/capture/access/audit.ts` exists and the import graph reaches it; `apps/extension/tests/capability-audit-doc.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what the browser extension may touch, how that is granted, and how the user can see and revoke it. Verified anchor: `apps/extension/src/manifest.json` asks for `declarativeNetRequest`, `declarativeNetRequestWithHostAccess`, `storage`, `alarms`, `tabs`, `contextMenus`, `webNavigation`, and host permissions for `http://127.0.0.1/*`, `http://localhost/*` and `<all_urls>`, with no optional permissions and no keyboard commands declared. That breadth is the starting problem these entries fix. Research: `research/obsidian-inventory-14-web-clipper.md` (verified), `research/gap5-templates-clipping-capture-v2.md` (verified).

### CPA-001 Site access model: on demand, per site

- **Parent / sub-features:** CPA-000 access. Children CPA-002 request prompt, CPA-003 site list, CPA-004 without access, CPA-005 incognito, CPA-006 shortcuts, CPA-007 restricted pages, CPA-008 audit.
- **What it does:** The extension reads a page only after the user clips it or explicitly grants that site, instead of holding access to every site at install.
- **Rules and edge cases:**
  1. The required host permission narrows to our own app origin plus `activeTab`, so a click grants the current tab only.
  2. Optional host permissions cover the rest and are requested per site, never for all sites at once.
  3. A clip from a site without a grant uses the click's activeTab access and works once without a stored grant.
  4. The extension offers remember this site after the first successful clip, and the choice is per origin, not per page.
  5. `declarativeNetRequestWithHostAccess` is used only for our own app origin, since we have no reason to modify requests elsewhere.
  6. The `tabs` permission is used for the tab title and url at clip time only, and no browsing history is read.
  7. A store review note explains each permission with the feature that needs it.
- **Data:** `site_grants` (origin, granted at, source) in extension storage; no server copy of browsing data.
- **API and events:** `chrome.permissions.request` and `chrome.permissions.remove` from the popup and options page; event `access.granted` with the origin only.
- **UI:** an access section in the options page listing granted origins with a remove action each.
- **Repo placement:** `apps/extension/src/manifest.json` (narrow permissions), `apps/extension/src/state.ts` (extend), `apps/extension/src/options.ts` (new), tests `apps/extension/tests/permissions.test.ts` (new).
- **Dependencies:** CLP-001, CLP-002, CST-001.
- **Acceptance:**
  - [ ] Install asks for no all sites access.
  - [ ] A clip works on an unvisited site through the click grant.
  - [ ] Remember this site stores one origin.
  - [ ] Removing a grant stops reading that site immediately.
- **Test plan:** manual install and inspect the permission prompt, clip on three sites with and without grants, unit on the grant store.
- **Sources:** `apps/extension/src/manifest.json` (verified current permissions), `research/obsidian-inventory-14-web-clipper.md` (verified).
- **Baseline:** `[~]` `<all_urls>` is still requested today with no optional permissions and this PR does not change the manifest; `packages/core/src/capture/access/grants.ts` carries the per origin grant store, the origin normalizer and the narrowed manifest as data with `manifestUnchanged: true`, tested in `packages/core/tests/capture-site-access.test.ts`; the manifest edit itself is `[ ]`.
- **Arabic and RTL:** origin strings are Latin; the options list follows interface direction and shows Arabic site titles as given.

### CPA-002 The access request says what it is for

- **Parent / sub-features:** CPA-001.
- **What it does:** When the extension needs access to a site, it explains in one sentence what it will read and what it will not, before the browser prompt appears.
- **Rules and edge cases:**
  1. The line names the action: read this page's article text and images when you clip it.
  2. The line states what is excluded: no history, no other tabs, no form fields, no passwords.
  3. The request is made from a user action, never on install or on a timer, so the browser shows it at a moment the user understands.
  4. A denied request leaves the clip unavailable for that site with one line and a way to try again later.
  5. The browser's own prompt wording is never paraphrased as if it were ours.
  6. A second denial for the same origin suppresses the in-app prompt for 30 days.
  7. The same wording is used in the popup and the options page.
- **Data:** denial timestamps per origin in extension storage.
- **API and events:** `chrome.permissions.request` wrapped in one helper; event `access.denied`.
- **UI:** an inline explanation block above the browser prompt, and a denied state on the clip action.
- **Repo placement:** `apps/extension/src/permissions.ts` (new), tests `apps/extension/tests/permission-prompt.test.ts` (new).
- **Dependencies:** CPA-001, CAX-008.
- **Acceptance:**
  - [ ] The explanation precedes the browser prompt.
  - [ ] A denial leaves a usable state with a retry path.
  - [ ] A second denial suppresses for 30 days.
- **Test plan:** manual on Chrome and Firefox, unit on the suppression window.
- **Sources:** `apps/extension/src/manifest.json` (verified), our design.
- **Baseline:** `[~]` no request flow exists; `packages/core/src/capture/access/prompt.ts` carries the explanation with its four exclusions, the user action rule, the thirty day suppression after a second denial and the denied state with a retry path, tested in `packages/core/tests/capture-site-access.test.ts`; the browser request call and the inline block are `[ ]`.
- **Arabic and RTL:** the explanation follows interface language.

### CPA-003 The site access list, and revoking one site

- **Parent / sub-features:** CPA-001.
- **What it does:** The options page lists every site the extension can read, when it was granted, and removes one or all of them in one action.
- **Rules and edge cases:**
  1. Each row shows the origin, the grant date and the last clip from that site.
  2. Remove one revokes that origin and confirms with one line, not a dialog.
  3. Remove all revokes every optional grant and keeps the app origin.
  4. A revoked origin disappears from the list and its stored site settings are kept for 30 days in case the user returns.
  5. Revoking access never deletes items already captured.
  6. The list is sorted by most recent use and shows a count at the top.
  7. A grant made by a click without remember this site is not listed, because it was not stored.
- **Data:** extension storage `site_grants` and `site_last_clip`.
- **API and events:** `chrome.permissions.remove` per origin; event `access.revoked`.
- **UI:** a table with a remove action per row and a remove all action with a count.
- **Repo placement:** `apps/extension/src/options.ts` (extend), tests `apps/extension/tests/site-list.test.ts` (new).
- **Dependencies:** CPA-001, CPA-002.
- **Acceptance:**
  - [ ] Each grant is listed with its date.
  - [ ] Remove one revokes only that origin.
  - [ ] Remove all keeps the app origin.
  - [ ] Captured items survive revocation.
- **Test plan:** unit on the list and the retention window, manual revoke and clip again.
- **Sources:** our design.
- **Baseline:** `[~]` no options page exists; `packages/core/src/capture/access/site-list.ts` carries the sorted rows with last use, remove one without a dialog, remove all keeping the app origin, and the thirty day settings retention with no item deletion, tested in `packages/core/tests/capture-site-access.test.ts`; the options page itself is `[ ]`.
- **Arabic and RTL:** rows follow interface direction; origins stay left to right.

### CPA-004 What still works without site access

- **Parent / sub-features:** CPA-001.
- **What it does:** What works without site access. Corrected for the real extension: capture needs no page access at all, because the server fetches the URL; the popup holds only pairing settings.
- **Rules and edge cases:**
  1. Verified: the extension reads no page content; both capture actions send a URL or a selected text string taken by the browser itself (`info.linkUrl`, `info.pageUrl`, `tab.url`, `info.selectionText`) to the local backend, so no page script and no per page permission is used for capture.
  2. Verified: the manifest already holds `<all_urls>` as a required host permission (for blocking), so 'no site access' is not a state the current extension can be in; if the user removes it in the browser's extension settings, blocking stops and capture still works.
  3. Verified: the popup has pairing fields and two status lines only; there is no quick capture, inbox, template or search page in the extension (the old rule 3 describes pages that do not exist yet).
  4. Verified: the two context menu items are registered for all pages: 'Save to Learning HUB Reader' for the contexts page and link, and 'Create Flashcard from "%s"' for a selection; they are registered on install and on startup after `removeAll`, and not conditioned on readability (the old rule 4 is changed: they are always present, and a click on an unsupported page ends in a null request and a silent no-op, see CLP-005).
  5. Verified: during a focus lock the blocking rules allow `localhost` and `127.0.0.1` at priority 2, so captures to the local backend keep working while other sites are blocked.
  6. Rule: the popup's first section lists what works with each permission state in words: 'Capture: works now (uses no page access)', 'Blocking: needs access to all sites (granted / not granted)'.
  7. Rule: if the all sites permission is missing, the popup shows 'Blocking is off: grant access to all sites' with the browser's own settings link; capture rows stay normal.
  8. Rule: the first run screen names what works with no access: both capture actions, and pairing.
  9. Rule: a future quick capture, inbox and search belong to the app, not to extension pages, until they exist.
- **Data:** No new data; permission state read through the browser's permissions API (proposal).
- **API and events:** `chrome.permissions.contains({origins: ['<all_urls>']})` (browser, proposal).
- **UI:** Popup rows with a state word per feature; one link to the browser extension settings.
- **Repo placement:** `apps/extension/src/popup.ts` (extend), tests `apps/extension/tests/no-access.test.ts` (new).
- **Dependencies:** CPA-001, QCP-001, CLP-001.
- **Acceptance:**
  - [ ] Capture works with the all sites permission removed.
  - [ ] The popup shows blocking as off with the reason when the permission is missing.
  - [ ] The two context menu items exist on every page.
  - [ ] Captures work during a lock (loopback allowed).
  - [ ] The first run screen lists what works without access.
- **Test plan:** Tests (new, `apps/extension/tests/no-access.test.ts`): `capture_request_built_without_page_access` (pure builders need no chrome global), `menu_items_registered_for_page_link_selection`, `menu_registered_on_install_and_startup`, `popup_shows_blocking_off_without_all_urls`, `popup_capture_row_normal_without_all_urls`, `dnr_allows_localhost_and_loopback_at_priority_2` (reads `buildDnrRules` output: ids, priority 2, request domains), `capture_url_during_lock_not_redirected` (documented), `first_run_lists_capture_and_pairing`.
- **Sources:** `apps/extension/src/manifest.json`, `apps/extension/src/service-worker.ts` (lines 20 to 128), `apps/extension/src/capture.ts`, `apps/extension/src/popup.html` and `popup.ts`, and `buildDnrRules` in `packages/core/src/focus-lock/index.ts` (lines 135 to 185), all read.
- **Baseline:** `[~]` capture without page access is the real design (verified by reading, not run); `packages/core/src/capture/access/capability-matrix.ts` carries the per feature state rows, the first run lines, the lock rule and the menu items, tested in `packages/core/tests/capture-site-access.test.ts`; the popup rows and the first run screen are `[ ]`.
- **Arabic and RTL:** Popup rows and the first run text need Arabic.

### CPA-005 Incognito and private windows

- **Parent / sub-features:** CPA-001.
- **What it does:** The extension is off in private windows unless the user turns it on there, and when it is on, the clip says it came from a private window.
- **Rules and edge cases:**
  1. Private window access is off by default and is a separate switch in the browser, which the options page explains.
  2. With it on, a clip from a private window is stored with a private mark on the item.
  3. A private mark is visible to the user only and is not exported with the item by default.
  4. Quick capture from a private window works and follows the same mark rule.
  5. No private window url is ever written to the site access list.
  6. Turning private access off removes nothing already captured.
  7. A sync of a private marked item to another device is refused with a message, since the user asked for privacy.
- **Data:** `capture_items.private_context` boolean, migration `046` (placeholder).
- **API and events:** the extension sends a private flag; event `capture.private`.
- **UI:** a private badge on the item, and the options explanation of the browser switch.
- **Repo placement:** `apps/extension/src/capture.ts` (extend), `packages/core/src/capture/context.ts` (new), tests `packages/core/tests/capture-private.test.ts` (new).
- **Dependencies:** CPA-001, CAP-001, PRV-001.
- **Acceptance:**
  - [ ] Private access is off until the user enables it in the browser.
  - [ ] A private clip carries the mark and stays local.
  - [ ] No private url enters the site list.
- **Test plan:** manual in a private window, unit on the sync refusal.
- **Sources:** our design; privacy posture per `packages/core/src/permissions/index.ts` (verified).
- **Baseline:** `[~]` no private context is recorded; `packages/core/src/capture/access/private-context.ts` carries the off by default policy, the private mark, the export rule, the site list exclusion and the sync refusal, tested in `packages/core/tests/capture-site-access.test.ts`; the column and the badge are `[ ]`.
- **Arabic and RTL:** the badge follows interface direction.

### CPA-006 Keyboard shortcuts for capture

- **Parent / sub-features:** CPA-001.
- **What it does:** Keyboard shortcuts for capture. None exist; the manifest has no `commands` key.
- **Rules and edge cases:**
  1. Verified: `manifest.json` declares permissions, host permissions, a background service worker, an action popup and one web accessible resource; there is no `commands` key, so the browser's shortcut page lists no shortcut for this extension (the Sources line in the old text was right and is kept).
  2. Verified: the handlers for both capture actions live inside the `contextMenus.onClicked` listener and take their data from the menu event, so a command handler needs its own data source: the active tab (`chrome.tabs.query`) for the page and `chrome.scripting` or the browser's selection for text; the manifest does not declare `scripting` or `activeTab`.
  3. Rule: command 1 'Save this page to Reader' uses the active tab's URL and title and needs only the `tabs` permission the extension already has (verified in the manifest); it calls the same `buildReaderIngest` and `sendToFirst` as the menu.
  4. Rule: command 2 'Create flashcard from selection' needs the selected text; without `scripting` it cannot read it, so it is not declared in the first version; the spec lists it as blocked on a permission decision (CLP-011) and does not add the permission silently.
  5. Rule: the suggested key for command 1 is Alt+Shift+S (proposal; must be checked against browser defaults); the browser may drop a suggestion that conflicts, which is its own behavior.
  6. Rule: an unassigned command shows 'No shortcut set' in the popup with a link to the browser's shortcut page.
  7. Rule: a command result uses the same result message as the menu (CAX-002); it never opens a new tab.
  8. Rule: the command is available during a lock (the loopback is allowed).
- **Data:** Manifest `commands: {save-page: {suggested_key, description}}` (proposal).
- **API and events:** `chrome.commands.onCommand` and `chrome.commands.getAll` (browser).
- **UI:** Popup row 'Shortcut: Alt+Shift+S' or 'No shortcut set'.
- **Repo placement:** `apps/extension/src/manifest.json` (add `commands`), `apps/extension/src/service-worker.ts` (extend), tests `apps/extension/tests/commands.test.ts` (new).
- **Dependencies:** CPA-001, CAX-001, QCP-001.
- **Acceptance:**
  - [ ] One command is declared and visible on the browser's shortcut page.
  - [ ] The command saves the active tab with the same request as the menu item.
  - [ ] An unassigned command shows 'No shortcut set' in the popup.
  - [ ] No new permission is added by this change.
  - [ ] The command works during a lock.
- **Test plan:** Tests (new, `apps/extension/tests/commands.test.ts`): `manifest_declares_save_page_command`, `command_builds_same_request_as_menu` (same output for the same url and title), `command_uses_active_tab_url`, `command_chrome_page_gives_null_request`, `no_scripting_permission_added`, `popup_shows_unassigned_text`, `popup_shows_assigned_key`, `result_message_same_as_menu`, `command_not_blocked_by_lock_rules`; manual on 2 browsers.
- **Sources:** `apps/extension/src/manifest.json`, `apps/extension/src/service-worker.ts` (lines 20 to 128), `apps/extension/src/capture.ts`, `apps/extension/src/popup.html` and `popup.ts`, and `buildDnrRules` in `packages/core/src/focus-lock/index.ts` (lines 135 to 185), all read.
- **Baseline:** `[~]` no commands exist (verified); `packages/core/src/capture/access/commands.ts` declares the one save page command with no added permission, records the card command as deferred on the CLP-011 permission decision, and carries the unassigned text and the same result message, tested in `packages/core/tests/capture-site-access.test.ts`; the manifest `commands` key and the handler are `[ ]`. Spec 17.10 lists two commands; 17.11 narrows it to one and this module follows 17.11.
- **Arabic and RTL:** Descriptions need Arabic; the key text is shown as the browser gives it.

### CPA-007 Restricted pages and honest failure

- **Parent / sub-features:** CPA-001.
- **What it does:** Restricted pages and honest failure. Today a restricted page ends in a silent no-op; the check that exists is only a scheme test.
- **Rules and edge cases:**
  1. Verified in `buildReaderIngest`: only a URL that starts with http or https (case insensitive) produces a request; chrome://, edge://, about:, file: and chrome-extension: give null; nothing is shown to the user.
  2. Verified: other restricted cases in the old text do not apply to this design: since the server fetches the URL, there is no script injection to be blocked and no browser PDF viewer page content to read; a URL ending in .pdf is sent like any other and the server decides (its handling was not read here, unverified).
  3. Verified: a link context click saves the link target without a title (`title` is undefined), and a page click saves the tab title cut to 300 characters; a `javascript:` or `mailto:` link gives null.
  4. Verified: the extension store pages (https) are http(s) URLs, so a request is sent and the server fetch result is whatever it gets (a login or block page); the spec cannot promise they are refused unless the extension checks the host (proposal: refuse the browser store hosts by name).
  5. Rule: a null request shows 'This page type cannot be saved. Open a normal web page, or paste its address into Learning HUB.' once, as the result message (CAX-002); nothing is retried.
  6. Rule: a pasted url that is not http(s) is refused in the app with the same words.
  7. Rule: a login wall or a partial page cannot be known by the extension (it does not see the page); the server reply decides, and the saved item says 'Saved from the public page' (see CLP-005).
  8. Rule: large pages are capped by the server (5 MiB article download, verified earlier), and a capped item is marked truncated by the server; the extension shows the server's word.
- **Data:** No stored data; refused host list constant (proposal): the browser extension store hosts.
- **API and events:** `buildReaderIngest` returns null for non http(s) targets (exists).
- **UI:** One result line for a refused page.
- **Repo placement:** `apps/extension/src/capture.ts` (extend), `packages/core/src/ingest.ts` (cap reporting), tests `apps/extension/tests/restricted.test.ts` (new).
- **Dependencies:** CPA-001, CPA-004, CNV-001.
- **Acceptance:**
  - [ ] chrome://extensions and file:///a.html give no request and one message.
  - [ ] javascript: and mailto: links give no request.
  - [ ] An https page gives a request.
  - [ ] A store host gives the refusal line (proposal).
  - [ ] The refusal line names the alternative.
- **Test plan:** Tests (extend `apps/extension/tests/capture.test.ts` by names; new file `restricted.test.ts` for the rest): `null_for_chrome_scheme`, `null_for_edge_scheme`, `null_for_about_blank`, `null_for_file_url`, `null_for_chrome_extension_url`, `null_for_javascript_link`, `null_for_mailto_link`, `request_for_https_url`, `request_for_http_url_uppercase_scheme` ('HTTP://x.com' passes), `link_click_has_no_title`, `page_click_title_cut_300`, `store_host_refused` (proposal), `refusal_message_has_alternative`, `no_retry_after_refusal`.
- **Sources:** `apps/extension/src/manifest.json`, `apps/extension/src/service-worker.ts` (lines 20 to 128), `apps/extension/src/capture.ts`, `apps/extension/src/popup.html` and `popup.ts`, and `buildDnrRules` in `packages/core/src/focus-lock/index.ts` (lines 135 to 185), all read.
- **Baseline:** `[~]` the scheme check exists and returns null (verified by reading, not run); `packages/core/src/capture/access/restricted.ts` carries the scheme verdict, the refused store hosts, the one line naming the alternative with no retry, the link without a title and the server verdict words, tested in `packages/core/tests/capture-site-access.test.ts`; wiring the message into the worker is `[ ]`.
- **Arabic and RTL:** The refusal line needs Arabic text.

### CPA-008 Capability audit for capture surfaces

- **Parent / sub-features:** CPA-001.
- **What it does:** A written audit lists every capability the extension and the native shell hold, what uses it, and what would be lost by removing it, so breadth is a decision and not a default.
- **Rules and edge cases:**
  1. The audit lists each manifest permission and each native capability with the feature that needs it.
  2. A permission with no current user is marked as removable and given a date to remove it.
  3. The native shell's broad `http:default` is listed with the reason it exists and the narrower form that would replace it.
  4. `fs:allow-write-file` is listed with the save flow that uses it (NFH-002).
  5. The audit is checked at each release, and a new permission without an audit row fails the release check.
  6. The audit is internal; a short user-facing version appears in the store listing.
  7. Removing a permission updates the audit in the same change.
- **Data:** none; the audit is a document in the repository.
- **API and events:** none.
- **UI:** no user surface beyond the store listing text.
- **Repo placement:** `docs/security/capability-audit.md` (new), release check in `apps/extension/tests/manifest-audit.test.ts` (new).
- **Dependencies:** CPA-001, NFH-002.
- **Acceptance:**
  - [ ] Every permission has a row.
  - [ ] An unneeded permission is marked removable with a date.
  - [ ] A new permission without a row fails the check.
- **Test plan:** the test reads the manifest and the native capability file and compares them with the audit rows.
- **Sources:** `apps/extension/src/manifest.json` and `apps/native/src-tauri/capabilities/default.json` (both verified).
- **Baseline:** `[~]` no audit document exists; `packages/core/src/capture/access/audit.ts` carries the rows for six permissions and two native capabilities, the removable marks with their reasons, the missing row check and the release check, tested in `packages/core/tests/capture-site-access.test.ts`; the document in `docs/security/` and the release wiring are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
