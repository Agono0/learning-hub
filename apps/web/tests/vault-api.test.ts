/** PR D: vault export/import, attachments and canvases through the route handlers. */
import { type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'vault-api-')), 'db.sqlite')
let H: RouteModules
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
const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64')
const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])
beforeAll(async () => {
  H = routes({
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    exp: await import('@/server/handlers/vault/export/route'),
    imp: await import('@/server/handlers/vault/import/route'),
    runs: await import('@/server/handlers/vault/runs/route'),
    runId: await import('@/server/handlers/vault/runs/[id]/route'),
    files: await import('@/server/handlers/vault/files/route'),
    fileId: await import('@/server/handlers/vault/files/[id]/route'),
    canvases: await import('@/server/handlers/vault/canvases/route'),
    canvasId: await import('@/server/handlers/vault/canvases/[id]/route'),
    canvasExport: await import('@/server/handlers/vault/canvases/[id]/export/route'),
    canvasImport: await import('@/server/handlers/vault/canvases/import/route'),
  })
})
async function workspace(name = 'V') {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return { id: w.id as string, scope: `workspaceId=${w.id}` }
}
async function page(scope: string, body: Record<string, unknown>) {
  const res = await H.pages.POST(req(`pages?${scope}`, 'POST', body))
  expect(res.status).toBe(201)
  return (await res.json()).page as { id: string; title: string }
}
async function upload(scope: string, name: string, bytes: Uint8Array) {
  const res = await H.files.POST(
    req(`vault/files?${scope}`, 'POST', { name, dataBase64: b64(bytes) }),
  )
  expect(res.status).toBe(201)
  return (await res.json()).file as { id: string; name: string; mime: string }
}

it('uploads, lists, serves and deletes an attachment with safe headers', async () => {
  const { scope } = await workspace()
  const file = await upload(scope, 'pic.png', PNG)
  expect(file.mime).toBe('image/png')
  const list = await (await H.files.GET(req(`vault/files?${scope}`))).json()
  expect(list.files).toHaveLength(1)
  const res = await H.fileId.GET(req(`vault/files/${file.id}?${scope}`), ctx(file.id))
  expect(res.headers.get('content-type')).toBe('image/png')
  expect(res.headers.get('x-content-type-options')).toBe('nosniff')
  expect(res.headers.get('content-security-policy')).toContain('sandbox')
  expect(Array.from(new Uint8Array(await res.arrayBuffer()))).toEqual(Array.from(PNG))
  expect(
    (await H.fileId.DELETE(req(`vault/files/${file.id}?${scope}`, 'DELETE'), ctx(file.id))).status,
  ).toBe(200)
  expect((await H.fileId.GET(req(`vault/files/${file.id}?${scope}`), ctx(file.id))).status).toBe(
    404,
  )
})

it('forces svg and unknown types to download instead of rendering', async () => {
  const { scope } = await workspace()
  for (const name of ['x.svg', 'x.html', 'x.bin']) {
    const f = await upload(scope, name, strToU8('<svg onload=alert(1)>'))
    const res = await H.fileId.GET(req(`vault/files/${f.id}?${scope}`), ctx(f.id))
    expect(res.headers.get('content-type')).toBe('application/octet-stream')
    expect(res.headers.get('content-disposition')).toMatch(/^attachment/)
  }
})

it('keeps files inside their workspace', async () => {
  const a = await workspace('A')
  const b = await workspace('B')
  const f = await upload(a.scope, 'pic.png', PNG)
  expect((await H.fileId.GET(req(`vault/files/${f.id}?${b.scope}`), ctx(f.id))).status).toBe(404)
  expect((await H.files.GET(req(`vault/files?${b.scope}`))).status).toBe(200)
  expect((await (await H.files.GET(req(`vault/files?${b.scope}`))).json()).files).toHaveLength(0)
})

