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
- **What it does:** The toolbar popup exists today as a pairing and lock status page. This entry keeps that and adds a capture section so the popup can save the current page.
- **Rules and edge cases:**
  1. Today the popup (`popup.ts`) loads stored state, fills the pairing token and the loopback port, and shows 'Active Lockdown' or 'Idle' with the lock end time from `isLockActive`.
  2. The port is normalized by `normalizePort` (default `DEFAULT_PORT` 47615) before saving.
  3. New: a 'Save this page' button that builds the request with `buildReaderIngest(tab.url, tab.title)` and sends it with `sendToFirst`. It is disabled for non http pages with the text 'This page cannot be saved'.
  4. New: the result line is text, for example 'Saved' or 'Could not reach the app'.
  5. The pairing token field is a password type input and is never logged or put in a URL.
  6. The popup must open without waiting for the network: state comes from local storage first.
  7. Keyboard: Tab order is token, port, save settings, save page; Enter submits the pairing form only from inside it.
- **Data:** Existing `chrome.storage.local` keys `pairingToken`, `loopbackPort`, `lastKnownLock` (`STATE_KEYS`, verified). New key `lastCaptureResult` (proposal).
- **API and events:** Same capture endpoints as EXN-003. No new server API.
- **UI:** Popup states: Idle, Active Lockdown, Saving, Saved, Error. Status is text first, color second.
- **Repo placement:** `packages/core/src/extension/popup.ts` (new), tests `packages/core/tests/popup.test.ts` (new)
- **Dependencies:** BKL-001, CHR-002
- **Acceptance:**
  - [ ] Popup opens and shows state with the network off.
  - [ ] On an `about:` page the save button is disabled with the explanation.
  - [ ] Saving a normal page shows 'Saved' after a 200 response.
  - [ ] A saved port of 99999 is normalized to a valid port, never stored raw.
  - [ ] The token input has type password.
- **Test plan:** Unit: `normalizePort` cases ('', 'abc', 0, 70000, 47615), `isLockActive` before and after `endsAt` (verified helper). New: `save_button_disabled_for_non_http`, `save_result_text_on_ok_and_on_failure` with a fake `sendToFirst`. Manual: open popup offline.
- **Sources:** `apps/extension/src/manifest.json` (verified: an action with a default popup exists).
- **Baseline:** `[~]` the popup, state parsing, `normalizePort` and `isLockActive` exist (`apps/extension/src/popup.ts`, `apps/extension/src/state.ts`, verified). The save page button and result line are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-003 Context menu capture

- **Parent / sub-features:** EXN-001.
- **What it does:** The extension already has two context menu items, and this entry specifies them exactly and adds the missing result feedback and a private window rule.
- **Rules and edge cases:**
  1. Existing item `lh-save-reader`, title 'Save to Learning HUB Reader', contexts page and link. It saves the link target if a link was clicked, otherwise the page URL, and uses the tab title only for the page itself, not for a link.
  2. Existing item `lh-create-card`, title 'Create Flashcard from "%s"', context selection. It first resolves a deck with `resolveDeck` (first deck with a positive numeric id from `GET /api/decks`), then posts a basic card.
  3. `buildReaderIngest` accepts only URLs that match `^https?://` and trims the title to 300 characters; anything else returns null and nothing is sent.
  4. `buildCardCreate` collapses whitespace in the selection, cuts it to `MAX_CARD_FRONT` (1000) characters and returns null for an empty selection. The back is 'Source: <url>' or 'Captured from the web'; tags are `['browser-captured']`.
  5. Endpoints are tried in order: `http://127.0.0.1:<loopbackPort>` then `http://localhost:3000` (`captureEndpoints`). The first response with `res.ok` wins.
  6. Today a failed send is silent. New: a result badge text (OK or an error short code) for 3 seconds and a text status in the popup.
  7. Menus are rebuilt with `removeAll` on install and on browser start, so there are never duplicates.
  8. New: no item is created in private windows unless the user allows the extension there (browser setting).
