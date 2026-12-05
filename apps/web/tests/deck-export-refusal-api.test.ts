/**
 * Printing never becomes a back door around sharing rules (spec 10.104 PRK-002): a deck marked as
 * not exportable is refused by /api/share/export with 403, and the same deck with the permission on
 * still exports.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-export-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let R: typeof import('@/server/handlers/share/export/route')
let owner: TestOwner
let closedId: number
let openId: number

const exportDeck = (id: number) =>
  R.POST(owner.request('/api/share/export', { method: 'POST', json: { type: 'deck', id } }))

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  R = await import('@/server/handlers/share/export/route')
  const db = getDb()
  closedId = db
    .insert(decks)
    .values({ name: 'From a closed channel', exportable: false })
    .returning()
    .all()[0]!.id
  openId = db.insert(decks).values({ name: 'My own deck' }).returning().all()[0]!.id
})

describe('POST /api/share/export and a deck that may not leave', () => {
  it('refuses a deck whose channel forbids re-export (PRK-002.1, PRK-002.3)', async () => {
    const res = await exportDeck(closedId)
    expect(res.status).toBe(403)
    const body = (await res.json()) as { error?: string }
    expect(body.error).toContain('does not allow export')
  })

  it('still exports the learner own deck (PRK-002.2)', async () => {
    const res = await exportDeck(openId)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok?: boolean; shareString?: string }
    expect(body.ok).toBe(true)
    expect(body.shareString?.length ?? 0).toBeGreaterThan(0)
  })
})
