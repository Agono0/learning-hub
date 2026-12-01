/**
 * Paired devices page and pairing flow (spec 26), captured in English and Arabic for review.
 *
 * The page and the save to /api/devices/pairing are real. The mediator is stubbed at the relay route
 * (page.route), because no second install or pairing server exists in this run, so these shots show the
 * screens and the browser flow, not a live two-device exchange. The relay handler and the exchange itself
 * are covered by their own unit and e2e tests.
 *
 * Screenshots go to ui-screenshots/l12-devices/, which CI uploads as an artifact.
 */
import { test, expect, type Page } from '@playwright/test'

const OUT = 'ui-screenshots/l12-devices'
const SESSION = 'session-abcdefghij123456'
const PEER = {
  deviceId: 'device-phone-aaaa0001',
  name: 'Phone',
  platform: 'android',
  appVersion: '1.4.0',
  protocolVersion: 1,
  minProtocolVersion: 1,
  capabilities: [],
}
const THEIRS = 'fpTHEIRS0123456789abc'
const MINE = 'fpMINE00123456789abcd'

async function seed(page: Page, locale: 'en' | 'ar') {
  await page.addInitScript((l) => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
    window.localStorage.setItem('lh-theme', 'dark')
    window.localStorage.setItem('language.locale', JSON.stringify(l))
  }, locale)
}

async function stubRelay(page: Page) {
  await page.route('**/api/devices/pairing/relay', async (route) => {
    const body = route.request().postDataJSON() as { action: string }
    const reply: Record<string, unknown> = { ok: true }
    if (body.action === 'create') {
      Object.assign(reply, {
        sessionId: SESSION,
        code: 'ABCD2345',
        expiresAtMs: Date.now() + 600_000,
        selfFingerprint: MINE,
      })
    } else if (body.action === 'status') {
      Object.assign(reply, { state: 'claimed', peer: PEER, peerFingerprint: THEIRS })
    } else if (body.action === 'confirm') {
      Object.assign(reply, {
        state: 'completed',
        result: { peer: PEER, peerConfirmedFingerprint: THEIRS },
      })
    }
    await route.fulfill({ json: reply })
  })
}

for (const locale of ['en', 'ar'] as const) {
  test(`paired devices page (${locale})`, async ({ page }) => {
    await seed(page, locale)
    await page.goto('/settings/devices')
    // Saved from inside the page, so the browser adds the same-origin marker the owner session needs.
    await page.evaluate(
      async (data) => {
        const res = await fetch('/api/devices/pairing', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(data),
        })
        if (!res.ok) throw new Error(`seed failed ${res.status}`)
      },
      {
        action: 'pair',
        device: { ...PEER, deviceId: 'device-seed-bbbb0002', name: 'Desk PC' },
        fingerprint: THEIRS,
      },
    )
    await page.reload()
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
    await expect(page.getByText('Desk PC')).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: `${OUT}/devices-${locale}.png`, fullPage: true })
  })

  test(`pairing flow, code to saved device (${locale}, relay stubbed)`, async ({ page }) => {
    await seed(page, locale)
    await stubRelay(page)
    await page.goto('/settings/devices')
    await page.locator('input[inputmode="url"]').fill('http://192.168.1.20:3939/pairing')
    // The first button in the pairing section starts a pairing and shows the code.
    await page.locator('#pair-heading').locator('xpath=..').getByRole('button').first().click()
    await expect(page.getByText(/ABCD.?2345/)).toBeVisible()
    await page.screenshot({ path: `${OUT}/pair-code-${locale}.png`, fullPage: true })
    // The status poll answers with a peer, so the fingerprint screen appears.
    await expect(page.locator('dl').getByText(THEIRS)).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('dl').getByText(MINE)).toBeVisible()
    await page.screenshot({ path: `${OUT}/pair-compare-${locale}.png`, fullPage: true })
    await page.locator('#pair-heading').locator('xpath=..').getByRole('button').first().click()
    await expect(page.getByText('Phone', { exact: true }).first()).toBeVisible()
    await page.screenshot({ path: `${OUT}/pair-done-${locale}.png`, fullPage: true })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })
}
