**Area 6 of 8 — capture: consent, the extension, the settings screen, provenance (part 2 of 2).** Ids here match the index in the issue body; the full text of each task is below, and this is where a PR body copies from.

### Part 2 of 2: consent and notifications, the extension, the settings screen, provenance
### E. Consent and notifications

#### CAP-23. missing: no consent step for the microphone, the camera or the clipboard outside dictation (CAP-008)

**Why.** `capture-consent.ts` holds five rules: the prompt names the feature and what is recorded, a denial disables only that kind with a way back, the clipboard is read only on an explicit paste, a permission revoked in system settings is noticed on the next use, and nothing records before the press. It has no caller. Dictation has its own consent dialog (`VoiceConsentDialog.tsx`, spec 18.71 WHS-002) which covers the speech engine's upload, not CAP-008. The voice capture panel calls `getUserMedia({audio: true})` directly (`VoiceCapturePanel.tsx:98`), the camera path is a file input, and the clipboard is read in `ShareStudio`/the scan panel on a button press with no prompt — that last one is arguably already compliant, which is exactly the sort of thing to check rather than assume.

**What to change.** Wire the three: `consentPrompt('microphone')` before the first `getUserMedia` in `VoiceCapturePanel` (once per device, remembered, with `afterDenial` disabling the voice panel's record button and naming the way back); `consentPrompt('camera')` before the scan view's first camera open (CAP-14); `clipboardRead(explicitPaste)` at every `readText` call site so a paste button is the only reader; `revokedOnUse` on the next attempt of each kind, so a permission removed in the browser's settings shows the re-enable path instead of a silent failure.

**Done looks like.** First voice capture shows one sentence naming the microphone and what is recorded; declining disables only the microphone button and says how to re-enable it; the camera asks its own question once; nothing records before a press; revoking the microphone in the browser and pressing record shows the re-enable line rather than nothing happening.

**Verify.** DOM tests for each of the three prompts and each denial; a unit test for `revokedOnUse`'s state transition (the module has one in `capture-routing-privacy.test.ts` — check it covers both directions).

**Depends on.** CAP-14 for the camera half.

**Size.** M, one PR.

#### CAP-24. missing: a capture never notifies, including the failures the console is supposed to explain (CST-008)

**Why.** `capture-notifications.ts`: a successful capture never notifies, a failure notifies once per item and not once per retry, the held digest is at most daily, quiet hours suppress both and queue a summary, and turning notifications off keeps the console and the held list as the record. No caller. The app has notification plumbing (`apps/web/src/platform/permissions.ts` line 189 `new Notification`, `reminders.ts`, the worker's `showNotification`), and `packages/core/src/notification-center` owns channels and quiet hours for everything else — so this task is mostly a wiring question plus one decision: does capture use its own quiet hours or the notification center's? Use the notification center's, and if `capture-notifications.ts` disagrees with it in any rule, the notification center wins and the module's header says so.

**What to change.** One module `apps/web/src/lib/capture-notify.ts` that takes a capture outcome and decides with `shouldNotify`, `failureNotification` (keyed by item id, persisted), `digestNotification` and `quietHours`, then sends through the notification center. Wire it at: a failed outbox send, a parked item, a held mail digest (CAP-21), and never on a successful capture. Add a settings row "Notifications for capture" with the off state whose consequence line is `notificationsOff()`'s answer.

**Done looks like.** Turn the phone's network off, capture three things, bring it back with the server refusing (a 415): one notification per failed item, never one per retry; quiet hours on: no notification and one summary afterwards; notifications off: nothing, and the queue console lists all three with their codes.

**Verify.** Unit tests over the four functions with an injected clock and a fake sender; DOM test for the settings row; a manual quiet-hours check recorded in the PR body.

**Depends on.** CAP-3 (the console is where the record lives), CAP-11 (the send path).

**Size.** M, one PR.

---

### F. The extension: settings and site access

#### CAP-25. broken: the extension asks for every site at install and has no options page at all (CPA-001, CST-009)

**Why.** `apps/extension/src/manifest.json` requests `host_permissions: ["http://127.0.0.1/*", "http://localhost/*", "<all_urls>"]` plus `scripting`, `declarativeNetRequest`, `declarativeNetRequestWithHostAccess`, `tabs`, `webNavigation`, `contextMenus`, `alarms`, `storage`. There is no `optional_host_permissions`, no `options_page`, and the popup (`popup.ts`) is a pairing form plus a lock status plus a stale-clip count. `extension-settings.ts` — the three access modes in widening order, the allow list with a clip count per site, the all-sites confirmation that names what it means, the shortcut editor with conflict detection, the version with its update state — has no caller. `access/grants.ts`, `site-list.ts`, `prompt.ts`, `private-context.ts`, `capability-matrix.ts` and `audit.ts` have no caller either. So the extension ships with the widest possible host access and no way to narrow it, on a product whose own spec says capture reads no page content at all (`capability-matrix.ts`: "Capture reads no page content at all, so it keeps working; blocking is the only feature that needs all sites").

**What to change.**
1. Manifest: move `<all_urls>` out of `host_permissions` into `optional_host_permissions`, keep the loopback origins, and add `options_page: "options.html"`.
2. Options page (`apps/extension/src/options.html` + `options.ts`): the three access modes from `accessModes()`, the allow list from `allowList()` with each site's clip count, `wideningConfirmation('all-sites')` as the confirmation before widening, `shortcutEdit(current, next, taken)` for the `save-page` command with `chrome.commands.getAll()` as the conflict source, and `versionState(installed, latest, checkedAt)` with a check action.
3. The site list from `siteRows(grants, lastClip)` with `removeOne`/`removeAll` (remove all keeps `APP_ORIGIN`), revoking one origin only, and never touching captured items.
4. Do not ship the narrowing without the request flow in CAP-26 — an extension that asks for nothing and cannot ask is a capture button that never works.

**Done looks like.** A fresh install asks for nothing but loopback; pressing Save page on a site shows our one-sentence explanation and then the browser's own prompt; after allowing, the site appears in the options list with a clip count and a Remove that revokes that origin only; switching to "all sites" shows the confirmation first.

**Verify.** `apps/extension/tests/extension.test.ts` and `capture-site-access.test.ts` exist for the rules; add `apps/extension/tests/options-page.test.ts` over a stubbed `chrome.*`. Manual: load the unpacked extension, check `chrome://extensions` shows no "read and change all your data" until a site is allowed — put that line in the PR body.

**Depends on.** CAP-26.

**Size.** L, one PR, and it is the largest remaining piece of the extension.

#### CAP-26. missing: no access request, no denial memory, no capability rows (CPA-002, CPA-004, CPA-008)

**Why.** `access/prompt.ts` (`accessExplanation`: one sentence naming the action, four exclusions, before the browser prompt, never a paraphrase of it; `requestAllowedFrom('user-action')`; `DENIAL_SUPPRESSION_DAYS = 30` after a second denial), `access/capability-matrix.ts` (`capabilityRows`: capture works with no access, blocking is the only loss, pairing needs loopback; the first-run lines; the lock rule) and `access/audit.ts` (`CAPABILITY_AUDIT`: six permissions and two native capabilities, each with what uses it and what is lost without it, two marked removable, and a release check that fails when a permission has no row) have no callers. `docs/security/` has no capture audit document.

**What to change.** The popup gains: a first-run block from `capabilityRows({allSites:false, loopback:true})` naming what works with no access; a Save-page button that, when the current origin is not granted, shows `accessExplanation(origin)` inline and then calls `chrome.permissions.request({origins:[origin + '/*']})` from that click only; a denied state from `prompt.ts` that suppresses the ask for 30 days after a second denial and offers the options page instead; and the capability rows as a small table so the state is legible. Add `docs/security/capture-capability-audit.md` generated from `CAPABILITY_AUDIT` with a test that the document and the module agree (the module's release check needs a caller to mean anything).

**Done looks like.** A first run explains that capture works without access and that blocking needs all sites; a click grants one origin; two denials in a row stop the ask for thirty days with a line saying so; the audit document lists every permission the manifest declares, and a test fails if the manifest gains one without a row.

**Verify.** `apps/extension/tests/capture-access.test.ts` (exists) plus a new `capability-audit-doc.test.ts` that parses the manifest and compares to `CAPABILITY_AUDIT`.

**Depends on.** CAP-25 for the popup and the manifest.

**Size.** M, one PR.

#### CAP-27. missing: a private window is captured as if it were not (CPA-005)

**Why.** `access/private-context.ts`: private access is off until the browser switch is on, a private clip carries a mark the user sees and the export leaves out, a private URL never enters the site list, and sync refuses a private marked item with a message that says why. Nothing records `incognito`: the extension's capture path does not check `tab.incognito`, the item has no column, the export has no rule, and the site list would store the origin. In a browser where the user allowed the extension in private windows, a clip from one is indistinguishable afterwards.

**What to change.** In the extension's capture path (`service-worker.ts` and `capture.ts`), read `tab.incognito`, call `markPrivate({incognito})`, carry `privateContext` on the payload; server side add `private_context` to the capture row (migration), refuse the sync of a marked item through `syncPrivateItem`, keep the badge local (`badgeTemplate`), and exclude the origin from `siteListEntry`. Export: `exportPrivateContext(includePrivate)` with the switch defaulting to false.

**Done looks like.** A clip from a private window is marked in the inbox with a badge, does not appear in the extension's site list, and is left out of an export unless the switch is on.

**Verify.** Extension test for the flag reaching the payload; API test for the column and the sync refusal; DOM test for the badge.

**Depends on.** CAP-25.

**Size.** M, one PR.

#### CAP-28. gap: the extension's own words are English literals in a product that ships Arabic (CST-009, CAX-002)

**Why.** `popup.ts` holds its copy in three literal maps (`PAIRING_TEXT`, `PAIRING_ERROR_TEXT`, `UNVERIFIED_TEXT`) plus status strings ("Active Lockdown", "friction", "active"), and `blocked-view.ts` and `blocked.ts` render the blocked page's words. The extension has no translator and no catalog. Every one of these strings is a sentence a person reads while a session is locked, which is the worst place to be in a language they do not read. The a11y modules already return catalog keys (`capture.a11y.pairing.*`), so the keys exist; only the lookup is missing.

**What to change.** Load the app's catalogs in the extension (they are plain objects in `packages/core/src/i18n/catalogs/lanes/*`; the worker and popup are bundled, so this is a build question, not a network one), pick the locale from `chrome.i18n.getUILanguage()` with the account setting as the override once paired, and replace every literal with its key. `pickLocale` in `blocked-view.ts` already exists for the date formatting; use one locale decision for both.

**Done looks like.** With the browser set to Arabic, the popup, the blocked page and the pairing errors read in Arabic, right to left, with the pairing token and port numbers in Latin digits as they are typed.

**Verify.** Extension test that every string the popup renders resolves to a key present in both catalogs (the same check as the app's raw-key sweep). Shot of the popup and the blocked page in English and Arabic.

**Depends on.** CAP-25.

**Size.** M, one PR.

#### CAP-29. gap: the blocked page and the lock are the extension's real surface and neither has been looked at (17.73, 17.74)

**Why.** `docs/product-spec/17-capture/73-extension-blocked-page.md` and `74-extension-lock-sync.md` describe a page a person meets mid-session, and `blocked.html`/`blocked.ts`/`blocked-view.ts` implement it with five tray-level states in the tests. There is no screenshot of it anywhere in `docs/assets/screenshots` (28 images, none of the extension), and `docs/render-verification.md` requires both viewports, both themes and both languages before a page counts as seen. An extension page cannot be rendered by the web harness; it needs a real `chrome://extensions` load and a Playwright context with the extension, which the repo does not have.

**What to change.** Add an extension harness: a Playwright project that loads the unpacked extension (`launchPersistentContext` with `--load-extension`), opens a blocked URL, and shoots the blocked page and the popup at 390 and 1280, light and dark, English and Arabic. Record the four shots in `docs/assets/screenshots/extension/` and one line per page in the PR body as `render-verification.md` requires. If the harness is out of reach for this PR, shoot the two pages by hand and say in the PR body that it was manual.

**Done looks like.** Four images per page exist, each read and described, with any defect found filed as its own task.

**Verify.** The images themselves, opened and read; the harness test fails if the page throws.

**Depends on.** CAP-25, CAP-28.

**Size.** M, one PR (harness) plus the defects it finds.

---

### G. The settings screen and what it does not have

#### CAP-30. broken: the settings home shows two rows, labels them with their keys, and is English-only (CST-001)

**Why.** `CaptureSettingsPanel.tsx` builds `rows` with exactly two entries (`destinations`, `diagnostics`) and renders each as `<strong>{entry.key}</strong>: {entry.value}` — so the screen literally prints "destinations: 3 remembered, 1 pinned" with the key as the label. Every other string on the page is an English literal ("Capture settings", "Destinations", "Forget", "Reset destinations", "Copy report", "No attempts waiting or failed on this device"), and the file's own header says "Copy is English-only for now, like the other settings sections that have no strings yet". `settings-home.ts` supports more than this: `row()`, `resetPlan()`, and the unread `withPermission`, `applyWhen`, `reachableFrom`.

**What to change.** Give every row a catalog label and a consequence line (keys under `capture.settings.*`, both catalogs), add the rows the other tasks in this section need (scanning CAP-17, storage CAP-5, notifications CAP-24, audio retention CAP-32, extension CAP-25's link, settings transfer CAP-33), and use `withPermission`/`applyWhen` for the rows that depend on a permission so a row reads "unavailable: needs the microphone" instead of silently doing nothing. Add `reachableFrom('popup')` for the row the extension popup links to. Translate every literal in the component; the panel has no `.ar` coverage today and the app ships Arabic.

**Done looks like.** `/settings/capture` in Arabic reads as a settings section, every row is a sentence a person can act on, and no key is visible as text. The reset control still lists what it will change before it changes anything.

**Verify.** DOM test asserting no rendered text matches `/^[a-z]+(\.[a-z]+)+$/` (a raw key) and that each row has a label and a consequence; the existing `capture-settings-panel.test.tsx` keeps the pin/rename/forget coverage. Shots at 390 and 1280, light and dark, English and Arabic.

**Depends on.** Nothing; it is the parent of CAP-5, CAP-17, CAP-24, CAP-32, CAP-33.

**Size.** M, one PR.

#### CAP-31. missing: per-surface default mode and preview (CST-004, `surface-defaults.ts`)

**Why.** `surface-defaults.ts` holds the rules: each surface keeps its own default mode, preview may be off only for the two lossy modes, a surface with preview off still says so when extraction fails, changing a default never touches a saved item, and a default that needs an ungranted permission is marked unavailable rather than failing later. No clip surface offers a mode, so the module has no reader on purpose (the wiring backlog's disposition says it ships with the clip studio that takes a mode). Note the spec's baseline for CST-004 is wrong: `docs/product-spec/17-capture/07-capture-settings.md` says "the section is `[x]` on `/settings/capture` (`apps/web/src/components/capture/CaptureMailPanel.tsx`)" — the mail panel has nothing to do with per-surface defaults. Correct that line in this PR.

**What to change.** Add the mode choice to `CaptureClipStudio.tsx` (the clip surface that exists), then a "Defaults per surface" section on `/settings/capture` built from `setDefault` for the four surfaces (`extension`, `share`, `quick`, `drop`), with `previewAllowed` gating the preview toggle and `defaultAvailability` marking a screenshot default unavailable without the screen permission.

**Done looks like.** Set the share surface to "bookmark, preview off": the next share defaults to bookmark with the preview off and, when extraction fails, says so with the `previewOffFailed` line; an item saved before the change is untouched.

**Verify.** DOM test for the section and for the studio's default; unit tests exist in `capture-settings.test.ts`.

**Depends on.** CAP-30.

**Size.** M, one PR.

#### CAP-32. missing: audio retention and audio's share of storage (VOX-003, `audio-retention.ts`)

**Why.** `audio-retention.ts`: the item shows its audio size, settings show the total, deleting audio keeps the transcript and marks the item transcript-only, a retention setting can delete after 30, 90 or 365 days and is off by default, a deletion it makes is reported in a monthly summary rather than happening quietly, and audio in the trash still counts until the trash is emptied. No caller. `VoiceCapturePanel` records and keeps audio; nothing ever deletes it, nothing shows its size, and there is no retention setting anywhere.

**What to change.** A "Voice and audio" row group on `/settings/capture`: total audio size from `audioUsage`, the retention choice (off / 30 / 90 / 365) from `RETENTION_CHOICES` with `retentionDue` driving a scheduled pass, the monthly summary line from `monthlySummary`, and per-item size plus a Delete audio action on the item that keeps the transcript (`deleteAudio`). Trash counts toward the total until emptied (`trashCountsTowardStorage`).

**Done looks like.** Settings shows "Voice notes: 42.3 MB across 17 items", retention set to 90 days deletes a 100-day-old recording's audio and keeps its transcript, and the next month's summary says what went.

**Verify.** Unit tests exist in `ocr-camera-voice.test.ts`; add a DOM test for the section and an API test for the retention pass if it runs server-side (decide which side owns the deletion and say so in the PR).

**Depends on.** CAP-30.

**Size.** M, one PR.

#### CAP-33. missing: capture settings cannot be exported or imported on their own (CST-010, `settings-transfer.ts`)

**Why.** `settings-transfer.ts`: a small file separate from the whole backup (preferences, templates, destination defaults, shortcut choices), never the capture address, tokens, sender lists, the pairing token or the sync passphrase, a 256 KB limit with the message naming it, two import modes and no default, a preview that changes nothing, an apply that replaces only accepted keys, a newer version refused by name, an older one migrated, unknown keys ignored and listed. No caller. The app has a whole-backup export (with secret stripping, replace and merge, encrypted envelopes and a streamed byte limit) and nothing for capture settings alone.

**What to change.** `GET /api/capture/settings/export` returning `transferEnvelope(encrypted)` with `transferFileName(localDate)`, and `POST /api/capture/settings/import` requiring `importMode`, running `previewImport` then `applyImport`, refusing over `CAPTURE_SETTINGS_MAX_BYTES` with `tooLargeForTransfer`'s message, and refusing a newer file by version. UI: two buttons and a preview table on `/settings/capture`. A test that asserts the forbidden keys are absent from an export built from a workspace that has an address, an alias, a pairing token and a passphrase.

**Done looks like.** Export produces `learning-hub-capture-settings-2026-12-04.json` under 256 KB with no address anywhere in it; import preview lists what would change and nothing changes until Apply; a file from a newer version is refused by name.

**Verify.** API tests for both routes plus the forbidden-keys assertion; DOM test for the preview.

**Depends on.** CAP-30.

**Size.** M, one PR.

#### CAP-34. missing: a guest or a kiosk on a shared device has no capture rules (CAP-007, `shared-device.ts`)

**Why.** `shared-device.ts`: a guest can capture and the items are marked guest and removed on sign-out with a warning; a kiosk turns off the clipper install and the capture address; a guest gets no destination outside the session; no draft text survives a guest session; the sign-in screen states the rules. No caller. Guest mode exists in the app but only for reading (`GuestPanel`, `GuestSessionBar`, `lib/reading-guest.ts`), and CAP-2 shows the device queues survive sign-out. So a shared laptop in a classroom keeps the last person's queued captures and the next person's session sends them.

**What to change.** Gate the capture surfaces on `sessionCapture(kind)`; mark guest items (`marked: 'guest'`, `removedOnSignOut: true`, `warning`), hide the capture address and the clipper install in a kiosk (`kioskFeatures`), filter destinations through `guestDestinations`, drop the draft (`guestDraft`), and render `sharedDeviceNotice()` on the sign-in screen. Wire the sign-out clear from CAP-2 so the promise is true.

**Done looks like.** As a guest, capture works and each item is marked; the capture address is not shown; sign-out removes the items and says how many; in a kiosk session the clipper install and the address are gone.

**Verify.** DOM tests for the guest mark and the kiosk hiding; a sign-out test that the four capture keys and the guest items are gone.

**Depends on.** CAP-2.

**Size.** M, one PR.

---

### H. Provenance, and the screens nobody has looked at

#### CAP-35. missing: an item does not say where it came from, and an export does not carry it (CAP-005, `provenance.ts`)

**Why.** `provenance.ts`: provenance is written at creation and read only afterwards, a shared item records the app name or "unknown app", a mail item records the sender address and never the raw headers, it is shown in the item properties and never appended to the body, and an export carries it in a metadata block. No caller. The share sheet knows the source app (`readShareFromAddress` reads `app`) and throws it away; a mail item knows its sender only on the `capture_mail_messages` row, not on the item; the item properties panel shows no provenance; the export has no metadata block.

**What to change.** Add `provenance` to the capture row (migration: `surface`, `source_app`, `sender_address`, `captured_at`), write it from `sourceApp(...)` on the share path and `mailProvenance(...)` on the mail path, render it in the item properties through `shownIn`, and add `exportMetadata` to the export. `provenanceWritableAt` guards the update path.

**Done looks like.** An item shared from Chrome says "Shared from Chrome" in its properties; a mail item says the sender's address and no headers; an exported item's metadata block carries surface, source app, sender and time; nothing about it appears in the body text.

**Verify.** API test that the fields are written and never updated; DOM test for the properties row; export test for the metadata block.

**Depends on.** CAP-20 for the mail half.

**Size.** M, one PR.

#### CAP-36. gap: none of the four capture screens has ever been rendered (17.03, 17.07, 17.34, 17.65)

**Why.** `docs/assets/screenshots` holds 28 images: analytics, courses, dashboard, decks, focus, notes, review, settings — none of `/capture/share`, `/settings/capture`, `/ingest` or the extension. `docs/render-verification.md` says a page that merges without a render has never been seen by anyone, and lists the four things that go wrong: raw keys, bidi in mixed direction, contrast in dark, overflow at 390. Three of those are likely here: the settings page prints keys as labels (CAP-30), the share page's scan host is `dir="ltr"` inside an RTL page (correct) while the item text beside it is not marked `dir="auto"` (a mixed Arabic/Latin capture would move its terminal punctuation), and both pages are 1280-first with no 390 pass.

**What to change.** One PR that renders and fixes what it finds, page by page, each page inside `AppShell`'s `mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6` box: `/capture/share` (loaded, empty, held item, scan result, offline), `/settings/capture` (loaded, no address, held mail, a rotated address), `/ingest` (camera panel with pages, scan-to-cards with candidates), and the extension popup and blocked page (CAP-29). Both viewports, both themes, English and Arabic, every state, pixels read. Add `dir="auto"` where user content sits in an RTL page, and check `document.documentElement.scrollWidth === clientWidth` at 390.

**Done looks like.** Sixteen to twenty images under `docs/assets/screenshots/capture/`, one line per page in the PR body saying rendered or not, what it looked like, and what was found and fixed.

**Verify.** The images, opened and read; the overflow check recorded per page.

**Depends on.** CAP-30 for the settings page's keys; the rest can be shot as they are and fixed in place.

**Size.** M, one PR.

---

### Notes for whoever assembles this

- **Three spec baselines in this domain are wrong today** and each task above that touches one says so: `07-capture-settings.md` CST-004 claims the per-surface section is `[x]` in `CaptureMailPanel.tsx` (it is not there); `04-templates-and-email-in.md` line 228 says "the settings screen is `[ ]`" (it exists and is tested); `12-watched-folders-and-email-edge-cases.md` line 191 says "the addresses UI … not built" (it is). `41-offline-first-capture-sync.md` SWK-002 and OFL-008 and `65-service-worker-caching-and-push.md` SWK-001 are stale in the other direction: SWK-002 says "no outbox exists" (one does, since #2061) and SWK-001 says the cache caps are missing (they are in `sw.js`: `MAX_PAGES = 40`, `MAX_API = 200`). Correct the line in the PR that makes it true, not in a separate documentation PR.
- **Two modules in this section are duplicates by design and should be decided, not wired twice**: `transaction.ts` (CAP-7) and `surface-defaults.ts` (which has no surface yet and is right to wait). `queue-durability.ts` is not a duplicate of `queue-order.ts` — the disposition in `docs/wiring-backlog.md` says so and it is right.
- **Suggested order, if the queue matters more than the plan**: CAP-18 first (one button that lies), then CAP-30 and CAP-36 (the settings screen is the front door and it prints keys), then CAP-1, then CAP-25/CAP-26 (the extension asks for everything and can narrow nothing), then CAP-9/CAP-14 (two share paths that lose the user's file), then the rest.
- **Total: 36 tasks.** Sizes: S ×6, M ×25, L ×5. Two of the L tasks (CAP-4, CAP-25) are structural and should not be split; CAP-14 and CAP-16 can be split if one implementer takes them.

