/**
 * The library's publish path and its rating path, through the handlers a route mounts.
 *
 * What this proves, in the order the checks run:
 *   - a publish declares a licence; a remix may not be more restrictive than its origin, and an
 *     all-rights item is kept as a local copy instead of being uploaded (MKT-206);
 *   - a stale or repeated publish is refused with the one generic message (MKT-200);
 *   - a rating needs an install, one to five, is never the author's own item, replaces the earlier
 *     rating from the same key, and is shown as a Bayesian average with its count (MKT-203).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lib-pub-')), 'l.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

// No worker in a test: the publish falls to the offline path, which is where a local copy lands.
// No worker in a test: the send has to fail so the handler takes its offline path. The library route
// reaches the network through the address-pinned transport (#2752), so the mock is there now - a
// registered sender that throws, which is what an unreachable worker looks like.
vi.mock('@/server/pinned-sender', async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  getPinnedSender: () => async () => {
    throw new Error('offline')
  },
}))

type Handler = {
  GET: (req: Request) => Promise<Response>
  POST: (req: Request) => Promise<Response>
}

let library: Handler
let ratings: Handler
let raterKey = ''

interface PublishAnswer {
  ok: boolean
  code?: string
  error?: string
  localDuplicate?: boolean
  localOnly?: boolean
  license?: string
  creditLine?: string | null
  receipt?: { itemId: string; version: number; bodyHash: string } | null
}

interface RatingAnswer {
  ok: boolean
  code?: string
  error?: string
  score: number
  count: number
  distribution: Record<string, number>
}

function post(h: Handler, body: unknown) {
  return h.POST(
    new Request('http://localhost/api/online/library', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

const nonce = () => crypto.randomUUID()

function publishBody(overrides: Record<string, unknown> = {}) {
  return {
    type: 'deck',
    title: 'Memory biases, drilled',
    description: 'Thirty biases with retrieval prompts.',
    tags: ['psychology'],
    shareString: 'LH1_test_deck',
    license: 'CC-BY-4.0',
    timestamp: Date.now(),
    nonce: nonce(),
    ...overrides,
  }
}

beforeAll(async () => {
  library = await import('../src/server/handlers/online/library/route')
  ratings = await import('../src/server/handlers/online/library/ratings/route')
  const { currentRaterKey } = await import('../src/server/handlers/online/library/ratings/route')
  raterKey = currentRaterKey()
})

describe('publish: licence and credit', () => {
  it('refuses a publish with no licence before anything is sent', async () => {
    const body = publishBody()
    delete (body as { license?: string }).license
    const res = await post(library, body)
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('Invalid request body')
  })

  it('keeps an all-rights item as a local copy and never uploads it', async () => {
    const res = await post(library, publishBody({ license: 'ARR' }))
    expect(res.status).toBe(200)
    const json = (await res.json()) as PublishAnswer
    expect(json.ok).toBe(true)
    expect(json.localDuplicate).toBe(true)
    expect(json.localOnly).toBe(true)
    expect(json.license).toBe('ARR')
    // An all-rights item carries no credit line: nobody may reuse it.
    expect(json.creditLine).toBeNull()
    expect(json.receipt?.bodyHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('refuses a remix that restricts further than its origin, and names the reason', async () => {
    const res = await post(
      library,
      publishBody({
        license: 'CC-BY-SA-4.0',
        derivedFrom: {
          itemId: 'item_origin',
          version: 2,
          license: 'CC0',
          authorKey: 'key_origin',
          authorName: 'Sam',
        },
      }),
    )
    expect(res.status).toBe(422)
    const json = (await res.json()) as PublishAnswer
    expect(json.code).toBe('more_restrictive')
    expect(json.error).toBe('A remix cannot be more restrictive than the item it came from.')
  })

  it('refuses a remix of an all-rights item at all', async () => {
    const res = await post(
      library,
      publishBody({
        license: 'CC0',
        derivedFrom: {
          itemId: 'item_arr',
          version: 1,
          license: 'ARR',
          authorKey: 'key_origin',
        },
      }),
    )
    expect(res.status).toBe(422)
    expect(((await res.json()) as PublishAnswer).code).toBe('origin_not_remixable')
  })

  it('publishes a permitted remix and carries the origin credit line', async () => {
    const res = await post(
      library,
      publishBody({
        license: 'CC-BY-4.0',
        derivedFrom: {
          itemId: 'item_origin',
          version: 3,
          license: 'CC-BY-SA-4.0',
          authorKey: 'key_origin',
          authorName: 'Sam',
        },
      }),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as PublishAnswer
    expect(json.creditLine).toBe('Sam · CC-BY-SA-4.0 · v3')
    expect(json.receipt?.version).toBe(1)
  })
})

describe('publish: freshness and replay', () => {
  it('refuses a stale publish with the one generic message', async () => {
    const res = await post(
      library,
      publishBody({ timestamp: Date.now() - 10 * 60 * 1000, license: 'CC0' }),
    )
    expect(res.status).toBe(400)
    const json = (await res.json()) as PublishAnswer
    expect(json.code).toBe('refused')
    expect(json.error).toBe('This request could not be accepted.')
  })

  it('accepts the same publish once and refuses the repeat', async () => {
    const body = publishBody({ license: 'CC0' })
    expect((await post(library, body)).status).toBe(200)
    const again = await post(library, body)
    expect(again.status).toBe(400)
    expect(((await again.json()) as PublishAnswer).code).toBe('refused')
  })
})

describe('ratings', () => {
  const item = 'item_rated'

  it('needs an item to answer about', async () => {
    const res = await ratings.GET(new Request('http://localhost/api/online/library/ratings'))
    expect(res.status).toBe(400)
  })

  it('refuses a rating from someone who has not installed the item', async () => {
    const res = await post(ratings, { itemId: item, value: 5, installed: false, authorKey: 'k1' })
    expect(res.status).toBe(422)
    expect(((await res.json()) as RatingAnswer).code).toBe('not_installed')
  })

  it('refuses a value outside one to five', async () => {
    const res = await post(ratings, { itemId: item, value: 6, installed: true, authorKey: 'k1' })
    expect(res.status).toBe(400)
  })

  it("refuses the author's own item", async () => {
    const res = await post(ratings, {
      itemId: item,
      value: 5,
      installed: true,
      authorKey: raterKey,
    })
    expect(res.status).toBe(422)
    expect(((await res.json()) as RatingAnswer).code).toBe('own_item')
  })

  it("shows a Bayesian average, then replaces the same key's rating instead of adding one", async () => {
    const first = await post(ratings, { itemId: item, value: 5, installed: true, authorKey: 'k1' })
    expect(first.status).toBe(200)
    const one = (await first.json()) as RatingAnswer
    // Prior 3.5 at weight 10 plus one 5: (35 + 5) / 11.
    expect(one.score).toBe(3.64)
    expect(one.count).toBe(1)
    expect(one.distribution['5']).toBe(1)

    const second = await post(ratings, { itemId: item, value: 1, installed: true, authorKey: 'k1' })
    const two = (await second.json()) as RatingAnswer
    expect(two.score).toBe(3.27)
    expect(two.count).toBe(1)
    expect(two.distribution['1']).toBe(1)
    expect(two.distribution['5']).toBe(0)

    const read = await ratings.GET(
      new Request(`http://localhost/api/online/library/ratings?itemId=${item}`),
    )
    expect(((await read.json()) as RatingAnswer).count).toBe(1)
  })
})
