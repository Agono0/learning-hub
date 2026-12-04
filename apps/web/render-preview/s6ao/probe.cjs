const path = require('node:path')
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  })
  const w = Number(process.argv[2] || 360)
  const lang = process.argv[3] || 'en'
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } })
  const page = await ctx.newPage()
  await page.goto(
    `file://${path.join(__dirname, 'page.html')}?screen=blocks&lang=${lang}&theme=light`,
  )
  await page.waitForTimeout(800)
  const out = await page.evaluate(() => {
    const r = (el) => {
      if (!el) return null
      const b = el.getBoundingClientRect()
      return {
        x: Math.round(b.x),
        y: Math.round(b.y),
        w: Math.round(b.width),
        h: Math.round(b.height),
      }
    }
    const rows = [...document.querySelectorAll('li[data-block-type]')].map((li) => {
      const area = li.querySelector('textarea')
      const body = area ? area.parentElement : null
      const cs = area ? getComputedStyle(area) : null
      return {
        type: li.getAttribute('data-block-type'),
        li: r(li),
        body: r(body),
        area: r(area),
        dir: area ? area.getAttribute('dir') : null,
        computedDir: cs ? cs.direction : null,
        align: cs ? cs.textAlign : null,
        scroll: area
          ? [area.scrollWidth, area.clientWidth, area.scrollHeight, area.clientHeight]
          : null,
        text: area ? area.value.slice(0, 40) : (li.textContent || '').slice(0, 40),
      }
    })
    const article = document.querySelector('article')
    return { article: r(article), rows }
  })
  console.log(JSON.stringify(out, null, 1))
  await browser.close()
})()
