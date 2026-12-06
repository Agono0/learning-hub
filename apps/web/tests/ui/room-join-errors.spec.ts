import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

/**
 * Actual-route visual check of the /online join-room error states (PR #427): the rooms
 * route answers 404 `room_not_found` or 502, and the join panel must show the matching
 * danger Callout instead of a fabricated room. FIXTURES (mocked): GET /api/online/identity
 * and GET /api/online/library return synthetic data; GET /api/online/rooms?code=... fails
 * with the status under test. No real worker, no network beyond the local server.
 * Covers EN and AR (`language.locale`, which also flips the document to RTL) in light and
 * dark. Screenshots land in visual-out/ and are uploaded as a CI artifact.
 */
const OUT = path.resolve(WEB, 'visual-out')
mkdirSync(OUT, { recursive: true })

const COPY = {
  404: {
    base: 'room-join-404',
    en: 'That room has closed or the code is wrong. Check the code and try again.',
    ar: 'هذه الغرفة أُغلقت أو الرمز غير صحيح. تحقق من الرمز وحاول مرة أخرى.',
  },
  502: {
    base: 'room-join-502',
    en: 'The study room server is unreachable right now. Check your connection and try again.',
    ar: 'خادم غرف الدراسة غير متاح الآن. تحقق من اتصالك وحاول مرة أخرى.',
  },
} as const

const json = (status: number, body: unknown) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(body),
})

async function openJoinError(page: Page, status: 404 | 502, arabic: boolean) {
  await page.context().addInitScript((ar) => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
    if (ar) window.localStorage.setItem('language.locale', '"ar"')
  }, arabic)
  await page.route('**/api/online/identity', (r) =>
    r.fulfill(
      json(200, {
        ok: true,
        identity: {
          id: 1,
          mode: 'device_key',
          userId: 'u1',
          alias: 'Fixture Learner',
          pubKey: null,
          registeredAt: null,
        },
        prefs: { showOnLeaderboard: true, allowBuddyRequests: true, sharePresence: true },
        server: 'http://localhost:3100',
      }),
    ),
  )
  await page.route('**/api/online/rooms**', (r) =>
    r.fulfill(json(status, { ok: false, error: status === 404 ? 'room_not_found' : 'upstream' })),
  )
  await page.route('**/api/online/library**', (r) => r.fulfill(json(200, { ok: true, items: [] })))
  await page.goto('/online')
  await page.getByPlaceholder(arabic ? 'مثال: 7K4W9M' : 'e.g. 7K4W9M').fill('ZZZZ99')
  await page.getByRole('button', { name: arabic ? 'الانضمام إلى الغرفة' : 'Join room' }).click()
}

async function shootStates(page: Page, status: 404 | 502) {
  const { base, en, ar } = COPY[status]
  const theme = (dark: boolean) =>
    page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark)
  const shot = async (name: string) => {
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(OUT, `${name}.png`) })
  }

  await expect(page.getByText(en)).toBeVisible({ timeout: 30000 })
  // No fabricated room: the active-room view never appears.
  await expect(page.getByRole('button', { name: 'Leave room' })).toHaveCount(0)
  await theme(false)
  await shot(`${base}-light`)
  await theme(true)
  await shot(`${base}-dark`)

  await page.context().addInitScript(() => window.localStorage.setItem('language.locale', '"ar"'))
  await page.reload()
  await page.getByPlaceholder('مثال: 7K4W9M').fill('ZZZZ99')
  await page.getByRole('button', { name: 'الانضمام إلى الغرفة' }).click()
  await expect(page.getByText(ar)).toBeVisible({ timeout: 30000 })
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await theme(false)
  await shot(`${base}-light-rtl`)
  await theme(true)
  await shot(`${base}-dark-rtl`)
}

for (const status of [404, 502] as const) {
  test(`join room ${status} error state, EN and AR, light and dark`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await openJoinError(page, status, false)
    await shootStates(page, status)
  })
}
