# Render verdicts: capture screens (CAP-36, section 4 of #2065)

Built from `97150ed9` (section 4 base) plus the fixes in this slice. Harness: `apps/web/render-preview`
preset `capture` (`node render-preview/build.mjs capture`, serve the folder over http, then
`node render-preview/shoot.mjs --preset capture --base http://127.0.0.1:8123 --out DIR`; `--only` now
keeps the states whose label contains a word). Each screen is mounted inside the AppShell content box
(`mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6`), 390 and 1280, light and dark, English and Arabic.
The runner exits non-zero on sideways scroll or a raw catalog key. The extension pages come from
`apps/extension/render/shoot-extension.mjs` (CAP-29), re-run on this tree: 16 shots, no sideways
scroll, RTL in Arabic, no raw key.

The harness must be served over http: IndexedDB, which the outbox uses, hangs on `file://`.
Network answers are a fetch stub; the outbox is the real IndexedDB store.

Images: `docs/assets/screenshots/capture/` (24, palette-reduced PNGs; three screens, each in two
languages, two widths, two themes). Full set of 64 is produced by the preset.

| screen                                                                    | verdict  | what it looked like, what was found                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/capture/share` (empty, and with a waiting and two failed items)         | rendered | No sideways scroll at 390 or 1280. Found and fixed: `share-attachment.ts` called `apiSend` without importing it (a ReferenceError on the share page when a notice is logged); the page wrapped itself in `max-w-2xl p-4` inside the shell's own padding, so it sat 16px further in than every sibling page; item text in the waiting list and the held card had no `dir="auto"`, so a mixed Arabic and Latin capture lost its end punctuation to the wrong side. Open: see "Arabic gaps". |
| `/settings/capture` (loaded, no address, held mail, rotated address)      | rendered | English and Arabic both read in full, no raw key, no sideways scroll. The held-mail reason line uses the receiver's real keys (`capture.mail.hold.*`) and reads correctly in both languages. The registered Arabic lanes had to be loaded in the harness (`ensureCatalog`, as `LocaleBootstrap` does in the app).                                                                                                                                                                         |
| capture queue console (`CaptureQueuePanel`: device rows, server-held row) | rendered | Rows, counts, Retry and Discard read in both languages at both widths. A failed row with no recorded reason says "Something went wrong"; that is the console's own fallback, not a defect.                                                                                                                                                                                                                                                                                                |
| extension popup and blocked page                                          | rendered, images stale | See `docs/assets/screenshots/extension/`. Two defects were found here, and both were fixed after those 16 images were taken, so the images show the popup as it was, not as it is. The "save page" card's heading was blank; `apps/extension/src/popup.html:316` now carries `data-i18n="capture.ext.popup.saveTitle"`, the key is in both catalogs (`packages/core/src/i18n/catalogs/lanes/a16-extension-screens.ts:127` and `.ar.ts:116`), `apps/extension/src/popup.ts:39` runs `localizeDocument` on load, and `apps/extension/tests/i18n-catalog.test.ts:88` fails if a key a page asks for stops resolving. At 390 the column stayed 320 wide and left-aligned; `popup.html:66-72` now grows it above a 360 px viewport (`width: auto; max-width: 480px; margin-inline: auto`). The `text` field beside each image is what shows they are stale: the popup entries read "Save page Open settings" with no heading, at `innerWidth` 390. **Re-shooting rides the next release build** (`node apps/extension/build.mjs`, then `node apps/extension/render/shoot-extension.mjs`), so it is scheduled debt rather than a forgotten one. Until then no committed image shows the current popup, and CAP-29 stays open: the task's evidence is the picture, and code plus this note is not a picture. |

## Not rendered

- The extension popup as it is today. The 16 images beside this file predate the heading and width
  fixes named in the row above and are kept as the record of what was found, not as evidence of the
  current page. The re-shoot is listed with the next release build.
- `/capture/share` with a scan result, a held item (`localOutboxStore.held()`), and offline. These need a
  click path or a service-worker state the harness does not drive. No verdict is claimed for them.
- `/ingest` (camera panel, scan-to-cards): outside this slice's four screens.
- **Superseded, and kept as the record rather than as current**: the two bullets above stopped being
  true when the preset learned to reach those states by acting. They stay so a reader can tell a
  claim that was corrected from one that was never made; the current statement is the bullet below.
- `/capture/share` with a held item, a scan result and offline, and `/ingest` with the camera panel
  and a page in it. All five states are in the preset now (`apps/web/render-preview/presets.mjs`:
  `share-held`, `share-scan`, `share-offline`, `ingest-camera`, `ingest-pages`), each reached by the
  click path a person takes: Save on a device with no room, Save with the capture request failing,
  the Scan tab with a code typed into it, and a file picked in the camera panel. Each probe fails the
  shot when the state was not reached, so a selector that stops matching is a finding rather than a
  picture of the loaded screen. None of the five has been run yet, so no verdict is claimed for them
  and no image is kept: they ride the same render run as the extension re-shoot.
- A true light palette check for contrast: the light shots show the app's light surfaces; contrast
  numbers were not measured, only read by eye.

## Arabic gaps (found, not fixed)

The share page is mostly English in an Arabic session. `ShareStudio.tsx` holds about forty English
literals ("Share sheet", "Choose destination", "Save", "Dismiss", the waiting and failed sentences, the
container line) and several come from core functions that return English sentences. `CaptureTools.tsx`
tab labels ("Quick box", "Clip a page", ...), `QuickCaptureBox` and the "shortcut" row are English too.
The mixed lines ("A share failed: فشل التسليم") are where a translated reason sits inside an English
sentence. Fixing this is a catalog lane (en plus ar) and about forty call-site edits in files other
slices may be touching, so it is left as one follow-up slice.

## Wired in this slice

- Kiosk switch: `?kiosk=1` on the launch address makes the tab a kiosk session (`?kiosk=0` ends it),
  read by `sessionKind()`. Tab-scoped on purpose. Before, nothing but a console call set the flag.
- `guestDestinations` caller: `offeredDecks()` in `capture-session.ts` asks it; the share sheet's chip
  row and the mail panel's alias destination list use it, so a guest is offered no deck (decks belong
  to the account; the guest's capture goes to the device inbox and leaves with the session).