it('rejects bad uploads', async () => {
  const { scope } = await workspace()
  expect(
    (await H.files.POST(req(`vault/files?${scope}`, 'POST', { name: 'a', dataBase64: '***' })))
      .status,
  ).toBe(400)
  expect(
    (await H.files.POST(req(`vault/files?${scope}`, 'POST', { name: '', dataBase64: 'AA==' })))
      .status,
  ).toBe(400)
  expect(
    (await H.files.POST(req('vault/files', 'POST', { name: 'a', dataBase64: 'AA==' }))).status,
  ).toBe(400)
})

it('exports a zip that imports into another workspace through preview then commit', async () => {
  const src = await workspace('Src')
  const root = await page(src.scope, { title: 'Course', markdown: 'Intro, see [[Week 1]]\n' })
  await page(src.scope, { title: 'Week 1', parentId: root.id, markdown: 'Back to [[Course]]\n' })
  const f = await upload(src.scope, 'chart.png', PNG)
  await page(src.scope, { title: 'Figures', markdown: `![](lh-file:${f.id})\n` })
  const exp = await H.exp.GET(req(`vault/export?${src.scope}`))
  expect(exp.headers.get('content-type')).toBe('application/zip')
  expect(exp.headers.get('x-vault-pages')).toBe('3')
  const zipBytes = new Uint8Array(await exp.arrayBuffer())
  const names = Object.keys(unzipSync(zipBytes)).sort()
  expect(names).toContain('Course/Week 1.md')
  expect(names).toContain('attachments/chart.png')

  const dst = await workspace('Dst')
  const send = (extra: Record<string, unknown> = {}, status = 200) =>
    H.imp
      .POST(req(`vault/import?${dst.scope}`, 'POST', { archiveBase64: b64(zipBytes), ...extra }))
      .then(async (r: Response) => {
        expect(r.status).toBe(status)
        return r.json()
      })
  const preview = await send()
  expect(preview.committed).toBe(false)
  expect(preview.preview.summary).toMatchObject({ pages: 3, create: 3, files: 1 })
  expect(preview.preview.links.resolved).toBe(2)
  expect((await (await H.pages.GET(req(`pages?${dst.scope}`))).json()).pages).toHaveLength(0)
  const done = await send({ fingerprint: preview.preview.fingerprint }, 201)
  expect(done.result).toMatchObject({ created: 3, files: 1 })
  const pages = (await (await H.pages.GET(req(`pages?${dst.scope}`))).json()).pages
  expect(pages.map((p: { title: string }) => p.title).sort()).toEqual([
    'Course',
    'Figures',
    'Week 1',
  ])
  const runs = await (await H.runs.GET(req(`vault/runs?${dst.scope}`))).json()
  expect(runs.runs).toHaveLength(1)
  // A second import of the same zip skips pages whose ids already exist here.
  const again = await send()
  expect(again.preview.summary.skip).toBe(0)
  // Undo.
  const undo = await H.runId.DELETE(
    req(`vault/runs/${done.result.runId}?${dst.scope}`, 'DELETE'),
    ctx(done.result.runId),
  )
  expect(undo.status).toBe(200)
  expect((await (await H.pages.GET(req(`pages?${dst.scope}`))).json()).pages).toHaveLength(0)
  expect(
    (
      await H.runId.DELETE(
        req(`vault/runs/${done.result.runId}?${dst.scope}`, 'DELETE'),
        ctx(done.result.runId),
      )
    ).status,
  ).toBe(400)
})

