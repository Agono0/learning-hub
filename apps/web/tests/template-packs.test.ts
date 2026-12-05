/**
 * Template packs over the API (spec 04 PGS-125, PGS-876, PGS-877): a preview that writes nothing, a
 * commit only with the matching fingerprint, a name collision that makes a suffixed copy, a refused
 * pack that writes nothing at all, one undo that removes the whole import, and an export this build
 * reads back.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { beforeAll, expect, it } from 'vitest'
import { planPackImport } from '@learning-hub/core/templates/pack'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'packs-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  templates: typeof import('@/server/handlers/templates/route')
  packImport: typeof import('@/server/handlers/templates/pack/import/route')
  packExport: typeof import('@/server/handlers/templates/pack/export/route')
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

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    templates: await import('@/server/handlers/templates/route'),
    packImport: await import('@/server/handlers/templates/pack/import/route'),
    packExport: await import('@/server/handlers/templates/pack/export/route'),
  }
})

async function workspace(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return { id: workspace.id as string, scope: `workspaceId=${workspace.id}` }
}

/**
 * The app seeds its built-in templates into every workspace listing (ids like 'builtin:cornell-note',
 * from packages/core/src/templates/builtins/catalog.ts). These cases are about what the test itself
 * writes, so they read the listing without the built-ins.
 */
async function ownTemplates(scope: string) {
  const list = await (await H.templates.GET(req(`templates?${scope}`))).json()
  return (list.templates as { id: string; title: string }[]).filter(
    (template) => !template.id.startsWith('builtin:'),
  )
}

const manifest = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    formatVersion: 1,
    name: 'Study pack',
    author: 'Someone',
    license: 'CC0-1.0',
    templates: [{ title: 'Lecture note', file: 'templates/lecture-note.md', category: 'study' }],
    ...over,
  })

const packBase64 = (files: Record<string, string>) =>
  Buffer.from(
    zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)]))),
  ).toString('base64')

const goodPack = () =>
  packBase64({ 'manifest.json': manifest(), 'templates/lecture-note.md': '# {{course}}\n' })

it('previews a pack without writing anything', async () => {
  const { scope } = await workspace('Preview')
  const res = await H.packImport.POST(
    req(`templates/pack/import?${scope}`, 'POST', {
      packBase64: goodPack(),
    }),
  )
  const body = await res.json()
  expect(res.status).toBe(200)
  expect(body.committed).toBe(false)
  expect(body.preview.pack.name).toBe('Study pack')
  expect(body.preview.templates[0].title).toBe('Lecture note')
  expect(body.preview.templates[0].variables).toEqual(['course'])
  expect(body.preview.problems).toEqual([])
  expect(await ownTemplates(scope)).toHaveLength(0)
})

it('imports the pack when the fingerprint matches, and lists what it wrote', async () => {
  const { scope } = await workspace('Import')
  const preview = await (
    await H.packImport.POST(
      req(`templates/pack/import?${scope}`, 'POST', {
        packBase64: goodPack(),
      }),
    )
  ).json()
  const res = await H.packImport.POST(
    req(`templates/pack/import?${scope}`, 'POST', {
      packBase64: goodPack(),
      fingerprint: preview.preview.fingerprint,
    }),
  )
  const body = await res.json()
  expect(res.status).toBe(201)
  expect(body.created).toBe(1)
  expect(body.copies).toBe(0)
  expect(body.report.split('\n')[0]).toBe('Imported 1 template.')
  expect((await ownTemplates(scope)).map((template) => template.title)).toEqual(['Lecture note'])
})

it('refuses a stale fingerprint so an old preview never writes', async () => {
  const { scope } = await workspace('Stale')
  const res = await H.packImport.POST(
    req(`templates/pack/import?${scope}`, 'POST', {
      packBase64: goodPack(),
      fingerprint: '0000000000000000',
    }),
  )
  expect(res.status).toBe(409)
})

it('never overwrites: a taken title becomes a suffixed copy and the report says so', async () => {
  const { scope } = await workspace('Collision')
  await H.templates.POST(
    req(`templates?${scope}`, 'POST', { action: 'save', title: 'Lecture note', body: 'mine' }),
  )
  const preview = await (
    await H.packImport.POST(
      req(`templates/pack/import?${scope}`, 'POST', {
        packBase64: goodPack(),
      }),
    )
  ).json()
  expect(preview.preview.templates[0]).toMatchObject({ title: 'Lecture note (2)', copy: true })
  const body = await (
    await H.packImport.POST(
      req(`templates/pack/import?${scope}`, 'POST', {
        packBase64: goodPack(),
        fingerprint: preview.preview.fingerprint,
      }),
    )
  ).json()
  expect(body.copies).toBe(1)
  expect(body.report).toContain('Lecture note (2) (copy)')
  expect((await ownTemplates(scope)).map((template) => template.title).sort()).toEqual([
    'Lecture note',
    'Lecture note (2)',
  ])
})

it('refuses a pack with a script and writes nothing', async () => {
  const { scope } = await workspace('Script')
  const bad = packBase64({
    'manifest.json': manifest(),
    'templates/lecture-note.md': 'x',
    'assets/run.js': 'alert(1)',
  })
  const preview = await (
    await H.packImport.POST(req(`templates/pack/import?${scope}`, 'POST', { packBase64: bad }))
  ).json()
  expect(preview.preview.problems[0].entry).toBe('assets/run.js')
  const res = await H.packImport.POST(
    req(`templates/pack/import?${scope}`, 'POST', {
      packBase64: bad,
      fingerprint: preview.preview.fingerprint,
    }),
  )
  expect(res.status).toBe(400)
  expect(await ownTemplates(scope)).toHaveLength(0)
})

it('undoes a whole import in one step', async () => {
  const { scope } = await workspace('Undo')
  const preview = await (
    await H.packImport.POST(
      req(`templates/pack/import?${scope}`, 'POST', {
        packBase64: goodPack(),
      }),
    )
  ).json()
  const body = await (
    await H.packImport.POST(
      req(`templates/pack/import?${scope}`, 'POST', {
        packBase64: goodPack(),
        fingerprint: preview.preview.fingerprint,
      }),
    )
  ).json()
  const res = await H.packImport.DELETE(
    req(`templates/pack/import?${scope}&importId=${body.importId}`, 'DELETE'),
  )
  expect(res.status).toBe(200)
  expect((await res.json()).deleted).toBe(1)
  expect(await ownTemplates(scope)).toHaveLength(0)
})

it('exports the workspace templates as a pack this build reads back', async () => {
  const { scope } = await workspace('Export')
  await H.templates.POST(
    req(`templates?${scope}`, 'POST', {
      action: 'save',
      title: 'Reading log',
      body: 'Read {{pages}} pages',
      category: 'reading',
    }),
  )
  const res = await H.packExport.GET(
    req(`templates/pack/export?${scope}&name=My Pack&license=CC0-1.0`),
  )
  const body = await res.json()
  expect(body.file).toBe('my-pack.zip')
  const plan = planPackImport(new Uint8Array(Buffer.from(body.packBase64, 'base64')))
  expect(plan.ok).toBe(true)
  expect(plan.manifest?.license).toBe('CC0-1.0')
  expect(plan.templates.map((template) => template.title)).toEqual(['Reading log'])
  expect(plan.templates[0].body).toBe('Read {{pages}} pages')
})

it('refuses to export when there is nothing to export', async () => {
  const { scope } = await workspace('Empty')
  const res = await H.packExport.GET(req(`templates/pack/export?${scope}`))
  expect(res.status).toBe(404)
})
