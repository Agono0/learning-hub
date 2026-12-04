/** Shoots the operator areas harness (S6-AK) at 360 and 1280, light and dark, en and ar. */
const path = require('node:path')
const { chromium } = require('playwright')

const outDir = process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1]
  : '/downloads'

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  for (const [width, height, label] of [
    [1280, 900, '1280'],
    [360, 800, '360'],
  ]) {
    for (const theme of ['light', 'dark']) {
      for (const lang of ['en', 'ar']) {
        const context = await browser.newContext({
          viewport: { width, height },
          deviceScaleFactor: 2,
          colorScheme: theme,
        })
        const page = await context.newPage()
        page.setDefaultTimeout(30000)
        const errors = []
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 160))
        })
        page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)))
        await page.goto(
          `file://${path.join(__dirname, 'operator.html')}?theme=${theme}&lang=${lang}`,
          { waitUntil: 'load' },
        )
        await page.waitForTimeout(1200)
        const probe = await page.evaluate(() => {
          const doc = document.documentElement
          const text = document.body.innerText
          const rawKeys = (text.match(/\bs6ak\.[a-zA-Z0-9_.]+/g) || []).slice(0, 8)
          const wide = [...document.querySelectorAll('*')]
            .filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
            .slice(0, 6)
            .map((el) => ({
              tag: el.tagName,
              cls: (el.className || '').toString().slice(0, 50),
              scrollW: el.scrollWidth,
              clientW: el.clientWidth,
            }))
          const short = [...document.querySelectorAll('button, input, select')]
            .map((el) => {
              const r = el.getBoundingClientRect()
              return {
                tag: el.tagName,
                h: Math.round(r.height),
                label: (el.textContent || '').trim().slice(0, 24),
              }
            })
            .filter((el) => el.h > 0 && el.h < 44)
          return {
            dir: doc.dir,
            sidewaysScroll: doc.scrollWidth > doc.clientWidth + 2,
            docSize: [doc.scrollWidth, doc.clientWidth, doc.scrollHeight],
            sections: document.querySelectorAll('section section, section > section').length,
            rawKeys,
            short,
            overflow: wide,
            emptyish: /could not be read|Loading/i.test(text),
          }
        })
        await page.screenshot({
          path: `${outDir}/operator-areas-${label}-${theme}-${lang}.png`,
          fullPage: true,
        })
        console.log(label, theme, lang, JSON.stringify(probe))
        if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 4)))
        await context.close()
      }
    }
  }
  await browser.close()
})()