it('refuses a stale fingerprint, bad archives, bad parents and unknown policies', async () => {
  const { scope } = await workspace()
  const zip = zipSync({ 'a.md': strToU8('hello') })
  const post = (body: unknown) => H.imp.POST(req(`vault/import?${scope}`, 'POST', body))
  expect((await post({ archiveBase64: b64(zip), fingerprint: '0000000000000000' })).status).toBe(
    409,
  )
  expect(
    (await post({ archiveBase64: b64(strToU8('not a zip at all, not even close')) })).status,
  ).toBe(400)
  expect((await post({ archiveBase64: '***' })).status).toBe(400)
  expect(
    (await post({ archiveBase64: b64(zip), parentId: '01ARZ3NDEKTSV4RRFFQ69G5FAV' })).status,
  ).toBe(404)
  expect((await post({ archiveBase64: b64(zip), onExisting: 'delete' })).status).toBe(400)
  expect((await post({ archiveBase64: b64(zip), extra: 1 })).status).toBe(400)
})

it('imports a foreign Obsidian vault under a chosen parent', async () => {
  const { scope } = await workspace()
  const parent = await page(scope, { title: 'Inbox' })
  const zip = zipSync({
    'Vault/Home.md': strToU8('---\naliases: [Start]\n---\nHello [[Sub/Leaf]] ![[pic.png]]'),
    'Vault/Sub/Leaf.md': strToU8('leaf'),
    'Vault/pic.png': PNG,
  })
  const res = await H.imp.POST(req(`vault/import?${scope}`, 'POST', { archiveBase64: b64(zip) }))
  const { preview } = await res.json()
  expect(preview.summary).toMatchObject({ pages: 2, files: 1 })
  const done = await H.imp.POST(
    req(`vault/import?${scope}`, 'POST', {
      archiveBase64: b64(zip),
      parentId: parent.id,
      fingerprint: undefined,
    }),
  )
  const again = (await done.json()).preview
  const commit = await H.imp.POST(
    req(`vault/import?${scope}`, 'POST', {
      archiveBase64: b64(zip),
      parentId: parent.id,
      fingerprint: again.fingerprint,
    }),
  )
  expect(commit.status).toBe(201)
  const pages = (await (await H.pages.GET(req(`pages?${scope}`))).json()).pages as {
    id: string
    title: string
    parentId: string | null
  }[]
  const home = pages.find((p) => p.title === 'Home')!
  expect(home.parentId).toBe(parent.id)
  const leaf = pages.find((p) => p.title === 'Leaf')!
  expect(pages.find((p) => p.id === leaf.parentId)!.title).toBe('Sub')
})

it('creates, saves, exports and re-imports a canvas with page cards', async () => {
  const { scope } = await workspace()
  const p1 = await page(scope, { title: 'Alpha' })
  const f = await upload(scope, 'pic.png', PNG)
  const create = await H.canvases.POST(
    req(`vault/canvases?${scope}`, 'POST', {
      title: 'Board',
      doc: {
        nodes: [
          { id: 'n1', type: 'page', pageId: p1.id, x: 0, y: 0, width: 400, height: 300 },
          { id: 'n2', type: 'file', fileId: f.id, x: 500, y: 0, width: 200, height: 200 },
          { id: 'n3', type: 'text', text: 'hi', x: 0, y: 400, width: 250, height: 60 },
        ],
        edges: [{ id: 'e1', fromNode: 'n1', toNode: 'n3', label: 'why' }],
      },
    }),
  )
  expect(create.status).toBe(201)
  const { canvas } = await create.json()
  const exp = await H.canvasExport.GET(
    req(`vault/canvases/${canvas.id}/export?${scope}`),
    ctx(canvas.id),
  )
  expect(exp.headers.get('content-disposition')).toContain('Board.canvas')
  const text = await exp.text()
  const json = JSON.parse(text)
  expect(json.nodes[0]).toMatchObject({ type: 'file', file: 'Alpha.md' })
  expect(json.nodes[1]).toMatchObject({ type: 'file', file: 'attachments/pic.png' })
  const imported = await H.canvasImport.POST(
    req(`vault/canvases/import?${scope}`, 'POST', { text, title: 'Copy' }),
  )
  expect(imported.status).toBe(201)
  const copy = (await imported.json()).canvas
  expect(copy.doc.nodes.map((n: { type: string }) => n.type)).toEqual(['page', 'file', 'text'])
  expect(copy.doc.nodes[0].pageId).toBe(p1.id)
  // Save a new document, then the title only.
  const patched = await H.canvasId.PATCH(
    req(`vault/canvases/${canvas.id}?${scope}`, 'PATCH', { doc: { nodes: [], edges: [] } }),
    ctx(canvas.id),
  )
  expect((await patched.json()).canvas.doc.nodes).toHaveLength(0)
  const renamed = await H.canvasId.PATCH(
    req(`vault/canvases/${canvas.id}?${scope}`, 'PATCH', { title: 'Renamed' }),
    ctx(canvas.id),
  )
  expect((await renamed.json()).canvas.title).toBe('Renamed')
  expect((await H.canvases.GET(req(`vault/canvases?${scope}`))).status).toBe(200)
  expect(
    (await H.canvasId.DELETE(req(`vault/canvases/${canvas.id}?${scope}`, 'DELETE'), ctx(canvas.id)))
      .status,
  ).toBe(200)
  expect(
    (await H.canvasId.GET(req(`vault/canvases/${canvas.id}?${scope}`), ctx(canvas.id))).status,
  ).toBe(404)
})

