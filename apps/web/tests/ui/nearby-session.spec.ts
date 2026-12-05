/**
 * Nearby sync session UI (spec 26-local-sync slice 2, LSYN-035..037): the trusted device
 * list with its Sync now action, the live progress card, and the cancelled notice, captured
 * in English and Arabic for review.
 *
 * The page, the session route and the core state machine are real: this spec pairs a device
 * through the real code flow, starts a real session and cancels it. No second device answers
 * in this run, so the card rests in the connecting state; the exchange and merge states are
 * covered by the unit and route tests.
 *
 * Screenshots go to ui-screenshots/l4-nearby/, which CI uploads as an artifact.
 */
import { test, expect, type Page } from '@playwright/test'

const OUT = 'ui-screenshots/l4-nearby'

async function seed(page: Page, locale: 'en' | 'ar') {
  await page.addInitScript((l) => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
    window.localStorage.setItem('lh-theme', 'dark')
    window.localStorage.setItem('language.locale', JSON.stringify(l))
  }, locale)
}

/** Pairs a device through the real code flow from inside the page, so the session is same-origin. */
async function pairDevice(page: Page, name: string, deviceId: string): Promise<void> {
  await page.evaluate(
    async ({ peerName, peerDeviceId }) => {
      const post = async (body: Record<string, unknown>) => {
        const res = await fetch('/api/nearby/pairing', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
        const json = await res.json()
        if (!res.ok) throw new Error(`seed failed ${res.status}: ${JSON.stringify(json)}`)
        return json
      }
      const started = await post({ action: 'start' })
      await post({
        action: 'confirm',
        sessionId: started.session.sessionId,
        code: started.session.code,
        peerDeviceId,
        peerName,
      })
    },
    { peerName: name, peerDeviceId: deviceId },
  )
}

const STRINGS = {
  en: {
    title: 'Nearby devices',
    syncNow: 'Sync now',
    activeTitle: 'Sync in progress',
    connecting: 'Connecting',
    cancel: 'Cancel sync',
    cancelled: (name: string) => `Sync with ${name} was cancelled.`,
  },
  ar: {
    title: 'الأجهزة القريبة',
    syncNow: 'زامن الآن',
    activeTitle: 'جارٍ المزامنة',
    connecting: 'جارٍ الاتصال',
    cancel: 'إلغاء المزامنة',
    cancelled: (name: string) => `أُلغيت المزامنة مع ${name}.`,
  },
} as const

for (const locale of ['en', 'ar'] as const) {
  test(`nearby session card and notices (${locale})`, async ({ page }) => {
    const s = STRINGS[locale]
    const peerName = locale === 'ar' ? 'هاتف سارة' : "Sara's phone"
    await seed(page, locale)
    await page.goto('/nearby')
    await pairDevice(page, peerName, `device-shot-${locale}-0001`)
    await page.reload()

    await expect(page.locator('h1')).toHaveText(s.title)
    // The app shell renders its own <main id="main-content">; the panel's <main> is the
    // only one carrying a dir attribute.
    await expect(page.locator('main[dir]')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
    await expect(page.getByText(peerName)).toBeVisible()
    await page.screenshot({ path: `${OUT}/devices-${locale}.png`, fullPage: true })

    // Sync now starts a real session; the next poll paints the live progress card. The row is
    // scoped by the peer's name because an earlier locale's device stays in the list.
    const row = page.locator('li', { has: page.getByText(peerName) })
    await row.getByRole('button', { name: s.syncNow }).click()
    const card = page.getByRole('region', { name: s.activeTitle })
    await expect(card.getByText(s.connecting)).toBeVisible({ timeout: 10_000 })
    await expect(card.getByText(peerName)).toBeVisible()
    await page.screenshot({ path: `${OUT}/session-active-${locale}.png`, fullPage: true })

    // Cancel is always available; the terminal record surfaces the cancelled notice (LSYN-037).
    await card.getByRole('button', { name: s.cancel }).click()
    await expect(page.getByText(s.cancelled(peerName))).toBeVisible({ timeout: 10_000 })
    await page.screenshot({ path: `${OUT}/session-cancelled-${locale}.png`, fullPage: true })

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })
}
