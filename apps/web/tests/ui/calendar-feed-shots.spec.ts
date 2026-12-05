/**
 * Calendar feed settings panel (spec 10.54): the "subscribe to your calendar" section on /planner in
 * English and Arabic, light and dark. Two states are proofed: the empty list with the create form,
 * and a list with a live address and a stopped one where a new address has just been made and is
 * shown once. The feed API is mocked, so the panel renders the same shapes in every locale and the
 * shots never depend on rows another spec wrote. Screenshots go to ui-screenshots/ for CI.
 */
import { expect, test, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

interface FeedRow {
  id: string
  label: string
  scopes: string[]
  createdAt: number
  lastUsedAt: number | null
  revokedAt: number | null
  token: null
}

const MADE_AT = Date.parse('2026-11-20T09:00:00Z')
const READ_AT = Date.parse('2026-11-28T18:30:00Z')
const ADDRESS = '/feeds/9f2c41b7e0a4/7c1d90ab55.ics'

const TEXT = {
  en: {
    title: 'Subscribe to your calendar',
    empty: 'No feed addresses yet',
    create: 'Make an address',
    labelField: 'Name this address',
    scopes: 'What it shows',
    exams: 'Exam dates',
    plan: 'Study plan',
    due: 'Cards due',
    rotate: 'New address',
    copy: 'Copy address',
    lastRead: /Last read never/,
    stopped: 'Stopped — a calendar app using it no longer updates',
    twoParts: '2 parts of your calendar',
    addressFor: (label: string) => `Address for ${label}`,
    phone: 'My phone',
    laptop: 'Old laptop',
  },
  ar: {
    title: 'اشترك في تقويمك',
    empty: 'لا توجد عناوين بعد',
    create: 'إنشاء عنوان',
    labelField: 'اسم العنوان',
    scopes: 'ما يعرضه',
    exams: 'مواعيد الاختبارات',
    plan: 'خطة الدراسة',
    due: 'البطاقات المستحقة',
    rotate: 'عنوان جديد',
    copy: 'نسخ العنوان',
    lastRead: /آخر قراءة لم يُقرأ بعد/,
    stopped: 'موقوف — التقويم الذي يستخدمه لم يعد يتحدّث',
    twoParts: 'جزءان من تقويمك',
    addressFor: (label: string) => `العنوان الخاص بـ ${label}`,
    phone: 'هاتفي',
    laptop: 'حاسوبي القديم',
  },
}

const rows = (t: (typeof TEXT)['en']): FeedRow[] => [
  {
    id: 'feed-phone',
    label: t.phone,
    scopes: ['exams', 'plan'],
    createdAt: MADE_AT,
    lastUsedAt: null,
    revokedAt: null,
    token: null,
  },
  {
    id: 'feed-laptop',
    label: t.laptop,
    scopes: ['due'],
    createdAt: MADE_AT,
    lastUsedAt: READ_AT,
    revokedAt: READ_AT,
    token: null,
  },
]

/** The panel reads one endpoint for both the list and the create, so both methods are answered here. */
async function mockFeeds(page: Page, feeds: FeedRow[]): Promise<{ posted: unknown[] }> {
  const posted: unknown[] = []
  await page.route('**/api/calendar-feed-tokens**', async (route) => {
    const request = route.request()
    if (request.method() !== 'POST') return route.fulfill({ json: { ok: true, feeds } })
    const body = (request.postDataJSON() ?? {}) as { label?: string; scopes?: string[] }
    posted.push(body)
    const made: FeedRow = {
      id: 'feed-new',
      label: body.label ?? '',
      scopes: body.scopes ?? ['exams'],
      createdAt: Date.now(),
      lastUsedAt: null,
      revokedAt: null,
      token: null,
    }
    return route.fulfill({
      json: { ok: true, feed: made, address: ADDRESS, feeds: [...feeds, made] },
    })
  })
  return { posted }
}

const panel = (page: Page) => page.locator('#calendar-feed')

for (const look of LOOKS) {
  const t = look.rtl ? TEXT.ar : TEXT.en

  test(`calendar feed panel, empty (${look.theme} ${look.rtl ? 'ar' : 'en'})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await prepare(page, look)
    await mockFeeds(page, [])
    await page.goto('/planner', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    const section = panel(page)
    await expect(section.getByRole('heading', { name: t.title, exact: true })).toBeVisible({
      timeout: 25_000,
    })
    await expect(section.getByText(t.empty, { exact: true })).toBeVisible()
    await expect(section.getByRole('button', { name: t.create, exact: true })).toBeVisible()
    await expect(section.getByText(t.scopes, { exact: true })).toBeVisible()
    for (const scope of [t.exams, t.plan, t.due]) {
      await expect(section.getByText(scope, { exact: true })).toBeVisible()
    }
    expect(await fitsViewport(page)).toBe(true)

    await section.scrollIntoViewIfNeeded()
    await section.screenshot({ path: shotPath('calendar-feed', 'empty', look) })
  })

  test(`calendar feed panel, addresses and the one-time address (${look.theme} ${look.rtl ? 'ar' : 'en'})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await prepare(page, look)
    const { posted } = await mockFeeds(page, rows(t))
    await page.goto('/planner', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    const section = panel(page)
    await expect(section.getByText(t.phone, { exact: true })).toBeVisible({ timeout: 25_000 })
    await expect(section.getByText(t.laptop, { exact: true })).toBeVisible()
    // Each scope name is a badge on a row and a checkbox label, so the first match is enough.
    await expect(section.getByText(t.exams, { exact: true }).first()).toBeVisible()
    await expect(section.getByText(t.plan, { exact: true }).first()).toBeVisible()
    await expect(section.getByText(t.due, { exact: true }).first()).toBeVisible()
    await expect(section.getByText(t.lastRead)).toBeVisible()
    await expect(section.getByText(t.stopped, { exact: true })).toBeVisible()
    await expect(section.getByRole('button', { name: t.rotate, exact: true })).toBeVisible()
    // Two parts ticked: the plural form has to come from the ICU catalog, not a hand-built string.
    await expect(section.getByText(t.twoParts, { exact: true })).toBeVisible()

    // Making an address: the panel answers with the address exactly once, with the copy control.
    await section.getByRole('checkbox', { name: t.plan, exact: true }).check()
    await section.getByPlaceholder(t.phone).fill(t.phone)
    await section.getByRole('button', { name: t.create, exact: true }).click()
    await expect(section.getByText(t.addressFor(t.phone), { exact: true })).toBeVisible()
    await expect(section.getByRole('button', { name: t.copy, exact: true })).toBeVisible()
    expect(posted).toEqual([{ label: t.phone, scopes: ['exams', 'plan'] }])
    expect(await fitsViewport(page)).toBe(true)

    await section.scrollIntoViewIfNeeded()
    await section.screenshot({ path: shotPath('calendar-feed', 'addresses', look) })
  })
}
