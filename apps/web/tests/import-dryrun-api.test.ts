/**
 * /api/import with `dryRun: true` (spec 17.70 IRS-003), through the real handler: a dry run writes
 * nothing, reports the same counts and deck name as the real import for the same file, and shows
 * its own errors.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportDeckToJSON } from '@learning-hub/core'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-import-dry-')), 'dry.db')

let route: typeof import('../src/server/handlers/import/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('../src/server/handlers/import/route')
})

const deckJson = (name: string, n: number, longFront = false) =>
  JSON.stringify(
    exportDeckToJSON({
      name,
      cards: Array.from({ length: n }, (_, i) => ({
        type: 'basic' as const,
        content: {
          basic: { front: longFront ? `Q${i} ${'long '.repeat(40)}` : `Q${i}`, back: `A${i}` },
        },
        tags: [],
      })),
    }),
  )

const post = (body: unknown) =>
  route.POST(
    new Request('http://localhost/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const deckCount = () => dbm.db.select().from(dbm.decks).all().length
const cardCount = () => dbm.db.select().from(dbm.cards).all().length

describe('dry run', () => {
  it('creates nothing', async () => {
    const before = { decks: deckCount(), cards: cardCount() }
    const res = await post({ kind: 'json', payload: deckJson('Dry A', 7), dryRun: true })
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body).toMatchObject({ ok: true, dryRun: true, wouldImport: 7, wouldReject: 0 })
    expect({ decks: deckCount(), cards: cardCount() }).toEqual(before)
  })

  it('shows at most five samples, front text cut at 80 characters', async () => {
    const res = await post({ kind: 'json', payload: deckJson('Dry B', 9, true), dryRun: true })
    const body = (await res.json()) as { samples: { text: string }[] }
    expect(body.samples).toHaveLength(5)
    for (const s of body.samples) expect(Array.from(s.text).length).toBeLessThanOrEqual(80)
    expect(body.samples[0]!.text.endsWith('…')).toBe(true)
  })

  it('reports the same counts and deck name as the real import', async () => {
    const payload = deckJson('Dry C', 4)
    const dry = (await (await post({ kind: 'json', payload, dryRun: true })).json()) as {
      wouldImport: number
      wouldReject: number
      deckName: string
      skippedModels: string[]
    }
    const real = (await (await post({ kind: 'json', payload })).json()) as {
      imported: number
      rejectedCards: number
      deckName: string
      skippedModels: string[]
    }
    expect(dry.wouldImport).toBe(real.imported)
    expect(dry.wouldReject).toBe(real.rejectedCards)
    expect(dry.skippedModels).toEqual(real.skippedModels)
    expect(dry.deckName).toBe(real.deckName)
  })

  it('names the collision suffix and reserves nothing', async () => {
    const payload = deckJson('Dry D', 1)
    await post({ kind: 'json', payload }) // creates "Dry D"
    const first = (await (await post({ kind: 'json', payload, dryRun: true })).json()) as {
      deckName: string
    }
    const second = (await (await post({ kind: 'json', payload, dryRun: true })).json()) as {
      deckName: string
    }
    expect(first.deckName).toBe('Dry D (import 2)')
    // Two dry runs in a row get the same name: the first did not reserve it.
    expect(second.deckName).toBe(first.deckName)
  })

  it('uses a custom deck name when given', async () => {
    const res = await post({
      kind: 'json',
      payload: deckJson('Ignored', 1),
      deckName: 'Mine',
      dryRun: true,
    })
    expect(((await res.json()) as { deckName: string }).deckName).toBe('Mine')
  })

  it('refuses a bad base64 apkg payload in the preview step', async () => {
    const res = await post({ kind: 'apkg', payload: 'not base64 !!', dryRun: true })
    expect(res.status).toBe(400)
    expect(JSON.stringify(await res.json())).toMatch(/base64/)
  })

  it('refuses invalid deck JSON in the preview step', async () => {
    const res = await post({ kind: 'json', payload: '{nope', dryRun: true })
    expect(res.status).toBe(400)
  })
})
