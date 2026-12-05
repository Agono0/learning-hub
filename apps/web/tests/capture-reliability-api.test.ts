/**
 * The capture write path's reliability rules, through the real handler (spec 17.8).
 *
 * CRL-001: a repeat of an input id returns the stored item and different content under that id is a
 * conflict. CRL-003: a client older than the two minor window is refused with 426 and the minimum.
 * CRL-004: two devices capturing the same page inside ten minutes make one item, the second body is
 * kept as a quoted block, the tags are unioned, and the merge can be undone for 24 hours.
 * CRL-002/CRL-006: a write that fails midway leaves zero rows and answers with the storage code.
 * CAP-002/CAP-012: the text is normalized and a payload over its cap is refused with the cap.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-rel-')), 'test.db')
// A server newer than the client under test, so the version window has something to refuse.
process.env.LH_CAPTURE_SERVER_VERSION = '1.5.0'

let route: typeof import('../src/server/handlers/hud/capture/route')
let undo: typeof import('../src/server/handlers/capture/merge-log/undo/route')

beforeAll(async () => {
  await import('@learning-hub/db')
  route = await import('../src/server/handlers/hud/capture/route')
  undo = await import('../src/server/handlers/capture/merge-log/undo/route')
})

const post = (body: unknown, headers: Record<string, string> = {}) =>
  route.POST(
    new Request('http://localhost/api/hud/capture', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )

const undoMerge = (itemId: number) =>
  undo.POST(
    new Request('http://localhost/api/capture/merge-log/undo', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ itemId }),
    }),
  )

const INPUT_A = '01JGZ3Q9W0K7Y8M2N4P6R8T0V2'
const INPUT_B = '01JGZ3Q9W0K7Y8M2N4P6R8T0V3'

describe('CRL-004: two devices capturing the same page', () => {
  it('makes one item, keeps both bodies and unions the tags', async () => {
    const first = await (
      await post({
        text: 'the first body',
        sourceUrl: 'https://example.test/merge',
        tags: ['from-laptop'],
        surface: 'clipper',
      })
    ).json()
    expect(first.merged).toBeUndefined()

    const second = await (
      await post({
        text: 'the second body',
        sourceUrl: 'https://example.test/merge',
        tags: ['from-phone'],
        surface: 'share',
        inputId: INPUT_A,
      })
    ).json()

    expect(second.merged).toBe(true)
    expect(second.notice).toEqual({
      template: 'capture.reliability.mergedFromOtherDevice',
      quiet: true,
    })
    // The kept item is the first one, and it carries the second body as a quoted block.
    expect(second.capture.id).toBe(first.capture.id)
    expect(second.capture.text).toBe('the first body\n\n> the second body')
    expect(second.capture.tags.sort()).toEqual(['from-laptop', 'from-phone'])
  })

  it('creates a second item for a different page', async () => {
    const a = await (await post({ text: 'page a', sourceUrl: 'https://example.test/a' })).json()
    const b = await (await post({ text: 'page b', sourceUrl: 'https://example.test/b' })).json()
    expect(b.capture.id).not.toBe(a.capture.id)
    expect(b.merged).toBeUndefined()
  })

  it('reverses the merge for 24 hours and puts the second capture back as its own item', async () => {
    const kept = await (
      await post({ text: 'laptop body', sourceUrl: 'https://example.test/undo' })
    ).json()
    const merged = await (
      await post({ text: 'phone body', sourceUrl: 'https://example.test/undo', tags: ['phone'] })
    ).json()
    expect(merged.merged).toBe(true)

    const restored = await (await undoMerge(kept.capture.id)).json()
    expect(restored.ok).toBe(true)
    const list = await (
      await route.GET(new Request('http://localhost/api/hud/capture?includeProcessed=true'))
    ).json()
    const restoredRow = list.captures.find((c: { id: number }) => c.id === restored.restoredItemId)
    expect(restoredRow).toMatchObject({
      text: 'phone body',
      sourceUrl: 'https://example.test/undo',
    })
    // A second undo has nothing left to undo.
    const again = await undoMerge(kept.capture.id)
    expect(again.status).toBe(404)
  })
})

describe('CRL-001: one item per input id', () => {
  it('returns the stored item for a repeat', async () => {
    const first = await (await post({ text: 'repeat me', inputId: INPUT_B })).json()
    const second = await (await post({ text: 'repeat me', inputId: INPUT_B })).json()
    expect(second.repeated).toBe(true)
    expect(second.capture.id).toBe(first.capture.id)
  })

  it('refuses different content under the same id with 409', async () => {
    await post({ text: 'the original words', inputId: '01JGZ3Q9W0K7Y8M2N4P6R8T0V4' })
    const conflict = await post({ text: 'different words', inputId: '01JGZ3Q9W0K7Y8M2N4P6R8T0V4' })
    expect(conflict.status).toBe(409)
    const body = await conflict.json()
    expect(body).toMatchObject({ ok: false, code: 'parse', retryable: false })
  })

  it('applies the same rule to an older client that only sends a client id', async () => {
    const first = await (await post({ text: 'outbox body', clientId: 'outbox-1' })).json()
    const again = await (await post({ text: 'outbox body', clientId: 'outbox-1' })).json()
    expect(again.capture.id).toBe(first.capture.id)
    const different = await post({ text: 'a different body', clientId: 'outbox-1' })
    expect(different.status).toBe(409)
  })

  it('refuses an id that is not a 26 character input id', async () => {
    const bad = await post({ text: 'x', inputId: 'short' })
    expect(bad.status).toBe(400)
  })
})

describe('CRL-003: an older client is told to update', () => {
  it('accepts the previous two minor versions', async () => {
    const ok = await post({ text: 'from an older build' }, { 'x-extension-version': '1.4.0' })
    expect(ok.status).toBe(200)
  })

  it('answers 426 with the minimum for anything older', async () => {
    const refused = await post(
      { text: 'from a much older build' },
      { 'x-extension-version': '1.1.0' },
    )
    expect(refused.status).toBe(426)
    expect(await refused.json()).toMatchObject({
      ok: false,
      code: 'auth',
      minimum: '1.3.0',
      template: 'capture.reliability.updateRequired',
    })
  })
})

describe('CAP-002 and CAP-012: normalization and the size table', () => {
  it('normalizes the text before storing it', async () => {
    const created = await (await post({ text: 'line one\r\nline two   \n' })).json()
    expect(created.capture.text).toBe('line one\nline two')
  })

  it('refuses a payload over the cap with the cap from the table', async () => {
    const refused = await post({ text: 'x', kind: 'link', byteSize: 9 * 1024 })
    expect(refused.status).toBe(413)
    expect(await refused.json()).toMatchObject({
      ok: false,
      code: 'size',
      capBytes: 8 * 1024,
      template: 'capture.policy.tooLarge',
    })
  })

  it('refuses a type the kind does not allow', async () => {
    const refused = await post({ text: 'x', kind: 'image', mimeType: 'application/pdf' })
    expect(refused.status).toBe(415)
    expect(await refused.json()).toMatchObject({ ok: false, code: 'type' })
  })
})

describe('CRL-002: no partial write when the store stage fails', () => {
  it('leaves zero items and no idempotency record when the record write throws', async () => {
    const { getDb, quickCaptures, captureInputs } = await import('@learning-hub/db')
    const db = getDb()
    const countItems = () => db.select().from(quickCaptures).all().length
    const countInputs = () => db.select().from(captureInputs).all().length
    const before = { items: countItems(), inputs: countInputs() }

    // A trigger makes the second write of the transaction fail after the item row is inserted.
    db.run(
      sql.raw(
        "CREATE TEMP TRIGGER fail_capture_input BEFORE INSERT ON capture_inputs BEGIN SELECT RAISE(ABORT, 'injected'); END",
      ),
    )
    try {
      const failed = await post({
        text: 'half written body',
        sourceUrl: 'https://example.test/fault',
        inputId: '01JGZ3Q9W0K7Y8M2N4P6R8T0V9',
      })
      expect(failed.status).toBe(500)
      expect(await failed.json()).toMatchObject({
        ok: false,
        code: 'storage',
        retryable: true,
        stage: 'store',
        template: 'capture.reliability.stage.store',
      })
      expect({ items: countItems(), inputs: countInputs() }).toEqual(before)
    } finally {
      db.run(sql.raw('DROP TRIGGER fail_capture_input'))
    }

    // The retry under the same id makes exactly one item.
    const retry = await (
      await post({
        text: 'half written body',
        sourceUrl: 'https://example.test/fault',
        inputId: '01JGZ3Q9W0K7Y8M2N4P6R8T0V9',
      })
    ).json()
    expect(retry.ok).toBe(true)
    expect(countItems()).toBe(before.items + 1)
  })
})
