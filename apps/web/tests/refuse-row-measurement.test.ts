/**
 * What a `page:read` key actually gets on each route the generated table calls `refuse` (#5971).
 *
 * The table's word mixes at least three kinds of row: a key refused outright at the identity call, a
 * public route that resolves an identity for a non-security reason, and a real hole. This file
 * measures the third by asking each row, with a key minted for `page:read` and nothing else, and
 * recording what comes back.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-refuse-')), 'refuse.db')

const ORIGIN = 'http://localhost'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let key: RestrictedKey

type Call = {
  row: string
  run: () => Promise<Response>
}

const calls: Call[] = []

const req = (path: string, method: string, body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  const workspaceId = store.createWorkspace({
    name: 'Refuse rows',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, label: 'refuse rows' })

  const designs = await import('@/server/handlers/designs/route')
  const forms = await import('@/server/handlers/f/[publicId]/submit/route')
  const order = await import('@/server/handlers/reader/documents/[id]/pages/[page]/order/route')
  const share = await import('@/server/handlers/share-channels/route')
  const plan = await import('@/server/handlers/share/plan/view/route')

  calls.push({
    row: 'POST /api/designs',
    run: () => designs.POST(req('/api/designs', 'POST', { action: 'create', doc: {} })),
  })
  calls.push({
    row: 'POST /api/f/[publicId]/submit',
    run: () =>
      forms.POST(req('/api/f/pub-fixture/submit', 'POST', {}), {
        params: Promise.resolve({ publicId: 'pub-fixture' }),
      } as never),
  })
  calls.push({
    row: 'GET /api/reader/documents/[id]/pages/[page]/order',
    run: () =>
      order.GET(req('/api/reader/documents/1/pages/1/order', 'GET'), {
        params: Promise.resolve({ id: '1', page: '1' }),
      } as never),
  })
  calls.push({
    row: 'PUT /api/reader/documents/[id]/pages/[page]/order',
    run: () =>
      order.PUT(req('/api/reader/documents/1/pages/1/order', 'PUT', { order: [] }), {
        params: Promise.resolve({ id: '1', page: '1' }),
      } as never),
  })
  calls.push({
    row: 'POST /api/share-channels',
    run: () =>
      share.POST(
        req('/api/share-channels', 'POST', { action: 'invite-list', channelId: 'channel-fixture' }),
      ),
  })
  calls.push({
    row: 'GET /api/share/plan/view',
    run: () => plan.GET(req('/api/share/plan/view?token=token-fixture', 'GET')),
  })
})

describe('what a page:read key gets on each refuse row', () => {
  it('measures every row', async () => {
    const rows: string[] = []
    for (const call of calls) {
      let status = 'threw'
      let code = ''
      try {
        const res = await call.run()
        status = String(res.status)
        const text = await res.text()
        try {
          const parsed = JSON.parse(text) as Record<string, unknown>
          const detail = parsed.detail as Record<string, unknown> | undefined
          code = String(parsed.error ?? detail?.code ?? '')
        } catch {
          code = text.slice(0, 60).replace(/\s+/g, ' ')
        }
      } catch (err) {
        code = `threw: ${(err as Error).message.slice(0, 60)}`
      }
      rows.push(`${call.row} | ${status} | ${code}`)
    }
    console.log(`REFUSE-ROWS\n${rows.join('\n')}`)
  }, 60_000)
})
