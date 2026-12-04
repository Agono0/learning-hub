/**
 * Photographs the three layering screens and measures what the classes claim.
 *
 *   node render-preview/shoot-layering.cjs [--out DIR]
 *
 * What it checks, per screen: whether a Tailwind utility is actually in front of the unlayered CSS
 * (a border radius and a padding read back from the computed style), whether anything overflows at
 * 360, and for the dialog whether the overlay really stacks above the app's own sticky header
 * (`sticky top-0 z-30`) rather than merely being drawn.
 */
const path = require('node:path')
const fs = require('node:fs')
const { chromium } = require('playwright')

const outFlag = process.argv.indexOf('--out')
const outDir = outFlag >= 0 ? path.resolve(process.argv[outFlag + 1]) : '/downloads'
const shots = path.join(outDir, 'layering')
fs.mkdirSync(shots, { recursive: true })

const screens = ['toolbar', 'dialog', 'settings']
const widths = [360, 1280]
const themes = ['light', 'dark']

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  const results = []
  for (const screen of screens) {
    for (const width of widths) {
      for (const theme of themes) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          deviceScaleFactor: 2,
        })
        const page = await context.newPage()
        page.setDefaultTimeout(30000)
        const errors = []
        page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)))
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 200))
        })
        await page.goto(`file://${path.join(__dirname, 'layering.html')}?screen=${screen}`, {
          waitUntil: 'load',
        })
        await page.evaluate((mode) => {
          document.documentElement.classList.toggle('dark', mode === 'dark')
          // the app sets data-theme on <html> for both themes (layout.tsx, DEFAULT_PALETTE=atelier);
          // deleting it for light silently renders the calm palette instead of the app's
          document.documentElement.dataset.theme = 'atelier'
        }, theme)
        await page.waitForTimeout(900)

        const probe = await page.evaluate((name) => {
          const cs = (el) => (el ? getComputedStyle(el) : null)
          const rect = (el) => {
            if (!el) return null
            const r = el.getBoundingClientRect()
            return {
              x: Math.round(r.x),
              y: Math.round(r.y),
              w: Math.round(r.width),
              h: Math.round(r.height),
            }
          }
          const main = document.getElementById('screen-' + name)
          const panel = main ? main.querySelector(':scope > div.panel, :scope > div') : null
          const out = {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            bodyBg: cs(document.body).backgroundColor,
            bodyColor: cs(document.body).color,
            panel: rect(panel),
            panelRadius: panel ? cs(panel).borderTopLeftRadius : null,
            panelPadding: panel ? cs(panel).paddingTop : null,
            textLen: (document.body.innerText || '').replace(/\s+/g, ' ').trim().length,
          }
          const header = document.querySelector('header')
          out.header = { rect: rect(header), z: header ? cs(header).zIndex : null }
          if (name === 'toolbar') {
            const bar = panel ? panel.firstElementChild : null
            out.bar = {
              rect: rect(bar),
              display: bar ? cs(bar).display : null,
              flexWrap: bar ? cs(bar).flexWrap : null,
              gap: bar ? cs(bar).gap : null,
              bg: bar ? cs(bar).backgroundColor : null,
              color: bar ? cs(bar).color : null,
              children: bar
                ? [...bar.children].map((el) => ({
                    text: (el.textContent || '').trim().slice(0, 24),
                    rect: rect(el),
                  }))
                : [],
            }
          }
          if (name === 'dialog') {
            const layer = document.querySelector('[data-slot="alert-dialog-overlay"]')
            const content = document.querySelector('[role="alertdialog"]')
            out.dialog = {
              present: Boolean(content),
              overlayZ: layer ? cs(layer).zIndex : null,
              overlayRect: rect(layer),
              overlayBg: layer ? cs(layer).backgroundColor : null,
              contentRect: rect(content),
              contentBg: content ? cs(content).backgroundColor : null,
              contentColor: content ? cs(content).color : null,
              // the topmost element at the header's own centre: if the dialog stacks, it is the
              // overlay or the content, never the header
              atHeader: (() => {
                const h = document.querySelector('header')
                if (!h) return null
                const r = h.getBoundingClientRect()
                const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
                if (!el) return null
                const inDialog = el.closest(
                  '[data-slot="alert-dialog-overlay"], [role="alertdialog"]',
                )
                return {
                  tag: el.tagName.toLowerCase(),
                  inDialog: Boolean(inDialog),
                  overlay: Boolean(el.closest('[data-slot="alert-dialog-overlay"]')),
                }
              })(),
            }
          }
          if (name === 'settings') {
            const rows = main ? main.querySelectorAll('input, select, button') : []
            out.settings = {
              controls: rows.length,
              widest: Math.max(
                0,
                ...[...rows].map((el) => Math.round(el.getBoundingClientRect().right)),
              ),
              headingColor: cs(main.querySelector('h2, h3'))?.color ?? null,
            }
          }
          return out
        }, screen)

        const file = path.join(shots, `${screen}-${width}-${theme}.png`)
        await page.screenshot({ path: file, fullPage: true })
        results.push({ screen, width, theme, file, errors, ...probe })
        await context.close()
      }
    }
  }
  await browser.close()
  fs.writeFileSync('/tmp/layering-results.json', JSON.stringify(results, null, 2))
  for (const r of results) {
    const bits = [
      `${r.screen} ${r.width} ${r.theme}`,
      `overflow=${r.overflow}`,
      `text=${r.textLen}`,
    ]
    if (r.errors.length) bits.push(`ERRORS=${r.errors.length}`)
    if (r.dialog)
      bits.push(`overlayZ=${r.dialog.overlayZ}`, `inDialogAtHeader=${r.dialog.atHeader?.inDialog}`)
    if (r.bar) bits.push(`barH=${r.bar.rect?.h}`, `children=${r.bar.children.length}`)
    console.log(bits.join('  '))
  }
  console.log('results: /tmp/layering-results.json')
})()
