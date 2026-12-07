/**
 * The page workspace backup run and restore plan (spec 04 PGS-340 to PGS-344) over a real
 * database and a real folder: the manifest, the split count, writing the files, verifying the
 * bytes on disk, and planning a restore into the workspace the backup came from.
 */
import { ownerHeaders } from './helpers/principal'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'backuprun-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

it('writes a verified backup and plans its restore', async () => {
  const workspaces = await import('@/server/handlers/workspaces/route')
  const pages = await import('@/server/handlers/pages/route')
  const run = await import('@/server/handlers/backup/run/route')
  const shared = await import('@/server/backup-shared')
  const restore = await import('@/server/handlers/backup/restore-plan/route')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Backups' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const parent = (
    await (
      await pages.POST(req(`pages?${scope}`, 'POST', { title: 'Parent', markdown: '# Parent\n' }))
    ).json()
  ).page
  await pages.POST(
    req(`pages?${scope}`, 'POST', {
      title: 'Child',
      parentId: parent.id,
      markdown: '# Child\n\nBack to [[Parent]]\n',
    }),
  )

  const dest = mkdtempSync(join(tmpdir(), 'lh-backup-out-'))

  // Preview writes nothing and reports the pages, the bytes and the part count.
  const preview = await (
    await run.GET(req(`backup/run?${scope}&destination=${encodeURIComponent(dest)}`))
  ).json()
  expect(preview.destinationOk).toBe(true)
  expect(preview.pages).toBe(2)
  expect(preview.files).toBe(3)
  expect(preview.bytes).toBeGreaterThan(0)
  expect(preview.parts).toEqual([preview.bytes])
  expect(existsSync(join(dest, 'manifest.json'))).toBe(false)

  // A destination inside the app data folder is refused by the core rule.
  const refused = await run.POST(
    req(`backup/run?${scope}`, 'POST', { destination: join(await shared.appDataDir(), 'inside') }),
  )
  expect(refused.status).toBe(400)
  // The refusal carries the catalog's destination sentence; the problem code is not part of the key.
  expect((await refused.json()).detail.messageId).toBe('backup.plan.destination-problem')

  const body = await (
    await run.POST(req(`backup/run?${scope}`, 'POST', { destination: dest }))
  ).json()
  expect(body.verify.verdict).toBe('verified')
  expect(body.verify.ok).toBe(3)
  expect(body.verify.missing).toBe(0)
  expect(body.manifest.pages).toBe(2)
  expect(body.verifyText).toContain('verdict: verified')
  const manifest = JSON.parse(readFileSync(join(dest, 'manifest.json'), 'utf8'))
  expect(manifest.files.map((f: { path: string }) => f.path)).toContain('index.json')
  expect(manifest.schemaVersion).toBe(shared.SCHEMA_VERSION)

  // Restoring into the same workspace renames both pages, and the child's link follows the rename.
  const plan = await (
    await restore.POST(req(`backup/restore-plan?${scope}`, 'POST', { source: dest }))
  ).json()
  expect(plan.pages).toBe(2)
  expect(plan.renamed).toBe(2)
  expect(plan.deadLinks).toBe(0)
  expect(plan.schema).toEqual({ kind: 'same' })
  expect(plan.idMap).toContainEqual([parent.id, `${parent.id}-restored`])

  // A folder with no manifest is a 404, not an empty plan.
  const missing = await restore.POST(
    req(`backup/restore-plan?${scope}`, 'POST', {
      source: mkdtempSync(join(tmpdir(), 'lh-empty-')),
    }),
  )
  expect(missing.status).toBe(404)
})
