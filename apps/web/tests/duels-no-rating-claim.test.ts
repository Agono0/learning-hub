/**
 * A duel is not recorded, because this build cannot prove who played it (#2835).
 *
 * The route used to write a row from the request body and answer with an `eloUpdates` block computed
 * from two ratings the request supplied. Both halves were the same defect: values nobody could vouch
 * for, one on the wire and one in the database. A row that names two players and a winner reads back
 * exactly like a played duel, so the row is the half that matters.
 *
 * `getOnlineIdentity` is one install-wide row (`packages/db/src/repos/online.ts:18-21`), so there is
 * no per-account alias to resolve either player from. Until duels have two verified players, the
 * route refuses and the screen says the duel stays on the device.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-duels-')), 'duels.db')

const post = (body: unknown) =>
  new Request('http://localhost/api/social/duels', {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

let route: typeof import('../src/server/handlers/social/duels/route')
let db: typeof import('@learning-hub/db')

const duelRows = () => db.getDb().select().from(db.reviewDuels).all()

beforeAll(async () => {
  route = await import('../src/server/handlers/social/duels/route')
  db = await import('@learning-hub/db')
})

describe('recording a duel', () => {
  it('refuses, and writes no row, whatever the body carries', async () => {
    const before = duelRows().length
    const res = await route.POST(
      post({
        player1Alias: 'Mona',
        player2Alias: 'Zed',
        winnerAlias: 'Mona',
        player1Score: 5,
        player2Score: 3,
        player1CurrentElo: 2400,
        player2CurrentElo: 800,
      }),
    )
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'duel_not_recorded' })
    expect(duelRows().length).toBe(before)
  })

  it('still answers a malformed body with 400, so the refusal is about the record', async () => {
    const res = await route.POST(post({ player1Alias: 'Mona' }))
    expect(res.status).toBe(400)
  })

  it('still lists the rows that are there', async () => {
    db.getDb()
      .insert(db.reviewDuels)
      .values({ player1Alias: 'Mona', player2Alias: 'Zed', player1Score: 1, player2Score: 0 })
      .run()
    const res = await route.GET(
      new Request('http://localhost/api/social/duels', { headers: ownerHeaders() }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; duels: { player1Alias: string }[] }
    expect(body.ok).toBe(true)
    expect(body.duels.some((d) => d.player1Alias === 'Mona')).toBe(true)
  })
})
