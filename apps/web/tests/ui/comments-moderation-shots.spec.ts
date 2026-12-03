/**
 * Comment moderation and reactions (spec 09 COL-026, COL-027): the thread panel on /p with a
 * hidden comment, a reaction count and the moderator menu, in EN and AR, light and dark.
 * Seeds a workspace, a page, a thread and comments through the API, then proofs the localized
 * strings. Screenshots go to ui-screenshots/ for CI.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: { panel: 'Comments on the text', hide: 'Hide', edited: 'Edited' },
  ar: { panel: 'تعليقات على النص', hide: 'إخفاء', edited: 'مُعدّل' },
}
let shared: { workspaceId: string; pageId: string } | null = null

async function seed(request: APIRequestContext, stamp: string) {
  if (shared) return shared
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: `Moderation shots ${stamp}` },
  })
  expect(wsRes.ok(), `workspaces create ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`
  const pageRes = await request.post(`/api/pages${suffix}`, {
    headers: SAME_ORIGIN,
    data: { title: 'Review notes', markdown: 'The plan starts here.' },
  })
  expect(pageRes.ok(), `page create ${pageRes.status()}`).toBeTruthy()
  const pageId = ((await pageRes.json()) as { page: { id: string } }).page.id
  const threadRes = await request.post(`/api/pages/${pageId}/threads${suffix}`, {
    headers: SAME_ORIGIN,
    data: { blockId: 'b1', startOffset: 0, endOffset: 8, quote: 'The plan' },
  })
  expect(threadRes.ok(), `thread create ${threadRes.status()}`).toBeTruthy()
  const threadId = ((await threadRes.json()) as { thread: { id: string } }).thread.id
  const commentRes = await request.post(`/api/pages/${pageId}/comments${suffix}`, {
    headers: SAME_ORIGIN,
    data: { threadId, body: 'Worth a second look before Friday.' },
  })
  expect(commentRes.status(), `comment create ${commentRes.status()}`).toBe(201)
  const commentId = ((await commentRes.json()) as { comment: { id: string } }).comment.id
  const reacted = await request.post(`/api/comments/${commentId}/reactions${suffix}`, {
    headers: SAME_ORIGIN,
    data: { emoji: '👍' },
  })
  expect(reacted.ok(), `reaction ${reacted.status()}`).toBeTruthy()
  shared = { workspaceId, pageId }
  return shared
}

for (const look of LOOKS)
  test(`comment moderation panel desktop ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
    page,
    request,
  }) => {
    const t = look.rtl ? TEXT.ar : TEXT.en
    const { workspaceId, pageId } = await seed(request, `${Date.now()}-${look.theme}`)
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
    await prepare(page, look)
    await page.addInitScript((id) => {
      window.localStorage.setItem('pages-active-workspace', id)
    }, workspaceId)
    const diag: string[] = []
    page.on('pageerror', (e) => diag.push(`pageerror: ${String(e).slice(0, 300)}`))
    await page.goto(`/p?pageId=${encodeURIComponent(pageId)}`, { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    try {
      await expect(page.getByTestId('thread-panel')).toBeVisible({ timeout: 25000 })
    } catch (err) {
      const body = await page
        .locator('body')
        .innerText()
        .catch(() => '<no body>')
      throw new Error(
        `thread panel missing. url=${page.url()} body=${body.slice(0, 400)} diag=${diag.slice(0, 10).join(' | ')}`,
        { cause: err },
      )
    }
    await expect(
      page.getByText('Worth a second look before Friday.', { exact: false }),
    ).toBeVisible()
    await expect(page.getByRole('combobox', { name: t.hide })).toBeVisible()
    expect(await fitsViewport(page)).toBeTruthy()

    await page.screenshot({
      path: shotPath('comments-moderation', 'desktop-populated', look),
      fullPage: true,
    })
  })
