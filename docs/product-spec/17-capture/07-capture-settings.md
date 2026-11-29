# 17.7 Capture settings, destinations and tag management

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Settings surfaces named here do not exist yet unless a path is marked existing. Research: `../research/gap5-templates-clipping-capture-v2.md` section 11 (proposed design notes) and `../research/google-keep-inventory-04.md` (docs only).

### CST-001 Capture settings home

- **Parent / sub-features:** CST-000 settings. Children CST-002 destinations, CST-003 tags, CST-004 defaults.
- **What it does:** One settings section holds capture defaults: default destination, default mode, whether the preview shows, the capture address, transcription, OCR language and the queue state.
- **Rules and edge cases:**
  1. Each row shows the current value and one line of consequence, for example "Preview off, clips save in one tap".
  2. A row that depends on a permission shows its state and a link.
  3. Changes apply to the next capture, never to a capture in progress.
  4. Reset to defaults is scoped to this section and lists what changes.
  5. The section is reachable from the extension popup with one click and from the app settings.
- **Data:** `capture_settings` keys in the settings JSON.
- **API and events:** `PATCH /api/settings/capture`.
- **UI:** settings section with grouped rows.
- **Repo placement:** `apps/web/app/settings/capture/page.tsx` (new), extension link `apps/extension/src/popup.ts` (existing), tests `apps/web/tests/capture-settings.test.ts` (new).
- **Dependencies:** CLP-001, QCP-001, EML-001.
- **Acceptance:**
  - [ ] Every row shows value and consequence.
  - [ ] A permission dependent row shows its state.
  - [ ] Changes apply to the next capture only.
  - [ ] Reset lists its changes.
- **Test plan:** e2e change each setting and capture, manual, visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no capture settings exist.
- **Arabic and RTL:** rows mirror and each consequence line is translated.

### CST-002 Destination management and ordering

- **Parent / sub-features:** CST-001, CLP-001.
- **What it does:** A user manages the destinations offered at capture time: pin, reorder, rename the display label and remove a memory entry.
- **Rules and edge cases:**
  1. Pinned destinations appear first in the picker.
  2. A destination removed from memory stays reachable by search.
  3. A renamed display label affects only the picker, not the page title.
  4. Removing a memory entry asks once and does not delete anything.
  5. Ordering is per device, pinning is per account.
- **Data:** `capture_destination_prefs(user_id, destination_id, pinned, sort, label)`.
- **API and events:** `PUT /api/settings/capture/destinations`.
- **UI:** list with pin toggles and drag handles.
- **Repo placement:** `packages/core/src/capture/destination-prefs.ts` (new), tests `packages/core/tests/destination-prefs.test.ts` (new).
- **Dependencies:** CLP-001, CLP-003.
- **Acceptance:**
  - [ ] Pinned destinations come first.
  - [ ] Search still finds a removed memory entry.
  - [ ] A label change does not rename the page.
  - [ ] Order is per device and pins are per account.
- **Test plan:** unit on ordering, e2e picker check, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no destination management exists.
- **Arabic and RTL:** the label follows the interface language and the list mirrors.

### CST-003 Tag management for capture

- **Parent / sub-features:** CST-001, CLP-004.
- **What it does:** Tags created through capture are listed with usage counts, and a user can merge, rename or delete them with the effect on items shown before the action.
- **Rules and edge cases:**
  1. Rename updates all items and shows the item count first.
  2. Merge keeps the target tag and shows how many items move.
  3. Delete removes the tag from items and never deletes items.
  4. A tag used by more than 100 items requires a typed confirmation (proposal).
  5. Usage counts refresh at most once per minute.
- **Data:** tag rows with counts.
- **API and events:** `POST /api/tags/merge`, `PATCH /api/tags/:id`.
- **UI:** tag table with actions and a preview of the effect.
- **Repo placement:** `packages/core/src/capture/tags.ts` (new), page `apps/web/app/settings/tags/page.tsx` (new), tests `packages/core/tests/capture-tags.test.ts` (new).
- **Dependencies:** CLP-004.
- **Acceptance:**
  - [ ] Rename shows the item count first.
  - [ ] Merge moves items to the target tag.
  - [ ] Delete never deletes items.
  - [ ] A large tag needs a typed confirmation.
- **Test plan:** handler tests, e2e merge, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no tag management exists.
- **Arabic and RTL:** Arabic tags sort by the locale collation and the table mirrors.

### CST-004 Default mode and preview per surface

