/** GET/POST /api/platform/runtime: the report, and the three questions about the outbox. */
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

let H: {
  get: typeof import('@/server/handlers/platform/runtime/route').GET
  post: typeof import('@/server/handlers/platform/runtime/route').POST
}

beforeAll(async () => {
  const route = await import('@/server/handlers/platform/runtime/route')
  H = { get: route.GET, post: route.POST }
})

const URL_ = 'http://localhost/api/platform/runtime'

const post = (body: unknown, headers: Record<string, string> = ownerHeaders()) =>
  H.post(
    new Request(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )

const entry = {
  id: 'w-1',
  kind: 'review.submit',
  itemId: 'card-9',
  payload: { grade: 'good' },
  createdAtMs: 1_700_000_000_000,
  attempts: 0,
  state: 'pending' as const,
}

describe('/api/platform/runtime', () => {
  it('answers the report for an owner, with every rule family present', async () => {
    const res = await H.get(
      new Request(`${URL_}?battery=42&charging=0&online=1`, { headers: ownerHeaders() }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      sections: { id: string; items: unknown[] }[]
      connection: string
      input: { batteryLevel: number | null }
    }
    expect(body.sections.map((s) => s.id)).toEqual([
      'device',
      'shell',
      'widgets',
      'files',
      'network',
      'offline',
      'notices',
    ])
    expect(body.sections.every((s) => s.items.length > 0)).toBe(true)
    expect(body.input.batteryLevel).toBe(42)
    expect(['online', 'offline', 'server_down']).toContain(body.connection)
  })

  it('refuses the report without a credential', async () => {
    const res = await H.get(new Request(URL_))
    expect(res.status).toBe(401)
  })

  // The body reaches the rule only if the route parses it: a route that hands `undefined` to the
  // outbox rule answers 400 to every POST, which is what a missing schema argument did here.
  it('answers about the queue the browser hands over', async () => {
    const res = await post({
      action: 'outbox',
      queue: [entry],
      connection: 'offline',
      nowMs: 1_700_000_100_000,
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      view: { counts: { pending: number; failed: number }; rows: { id: string }[] }
    }
    expect(body.ok).toBe(true)
    expect(body.view.counts.pending).toBe(1)
    expect(body.view.rows.map((r) => r.id)).toEqual(['w-1'])
  })

  it('plans a drain and then applies its results', async () => {
    const plan = await post({
      action: 'drain-plan',
      queue: [entry],
      connection: 'online',
      nowMs: 1_700_000_100_000,
    })
    expect(plan.status).toBe(200)
    const planned = (await plan.json()) as { ok: boolean; batch: { id: string }[]; state: unknown }
    expect(planned.ok).toBe(true)
    expect(planned.batch.map((b) => b.id)).toEqual(['w-1'])

    const applied = await post({
      action: 'drain-result',
      queue: [entry],
      outcomes: [{ id: 'w-1', ok: true }],
      connection: 'online',
      nowMs: 1_700_000_200_000,
    })
    expect(applied.status).toBe(200)
    const result = (await applied.json()) as { ok: boolean; queue: unknown[]; summary: unknown }
    expect(result.ok).toBe(true)
    expect(result.queue).toEqual([])
    expect(result.summary).not.toBeNull()
  })

  it('names the actions it knows', async () => {
    const res = await post({ action: 'flush-everything', queue: [] })
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toContain('unknown action')
  })

  it('refuses a body over its own cap before any rule reads it', async () => {
    const res = await post({ action: 'outbox', queue: [entry], filler: 'x'.repeat(140 * 1024) })
    expect(res.status).toBe(413)
  })

  it('refuses a body that is not JSON', async () => {
    const res = await H.post(
      new Request(URL_, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...ownerHeaders() },
        body: 'not json',
      }),
    )
    expect(res.status).toBe(400)
  })
})
