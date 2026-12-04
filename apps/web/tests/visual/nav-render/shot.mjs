import { chromium } from 'playwright-core'
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
let fail = 0
for (const [name, qs] of [
  ['en', 'lang=en'],
  ['ar', 'lang=ar'],
  ['en-empty', 'lang=en&empty=1'],
]) {
  const p = await b.newPage({ viewport: { width: 460, height: 700 } })
  const errs = []
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
  p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('file://' + new URL('./index.html', import.meta.url).pathname + '?' + qs)
  await p.waitForTimeout(300)
  const probs = await p.evaluate(() => {
    const root = document.querySelector('.panel').getBoundingClientRect()
    const out = []
    for (const el of document.querySelectorAll('.panel *')) {
      const r = el.getBoundingClientRect()
      if (!r.width) continue
      if (r.right > root.right + 0.5 || r.left < root.left - 0.5)
        out.push(
          'outside:' +
            el.tagName +
            ':' +
            (el.getAttribute('aria-label') || el.textContent).slice(0, 30),
        )
    }
    const btns = [...document.querySelectorAll('.panel button')].filter(
      (x) => x.getBoundingClientRect().width < 24,
    )
    if (btns.length) out.push('small buttons ' + btns.length)
    return out
  })
  if (name !== 'en-empty') {
    const before = await p.locator('.panel li').count()
    await p.getByRole('button', { name: /^(Pin Lesson 12|تثبيت درس 12)$/ }).click()
    const pinnedCount = await p.locator('.panel ul').first().locator('li').count()
    if (pinnedCount !== 3) {
      probs.push('pin did not move item, pinned=' + pinnedCount)
    }
    await p
      .getByRole('button', {
        name: /^(Remove Analytics from this list|إزالة التحليلات من هذه القائمة)$/,
      })
      .click()
    if ((await p.locator('.panel li').count()) !== before - 1) probs.push('remove failed')
    await p.screenshot({ path: `/tmp/shot-${name}-after.png` })
  }
  const back = await p.getByRole('button', { name: /^(Back|رجوع)$/ }).isDisabled()
  const fwd = await p.getByRole('button', { name: /^(Forward|تقدّم)$/ }).isDisabled()
  if (back || fwd) probs.push(`history buttons wrong back-disabled=${back} fwd-disabled=${fwd}`)
  await p.reload()
  await p.waitForTimeout(200)
  await p.screenshot({ path: `/tmp/shot-${name}.png` })
  console.log(name, 'errors', errs.length, 'problems', JSON.stringify(probs))
  fail += errs.length + probs.length
}
await b.close()
process.exit(fail ? 1 : 0)
