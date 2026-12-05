/**
 * CNV-001 end to end: a capture saved with the conversion its page produced keeps it on the row, the
 * inbox reads it back for the item's report, and a capture typed by hand carries none. The loss list
 * is what `/api/capture/link` answers with, so this is the seam between the two routes (spec 17.09).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-conv-')), 'test.db')

let capture: typeof import('../src/server/handlers/hud/capture/route')
let items: typeof import('../src/server/handlers/capture/items/route')

beforeAll(async () => {
  await import('@learning-hub/db')
  capture = await import('../src/server/handlers/hud/capture/route')
  items = await import('../src/server/handlers/capture/items/route')
})

const CONVERSION = {
  state: 'lossy',
  losses: { link: 2, table: 1 },
  sourceChars: 900,
  textChars: 640,
}

const post = (body: unknown) =>
  capture.POST(
    new Request('http://localhost/api/hud/capture', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const list = async () => {
  const res = await items.GET(new Request('http://localhost/api/capture/items?state=new'))
  expect(res.status).toBe(200)
  return (await res.json()) as {
    items: { text: string; conversion: typeof CONVERSION | null }[]
  }
}

describe('the conversion a capture keeps', () => {
  it('stores what the page lost and hands it back with the item', async () => {
    const res = await post({ text: 'a clipped page', conversion: CONVERSION })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { capture: { id: number } }
    expect(body.capture.id).toBeGreaterThan(0)
    const { items: rows } = await list()
    const stored = rows.find((row) => row.text === 'a clipped page')!
    expect(stored.conversion).toEqual(CONVERSION)
  })

  it('reports nothing for a capture typed by hand', async () => {
    await post({ text: 'typed by hand' })
    const { items: rows } = await list()
    expect(rows.find((row) => row.text === 'typed by hand')!.conversion).toBeNull()
  })

  it('refuses a conversion whose counts are not counts', async () => {
    const res = await post({
      text: 'bad counts',
      conversion: { state: 'lossy', losses: { link: -1 }, sourceChars: 1, textChars: 1 },
    })
    expect(res.status).toBe(400)
  })
})
