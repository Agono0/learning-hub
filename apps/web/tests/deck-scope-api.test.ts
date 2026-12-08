/**
 * Every deck route checks that the deck in the request belongs to the caller's workspace.
 *
 * A deck id arrives from the path, the query string or the body, and `requirePrincipal` proves only
 * that the caller holds the capability somewhere - `content.read` and `content.create` are not
 * workspace-scoped, so without this check a caller in one workspace can read and write another's deck.
 * Each route is exercised twice: a deck from another workspace is refused with its own code, and a
 * deck in the caller's workspace is not refused.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-scope-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const OTHER = 'ws-somebody-else'

let owner: TestOwner
let ownDeck: number
let throwawayDeck: number
let otherDeck: number

const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = getDb()
  // The install's own workspace: a deck with no workspace label belongs to it.
  ownDeck = db.insert(decks).values({ name: 'Mine' }).returning().all()[0]!.id
  throwawayDeck = db.insert(decks).values({ name: 'Deletable' }).returning().all()[0]!.id
  otherDeck = db.insert(decks).values({ name: 'Theirs', workspaceId: OTHER }).returning().all()[0]!.id
})

describe('PATCH /api/decks/:id', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/route')
    const res = await H.PATCH(
      owner.request(`/api/decks/${otherDeck}`, { method: 'PATCH', json: {} }),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/route')
    const res = await H.PATCH(
      owner.request(`/api/decks/${ownDeck}`, { method: 'PATCH', json: {} }),
      segment(ownDeck),
    )
    expect(res.status).not.toBe(403)
  })
})

describe('DELETE /api/decks/:id', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/route')
    const res = await H.DELETE(
      owner.request(`/api/decks/${otherDeck}`, { method: 'DELETE' }),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/route')
    const res = await H.DELETE(
      owner.request(`/api/decks/${throwawayDeck}`, { method: 'DELETE' }),
      segment(throwawayDeck),
    )
    expect(res.status).not.toBe(403)
  })
})

describe('GET /api/decks/:id/history', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/history/route')
    const res = await H.GET(owner.request(`/api/decks/${otherDeck}/history`), segment(otherDeck))
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/history/route')
    const res = await H.GET(owner.request(`/api/decks/${ownDeck}/history`), segment(ownDeck))
    expect(res.status).not.toBe(403)
  })
})

describe('POST /api/decks/:id/reset-settings', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/reset-settings/route')
    const res = await H.POST(
      owner.request(`/api/decks/${otherDeck}/reset-settings`, { method: 'POST' }),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/reset-settings/route')
    const res = await H.POST(
      owner.request(`/api/decks/${ownDeck}/reset-settings`, { method: 'POST' }),
      segment(ownDeck),
    )
    expect(res.status).not.toBe(403)
  })
})

describe('POST /api/decks/:id/reset-settings/undo', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/reset-settings/undo/route')
    const res = await H.POST(
      owner.request(`/api/decks/${otherDeck}/reset-settings/undo`, { method: 'POST' }),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/reset-settings/undo/route')
    const res = await H.POST(
      owner.request(`/api/decks/${ownDeck}/reset-settings/undo`, { method: 'POST' }),
      segment(ownDeck),
    )
    expect(res.status).not.toBe(403)
  })
})

describe('GET /api/decks/:id/reset-settings', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/reset-settings/route')
    const res = await H.GET(owner.request(`/api/decks/${otherDeck}/reset-settings`), segment(otherDeck))
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/reset-settings/route')
    const res = await H.GET(owner.request(`/api/decks/${ownDeck}/reset-settings`), segment(ownDeck))
    expect(res.status).not.toBe(403)
  })
})

describe('GET and PUT /api/decks/:id/daily-goal', () => {
  it('refuses a deck from another workspace on the read', async () => {
    const H = await import('@/server/handlers/decks/[id]/daily-goal/route')
    const res = await H.GET(owner.request(`/api/decks/${otherDeck}/daily-goal`))
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace on the read', async () => {
    const H = await import('@/server/handlers/decks/[id]/daily-goal/route')
    const res = await H.GET(owner.request(`/api/decks/${ownDeck}/daily-goal`))
    expect(res.status).not.toBe(403)
  })

  it('refuses a deck from another workspace on the write', async () => {
    const H = await import('@/server/handlers/decks/[id]/daily-goal/route')
    const res = await H.PUT(
      owner.request(`/api/decks/${otherDeck}/daily-goal`, { method: 'PUT', json: { goal: 10 } }),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace on the write', async () => {
    const H = await import('@/server/handlers/decks/[id]/daily-goal/route')
    const res = await H.PUT(
      owner.request(`/api/decks/${ownDeck}/daily-goal`, { method: 'PUT', json: { goal: 10 } }),
    )
    expect(res.status).not.toBe(403)
  })
})

describe('GET and POST /api/decks/doctor', () => {
  it('refuses a deck from another workspace on the query', async () => {
    const H = await import('@/server/handlers/decks/doctor/route')
    const res = await H.GET(owner.request(`/api/decks/doctor?deckId=${otherDeck}`))
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace on the query', async () => {
    const H = await import('@/server/handlers/decks/doctor/route')
    const res = await H.GET(owner.request(`/api/decks/doctor?deckId=${ownDeck}`))
    expect(res.status).not.toBe(403)
  })

  it('refuses a deck from another workspace in the body', async () => {
    const H = await import('@/server/handlers/decks/doctor/route')
    const res = await H.POST(
      owner.request('/api/decks/doctor', {
        method: 'POST',
        json: { deckId: otherDeck, actions: [{ kind: 'rename-deck', deckId: ownDeck, to: 'x', rule: 'r' }] },
      }),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace in the body', async () => {
    const H = await import('@/server/handlers/decks/doctor/route')
    const res = await H.POST(
      owner.request('/api/decks/doctor', { method: 'POST', json: { deckId: ownDeck, actions: [] } }),
    )
    expect(res.status).not.toBe(403)
  })

  it('answers a rename action that names a different deck than the body', async () => {
    const H = await import('@/server/handlers/decks/doctor/route')
    const res = await H.POST(
      owner.request('/api/decks/doctor', {
        method: 'POST',
        json: {
          deckId: ownDeck,
          actions: [{ kind: 'rename-deck', deckId: otherDeck, to: 'x', rule: 'r' }],
        },
      }),
    )
    expect(await refusal(res)).toEqual({ status: 400, code: 'rename_deck_mismatch' })
  })
})

/**
 * The four deck routes below take their deck id from the path and had no workspace check at all
 * (#6433). Each is refused with its own code rather than a 404, because a 404 is exactly what an
 * unscoped read looks like from outside and it would hide whether the check is there.
 */
