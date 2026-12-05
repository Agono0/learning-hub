/**
 * Session notes list on /focus: empty, error and failed-edit states, light and dark, English and
 * Arabic RTL. The notes API is mocked so every state is reachable and the shot is deterministic.
 * The running-session note panel needs a live timer and is covered by unit tests, not here.
 */
import { test, expect } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

const NOTE = {
  id: 'note-1',
  sessionId: null,
  kind: 'note',
  body: 'Re-read the proof of the contraction lemma before the next session.',
  offsetSeconds: 754,
  inBreak: false,
  subjectLabel: null,
  createdAt: '2026-11-30T05:00:00.000Z',
  editedAt: null,
}

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`

  test(`session notes: empty list (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await prepare(page, look)
    await page.route('**/api/session-notes**', (r) => r.fulfill({ json: { notes: [] } }))
    await page.goto('/focus')
    await page
      .locator('summary')
      .filter({ hasText: /session notes|ملاحظات/i })
      .first()
      .click()
    await applyLook(page, look)
    await page.screenshot({ path: shotPath('session-notes', 'empty', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`session notes: load error with retry (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await prepare(page, look)
    await page.route('**/api/session-notes**', (r) =>
      r.fulfill({ status: 500, json: { error: 'down' } }),
    )
    await page.goto('/focus')
    await page
      .locator('summary')
      .filter({ hasText: /session notes|ملاحظات/i })
      .first()
      .click()
    await expect(page.locator('p[role="alert"]')).toBeVisible()
    await applyLook(page, look)
    await page.screenshot({ path: shotPath('session-notes', 'error', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`session notes: edit refused as too long (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await prepare(page, look)
    await page.route('**/api/session-notes/note-1', (r) =>
      r.fulfill({ status: 400, json: { error: 'text too long' } }),
    )
    await page.route('**/api/session-notes?**', (r) => r.fulfill({ json: { notes: [NOTE] } }))
    await page.route('**/api/session-notes', (r) => r.fulfill({ json: { notes: [NOTE] } }))
    await page.goto('/focus')
    await page
      .locator('summary')
      .filter({ hasText: /session notes|ملاحظات/i })
      .first()
      .click()
    await page
      .locator('li')
      .filter({ hasText: 'contraction lemma' })
      .getByRole('button')
      .first()
      .click()
    const area = page.locator('li textarea')
    await area.fill('x'.repeat(1850))
    await page.locator('li:has(textarea)').getByRole('button').last().click()
    await expect(page.locator('p[role="alert"]')).toBeVisible()
    await applyLook(page, look)
    await page.screenshot({ path: shotPath('session-notes', 'edit-refused', look) })
    expect(await fitsViewport(page)).toBe(true)
  })
}
