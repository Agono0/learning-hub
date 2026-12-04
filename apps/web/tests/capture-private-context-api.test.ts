/**
 * CAP-27 end to end: a clip marked as coming from a private window keeps the mark on its row and the
 * inbox hands it back; a replay from sync is refused with the message that says why; a private clip is
 * never merged into another item at the same address; an export leaves private items out by default.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportableItems } from '@learning-hub/core/capture/access/private-context'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-private-')), 'test.db')

let capture: typeof import('../src/server/handlers/hud/capture/route')
let items: typeof import('../src/server/handlers/capture/items/route')

beforeAll(async () => {
  await import('@learning-hub/db')
  capture = await import('../src/server/handlers/hud/capture/route')
  items = await import('../src/server/handlers/capture/items/route')
})

const post = (body: unknown, headers: Record<string, string> = {}) =>
  capture.POST(
    new Request('http://localhost/api/hud/capture', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )

const list = async () => {
  const res = await items.GET(new Request('http://localhost/api/capture/items?state=new'))
  expect(res.status).toBe(200)
  return (await res.json()) as {
    items: { text: string; sourceUrl: string | null; privateContext: boolean }[]
  }
}

describe('private_context on a capture', () => {
  it('stores the mark and reads it back with the item', async () => {
    const res = await post({ text: 'from a private tab', privateContext: true })
    expect(res.status).toBe(200)
    await post({ text: 'from a normal tab' })
    const { items: rows } = await list()
    expect(rows.find((r) => r.text === 'from a private tab')!.privateContext).toBe(true)
    expect(rows.find((r) => r.text === 'from a normal tab')!.privateContext).toBe(false)
  })

  it('refuses a private item that arrives as a sync replay, with the reason', async () => {
    const res = await post({ text: 'replayed', privateContext: true, origin: 'sync' })
    expect(res.status).toBe(403)
    const body = (await res.json()) as { ok: boolean; template: string }
    expect(body.ok).toBe(false)
    expect(body.template).toBe('capture.a11y.access.privateSyncRefused')
    const header = await post(
      { text: 'replayed by header', privateContext: true },
      { 'x-capture-origin': 'sync' },
    )
    expect(header.status).toBe(403)
    expect((await list()).items.some((r) => r.text.startsWith('replayed'))).toBe(false)
  })

  it('lets a normal item through sync', async () => {
    const res = await post({ text: 'normal replay', origin: 'sync' })
    expect(res.status).toBe(200)
  })

  it('never merges a private clip into another item at the same address', async () => {
    const url = 'https://example.com/shared-page'
    await post({ text: 'public clip', sourceUrl: url })
    const res = await post({ text: 'private clip', sourceUrl: url, privateContext: true })
    const body = (await res.json()) as { merged?: boolean; capture: { privateContext: boolean } }
    expect(body.merged).toBeUndefined()
    expect(body.capture.privateContext).toBe(true)
    const { items: rows } = await list()
    expect(rows.filter((r) => r.sourceUrl === url)).toHaveLength(2)
  })

  it('leaves private items out of an export unless the switch is on', async () => {
    const { items: rows } = await list()
    expect(exportableItems(rows).some((r) => r.privateContext)).toBe(false)
    expect(exportableItems(rows, true).some((r) => r.privateContext)).toBe(true)
  })
})

describe('private_context in the items export route and the backup', () => {
  it('the export route leaves private items out unless includePrivate=1', async () => {
    const exp = await import('../src/server/handlers/capture/items/export/route')
    const get = async (qs: string) =>
      (await (
        await exp.GET(new Request(`http://localhost/api/capture/items/export${qs}`))
      ).json()) as { records: { text: string; privateContext?: boolean }[]; leftOutPrivate: number }
    const off = await get('')
    expect(off.records.some((r) => r.text === 'from a private tab')).toBe(false)
    expect(off.leftOutPrivate).toBeGreaterThan(0)
    const on = await get('?includePrivate=1')
    expect(on.records.find((r) => r.text === 'from a private tab')?.privateContext).toBe(true)
  })

  it('the backup file leaves them out', async () => {
    const { backupAll } = await import('@learning-hub/db')
    const rows = backupAll().tables['quick_captures'] ?? []
    expect(rows.some((r) => r['text'] === 'from a private tab')).toBe(false)
    expect(rows.some((r) => r['text'] === 'from a normal tab')).toBe(true)
  })
})
