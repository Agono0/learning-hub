/**
 * #2311: the five pre-session phone-protocol toggles on /focus stored nothing, so the checklist
 * gated nothing. They are now sent with the start request and recorded on the session row, so a
 * finished block can say what was true when it began. Nothing gates on them.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-focus-protocol-')), 'protocol.db')
process.env.LEARNING_HUB_DB = tempDbFile

const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const url = (p: string) => `http://localhost${p}`

let H: { focus: typeof import('@/server/handlers/focus/route') }

beforeAll(async () => {
  H = { focus: await import('@/server/handlers/focus/route') }
})

describe('#2311 the phone protocol is recorded with the session', () => {
  it('stores the ticked set the start request carries', async () => {
    const protocol = {
      phone_away: true,
      notifications_off: false,
      grayscale: false,
      water: true,
      one_task: true,
    }
    const res = await H.focus.POST(
      new Request(url('/api/focus'), post({ plannedMinutes: 25, task: 'Read', protocol })),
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
    const res = await H.focus.POST(
      new Request(url('/api/focus'), post({ plannedMinutes: 5, protocol })),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { session: { protocol: Record<string, boolean> | null } }
    expect(body.session.protocol).toEqual(protocol)
  })

  it('a start that carries no protocol records null, as every earlier row does', async () => {
    const res = await H.focus.POST(new Request(url('/api/focus'), post({ plannedMinutes: 5 })))
    expect(res.status).toBe(201)
    const body = (await res.json()) as { session: { protocol: unknown } }
    expect(body.session.protocol).toBeNull()
  })
})
