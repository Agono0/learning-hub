# 17.34 QR and barcode capture

**Status:** reachable - `packages/core/src/capture/code-safety.ts` exists and the import graph reaches it; `packages/core/tests/code-safety.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover code scanning, link safety, QR creation, contact text, barcode notes, history and fixtures. Core capture is 17.1 to 17.16.

### QRS-001 QR and barcode scanning

- **Parent / sub-features:** QRS-000 codes. Children QRS-002 to QRS-008.
- **What it does:** The camera scans QR and barcodes and offers a capture of the decoded content after a confirm.
- **Rules and edge cases:**
  1. Decoded text is shown before any action.
  2. Links are never opened without a tap.
  3. ISBN barcodes offer a source entry (REF-001) without a lookup unless the user taps.
  4. Wi-Fi and contact codes are shown as text only.
  5. Scanning works offline.
  6. A torch toggle and manual entry exist.
- **Data:** none until saved.
- **API and events:** event `capture.code_scanned`.
- **UI:** a scan view.
- **Repo placement:** `packages/core/src/capture/codes.ts` (new), tests `packages/core/tests/codes.test.ts` (new)
- **Dependencies:** SCA-001, REF-001
- **Acceptance:**
  - [ ] Confirm before action.
  - [ ] No auto open.
  - [ ] ISBN source option.
  - [ ] Offline.
- **Test plan:** manual.
- **Sources:** platform barcode APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRS-002 Safety of scanned links

- **Parent / sub-features:** QRS-001.
- **What it does:** Scanned links show the full host and a warning for lookalike or shortened links.
- **Rules and edge cases:**
  1. Show the host in large text.
  2. Warn on shorteners and punycode hosts.
  3. Never follow redirects automatically.
  4. Copy and open are separate actions.
  5. Warnings are text.
  6. List of shorteners is a data file.
- **Data:** none.
- **API and events:** none.
- **UI:** a link card.
- **Repo placement:** `packages/core/src/capture/code-safety.ts` (new), tests `packages/core/tests/code-safety.test.ts` (new)
- **Dependencies:** QRS-001
- **Acceptance:**
  - [ ] Host shown.
  - [ ] Warnings.
  - [ ] No auto redirect.
  - [ ] Separate actions.
- **Test plan:** unit with samples.
- **Sources:** warning lists are not complete (stated in the UI).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRS-003 Create QR codes for sharing

- **Parent / sub-features:** QRS-001.
- **What it does:** A share link or text can be shown as a QR code for in person sharing.
- **Rules and edge cases:**
  1. Only for links the user already shares.
  2. Expiry follows the link.
  3. QR renders locally.
  4. Large display mode.
  5. Copy as image.
  6. Alt text states the link host.
- **Data:** none.
- **API and events:** none.
- **UI:** a QR dialog.
- **Repo placement:** `packages/core/src/capture/qr-create.ts` (new), tests `packages/core/tests/qr-create.test.ts` (new)
- **Dependencies:** CLN-001
- **Acceptance:**
  - [ ] Local render.
  - [ ] Expiry follows.
  - [ ] Large mode.
  - [ ] Alt text.
- **Test plan:** unit.
- **Sources:** QR library choice open (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRS-004 Business card and contact text capture

- **Parent / sub-features:** QRS-001.
- **What it does:** Contact text from a scan saves as a note, not as a contact.
- **Rules and edge cases:**
  1. Text only.
  2. No contact book access.
  3. User can copy fields.
  4. Phone and email shown as plain text.
  5. Local only default for contact data.
  6. Delete is easy.
- **Data:** note.
- **API and events:** none.
- **UI:** a note.
- **Repo placement:** `packages/core/src/capture/contact-text.ts` (new), tests `packages/core/tests/contact-text.test.ts` (new)
- **Dependencies:** CLN-002
- **Acceptance:**
  - [ ] Text only.
  - [ ] No contacts access.
  - [ ] Local default.
  - [ ] Delete.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRS-005 Book and product barcode notes

- **Parent / sub-features:** QRS-001.
- **What it does:** A barcode can start a note on a book or product with the code stored as a reference.
- **Rules and edge cases:**
  1. Code stored as text.
  2. No network lookup unless tapped.
  3. Lookup shows source before saving.
  4. Failure leaves the code only.
  5. Title entry manual.
  6. Links to REF-001 sources.
- **Data:** source row.
- **API and events:** none.
- **UI:** a note start.
- **Repo placement:** `packages/core/src/capture/barcode-note.ts` (new), tests `packages/core/tests/barcode-note.test.ts` (new)
- **Dependencies:** REF-001
- **Acceptance:**
  - [ ] Code stored.
  - [ ] Lookup on tap.
  - [ ] Failure handled.
  - [ ] Manual title.
- **Test plan:** unit.
- **Sources:** lookup service choice open (no paid service).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRS-006 Scan history

- **Parent / sub-features:** QRS-001.
- **What it does:** Scans are listed locally for 30 days with delete.
- **Rules and edge cases:**
  1. Entries show content and time.
  2. Link entries show the host.
  3. Clear all.
  4. History is local only.
  5. Off option.
  6. No sync.
- **Data:** local list.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/capture/scan-history.ts` (new), tests `packages/core/tests/scan-history.test.ts` (new)
- **Dependencies:** QRS-001
- **Acceptance:**
  - [ ] 30 days.
  - [ ] Clear all.
  - [ ] Local.
  - [ ] Off option.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRS-007 Accessibility of scanning

- **Parent / sub-features:** QRS-001.
- **What it does:** Scanning gives audio and haptic feedback and works with assistive tech.
- **Rules and edge cases:**
  1. Announce when a code is found.
  2. Guidance for framing in text.
  3. Manual entry always available.
  4. Haptic follows HFB-001.
  5. Large result text.
  6. No time pressure.
- **Data:** none.
- **API and events:** none.
- **UI:** a scan view.
- **Repo placement:** `packages/core/src/capture/scan-a11y.ts` (new), tests `packages/core/tests/scan-a11y.test.ts` (new)
- **Dependencies:** HFB-001, VCT-005
- **Acceptance:**
  - [ ] Announce found.
  - [ ] Manual entry.
  - [ ] Haptic twin.
  - [ ] No time pressure.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRS-008 Scan test fixtures

- **Parent / sub-features:** QRS-001.
- **What it does:** Printed fixture codes cover QR, EAN, Code 128 and damaged codes.
- **Rules and edge cases:**
  1. Fixtures listed with expected text.
  2. Tested at three distances.
  3. Lighting variations noted.
  4. Failures recorded.
  5. Results from real runs only.
  6. Stored in the repo as images under size limits.
- **Data:** images.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/scan-fixtures.ts` (new), tests `packages/core/tests/scan-fixtures.test.ts` (new)
- **Dependencies:** QRS-001
- **Acceptance:**
  - [ ] Fixtures listed.
  - [ ] Distances.
  - [ ] Failures recorded.
  - [ ] Real runs.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
