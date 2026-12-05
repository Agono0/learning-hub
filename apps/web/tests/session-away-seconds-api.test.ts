/** AMB-2504 rule 4 over the real route: break time past 40 percent of session time comes back as away time. */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-away-')), 's.db')

let route: typeof import('../src/server/handlers/sessions/route')

beforeAll(async () => {
  route = await import('../src/server/handlers/sessions/route')
})

const post = (breakSeconds: number) =>
  route.POST(
    new Request('http://localhost/api/sessions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        segments: [{ startedAt: '2026-12-04T10:00:00Z', endedAt: '2026-12-04T10:10:00Z' }],
        plannedMinutes: 25,
        breaks: 1,
        breakSeconds,
        localDate: '2026-12-04',
      }),
    }),
  )

describe('POST /api/sessions with break time', () => {
  it('stores the excess as awaySeconds and nothing when the break is inside the cap', async () => {
    expect((await post(900)).status).toBeLessThan(300)
    expect((await post(100)).status).toBeLessThan(300)
    const res = await route.GET(
      new Request('http://localhost/api/sessions?from=2026-12-04&to=2026-12-04'),
    )
    const { sessions } = (await res.json()) as { sessions: { awaySeconds?: number | null }[] }
    const away = sessions.map((s) => s.awaySeconds ?? null).sort()
    expect(away).toEqual([300, null])
  })
})
