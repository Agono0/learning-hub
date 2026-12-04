const path = require('node:path')
const { chromium } = require('playwright')

const file = `file://${path.join(__dirname, 'diagnostics-platform-server-en.html')}`

;(async () => {
  const browser = await chromium.launch()
  for (const [width, height, label] of [
    [1280, 900, '1280'],
    [390, 844, '390'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
    await page.goto(file, { waitUntil: 'load' })
    const sections = await page.$$('section')
    const names = await page.evaluate(() =>
      Array.from(document.querySelectorAll('section')).map((s) =>
        (s.querySelector('h2')?.textContent || '').slice(0, 60),
      ),
    )
    console.log(label, 'sections:', JSON.stringify(names))
    // The delivery/retry section is mine; the last sections belong to lane B's probe panel.
    const wanted = names
      .map((n, i) => [n, i])
      .filter(([n]) => /Delivery and retry|Ask the rules/i.test(n))
    for (const [name, index] of wanted) {
      await sections[index].screenshot({ path: `/downloads/page-section-${label}-${index}.png` })
      console.log(label, index, name)
    }
    await page.close()
  }
  await browser.close()
})()
