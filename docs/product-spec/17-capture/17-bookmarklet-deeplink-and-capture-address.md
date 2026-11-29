# 17.17 Bookmarklet, deep link and capture address

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover extra ways into the inbox: bookmarklet, deep links and a private email address. Core capture is 17.1 to 17.16.

### BKL-001 Bookmarklet capture
- **Parent / sub-features:** BKL-000 web entry points. Children BKL-002 to BKL-008.
- **What it does:** A bookmarklet captures the current page into the inbox from any desktop browser without installing the extension.
- **Rules and edge cases:**
  1. The bookmarklet sends the page URL, title and selected text only, never the full page body, unless the user chose full text.
  2. It posts to our API with the user's session; if signed out it opens the sign in page with a return.
  3. It works on pages with strict CSP by opening a small popup window instead of injecting a script.
  4. A visible confirmation says saved or failed.
  5. The bookmarklet has a version number and old versions keep working for 90 days (proposal).
  6. No third party script or tracker is loaded.
- **Data:** capture row with `source='bookmarklet'`.
- **API and events:** `POST /api/capture/web`; event `capture.created`.
- **UI:** a settings page with the bookmarklet to drag.
- **Repo placement:** `packages/core/src/capture/bookmarklet.ts` (new), tests `packages/core/tests/bookmarklet.test.ts` (new)
- **Dependencies:** ['CLP-001', 'EML-001']
- **Acceptance:**
  - [ ] Bookmarklet saves URL, title and selection.
  - [ ] Strict CSP pages use the popup path.
  - [ ] Signed out users return after sign in.
  - [ ] No third party script loads.
- **Test plan:** manual in two browsers, API test.
- **Sources:** extension manifest `apps/extension/src/manifest.json` (verified) for the richer path.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** selected Arabic text is saved with its direction.

### BKL-002 URL scheme and deep link capture
- **Parent / sub-features:** BKL-001.
- **What it does:** A scheme link such as the app's own scheme opens the app with a prefilled capture on mobile and desktop.
- **Rules and edge cases:**
  1. The link carries text or URL in a bounded parameter, up to 4000 characters (proposal).
  2. The app shows a confirm sheet; nothing saves without a tap.
  3. Unknown parameters are ignored.
  4. A link from an untrusted page never auto saves.
  5. Links work from the Shortcuts style automation on the OS.
  6. The scheme is documented in a help page.
- **Data:** none until confirmed.
- **API and events:** event `capture.deeplink_opened`.
- **UI:** a confirm sheet.
- **Repo placement:** `packages/core/src/capture/deeplink.ts` (new), tests `packages/core/tests/deeplink.test.ts` (new)
- **Dependencies:** ['BKL-001', 'ITG-001']
- **Acceptance:**
  - [ ] Link opens a prefilled sheet.
  - [ ] No auto save.
  - [ ] Long input is truncated with notice.
  - [ ] Unknown params ignored.
- **Test plan:** URL parser test, manual.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (verified) for the desktop scheme.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BKL-003 Share to a quick note by email address
- **Parent / sub-features:** BKL-001.
- **What it does:** Each user has a private capture address that turns an email into a capture, with a way to rotate it.
- **Rules and edge cases:**
  1. The address has a long random token and can be rotated at once.
  2. Only emails from verified sender addresses of the user are accepted by default.
  3. Attachments are limited to the file rules in CAP-005.
  4. Mail bodies are stored as text; remote images are never fetched.
  5. A rejected mail is listed in the log with a reason.
  6. Replying to the address sends nothing.
- **Data:** `capture_address` table, migration `063` (placeholder).
- **API and events:** event `capture.email_in`.
- **UI:** an address card with copy and rotate.
- **Repo placement:** `packages/core/src/capture/email-address.ts` (new), tests `packages/core/tests/email-address.test.ts` (new)
- **Dependencies:** ['EML-001', 'CAP-005']
- **Acceptance:**
  - [ ] Rotate invalidates the old address at once.
  - [ ] Unverified senders are rejected and logged.
  - [ ] Remote images are not fetched.
  - [ ] Attachment limits hold.
- **Test plan:** mail fixture test.
- **Sources:** our design. Needs an inbound mail service; the choice is open and no paid service is assumed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BKL-004 Capture from print and PDF viewers
- **Parent / sub-features:** BKL-001.
- **What it does:** A PDF opened in the browser can be captured with its URL and a named page range.
- **Rules and edge cases:**
  1. The capture stores the URL and optional page range, and offers to download the file when the licence allows.
  2. A PDF behind a login is saved as a link only.
  3. Size above the file limit becomes a link only.
  4. The page range is shown in the capture title.
  5. The reader opens the PDF at the first captured page.
  6. No file is stored without user action.