- **Data:** No server change. Extension local state adds `lastCaptureResult {at, kind, ok, reason}` in `chrome.storage.local` (new key, proposal).
- **API and events:** `POST /api/reading/ingest {mode:'url', url, title?}` and `POST /api/cards {deckId, type:'basic', content, tags, source}` (shapes verified in `apps/extension/src/capture.ts`). `GET /api/decks`.
- **UI:** Two context menu entries. Badge shows a short result for 3 seconds. The popup shows the last result in text.
- **Repo placement:** both menus are in `apps/extension/src/service-worker.ts` (`lh-save-reader` and `lh-create-card`) with the request builders `buildReaderIngest`, `buildCardCreate`, `pickDeckId` and `resolveDeck` in `apps/extension/src/capture.ts`. Not built: the result badge, the popup status and the private window rule.
- **Dependencies:** EXN-001
- **Acceptance:**
  - [ ] `buildReaderIngest('ftp://x', 't')` returns null.
  - [ ] `buildReaderIngest('https://a.b/c', '  Title  ')` sends title 'Title'.
  - [ ] A 1500 character selection becomes a 1000 character card front.
  - [ ] A whitespace only selection sends nothing.
  - [ ] With the first endpoint down and the second up, the card is created on the second.
  - [ ] After a failed send the popup shows a failure line with the reason.
- **Test plan:** Unit in the extension test setup on `capture.ts` (pure functions): `reader_rejects_non_http`, `reader_trims_title_300`, `link_click_uses_link_url_without_tab_title`, `card_front_cut_1000`, `card_whitespace_selection_null`, `card_back_has_source_or_default`, `pickDeckId_skips_nonpositive_ids`, `sendToFirst_falls_through_to_second_base` with a fake fetch. Manual: both menu items in Chrome.
- **Sources:** `apps/extension/src/manifest.json` (verified: contextMenus permission).
- **Baseline:** `[x]` both menus, `buildReaderIngest`, `buildCardCreate`, `pickDeckId`, `sendToFirst` and `resolveDeck` exist (`apps/extension/src/capture.ts`, `apps/extension/src/service-worker.ts`, verified). Result badge, popup status and private window rule are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### EXN-004 Offline and retry in the extension

- **Parent / sub-features:** EXN-001.
- **What it does:** Today a capture made while the app is not running is lost silently, because `sendToFirst` swallows each network error. This entry adds a small retry queue in extension storage.
- **Rules and edge cases:**
  1. Verified behavior: `sendToFirst` tries each base in order, catches a thrown fetch, and returns null if none answered with `res.ok`; the caller then just returns.
  2. New: when the result is null, the request `{path, body}` is appended to a queue in `chrome.storage.local` under `captureQueue`.
  3. The queue holds at most 200 items (proposal). The oldest is dropped first and the drop count is shown.
  4. The existing 30 second alarm (`periodInMinutes: 0.5`, verified) also drains the queue, sending oldest first, stopping at the first failure.
  5. Each queued item keeps a `queuedAt` time and a `tries` count; after 20 tries (proposal) it moves to a 'failed' list the user can see and clear.
  6. A server response of 400 (bad request) is not retried: the item moves to failed at once, so a bad payload never loops.
  7. The queue stores the request body, which can contain the user's selected text. It never goes to logs, and Clear queue is one action.
  8. The badge shows the pending count when above 0.
- **Data:** `captureQueue: [{path, body, queuedAt, tries}]` and `captureFailed: [{path, queuedAt, reason}]` in `chrome.storage.local` (new keys). Idempotency key `clientId` added to the body so a retry after a lost response does not create two cards (see OFL entries).
- **API and events:** Same endpoints. Server accepts optional `clientId` and returns the existing id if seen (new, proposal).
- **UI:** Badge count, popup line 'N waiting to send', Retry now, Clear queue, and a failed list with reasons.
- **Repo placement:** `packages/core/src/extension/queue.ts` (new), tests `packages/core/tests/queue.test.ts` (new)
- **Dependencies:** FDV-006
- **Acceptance:**
  - [ ] With the app closed, a context menu card capture adds 1 queue item and the badge shows 1.
  - [ ] After the app starts, the next alarm sends it and the badge clears.
  - [ ] After 201 captures offline, the queue holds 200 and says 1 was dropped.
  - [ ] A 400 response moves the item to failed without further tries.
  - [ ] Retrying after a response was lost creates one card, not two.
- **Test plan:** Unit with a fake storage and fake fetch: `enqueue_on_all_bases_down`, `drain_oldest_first_stop_on_first_failure`, `cap_200_drops_oldest`, `bad_request_not_retried`, `tries_20_moves_to_failed`, `duplicate_clientId_returns_existing`. Manual: stop the app, capture, start the app, wait 30 seconds.
- **Sources:** `apps/extension/src/manifest.json` (verified: storage and alarms permissions).
- **Baseline:** `[~]` the 30 second alarm and `sendToFirst` exist (`apps/extension/src/service-worker.ts`, `apps/extension/src/capture.ts`, verified). Queue storage, drain, caps, badge and `clientId` are `[ ]`.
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
