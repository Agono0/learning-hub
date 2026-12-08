/**
 * GET /api/curriculum/skills/weakness-v2 reads the caller's workspace and nothing else.
 *
 * The radar is built from decks, their cards and the reviews of those cards, and the query named no
 * workspace at all: every workspace's cards were blended into one answer. The two cases below seed a
 * card in the caller's workspace and a worse one in another, so a scope that is missing shows up as a
 * count that includes the stranger rather than as a shape nobody checked.
 *
 * The door is not part of this: the route still asks for `content.read` and a member session is still
 * refused as an owner-only route.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-wv2-scope-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const OTHER_WORKSPACE = 'ws-somebody-else'
const MINE = 'mine-only-term'

let owner: TestOwner

const radar = (who: TestOwner) => who.request('/api/curriculum/skills/weakness-v2')

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = getDb()
  // The install's own content carries no workspace label, which is what the owner's session resolves
  // to; the other card is labelled with somebody else's workspace and is the worse one on purpose.
  const ownDeck = db.insert(decks).values({ name: 'Mine' }).returning().all()[0]!
  db.insert(cards)
    .values({
      deckId: ownDeck.id,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      lapses: 0,
      content: { front: MINE, back: 'a' },
    } as never)
    .run()
  const otherDeck = db
    .insert(decks)
    .values({ name: 'Theirs', workspaceId: OTHER_WORKSPACE })
    .returning()
    .all()[0]!
  db.insert(cards)
    .values({
      deckId: otherDeck.id,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      lapses: 9,
      workspaceId: OTHER_WORKSPACE,
      content: { front: 'their-secret-term', back: 'b' },
    } as never)
    .run()
})

describe('GET /api/curriculum/skills/weakness-v2', () => {
  it('counts only the caller workspace cards', async () => {
    const H = await import('@/server/handlers/curriculum/skills/weakness-v2/route')
    const res = await H.GET(radar(owner))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { totalCards: number }
    expect(body.totalCards).toBe(1)
  })

  it('never surfaces another workspace card, however bad it is', async () => {
    const H = await import('@/server/handlers/curriculum/skills/weakness-v2/route')
    const res = await H.GET(radar(owner))
    const body = (await res.json()) as { leechCount: number }
    // The stranger has nine lapses and would be the top leech if the scope were missing.
    expect(body.leechCount).toBe(0)
    expect(JSON.stringify(body)).not.toContain('their-secret-term')
  })
})
