/**
 * A page's own footer line and header date (DSG-14600, DSG-14201) through the real routes against a
 * real SQLite file: written by PATCH, read back, kept per page, copied by duplicate, cut at the limit,
 * and a day that is not a day refused.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagelines-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  duplicate: typeof import('@/server/handlers/pages/[id]/duplicate/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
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
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    duplicate: await import('@/server/handlers/pages/[id]/duplicate/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})

async function setup() {
  const w = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Lines' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const make = async (title: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: 'Body' }))).json())
      .page as { id: string }
  const patch = (id: string, body: unknown) =>
    H.detail.PATCH(req(`pages/${id}?${scope}`, 'PATCH', body), ctx(id))
  const read = async (id: string) =>
    (await (await H.detail.GET(req(`pages/${id}?${scope}`), ctx(id))).json()).page as {
      footer: string | null
      headerDate: string | null
    }
  return { scope, make, patch, read }
}

it('a page starts with no footer and no header date', async () => {
  const { make, read } = await setup()
  const page = await make('Fresh')
  const stored = await read(page.id)
  expect(stored.footer ?? null).toBeNull()
  expect(stored.headerDate ?? null).toBeNull()
})

it('keeps a footer and a header date with the page, and on reopen (DSG-14600.3)', async () => {
  const { make, patch, read } = await setup()
  const page = await make('Handbook')
  const res = await patch(page.id, { footer: 'Closing note', headerDate: '2026-12-03' })
  expect(res.status).toBe(200)
  const stored = await read(page.id)
  expect(stored.footer).toBe('Closing note')
  expect(stored.headerDate).toBe('2026-12-03')
})

it('cuts a footer at 140 characters and stores an empty one as none (DSG-14601, DSG-14600.4)', async () => {
  const { make, patch, read } = await setup()
  const page = await make('Long')
  await patch(page.id, { footer: 'x'.repeat(400) })
  expect((await read(page.id)).footer).toHaveLength(140)
  await patch(page.id, { footer: '   ' })
  expect((await read(page.id)).footer).toBeNull()
  await patch(page.id, { footer: null })
  expect((await read(page.id)).footer).toBeNull()
})

it('refuses a header date that is not a real day, and keeps the old one', async () => {
  const { make, patch, read } = await setup()
  const page = await make('Dated')
  await patch(page.id, { headerDate: '2026-02-03' })
  for (const bad of ['2026-02-30', '2026-13-01', 'tomorrow', '03/02/2026'])
    expect((await patch(page.id, { headerDate: bad })).status).toBe(400)
  expect((await read(page.id)).headerDate).toBe('2026-02-03')
  expect((await patch(page.id, { headerDate: null })).status).toBe(200)
  expect((await read(page.id)).headerDate).toBeNull()
})

it('one footer belongs to one page only (DSG-14604.3)', async () => {
  const { make, patch, read } = await setup()
  const a = await make('A')
  const b = await make('B')
  await patch(a.id, { footer: 'Only on A' })
  expect((await read(b.id)).footer ?? null).toBeNull()
})

it('a duplicate carries its own copy of the footer and header date', async () => {
  const { scope, make, patch, read } = await setup()
  const page = await make('Original')
  await patch(page.id, { footer: 'Keep me', headerDate: '2026-12-03' })
  const res = await H.duplicate.POST(
    req(`pages/${page.id}/duplicate?${scope}`, 'POST', {}),
    ctx(page.id),
  )
  expect(res.status).toBeLessThan(300)
  const copy = (await res.json()) as { pageId: string }
  const copyId = copy.pageId
  expect(copyId).toBeTruthy()
  const stored = await read(copyId)
  expect(stored.footer).toBe('Keep me')
  expect(stored.headerDate).toBe('2026-12-03')
  // Editing the copy does not touch the original.
  await patch(copyId, { footer: 'Changed' })
  expect((await read(page.id)).footer).toBe('Keep me')
})

it('prints the footer and header day the page route returned (DSG-14602.1, DSG-14202.1)', async () => {
  const { make, patch, scope } = await setup()
  const page = await make('Stored handbook')
  await patch(page.id, { footer: 'Stored closing line', headerDate: '2026-12-03' })
  const detail = await (await H.detail.GET(req(`pages/${page.id}?${scope}`), ctx(page.id))).json()
  const { PrintSheets, loadedFromStored } = await import('../src/components/pages/PrintSheets')
  const React = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const html = renderToStaticMarkup(
    React.createElement(PrintSheets, {
      pages: [loadedFromStored(page.id, detail)],
      locale: 'en',
      renderBody: (p: { markdown: string }) => React.createElement('p', null, p.markdown),
    }),
  )
  if (process.env.PRINT_STORED_OUT) {
    const { writeFileSync } = await import('node:fs')
    writeFileSync(process.env.PRINT_STORED_OUT, JSON.stringify(loadedFromStored(page.id, detail)))
  }
  expect(html).toContain('Stored closing line')
  expect(html).toContain('data-page-header')
  expect(html).toContain('data-page-footer')
  const none = await make('No lines')
  const bare = await (await H.detail.GET(req(`pages/${none.id}?${scope}`), ctx(none.id))).json()
  const bareHtml = renderToStaticMarkup(
    React.createElement(PrintSheets, {
      pages: [loadedFromStored(none.id, bare)],
      locale: 'en',
      renderBody: (p: { markdown: string }) => React.createElement('p', null, p.markdown),
    }),
  )
  expect(bareHtml).not.toContain('data-page-footer')
})
