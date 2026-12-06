/**
 * A duel's rating is replayed from the stored duels, not read from the request (#2835).
 *
 * The route used to take both current ratings out of the body (defaulting to 1200) and report the
 * change from them, so a caller chose the number the reply said the rating had moved from, and
 * nothing the server had recorded was consulted. `review_duels` has no rating column, so the only
 * rating the server can honestly report is the one its own records produce: the route now replays
 * them from 1200 through the same `calculateElo` it uses for the change (#5043).
 *
 * The two cases are the two ways the old shape showed itself: a caller who sends ratings is not
 * believed, and the next duel starts from what the previous one produced.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-duel-rating-')), 'duels.db')

type Db = typeof import('@learning-hub/db')
type DuelsRoute = typeof import('@/server/handlers/social/duels/route')

let db: Db
let duels: DuelsRoute

const post = (body: unknown) =>
  new Request('http://localhost/api/social/duels', {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  db = await import('@learning-hub/db')
  duels = await import('@/server/handlers/social/duels/route')
})

describe('the rating a duel reply reports (#2835)', () => {
  it('does not believe the ratings a caller sends, and starts a new alias at 1200', async () => {
    const res = await duels.POST(
      post({
        player1Alias: 'ada',
        player2Alias: 'grace',
        winnerAlias: 'ada',
        player1Score: 5,
        player2Score: 2,
        // The two fields the body used to carry, and the reply used to report as `previous`. They
        // are not in the schema any more, so a caller cannot set the number the change starts from.
        player1CurrentElo: 9999,
        player2CurrentElo: 9999,
      }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.eloUpdates.player1.previous).toBe(1200)
    expect(body.eloUpdates.player2.previous).toBe(1200)
    expect(body.eloUpdates.player1.next).toBeGreaterThan(1200)
    expect(body.eloUpdates.player2.next).toBeLessThan(1200)
  })

  it('starts the next duel from the rating the stored duels produced', async () => {
    const first = await (
      await duels.POST(
        post({
          player1Alias: 'alan',
          player2Alias: 'edsger',
          winnerAlias: 'alan',
          player1Score: 4,
          player2Score: 1,
        }),
      )
    ).json()
    const second = await (
      await duels.POST(
        post({
          player1Alias: 'edsger',
          player2Alias: 'alan',
          winnerAlias: 'edsger',
          player1Score: 3,
          player2Score: 0,
          // A caller still trying to set the number the reply starts from.
          player1CurrentElo: 9999,
          player2CurrentElo: 9999,
        }),
      )
    ).json()

    // Each side starts from the rating its own previous duel produced, so the two replies chain.
    expect(second.eloUpdates.player1.previous).toBe(first.eloUpdates.player2.next)
    expect(second.eloUpdates.player2.previous).toBe(first.eloUpdates.player1.next)
    expect(second.eloUpdates.player1.previous).not.toBe(1200)
    expect(second.eloUpdates.player1.previous).not.toBe(9999)

    // And that number is what the stored history replays to, which is what a report reads.
    const ratings = db.duelRatings()
    expect(ratings.edsger).toBe(second.eloUpdates.player1.next)
    expect(ratings.alan).toBe(second.eloUpdates.player2.next)
  })
})
