/**
 * Photographs the exam sitting screen and the pre-start sheet in Arabic with the app's real
 * stylesheet, and prints what decides whether the ARE-120..126 wiring is really on the screen:
 * the heading, the map's sentence, submit and its shortcut, the aids panel, the self-check, whether
 * the document scrolls sideways, and any English that leaked onto an Arabic page.
 *
 *   node render-preview/shoot-exam-a11y.cjs [--out DIR]
 *
 * Prerequisites: `node render-preview/build-css.mjs` and the esbuild line for
 * `exam-a11y-entry.tsx` -> `exam-a11y-bundle.js` (see RUN.md).
 */
const path = require('node:path')
const { chromium } = require('playwright')

const outFlag = process.argv.indexOf('--out')
const outDir = outFlag >= 0 ? path.resolve(process.argv[outFlag + 1]) : '/downloads'

const AR = {
  aids: 'تسهيلات الوصول',
  submit: 'تسليم الورقة',
  start: 'ابدأ جلسة',
  fail: 'يحتاج إصلاحًا',
}

/** Latin words that must not appear on an Arabic screen; the app's own name and keys are excluded. */
const ENGLISH = ['Accessibility aids', 'Submit paper', 'answered', 'Keyboard:', 'Start session']

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  let problems = 0
  const fail = (message) => {
    problems += 1
    console.log(`  FAIL  ${message}`)
  }

  for (const [screen, width, theme] of [
    ['sitting', 1280, 'dark'],
    ['sitting', 1280, 'light'],
    ['sitting', 390, 'dark'],
    ['profiles', 1280, 'dark'],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 1100 },
      deviceScaleFactor: 2,
      colorScheme: theme,
      // The sheet animates in; a shot taken mid-fade shows a panel that looks transparent.
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)))
    const url = `file://${path.join(__dirname, 'exam-a11y.html')}?screen=${screen}`
    await page.goto(url, { waitUntil: 'load' })
    await page.evaluate((mode) => {
      document.documentElement.classList.toggle('dark', mode === 'dark')
      if (mode === 'dark') document.documentElement.dataset.theme = 'atelier'
      else delete document.documentElement.dataset.theme
      document.documentElement.dir = 'rtl'
      document.documentElement.lang = 'ar'
    }, theme)

    const label = `${screen}-${width}-${theme}`
    console.log(`\n${label}`)

    if (screen === 'sitting') {
      await page.waitForSelector('[data-testid="exam-sitting"]')
      const heading = await page.locator('h1').first().innerText()
      const summary = await page.locator('[data-testid="exam-map-summary"]').innerText()
      const submit = await page.locator('[data-testid="exam-submit"]').innerText()
      const groupLabel = await page
        .locator('[data-testid="exam-question-group"]')
        .getAttribute('aria-label')
      const cells = await page
        .locator('[role="tablist"] button')
        .first()
        .evaluate((el) => {
          const box = el.getBoundingClientRect()
          return { w: Math.round(box.width), h: Math.round(box.height) }
        })
      const bodyText = await page.locator('[data-testid="exam-sitting"]').innerText()
      const shortcut = bodyText.includes('Ctrl+Enter') ? 'Ctrl+Enter present' : 'Ctrl+Enter MISSING'
      const keys = bodyText.includes('لوحة المفاتيح')
        ? 'keyboard hint present'
        : 'keyboard hint MISSING'
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      console.log(`  h1: ${heading}`)
      console.log(`  map: ${summary}`)
      console.log(`  group label: ${groupLabel}`)
      console.log(`  submit: ${submit.trim()} · ${shortcut} · ${keys}`)
      console.log(`  map cell: ${cells.w}x${cells.h}`)
      if (!summary.includes('تمت إجابتها')) fail('the map does not state its counts in Arabic')
      if (!groupLabel || !groupLabel.includes('السؤال'))
        fail('the question has no Arabic group label')
      if (!submit.includes(AR.submit)) fail('submit is not the Arabic label')
      if (!bodyText.includes('Ctrl+Enter')) fail('the submit shortcut is not shown')
      if (!bodyText.includes('لوحة المفاتيح')) fail('the keyboard hint is not shown')
      if (cells.h < 44) fail(`a map cell is ${cells.h}px tall, under the 44px minimum`)
      if (sideways) fail('the document scrolls sideways')
      for (const phrase of ENGLISH) {
        if (bodyText.includes(phrase)) fail(`English on the Arabic screen: "${phrase}"`)
      }
      const shot = path.join(outDir, `exam-a11y-sitting-${width}-${theme}.png`)
      await page.screenshot({ path: shot, fullPage: true })
      console.log(`  shot: ${shot}`)

      await page.getByRole('button', { name: AR.aids }).click()
      await page.waitForSelector('[role="dialog"]')
      await page.waitForTimeout(600)
      const panelBg = await page
        .locator('[role="dialog"] .sheet-panel')
        .evaluate((el) => getComputedStyle(el).backgroundColor)
      console.log(`  panel background: ${panelBg}`)
      if (/rgba\([^)]*,\s*0?\.[0-9]+\)/.test(panelBg)) fail('the panel background is translucent')
      const panel = await page.locator('[role="dialog"]').innerText()
      console.log(`  aids panel: ${panel.replace(/\n+/g, ' | ').slice(0, 220)}`)
      if (!panel.includes('الوقت الإضافي'))
        fail('the aids panel does not say extra time is not its call')
      const aidsShot = path.join(outDir, `exam-a11y-aids-${width}-${theme}.png`)
      await page.screenshot({ path: aidsShot, fullPage: true })
      console.log(`  shot: ${aidsShot}`)
    } else {
      await page.getByRole('button', { name: AR.start }).first().waitFor()
      await page.getByRole('button', { name: AR.start }).first().click()
      await page.waitForSelector('[data-testid="exam-self-check"]')
      await page.waitForTimeout(600)
      const startPanelBg = await page
        .locator('[role="dialog"] .sheet-panel')
        .evaluate((el) => getComputedStyle(el).backgroundColor)
      console.log(`  start sheet background: ${startPanelBg}`)
      const check = await page.locator('[data-testid="exam-self-check"]').innerText()
      console.log(`  self-check: ${check.replace(/\n+/g, ' | ').slice(0, 300)}`)
      if (!check.includes('لم يُفحص'))
        fail('the self-check does not state that nothing has been checked yet')
      const shot = path.join(outDir, `exam-a11y-pre-start-${width}-${theme}.png`)
      await page.screenshot({ path: shot, fullPage: true })
      console.log(`  shot: ${shot}`)
      await page.getByRole('button', { name: AR.fail }).first().click()
      await page.waitForTimeout(150)
      const after = await page.locator('[data-testid="exam-self-check"]').innerText()
      if (!after.includes('شغّل قارئ الشاشة')) fail('a failed check shows no fix')
      const fixedShot = path.join(outDir, `exam-a11y-pre-start-failed-${width}-${theme}.png`)
      await page.screenshot({ path: fixedShot, fullPage: true })
      console.log(`  shot: ${fixedShot}`)
    }

    if (errors.length > 0) fail(`console: ${errors.slice(0, 3).join(' / ')}`)
    await context.close()
  }

  await browser.close()
  console.log(problems === 0 ? '\nall checks passed' : `\n${problems} problem(s)`)
  process.exit(problems === 0 ? 0 : 1)
})()
