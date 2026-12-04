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

## What the shots found

Both pages are recorded in `manifest.json` (width, theme, language, `dir`, sideways scroll, raw key,
and the text on the page). Two defects came out of reading them, and are filed rather than fixed
here:

1. **Neither page has a light theme.** Both carry a fixed dark palette (`color-scheme: dark`,
   `#09090b`/`#09090f` backgrounds) and no `prefers-color-scheme` block, so the light shot is
   byte-identical to the dark one (`md5sum` matches for every light/dark pair). Spec 17.73 XBP-001
   rule 4 already names this for the blocked page.
2. **The blocked page's footnote fails contrast.** `#71717a` on `#141417` is 3.80 to 1 at 12 px
   against the 4.5 to 1 rule (spec 17.73 XBP-002 rule 1, same measurement, now confirmed in a real
   render).
3. **The capability table's label column is too narrow at the popup's 320 px.** "Capture: works now,
   it uses no page access." wraps mid-sentence and the state word sits far from its row (seen at 390
   and 1280, both languages).

The 1280 popup shot is the popup page opened as a tab: the body is a fixed 320 px column, which is
correct for a popup and is why the shot looks half empty.
