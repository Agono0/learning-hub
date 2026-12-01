import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it, vi } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'transfer-api-')), 'db.sqlite')
let H: {
  root: typeof import('@/server/handlers/databases/route')
  properties: typeof import('@/server/handlers/databases/[id]/properties/route')
  import: typeof import('@/server/handlers/databases/[id]/import/route')
  export: typeof import('@/server/handlers/databases/[id]/export/route')
  pages: typeof import('@/server/handlers/pages/route')
  blocks: typeof import('@/server/handlers/pages/[id]/blocks/route')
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
    root: await import('@/server/handlers/databases/route'),
    properties: await import('@/server/handlers/databases/[id]/properties/route'),
    import: await import('@/server/handlers/databases/[id]/import/route'),
    export: await import('@/server/handlers/databases/[id]/export/route'),
    pages: await import('@/server/handlers/pages/route'),
    blocks: await import('@/server/handlers/pages/[id]/blocks/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})
it('previews then commits a reviewed import and exports saved view through scoped routes', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Transfer API' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Reading' }))
  ).json()
  const input = {
    source: 'Title\nأمل',
    header: true,
    mapping: [d.properties[0].id],
    locale: { decimal: '.', dateOrder: 'iso' },
    onDuplicate: 'skip',
    createOptions: false,
  }
  const response = await H.import.POST(
    req(`databases/${d.id}/import?${scope}`, 'POST', input),
    ctx(d.id),
  )
  expect(response.status).toBe(200)
  const preview = await response.json()
  expect(preview.committed).toBe(false)
  const commit = await H.import.POST(
    req(`databases/${d.id}/import?${scope}`, 'POST', {
      ...input,
      fingerprint: preview.plan.fingerprint,
    }),
    ctx(d.id),
  )
  expect(commit.status).toBe(200)
  expect((await commit.json()).committed).toBe(true)
  const exported = await H.export.GET(
    req(`databases/${d.id}/export?${scope}&format=csv&viewId=${d.defaultViewId}`),
    ctx(d.id),
  )
  expect(exported.status).toBe(200)
  expect(exported.headers.get('content-disposition')).toContain('.csv')
  expect(exported.headers.get('cache-control')).toBe('no-store')
  expect(await exported.text()).toContain('أمل')
  expect(
    (
      await H.import.POST(
        req(`databases/${d.id}/import?${scope}`, 'POST', {
          ...input,
          fingerprint: preview.plan.fingerprint,
        }),
        ctx(d.id),
      )
    ).status,
  ).toBe(400)
  expect(
    (await H.export.GET(req(`databases/${d.id}/export?${scope}&format=exe`), ctx(d.id))).status,
  ).toBe(400)
  expect((await H.export.GET(req(`databases/${d.id}/export?format=csv`), ctx(d.id))).status).toBe(
    400,
  )
})
it('enforces default body cap and bounded UTF8 source before writing', async () => {
  const tooBig = await H.import.POST(
    req('databases/invalid/import', 'POST', { source: 'x'.repeat(1024 * 1024) }),
    ctx('invalid'),
  )
  expect(tooBig.status).toBe(413)
  const malformed = await H.import.POST(
    req('databases/invalid/import', 'POST', { source: 'x' }),
    ctx('invalid'),
  )
  expect(malformed.status).toBe(400)
})
const transport = vi.hoisted(() => ({ send: vi.fn(), download: vi.fn() }))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(),
  apiSend: transport.send,
  apiDownload: transport.download,
}))
it('uses the shared transport for import and binary download in browser/native modes', async () => {
  const { transferDatabase, downloadDatabase } = await import('@/lib/databases-api')
  const input = {
    source: 'Title\nA',
    header: true,
    mapping: ['property'],
    locale: { decimal: '.', dateOrder: 'iso' },
    onDuplicate: 'skip',
    createOptions: false,
  } as const
  await transferDatabase('database', 'workspace', { ...input, mapping: [...input.mapping] })
  expect(transport.send).toHaveBeenCalledWith(
    '/api/databases/database/import?workspaceId=workspace',
    'POST',
    { ...input, fingerprint: undefined },
  )
  await downloadDatabase('database', 'workspace', 'view', 'csv', 'ar')
  expect(transport.download).toHaveBeenCalledWith(
    '/api/databases/database/export?workspaceId=workspace&viewId=view&format=csv&locale=ar',
    'database.csv',
  )
})

it('exports a row body that was edited in the block editor, not its stale copy (S1)', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Row bodies' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Rows' }))
  ).json()
  const input = {
    source: 'Title\nRow one',
    header: true,
    mapping: [d.properties[0].id],
    locale: { decimal: '.', dateOrder: 'iso' },
    onDuplicate: 'skip',
    createOptions: false,
  }
  const preview = await (
    await H.import.POST(req(`databases/${d.id}/import?${scope}`, 'POST', input), ctx(d.id))
  ).json()
  await H.import.POST(
    req(`databases/${d.id}/import?${scope}`, 'POST', {
      ...input,
      fingerprint: preview.plan.fingerprint,
    }),
    ctx(d.id),
  )
  const { pages } = await (await H.pages.GET(req(`pages?${scope}`))).json()
  const rowPage = pages.find((p: { title: string }) => p.title === 'Row one')
  expect(rowPage).toBeTruthy()
  const patched = await H.blocks.PATCH(
    req(`pages/${rowPage.id}/blocks?${scope}`, 'PATCH', {
      ops: [{ kind: 'insert', type: 'paragraph', text: [{ t: 'Written in the editor' }] }],
    }),
    ctx(rowPage.id),
  )
  expect(patched.status).toBe(200)

  const exported = await H.export.GET(
    req(`databases/${d.id}/export?${scope}&format=json`),
    ctx(d.id),
  )
  expect(exported.status).toBe(200)
  const text = await exported.text()
  expect(text).toContain('Written in the editor')
})
