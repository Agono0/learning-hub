/**
 * #6251: the max pre-commit card's phone-protocol checklist stored nothing.
 *
 * The standard start has recorded the ticks since #2311 - `protocolTicks()` in
 * `apps/web/app/focus/page.tsx`, the field on the start schema, the column on the session row. The
 * max start never did: `startMaxSessionMutation` posted minutes, allowlist and task with no
 * `protocol`, `maxFocusStartSchema` had no field for it, and the insert into `focus_sessions` wrote
 * none. So the five boxes on that card helped a person decide and recorded nothing about what they
 * decided.
 *
 * This is the same shape as `focus-protocol-start.test.ts`, one host over: nothing gates on the
 * ticks, a start with none ticked records five falses, and a start that sends none records null,
 * which is what every row written before the field carries.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-focus-max-protocol-')), 'protocol.db')

const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const url = (p: string) => `http://localhost${p}`

let H: { max: typeof import('@/server/handlers/focus/max/route') }
let repo: typeof import('@learning-hub/db/repos/focus-lock')

beforeAll(async () => {
  H = { max: await import('@/server/handlers/focus/max/route') }
  repo = await import('@learning-hub/db/repos/focus-lock')
})

// A max start refuses while another block is open, so each case ends the one before it.
beforeEach(() => {
  const open = repo.getOpenFocusSession()
  if (open) repo.endMaxFocusSessionByReason(open.id, { reason: 'timer' })
})

describe('#6251 the max start records the phone protocol it began with', () => {
  it('stores the ticked set the start request carries', async () => {
    const protocol = {
      phone_away: true,
      notifications_off: false,
      grayscale: true,
      water: true,
      one_task: false,
    }
    const res = await H.max.POST(
      new Request(url('/api/focus/max'), post({ minutes: 25, task: 'Read', protocol })),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { session: { protocol: Record<string, boolean> | null } }
    expect(body.session.protocol).toEqual(protocol)
  })

  it('a start with nothing ticked records the five falses, not a missing field', async () => {
    const protocol = {
      phone_away: false,
      notifications_off: false,
      grayscale: false,
      water: false,
      one_task: false,
    }
    const res = await H.max.POST(new Request(url('/api/focus/max'), post({ minutes: 10, protocol })))
    expect(res.status).toBe(201)
    const body = (await res.json()) as { session: { protocol: Record<string, boolean> | null } }
    expect(body.session.protocol).toEqual(protocol)
  })

  it('a start that carries no protocol records null, as every earlier row does', async () => {
    const res = await H.max.POST(new Request(url('/api/focus/max'), post({ minutes: 10 })))
    expect(res.status).toBe(201)
    const body = (await res.json()) as { session: { protocol: unknown } }
    expect(body.session.protocol).toBeNull()
  })
})