it('rejects invalid canvas documents and unreadable canvas files', async () => {
  const { scope } = await workspace()
  const bad = {
    nodes: [
      { id: 'a', type: 'link', url: 'javascript:alert(1)', x: 0, y: 0, width: 100, height: 100 },
    ],
    edges: [],
  }
  expect((await H.canvases.POST(req(`vault/canvases?${scope}`, 'POST', { doc: bad }))).status).toBe(
    400,
  )
  expect(
    (await H.canvasImport.POST(req(`vault/canvases/import?${scope}`, 'POST', { text: 'not json' })))
      .status,
  ).toBe(400)
})

it('lays the page tree out as a canvas', async () => {
  const { scope } = await workspace()
  const root = await page(scope, { title: 'Root' })
  await page(scope, { title: 'A', parentId: root.id })
  await page(scope, { title: 'B', parentId: root.id })
  const res = await H.canvases.POST(
    req(`vault/canvases?${scope}`, 'POST', { layout: 'tree', title: 'Map' }),
  )
  const { canvas } = await res.json()
  expect(canvas.doc.nodes).toHaveLength(3)
  expect(canvas.doc.edges).toHaveLength(2)
  const grid = await (
    await H.canvases.POST(req(`vault/canvases?${scope}`, 'POST', { layout: 'grid' }))
  ).json()
  expect(grid.canvas.title).toBe('Page map')
  expect(strFromU8(strToU8('ok'))).toBe('ok')
})

it('serves the export and an attachment as JSON for hosts without binary tunnels', async () => {
  const { scope } = await workspace()
  await page(scope, { title: 'One', markdown: 'x' })
  const f = await upload(scope, 'pic.png', PNG)
  const exp = await (await H.exp.GET(req(`vault/export?${scope}&encoding=base64`))).json()
  expect(exp.fileName).toMatch(/vault\.zip$/)
  expect(Object.keys(unzipSync(new Uint8Array(Buffer.from(exp.dataBase64, 'base64'))))).toContain(
    'One.md',
  )
  const file = await (
    await H.fileId.GET(req(`vault/files/${f.id}?${scope}&encoding=base64`), ctx(f.id))
  ).json()
  expect(file).toMatchObject({ mime: 'image/png', inline: true })
  expect(Array.from(Buffer.from(file.dataBase64, 'base64'))).toEqual(Array.from(PNG))
  const svg = await upload(scope, 'x.svg', strToU8('<svg/>'))
  const sv = await (
    await H.fileId.GET(req(`vault/files/${svg.id}?${scope}&encoding=base64`), ctx(svg.id))
  ).json()
  expect(sv).toMatchObject({ mime: 'application/octet-stream', inline: false })
})