const soon = () => new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)

describe('POST and DELETE /api/decks/:id/pause', () => {
  it('refuses a deck from another workspace on the pause', async () => {
    const H = await import('@/server/handlers/decks/[id]/pause/route')
    const res = await H.POST(
      owner.request(`/api/decks/${otherDeck}/pause`, {
        method: 'POST',
        json: { until: soon() },
      }),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace on the pause', async () => {
    const H = await import('@/server/handlers/decks/[id]/pause/route')
    const res = await H.POST(
      owner.request(`/api/decks/${ownDeck}/pause`, { method: 'POST', json: { until: soon() } }),
      segment(ownDeck),
    )
    expect(res.status).not.toBe(403)
  })

  it('refuses a deck from another workspace on the unpause', async () => {
    const H = await import('@/server/handlers/decks/[id]/pause/route')
    const res = await H.DELETE(
      owner.request(`/api/decks/${otherDeck}/pause`, { method: 'DELETE' }),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace on the unpause', async () => {
    const H = await import('@/server/handlers/decks/[id]/pause/route')
    const res = await H.DELETE(
      owner.request(`/api/decks/${ownDeck}/pause`, { method: 'DELETE' }),
      segment(ownDeck),
    )
    expect(res.status).not.toBe(403)
  })
})

describe('GET /api/decks/:id/reach', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/reach/route')
    const res = await H.GET(owner.request(`/api/decks/${otherDeck}/reach`), segment(otherDeck))
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/reach/route')
    const res = await H.GET(owner.request(`/api/decks/${ownDeck}/reach`), segment(ownDeck))
    expect(res.status).not.toBe(403)
  })
})

describe('GET and PUT /api/decks/:id/weekly-pattern', () => {
  it('refuses a deck from another workspace on the read', async () => {
    const H = await import('@/server/handlers/decks/[id]/weekly-pattern/route')
    const res = await H.GET(
      owner.request(`/api/decks/${otherDeck}/weekly-pattern`),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace on the read', async () => {
    const H = await import('@/server/handlers/decks/[id]/weekly-pattern/route')
    const res = await H.GET(owner.request(`/api/decks/${ownDeck}/weekly-pattern`), segment(ownDeck))
    expect(res.status).not.toBe(403)
  })

  it('refuses a deck from another workspace on the write', async () => {
    const H = await import('@/server/handlers/decks/[id]/weekly-pattern/route')
    const res = await H.PUT(
      owner.request(`/api/decks/${otherDeck}/weekly-pattern`, {
        method: 'PUT',
        json: { pattern: [] },
      }),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace on the write', async () => {
    const H = await import('@/server/handlers/decks/[id]/weekly-pattern/route')
    const res = await H.PUT(
      owner.request(`/api/decks/${ownDeck}/weekly-pattern`, {
        method: 'PUT',
        json: { pattern: [] },
      }),
      segment(ownDeck),
    )
    expect(res.status).not.toBe(403)
  })
})

describe('POST /api/decks/:id/weekly-pattern/preview', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/weekly-pattern/preview/route')
    const res = await H.POST(
      owner.request(`/api/decks/${otherDeck}/weekly-pattern/preview`, {
        method: 'POST',
        json: { pattern: [] },
      }),
      segment(otherDeck),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('does not refuse a deck in the caller workspace', async () => {
    const H = await import('@/server/handlers/decks/[id]/weekly-pattern/preview/route')
    const res = await H.POST(
      owner.request(`/api/decks/${ownDeck}/weekly-pattern/preview`, {
        method: 'POST',
        json: { pattern: [] },
      }),
      segment(ownDeck),
    )
    expect(res.status).not.toBe(403)
  })
})
