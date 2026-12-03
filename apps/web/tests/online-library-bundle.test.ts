/**
 * /api/online/library/bundle through the handler: the manifest is capped, an all-rights entry is
 * refused for that entry alone, an item this device does not have listed is reported, and an import
 * activates nothing.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-bundle-')), 'b.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: { POST: (r: Request) => Promise<Response> }
/** A deck's id is an integer in this schema; the copy row keeps it as text. */
let deckId = ''

async function seedItem(id: string, state: 'listed' | 'unshared', licence: string | null) {
  const { getDb } = await import('@learning-hub/db')
  const { communityItems, decks } = await import('@learning-hub/db/schema')
  const db = getDb()
  db.insert(communityItems)
    .values({
      id,
      kind: 'deck',
      author: 'Sam',
      language: 'en',
      licenceLine: licence,
      snapshot: JSON.stringify([{ prompt: 'p', answer: 'a' }]),
      state,
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
  if (deckId) return
  const created = db.insert(decks).values({ name: 'Bundle target' }).returning().get()
  deckId = String(created.id)
}

function entry(originId: string, overrides: Record<string, unknown> = {}) {
  return {
    originId,
    originWorkspace: 'ws_sam',
    name: `Item ${originId}`,
    version: 1,
    license: 'CC-BY-4.0',
    authorHandle: 'sam',
    bytes: 1024,
    ...overrides,
  }
}

function post(body: unknown) {
  return R.POST(
    new Request('http://localhost/api/online/library/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

interface Answer {
  ok: boolean
  imported?: number
  failed?: number
  problems?: { kind: string }[]
  failures?: { originId: string; reason: string }[]
  activated?: boolean
  changedDefault?: boolean
}

beforeAll(async () => {
  R = await import('../src/server/handlers/online/library/bundle/route')
  await seedItem('ci_listed', 'listed', 'CC-BY-4.0')
  await seedItem('ci_rights_reserved', 'listed', 'ARR')
  await seedItem('ci_unshared', 'unshared', 'CC0')
})

describe('bundle import', () => {
  it('refuses a bundle with more items than one import carries', async () => {
    const entries = Array.from({ length: 501 }, (_, i) => entry(`ci_${i}`))
    const res = await post({ manifest: { version: 1, entries, totalBytes: 0 }, deckId })
    expect(res.status).toBe(422)
    expect(((await res.json()) as Answer).problems?.[0].kind).toBe('too_many_items')
  })

  it('imports what it may and refuses an all-rights entry for that entry alone', async () => {
    const res = await post({
      manifest: {
        version: 1,
        entries: [entry('ci_listed'), entry('ci_rights_reserved')],
        totalBytes: 2048,
      },
      deckId,
    })
    expect(res.status).toBe(200)
    const json = (await res.json()) as Answer
    expect(json.imported).toBe(1)
    expect(json.failed).toBe(1)
    expect(json.failures?.[0].reason).toBe('license_blocks_reuse')
    expect(json.activated).toBe(false)
    expect(json.changedDefault).toBe(false)
  })

  it('reports an item this device does not have listed', async () => {
    const res = await post({
      manifest: { version: 1, entries: [entry('ci_unshared')], totalBytes: 1024 },
      deckId,
    })
    const json = (await res.json()) as Answer
    expect(json.imported).toBe(0)
    expect(json.failures?.[0].reason).toBe('not_listed')
  })
})