it('renames a file, and the type follows the new extension', async () => {
  const { scope } = await workspace()
  const f = await upload(scope, 'a.png', PNG)
  const res = await H.fileId.PATCH(
    req(`vault/files/${f.id}?${scope}`, 'PATCH', { name: 'dir/notes.txt' }),
    ctx(f.id),
  )
  expect(res.status).toBe(200)
  const { file } = await res.json()
  expect(file).toMatchObject({ id: f.id, name: 'notes.txt', mime: 'text/plain' })
  const missing = await H.fileId.PATCH(
    req(`vault/files/NOPE?${scope}`, 'PATCH', { name: 'x.png' }),
    ctx('NOPE'),
  )
  expect(missing.status).toBe(404)
  const empty = await H.fileId.PATCH(
    req(`vault/files/${f.id}?${scope}`, 'PATCH', { name: '' }),
    ctx(f.id),
  )
  expect(empty.status).toBe(400)
})

it('lists where each file is used, and marks orphans with no pages or canvases', async () => {
  const { scope } = await workspace()
  const used = await upload(scope, 'used.png', PNG)
  const onCanvas = await upload(scope, 'canvas.png', new Uint8Array([137, 80, 78, 71, 9]))
  const orphan = await upload(scope, 'orphan.png', new Uint8Array([137, 80, 78, 71, 8]))
  const p = await page(scope, { title: 'Uses it', markdown: `![](lh-file:${used.id})\n` })
  const c = await H.canvases.POST(
    req(`vault/canvases?${scope}`, 'POST', {
      title: 'Board',
      doc: {
        nodes: [
          { id: 'f', type: 'file', fileId: onCanvas.id, x: 0, y: 0, width: 200, height: 200 },
        ],
        edges: [],
      },
    }),
  )
  expect(c.status).toBe(201)
  const { usage } = await (await H.files.GET(req(`vault/files?${scope}&usage=1`))).json()
  const by = (id: string) => usage.find((u: { fileId: string }) => u.fileId === id)
  expect(by(used.id).pages).toEqual([{ id: p.id, title: 'Uses it' }])
  expect(by(onCanvas.id).canvases).toHaveLength(1)
  expect(by(orphan.id)).toMatchObject({ pages: [], canvases: [] })
})

it('exports flat, and only one subtree, through query parameters', async () => {
  const { scope } = await workspace()
  const root = await page(scope, { title: 'Root', markdown: 'r' })
  const child = await page(scope, { title: 'Child', parentId: root.id, markdown: 'c' })
  await page(scope, { title: 'Other', markdown: 'o' })
  const names = async (q: string) =>
    Object.keys(
      unzipSync(
        new Uint8Array(await (await H.exp.GET(req(`vault/export?${scope}${q}`))).arrayBuffer()),
      ),
    ).filter((n) => n.endsWith('.md'))
  expect((await names('&layout=flat')).sort()).toEqual(['Child.md', 'Other.md', 'Root.md'])
  expect((await names(`&rootPageId=${root.id}`)).sort()).toEqual(['Root.md', 'Root/Child.md'])
  expect(await names(`&rootPageId=${child.id}&layout=flat`)).toEqual(['Child.md'])
  expect(await names(`&rootPageId=${root.id}&descendants=0`)).toEqual(['Root.md'])
  expect((await H.exp.GET(req(`vault/export?${scope}&descendants=2`))).status).toBe(400)
  expect((await H.exp.GET(req(`vault/export?${scope}&links=markdown`))).status).toBe(200)
  expect((await H.exp.GET(req(`vault/export?${scope}&links=html`))).status).toBe(400)
  expect((await H.exp.GET(req(`vault/export?${scope}&layout=zigzag`))).status).toBe(400)
  expect((await H.exp.GET(req(`vault/export?${scope}&rootPageId=nope`))).status).toBe(400)
})
