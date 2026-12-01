/** SPR-403: translation challenges become real cards, once. */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-repr-')), 's.db')

type Route = typeof import('../src/server/handlers/representations/translation-deck/route')
let route: Route
const post = (body: unknown) =>
  route.POST(
    Req('http://localhost/api/representations/translation-deck', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  route = await import('../src/server/handlers/representations/translation-deck/route')
})

describe('/api/representations/translation-deck', () => {
  it('creates the cards once and skips them on a second post', async () => {
    const { CALIBRATED_REPRESENTATIONAL_PROBLEMS, generateFSRSTranslationDeck } =
      await import('@learning-hub/core')
    const problem = CALIBRATED_REPRESENTATIONAL_PROBLEMS[0]!
    const n = generateFSRSTranslationDeck(problem).length
    const a = await post({ problemId: problem.id })
    expect(a.status).toBe(201)
    expect(await a.json()).toMatchObject({ created: n, skipped: 0 })
    const b = await (await post({ problemId: problem.id })).json()
    expect(b).toMatchObject({ created: 0, skipped: n })
  })
  it('rejects an unknown problem', async () => {
    expect((await post({ problemId: 'nope' })).status).toBe(404)
  })
})
