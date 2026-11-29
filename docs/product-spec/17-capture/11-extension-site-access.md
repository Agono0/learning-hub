# 17.11 Extension site access and permissions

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
- **Baseline:** `[~]` `<all_urls>` is requested today with no optional permissions.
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
- **Baseline:** `[ ]` no request flow exists.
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
- **Baseline:** `[ ]` no options page exists.
- **Arabic and RTL:** rows follow interface direction; origins stay left to right.

### CPA-004 What still works without site access

- **Parent / sub-features:** CPA-001.
- **What it does:** Quick capture, the inbox, templates and search all work with no site access at all, so the extension is useful before any grant.
- **Rules and edge cases:**
  1. Quick capture from the popup works with no host permission.
  2. Pasting a url into quick capture fetches it server side, not through the browser, so no site access is needed.
  3. The inbox, search and settings are extension pages with no host permission.
  4. The context menu item is registered only for pages the extension can read, and its absence is not an error.
  5. A feature that needs site access says so in its own row instead of failing at click time.
  6. Turning off all site access leaves the extension installed and its data intact.
  7. The first run screen names the three things that work without access.
- **Data:** none.
- **API and events:** none new.
- **UI:** the popup shows the clip action as unavailable with the reason, and the other actions normally.
- **Repo placement:** `apps/extension/src/popup.ts` (extend), tests `apps/extension/tests/no-access.test.ts` (new).
- **Dependencies:** CPA-001, QCP-001, CLP-001.
- **Acceptance:**
  - [ ] Quick capture works with zero grants.
  - [ ] Url paste capture needs no grant.
  - [ ] A feature needing access states it in its own row.
- **Test plan:** manual with all grants removed, unit on the availability rules.
- **Sources:** our design.
- **Baseline:** `[~]` the popup exists; availability without access is not defined.
- **Arabic and RTL:** popup follows interface direction.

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
- **Baseline:** `[ ]` no private context is recorded.
- **Arabic and RTL:** the badge follows interface direction.

### CPA-006 Keyboard shortcuts for capture

- **Parent / sub-features:** CPA-001.
- **What it does:** A shortcut opens quick capture and a second one clips the current page, both user reassignable in the browser's own shortcut page.
- **Rules and edge cases:**
  1. Two commands are declared: open quick capture and clip this page.
  2. Suggested keys avoid combinations the browser already uses, and the browser page remains the place to change them.
  3. A shortcut with no assigned key shows a warning in the options page, not a silent no-op.
  4. The clip shortcut works without site access by using the click grant.
  5. The shortcut opens the panel with focus in the title field (CAX-001).
  6. A conflict with another extension is reported by the browser, and the options page states that plainly.
  7. The shortcuts are listed in the first run screen.
- **Data:** none.
- **API and events:** `commands` in the manifest and `chrome.commands.onCommand` handling.
- **UI:** an options row listing both commands with a link to the browser shortcut page.
- **Repo placement:** `apps/extension/src/manifest.json` (add `commands`), `apps/extension/src/service-worker.ts` (extend), tests `apps/extension/tests/commands.test.ts` (new).
- **Dependencies:** CPA-001, CAX-001, QCP-001.
- **Acceptance:**
  - [ ] Both commands are declared and reachable.
  - [ ] An unassigned key is warned about.
  - [ ] The clip shortcut works with no stored grant.
- **Test plan:** manual in Chrome and Firefox, unit on the command handler.
- **Sources:** `apps/extension/src/manifest.json` (verified: no commands declared today).
- **Baseline:** `[ ]` no keyboard commands exist.
- **Arabic and RTL:** no direction-specific behavior.

### CPA-007 Restricted pages and honest failure

- **Parent / sub-features:** CPA-001.
- **What it does:** On pages the browser forbids, the extension says it cannot read this page and offers quick capture instead of appearing broken.
- **Rules and edge cases:**
  1. Browser internal pages, the extension store and other extensions' pages are detected and refused before any request.
  2. A PDF shown in the browser viewer is refused with the reason and a suggestion to import the file, since the viewer page is not readable content.
  3. A page behind a sign in wall clips only what is visible, and the item says the page was partial.
  4. A page that blocks script injection is refused with the same line as browser pages.
  5. A very large page that exceeds the extraction cap clips up to the cap and marks the item as truncated.
  6. Nothing is retried automatically after a refusal.
  7. The refusal line names the alternative that works in each case.
- **Data:** none.
- **API and events:** the popup queries the tab url scheme before enabling the clip action.
- **UI:** a disabled clip action with a reason line and a quick capture action beside it.
- **Repo placement:** `apps/extension/src/capture.ts` (extend), `packages/core/src/ingest.ts` (cap reporting), tests `apps/extension/tests/restricted.test.ts` (new).
- **Dependencies:** CPA-001, CPA-004, CNV-001.
- **Acceptance:**
  - [ ] Browser and store pages are refused with the stated line.
  - [ ] A browser PDF suggests import.
  - [ ] A capped page is marked truncated.
- **Test plan:** manual on five restricted page kinds, unit on the url check.
- **Sources:** `packages/core/src/html-scan.ts` (verified caps), our design.
- **Baseline:** `[ ]` no restricted page handling exists.
- **Arabic and RTL:** the reason line follows interface direction.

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
- **Baseline:** `[ ]` no audit exists.
- **Arabic and RTL:** no direction-specific behavior.
