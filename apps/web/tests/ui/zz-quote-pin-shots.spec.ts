/**
 * Verification-only spec (not part of any PR): renders the Pin-a-quote control on the goals screen
 * in English and Arabic and writes a screenshot of the goal card for each, so the icon spacing can
 * be inspected in both directions. Temporary: lives on the verify/quote-pin-shots branch only.
 */
import { expect, test } from '@playwright/test'

const WISH = 'Read 12 books this year'

for (const locale of ['en', 'ar'] as const) {
  test(`pin a quote control (${locale})`, async ({ page, request }) => {
    const res = await request.post('/api/goals', {
      data: {
        wish: WISH,
        outcome: 'Finish a book a month',
        obstacle: 'Evenings slip away',
        ifThenPlan: 'If it is 21:00 then I read 20 pages',
      },
    })
    expect(res.ok()).toBeTruthy()
    await page.addInitScript((l) => {
      try {
        localStorage.setItem('language.locale', JSON.stringify(l))
      } catch {
        // ignore storage restrictions
      }
    }, locale)
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/motivation')
    const card = page.locator('li', { hasText: WISH }).first()
    await expect(card).toBeVisible()
    await page.waitForTimeout(800)
    await card.screenshot({ path: `ui-screenshots/quote-pin-${locale}.png` })
    const info = await page.evaluate((wish) => {
      const card = Array.from(document.querySelectorAll('li')).find((li) =>
        (li.textContent || '').includes(wish),
      )
      const btn =
        card &&
        Array.from(card.querySelectorAll('button')).find(
          (b) =>
            (b.textContent || '').includes('Pin a quote') ||
            (b.textContent || '').includes('اقتباس'),
        )
      if (!btn) return null
      const icon = btn.querySelector('svg') as SVGElement | null
      const b = btn.getBoundingClientRect()
      const i = icon ? icon.getBoundingClientRect() : null
      const cs = icon ? getComputedStyle(icon) : null
      return {
        dir: document.documentElement.dir,
        label: (btn.textContent || '').trim(),
        offsetFromStart: i
          ? Math.round(document.documentElement.dir === 'rtl' ? b.right - i.right : i.left - b.left)
          : null,
        marginLeft: cs?.marginLeft ?? null,
        marginRight: cs?.marginRight ?? null,
      }
    }, WISH)
    console.log(locale, JSON.stringify(info))
  })
}
