/**
 * Reminders that came due while the app was closed (spec 13 RMD-005): the grouped catch-up card on
 * /notifications, in English and Arabic RTL, light and dark, at phone and desktop widths. Seeds
 * three task reminders that came due two to five hours ago through the API, then proofs the group,
 * the count line and the dismiss. Screenshots go to ui-screenshots/ for CI.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { applyLook, fitsViewport, prepare, shotPath, type Look } from './studios-shots-helpers'

const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    title: 'While you were away',
    count: '3 reminders came due',
    gotIt: 'Got it',
    tasks: ['Renew the library card', 'Send the rent receipt', 'Call the clinic back'],
  },
  ar: {
    title: 'بينما كنت بعيدًا',
    count: 'فاتت 3 تذكيرات',
    gotIt: 'تمام',
    tasks: ['جدّد بطاقة المكتبة', 'أرسل إيصال الإيجار', 'اتصل بالعيادة مرة أخرى'],
  },
}

/** Three reminders, due 2, 3 and 5 hours ago, so the group has a real order to show. */
async function seed(request: APIRequestContext, titles: string[]): Promise<void> {
  const hoursAgo = [5, 3, 2]
  for (let i = 0; i < titles.length; i += 1) {
    const taskRes = await request.post('/api/tasks', {
      headers: SAME_ORIGIN,
      data: { title: titles[i] },
    })
    expect(
      taskRes.ok(),
      `task create ${taskRes.status()} ${(await taskRes.text()).slice(0, 300)}`,
    ).toBeTruthy()
    const taskId = ((await taskRes.json()) as { task: { id: number } }).task.id
    const reminderRes = await request.post('/api/tasks-reminders', {
      headers: SAME_ORIGIN,
      data: {
        taskId,
        type: 'at_time',
        remindAt: new Date(Date.now() - hoursAgo[i]! * 3_600_000).toISOString(),
      },
    })
    expect(
      reminderRes.ok(),
      `reminder create ${reminderRes.status()} ${(await reminderRes.text()).slice(0, 300)}`,
    ).toBeTruthy()
  }
}

const LOOK_SET: { look: Look; width: number; label: string }[] = [
  { look: { theme: 'light', rtl: false }, width: 420, label: 'phone-en' },
  { look: { theme: 'dark', rtl: true }, width: 420, label: 'phone-ar' },
  { look: { theme: 'light', rtl: true }, width: 1000, label: 'desktop-ar' },
]

test.describe('missed reminders catch-up (RMD-005)', () => {
  test('seeds three reminders that came due while the app was closed', async ({ request }) => {
    await seed(request, TEXT.en.tasks)
  })

  for (const { look, width, label } of LOOK_SET) {
    test(`the grouped card renders in ${label}`, async ({ page }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      await page.setViewportSize({ width, height: 900 })
      await prepare(page, look)
      await page.goto('/notifications', { waitUntil: 'domcontentloaded' })
      await applyLook(page, look)

      await expect(page.getByRole('heading', { name: t.title })).toBeVisible({ timeout: 30_000 })
      await expect(page.getByText(t.count, { exact: false }).first()).toBeVisible()
      for (const title of t.tasks) {
        await expect(page.getByText(new RegExp(title)).first()).toBeVisible()
      }

      // Nothing may push the page or the card wider than the viewport it was rendered in.
      expect(await fitsViewport(page)).toBe(true)
      const overflow = await page.evaluate(() => {
        const card = document.querySelector('section.panel')
        if (!card) return null
        return card.scrollWidth - card.clientWidth
      })
      expect(overflow, 'the card must not clip its own content').toBeLessThanOrEqual(0)

      await page.screenshot({ path: shotPath('missed-reminders', 'group', look), fullPage: true })
    })
  }

  test('dismissing the group acknowledges it and hides the card', async ({ page }) => {
    const look: Look = { theme: 'light', rtl: false }
    await page.setViewportSize({ width: 420, height: 900 })
    await prepare(page, look)
    await page.goto('/notifications', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    await expect(page.getByRole('heading', { name: TEXT.en.title })).toBeVisible({
      timeout: 30_000,
    })
    await page.getByRole('button', { name: TEXT.en.gotIt }).click()
    await expect(page.getByRole('heading', { name: TEXT.en.title })).toBeHidden({ timeout: 15_000 })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: TEXT.en.title })).toBeHidden({ timeout: 15_000 })
  })
})
