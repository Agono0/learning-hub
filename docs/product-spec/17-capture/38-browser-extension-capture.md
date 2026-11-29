# 17.38 Browser extension capture

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover extension permissions, popup, context menu, offline queue, private windows, token auth, scope and releases. Core capture is 17.1 to 17.16.

### EXN-001 Extension permissions and scope
- **Parent / sub-features:** EXN-000 browser extension. Children EXN-002 to EXN-008.
- **What it does:** The extension asks for the least access that capture needs and explains each permission.
- **Rules and edge cases:**
  1. The manifest today lists permissions declarativeNetRequest, storage, alarms, tabs, contextMenus and webNavigation, and host permissions for localhost and all URLs (verified in `apps/extension/src/manifest.json`).
  2. Capture needs storage, contextMenus and activeTab style access; the others are reviewed and removed if unused (proposal).
  3. All URLs host permission is replaced by on demand access where the browser allows.
  4. A page in settings lists each permission and why.
  5. No remote code is loaded.
  6. A permission change needs a stated release note.
- **Data:** manifest.
- **API and events:** none.
- **UI:** a permissions page.
- **Repo placement:** `packages/core/src/extension/permissions.ts` (new), tests `packages/core/tests/permissions.test.ts` (new)
- **Dependencies:** CLN-007, CHG-003
- **Acceptance:**
  - [ ] Each permission explained.
  - [ ] Unused ones removed.
  - [ ] On demand hosts.
  - [ ] Release note on change.
- **Test plan:** manifest lint.
- **Sources:** `apps/extension/src/manifest.json` (verified permissions and host_permissions).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-002 Capture from the toolbar popup
- **Parent / sub-features:** EXN-001.
- **What it does:** The popup shows the page title and URL, tags and a save button, and saves the selection if any.
- **Rules and edge cases:**
  1. Popup opens in under 300 ms (proposal).
  2. Selection is saved only if present.
  3. Tags and course pickers remember the last choice.
  4. Signed out state shows a sign in link.
  5. Result message is text.
  6. Keyboard operable.
- **Data:** capture row source `extension`.
- **API and events:** `POST /api/capture/web`.
- **UI:** a popup.
- **Repo placement:** `packages/core/src/extension/popup.ts` (new), tests `packages/core/tests/popup.test.ts` (new)
- **Dependencies:** BKL-001, CHR-002
- **Acceptance:**
  - [ ] Selection handled.
  - [ ] Remember last.
  - [ ] Signed out state.
  - [ ] Keyboard.
- **Test plan:** manual.
- **Sources:** `apps/extension/src/manifest.json` (verified: an action with a default popup exists).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-003 Context menu capture
- **Parent / sub-features:** EXN-001.
- **What it does:** Right click menu items save a selection, a link or an image to the inbox.
- **Rules and edge cases:**
  1. Three items: selection, link, image.
  2. Menu items only show when valid.
  3. Images save as links unless the user chooses the file.
  4. Confirmation as a badge and text.
  5. No capture on private windows unless allowed.
  6. Items localized.
- **Data:** capture row.
- **API and events:** event `capture.created`.
- **UI:** menu items.
- **Repo placement:** `packages/core/src/extension/context-menu.ts` (new), tests `packages/core/tests/context-menu.test.ts` (new)
- **Dependencies:** EXN-001
- **Acceptance:**
  - [ ] Three items.
  - [ ] Valid only.
  - [ ] Private windows off.
  - [ ] Localized.
- **Test plan:** manual.
- **Sources:** `apps/extension/src/manifest.json` (verified: contextMenus permission).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-004 Offline and retry in the extension
- **Parent / sub-features:** EXN-001.
- **What it does:** Captures made without a connection wait in extension storage and send later.
- **Rules and edge cases:**
  1. Queue stored with the storage permission.
  2. Badge shows pending count.
  3. Retries with backoff via alarms.
  4. Queue cap 200 items (proposal).
  5. Clear queue option.
  6. No content in logs.
