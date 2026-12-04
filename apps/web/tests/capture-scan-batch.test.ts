/**
 * A scan batch through the outbox (CAP-16, OCR-001 rule 2, CRL-001).
 *
 * Three pages, the network dies after the first: page 1 is saved with its photo, pages 2 and 3 sit
 * in the outbox and go when the network is back, and no page exists twice, not after the drain and
 * not when the whole batch is sent again.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { memoryOutboxStore } from '@learning-hub/core/capture'
import { scanClientId } from '@learning-hub/core/capture/camera-scan'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scan-batch-')), 'test.db')
let capture: typeof import('../src/server/handlers/hud/capture/route')
let attachments: typeof import('../src/server/handlers/capture/attachments/route')
let batch: typeof import('../src/lib/capture-scan-batch')
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  capture = await import('../src/server/handlers/hud/capture/route')
  attachments = await import('../src/server/handlers/capture/attachments/route')
  batch = await import('../src/lib/capture-scan-batch')
  const { captureAttachmentsMigration } =
    await import('../../../packages/db/src/migrations/632-capture-attachments')
  const { createMigrationContext } = await import('../../../packages/db/src/migrations')
  captureAttachmentsMigration.up(createMigrationContext(db.getRawDb()))
})

const count = (table: string) =>
  (db.getRawDb().prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n

/** The server over a function: the real routes, with a switch for the network. */
function server() {
  const state = { up: true, allowCalls: Infinity, calls: 0 }
  const post = async (path: string, body: object) => {
    state.calls += 1
    if (!state.up || state.calls > state.allowCalls) throw new TypeError('network down')
    const route = path === batch.ATTACHMENT_PATH ? attachments : capture
    const res = await route.POST(
      new Request(`http://localhost${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )
    if (!res.ok) {
      const { HubApiError } = await import('../src/lib/transport')
      throw new HubApiError(res.status, 'refused')
    }
    return res.json()
  }
  return { state, post }
}

const IMG = Buffer.from('not really a jpeg but bytes').toString('base64')
const pages = ['a', 'b', 'c'].map((id) => ({
  id: `page-${id}`,
  text: `text of page ${id}`,
  image: { mimeType: 'image/jpeg', dataBase64: IMG },
}))

describe('scan batch through the outbox', () => {
  it('a failure at page 2 leaves one row and two queued pages; the drain finishes without doubles', async () => {
    const store = memoryOutboxStore()
    const { state, post } = server()
    // Page 1's capture and its image go (two calls); then the network is gone.
    state.allowCalls = 2
    const first = await batch.sendScanBatch(store, 'sess1', pages, post)
    if (!first.ok) throw new Error('queue refused')
    expect(first.states).toEqual(['saved', 'queued', 'queued'])
    expect(first.line).toMatchObject({ saved: 1, queued: 2, failed: 0 })
    expect(first.line.template).toBe('capture.camera.batchQueued')
    expect(count('quick_captures')).toBe(1)
    expect(count('capture_attachments')).toBe(1)
    // Two captures and two images are waiting, none lost.
    expect((await store.list()).map((i) => i.clientId)).toEqual([
      scanClientId('sess1', 'page-b'),
      `${scanClientId('sess1', 'page-b')}-img`,
      scanClientId('sess1', 'page-c'),
      `${scanClientId('sess1', 'page-c')}-img`,
    ])

    state.allowCalls = Infinity
    await batch.drainScanBatch(store, post)
    expect(await store.list()).toEqual([])
    expect(count('quick_captures')).toBe(3)
    expect(count('capture_attachments')).toBe(3)
  })

  it('sending the whole batch again leaves three rows and three images', async () => {
    const store = memoryOutboxStore()
    const { post } = server()
    const again = await batch.sendScanBatch(store, 'sess1', pages, post)
    if (!again.ok) throw new Error('queue refused')
    expect(again.line).toMatchObject({ saved: 3, queued: 0, failed: 0 })
    expect(count('quick_captures')).toBe(3)
    expect(count('capture_attachments')).toBe(3)
  })

  it('an image waits for its capture and is never refused for coming first', async () => {
    const store = memoryOutboxStore()
    const { state, post } = server()
    state.up = false
    await batch.queueScanBatch(store, 'sess2', [pages[0]])
    await batch.drainScanBatch(store, post)
    expect((await store.list()).every((i) => i.state === 'waiting')).toBe(true)
    state.up = true
    await batch.drainScanBatch(store, post)
    expect(await store.list()).toEqual([])
  })

  it('refuses an image type and a missing capture, and returns the bytes it kept', async () => {
    const send = (body: object) =>
      attachments.POST(
        new Request('http://localhost/api/capture/attachments', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
    expect(
      (
        await send({
          captureClientId: scanClientId('sess1', 'page-a'),
          clientId: 'x1',
          mimeType: 'application/pdf',
          dataBase64: IMG,
        })
      ).status,
    ).toBe(415)
    expect(
      (
        await send({
          captureClientId: 'nope',
          clientId: 'x2',
          mimeType: 'image/jpeg',
          dataBase64: IMG,
        })
      ).status,
    ).toBe(409)
    const list = await (
      await attachments.GET(
        new Request('http://localhost/api/capture/attachments?captureId=1', { method: 'GET' }),
      )
    ).json()
    expect(list.attachments).toHaveLength(1)
    expect(list.attachments[0]).not.toHaveProperty('dataBase64')
    const bytes = await attachments.GET(
      new Request(`http://localhost/api/capture/attachments?id=${list.attachments[0].id}`, {
        method: 'GET',
      }),
    )
    expect(Buffer.from(await bytes.arrayBuffer()).toString('base64')).toBe(IMG)
  })
})