- **Parent / sub-features:** CST-001, CLP-005.
- **What it does:** Default clip mode and preview visibility are set per surface: extension, capture box, share sheet and email-in each have their own default.
- **Rules and edge cases:**
  1. The extension default can be a different mode from the share sheet default.
  2. Preview off is allowed only when the mode is bookmark or simplified text, because those are lossy (proposal).
  3. A surface with preview off still shows a fallback notice when extraction fails.
  4. Changing a default does not change items already saved.
  5. A default that requires a permission not granted is marked as unavailable.
- **Data:** `capture_defaults(surface, mode, preview)`.
- **API and events:** part of the capture settings patch.
- **UI:** per surface rows with a mode select and a preview switch.
- **Repo placement:** `packages/core/src/capture/defaults.ts` (new), tests `packages/core/tests/capture-defaults.test.ts` (new).
- **Dependencies:** CLP-002, CLP-005.
- **Acceptance:**
  - [ ] Each surface keeps its own default.
  - [ ] Preview off is limited to lossy modes.
  - [ ] A failure still shows the fallback notice.
  - [ ] Existing items are unchanged.
- **Test plan:** unit on the rule, e2e per surface, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no per surface defaults exist.
- **Arabic and RTL:** the mode names are translated and the rows mirror.

### CST-005 Capture address management

- **Parent / sub-features:** CST-001, EML-001.
- **What it does:** The capture address section shows the masked address, copies it, rotates it, lists held mail and manages the sender allow and block lists.
- **Rules and edge cases:**
  1. Copy puts the full address on the clipboard and shows a 2 second confirmation.
  2. Rotation warns that the old address works for 24 hours.
  3. The held list shows sender, subject and time, with release and delete per item.
  4. The allow and block lists accept a full address or a domain.
  5. A domain rule is shown with its item count.
- **Data:** capture address and list rows.
- **API and events:** `POST /api/capture/address/rotate`, `POST /api/capture/senders`.
- **UI:** section with four blocks: address, held, allow, block.
- **Repo placement:** `apps/web/app/settings/capture/address/page.tsx` (new), tests `apps/web/tests/capture-address-settings.test.ts` (new).
- **Dependencies:** EML-001, EML-004.
- **Acceptance:**
  - [ ] The address is masked until copied.
  - [ ] Rotation warns about the 24 hour window.
  - [ ] Held mail can be released or deleted.
  - [ ] Domain rules show their item count.
- **Test plan:** handler tests, e2e rotation, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no address settings exist.
- **Arabic and RTL:** the address stays LTR inside a mirrored section.

### CST-006 OCR language and scan defaults

- **Parent / sub-features:** CST-001, OCR-002.
- **What it does:** The scan section sets the default recognition languages (up to three), whether handwriting is attempted, and whether the image is kept when text is produced.
- **Rules and edge cases:**
  1. Language order matters: the first language is tried first and mixed detection follows.
  2. Handwriting recognition is off by default and states that quality is lower.
  3. Keeping the image is on by default and cannot be turned off for handwriting.
  4. A language pack not installed shows an install action with its size.
  5. Changing languages applies to new scans only.
- **Data:** `scan_defaults(languages, handwriting, keep_image)`.
- **API and events:** part of the capture settings patch.
- **UI:** language chips with drag order and two switches.
- **Repo placement:** `packages/core/src/ocr/defaults.ts` (new), tests `packages/core/tests/scan-defaults.test.ts` (new).
- **Dependencies:** OCR-001, OCR-003.
- **Acceptance:**
  - [ ] Language order affects recognition.
  - [ ] Handwriting is off by default.
  - [ ] Keeping the image is forced for handwriting.
  - [ ] A missing pack shows an install action.
- **Test plan:** unit on ordering, manual with a mixed page.
- **Sources:** our design.
- **Baseline:** `[ ]` no scan defaults exist.
- **Arabic and RTL:** Arabic is offered as a first language and the chips mirror.

### CST-007 Queue and failure console

- **Parent / sub-features:** CST-001, CAP-004.
- **What it does:** A console lists queued, failed and parked captures with a per item reason, and offers retry, discard and open actions.
- **Rules and edge cases:**
  1. Each row shows kind, size, capture time, attempts and the error code in plain words.
  2. Retry is per item and per selection up to 50.
  3. Discard removes the item from the queue and states that nothing was saved.
  4. Parked items explain why retrying will not help.
  5. The console never shows item content.
