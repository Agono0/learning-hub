/**
 * A card's content history (spec 10.106 CVH-001, CVH-002): an edit records the version it replaced,
 * the cap holds, deleting the card deletes its history, a bulk edit is attributed to the run, and a
 * restore changes the words while the scheduling state stays exactly where it was.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VERSION_CAP } from '@learning-hub/core/cards/versions'
import { cardContentVersions, cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-versions-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let P: typeof import('@/server/handlers/cards/[id]/route')
let V: typeof import('@/server/handlers/cards/[id]/versions/route')
let R: typeof import('@/server/handlers/cards/[id]/restore-version/route')
let B: typeof import('@/server/handlers/cards/bulk-replace/route')
let owner: TestOwner
let deckId: number

const patch = (cardId: number, content: unknown) =>
  P.PATCH(owner.request(`/api/cards/${cardId}`, { method: 'PATCH', json: { content } }), {
    params: Promise.resolve({ id: String(cardId) }),
  })
const versions = (cardId: number) =>
  V.GET(owner.request(`/api/cards/${cardId}/versions`, { method: 'GET' }))
const restore = (cardId: number, versionId: number) =>
  R.POST(
    owner.request(`/api/cards/${cardId}/restore-version`, { method: 'POST', json: { versionId } }),
  )

const newCard = (front: string) =>
  getDb()
    .insert(cards)
    .values({
      deckId,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      stability: 12.5,
      difficulty: 4.25,
      content: { basic: { front, back: 'a' } } as never,
    })
    .returning()
    .all()[0]!

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  P = await import('@/server/handlers/cards/[id]/route')
  V = await import('@/server/handlers/cards/[id]/versions/route')
  R = await import('@/server/handlers/cards/[id]/restore-version/route')
  B = await import('@/server/handlers/cards/bulk-replace/route')
  deckId = getDb().insert(decks).values({ name: 'History drill' }).returning().all()[0]!.id
})

describe('content versions', () => {
  it('requires the owner header', async () => {
    const card = newCard('q')
    const res = await V.GET(
      new Request(`http://localhost:3000/api/cards/${card.id}/versions`, { method: 'GET' }),
    )
    expect(res.status).toBe(401)
  })

  it('records the version an edit replaced (CVH-001.1)', async () => {
    const card = newCard('first wording')
    expect(
      ((await (await versions(card.id)).json()) as { versions: unknown[] }).versions,
    ).toHaveLength(0)

    await patch(card.id, { basic: { front: 'second wording', back: 'a' } })
    const body = (await (await versions(card.id)).json()) as {
      cap: number
      versions: { content: { basic: { front: string } }; source: string; format: string }[]
    }
    expect(body.cap).toBe(VERSION_CAP)
    expect(body.versions).toHaveLength(1)
    expect(body.versions[0]!.content.basic.front).toBe('first wording')
    expect(body.versions[0]!.source).toBe('edit')
    expect(body.versions[0]!.format).toBe('basic')
  })

  it('records nothing when the save changes nothing', async () => {
    const card = newCard('unchanged')
    await patch(card.id, { basic: { front: 'unchanged', back: 'a' } })
    const body = (await (await versions(card.id)).json()) as { versions: unknown[] }
    expect(body.versions).toHaveLength(0)
  })

  it('holds the cap (CVH-001.2)', async () => {
    const card = newCard('v0')
    for (let i = 1; i <= VERSION_CAP + 3; i += 1) {
      await patch(card.id, { basic: { front: `v${i}`, back: 'a' } })
    }
    const body = (await (await versions(card.id)).json()) as {
      versions: { content: { basic: { front: string } } }[]
    }
    expect(body.versions).toHaveLength(VERSION_CAP)
    expect(body.versions.map((v) => v.content.basic.front)).not.toContain('v0')
  })

  it('deletes the history with the card (CVH-001.4)', async () => {
    const card = newCard('doomed')
    await patch(card.id, { basic: { front: 'doomed 2', back: 'a' } })
    await P.DELETE(owner.request(`/api/cards/${card.id}`, { method: 'DELETE' }), {
      params: Promise.resolve({ id: String(card.id) }),
    })
    const rows = getDb()
      .select()
      .from(cardContentVersions)
      .all()
      .filter((row) => row.cardId === card.id)
    expect(rows).toHaveLength(0)
  })

  it('attributes a bulk run to the run, one version per changed card (CVH-001.5)', async () => {
    const a = newCard('recieve one')
    const b = newCard('recieve two')
    const res = await B.POST(
      owner.request('/api/cards/bulk-replace', {
        method: 'POST',
        json: {
          deckId,
          field: 'basic.front',
          find: 'recieve',
          replace: 'receive',
          caseSensitive: true,
          confirm: true,
        },
      }),
    )
    expect(res.ok, `bulk ${res.status} ${(await res.text()).slice(0, 300)}`).toBeTruthy()
    for (const card of [a, b]) {
      const body = (await (await versions(card.id)).json()) as {
        versions: { source: string; content: { basic: { front: string } } }[]
      }
      expect(body.versions).toHaveLength(1)
      expect(body.versions[0]!.source).toBe('bulk')
      expect(body.versions[0]!.content.basic.front).toContain('recieve')
    }
  })

  it('restores the words, records itself, and leaves scheduling alone (CVH-002)', async () => {
    const card = newCard('original')
    await patch(card.id, { basic: { front: 'rewritten', back: 'a' } })
    const before = getDb()
      .select()
      .from(cards)
      .all()
      .find((row) => row.id === card.id)!
    const list = (await (await versions(card.id)).json()) as {
      versions: { id: number; content: { basic: { front: string } } }[]
    }
    const target = list.versions.find((v) => v.content.basic.front === 'original')!

    const res = await restore(card.id, target.id)
    expect(res.ok).toBeTruthy()

    const after = getDb()
      .select()
      .from(cards)
      .all()
      .find((row) => row.id === card.id)!
    expect((after.content as { basic: { front: string } }).basic.front).toBe('original')
    expect(after.due).toBe(before.due)
    expect(after.stability).toBe(before.stability)
    expect(after.difficulty).toBe(before.difficulty)
    expect(after.scheduledDays).toBe(before.scheduledDays)

    const recorded = (await (await versions(card.id)).json()) as {
      versions: { source: string; content: { basic: { front: string } } }[]
    }
    expect(recorded.versions[0]!.source).toBe('restore')
    expect(recorded.versions[0]!.content.basic.front).toBe('rewritten')
  })
})
