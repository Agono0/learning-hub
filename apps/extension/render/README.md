# Extension render harness (CAP-29)

The web harness (`apps/web/render-preview`) photographs a component in a `file://` page. The
extension has two pages that are not components in a page: `blocked.html` reads
`chrome.storage` and is reached through a redirect the service worker makes, and `popup.html` is the
toolbar popup. Neither can be rendered by the web harness, and before this runner neither had a
picture anywhere in `docs/assets/screenshots`.

`shoot-extension.mjs` loads the built extension into a real Chromium (`--load-extension`), seeds the
storage an active focus lock needs, and shoots both pages at 390 and 1280, light and dark, English
and Arabic. It writes the images and a `manifest.json` to `docs/assets/screenshots/extension/`.

## Run it

```bash
node apps/extension/build.mjs                                  # the extension has to be built first
xvfb-run -a node apps/extension/render/shoot-extension.mjs     # on a box with no display
node apps/extension/render/shoot-extension.mjs                 # on a desktop
```

Flags: `--out DIR` (default `docs/assets/screenshots/extension`), `--chrome PATH` (default:
Playwright's own Chromium), `--headless` (only for a browser that loads extensions in new headless
mode).

It exits non-zero when a page throws, when a shot's viewport is not the width asked for, when the
document scrolls sideways, when Arabic does not render right to left, or when a raw catalog key is
visible in the text. Each of those is a failure the picture alone would hide.

## What it needs, and why

- **Playwright's Chromium, not the system Chrome.** Chrome 137 removed `--load-extension` from the
  command line (it is ignored even with
  `--disable-features=DisableLoadExtensionCommandLineSwitch` on 157), and Playwright's headless
  shell cannot load an extension at all. `node node_modules/playwright/cli.js install chromium`
  once, then run without `--chrome`.
- **A window, so `xvfb-run` on a server.** `headless: false` under Xvfb is what the images in this
  directory were shot with.
- **The extension id comes from the service worker's URL.** A guessed id 404s the page, so the
  runner waits for the worker and reads the host from it.
- **Storage is seeded from an extension page.** Only the extension's own origin may write
  `chrome.storage.local`; the runner opens `options.html` to seed `lastKnownLock` (an active lock, so
  the blocked page shows its end time and the popup shows Active lockdown) and `firstRunSeen` (so the
  popup shot is the normal popup). Leave `firstRunSeen` out to shoot the first-run block.
- **Arabic comes from the extension's own override.** A Playwright `locale` option does not reliably
  change `chrome.i18n.getUILanguage()` on a Linux Chromium, so the Arabic shots set the same
  `localeOverride` the options page writes. That is the real Arabic path (CAP-28), not a mock.

## What the shots found, and what fixed it

The first run (CAP-29) found three defects; the ext-render slice fixed them and two more, and the
runner now also shoots 320 px (the popup's own width):

1. **Light theme.** `blocked.html`, `popup.html` and `options.html` follow `prefers-color-scheme`
   with a light palette (text pairs 4.5:1 or better, borders and focus rings 3:1 or better).
2. **Blocked-page footnote contrast.** Dark `#a1a1aa` on `#141417` is 7.2:1; light `#52525b` on white is 7.7:1
   (was `#71717a`, 3.80:1).
3. **Capability table.** Each feature is one block: label and state word on the first line, the
   sentence under them at the full width. No mid-sentence wrap at 320.
4. **`{fallback}` placeholder.** The a11y port sentence names a fallback only the caller that replaced
   the port knows; a caller without one now reads the screens lane's port sentence (`resolveKey`).
5. **Save page card.** It has a heading (`capture.ext.popup.saveTitle`) and the popup column grows
   from 320 px to the viewport (max 480 px) at 360 px and wider instead of staying a fixed strip.

The 1280 popup shot is the popup page opened as a tab, now a centred 480 px column.
