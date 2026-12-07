/**
 * settings > Study, reading typography: at phone width no segment wraps inside itself.
 *
 * The six controls are segmented controls, and at 390 the LINE LENGTH row held four choices in one
 * row of about 68px each. "Full width" - and its Arabic equal "عرض كامل" - wrapped inside its own
 * pill, which made that segment 56px tall beside 32px siblings: the row broke and the control read
 * as damaged. It was found by looking at a frame, which is not a gate.
 *
 * This measures the thing a person sees: the number of line boxes each segment's text occupies, and
 * whether the segments of one control agree on height. Both languages, because the Arabic labels are
 * not shorter. The fix it guards is a rule, not a wider pill for one word: below `sm` the segments
 * lay out in two columns and never wrap their text.
 *
 * Verified against the pre-fix CSS: it reports "Line length" > "Full width" at 2 lines / 56px in both
 * languages, and passes after the fix.
 */
import { expect, test, type Page } from '@playwright/test'

const OUT = 'ui-screenshots/l5-reading-typography'

/**
 * Every segment's text, counted in line boxes.
 *
 * Only text nodes are measured. The selected pill is an empty span inside the segment, and measuring
 * the whole segment would read its box as a second line.
 */
const measure = () => {
  const section = document.getElementById('settings-study-defaults')
  if (!section) return { error: 'the study section is not on the page', groups: [] as Group[] }
  type Segment = { text: string; lines: number; height: number }
  type Group = { label: string; segments: Segment[] }
  const groups: Group[] = []
  for (const group of Array.from(section.querySelectorAll('[role="radiogroup"]'))) {
    const segments: Segment[] = []
    for (const segment of Array.from(group.querySelectorAll('[role="radio"]'))) {
      const tops = new Set<number>()
      const walker = document.createTreeWalker(segment, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!(node.textContent ?? '').trim()) continue
        const range = document.createRange()
        range.selectNodeContents(node)
        for (const rect of Array.from(range.getClientRects())) {
          if (rect.width > 1 && rect.height > 1) tops.add(Math.round(rect.top))
        }
      }
      segments.push({
        text: (segment.textContent ?? '').trim(),
        lines: tops.size,
        height: Math.round(segment.getBoundingClientRect().height),
      })
    }
    groups.push({ label: group.getAttribute('aria-label') ?? '', segments })
  }
  return { error: '', groups }
}

async function open(page: Page, locale: 'en' | 'ar', width: number) {
  await page.setViewportSize({ width, height: 900 })
  await page.addInitScript((l) => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
    window.localStorage.setItem('lh-theme', 'dark')
    window.localStorage.setItem('language.locale', JSON.stringify(l))
  }, locale)
  await page.goto('/settings')
  await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
  const section = page.locator('#settings-study-defaults')
  await section.scrollIntoViewIfNeeded()
  await expect(section.getByRole('radiogroup').first()).toBeVisible()
}

for (const locale of ['en', 'ar'] as const) {
  test(`reading typography segments hold one line at 390px (${locale})`, async ({ page }) => {
    await open(page, locale, 390)
    const result = await page.evaluate(measure)
    expect(result.error, 'the study section is on the page').toBe('')
    expect(result.groups.length, 'six controls').toBe(6)

    for (const group of result.groups) {
      const heights = new Set(group.segments.map((s) => s.height))
      for (const segment of group.segments) {
        expect(
          segment.lines,
          `${locale}: "${group.label}" > "${segment.text}" wraps onto ${segment.lines} lines`,
        ).toBe(1)
      }
      expect(
        Array.from(heights),
        `${locale}: "${group.label}" segments disagree on height`,
      ).toHaveLength(1)
    }

    await page.screenshot({ path: `${OUT}/segments-${locale}-390.png`, fullPage: false })
  })
}
