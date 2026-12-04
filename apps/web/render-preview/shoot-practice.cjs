/**
 * Photographs /practice in the states #1318 ships, and prints what its promise turns on: the Practice
 * badge and the pretend marker on every interval (PRC-001 rule 2, PRC-002 rule 2), the status line for
 * a suspended card (PRC-001 rule 3), the honest empty state when no queue arrives (RQS-001 rule 5),
 * and whether anything overflows at 360.
 *
 *   node render-preview/shoot-practice.cjs [--out DIR]
 */
const path = require('node:path')
const { chromium } = require('playwright')

const outFlag = process.argv.indexOf('--out')
const outDir = outFlag >= 0 ? path.resolve(process.argv[outFlag + 1]) : '/downloads'
const states = ['card', 'suspended', 'empty']
const widths = [360, 1280]
const themes = ['light', 'dark']

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  let problems = 0
  for (const state of states) {
    for (const width of widths) {
      for (const theme of themes) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          deviceScaleFactor: 2,
        })
        const page = await context.newPage()
        page.setDefaultTimeout(30000)
        const errors = []
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 200))
        })
        page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)))
        await page.goto(`file://${path.join(__dirname, 'practice.html')}?state=${state}`, {
          waitUntil: 'load',
        })
        await page.evaluate((mode) => {
          document.documentElement.classList.toggle('dark', mode === 'dark')
          if (mode === 'dark') document.documentElement.dataset.theme = 'atelier'
          else delete document.documentElement.dataset.theme
        }, theme)
        await page.waitForTimeout(900)
        const probe = await page.evaluate(() => {
          const doc = document.documentElement
          const text = (document.body.innerText || '').replace(/\s+/g, ' ')
          const dashed = [...document.querySelectorAll('*')].filter((el) =>
            /dashed/.test(getComputedStyle(el).borderTopStyle + getComputedStyle(el).outlineStyle),
          ).length
          return {
            overflow: doc.scrollWidth - doc.clientWidth,
            text: text.slice(0, 260),
            badges: [...document.querySelectorAll('[class*="badge"], span')]
              .map((el) => (el.textContent || '').trim())
              .filter((t) => /practice/i.test(t))
              .slice(0, 3),
            pretend: (text.match(/pretend|not saved|nothing is recorded|no trace/gi) || []).length,
            gradeButtons: [...document.querySelectorAll('button')]
              .map((b) => (b.textContent || '').trim())
              .filter(Boolean)
              .slice(0, 8),
            dashedSurfaces: dashed,
          }
        })
        // The pretend intervals only exist after the answer is shown, which is where PRC-002 rule 2
        // has to be true: every interval a learner sees is marked as pretend.
        let revealed = null
        const reveal = page.getByRole('button', { name: /show the answer/i })
        if ((state === 'card' || state === 'suspended') && (await reveal.count()) > 0) {
          await reveal.first().click()
          await page.waitForTimeout(400)
          revealed = await page.evaluate(() => {
            const text = (document.body.innerText || '').replace(/\s+/g, ' ')
            return {
              text: text.slice(0, 400),
              buttons: [...document.querySelectorAll('button')]
                .map((b) => (b.textContent || '').trim())
                .filter(Boolean)
                .slice(0, 10),
              pretendMarks: (text.match(/pretend|~|·\s*\d+\s*(min|day)/gi) || []).length,
            }
          })
        }
        const name = `practice-${state}-${width}-${theme}.png`
        await page.screenshot({ path: path.join(outDir, name), fullPage: true })
        if (probe.overflow > 1) problems += 1
        console.log(
          `${state} ${width}px ${theme}: overflow=${probe.overflow}px dashed=${probe.dashedSurfaces} ` +
            `badges=${JSON.stringify(probe.badges)} pretend=${probe.pretend} ` +
            `buttons=${JSON.stringify(probe.gradeButtons)} text=${JSON.stringify(probe.text)} ${name}`,
        )
        if (revealed) {
          console.log(
            `  revealed: pretendMarks=${revealed.pretendMarks} buttons=${JSON.stringify(revealed.buttons)} ` +
              `text=${JSON.stringify(revealed.text)}`,
          )
        }
        if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 3)))
        await context.close()
      }
    }
  }
  await browser.close()
  console.log(problems === 0 ? '\nlayout clean' : `\n${problems} layout problem(s)`)
  process.exit(problems === 0 ? 0 : 1)
})()
