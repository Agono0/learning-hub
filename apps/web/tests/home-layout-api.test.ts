/**
 * /api/home layout, note and landing (spec 04.44 PGS-550 to PGS-553): the person's own order and
 * visibility shape the sections, the note shows until dismissed and a replacement shows again, and
 * the landing answer follows the stored choice with a deep link always winning.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'homelayout-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  home: typeof import('@/server/handlers/home/route')
  layout: typeof import('@/server/handlers/home/layout/route')
  note: typeof import('@/server/handlers/home/note/route')
  landing: typeof import('@/server/handlers/home/landing/route')
}
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

let ws = ''
let scope = ''

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    home: await import('@/server/handlers/home/route'),
    layout: await import('@/server/handlers/home/layout/route'),
    note: await import('@/server/handlers/home/note/route'),
    landing: await import('@/server/handlers/home/landing/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Home layout' }))
  ).json()
  ws = workspace.id
  scope = `workspaceId=${ws}`
  for (const title of ['Alpha', 'Beta', 'Gamma', 'Delta'])
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: `${title} body` }))
})

it('hides and reorders sections by the person’s stored layout', async () => {
  const before = await (await H.home.GET(req(`home?${scope}`))).json()
  expect(before.sections[0].kind).toBe('continue')
  // Hide Continue; Recent must lead.
  const put = await (
    await H.layout.PUT(
      req(`home/layout?${scope}`, 'PUT', { visible: { kind: 'continue', visible: false } }),
    )
  ).json()
  expect(put.layout.find((e: { kind: string }) => e.kind === 'continue').visible).toBe(false)
  const after = await (await H.home.GET(req(`home?${scope}`))).json()
  expect(after.sections.map((s: { kind: string }) => s.kind)).not.toContain('continue')
  // Move Reminders up front — an empty section is dropped after ordering, so check the layout echo.
  const moved = await (
    await H.layout.PUT(req(`home/layout?${scope}`, 'PUT', { move: { kind: 'reminders', to: 0 } }))
  ).json()
  expect(moved.layout[0].kind).toBe('reminders')
  const read = await (await H.layout.GET(req(`home/layout?${scope}`))).json()
  expect(read.layout[0].kind).toBe('reminders')
})

it('shows the note, hides it after dismissal, and shows a replacement again', async () => {
  const saved = await (
    await H.note.PUT(req(`home/note?${scope}`, 'PUT', { text: 'Week of reviews ahead' }))
  ).json()
  expect(saved.note.text).toBe('Week of reviews ahead')
  const withNote = await (await H.home.GET(req(`home?${scope}`))).json()
  expect(withNote.note?.id).toBe(saved.note.id)
  await H.note.POST(req(`home/note?${scope}`, 'POST', { dismiss: true }))
  const dismissed = await (await H.home.GET(req(`home?${scope}`))).json()
  expect(dismissed.note).toBeNull()
  // A replacement note is a new id, so it shows again (PGS-553 dismissal rule).
  const next = await (
    await H.note.PUT(req(`home/note?${scope}`, 'PUT', { text: 'New note for everyone' }))
  ).json()
  const again = await (await H.home.GET(req(`home?${scope}`))).json()
  expect(again.note?.id).toBe(next.note.id)
})

it('refuses an over-long note', async () => {
  const res = await H.note.PUT(req(`home/note?${scope}`, 'PUT', { text: 'x'.repeat(301) }))
  expect(res.status).toBe(400)
})

it('resolves the landing from the stored choice, a deep link always wins', async () => {
  const pagesBody = await (await H.pages.GET(req(`pages?${scope}`))).json()
  const pageId = pagesBody.pages[0].id
  await H.layout.PUT(req(`home/layout?${scope}`, 'PUT', { landing: { kind: 'page', pageId } }))
  const resolved = await (await H.landing.GET(req(`home/landing?${scope}`))).json()
  expect(resolved.target).toEqual({ type: 'page', pageId })
  const deep = await (
    await H.landing.GET(req(`home/landing?${scope}&deepLink=${encodeURIComponent('/p?page=x')}`))
  ).json()
  expect(deep.target).toEqual({ type: 'url', url: '/p?page=x' })
  // A chosen page that is gone falls back to Home, flagged once.
  await H.layout.PUT(
    req(`home/layout?${scope}`, 'PUT', { landing: { kind: 'page', pageId: '0'.repeat(26) } }),
  )
  const fallback = await (await H.landing.GET(req(`home/landing?${scope}`))).json()
  expect(fallback.target).toEqual({ type: 'home' })
  expect(fallback.fellBack).toBe(true)
})
