#!/usr/bin/env node
/**
 * Extension render harness (CAP-29, spec 17.73 and 17.74).
 *
 * The web harness photographs a component in a `file://` page. The blocked page and the popup are
 * not components in a page: they read `chrome.storage`, they are the extension's own origin, and
 * one of them is reached by a redirect the service worker makes. So this runner loads the unpacked
 * extension into a real Chrome (`--load-extension`), opens the extension's own pages, and shoots
 * them the way `docs/render-verification.md` asks: 390 and 1280 wide, light and dark, English and
 * Arabic.
 *
 * Usage
 *   node apps/extension/build.mjs                 # the extension must be built first
 *   node apps/extension/render/shoot-extension.mjs [--out DIR] [--chrome PATH]
 *
 * What it does, and why each step is there:
 * 1. Launches a persistent context with the unpacked `dist/` loaded, and waits for the service
 *    worker: its URL is the only place the extension's runtime id comes from, and a guessed id
 *    would 404 the page.
 * 2. Seeds `chrome.storage.local` from an extension page, because that is the only origin allowed
 *    to write it. Two states are seeded: an active focus lock (so the blocked page shows its end
 *    time and the popup shows Active lockdown) and `firstRunSeen` (so the popup shot is the normal
 *    popup, not the first-run block; shoot that state by leaving the flag out).
 * 3. Shoots with `locale` on the context for English, and with the extension's own
 *    `localeOverride` for Arabic. `chrome.i18n.getUILanguage()` follows the browser's UI language,
 *    which a Playwright `locale` option does not always change on a Linux Chrome; the override is
 *    the same decision the options page writes, so the Arabic shot is the real Arabic path either
 *    way.
 * 4. Both `colorScheme` values are shot and kept, even though these pages have no light theme
 *    today: the pair is the evidence for that (the two images are identical), which is how a
 *    missing light theme gets filed instead of assumed.
 *
 * The runner writes `docs/assets/screenshots/extension/<page>-<width>-<scheme>-<lang>.png` and a
 * `manifest.json` next to them with what each shot was. It exits non-zero when a page throws, when
 * the document scrolls sideways at 390, or when a raw catalog key is visible in the text or in an
 * attribute a person reads.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '..', '..', '..')
const dist = join(repo, 'apps', 'extension', 'dist')

const args = process.argv.slice(2)
const valueOf = (flag) => {
  const index = args.indexOf(flag)
  return index === -1 ? undefined : args[index + 1]
}
const outDir = valueOf('--out') ?? join(repo, 'docs', 'assets', 'screenshots', 'extension')
// An extension loads only in a browser window, so this runs headed: on a box with no display, run
// it under `xvfb-run -a`. `--headless` is offered for a Chromium that supports new headless with
// extensions; the headless shell does not.
const headless = args.includes('--headless')
// Playwright's own Chromium by default: a branded Chrome from 137 on refuses `--load-extension`
// from the command line, and the headless shell cannot load an extension at all. `--chrome` is
// there for a machine where a Chromium that still allows it is the one to use.
const chromePath =
  valueOf('--chrome') ?? process.env.BROWSER_RENDER_CHROME ?? process.env.CHROME ?? undefined

// Playwright ships in the web app's devDependencies; a workspace install hoists it to the root.
async function loadChromium() {
  for (const name of ['playwright', '@playwright/test']) {
    try {
      const mod = await import(name)
      return mod.chromium
    } catch {
      // Try the next package name.
    }
  }
  throw new Error('neither playwright nor @playwright/test is installed')
}

// The end time is rounded up to the next half hour so two runs in the same half hour produce the
// same pixels; a lock that ends "at 8:30 PM" is also what a person actually sees.
const HALF_HOUR = 30 * 60_000
const LOCK = {
  active: true,
  endsAt: new Date(Math.ceil((Date.now() + 95 * 60_000) / HALF_HOUR) * HALF_HOUR).toISOString(),
  domains: ['youtube.com', 'x.com'],
  source: 'fallback-verified',
}

const WIDTHS = [320, 390, 1280]
const SCHEMES = ['light', 'dark']
const LANGS = [
  { tag: 'en', override: null },
  { tag: 'ar', override: 'ar' },
]
const PAGES = [
  { name: 'blocked', path: 'blocked.html?reason=site' },
  { name: 'popup', path: 'popup.html' },
]

const chromium = await loadChromium()
mkdirSync(outDir, { recursive: true })

const manifest = []
const problems = []

for (const scheme of SCHEMES) {
  const context = await chromium.launchPersistentContext('', {
    headless,
    executablePath: chromePath,
    colorScheme: scheme,
    locale: 'en-US',
    viewport: { width: 390, height: 900 },
    deviceScaleFactor: 2,
    args: [
      `--disable-extensions-except=${dist}`,
      `--load-extension=${dist}`,
      '--disable-features=DisableLoadExtensionCommandLineSwitch',
      '--no-first-run',
      '--no-default-browser-check',
    ],
  })

  let worker = context.serviceWorkers()[0]
  if (!worker) worker = await context.waitForEvent('serviceworker', { timeout: 30_000 })
  const extensionId = new URL(worker.url()).host

  for (const lang of LANGS) {
    // Seed through an extension page: only the extension's own origin may write its storage.
    const seeder = await context.newPage()
    await seeder.goto(`chrome-extension://${extensionId}/options.html`)
    await seeder.evaluate(
      async ({ lock, override }) => {
        await chrome.storage.local.set({ lastKnownLock: lock, firstRunSeen: true })
        if (override) await chrome.storage.local.set({ localeOverride: override })
        else await chrome.storage.local.remove('localeOverride')
      },
      { lock: LOCK, override: lang.override },
    )
    await seeder.close()

    for (const page of PAGES) {
      for (const width of WIDTHS) {
        const tab = await context.newPage()
        const errors = []
        tab.on('pageerror', (error) => errors.push(String(error)))
        await tab.setViewportSize({ width, height: 900 })
        await tab.goto(`chrome-extension://${extensionId}/${page.path}`)
        // The pages fill themselves from storage after load; one paint is not enough.
        await tab.waitForTimeout(250)

        const read = await tab.evaluate(() => {
          const text = document.body.innerText
          const KEY = /capture\.[a-z]+\.[A-Za-z0-9.]+/
          // A key can also ship as an attribute. A placeholder, title, aria-label or alt is read by a
          // person but never reaches `innerText`, which is how the pairing form printed
          // `capture.ext.popup.tokenPlaceholder` inside its input while this check passed.
          const attributeKeys = []
          for (const el of document.querySelectorAll('*')) {
            for (const name of ['placeholder', 'title', 'aria-label', 'alt']) {
              const value = el.getAttribute(name)
              if (value !== null && KEY.test(value))
                attributeKeys.push(`${el.tagName.toLowerCase()}[${name}]="${value}"`)
            }
          }
          if (KEY.test(document.title)) attributeKeys.push(`<title>="${document.title}"`)
          return {
            innerWidth: window.innerWidth,
            dpr: window.devicePixelRatio,
            dir: document.documentElement.dir,
            lang: document.documentElement.lang,
            text,
            rawKey: KEY.test(text),
            attributeKeys: attributeKeys.slice(0, 6),
            scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            width: document.documentElement.clientWidth,
          }
        })

        const file = `${page.name}-${width}-${scheme}-${lang.tag}.png`
        // The blocked page is one card in the viewport, so its shot is the viewport; the popup is a
        // scrolling panel and is shot whole.
        await tab.screenshot({ path: join(outDir, file), fullPage: page.name === 'popup' })
        manifest.push({
          page: page.name,
          path: page.path,
          width,
          scheme,
          lang: lang.tag,
          file,
          dir: read.dir,
          documentLang: read.lang,
          scrollsSideways: read.scrollX,
          rawKey: read.rawKey,
          attributeKeys: read.attributeKeys,
          innerWidth: read.innerWidth,
          devicePixelRatio: read.dpr,
          text: read.text.replace(/\n+/g, ' | ').slice(0, 400),
        })
        if (errors.length > 0) problems.push(`${file}: page threw ${errors.join('; ')}`)
        if (read.scrollX) problems.push(`${file}: the document scrolls sideways at ${width}`)
        if (read.rawKey) problems.push(`${file}: a raw catalog key is visible`)
        if (read.attributeKeys.length > 0)
          problems.push(
            `${file}: a raw catalog key is in an attribute a person reads (${read.attributeKeys.join(', ')})`,
          )
        if (lang.tag === 'ar' && read.dir !== 'rtl') problems.push(`${file}: dir is not rtl`)
        if (read.innerWidth !== width) {
          problems.push(`${file}: viewport is ${read.innerWidth}px wide, not ${width}`)
        }
        await tab.close()
      }
    }
  }

  await context.close()
}

writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)

for (const row of manifest) {
  console.log(
    `${row.file}  ${row.width}px (inner ${row.innerWidth} @${row.devicePixelRatio}x) ${row.scheme} ${row.lang} dir=${row.dir} sideways=${row.scrollsSideways} rawKey=${row.rawKey} attrKeys=${row.attributeKeys.length}`,
  )
}
if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):`)
  for (const problem of problems) console.error(`  ${problem}`)
  process.exit(1)
}
console.log(`\n${manifest.length} shots in ${outDir}`)
