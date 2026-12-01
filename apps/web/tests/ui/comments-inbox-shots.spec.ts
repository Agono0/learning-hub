/**
 * Comment inbox (spec 09 COL-029): /comments in EN and AR, light and dark, desktop and phone.
 * Seeds a real workspace, a page, two inline threads and their comments through the API, then
 * proofs the localized strings, the tab counts and the row list. Screenshots go to
 * ui-screenshots/ for CI.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    heading: 'Comments',
    all: 'All',
    mentions: 'Mentions',
    clear: 'Mark all read',
  },
  ar: {
    heading: 'التعليقات',
    all: 'الكل',
    mentions: 'الإشارات',
    clear: 'تعليم الكل كمقروء',
  },
}
let sharedWorkspaceId = ''

/** Seeds once per file; the shard shares one database with the other UI specs. */
async function seed(request: APIRequestContext, stamp: string): Promise<string> {
  if (sharedWorkspaceId) return sharedWorkspaceId
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: `Inbox shots ${stamp}` },
  })
  expect(wsRes.ok(), `workspaces create ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`
  const pageRes = await request.post(`/api/pages${suffix}`, {
    headers: SAME_ORIGIN,
    data: { title: 'Plans for the term', markdown: 'The plan starts here.' },
  })
  expect(pageRes.ok(), `page create ${pageRes.status()}`).toBeTruthy()
  const pageId = ((await pageRes.json()) as { page: { id: string } }).page.id
  for (const [quote, body] of [
    ['The plan starts', 'Nour, can you check the second week? @local'],
    ['here', 'Second note on the same page.'],
  ] as const) {
    const threadRes = await request.post(`/api/pages/${pageId}/threads${suffix}`, {
      headers: SAME_ORIGIN,
      data: { blockId: 'b1', startOffset: 0, endOffset: quote.length, quote },
    })
    expect(threadRes.ok(), `thread create ${threadRes.status()}`).toBeTruthy()
    const threadId = ((await threadRes.json()) as { thread: { id: string } }).thread.id
    const commentRes = await request.post(`/api/pages/${pageId}/comments${suffix}`, {
      headers: SAME_ORIGIN,
      data: { threadId, body, mentions: body.includes('@local') ? ['local'] : undefined },
    })
    expect(commentRes.status(), `comment create ${commentRes.status()}`).toBe(201)
  }
  sharedWorkspaceId = workspaceId
  return workspaceId
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

for (const size of SIZES)
  for (const look of LOOKS)
    test(`comments inbox ${size.name} ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
      page,
      request,
    }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      const workspaceId = await seed(request, `${Date.now()}-${look.theme}`)
      await page.setViewportSize({ width: size.width, height: size.height })
      await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
      await prepare(page, look)
      await page.addInitScript((id) => {
        window.localStorage.setItem('pages-active-workspace', id)
      }, workspaceId)
      const diag: string[] = []
      page.on('console', (m) => diag.push(`console.${m.type()}: ${m.text().slice(0, 300)}`))
      page.on('pageerror', (e) => diag.push(`pageerror: ${String(e).slice(0, 300)}`))
      await page.goto('/comments', { waitUntil: 'domcontentloaded' })
      await applyLook(page, look)

      try {
        await expect(page.getByRole('heading', { name: t.heading, exact: true })).toBeVisible({
          timeout: 25000,
        })
      } catch (err) {
        const body = await page
          .locator('body')
          .innerText()
          .catch(() => '<no body>')
        throw new Error(
          `inbox heading missing. url=${page.url()} body=${body.slice(0, 400)} diag=${diag.slice(0, 25).join(' | ')}`,
          { cause: err },
        )
      }
      await expect(page.getByRole('tab', { name: new RegExp(t.all) }).first()).toBeVisible()
      await expect(page.getByRole('tab', { name: new RegExp(t.mentions) }).first()).toBeVisible()
      await expect(page.getByRole('button', { name: t.clear, exact: true })).toBeVisible()
      await expect(page.getByText('Plans for the term', { exact: true }).first()).toBeVisible()
      await expect(
        page.getByText('Nour, can you check the second week? @local', { exact: true }),
      ).toBeVisible()
      expect(await fitsViewport(page)).toBeTruthy()

      await page.screenshot({
        path: shotPath('comments-inbox', `${size.name}-populated`, look),
        fullPage: true,
      })
    })
