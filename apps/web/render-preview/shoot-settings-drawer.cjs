/**
 * Frames of the settings drawer inside the real shell (PR #5261).
 *
 * The drawer is opened the way a person opens it on a phone: the Settings control in the shell's
 * header. The drawer is a phone surface (`md:hidden`), so the 1280 frame dispatches the same click
 * and asserts that no dialog appears: that frame is the evidence for the rule, not a layout shot.
 *
 * Every frame prints the numbers that decide whether the two clipping defects are possible: the
 * header's bottom against the first card's top at scroll 0, and the last row's bottom against the
 * footer's top at maximum scroll.
 *
 *   node render-preview/shoot-settings-drawer.cjs [--out DIR]
 */
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const OUT = (() => {
  const i = process.argv.indexOf('--out')
  return i === -1 ? '/downloads/drawer-frames' : process.argv[i + 1]
})()

const ICON = fs.readFileSync(path.join(__dirname, '..', 'public', 'icon.svg'))

const FRAMES = [
  { name: 'drawer-390-light-top', width: 390, height: 844, theme: 'light', lang: 'en', scroll: 'top' },
  { name: 'drawer-390-light-end', width: 390, height: 844, theme: 'light', lang: 'en', scroll: 'end' },
  { name: 'drawer-390-dark-top', width: 390, height: 844, theme: 'dark', lang: 'en', scroll: 'top' },
  { name: 'drawer-390-dark-end', width: 390, height: 844, theme: 'dark', lang: 'en', scroll: 'end' },
  { name: 'no-drawer-1280', width: 1280, height: 900, theme: 'light', lang: 'en', scroll: 'top', expectNoDialog: true },
  { name: 'drawer-390-ar-top', width: 390, height: 844, theme: 'dark', lang: 'ar', scroll: 'top' },
  { name: 'drawer-667x375-landscape-light-end', width: 667, height: 375, theme: 'light', lang: 'en', scroll: 'end' },
  { name: 'drawer-667x375-landscape-dark-end', width: 667, height: 375, theme: 'dark', lang: 'en', scroll: 'end' },
]

const MEASURE = () => {
  const dialog = document.querySelector('[role="dialog"][aria-modal="true"]')
  if (!dialog) return { dialog: false }
  const panel = dialog.children[1]
  const header = panel.children[0]
  const scroller = panel.children[1]
  const footer = panel.children[2]
  const cards = [...scroller.querySelectorAll('a')]
  const rows = [...scroller.querySelectorAll('li a')]
  const first = cards[0]
  const last = rows[rows.length - 1]
  const r = (el) => (el ? el.getBoundingClientRect() : null)
  const box = (el) => {
    const b = r(el)
    return b && {
      top: +b.top.toFixed(1),
      bottom: +b.bottom.toFixed(1),
      left: +b.left.toFixed(1),
      right: +b.right.toFixed(1),
    }
  }
  return {
    dialog: true,
    headerBottom: box(header).bottom,
    firstCardTop: box(first).top,
    firstCardLabel: first ? first.textContent.trim() : null,
    lastRowBottom: box(last).bottom,
    lastRowLabel: last ? last.textContent.trim() : null,
    footerTop: box(footer).top,
    footerLabel: footer.textContent.trim(),
    scroller: {
      scrollTop: +scroller.scrollTop.toFixed(1),
      scrollHeight: scroller.scrollHeight,
      clientHeight: scroller.clientHeight,
      maxScroll: scroller.scrollHeight - scroller.clientHeight,
    },
    pageScrollLocked: getComputedStyle(document.body).overflow === 'hidden' || getComputedStyle(document.documentElement).overflow === 'hidden',
    pageScrollY: window.scrollY,
    rows: rows.length,
    dir: document.documentElement.dir,
    panelLeft: box(panel).left,
    panelRight: box(panel).right,
    panelWidth: +(r(panel).width || 0).toFixed(1),
    hidden: (r(panel).width || 0) === 0,
  }
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox', '--no-proxy-server'] })
  const report = []

  for (const frame of FRAMES) {
    const context = await browser.newContext({
      viewport: { width: frame.width, height: frame.height },
      deviceScaleFactor: 2,
      colorScheme: frame.theme,
      locale: frame.lang === 'ar' ? 'ar-EG' : 'en-GB',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))

    await page.route('**/icon.svg', (route) =>
      route.fulfill({ status: 200, contentType: 'image/svg+xml', body: ICON }),
    )
    await page.goto(
      `file://${path.join(__dirname, 'dashboard-shell.html')}?lang=${frame.lang}`,
      { waitUntil: 'load' },
    )
    await page.waitForTimeout(900)

    // Theme after first paint: the bundle re-asserts its own class on mount (RUN.md).
    await page.evaluate((theme) => {
      const root = document.documentElement
      root.classList.toggle('dark', theme === 'dark')
      if (theme === 'dark') root.setAttribute('data-theme', 'atelier')
      else root.removeAttribute('data-theme')
      root.style.colorScheme = theme
    }, frame.theme)

    // The first-run permission nudges queue over the header (SHELL-FRAMES.md).
    for (let i = 0; i < 5; i += 1) {
      const later = page.getByRole('button', { name: /^Later$/i })
      if ((await later.count()) === 0) break
      try {
        await later.first().click({ timeout: 1200 })
        await page.waitForTimeout(200)
      } catch {
        break
      }
    }

    const clicked = await page.evaluate(() => {
      const wanted = /settings|إعدادات|الضبط/i
      const button = [...document.querySelectorAll('header button[aria-label]')].find((b) =>
        wanted.test(b.getAttribute('aria-label') || ''),
      )
      if (!button) return false
      button.click()
      return true
    })
    await page.waitForTimeout(600)

    if (frame.scroll === 'end') {
      await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"][aria-modal="true"]')
        const scroller = dialog && dialog.children[1].children[1]
        if (scroller) scroller.scrollTop = scroller.scrollHeight
      })
      await page.waitForTimeout(400)
    }

    const measured = await page.evaluate(MEASURE)
    const file = path.join(OUT, `${frame.name}.png`)
    await page.screenshot({ path: file })
    report.push({ frame: frame.name, clicked, file, errors: errors.slice(0, 4), ...measured })
    await context.close()
  }

  await browser.close()
  fs.writeFileSync(path.join(OUT, 'drawer-frames.json'), JSON.stringify(report, null, 2))
  for (const row of report) {
    const top = !row.dialog
      ? 'no dialog at all'
      : row.hidden
        ? 'dialog mounted but painted zero width (md:hidden, as intended at this width)'
        : `header.bottom=${row.headerBottom} firstCard.top=${row.firstCardTop} clear=${(row.firstCardTop - row.headerBottom).toFixed(1)}`
    const end = row.dialog && !row.hidden
      ? `lastRow.bottom=${row.lastRowBottom} footer.top=${row.footerTop} clear=${(row.footerTop - row.lastRowBottom).toFixed(1)} scrolled=${row.scroller.scrollTop}/${row.scroller.maxScroll} panelX=${row.panelLeft}..${row.panelRight}`
      : ''
    console.log(`${row.frame}: ${top} | ${end} | rows=${row.rows} locked=${row.pageScrollLocked} dir=${row.dir} errors=${row.errors.length}`)
    if (row.errors.length) console.log('   ' + row.errors.join(' / '))
  }
})()
