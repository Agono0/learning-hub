/**
 * The workspace backup file (spec 04 PGS-340, PGS-343): the download is a zip with a manifest, and
 * the verify action reports it as verified and a tampered copy as not.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'wbackup-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  backup: typeof import('@/server/handlers/backup/workspace/route')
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
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    backup: await import('@/server/handlers/backup/workspace/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Target', markdown: 'Body' }))
  await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Source', markdown: 'See [[Target]]' }))
  return { scope }
}

const toBase64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64')

it('downloads a zip whose manifest counts the pages', async () => {
  const { scope } = await setup('Backup')
  const res = await H.backup.GET(req(`backup/workspace?${scope}`))
  expect(res.status).toBe(200)
  expect(res.headers.get('content-type')).toBe('application/zip')
  expect(res.headers.get('x-backup-pages')).toBe('2')
  const bytes = new Uint8Array(await res.arrayBuffer())
  expect(bytes.byteLength).toBeGreaterThan(0)
})

it('verifies the archive it just made', async () => {
  const { scope } = await setup('Verify')
  const bytes = new Uint8Array(
    await (await H.backup.GET(req(`backup/workspace?${scope}`))).arrayBuffer(),
  )
  const res = await H.backup.POST(
    req(`backup/workspace?${scope}`, 'POST', { action: 'verify', archive: toBase64(bytes) }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.report.verdict).toBe('verified')
  expect(body.pages).toBe(2)
  expect(body.text).toContain('verdict: verified')
})

it('restores the pages of one workspace into another', async () => {
  const from = await setup('From')
  const bytes = new Uint8Array(
    await (await H.backup.GET(req(`backup/workspace?${from.scope}`))).arrayBuffer(),
  )
  const { workspace: into } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Into' }))
  ).json()
  const intoScope = `workspaceId=${into.id}`
  const res = await H.backup.POST(
    req(`backup/workspace?${intoScope}`, 'POST', {
      action: 'restore',
      mode: 'merge',
      archive: toBase64(bytes),
    }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.created).toBe(2)
  const { pages } = await (await H.pages.GET(req(`pages?${intoScope}`))).json()
  const titles = pages.map((p: { title: string }) => p.title).sort()
  expect(titles).toEqual(['Source', 'Target'])
})

it('refuses to restore from a file it cannot verify', async () => {
  const { scope } = await setup('Refuse')
  const res = await H.backup.POST(
    req(`backup/workspace?${scope}`, 'POST', {
      action: 'restore',
      mode: 'merge',
      archive: toBase64(new Uint8Array([1, 2, 3])),
    }),
  )
  expect(res.status).toBe(409)
  const body = await res.json()
  expect(body.error).toBe('no-manifest')
  expect(body.created).toBe(0)
})

it('reports a file that is not a backup instead of throwing', async () => {
  const { scope } = await setup('Garbage')
  const res = await H.backup.POST(
    req(`backup/workspace?${scope}`, 'POST', {
      action: 'verify',
      archive: toBase64(new Uint8Array([1, 2, 3, 4])),
    }),
  )
  const body = await res.json()
  expect(body.report.verdict).toBe('no-manifest')
})
