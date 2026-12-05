// @vitest-environment happy-dom
/**
 * CAP-11: the shared photo follows its capture onto the outbox.
 */
import { describe, expect, it } from 'vitest'
import type { OutboxItem, OutboxStore } from '@learning-hub/core/capture'
import {
  ATTACHMENT_PATH,
  queueSharedFile,
  readSharedFile,
  sharedFileClientId,
} from '../src/lib/share-attachment'

function memoryStore(): OutboxStore & { rows: OutboxItem[] } {
  const rows: OutboxItem[] = []
  return {
    rows,
    list: async () => rows,
    put: async (item: OutboxItem) => {
      const i = rows.findIndex((r) => r.clientId === item.clientId)
      if (i >= 0) rows[i] = item
      else rows.push(item)
    },
    remove: async (id: string) => {
      const i = rows.findIndex((r) => r.clientId === id)
      if (i >= 0) rows.splice(i, 1)
    },
  } as unknown as OutboxStore & { rows: OutboxItem[] }
}

describe('readSharedFile', () => {
  it('reads the kept bytes as base64 with their type', async () => {
    const seen: string[] = []
    const file = await readSharedFile('abc', async (path) => {
      seen.push(path)
      return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } })
    })
    expect(seen).toEqual(['/capture/share-target?handoff=abc&file=1'])
    expect(file).toEqual({ mimeType: 'image/png', dataBase64: 'AQID' })
  })

  it('answers null when the bytes are gone', async () => {
    expect(await readSharedFile('abc', async () => new Response('no', { status: 404 }))).toBeNull()
  })
})

describe('queueSharedFile', () => {
  const read = async () => ({ mimeType: 'image/jpeg', dataBase64: 'AQID' })

  it('queues the image behind its capture, keyed by the capture', async () => {
    const store = memoryStore()
    const result = await queueSharedFile(
      store,
      { handoffId: 'h', mimeType: 'image/jpeg', captureClientId: 'cap-1', now: 5 },
      read,
    )
    expect(result).toBe('queued')
    expect(store.rows).toHaveLength(1)
    expect(store.rows[0]).toMatchObject({
      clientId: sharedFileClientId('cap-1'),
      path: ATTACHMENT_PATH,
      body: { captureClientId: 'cap-1', mimeType: 'image/jpeg', dataBase64: 'AQID' },
    })
  })

  it('queues once when asked twice', async () => {
    const store = memoryStore()
    const input = { handoffId: 'h', mimeType: 'image/jpeg', captureClientId: 'cap-1', now: 5 }
    await queueSharedFile(store, input, read)
    await queueSharedFile(store, input, read)
    expect(store.rows).toHaveLength(1)
  })

  it('skips a share with no image, and reports unreadable bytes', async () => {
    const store = memoryStore()
    expect(
      await queueSharedFile(
        store,
        { handoffId: null, mimeType: null, captureClientId: 'c', now: 1 },
        read,
      ),
    ).toBe('skipped')
    expect(
      await queueSharedFile(
        store,
        { handoffId: 'h', mimeType: 'application/pdf', captureClientId: 'c', now: 1 },
        read,
      ),
    ).toBe('skipped')
    expect(
      await queueSharedFile(
        store,
        { handoffId: 'h', mimeType: 'image/png', captureClientId: 'c', now: 1 },
        async () => null,
      ),
    ).toBe('unavailable')
    expect(store.rows).toHaveLength(0)
  })
})
