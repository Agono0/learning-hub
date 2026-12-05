# 17.7 Capture settings, destinations and tag management

**Status:** reachable - `apps/web/app/inbox/organize/page.tsx` exists and the import graph reaches it; `apps/web/tests/capture-queue-console-map.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[~]` the settings home is `/settings/capture` (`apps/web/src/components/capture/CaptureSettingsPanel.tsx`): rows with a value and one line of consequence, and a section reset that lists what it changes first. Permission rows, apply-when and the popup entry point are `[ ]`; the row model is `packages/core/src/capture/settings-home.ts`.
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
- **Baseline:** `[x]` destinations on `/settings/capture`: pin, rename the label only, forget with one confirmation that deletes nothing, find a forgotten one by search, reset. The share sheet picks its chips through the same preferences (`apps/web/src/lib/capture-destination-store.ts`, used by `ShareStudio.tsx`), covered by `apps/web/tests/dom/capture-settings-panel.test.tsx`. Preferences are kept on this device until account settings sync lands.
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
- **Baseline:** `[~]` tag management is the organize page (`apps/web/app/inbox/organize/page.tsx`, MSC-004, with undo). CST-003's confirmation rules are on it: rename and remove show how many captures they touch before anything is sent, a tag on more than a hundred captures needs its name typed, and the counts refresh at most once a minute (`packages/core/src/capture/tag-settings.ts`), covered by `apps/web/tests/dom/organize-tag-confirm.test.tsx`. Delete never deletes a capture. A merge control is `[ ]`: the route takes it, the page has no button.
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
- **Baseline:** `[~]` no per surface defaults; per-surface defaults, preview off limited to lossy modes, the failure fallback notice and unavailable defaults that need a permission are in `packages/core/src/capture/surface-defaults.ts` with tests in `packages/core/tests/capture-settings.test.ts`; the section is `[x]` on `/settings/capture` (`apps/web/src/components/capture/settings/DefaultsSection.tsx`), with the same choice offered by the clip studio that takes a mode (`apps/web/src/components/capture/CaptureClipStudio.tsx`). Tests: `apps/web/tests/dom/capture-settings-sections.test.tsx` for the section and the studio's default, `packages/core/tests/capture-settings-home.test.ts` for the rules.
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
- **Baseline:** `[~]` masked copy with a two second confirmation, the 24 hour rotation warning, held mail rows with release and delete, and address or domain rules with item counts are in `packages/core/src/capture/address-settings.ts` with tests in `packages/core/tests/capture-settings.test.ts`; the section is `[x]` on `/settings/capture` (`apps/web/src/components/capture/CaptureMailPanel.tsx`) over `GET/POST /api/capture/mail/settings`: the address is masked with a two second Copy, aliases are listed and turned off up to the ten cap, both sender lists take an address or a domain with its sender count, held mail shows sender, subject and date with Keep it and Delete, and the day's usage sits above the list. Tests: `apps/web/tests/capture-mail-settings-api.test.ts` and `apps/web/tests/dom/capture-mail-panel.test.tsx`. Rotation itself and the one-change-a-day control are `[ ]`.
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
- **Baseline:** `[~]` no scan defaults; language order with mixed detection last, handwriting off with the image kept and forced for handwriting, the missing pack install action and new-scans-only timing are in `packages/core/src/capture/scan-defaults.ts` with tests in `packages/core/tests/capture-settings.test.ts`; the settings UI is `[ ]`.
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
- **Baseline:** `[~]` no queue console; plain words per error code, rows without content, a bulk retry capped at 50, discard that states nothing was saved and parked reasons are in `packages/core/src/capture/queue-console.ts` with tests in `packages/core/tests/capture-settings.test.ts`; the console UI is `[ ]`.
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
- **Baseline:** `[~]` no capture notifications; success never notifies, a failure notifies once per item, the held digest is at most daily, quiet hours queue a summary and notifications off keeps the console and held list are in `packages/core/src/capture/capture-notifications.ts` with tests in `packages/core/tests/capture-settings.test.ts`; the OS notification wiring is `[ ]`.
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
- **Baseline:** `[~]` no options page; the three access modes, per site clip counts, the all-sites confirmation, shortcut conflict detection and the version state are in `packages/core/src/capture/extension-settings.ts` with tests in `packages/core/tests/capture-settings.test.ts`; the options page itself is `[ ]` and no manifest or permission changed.
- **Arabic and RTL:** the options page is translated and site names stay LTR.

### CST-010 Capture settings import and export

