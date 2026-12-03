/**
 * First-run flows in EN and AR at desktop and phone width (spec 25 platform review).
 *
 * Walks the four screens a new user meets — pairing, the deck list, a review session and exam prep
 * — and writes a screenshot of each so a reviewer can see what actually renders instead of what a
 * component test claims. Shots land in ui-screenshots/, which CI uploads with the other UI shots.
 */
import { expect, test } from '@playwright/test'
import { LOOKS, applyLook, prepare, shotPath } from './studios-shots-helpers'

/** The flows, in the order a new user meets them. */
const FLOWS = [
  { slug: 'pair', path: '/pair', name: 'Pairing' },
  { slug: 'decks', path: '/decks', name: 'Decks' },
  { slug: 'review', path: '/review', name: 'Review' },
  { slug: 'exam-prep', path: '/exam-prep', name: 'Exam prep' },
] as const

const VIEWPORTS = [
  { slug: 'desktop', width: 1280, height: 900 },
  { slug: 'phone', width: 390, height: 844 },
] as const

test.describe('first-run flows', () => {
  // Eight navigations per test (four looks per width), so give each one room.
  test.setTimeout(180_000)

  for (const flow of FLOWS) {
    for (const viewport of VIEWPORTS) {
      test(`${flow.name} at ${viewport.width}px in EN and AR`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        for (const look of LOOKS) {
          await prepare(page, look)
          await page.goto(flow.path, { waitUntil: 'networkidle' })
          await applyLook(page, look)

          // A page that never settles past the shell is the failure this pass is looking for.
          await expect(page.locator('body')).toBeVisible()
          const text = (await page.locator('body').innerText()).trim()
          expect(text.length, `${flow.path} rendered no text`).toBeGreaterThan(20)

          await page.screenshot({
            path: shotPath(`flow-${flow.slug}`, viewport.slug, look),
            fullPage: true,
          })
        }
      })
    }
  }
})