- **Data:** capture row with range.
- **API and events:** `POST /api/capture/web`.
- **UI:** a range field.
- **Repo placement:** `packages/core/src/capture/pdf-link.ts` (new), tests `packages/core/tests/pdf-link.test.ts` (new)
- **Dependencies:** ['BKL-001', 'PDF-001']
- **Acceptance:**
  - [ ] Range is stored and shown.
  - [ ] Login PDFs become links.
  - [ ] Reader opens at the range.
  - [ ] No silent file store.
- **Test plan:** unit and manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BKL-005 Duplicate URL detection
- **Parent / sub-features:** BKL-001.
- **What it does:** Capturing a URL already saved shows the existing item and offers merge or save anyway.
- **Rules and edge cases:**
  1. URLs are normalized: scheme, host case, trailing slash, tracking parameters removed from a fixed list.
  2. Fragment is kept for page anchors.
  3. Two captures of one URL with different selections are kept as two notes under one source.
  4. The user decides; no silent merge.
  5. Detection works offline against local data.
  6. A test list of 30 URL pairs covers the rules.
- **Data:** `captures.url_key` index.
- **API and events:** none.
- **UI:** a prompt with the existing item.
- **Repo placement:** `packages/core/src/capture/url-key.ts` (new), tests `packages/core/tests/url-key.test.ts` (new)
- **Dependencies:** ['BKL-001']
- **Acceptance:**
  - [ ] Normalization passes 30 cases.
  - [ ] No silent merge.
  - [ ] Works offline.
  - [ ] Prompt shows existing item.
- **Test plan:** unit with the 30 pairs.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BKL-006 Capture settings and rules
- **Parent / sub-features:** BKL-001.
- **What it does:** A settings page sets the default inbox, tags and full text or link only per source.
- **Rules and edge cases:**
  1. Defaults exist per source: bookmarklet, email, share, widget.
  2. A default course or topic can be set.
  3. Changes apply to future captures only.
  4. A reset restores defaults.
  5. Settings sync across devices.
  6. The page states what each source stores.
- **Data:** `capture_prefs` keyed by source.
- **API and events:** `PATCH /api/capture/prefs`.
- **UI:** a settings page.
- **Repo placement:** `packages/core/src/capture/prefs.ts` (new), tests `packages/core/tests/prefs.test.ts` (new)
- **Dependencies:** ['BKL-001', 'PRF-001']
- **Acceptance:**
  - [ ] Per source defaults work.
  - [ ] Future only.
  - [ ] Reset works.
  - [ ] Page states storage.
- **Test plan:** unit and manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BKL-007 Capture log and failure recovery
- **Parent / sub-features:** BKL-001.
- **What it does:** A log lists the last 100 captures with status, and failed ones can be retried or discarded.
- **Rules and edge cases:**
  1. Statuses: saved, failed, rejected, duplicate.
  2. Failures keep their payload for 30 days for retry.
  3. Retry is one action and shows the new status.
  4. Discard removes the payload.
  5. The log is local first and syncs.
  6. Payload text is never shown in notifications.
- **Data:** `capture_log`, migration `063` (placeholder).
- **API and events:** event `capture.retried`.
- **UI:** a log list.
- **Repo placement:** `packages/core/src/capture/log.ts` (new), tests `packages/core/tests/log.test.ts` (new)
- **Dependencies:** ['BKL-001']
- **Acceptance:**
  - [ ] Last 100 shown.
  - [ ] Retry works.
  - [ ] Discard deletes the payload.
  - [ ] Notifications hide content.
- **Test plan:** unit and manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BKL-008 Help and troubleshooting for capture
- **Parent / sub-features:** BKL-001.
- **What it does:** A help page explains each capture route and fixes common problems in plain steps.
- **Rules and edge cases:**
  1. Each route has a short how to and a what it stores line.
  2. Common failures list a cause and a fix.
  3. The page is offline readable.
  4. It links to settings for each route.
  5. No claim is made that is not verified in a test.
  6. The text exists in English and Arabic.
- **Data:** static content.
- **API and events:** none.
- **UI:** a help page.
- **Repo placement:** `packages/core/src/capture/help.ts` (new), tests `packages/core/tests/help.test.ts` (new)
- **Dependencies:** ['BKL-006']
- **Acceptance:**
  - [ ] Each route is covered.
  - [ ] Offline readable.
  - [ ] Arabic version exists.
  - [ ] Claims are test backed.
- **Test plan:** content review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** the Arabic page is written, not machine translated, and reviewed.