- **Parent / sub-features:** CST-001, area 15.
- **What it does:** Capture settings import and export. Correction from reading: a whole database backup route already exists and is the model for this entry. It exports a sanitized file with secrets stripped, accepts the file back in a replace mode (the default) or a non-destructive merge mode, and enforces a 64 MiB limit on streamed bytes. The capture settings file should reuse its pieces and use a far smaller limit.
- **Rules and edge cases:**
  1. Verified: `GET /api/backup` returns the sanitized backup as a download named `learning-hub-backup-YYYY-MM-DD.json` (the date is the UTC date, so late evening in Cairo can name the file with the next day's date, which is a cosmetic gap), with `no-store` caching.
  2. Verified: `POST /api/backup` without a mode runs a full replace (all data) inside one transaction after schema validation, and with `?mode=merge` runs a union merge of append only logs; there is no confirmation step on the server, so a client that omits the mode replaces everything; a capture settings import must never default to replace.
  3. Verified: the route accepts a plain file, an encrypted envelope, or a wrapper with the envelope and a passphrase; an encrypted file without a passphrase (body or stored sync passphrase) is refused with 'Backup file is encrypted - enter its passphrase to restore', and a wrong passphrase returns the decryption error as a 400.
  4. Verified: the body is read by counting the bytes that arrive, cancelled as soon as the count passes the limit (413, 'backup payload exceeds the 64MB limit') before any parse; the header is only a quick refusal; non JSON gives 400 'Request body must be valid JSON'; the retained text can be about twice the body size for non ASCII text, so Arabic content costs more memory than its size suggests.
  5. Rule: the capture settings file is a separate small export: `GET /api/settings/capture/transfer` returns the capture section only (preferences, templates, destination defaults, shortcut choices) and never the capture address, tokens, sender lists, pairing token or sync passphrase; the file name is `learning-hub-capture-settings-YYYY-MM-DD.json` with the learner's local date.
  6. Rule: the limit is 256 KB and is enforced with the same streamed byte count (`readBoundedJson` with a smaller limit; the helper already takes the limit as a parameter), and the message names the limit: 'capture settings file exceeds 256 KB'.
  7. Rule: import has two modes and no default: the request must say `mode=preview` or `mode=apply`; preview returns the list of keys that would change (key, current value, new value) and changes nothing; apply takes the same file plus a list of keys the learner accepted, and replaces only those.
  8. Rule: a file with a schema version newer than the app's is refused with 'This file was made by a newer version of Learning HUB (file 3, app 2). Update the app to import it.'; an older version is migrated by a named step per version, and unknown keys are ignored and listed in the preview.
  9. Rule: the file may be encrypted with a passphrase using the same envelope as the backup (`isEncryptedSyncEnvelope`); a plain file is allowed because it holds no secrets; the passphrase is never stored by the transfer.
  10. Rule: the preview and apply steps write one audit line (time, mode, number of keys changed, no values) so a surprising change can be traced.
- **Data:** File fields: `schemaVersion` (integer), `exportedAt` (ISO time), `app` (version text), `settings` (object keyed by setting name), `templates` (array), `excludes` (array of the names left out, so the export can state what is missing). No new stored field except the audit line (proposed migration 091 placeholder).
- **API and events:** Proposed `GET /api/settings/capture/transfer` and `POST /api/settings/capture/transfer?mode=preview|apply`; reuses `isEncryptedSyncEnvelope`, `decryptSyncPayload` and `readBoundedJson` from the backup route's imports.
- **UI:** An Export row stating what is left out, an Import row that opens a file picker, a preview list of changes with a checkbox per key and 'Apply selected', and the named refusal messages.
- **Repo placement:** `packages/core/src/capture/settings-file.ts` (new), tests `packages/core/tests/capture-settings-file.test.ts` (new).
- **Dependencies:** CST-001, TPL-008.
- **Acceptance:**
  - [ ] The exported file contains no key named address, token, sender, pairing or passphrase (checked by a test that scans key names and values for the stored secrets).
  - [ ] A 300 KB file is refused with the message naming 256 KB before it is parsed.
  - [ ] A request with no mode is refused with 400.
  - [ ] A file with schema version 3 on an app at version 2 is refused with both numbers.
  - [ ] Preview changes nothing; apply changes only the checked keys.
  - [ ] The file name uses the local date.
  - [ ] An encrypted file with the wrong passphrase gives the decryption error and changes nothing.
- **Test plan:** Tests (route and core; the backup route has its own tests with a small limit parameter, not read): `export_has_no_secret_keys`, `export_lists_excluded_names`, `export_file_name_local_date` (fails today for the backup route: UTC date), `import_over_256kb_refused_before_parse`, `import_without_mode_400`, `preview_changes_nothing`, `apply_only_checked_keys`, `newer_schema_refused_with_numbers`, `older_schema_migrated`, `unknown_keys_listed_and_ignored`, `encrypted_file_wrong_passphrase_400_no_change`, `encrypted_file_without_passphrase_400`, `audit_line_has_no_values`, `backup_post_defaults_to_replace_today` (documents, by reading), `arabic_template_names_round_trip_utf8`.
- **Sources:** `apps/web/src/server/handlers/backup/route.ts` (read in full: export, replace and merge modes, encrypted envelopes) and `apps/web/src/server/handlers/backup/bounded-json.ts` (read in full: the streamed byte limit); by reading, not run.
- **Baseline:** `[~]` a whole backup with secret stripping, replace and merge modes, encrypted envelopes and a streamed byte limit exist (read); a capture only file, a 256 KB limit, a mandatory mode, a preview with per key choice, version messages and an audit line are `[ ]`; the earlier note that no transfer exists is true for capture settings only.
- **Arabic and RTL:** Arabic template names and strings stay as UTF-8; the byte count is by bytes, so Arabic text reaches 256 KB at about half the character count of English text; the preview mirrors in right to left and shows each value in its own direction.
