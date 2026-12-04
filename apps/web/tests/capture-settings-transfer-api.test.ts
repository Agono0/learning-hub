/**
 * /api/capture/settings/export and /api/capture/settings/import (spec 17.07 CST-010; CAP-33).
 *
 * The workspace here really holds an address, an alias and an allow-listed sender, so the export is
 * built from a snapshot that carries them: the file must not. The import side is the two modes with
 * no default, a preview that changes nothing, an apply that replaces only the accepted keys, and a
 * file from a newer version refused by name.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-capture-settings-transfer-')),
  'test.db',
)

let exportRoute: typeof import('../src/server/handlers/capture/settings/export/route')
let importRoute: typeof import('../src/server/handlers/capture/settings/import/route')
let db: typeof import('@learning-hub/db')

const device = JSON.stringify({
  preferences: { notifications: 'true', 'defaults.share.mode': 'bookmark' },
  templates: [],
})

const exportUrl = (localDate = '2026-12-04') =>
  `http://localhost/api/capture/settings/export?localDate=${localDate}&device=${encodeURIComponent(device)}`

beforeAll(async () => {
  db = await import('@learning-hub/db')
  exportRoute = await import('../src/server/handlers/capture/settings/export/route')
  importRoute = await import('../src/server/handlers/capture/settings/import/route')
  db.captureMailRepo.insertAddress({
    id: 'addr-main',
    localPart: 'mainlocalpartvalue',
    label: 'Main',
    destinationId: '7',
    tags: [],
    createdAt: Date.now() - 60_000,
  })
  db.captureMailRepo.insertAddress({
    id: 'addr-alias',
    localPart: 'aliaslocalpart',
    label: 'Alias one',
    destinationId: null,
    tags: [],
    createdAt: Date.now() - 30_000,
  })
  db.captureMailRepo.addRule('allow', 'someone@example.com', Date.now())
})

const post = (body: unknown) =>
  importRoute.POST(
    new Request('http://localhost/api/capture/settings/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('the export', () => {
  it('names the file after the local date and carries the device preferences', async () => {
    const res = await exportRoute.GET(new Request(exportUrl()))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.fileName).toBe('learning-hub-capture-settings-2026-12-04.json')
    expect(body.file.preferences['defaults.share.mode']).toBe('bookmark')
    expect(body.file.version).toBe(2)
    expect(body.byteSize).toBeLessThan(256 * 1024)
  })

  it('carries the destination defaults and never the address, an alias or a sender', async () => {
    const res = await exportRoute.GET(new Request(exportUrl()))
    const body = await res.json()
    expect(body.file.destinationDefaults).toEqual({ Main: '7', 'Alias one': 'inbox' })
    const json = JSON.stringify(body.file)
    for (const secret of ['mainlocalpartvalue', 'aliaslocalpart', 'someone@example.com']) {
      expect(json).not.toContain(secret)
    }
    expect(json).not.toContain('pairingToken')
    expect(json).not.toContain('syncPassphrase')
    expect(body.dropped.sort()).toEqual(['aliases', 'captureAddress', 'senderLists'])
  })

  it('refuses a read with no principal and a local date it cannot name', async () => {
    const anonymous = await exportRoute.GET(
      new globalThis.Request(exportUrl()),
    )
    expect(anonymous.status).toBeGreaterThanOrEqual(400)
    const bad = await exportRoute.GET(new Request(exportUrl('04-12-2026')))
    expect(bad.status).toBe(400)
  })
})

describe('the import', () => {
  const file = JSON.stringify({
    version: 2,
    preferences: { notifications: 'false', retention: '90' },
    templates: [],
    destinationDefaults: {},
    shortcuts: {},
  })

  it('previews what would change and changes nothing', async () => {
    const res = await post({
      mode: 'preview',
      file,
      current: { notifications: 'true' },
      known: ['notifications'],
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.changes).toEqual([{ key: 'notifications', from: 'true', to: 'false' }])
    expect(body.unknown).toEqual(['retention'])
    expect(body.version).toBe(2)
  })

  it('has no default mode', async () => {
    const res = await post({ file, current: {} })
    expect(res.status).toBe(400)
  })

  it('applies only the accepted keys', async () => {
    const res = await post({
      mode: 'apply',
      file,
      current: { notifications: 'true' },
      accepted: ['retention'],
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.applied).toEqual(['retention'])
    expect(body.preferences).toEqual({ notifications: 'true', retention: '90' })
  })

  it('refuses a newer file by name and a file that is not JSON', async () => {
    const newer = await post({ mode: 'preview', file: JSON.stringify({ version: 3 }) })
    expect(newer.status).toBe(400)
    expect(JSON.stringify(await newer.json())).toContain('newer version')
    const broken = await post({ mode: 'preview', file: 'not json' })
    expect(broken.status).toBe(400)
  })
})