- **Data:** `capture_jobs` rows.
- **API and events:** `POST /api/capture/queue/:id/retry`.
- **UI:** table with filters by state and a detail line.
- **Repo placement:** `apps/web/app/settings/capture/queue/page.tsx` (new), tests `apps/web/tests/capture-queue-console.test.ts` (new).
- **Dependencies:** CAP-004, CAP-010.
- **Acceptance:**
  - [ ] Every row shows a plain words reason.
  - [ ] Bulk retry is capped at 50.
  - [ ] Discard states nothing was saved.
  - [ ] No content appears in the console.
- **Test plan:** e2e with injected failures, manual, review of the wording.
- **Sources:** our design.
- **Baseline:** `[ ]` no queue console exists.
- **Arabic and RTL:** error codes stay Latin and the plain words reason is translated.

### CST-008 Capture notifications and quiet rules

- **Parent / sub-features:** CST-001, MOB-011.
- **What it does:** Capture notifications are limited to two kinds: a failed capture that needs the user and a held mail that needs a decision, and both follow quiet hours.
- **Rules and edge cases:**
  1. A successful capture never notifies.
  2. A failure notifies once per item, not per retry.
  3. A held mail digest notifies at most once per day.
  4. Quiet hours suppress both and queue a summary.
  5. Turning capture notifications off keeps the console and the held list as the record.
- **Data:** notification preferences per channel.
- **API and events:** notification scheduling through the existing center.
- **UI:** two switches with a preview line.
- **Repo placement:** `packages/core/src/capture/notify.ts` (new), tests `packages/core/tests/capture-notify.test.ts` (new).
- **Dependencies:** MOB-011, CAP-004.
- **Acceptance:**
  - [ ] Success never notifies.
  - [ ] A failure notifies once.
  - [ ] Held mail digests at most daily.
  - [ ] Quiet hours queue a summary.
- **Test plan:** unit on the scheduler, manual with a forced failure.
- **Sources:** our design.
- **Baseline:** `[ ]` no capture notifications exist.
- **Arabic and RTL:** notification text is localized at schedule time.

### CST-009 Extension settings and site access

- **Parent / sub-features:** CST-001, CLP-011.
- **What it does:** Extension settings show site access mode, the per site list, the keyboard shortcut and the version, and every change states its effect.
- **Rules and edge cases:**
  1. Site access has three modes: active tab only, allow list, all sites.
  2. The allow list shows sites with a count of clips per site.
  3. Changing to all sites requires a confirmation naming what it means.
  4. The shortcut is editable with conflict detection.
  5. Version and update state are shown with a check action.
- **Data:** extension storage for site access.
- **API and events:** none.
- **UI:** extension options page with three sections.
- **Repo placement:** `apps/extension/src/options.html` (new), `apps/extension/src/permissions.ts` (new), tests `apps/extension/tests/options.test.ts` (new).
- **Dependencies:** CLP-011.
- **Acceptance:**
  - [ ] Three access modes exist.
  - [ ] The allow list shows per site counts.
  - [ ] All sites needs a confirmation.
  - [ ] The shortcut detects conflicts.
- **Test plan:** extension test, manual install, review of the copy.
- **Sources:** our design.
- **Baseline:** `[ ]` no options page exists.
- **Arabic and RTL:** the options page is translated and site names stay LTR.

### CST-010 Capture settings import and export

- **Parent / sub-features:** CST-001, area 15.
- **What it does:** Capture settings, templates and destination preferences export as one JSON file and import on another device, with secrets excluded.
- **Rules and edge cases:**
  1. The file never contains the capture address, tokens or sender lists.
  2. Import validates the schema version and refuses a newer file with a message.
  3. Import merges by key and asks before replacing a differing value.
  4. The file is at most 256 KB and refused above that.
  5. Export states what is excluded.
- **Data:** none.
- **API and events:** `GET/POST /api/settings/capture/transfer`.
- **UI:** export and import rows with a summary of what will change.
- **Repo placement:** `packages/core/src/capture/settings-file.ts` (new), tests `packages/core/tests/capture-settings-file.test.ts` (new).
- **Dependencies:** CST-001, TPL-008.
- **Acceptance:**
  - [ ] No address or token appears in the file.
  - [ ] A newer schema is refused with a message.
  - [ ] Import asks before replacing.
  - [ ] The size cap is enforced.
- **Test plan:** round trip test, file inspection, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no settings transfer exists.
- **Arabic and RTL:** the file keeps Arabic strings as UTF-8 and the UI mirrors.
