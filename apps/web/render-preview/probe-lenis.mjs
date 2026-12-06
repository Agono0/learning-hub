import { chromium } from 'playwright'
const url = process.argv[2]
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-proxy-server', '--no-sandbox'],
})
async function run(reducedMotion) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion,
  })
  const page = await ctx.newPage()
  await page.goto(url)
  await page.waitForTimeout(1200)
  const before = await page.evaluate(() => ({
    y: window.scrollY,
    cls: document.documentElement.className + ' ' + document.body.className,
    lenis:
      !!document.querySelector('[data-lenis]') || /lenis/.test(document.documentElement.className),
  }))
  await page.keyboard.press('End')
  await page.waitForTimeout(900)
  const afterKey = await page.evaluate(() => window.scrollY)
  await page.mouse.move(195, 400)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(900)
  const afterWheel = await page.evaluate(() => window.scrollY)
  const docH = await page.evaluate(() => document.documentElement.scrollHeight)
  await ctx.close()
  return {
    reducedMotion,
    docH,
    lenisClass: before.lenis,
    cls: before.cls.trim().slice(0, 80),
    y0: before.y,
    yAfterEnd: afterKey,
    yAfterWheel: afterWheel,
  }
}
console.log(JSON.stringify([await run('no-preference'), await run('reduce')], null, 1))
await browser.close()