- **Data:** extension storage.
- **API and events:** none.
- **UI:** a badge.
- **Repo placement:** `packages/core/src/extension/queue.ts` (new), tests `packages/core/tests/queue.test.ts` (new)
- **Dependencies:** FDV-006
- **Acceptance:**
  - [ ] Queue stored.
  - [ ] Badge count.
  - [ ] Backoff.
  - [ ] Cap.
- **Test plan:** manual.
- **Sources:** `apps/extension/src/manifest.json` (verified: storage and alarms permissions).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-005 Private windows and sensitive sites
- **Parent / sub-features:** EXN-001.
- **What it does:** The extension does nothing in private windows by default and offers a never capture list.
- **Rules and edge cases:**
  1. Off in private windows unless the user turns it on in the browser.
  2. Never capture list by host.
  3. Banking style sites are not special cased; the user owns the list.
  4. List is local.
  5. Import and export of the list.
  6. Capture on listed hosts is blocked with a note.
- **Data:** local list.
- **API and events:** none.
- **UI:** a list editor.
- **Repo placement:** `packages/core/src/extension/blocklist.ts` (new), tests `packages/core/tests/blocklist.test.ts` (new)
- **Dependencies:** CLN-003
- **Acceptance:**
  - [ ] Private off.
  - [ ] List works.
  - [ ] Local.
  - [ ] Block note.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-006 Sign in and session for the extension
- **Parent / sub-features:** EXN-001.
- **What it does:** The extension uses a limited token created from the web app, which can be revoked.
- **Rules and edge cases:**
  1. Token has capture scope only.
  2. Created from a settings page.
  3. Shown in the device list (LKS-005).
  4. Revoke is immediate.
  5. No password in the extension.
  6. Token is stored with the platform storage.
- **Data:** token rows.
- **API and events:** `POST /api/tokens`.
- **UI:** a connect button.
- **Repo placement:** `packages/core/src/extension/auth.ts` (new), tests `packages/core/tests/auth.test.ts` (new)
- **Dependencies:** LKS-005, PRO-007
- **Acceptance:**
  - [ ] Capture scope.
  - [ ] Revoke.
  - [ ] In device list.
  - [ ] No password.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-007 Reader integration and annotations on web pages
- **Parent / sub-features:** EXN-001.
- **What it does:** Annotations on live pages are not part of this scope; the spec states that capture creates a reader copy for annotation.
- **Rules and edge cases:**
  1. Highlight on live pages is out of scope.
  2. Capture first then annotate in the reader.
  3. The popup can open the reader copy.
  4. Reason stated in help.
  5. Revisit only with a stated need.
  6. No page scripts are injected for annotation.
- **Data:** none.
- **API and events:** none.
- **UI:** a help line.
- **Repo placement:** `packages/core/src/extension/scope.ts` (new), tests `packages/core/tests/scope.test.ts` (new)
- **Dependencies:** TXD-006
- **Acceptance:**
  - [ ] Out of scope stated.
  - [ ] Reader copy opens.
  - [ ] No injection.
  - [ ] Reason in help.
- **Test plan:** review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-008 Extension update and store rules
- **Parent / sub-features:** EXN-001.
- **What it does:** Extension releases follow store review rules and keep manifest changes small and documented.
- **Rules and edge cases:**
  1. Each release lists permission changes.
  2. Store listing text matches behavior.
  3. No analytics scripts.
  4. Version numbers follow the app.
  5. Rollback plan documented.
  6. Test on current stable browsers.
- **Data:** release notes.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/extension/release.ts` (new), tests `packages/core/tests/release.test.ts` (new)
- **Dependencies:** HLT-003
- **Acceptance:**
  - [ ] Permission changes listed.
  - [ ] Listing matches.
  - [ ] No analytics.
  - [ ] Rollback.
- **Test plan:** process.
- **Sources:** store policies not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
