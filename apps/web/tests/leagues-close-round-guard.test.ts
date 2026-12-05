/**
 * Closing a league round is one round, once (#2607).
 *
 * The request carried only the slug, so `closeLeagueRound` closed whatever the league's current
 * round happened to be and a double click closed two: promotions and relegations twice, on a
 * decision that moves people between divisions and cannot be undone from the screen. The request
 * now names the round it means and the handler refuses a round that has already closed; the button
 * asks first.
 *
 * The behaviour itself is driven in tests/ui/leagues.spec.ts, which now clicks the confirm. This
 * file holds the two facts a source read can pin without a browser.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const handler = readFileSync(
  new URL('../src/server/handlers/leagues/route.ts', import.meta.url),
  'utf8',
)
const page = readFileSync(new URL('../app/leagues/page.tsx', import.meta.url), 'utf8')

describe('POST /api/leagues close-round', () => {
  it('requires the round the caller means to close', () => {
    expect(handler).toContain('round: z.number().int().min(0)')
  })

  it('refuses a round that already closed instead of closing the next one', () => {
    expect(handler).toContain('league.currentRound !== body.round')
    expect(handler).toContain('round already closed')
  })
})

describe('the close-round button on /leagues', () => {
  it('sends the round the screen is showing', () => {
    expect(page).toContain('round: detail.league.currentRound')
  })

  it('asks before it runs', () => {
    expect(page).toContain('close-round-confirm')
    expect(page).toContain('setCloseConfirm(true)')
    expect(page).toContain('setCloseConfirm(false)')
  })
})
