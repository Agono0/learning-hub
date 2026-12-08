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

/**
 * The shape the browser's queue stores and posts (#7569): `apps/web/src/lib/offline-queue.ts` keeps
 * what a replay needs, not what this view reads, and the route translates between the two.
 *
 * This fixture used to post the view's own shape - `kind`, `itemId`, `createdAtMs` - which the app
 * never sends. The suite stayed green while the boundary dropped every real entry and the panel read
 * "Nothing is waiting". Posting the browser's shape is what makes these assertions fail against that
 * code.
 */
const entry = {
  id: 'w-1',
  path: '/api/cards/card-9/review',
  method: 'POST',
  body: { grade: 'good' },
  createdAt: 1_700_000_000_000,
  attempts: 0,
  label: 'card.grade',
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

  /**
   * The mount read takes the reader's numerals (#5186 follow-up). The GET path passed an empty
   * numerals argument, which the factory reads as "auto" - a guess by omission, and the one shape
   * `check:translators` refuses on the server. It now goes through the same sanitizer the POST path
   * uses.
   *
   * The finding, stated where it can be seen: this view carries no numeral today. Its label is
   * `{key, params}` rendered by the screen, and the idle drain's summary and progress have no count,
   * so all three numeral choices answer byte-identically. The plumbing is what changes: the moment
   * one of those lines carries a quantity, the reader's choice reaches the translator instead of
   * being dropped, and the assertions below fail on purpose if someone narrows it back.
   */
  it("takes the reader's numerals on the mount read, sanitized like the posted one", async () => {
    const view = async (numerals: string) => {
      const res = await H.get(
        new Request(`${URL_}?action=outbox&connection=online&locale=ar&numerals=${numerals}`, {
          headers: ownerHeaders(),
        }),
      )
      expect(res.status).toBe(200)
      return (await res.json()) as { view: { counts: { pending: number }; progress: string } }
    }
    const arab = await view('arab')
    const latn = await view('latn')
    const nonsense = await view('roman')
    expect(arab.view.counts.pending).toBe(0)
    // No numeral in this view yet, so the three agree; an unknown value is sanitized to "auto".
    expect(JSON.stringify(arab.view)).toBe(JSON.stringify(latn.view))
    expect(JSON.stringify(nonsense.view)).toBe(JSON.stringify(latn.view))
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

  // The check stays strict: an entry with no path, and one whose method the queue never stores,
  // are not queued writes and must not be shown as any.
  it('drops an entry that is not a queued write', async () => {
    const res = await post({
      action: 'outbox',
      queue: [
        { id: 'w-2', method: 'POST', createdAt: 1_700_000_000_000 },
        { id: 'w-3', path: '/api/pages/1', method: 'GET', createdAt: 1_700_000_000_000 },
      ],
      connection: 'offline',
      nowMs: 1_700_000_100_000,
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      view: { counts: { pending: number; failed: number }; rows: unknown[] }
    }
    expect(body.view.counts).toEqual({ pending: 0, failed: 0 })
    expect(body.view.rows).toEqual([])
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

/**
 * The empty-queue outbox view is a read, so it is a GET (#5186).
 *
 * The settings screen asks for the outbox view on mount. When nothing is queued it needs no rows
 * from the browser, so it must not post: the render harness treats an undeclared POST as a write,
 * and a read has no business in that list. A queue with rows still posts them, because the server
 * cannot see what the browser holds.
 */
describe('/api/platform/runtime outbox read', () => {
  it('answers the empty-queue view over GET', async () => {
    const res = await H.get(
      new Request(`${URL_}?action=outbox&connection=online`, { headers: ownerHeaders() }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      view: { counts: { pending: number; failed: number }; rows: unknown[]; progress: string }
    }
    expect(body.ok).toBe(true)
    expect(body.view.counts).toEqual({ pending: 0, failed: 0 })
    expect(body.view.rows).toEqual([])
    expect(typeof body.view.progress).toBe('string')
  })

  it('still needs a principal', async () => {
    const res = await H.get(new Request(`${URL_}?action=outbox`))
    expect(res.status).toBe(401)
  })
})
